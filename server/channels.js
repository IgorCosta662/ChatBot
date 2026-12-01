import { getDb, saveDb } from './db.js';
import { searchKnowledgeBase, detectLeadData, analyzeCustomerSentiment } from './ragEngine.js';
import { generateChatCompletion } from './aiProviders.js';
import {
  tryExecuteManyChatFlow,
  generateHumanAttendantReply
} from './humanAttendantEngine.js';

let telegramPollingTimer = null;
let telegramLastUpdateId = 0;
let telegramStatus = { running: false, botUsername: '', lastError: null };

/**
 * Processa mensagens externas (Widget do site, Telegram, WhatsApp, Discord)
 * registrando na Central Ao Vivo (Inbox), capturando Leads automaticamente e
 * respondendo com IA + RAG (a menos que um humano tenha assumido o chat!).
 */
export async function handleIncomingChannelMessage({
  channel,
  externalSessionId,
  customerName = 'Visitante',
  customerContact = '',
  text = '',
  personaIdOverride = null
}) {
  const db = getDb();
  const now = new Date().toISOString();

  // Localiza ou cria conversa na Central Ao Vivo (Inbox)
  let thread = db.inbox.find(t => t.id === externalSessionId);
  if (!thread) {
    thread = {
      id: externalSessionId,
      channel,
      customerName,
      customerContact,
      status: 'bot', // 'bot' | 'human' | 'resolved'
      unread: 0,
      updatedAt: now,
      messages: []
    };
    db.inbox.unshift(thread);
  }

  if (customerName && customerName !== 'Visitante') thread.customerName = customerName;
  if (customerContact) thread.customerContact = customerContact;
  thread.updatedAt = now;
  thread.unread = (thread.unread || 0) + 1;

  // Analisa sentimento e intenção de compra automaticamente
  const sentInfo = analyzeCustomerSentiment(text);
  thread.sentiment = sentInfo.sentiment;
  thread.sentimentLabel = sentInfo.label;

  thread.messages.push({
    id: `im-${Date.now()}-c`,
    sender: 'customer',
    text,
    sentiment: sentInfo.sentiment,
    createdAt: now
  });

  // Atualiza estatísticas
  db.analytics.totalMessages = (db.analytics.totalMessages || 0) + 1;
  db.analytics.byChannel[channel] = (db.analytics.byChannel[channel] || 0) + 1;

  // Detecta automaticamente dados de Lead (E-mail / Telefone)
  const leadDetected = detectLeadData(text);
  if (leadDetected) {
    const exists = db.leads.find(
      l =>
        (leadDetected.email && l.email === leadDetected.email) ||
        (leadDetected.phone && l.phone === leadDetected.phone)
    );
    if (!exists) {
      db.leads.unshift({
        id: `lead-${Date.now()}`,
        name: thread.customerName || 'Lead Capturado',
        email: leadDetected.email || thread.customerContact || '',
        phone: leadDetected.phone || '',
        channel,
        interest: text.slice(0, 90),
        dealValue: 247,
        temperature: sentInfo.temperature || 'hot',
        status: 'Novo',
        createdAt: now
      });
    }
    if (!thread.customerContact) {
      thread.customerContact = leadDetected.email || leadDetected.phone;
    }
  }

  // Verifica se o Piloto Automático Global ou do Canal específico está pausado
  const isGlobalAuto = db.settings?.globalAutoReply !== false;
  let isChannelAuto = true;
  if (channel === 'widget') isChannelAuto = db.widget?.autoReplyEnabled !== false;
  if (channel === 'whatsapp') isChannelAuto = db.channels?.whatsappQr?.autoReplyEnabled !== false;
  if (channel === 'instagram') isChannelAuto = db.channels?.instagram?.autoReplyEnabled !== false;
  if (channel === 'telegram') isChannelAuto = db.channels?.telegram?.autoReplyEnabled !== false;

  // Se o chat estiver em atendimento humano ('human') ou o bot daquele canal estiver pausado
  if (thread.status === 'human' || !isGlobalAuto || !isChannelAuto) {
    saveDb();
    return {
      repliedByBot: false,
      status: thread.status,
      thread,
      replyText: null
    };
  }

  // 0) Verifica Funis de Automação Estilo ManyChat (Multi-canal: Instagram, WhatsApp, Telegram, Site!)
  const mcResult = tryExecuteManyChatFlow({
    db,
    channel,
    text,
    customerName: thread.customerName,
    thread
  });
  if (mcResult && mcResult.replyText) {
    thread.messages.push({
      id: `im-${Date.now()}-mc`,
      sender: 'bot',
      text: mcResult.replyText,
      publicCommentReply: mcResult.publicCommentReply || '',
      createdAt: new Date().toISOString()
    });
    recordBotLog(db, channel, thread.customerName, text, mcResult.replyText);
    saveDb();
    return {
      repliedByBot: true,
      status: thread.status,
      thread,
      replyText: mcResult.replyText,
      publicCommentReply: mcResult.publicCommentReply || ''
    };
  }

  // Tratamento especial para Instagram: Menção nos Stories ou Gatilho de Comentário (estilo ManyChat!)
  if (channel === 'instagram') {
    const igCfg = db.channels?.instagram || {};
    if (text.startsWith('[STORY_MENTION]') && igCfg.replyStoryMentions !== false) {
      const storyReply =
        igCfg.storyReplyText ||
        'Uau, obrigado por nos marcar no seu Story!  Como posso ajudar você hoje?';
      thread.messages.push({
        id: `im-${Date.now()}-b`,
        sender: 'bot',
        text: storyReply,
        createdAt: new Date().toISOString()
      });
      recordBotLog(db, channel, thread.customerName, text, storyReply);
      saveDb();
      return { repliedByBot: true, status: thread.status, thread, replyText: storyReply };
    }

    if (igCfg.replyComments !== false && Array.isArray(igCfg.commentTriggers)) {
      const upper = text.toUpperCase();
      const matchedTrigger = igCfg.commentTriggers.find(
        t => t.keyword && upper.includes(t.keyword.toUpperCase())
      );
      if (matchedTrigger) {
        const dmText = matchedTrigger.dmReply;
        thread.messages.push({
          id: `im-${Date.now()}-b`,
          sender: 'bot',
          text: dmText,
          publicCommentReply: matchedTrigger.publicReply || '',
          createdAt: new Date().toISOString()
        });
        recordBotLog(db, channel, thread.customerName, text, dmText);
        saveDb();
        return {
          repliedByBot: true,
          status: thread.status,
          thread,
          replyText: dmText,
          publicCommentReply: matchedTrigger.publicReply || ''
        };
      }
    }
  }

  // Verifica Fluxos Comerciais ativos
  const lowerMsg = text.toLowerCase();
  const flowsMatched = (db.flows || []).filter(
    f => f.active && (f.keywords || []).some(k => lowerMsg.includes(k.toLowerCase()))
  );

  // Se disparou transbordo humano
  const handoffFlow = flowsMatched.find(f => f.action === 'human_handoff');
  if (handoffFlow) {
    thread.status = 'human';
    const replyText =
      handoffFlow.response ||
      'Transferindo você para um atendente humano! Aguarde um instante.';
    thread.messages.push({
      id: `im-${Date.now()}-b`,
      sender: 'bot',
      text: replyText,
      createdAt: new Date().toISOString()
    });
    saveDb();
    return { repliedByBot: true, status: 'human', thread, replyText };
  }

  // Busca RAG
  const ragDocs = searchKnowledgeBase(text, db.knowledge, 3);
  if (ragDocs.length > 0) {
    db.analytics.ragHits = (db.analytics.ragHits || 0) + 1;
  }

  const pId = personaIdOverride || db.widget?.personaId || 'sales-closer';
  const persona = db.personas.find(p => p.id === pId) || db.personas[0];

  const historyForAi = thread.messages.slice(-10).map(m => ({
    role: m.sender === 'customer' ? 'user' : 'assistant',
    content: m.text
  }));

  const isFirstCustMsg = thread.messages.filter(m => m.sender === 'customer').length <= 1;

  let replyText = '';
  if ((db.settings.activeProvider || 'local') === 'local') {
    replyText = await generateHumanAttendantReply({
      db,
      userMessage: text,
      customerName: thread.customerName,
      ragDocs,
      isFirstInteraction: isFirstCustMsg
    });
    db.analytics.byProvider.local = (db.analytics.byProvider.local || 0) + 1;
  } else {
    try {
      const completion = await generateChatCompletion({
        provider: db.settings.activeProvider,
        model: db.settings.activeModel,
        settings: db.settings,
        messages: historyForAi,
        persona,
        ragDocs,
        flowsMatched
      });
      replyText = completion.text;
      db.analytics.byProvider[completion.provider] =
        (db.analytics.byProvider[completion.provider] || 0) + 1;
    } catch (err) {
      replyText = await generateHumanAttendantReply({
        db,
        userMessage: text,
        customerName: thread.customerName,
        ragDocs,
        isFirstInteraction: isFirstCustMsg
      });
    }
  }

  thread.messages.push({
    id: `im-${Date.now()}-b`,
    sender: 'bot',
    text: replyText,
    createdAt: new Date().toISOString()
  });

  recordBotLog(db, channel, thread.customerName, text, replyText);
  saveDb();
  return { repliedByBot: true, status: thread.status, thread, replyText };
}

