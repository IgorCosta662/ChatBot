import { getDb, saveDb, getActiveCompanyId } from './db.js';
import { syncTelegramBot, getTelegramStatus } from './channels.js';
import {
  getWhatsAppQrState,
  startWhatsAppQrSession,
  sendWhatsAppQrMessage
} from './whatsappQrService.js';
import { generatePixCharge } from './pixGenerator.js';

/**
 * Altera o estado Liga/Desliga (Resposta Automática) de um ou de TODOS os bots da empresa especificada
 */
export async function toggleBotsState({ target = 'all', enabled = true, companyId = null }) {
  const cid = companyId || getActiveCompanyId();
  const db = getDb(cid);

  if (target === 'all') {
    db.settings.globalAutoReply = enabled;
    db.widget.autoReplyEnabled = enabled;
    db.channels.whatsappQr.autoReplyEnabled = enabled;
    db.channels.instagram.enabled = enabled;
    db.channels.instagram.autoReplyEnabled = enabled;
    db.channels.telegram.enabled = enabled;
    db.channels.telegram.autoReplyEnabled = enabled;
    if (enabled && db.channels.telegram.botToken) {
      await syncTelegramBot(cid).catch(() => {});
    }
  } else if (target === 'whatsapp') {
    db.channels.whatsappQr.autoReplyEnabled = enabled;
  } else if (target === 'instagram') {
    db.channels.instagram.enabled = enabled;
    db.channels.instagram.autoReplyEnabled = enabled;
  } else if (target === 'telegram') {
    db.channels.telegram.enabled = enabled;
    db.channels.telegram.autoReplyEnabled = enabled;
    await syncTelegramBot(cid).catch(() => {});
  } else if (target === 'widget' || target === 'chatbot') {
    db.widget.autoReplyEnabled = enabled;
  } else if (target === 'global') {
    db.settings.globalAutoReply = enabled;
  }

  saveDb(cid);
  return buildBotsSummary(cid);
}

export function buildBotsSummary(companyId = null) {
  const cid = companyId || getActiveCompanyId();
  const db = getDb(cid);
  const waQr = getWhatsAppQrState(cid);
  const tg = getTelegramStatus(cid);

  return {
    companyId: cid,
    companyName: db.settings?.companyName || 'Sua Empresa',
    globalAutoReply: db.settings?.globalAutoReply !== false,
    whatsapp: {
      autoReply: db.channels?.whatsappQr?.autoReplyEnabled !== false,
      connectionStatus: waQr.status,
      phone: waQr.meNumber,
      replyMode: db.channels?.whatsappQr?.replyMode || 'all',
      personaId: db.channels?.whatsappQr?.personaId || 'sales-closer'
    },
    instagram: {
      enabled: db.channels?.instagram?.enabled !== false,
      autoReply: db.channels?.instagram?.autoReplyEnabled !== false,
      replyComments: db.channels?.instagram?.replyComments !== false,
      replyStoryMentions: db.channels?.instagram?.replyStoryMentions !== false,
      username: db.channels?.instagram?.username || '@suaempresa',
      personaId: db.channels?.instagram?.personaId || 'sales-closer'
    },
    telegram: {
      enabled: db.channels?.telegram?.enabled !== false,
      autoReply: db.channels?.telegram?.autoReplyEnabled !== false,
      running: tg.running,
      botUsername: tg.botUsername || db.channels?.telegram?.botUsername || '',
      personaId: db.channels?.telegram?.personaId || 'sales-closer'
    },
    widget: {
      autoReply: db.widget?.autoReplyEnabled !== false,
      personaId: db.widget?.personaId || 'sales-closer'
    },
    stats: db.analytics?.byChannel || {},
    recentLogs: (db.botLogs || []).slice(0, 15)
  };
}

