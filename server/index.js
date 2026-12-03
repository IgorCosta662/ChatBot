import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getDb,
  saveDb,
  resetDb,
  getActiveCompanyId,
  setActiveCompanyId,
  listCompanies,
  createCompany,
  deleteCompany
} from './db.js';
import { COMPANY_NICHE_TEMPLATES } from './companyTemplates.js';
import { searchKnowledgeBase, extractFileContent } from './ragEngine.js';
import { generateChatCompletion } from './aiProviders.js';
import {
  handleIncomingChannelMessage,
  dispatchOperatorReplyToExternalChannel,
  syncTelegramBot,
  syncAllTelegramBots,
  getTelegramStatus
} from './channels.js';
import {
  getWhatsAppQrState,
  getAllWhatsAppQrStates,
  startWhatsAppQrSession,
  logoutWhatsAppQrSession,
  sendWhatsAppQrMessage,
  autoResumeWhatsAppIfSaved
} from './whatsappQrService.js';
import {
  toggleBotsState,
  buildBotsSummary,
  tryHandleChatBotCommand
} from './botCommands.js';
import { generatePixCharge } from './pixGenerator.js';
import { executeCampaignById, startCampaignScheduler } from './campaignScheduler.js';
import {
  DEFAULT_BOOKING_CONFIG,
  getDayScheduleSlots,
  formatDatePtBr,
  formatLocalDateISO
} from './bookingEngine.js';
import {
  getLicenseState,
  isSystemLicensed,
  refreshLicenseVerification,
  startLicenseHeartbeat
} from './licenseGuard.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

function buildBootstrapPayload(companyId = null) {
  const cid = companyId || getActiveCompanyId();
  const db = getDb(cid);
  return {
    ...db,
    activeCompanyId: cid,
    companies: listCompanies(),
    whatsappStates: getAllWhatsAppQrStates(),
    companyTemplates: COMPANY_NICHE_TEMPLATES,
    telegramStatus: getTelegramStatus(cid),
    whatsappQrState: getWhatsAppQrState(cid),
    licenseState: getLicenseState()
  };
}

// ============================================================================
// 0. LICENCIAMENTO & TRAVA MENSAL AUTOMÁTICA (MODO CLIENTE)
// ============================================================================
app.get('/api/license/status', (req, res) => {
  res.json(getLicenseState());
});

app.post('/api/license/activate', async (req, res) => {
  const state = await refreshLicenseVerification(req.body?.licenseKey || '');
  res.json({
    ...state,
    bootstrap: buildBootstrapPayload()
  });
});

app.post('/api/license/reverify', async (req, res) => {
  const state = await refreshLicenseVerification(null);
  res.json({
    ...state,
    bootstrap: buildBootstrapPayload()
  });
});

// Middleware de bloqueio de API quando a assinatura está vencida/bloqueada na versão Cliente
app.use('/api', (req, res, next) => {
  if (
    req.path === '/bootstrap' ||
    req.path === '/inbox' ||
    req.path.startsWith('/license')
  ) {
    return next();
  }
  if (!isSystemLicensed()) {
    return res.status(402).json({
      error: 'Assinatura mensal vencida ou bloqueada.',
      licenseLocked: true,
      licenseState: getLicenseState()
    });
  }
  next();
});

// ============================================================================
// 1. BOOTSTRAP, MULTI-EMPRESAS & SETTINGS
// ============================================================================
app.get('/api/bootstrap', (req, res) => {
  res.json(buildBootstrapPayload());
});

app.get('/api/companies', (req, res) => {
  res.json({
    activeCompanyId: getActiveCompanyId(),
    companies: listCompanies(),
    whatsappStates: getAllWhatsAppQrStates(),
    companyTemplates: COMPANY_NICHE_TEMPLATES
  });
});