function recordBotLog(db, channel, customerName, incomingText, botReply) {
  if (!Array.isArray(db.botLogs)) db.botLogs = [];
  db.botLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    channel,
    customerName,
    incomingText: String(incomingText || '').slice(0, 140),
    botReply: String(botReply || '').slice(0, 220),
    createdAt: new Date().toISOString()
  });
  if (db.botLogs.length > 50) db.botLogs = db.botLogs.slice(0, 50);
}

/**
 * Envia mensagem ativa de operador humano para canais externos (ex: Telegram, WhatsApp, Discord)
 */
export async function dispatchOperatorReplyToExternalChannel(thread, text) {
  const db = getDb();

  // Telegram: id formato "tg-<chatId>"
  if (thread.channel === 'telegram' && thread.id.startsWith('tg-')) {
    const token = db.channels?.telegram?.botToken?.trim();
    const chatId = thread.id.replace('tg-', '');
    if (token && chatId) {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text })
      }).catch(() => {});
    }
  }

  // WhatsApp Direto via QR Code: id formato "waqr-<jid>"
  if (thread.channel === 'whatsapp' && thread.id.startsWith('waqr-')) {
    const jid = thread.id.replace('waqr-', '');
    try {
      const { sendWhatsAppQrMessage } = await import('./whatsappQrService.js');
      await sendWhatsAppQrMessage(jid, text);
    } catch (err) {
      console.error('Aviso ao enviar resposta humana via WhatsApp QR:', err.message);
    }
    return;
  }

  // WhatsApp Cloud API: id formato "wa-<phone>"
  if (thread.channel === 'whatsapp' && thread.id.startsWith('wa-')) {
    const wa = db.channels?.whatsapp || {};
    const toPhone = thread.id.replace('wa-', '');
    if (wa.accessToken && wa.phoneNumberId && toPhone) {
      await fetch(
        `https://graph.facebook.com/v20.0/${wa.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${wa.accessToken}`
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: toPhone,
            type: 'text',
            text: { body: text }
          })
        }
      ).catch(() => {});
    }
  }

  // Instagram Direct Oficial (Meta Graph API): id formato "ig-<igScopedId>"
  if (thread.channel === 'instagram' && thread.id.startsWith('ig-')) {
    const ig = db.channels?.instagram || {};
    const recipientId = thread.id.replace('ig-', '');
    if (ig.accessToken && recipientId) {
      const endpointId = ig.igAccountId?.trim() || 'me';
      await fetch(`https://graph.facebook.com/v20.0/${endpointId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ig.accessToken}`
        },
        body: JSON.stringify({
          recipient: { id: recipientId },
          message: { text }
        })
      }).catch(() => {});
    }
    return;
  }

  // Discord Webhook
  if (thread.channel === 'discord' && db.channels?.discord?.webhookUrl) {
    await fetch(db.channels.discord.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text, username: db.settings.botName || 'OmniBot' })
    }).catch(() => {});
  }
}