export async function tryHandleChatBotCommand(rawText = '', companyId = null) {
  const cid = companyId || getActiveCompanyId();
  const text = rawText.trim();
  const lower = text.toLowerCase();

  if (lower.startsWith('/lembrar ')) {
    const fact = text.slice(9).trim();
    if (!fact) return ' Uso: `/lembrar Minha loja entrega grátis acima de R$ 150`';
    const db = getDb(cid);
    db.memories = db.memories || [];
    db.memories.unshift({
      id: `mem-${Date.now()}`,
      fact,
      createdAt: new Date().toISOString()
    });
    saveDb(cid);
    return ` **Salvo na Memória Permanente da IA (${db.settings?.companyName})!**\n> *"${fact}"*\n\nAgora todos os agentes desta empresa lembrarão disso automaticamente!`;
  }

  if (lower.startsWith('/pix')) {
    const parts = text.split(/\s+/);
    const val = Number((parts[1] || '97').replace(',', '.')) || 97;
    const desc = parts.slice(2).join(' ') || 'Pagamento';
    const db = getDb(cid);
    const pix = await generatePixCharge({
      pixKey: db.pixConfig?.pixKey || 'financeiro@suaempresa.com.br',
      merchantName: db.pixConfig?.merchantName || db.settings?.companyName || 'SUA EMPRESA',
      merchantCity: db.pixConfig?.merchantCity || 'SAO PAULO',
      amount: val,
      description: desc
    });
    return ` **Cobrança PIX Oficial Gerada — ${db.settings?.companyName} (R$ ${val.toFixed(2)})**\n- **Chave:** \`${pix.pixKey}\`\n- **Descrição:** ${desc}\n\n\`\`\`text\n${pix.pixCopyPaste}\n\`\`\``;
  }

  if (lower.startsWith('/enviar-zap ') || lower.startsWith('/zap ')) {
    const parts = text.split(/\s+/);
    const phone = parts[1] || '';
    const msg = parts.slice(2).join(' ');
    if (!phone || !msg) {
      return ` **Formato do comando:** \`/enviar-zap 5511999998888 Olá, tudo bem?\``;
    }
    try {
      await sendWhatsAppQrMessage(phone, msg, false, cid);
      return ` **Mensagem enviada pelo Bot do WhatsApp!**\n- **Destino:** \`+${phone.replace(/\D/g, '')}\`\n- **Conteúdo:** ${msg}`;
    } catch (err) {
      return ` **Não foi possível enviar no WhatsApp:** ${err.message}\n*(Dica: abra a aba ** Central de Bots** ou digite \`/conectar-zap\` para gerar o QR Code!)*`;
    }
  }

  if (
    lower === '/conectar-zap' ||
    lower.includes('conectar whatsapp') ||
    lower.includes('gerar qr code do whatsapp')
  ) {
    const state = await startWhatsAppQrSession(cid);
    if (state.status === 'connected') {
      return ` **Seu WhatsApp já está conectado e respondendo no automático!**\n- **Número ativo:** \`+${state.meNumber}\` (${state.meName})`;
    }
    return ` **Inicializei a conexão do WhatsApp desta empresa para você!**\nClique na aba ** WhatsApp** (ou ** Central de Bots**) no menu lateral para escanear o QR Code!`;
  }

  if (
    lower === '/ligar-bots' ||
    lower === '/ativar-bots' ||
    lower.includes('ligar todos os bots') ||
    lower.includes('ativar todos os bots') ||
    lower.includes('ligue todos os bots')
  ) {
    await toggleBotsState({ target: 'all', enabled: true, companyId: cid });
    return formatStatusTable(
      ' **PILOTO AUTOMÁTICO ATIVADO EM TODOS OS CANAIS DESTA EMPRESA!**',
      cid
    );
  }

  if (
    lower === '/pausar-bots' ||
    lower === '/desligar-bots' ||
    lower.includes('pausar todos os bots') ||
    lower.includes('desligar todos os bots')
  ) {
    await toggleBotsState({ target: 'all', enabled: false, companyId: cid });
    return formatStatusTable(
      '⏸️ **Respostas automáticas pausadas nesta empresa!**',
      cid
    );
  }

  const isTurnOn =
    lower.startsWith('/ligar ') ||
    lower.includes('ligar bot') ||
    lower.includes('ativar bot') ||
    lower.includes('acionar bot');
  const isTurnOff =
    lower.startsWith('/pausar ') ||
    lower.includes('desligar bot') ||
    lower.includes('pausar bot');

  if (isTurnOn || isTurnOff) {
    const enable = isTurnOn;
    if (lower.includes('insta')) {
      await toggleBotsState({ target: 'instagram', enabled: enable, companyId: cid });
      return formatStatusTable(
        ` **Bot do Instagram ${enable ? 'ATIVADO no automático' : 'PAUSADO'} com sucesso!**`,
        cid
      );
    }
    if (lower.includes('tele')) {
      await toggleBotsState({ target: 'telegram', enabled: enable, companyId: cid });
      return formatStatusTable(
        ` **Bot do Telegram ${enable ? 'ATIVADO no automático' : 'PAUSADO'} com sucesso!**`,
        cid
      );
    }
    if (lower.includes('whats') || lower.includes('zap')) {
      await toggleBotsState({ target: 'whatsapp', enabled: enable, companyId: cid });
      return formatStatusTable(
        ` **Bot do WhatsApp ${enable ? 'ATIVADO no automático' : 'PAUSADO'} com sucesso!**`,
        cid
      );
    }
    if (lower.includes('site') || lower.includes('widget')) {
      await toggleBotsState({ target: 'widget', enabled: enable, companyId: cid });
      return formatStatusTable(
        ` **Bot do Site/Widget ${enable ? 'ATIVADO no automático' : 'PAUSADO'} com sucesso!**`,
        cid
      );
    }
  }

  if (
    lower === '/bots' ||
    lower === '/status-bots' ||
    lower.includes('status dos bots') ||
    lower.includes('quais bots estão ligados')
  ) {
    return formatStatusTable(' **Painel de Status dos Bots desta Empresa**', cid);
  }

  return null;
}

function formatStatusTable(headerTitle, companyId = null) {
  const s = buildBotsSummary(companyId);
  const onOff = v => (v && s.globalAutoReply ? ' Automático ATIVO' : '⏸️ Pausado');

  return `${headerTitle} (**${s.companyName}**)

| Canal / Bot | Resposta Automática | Conexão / Detalhe | Mensagens |
| :--- | :--- | :--- | :--- |
| ** WhatsApp Bot** | ${onOff(s.whatsapp.autoReply)} | ${
    s.whatsapp.connectionStatus === 'connected'
      ? `Conectado (+${s.whatsapp.phone})`
      : 'Aguardando leitura QR Code'
  } | ${s.stats.whatsapp || 0} |
| ** Instagram Bot** | ${onOff(s.instagram.autoReply)} | Direct + Comentários + Stories (${s.instagram.username}) | ${
    s.stats.instagram || 0
  } |
| ** Telegram Bot** | ${onOff(s.telegram.autoReply)} | ${
    s.telegram.running ? `Online (@${s.telegram.botUsername})` : 'Aguardando Token @BotFather'
  } | ${s.stats.telegram || 0} |
| ** ChatBot Site** | ${onOff(s.widget.autoReply)} | Widget Online 24/7 | ${s.stats.widget || 0} |

 **Comandos diretos:** \`/ligar-bots\`, \`/pausar-bots\`, \`/conectar-zap\`, \`/enviar-zap 5511999998888 Olá!\``;
}