app.post('/api/companies', (req, res) => {
  try {
    const createdDb = createCompany(req.body || {});
    res.json({
      ok: true,
      companyId: createdDb.companyId,
      bootstrap: buildBootstrapPayload(createdDb.companyId)
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/companies/select', (req, res) => {
  try {
    const nextId = setActiveCompanyId(req.body?.companyId);
    res.json({
      ok: true,
      activeCompanyId: nextId,
      bootstrap: buildBootstrapPayload(nextId)
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/companies/:id/toggle', async (req, res) => {
  try {
    const { enabled = true } = req.body || {};
    await toggleBotsState({ target: 'all', enabled, companyId: req.params.id });
    res.json({
      ok: true,
      bootstrap: buildBootstrapPayload()
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/companies/:id', async (req, res) => {
  try {
    await logoutWhatsAppQrSession(req.params.id).catch(() => {});
    const nextActiveId = deleteCompany(req.params.id);
    res.json({
      ok: true,
      activeCompanyId: nextActiveId,
      bootstrap: buildBootstrapPayload(nextActiveId)
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/settings', (req, res) => {
  const db = getDb();
  db.settings = {
    ...db.settings,
    ...req.body,
    providers: {
      ...db.settings.providers,
      ...(req.body.providers || {})
    }
  };
  saveDb();
  res.json(db.settings);
});

app.get('/api/ollama/models', async (req, res) => {
  const db = getDb();
  const baseUrl = (req.query.baseUrl || db.settings.providers.ollama.baseUrl || 'http://localhost:11434').replace(/\/$/, '');
  try {
    const r = await fetch(`${baseUrl}/api/tags`);
    const data = await r.json();
    const models = (data.models || []).map(m => m.name);
    if (models.length > 0) {
      db.settings.providers.ollama.models = models;
      saveDb();
    }
    res.json({ ok: true, models });
  } catch (err) {
    res.json({ ok: false, error: `Ollama offline em ${baseUrl}`, models: [] });
  }
});

// ============================================================================
// 2. CONVERSATIONS & FOLDERS (CHAT STUDIO)
// ============================================================================
app.post('/api/conversations', (req, res) => {
  const db = getDb();
  const now = new Date().toISOString();
  const conv = {
    id: `conv-${Date.now()}`,
    title: req.body.title || 'Nova Conversa',
    folderId: req.body.folderId || null,
    pinned: false,
    personaId: req.body.personaId || 'omnibot',
    provider: req.body.provider || db.settings.activeProvider,
    model: req.body.model || db.settings.activeModel,
    createdAt: now,
    updatedAt: now,
    messages: []
  };
  db.conversations.unshift(conv);
  saveDb();
  res.json(conv);
});

app.patch('/api/conversations/:id', (req, res) => {
  const db = getDb();
  const conv = db.conversations.find(c => c.id === req.params.id);
  if (!conv) return res.status(404).json({ error: 'Conversa não encontrada' });
  Object.assign(conv, req.body, { updatedAt: new Date().toISOString() });
  saveDb();
  res.json(conv);
});

app.delete('/api/conversations/:id', (req, res) => {
  const db = getDb();
  db.conversations = db.conversations.filter(c => c.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.post('/api/folders', (req, res) => {
  const db = getDb();
  const folder = {
    id: `fld-${Date.now()}`,
    name: req.body.name || 'Nova Pasta',
    color: req.body.color || '#6366f1'
  };
  db.folders.push(folder);
  saveDb();
  res.json(folder);
});

app.delete('/api/folders/:id', (req, res) => {
  const db = getDb();
  db.folders = db.folders.filter(f => f.id !== req.params.id);
  db.conversations.forEach(c => {
    if (c.folderId === req.params.id) c.folderId = null;
  });
  saveDb();
  res.json({ ok: true });
});

// ============================================================================
// 3. CHAT COMPLETION + STREAMING SIMULADO/REAL + RAG + ARQUIVOS
// ============================================================================
app.post('/api/chat/send', async (req, res) => {
  const db = getDb();
  const {
    conversationId,
    content = '',
    provider,
    model,
    personaId,
    useKnowledgeBase = true,
    attachments = [], // [{ name, mimeType, size, base64Data }]
    regenerateFromMessageId = null
  } = req.body;

  let conv = db.conversations.find(c => c.id === conversationId);
  if (!conv) {
    const now = new Date().toISOString();
    conv = {
      id: conversationId || `conv-${Date.now()}`,
      title: content.slice(0, 42) || 'Nova Conversa',
      folderId: null,
      pinned: false,
      personaId: personaId || 'omnibot',
      provider: provider || db.settings.activeProvider,
      model: model || db.settings.activeModel,
      createdAt: now,
      updatedAt: now,
      messages: []
    };
    db.conversations.unshift(conv);
  }

  if (personaId) conv.personaId = personaId;
  if (provider) conv.provider = provider;
  if (model) conv.model = model;

  // Se for regeneração, remove mensagens a partir do ID indicado
  if (regenerateFromMessageId) {
    const idx = conv.messages.findIndex(m => m.id === regenerateFromMessageId);
    if (idx !== -1) {
      conv.messages = conv.messages.slice(0, idx);
    }
  } else {
    // Extrai texto de anexos se houver
    const processedAttachments = [];
    let combinedAttachmentsText = '';

    for (const att of attachments) {
      const extracted = await extractFileContent(att);
      if (extracted && !att.mimeType?.startsWith('image/')) {
        combinedAttachmentsText += `\n--- Arquivo: ${att.name} ---\n${extracted}\n`;
      }
      processedAttachments.push({
        name: att.name,
        mimeType: att.mimeType,
        size: att.size,
        previewUrl: att.mimeType?.startsWith('image/') ? att.base64Data : null,
        extractedSnippet: extracted ? extracted.slice(0, 300) : ''
      });
    }

    const userMsg = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content,
      attachments: processedAttachments,
      attachmentsFullText: combinedAttachmentsText,
      createdAt: new Date().toISOString()
    };
    conv.messages.push(userMsg);

    // Atualiza título automaticamente na primeira mensagem
    if (conv.messages.filter(m => m.role === 'user').length === 1 && content.trim()) {
      conv.title = content.trim().slice(0, 44) + (content.trim().length > 44 ? '…' : '');
    }
  }

  const lastUser = [...conv.messages].reverse().find(m => m.role === 'user');
  const queryText = lastUser?.content || content;
  const attachmentsText = lastUser?.attachmentsFullText || '';

  // Verifica primeiro se o usuário acionou um comando direto de controle dos Bots no chat!
  const directBotCmdReply = await tryHandleChatBotCommand(queryText);
  if (directBotCmdReply) {
    const cmdMsg = {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      content: directBotCmdReply,
      provider: 'omnibot-controller',
      model: 'bot-manager',
      ragSources: [],
      tokens: 40,
      createdAt: new Date().toISOString()
    };
    conv.messages.push(cmdMsg);
    conv.updatedAt = cmdMsg.createdAt;
    saveDb();
    return res.json({ conversation: conv, assistantMessage: cmdMsg });
  }

  const persona = db.personas.find(p => p.id === conv.personaId) || db.personas[0];
  const ragDocs =
    useKnowledgeBase && (persona?.useRag !== false)
      ? searchKnowledgeBase(queryText, db.knowledge, 3)
      : [];

  const lowerQ = queryText.toLowerCase();
  const flowsMatched = (db.flows || []).filter(
    f => f.active && (f.keywords || []).some(k => lowerQ.includes(k.toLowerCase()))
  );

  try {
    const result = await generateChatCompletion({
      provider: provider || conv.provider || db.settings.activeProvider,
      model: model || conv.model || db.settings.activeModel,
      settings: db.settings,
      messages: conv.messages.map(m => ({ role: m.role, content: m.content })),
      persona,
      ragDocs,
      flowsMatched,
      attachments,
      attachmentsText
    });

    const assistantMsg = {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      content: result.text,
      provider: result.provider,
      model: result.model,
      ragSources: ragDocs.map(d => d.title),
      tokens: Math.ceil((queryText.length + result.text.length) / 4),
      createdAt: new Date().toISOString()
    };

    conv.messages.push(assistantMsg);
    conv.updatedAt = assistantMsg.createdAt;

    // Métricas
    db.analytics.totalMessages = (db.analytics.totalMessages || 0) + 2;
    db.analytics.tokensEstimated = (db.analytics.tokensEstimated || 0) + assistantMsg.tokens;
    db.analytics.byChannel.studio = (db.analytics.byChannel.studio || 0) + 1;
    db.analytics.byProvider[result.provider] =
      (db.analytics.byProvider[result.provider] || 0) + 1;
    if (ragDocs.length > 0) {
      db.analytics.ragHits = (db.analytics.ragHits || 0) + 1;
    }

    saveDb();
    res.json({ conversation: conv, assistantMessage: assistantMsg });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Falha ao gerar resposta da IA' });
  }
});

// ============================================================================
// 4. PERSONAS & PROMPTS
// ============================================================================
app.post('/api/personas', (req, res) => {
  const db = getDb();
  const persona = {
    id: req.body.id || `prs-${Date.now()}`,
    name: req.body.name || 'Novo Agente',
    role: req.body.role || 'Especialista Customizado',
    avatar: req.body.avatar || '',
    color: req.body.color || '#6366f1',
    temperature: Number(req.body.temperature ?? 0.7),
    useRag: req.body.useRag !== false,
    systemPrompt: req.body.systemPrompt || 'Você é um especialista prestativo.'
  };
  const existingIdx = db.personas.findIndex(p => p.id === persona.id);
  if (existingIdx >= 0) db.personas[existingIdx] = persona;
  else db.personas.push(persona);
  saveDb();
  res.json(persona);
});

app.delete('/api/personas/:id', (req, res) => {
  const db = getDb();
  if (req.params.id === 'omnibot') {
    return res.status(400).json({ error: 'A persona principal não pode ser removida.' });
  }
  db.personas = db.personas.filter(p => p.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.post('/api/prompts', (req, res) => {
  const db = getDb();
  const prompt = {
    id: req.body.id || `prm-${Date.now()}`,
    command: req.body.command?.startsWith('/') ? req.body.command : `/${req.body.command || 'atalho'}`,
    title: req.body.title || 'Novo Prompt',
    category: req.body.category || 'Geral',
    content: req.body.content || ''
  };
  const idx = db.prompts.findIndex(p => p.id === prompt.id);
  if (idx >= 0) db.prompts[idx] = prompt;
  else db.prompts.unshift(prompt);
  saveDb();
  res.json(prompt);
});

app.delete('/api/prompts/:id', (req, res) => {
  const db = getDb();
  db.prompts = db.prompts.filter(p => p.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

// ============================================================================
// 5. KNOWLEDGE BASE (RAG) & UPLOAD DE DOCUMENTOS + FLOWS
// ============================================================================
app.post('/api/knowledge', async (req, res) => {
  const db = getDb();
  let content = req.body.content || '';

  if (req.body.file) {
    content = await extractFileContent(req.body.file);
  }

  const doc = {
    id: req.body.id || `kb-${Date.now()}`,
    title: req.body.title || req.body.file?.name || 'Documento sem título',
    category: req.body.category || 'Geral',
    source: req.body.file ? req.body.file.name : 'manual',
    updatedAt: new Date().toISOString(),
    content
  };

  const idx = db.knowledge.findIndex(k => k.id === doc.id);
  if (idx >= 0) db.knowledge[idx] = doc;
  else db.knowledge.unshift(doc);
  saveDb();
  res.json(doc);
});

app.delete('/api/knowledge/:id', (req, res) => {
  const db = getDb();
  db.knowledge = db.knowledge.filter(k => k.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.post('/api/knowledge/search', (req, res) => {
  const db = getDb();
  const results = searchKnowledgeBase(req.body.query || '', db.knowledge, 5);
  res.json(results);
});

app.post('/api/flows', (req, res) => {
  const db = getDb();
  const flow = {
    id: req.body.id || `flw-${Date.now()}`,
    name: req.body.name || 'Nova Regra Comercial',
    active: req.body.active !== false,
    keywords: Array.isArray(req.body.keywords)
      ? req.body.keywords
      : String(req.body.keywords || '')
          .split(',')
          .map(s => s.trim())
          .filter(Boolean),
    action: req.body.action || 'direct_reply',
    response: req.body.response || '',
    responseHint: req.body.responseHint || ''
  };
  const idx = db.flows.findIndex(f => f.id === flow.id);
  if (idx >= 0) db.flows[idx] = flow;
  else db.flows.unshift(flow);
  saveDb();
  res.json(flow);
});

app.delete('/api/flows/:id', (req, res) => {
  const db = getDb();
  db.flows = db.flows.filter(f => f.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

// ============================================================================
// 6. OMNICHANNEL LIVE INBOX, LEADS CRM & WIDGET EMBARCÁVEL
// ============================================================================
app.get('/api/inbox', (req, res) => {
  const db = getDb();
  res.json({
    inbox: db.inbox,
    leads: db.leads,
    whatsappQrState: getWhatsAppQrState(),
    whatsappStates: getAllWhatsAppQrStates(),
    licenseState: getLicenseState()
  });
});

app.post('/api/inbox/:id/reply', async (req, res) => {
  const db = getDb();
  const thread = db.inbox.find(t => t.id === req.params.id);
  if (!thread) return res.status(404).json({ error: 'Atendimento não encontrado' });

  const { text, setHuman = true } = req.body;
  if (setHuman) thread.status = 'human';
  thread.unread = 0;
  thread.updatedAt = new Date().toISOString();
  thread.messages.push({
    id: `im-${Date.now()}-op`,
    sender: 'operator',
    text,
    createdAt: thread.updatedAt
  });
  saveDb();

  await dispatchOperatorReplyToExternalChannel(thread, text);
  res.json(thread);
});

app.patch('/api/inbox/:id/status', (req, res) => {
  const db = getDb();
  const thread = db.inbox.find(t => t.id === req.params.id);
  if (!thread) return res.status(404).json({ error: 'Atendimento não encontrado' });
  if (req.body.status) thread.status = req.body.status;
  if (req.body.unread !== undefined) thread.unread = req.body.unread;
  saveDb();
  res.json(thread);
});

app.post('/api/leads', (req, res) => {
  const db = getDb();
  const lead = {
    id: req.body.id || `lead-${Date.now()}`,
    name: req.body.name || 'Sem nome',
    email: req.body.email || '',
    phone: req.body.phone || '',
    channel: req.body.channel || 'manual',
    interest: req.body.interest || '',
    status: req.body.status || 'Novo',
    createdAt: req.body.createdAt || new Date().toISOString()
  };
  const idx = db.leads.findIndex(l => l.id === lead.id);
  if (idx >= 0) db.leads[idx] = lead;
  else db.leads.unshift(lead);
  saveDb();
  res.json(lead);
});

app.delete('/api/leads/:id', (req, res) => {
  const db = getDb();
  db.leads = db.leads.filter(l => l.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

// Configurações e endpoints públicos do Widget Embarcável (suporta ?companyId=...)
app.get('/api/widget/config', (req, res) => {
  const cid = req.query.companyId || null;
  res.json(getDb(cid).widget);
});

app.put('/api/widget/config', (req, res) => {
  const db = getDb();
  db.widget = { ...db.widget, ...req.body };
  saveDb();
  res.json(db.widget);
});

app.post('/api/widget/message', async (req, res) => {
  const { sessionId, customerName, customerContact, text, channel = 'widget', companyId = null } = req.body;
  const result = await handleIncomingChannelMessage({
    companyId: companyId || req.query.companyId || null,
    channel,
    externalSessionId: sessionId || `wid-${Date.now()}`,
    customerName: customerName || 'Visitante do Site',
    customerContact: customerContact || '',
    text
  });
  res.json(result);
});

app.get('/api/widget/poll/:sessionId', (req, res) => {
  const cid = req.query.companyId || null;
  const thread = getDb(cid).inbox.find(t => t.id === req.params.sessionId);
  res.json({ thread: thread || null });
});

// ============================================================================
// 7. INTEGRAÇÕES DE CANAIS (WHATSAPP QR DIRETO, TELEGRAM, CLOUD API, DISCORD)
// ============================================================================
app.get('/api/whatsapp-qr/status', (req, res) => {
  const db = getDb();
  res.json({
    state: getWhatsAppQrState(),
    config: db.channels?.whatsappQr || {}
  });
});

app.post('/api/whatsapp-qr/connect', async (req, res) => {
  const state = await startWhatsAppQrSession();
  res.json({ state });
});

app.post('/api/whatsapp-qr/logout', async (req, res) => {
  const clearChats = req.body?.clearChats !== false;
  const state = await logoutWhatsAppQrSession(null, { clearChats });
  res.json({
    ok: true,
    state,
    bootstrap: buildBootstrapPayload()
  });
});

app.put('/api/whatsapp-qr/config', (req, res) => {
  const db = getDb();
  db.channels.whatsappQr = {
    ...(db.channels.whatsappQr || {}),
    ...req.body
  };
  saveDb();
  res.json({ config: db.channels.whatsappQr });
});

app.post('/api/whatsapp-qr/send-test', async (req, res) => {
  try {
    const { phone, text } = req.body;
    const result = await sendWhatsAppQrMessage(phone, text, true);
    res.json({ ...result, inbox: getDb().inbox });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/channels', async (req, res) => {
  const db = getDb();
  db.channels = {
    whatsappQr: { ...(db.channels.whatsappQr || {}), ...(req.body.whatsappQr || {}) },
    instagram: { ...(db.channels.instagram || {}), ...(req.body.instagram || {}) },
    telegram: { ...db.channels.telegram, ...(req.body.telegram || {}) },
    whatsapp: { ...db.channels.whatsapp, ...(req.body.whatsapp || {}) },
    discord: { ...db.channels.discord, ...(req.body.discord || {}) }
  };
  saveDb();
  const telegramStatus = await syncTelegramBot();
  res.json({ channels: db.channels, telegramStatus });
});

// Central Unificada de Acionamento de Bots (Liga/Desliga Individual ou Geral)
app.get('/api/bots/summary', (req, res) => {
  res.json(buildBotsSummary());
});

app.post('/api/bots/toggle', async (req, res) => {
  const { target = 'all', enabled = true } = req.body;
  const summary = await toggleBotsState({ target, enabled });
  res.json({ ok: true, summary, db: getDb() });
});

// Webhook Oficial Meta Instagram Graph API (Direct, Comentários e Menções no Story!)
app.get('/api/webhooks/instagram', (req, res) => {
  const db = getDb();
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === db.channels.instagram?.verifyToken) {
    return res.status(200).send(challenge);
  }
  res.status(403).send('Verify token Instagram inválido');
});

app.post('/api/webhooks/instagram', async (req, res) => {
  try {
    const db = getDb();
    const igCfg = db.channels.instagram || {};
    const entry = req.body?.entry?.[0];

    // 1. Mensagem no Direct ou Menção nos Stories
    const messagingEvent = entry?.messaging?.[0];
    if (messagingEvent && !messagingEvent.message?.is_echo) {
      const senderId = messagingEvent.sender?.id;
      const isStoryMention =
        messagingEvent.message?.attachments?.[0]?.type === 'story_mention';
      const incomingText = isStoryMention
        ? '[STORY_MENTION] Marcou você no Story!'
        : messagingEvent.message?.text || '';

      if (senderId && incomingText) {
        const result = await handleIncomingChannelMessage({
          channel: 'instagram',
          externalSessionId: `ig-${senderId}`,
          customerName: `Instagram @${senderId.slice(-5)}`,
          customerContact: `ig:${senderId}`,
          text: incomingText,
          personaIdOverride: igCfg.personaId
        });

        if (result.repliedByBot && result.replyText && igCfg.accessToken) {
          const endpointId = igCfg.igAccountId?.trim() || 'me';
          await fetch(`https://graph.facebook.com/v20.0/${endpointId}/messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${igCfg.accessToken}`
            },
            body: JSON.stringify({
              recipient: { id: senderId },
              message: { text: result.replyText }
            })
          }).catch(() => {});
        }
      }
    }

    // 2. Comentários em Posts / Reels do Instagram (Gatilho estilo ManyChat!)
    const change = entry?.changes?.[0];
    if (change?.field === 'comments' && change?.value?.text) {
      const commentId = change.value.id;
      const fromUser = change.value.from?.username || 'seguidor_ig';
      const fromId = change.value.from?.id || commentId;
      const commentText = change.value.text;

      const result = await handleIncomingChannelMessage({
        channel: 'instagram',
        externalSessionId: `ig-${fromId}`,
        customerName: `@${fromUser}`,
        customerContact: `@${fromUser}`,
        text: commentText,
        personaIdOverride: igCfg.personaId
      });

      if (result.repliedByBot && igCfg.accessToken) {
        // Responde o comentário publicamente se configurado
        if (result.publicCommentReply && commentId) {
          await fetch(`https://graph.facebook.com/v20.0/${commentId}/replies`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${igCfg.accessToken}`
            },
            body: JSON.stringify({ message: result.publicCommentReply })
          }).catch(() => {});
        }
        // Envia o Direct privado (Private Reply ao comentário)
        if (result.replyText && commentId) {
          const endpointId = igCfg.igAccountId?.trim() || 'me';
          await fetch(`https://graph.facebook.com/v20.0/${endpointId}/messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${igCfg.accessToken}`
            },
            body: JSON.stringify({
              recipient: { comment_id: commentId },
              message: { text: result.replyText }
            })
          }).catch(() => {});
        }
      }
    }

    res.sendStatus(200);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Webhook Oficial Meta WhatsApp Cloud API (Verificação GET + Mensagens POST)
app.get('/api/webhooks/whatsapp', (req, res) => {
  const db = getDb();
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === db.channels.whatsapp.verifyToken) {
    return res.status(200).send(challenge);
  }
  res.status(403).send('Verify token inválido');
});

app.post('/api/webhooks/whatsapp', async (req, res) => {
  try {
    const db = getDb();
    const entry = req.body?.entry?.[0]?.changes?.[0]?.value;
    const msg = entry?.messages?.[0];
    if (msg && msg.text?.body) {
      const from = msg.from;
      const contactName = entry?.contacts?.[0]?.profile?.name || `WhatsApp ${from}`;
      const result = await handleIncomingChannelMessage({
        channel: 'whatsapp',
        externalSessionId: `wa-${from}`,
        customerName: contactName,
        customerContact: from,
        text: msg.text.body,
        personaIdOverride: db.channels.whatsapp.personaId
      });
      if (
        result.repliedByBot &&
        result.replyText &&
        db.channels.whatsapp.accessToken &&
        db.channels.whatsapp.phoneNumberId
      ) {
        await fetch(
          `https://graph.facebook.com/v20.0/${db.channels.whatsapp.phoneNumberId}/messages`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${db.channels.whatsapp.accessToken}`
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: from,
              type: 'text',
              text: { body: result.replyText }
            })
          }
        ).catch(() => {});
      }
    }
    res.sendStatus(200);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API Pública REST para desenvolvedores conectarem qualquer sistema externo
app.post('/api/v1/external/chat', async (req, res) => {
  const {
    companyId = null,
    sessionId = 'api-default',
    channel = 'api',
    userName = 'API User',
    message = ''
  } = req.body;
  const result = await handleIncomingChannelMessage({
    companyId: companyId || req.query.companyId || null,
    channel,
    externalSessionId: `ext-${sessionId}`,
    customerName: userName,
    text: message
  });
  res.json({
    ok: true,
    reply: result.replyText,
    productImageUrl: result.productImageUrl || '',
    status: result.status,
    sessionId: `ext-${sessionId}`
  });
});

// Backup e Restauração do Banco
app.post('/api/admin/import', (req, res) => {
  const updated = resetDb(req.body);
  res.json({ ok: true, db: updated });
});

app.post('/api/admin/reset', (req, res) => {
  const fresh = resetDb(null);
  res.json({ ok: true, db: fresh });
});

// ============================================================================
// 7B. CATÁLOGO POR CATEGORIAS, GERADOR PIX OFICIAL, CAMPANHAS & MEMÓRIA DA IA
// ============================================================================
app.put('/api/catalog/categories', (req, res) => {
  const db = getDb();
  const list = Array.isArray(req.body.categories)
    ? req.body.categories.map(c => String(c || '').trim()).filter(Boolean)
    : [];
  db.categories = Array.from(new Set(list));
  saveDb();
  res.json({ categories: db.categories });
});

app.post('/api/catalog', (req, res) => {
  const db = getDb();
  const categoryClean = String(req.body.category || 'Geral').trim() || 'Geral';
  const item = {
    id: req.body.id || `prd-${Date.now()}`,
    name: req.body.name || 'Novo Produto',
    category: categoryClean,
    itemType: req.body.itemType === 'service' ? 'service' : 'product',
    price: Number(req.body.price ?? 0),
    promoPrice: Number(req.body.promoPrice ?? 0),
    stock: req.body.stock !== undefined ? String(req.body.stock) : 'Disponível',
    imageUrl: req.body.imageUrl ? String(req.body.imageUrl).trim() : '',
    checkoutUrl: req.body.checkoutUrl ? String(req.body.checkoutUrl).trim() : '',
    active: req.body.active !== false,
    description: req.body.description || ''
  };
  if (!Array.isArray(db.categories)) db.categories = [];
  if (!db.categories.includes(categoryClean)) {
    db.categories.push(categoryClean);
  }
  const idx = db.catalog.findIndex(p => p.id === item.id);
  if (idx >= 0) db.catalog[idx] = item;
  else db.catalog.unshift(item);
  saveDb();
  res.json(item);
});

app.delete('/api/catalog/:id', (req, res) => {
  const db = getDb();
  db.catalog = db.catalog.filter(p => p.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.put('/api/pix/config', (req, res) => {
  const db = getDb();
  db.pixConfig = { ...db.pixConfig, ...req.body };
  saveDb();
  res.json(db.pixConfig);
});

app.post('/api/pix/generate', async (req, res) => {
  const db = getDb();
  const charge = await generatePixCharge({
    pixKey: req.body.pixKey || db.pixConfig?.pixKey,
    merchantName: req.body.merchantName || db.pixConfig?.merchantName,
    merchantCity: req.body.merchantCity || db.pixConfig?.merchantCity,
    amount: req.body.amount,
    description: req.body.description
  });
  res.json(charge);
});

app.post('/api/campaigns', (req, res) => {
  const db = getDb();
  const camp = {
    id: req.body.id || `cmp-${Date.now()}`,
    name: req.body.name || 'Nova Campanha',
    channel: req.body.channel || 'whatsapp',
    messageTemplate: req.body.messageTemplate || '',
    delaySeconds: Number(req.body.delaySeconds ?? 3),
    scheduledFor: req.body.scheduledFor || '',
    customNumbers: Array.isArray(req.body.customNumbers)
      ? req.body.customNumbers
      : String(req.body.customNumbers || '')
          .split(',')
          .map(s => s.trim())
          .filter(Boolean),
    status: req.body.scheduledFor ? 'scheduled' : 'draft',
    sentCount: 0,
    failedCount: 0,
    totalTargets: 0,
    createdAt: new Date().toISOString()
  };
  const idx = db.campaigns.findIndex(c => c.id === camp.id);
  if (idx >= 0) db.campaigns[idx] = camp;
  else db.campaigns.unshift(camp);
  saveDb();
  res.json(camp);
});

app.post('/api/campaigns/:id/run', async (req, res) => {
  const camp = await executeCampaignById(req.params.id);
  res.json(camp || { error: 'Campanha não encontrada' });
});

app.delete('/api/campaigns/:id', (req, res) => {
  const db = getDb();
  db.campaigns = db.campaigns.filter(c => c.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.post('/api/memories', (req, res) => {
  const db = getDb();
  const mem = {
    id: `mem-${Date.now()}`,
    fact: req.body.fact || '',
    createdAt: new Date().toISOString()
  };
  db.memories.unshift(mem);
  saveDb();
  res.json(mem);
});

app.delete('/api/memories/:id', (req, res) => {
  const db = getDb();
  db.memories = db.memories.filter(m => m.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

// ============================================================================
// 7C. PERFIL DA EMPRESA, ATENDENTE HUMANO VIRTUAL, MENSAGENS ESPECÍFICAS & MANYCHAT
// ============================================================================
app.put('/api/human-profile', (req, res) => {
  const db = getDb();
  if (req.body.companyName !== undefined && req.body.companyName.trim()) {
    const cName = req.body.companyName.trim();
    db.settings.companyName = cName;
    db.pixConfig.merchantName = cName.slice(0, 25);
    db.widget.title = `${cName} • Atendimento`;
    const attName = req.body.attendantName || db.humanProfile?.attendantName || 'Sofia';
    db.widget.welcomeMessage = `Olá! Bem-vindo(a) à ${cName}! Aqui é ${attName}, como posso ajudar você hoje?`;
  }
  db.humanProfile = {
    ...db.humanProfile,
    ...req.body,
    objectionScripts: {
      ...(db.humanProfile?.objectionScripts || {}),
      ...(req.body.objectionScripts || {})
    }
  };
  saveDb();
  res.json({ humanProfile: db.humanProfile, settings: db.settings });
});

app.post('/api/specific-messages', (req, res) => {
  const db = getDb();
  db.specificMessages = db.specificMessages || [];
  const item = {
    id: req.body.id || `spc-${Date.now()}`,
    title: req.body.title || 'Nova Mensagem Específica',
    triggers: req.body.triggers || '',
    reply: req.body.reply || '',
    active: req.body.active !== false
  };
  const idx = db.specificMessages.findIndex(m => m.id === item.id);
  if (idx >= 0) db.specificMessages[idx] = item;
  else db.specificMessages.unshift(item);
  saveDb();
  res.json(item);
});

app.delete('/api/specific-messages/:id', (req, res) => {
  const db = getDb();
  db.specificMessages = (db.specificMessages || []).filter(m => m.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

// ============================================================================
// 7D. AGENDA INTELIGENTE DE CONSULTAS, ATENDIMENTOS, HORÁRIOS LIVRES & LEMBRETES
// ============================================================================
app.put('/api/booking/config', (req, res) => {
  const db = getDb();
  db.bookingConfig = {
    ...DEFAULT_BOOKING_CONFIG,
    ...(db.bookingConfig || {}),
    ...(req.body || {})
  };
  saveDb();
  res.json({ bookingConfig: db.bookingConfig });
});

app.get('/api/appointments/slots', (req, res) => {
  const db = getDb();
  const date = String(req.query.date || formatLocalDateISO());
  const professional = String(req.query.professional || '');
  res.json(getDayScheduleSlots(db, date, professional));
});

app.post('/api/appointments', (req, res) => {
  const db = getDb();
  db.appointments = db.appointments || [];

  const date = req.body.date || formatLocalDateISO();
  const time = req.body.time || '14:00';
  const professional =
    req.body.professional ||
    db.bookingConfig?.professionals?.[0]?.name ||
    'Agenda Principal';

  // Verifica conflito de horário (exceto quando editando o próprio agendamento)
  const conflict = db.appointments.find(
    a =>
      a.id !== req.body.id &&
      a.status !== 'Cancelado' &&
      a.date === date &&
      a.time === time &&
      (!a.professional || a.professional === professional)
  );
  if (conflict) {
    return res.status(400).json({
      error: `Este horário (${time}) já está reservado para ${conflict.customerName} com ${professional}.`
    });
  }

  const slot = `${formatDatePtBr(date)} às ${time}`;
  const item = {
    id: req.body.id || `apt-${Date.now()}`,
    customerName: req.body.customerName || 'Cliente',
    customerPhone: req.body.customerPhone || '',
    serviceName:
      req.body.serviceName ||
      db.bookingConfig?.bookingLabel ||
      'Atendimento / Consulta',
    professional,
    price: Number(req.body.price ?? 0),
    date,
    time,
    slot,
    notes: req.body.notes || '',
    status: req.body.status || 'Confirmado',
    createdAt: req.body.createdAt || new Date().toISOString()
  };

  const idx = db.appointments.findIndex(a => a.id === item.id);
  if (idx >= 0) db.appointments[idx] = item;
  else db.appointments.unshift(item);

  saveDb();
  res.json(item);
});

app.patch('/api/appointments/:id', (req, res) => {
  const db = getDb();
  const apt = (db.appointments || []).find(a => a.id === req.params.id);
  if (!apt) return res.status(404).json({ error: 'Agendamento não encontrado.' });

  Object.assign(apt, req.body);
  if (apt.date && apt.time) {
    apt.slot = `${formatDatePtBr(apt.date)} às ${apt.time}`;
  }
  saveDb();
  res.json(apt);
});

app.post('/api/appointments/:id/remind', async (req, res) => {
  const db = getDb();
  const apt = (db.appointments || []).find(a => a.id === req.params.id);
  if (!apt) return res.status(404).json({ error: 'Agendamento não encontrado.' });

  const phone = String(apt.customerPhone || '').replace(/\D/g, '');
  if (!phone) {
    return res.status(400).json({
      error: 'Este agendamento não possui telefone de WhatsApp cadastrado.'
    });
  }

  const company = db.settings?.companyName || 'Nossa Empresa';
  const attendant = db.humanProfile?.attendantName || 'Atendimento';
  const msg = `Olá, *${apt.customerName}*! Aqui é ${attendant}, da *${company}*. Passando para confirmar seu agendamento de *${apt.serviceName || 'atendimento'}* marcado para *${apt.slot}* (${apt.professional || 'Equipe'}). Podemos confirmar sua presença?`;

  try {
    await sendWhatsAppQrMessage(phone, msg, true);
    apt.remindedAt = new Date().toISOString();
    saveDb();
    res.json({ ok: true, message: 'Lembrete enviado no WhatsApp com sucesso!' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/appointments/:id', (req, res) => {
  const db = getDb();
  db.appointments = (db.appointments || []).filter(a => a.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.post('/api/manychat-flows', (req, res) => {
  const db = getDb();
  db.manychatFlows = db.manychatFlows || [];
  const flow = {
    id: req.body.id || `mc-${Date.now()}`,
    name: req.body.name || 'Novo Funil ManyChat',
    active: req.body.active !== false,
    channels: req.body.channels || ['all'],
    matchType: req.body.matchType || 'contains',
    triggerKeywords: Array.isArray(req.body.triggerKeywords)
      ? req.body.triggerKeywords
      : String(req.body.triggerKeywords || '')
          .split(',')
          .map(s => s.trim())
          .filter(Boolean),
    publicCommentReply: req.body.publicCommentReply || '',
    runsCount: Number(req.body.runsCount || 0),
    steps: Array.isArray(req.body.steps) ? req.body.steps : []
  };
  const idx = db.manychatFlows.findIndex(f => f.id === flow.id);
  if (idx >= 0) db.manychatFlows[idx] = flow;
  else db.manychatFlows.unshift(flow);
  saveDb();
  res.json(flow);
});

app.delete('/api/manychat-flows/:id', (req, res) => {
  const db = getDb();
  db.manychatFlows = (db.manychatFlows || []).filter(f => f.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

// ============================================================================
// 8. ARQUIVOS ESTÁTICOS DO WIDGET E BUILD DE PRODUÇÃO
// ============================================================================
const publicDir = path.join(__dirname, 'public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
}

const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/widget')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, async () => {
  console.log(`\n OmniBot Studio rodando em http://localhost:${PORT}`);
  await refreshLicenseVerification().catch(() => {});
  startLicenseHeartbeat();
  syncAllTelegramBots();
  autoResumeWhatsAppIfSaved();
  startCampaignScheduler();
});