/**
 * Gerenciador Real de Long-Polling do Telegram Bot
 */
export async function syncTelegramBot() {
  const db = getDb();
  const tg = db.channels?.telegram || {};

  if (telegramPollingTimer) {
    clearTimeout(telegramPollingTimer);
    telegramPollingTimer = null;
  }

  if (!tg.enabled || !tg.botToken?.trim()) {
    telegramStatus = { running: false, botUsername: '', lastError: null };
    return telegramStatus;
  }

  const token = tg.botToken.trim();
  try {
    const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
    const meData = await meRes.json();
    if (!meData.ok) {
      telegramStatus = {
        running: false,
        botUsername: '',
        lastError: meData.description || 'Token inválido do Telegram'
      };
      return telegramStatus;
    }

    telegramStatus = {
      running: true,
      botUsername: meData.result?.username || 'BotAtivo',
      lastError: null
    };
    db.channels.telegram.botUsername = telegramStatus.botUsername;
    saveDb();

    const pollLoop = async () => {
      const currentDb = getDb();
      if (!currentDb.channels?.telegram?.enabled) return;
      try {
        const res = await fetch(
          `https://api.telegram.org/bot${token}/getUpdates?offset=${telegramLastUpdateId + 1}&timeout=10`
        );
        const data = await res.json();
        if (data.ok && Array.isArray(data.result)) {
          for (const upd of data.result) {
            telegramLastUpdateId = Math.max(telegramLastUpdateId, upd.update_id);
            const msg = upd.message;
            if (msg && msg.text) {
              const chatId = msg.chat.id;
              const name =
                [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ') ||
                msg.from?.username ||
                'Usuário Telegram';
              const result = await handleIncomingChannelMessage({
                channel: 'telegram',
                externalSessionId: `tg-${chatId}`,
                customerName: name,
                customerContact: msg.from?.username ? `@${msg.from.username}` : String(chatId),
                text: msg.text,
                personaIdOverride: currentDb.channels.telegram.personaId
              });
              if (result.repliedByBot && result.replyText) {
                await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    chat_id: chatId,
                    text: result.replyText
                  })
                });
              }
            }
          }
        }
      } catch (err) {
        telegramStatus.lastError = err.message;
      }
      if (getDb().channels?.telegram?.enabled) {
        telegramPollingTimer = setTimeout(pollLoop, 2000);
      }
    };

    pollLoop();
    return telegramStatus;
  } catch (err) {
    telegramStatus = { running: false, botUsername: '', lastError: err.message };
    return telegramStatus;
  }
}

export function getTelegramStatus() {
  return telegramStatus;
}
