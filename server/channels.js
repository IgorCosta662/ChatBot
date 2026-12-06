import { getDb, saveDb, getActiveCompanyId, listCompanies } from './db.js';
import { searchKnowledgeBase, detectLeadData, analyzeCustomerSentiment } from './ragEngine.js';
import { generateChatCompletion } from './aiProviders.js';
import {
  tryExecuteManyChatFlow,
  generateHumanAttendantReply,
  findRelevantCatalogImage
} from './humanAttendantEngine.js';
import { tryHandleSmartBooking } from './bookingEngine.js';
import { isSystemLicensed } from './licenseGuard.js';

// Mapa de bots Telegram simultâneos por empresa
const telegramManagers = new Map();

function getTelegramEntry(companyId = null) {
  const cid = companyId || getActiveCompanyId();
  if (!telegramManagers.has(cid)) {
    telegramManagers.set(cid, {
      timer: null,
      lastUpdateId: 0,
      status: { running: false, botUsername: '', lastError: null }
    });
  }
  return telegramManagers.get(cid);
}

/**
 * Processa mensagens externas (Widget do site, Telegram, WhatsApp, Discord)
 * isoladas por Empresa (companyId), capturando Leads e respondendo com IA Closer + Catálogo!
 */
export async function handleIncomingChannelMessage({
  companyId = null,
  channel,
  externalSessionId,
  customerName = 'Visitante',
  customerContact = '',
  text = '',
  personaIdOverride = null
}) {
  const cid = companyId || getActiveCompanyId();
  const db = getDb(cid);
  const now = new Date().toISOString();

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

  db.analytics.totalMessages = (db.analytics.totalMessages || 0) + 1;
  db.analytics.byChannel[channel] = (db.analytics.byChannel[channel] || 0) + 1;

  const leadDetected = detectLeadData(text);
  if (leadDetected) {
    const exists = db.leads.find(
      l =>
        (leadDetected.email && l.email === leadDetected.email) ||
        (leadDetected.phone && l.phone === leadDetected.phone)
    );
    if (!exists) {
      const avgCatalogPrice =
        (db.catalog || []).find(p => p.active !== false)?.price || 197;
      db.leads.unshift({
        id: `lead-${Date.now()}`,
        name: thread.customerName || 'Lead Capturado',
        email: leadDetected.email || thread.customerContact || '',
        phone: leadDetected.phone || '',
        channel,
        interest: text.slice(0, 90),
        dealValue: Number(avgCatalogPrice),
        temperature: sentInfo.temperature || 'hot',
        status: 'Novo',
        createdAt: now
      });
    }
    if (!thread.customerContact) {
      thread.customerContact = leadDetected.email || leadDetected.phone;
    }
  }

  const isGlobalAuto = db.settings?.globalAutoReply !== false;
  let isChannelAuto = true;
  if (channel === 'widget') isChannelAuto = db.widget?.autoReplyEnabled !== false;
  if (channel === 'whatsapp') isChannelAuto = db.channels?.whatsappQr?.autoReplyEnabled !== false;
  if (channel === 'instagram') isChannelAuto = db.channels?.instagram?.autoReplyEnabled !== false;
  if (channel === 'telegram') isChannelAuto = db.channels?.telegram?.autoReplyEnabled !== false;

  // Se a licença mensal estiver vencida ou bloqueada, registra no Inbox mas PAUSA todas as respostas automáticas!
  if (!isSystemLicensed() || thread.status === 'human' || !isGlobalAuto || !isChannelAuto) {
    saveDb(cid);
    return {
      repliedByBot: false,
      status: thread.status,
      thread,
      replyText: null,
      productImageUrl: ''
    };
  }

  // 0) Funis ManyChat 2.0 (inclui retomada de captura de variáveis, condições e oferta PIX!)
  const mcResult = await tryExecuteManyChatFlow({
    db,
    channel,
    text,
    customerName: thread.customerName,
    customerContact: thread.customerContact,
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
    saveDb(cid);
    return {
      repliedByBot: true,
      status: thread.status,
      thread,
      replyText: mcResult.replyText,
      publicCommentReply: mcResult.publicCommentReply || '',
      productImageUrl: ''
    };
  }

  // Instagram Story / Comentários
  if (channel === 'instagram') {
    const igCfg = db.channels?.instagram || {};
    if (text.startsWith('[STORY_MENTION]') && igCfg.replyStoryMentions !== false) {
      const storyReply =
        igCfg.storyReplyText ||
        'Uau, obrigado por nos marcar no seu Story! Como posso ajudar você hoje?';
      thread.messages.push({
        id: `im-${Date.now()}-b`,
        sender: 'bot',
        text: storyReply,
        createdAt: new Date().toISOString()
      });
      recordBotLog(db, channel, thread.customerName, text, storyReply);
      saveDb(cid);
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
        saveDb(cid);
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

  const lowerMsg = text.toLowerCase();
  const flowsMatched = (db.flows || []).filter(
    f => f.active && (f.keywords || []).some(k => lowerMsg.includes(k.toLowerCase()))
  );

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
    saveDb(cid);
    return { repliedByBot: true, status: 'human', thread, replyText };
  }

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
  const productImageUrl = findRelevantCatalogImage(db, text);

  // Verifica se é pedido direto de marcação de consulta/horário (salva na Agenda em qualquer provedor de IA!)
  const directBookingReply = await tryHandleSmartBooking({
    db,
    userMessage: text,
    customerName: thread.customerName,
    customerContact: thread.customerContact,
    awaitingBookingSlot: Boolean(thread.awaitingBookingSlot),
    onSetAwaitingSlot: val => {
      thread.awaitingBookingSlot = Boolean(val);
    }
  });

  let replyText = '';
  if (directBookingReply) {
    replyText = directBookingReply;
    db.analytics.byProvider.local = (db.analytics.byProvider.local || 0) + 1;
  } else if ((db.settings.activeProvider || 'local') === 'local') {
    replyText = await generateHumanAttendantReply({
      db,
      userMessage: text,
      customerName: thread.customerName,
      customerContact: thread.customerContact,
      ragDocs,
      isFirstInteraction: isFirstCustMsg,
      channel
    });
    db.analytics.byProvider.local = (db.analytics.byProvider.local || 0) + 1;
  } else {
    try {
      const completion = await generateChatCompletion({
        companyId: cid,
        provider: db.settings.activeProvider,
        model: db.settings.activeModel,
        settings: db.settings,
        messages: historyForAi,
        persona,
        ragDocs,
        flowsMatched,
        channel
      });
      replyText = completion.text;
      db.analytics.byProvider[completion.provider] =
        (db.analytics.byProvider[completion.provider] || 0) + 1;
    } catch {
      replyText = await generateHumanAttendantReply({
        db,
        userMessage: text,
        customerName: thread.customerName,
        ragDocs,
        isFirstInteraction: isFirstCustMsg,
        channel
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
  saveDb(cid);
  return {
    repliedByBot: true,
    status: thread.status,
    thread,
    replyText,
    productImageUrl
  };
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
 * Envia mensagem ativa de operador humano para canais externos da empresa correspondente
 */
export async function dispatchOperatorReplyToExternalChannel(thread, text, companyId = null) {
  const cid = companyId || getActiveCompanyId();
  const db = getDb(cid);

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

  if (thread.channel === 'whatsapp' && thread.id.startsWith('waqr-')) {
    const jid = thread.id.replace('waqr-', '');
    try {
      const { sendWhatsAppQrMessage } = await import('./whatsappQrService.js');
      await sendWhatsAppQrMessage(jid, text, false, cid);
    } catch (err) {
      console.error('Aviso ao enviar resposta humana via WhatsApp QR:', err.message);
    }
    return;
  }

  if (thread.channel === 'whatsapp' && thread.id.startsWith('wa-')) {
    const wa = db.channels?.whatsapp || {};
    const toPhone = thread.id.replace('wa-', '');
    if (wa.accessToken && wa.phoneNumberId && toPhone) {
      await fetch(`https://graph.facebook.com/v20.0/${wa.phoneNumberId}/messages`, {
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
      }).catch(() => {});
    }
  }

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

  if (thread.channel === 'discord' && db.channels?.discord?.webhookUrl) {
    await fetch(db.channels.discord.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text, username: db.settings.botName || 'OmniBot' })
    }).catch(() => {});
  }
}

/**
 * Gerenciador Real de Long-Polling do Telegram Bot (por empresa)
 */
export async function syncTelegramBot(companyId = null) {
  const cid = companyId || getActiveCompanyId();
  const entry = getTelegramEntry(cid);
  const db = getDb(cid);
  const tg = db.channels?.telegram || {};

  if (entry.timer) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }

  if (!tg.enabled || !tg.botToken?.trim()) {
    entry.status = { running: false, botUsername: '', lastError: null };
    return entry.status;
  }

  const token = tg.botToken.trim();
  try {
    const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
    const meData = await meRes.json();
    if (!meData.ok) {
      entry.status = {
        running: false,
        botUsername: '',
        lastError: meData.description || 'Token inválido do Telegram'
      };
      return entry.status;
    }

    entry.status = {
      running: true,
      botUsername: meData.result?.username || 'BotAtivo',
      lastError: null
    };
    db.channels.telegram.botUsername = entry.status.botUsername;
    saveDb(cid);

    const pollLoop = async () => {
      const currentDb = getDb(cid);
      if (!currentDb.channels?.telegram?.enabled) return;
      try {
        const res = await fetch(
          `https://api.telegram.org/bot${token}/getUpdates?offset=${entry.lastUpdateId + 1}&timeout=10`
        );
        const data = await res.json();
        if (data.ok && Array.isArray(data.result)) {
          for (const upd of data.result) {
            entry.lastUpdateId = Math.max(entry.lastUpdateId, upd.update_id);
            const msg = upd.message;
            if (msg && msg.text) {
              const chatId = msg.chat.id;
              const name =
                [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ') ||
                msg.from?.username ||
                'Usuário Telegram';
              const result = await handleIncomingChannelMessage({
                companyId: cid,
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
        entry.status.lastError = err.message;
      }
      if (getDb(cid).channels?.telegram?.enabled) {
        entry.timer = setTimeout(pollLoop, 2000);
      }
    };

    pollLoop();
    return entry.status;
  } catch (err) {
    entry.status = { running: false, botUsername: '', lastError: err.message };
    return entry.status;
  }
}

export function syncAllTelegramBots() {
  for (const comp of listCompanies()) {
    syncTelegramBot(comp.id).catch(() => {});
  }
}

export function getTelegramStatus(companyId = null) {
  return getTelegramEntry(companyId).status;
}
