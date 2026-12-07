import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getDb,
  saveDb,
  resetDb,
  flushAllDbsSync,
  getActiveCompanyId,
  setActiveCompanyId,
  listCompanies,
  createCompany,
  deleteCompany
} from './db.js';
import { COMPANY_NICHE_TEMPLATES, STORE_MENU_PRESETS, ALL_MENU_DEFAULT } from './companyTemplates.js';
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
import {
  getPublicSecuritySummary,
  updateSecuritySettings,
  createStudioSessionToken,
  checkStudioLoginRateLimit,
  validateStudioAdminPassword,
  isStudioRequestAuthorized,
  isExternalApiKeyValid,
  verifyMetaSignatureIfConfigured
} from './authGuard.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(
  express.json({
    limit: '50mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    }
  })
);

function resolveReqCompanyId(req) {
  const candidate =
    req.params?.companyId ||
    req.headers['x-company-id'] ||
    req.query?.companyId ||
    req.body?.companyId ||
    null;
  return candidate || getActiveCompanyId();
}

function buildBootstrapPayload(companyId = null) {
  const cid = companyId || getActiveCompanyId();
  const db = getDb(cid);
  return {
    ...db,
    activeCompanyId: cid,
    companies: listCompanies(),
    whatsappStates: getAllWhatsAppQrStates(),
    companyTemplates: COMPANY_NICHE_TEMPLATES,
    storeMenuPresets: STORE_MENU_PRESETS,
    telegramStatus: getTelegramStatus(cid),
    whatsappQrState: getWhatsAppQrState(cid),
    licenseState: getLicenseState(),
    securitySummary: getPublicSecuritySummary()
  };
}

// ============================================================================
// 0A. AUTENTICAÇÃO E PROTEÇÃO CONTRA EXPOSIÇÃO PÚBLICA NA PORTA 3001
// ============================================================================
app.get('/api/auth/status', (req, res) => {
  res.json(getPublicSecuritySummary());
});

app.post('/api/auth/login', (req, res) => {
  const ip =
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  if (!checkStudioLoginRateLimit(ip)) {
    return res
      .status(429)
      .json({ error: 'Muitas tentativas de login. Aguarde 1 minuto e tente novamente.' });
  }
  if (!validateStudioAdminPassword(req.body?.password || '')) {
    return res.status(401).json({ error: 'Senha de Administrador incorreta.' });
  }
  res.json({ ok: true, token: createStudioSessionToken() });
});

app.use('/api', (req, res, next) => {
  const p = req.path || '';
  const isPublicRoute =
    p.startsWith('/auth/login') ||
    p.startsWith('/auth/status') ||
    p.startsWith('/public/store') ||
    (p === '/widget/config' && req.method === 'GET') ||
    (p === '/widget/message' && req.method === 'POST') ||
    (p.startsWith('/widget/poll/') && req.method === 'GET') ||
    p.startsWith('/webhooks/') ||
    p === '/v1/external/chat';

  if (isPublicRoute) {
    return next();
  }

  const authCheck = isStudioRequestAuthorized(req);
  if (!authCheck.ok) {
    return res.status(401).json({
      error: authCheck.message,
      reason: authCheck.reason,
      authRequired: true
    });
  }
  next();
});

app.put('/api/auth/security', (req, res) => {
  const result = updateSecuritySettings(req.body || {});
  res.json({ ok: true, ...result });
});

// ============================================================================
// 0B. LICENCIAMENTO & TRAVA MENSAL AUTOMÁTICA (MODO CLIENTE)
// ============================================================================
app.get('/api/license/status', (req, res) => {
  res.json(getLicenseState());
});

app.post('/api/license/activate', async (req, res) => {
  const state = await refreshLicenseVerification(req.body?.licenseKey || '');
  res.json({
    ...state,
    bootstrap: buildBootstrapPayload(resolveReqCompanyId(req))
  });
});

app.post('/api/license/reverify', async (req, res) => {
  const state = await refreshLicenseVerification(null);
  res.json({
    ...state,
    bootstrap: buildBootstrapPayload(resolveReqCompanyId(req))
  });
});

app.use('/api', (req, res, next) => {
  if (
    req.path === '/bootstrap' ||
    req.path === '/inbox' ||
    req.path.startsWith('/license') ||
    req.path.startsWith('/auth') ||
    req.path.startsWith('/public/store')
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
  res.json(buildBootstrapPayload(resolveReqCompanyId(req)));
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
    if (getLicenseState().enforced && !getLicenseState().allowMultiCompany) {
      return res
        .status(403)
        .json({ error: 'Seu plano atual não inclui o módulo Multi-Empresas.' });
    }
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
      bootstrap: buildBootstrapPayload(resolveReqCompanyId(req))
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
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.settings = {
    ...db.settings,
    ...req.body,
    providers: {
      ...db.settings.providers,
      ...(req.body.providers || {})
    }
  };
  saveDb(cid);
  res.json(db.settings);
});

app.get('/api/ollama/models', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const baseUrl = (
    req.query.baseUrl ||
    db.settings.providers.ollama.baseUrl ||
    'http://localhost:11434'
  ).replace(/\/$/, '');
  try {
    const r = await fetch(`${baseUrl}/api/tags`);
    const data = await r.json();
    const models = (data.models || []).map(m => m.name);
    if (models.length > 0) {
      db.settings.providers.ollama.models = models;
      saveDb(cid);
    }
    res.json({ ok: true, models });
  } catch {
    res.json({ ok: false, error: `Ollama offline em ${baseUrl}`, models: [] });
  }
});

// ============================================================================
// 2. CONVERSATIONS & FOLDERS (CHAT STUDIO)
// ============================================================================
app.post('/api/conversations', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(conv);
});

app.patch('/api/conversations/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const conv = db.conversations.find(c => c.id === req.params.id);
  if (!conv) return res.status(404).json({ error: 'Conversa não encontrada' });
  Object.assign(conv, req.body, { updatedAt: new Date().toISOString() });
  saveDb(cid);
  res.json(conv);
});

app.delete('/api/conversations/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.conversations = db.conversations.filter(c => c.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.post('/api/folders', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const folder = {
    id: `fld-${Date.now()}`,
    name: req.body.name || 'Nova Pasta',
    color: req.body.color || '#6366f1'
  };
  db.folders.push(folder);
  saveDb(cid);
  res.json(folder);
});

app.delete('/api/folders/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.folders = db.folders.filter(f => f.id !== req.params.id);
  db.conversations.forEach(c => {
    if (c.folderId === req.params.id) c.folderId = null;
  });
  saveDb(cid);
  res.json({ ok: true });
});

// ============================================================================
// 3. CHAT COMPLETION + RAG + ARQUIVOS
// ============================================================================
app.post('/api/chat/send', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const {
    conversationId,
    content = '',
    provider,
    model,
    personaId,
    useKnowledgeBase = true,
    attachments = [],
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

  if (regenerateFromMessageId) {
    const idx = conv.messages.findIndex(m => m.id === regenerateFromMessageId);
    if (idx !== -1) {
      conv.messages = conv.messages.slice(0, idx);
    }
  } else {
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

    if (conv.messages.filter(m => m.role === 'user').length === 1 && content.trim()) {
      conv.title = content.trim().slice(0, 44) + (content.trim().length > 44 ? '…' : '');
    }
  }

  const lastUser = [...conv.messages].reverse().find(m => m.role === 'user');
  const queryText = lastUser?.content || content;
  const attachmentsText = lastUser?.attachmentsFullText || '';

  const directBotCmdReply = await tryHandleChatBotCommand(queryText, cid);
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
    saveDb(cid);
    return res.json({ conversation: conv, assistantMessage: cmdMsg });
  }

  const persona = db.personas.find(p => p.id === conv.personaId) || db.personas[0];
  const ragDocs =
    useKnowledgeBase && persona?.useRag !== false
      ? searchKnowledgeBase(queryText, db.knowledge, 3)
      : [];

  const lowerQ = queryText.toLowerCase();
  const flowsMatched = (db.flows || []).filter(
    f => f.active && (f.keywords || []).some(k => lowerQ.includes(k.toLowerCase()))
  );

  try {
    const result = await generateChatCompletion({
      companyId: cid,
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

    db.analytics.totalMessages = (db.analytics.totalMessages || 0) + 2;
    db.analytics.tokensEstimated = (db.analytics.tokensEstimated || 0) + assistantMsg.tokens;
    db.analytics.byChannel.studio = (db.analytics.byChannel.studio || 0) + 1;
    db.analytics.byProvider[result.provider] =
      (db.analytics.byProvider[result.provider] || 0) + 1;
    if (ragDocs.length > 0) {
      db.analytics.ragHits = (db.analytics.ragHits || 0) + 1;
    }

    saveDb(cid);
    res.json({ conversation: conv, assistantMessage: assistantMsg });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Falha ao gerar resposta da IA' });
  }
});

// ============================================================================
// 4. PERSONAS & PROMPTS
// ============================================================================
app.post('/api/personas', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(persona);
});

app.delete('/api/personas/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  if (req.params.id === 'omnibot') {
    return res.status(400).json({ error: 'A persona principal não pode ser removida.' });
  }
  db.personas = db.personas.filter(p => p.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.post('/api/prompts', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(prompt);
});

app.delete('/api/prompts/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.prompts = db.prompts.filter(p => p.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

// ============================================================================
// 5. KNOWLEDGE BASE (RAG) & FLOWS
// ============================================================================
app.post('/api/knowledge', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(doc);
});

app.delete('/api/knowledge/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.knowledge = db.knowledge.filter(k => k.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.post('/api/knowledge/search', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const results = searchKnowledgeBase(req.body.query || '', db.knowledge, 5);
  res.json(results);
});

app.post('/api/flows', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(flow);
});

app.delete('/api/flows/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.flows = db.flows.filter(f => f.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

// ============================================================================
// 6. OMNICHANNEL LIVE INBOX, LEADS CRM & WIDGET EMBARCÁVEL
// ============================================================================
app.get('/api/inbox', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  res.json({
    inbox: db.inbox,
    leads: db.leads,
    whatsappQrState: getWhatsAppQrState(cid),
    whatsappStates: getAllWhatsAppQrStates(),
    licenseState: getLicenseState()
  });
});

app.post('/api/inbox/:id/reply', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);

  await dispatchOperatorReplyToExternalChannel(thread, text, cid);
  res.json(thread);
});

app.patch('/api/inbox/:id/status', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const thread = db.inbox.find(t => t.id === req.params.id);
  if (!thread) return res.status(404).json({ error: 'Atendimento não encontrado' });
  if (req.body.status) thread.status = req.body.status;
  if (req.body.unread !== undefined) thread.unread = req.body.unread;
  saveDb(cid);
  res.json(thread);
});

app.post('/api/leads', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(lead);
});

app.delete('/api/leads/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.leads = db.leads.filter(l => l.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.get('/api/widget/config', (req, res) => {
  const cid = req.query.companyId || null;
  const w = getDb(cid).widget || {};
  res.json({
    title: w.title,
    subtitle: w.subtitle,
    primaryColor: w.primaryColor,
    position: w.position,
    avatar: w.avatar,
    welcomeMessage: w.welcomeMessage,
    quickReplies: w.quickReplies,
    proactiveBubble: w.proactiveBubble
  });
});

app.put('/api/widget/config', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.widget = { ...db.widget, ...req.body };
  saveDb(cid);
  res.json(db.widget);
});

app.post('/api/widget/message', async (req, res) => {
  const { sessionId, customerName, customerContact, text, channel = 'widget' } = req.body;
  const cid = resolveReqCompanyId(req);
  const result = await handleIncomingChannelMessage({
    companyId: cid,
    channel,
    externalSessionId: sessionId || `wid-${Date.now()}`,
    customerName: customerName || 'Visitante do Site',
    customerContact: customerContact || '',
    text: String(text || '').slice(0, 4000)
  });
  res.json(result);
});

app.get('/api/widget/poll/:sessionId', (req, res) => {
  const cid = req.query.companyId || null;
  const thread = getDb(cid).inbox.find(t => t.id === req.params.sessionId);
  res.json({
    thread: thread
      ? {
          id: thread.id,
          status: thread.status,
          messages: thread.messages
        }
      : null
  });
});

// ============================================================================
// 7. INTEGRAÇÕES DE CANAIS (WHATSAPP QR DIRETO, TELEGRAM, CLOUD API, DISCORD)
// ============================================================================
app.get('/api/whatsapp-qr/status', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  res.json({
    state: getWhatsAppQrState(cid),
    config: db.channels?.whatsappQr || {}
  });
});

app.post('/api/whatsapp-qr/connect', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const state = await startWhatsAppQrSession(cid);
  res.json({ state });
});

app.post('/api/whatsapp-qr/logout', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const clearChats = req.body?.clearChats !== false;
  const state = await logoutWhatsAppQrSession(cid, { clearChats });
  res.json({
    ok: true,
    state,
    bootstrap: buildBootstrapPayload(cid)
  });
});

app.put('/api/whatsapp-qr/config', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.channels.whatsappQr = {
    ...(db.channels.whatsappQr || {}),
    ...req.body
  };
  saveDb(cid);
  res.json({ config: db.channels.whatsappQr });
});

app.post('/api/whatsapp-qr/send-test', async (req, res) => {
  try {
    const cid = resolveReqCompanyId(req);
    const { phone, text } = req.body;
    const result = await sendWhatsAppQrMessage(phone, text, true, cid);
    res.json({ ...result, inbox: getDb(cid).inbox });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/channels', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.channels = {
    whatsappQr: { ...(db.channels.whatsappQr || {}), ...(req.body.whatsappQr || {}) },
    instagram: { ...(db.channels.instagram || {}), ...(req.body.instagram || {}) },
    telegram: { ...db.channels.telegram, ...(req.body.telegram || {}) },
    whatsapp: { ...db.channels.whatsapp, ...(req.body.whatsapp || {}) },
    discord: { ...db.channels.discord, ...(req.body.discord || {}) }
  };
  saveDb(cid);
  const telegramStatus = await syncTelegramBot(cid);
  res.json({ channels: db.channels, telegramStatus });
});

app.get('/api/bots/summary', (req, res) => {
  const cid = resolveReqCompanyId(req);
  res.json(buildBotsSummary(cid));
});

app.post('/api/bots/toggle', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const { target = 'all', enabled = true } = req.body;
  const summary = await toggleBotsState({ target, enabled, companyId: cid });
  res.json({ ok: true, summary, db: getDb(cid) });
});

// Auxiliar para identificar empresa do Webhook Meta quando :companyId não vier na URL
function resolveCompanyForInstagramWebhook(req) {
  if (req.params.companyId) return req.params.companyId;
  const recipientId = req.body?.entry?.[0]?.id;
  if (recipientId) {
    const matched = listCompanies().find(
      c => getDb(c.id).channels?.instagram?.igAccountId === String(recipientId)
    );
    if (matched) return matched.id;
  }
  return getActiveCompanyId();
}

function resolveCompanyForWhatsAppWebhook(req) {
  if (req.params.companyId) return req.params.companyId;
  const phoneId = req.body?.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
  if (phoneId) {
    const matched = listCompanies().find(
      c => getDb(c.id).channels?.whatsapp?.phoneNumberId === String(phoneId)
    );
    if (matched) return matched.id;
  }
  return getActiveCompanyId();
}

// Webhook Oficial Meta Instagram Graph API (com ou sem :companyId)
app.get('/api/webhooks/instagram/:companyId?', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe') {
    if (req.params.companyId) {
      const db = getDb(req.params.companyId);
      if (token === db.channels?.instagram?.verifyToken) {
        return res.status(200).send(challenge);
      }
    } else {
      const anyMatch = listCompanies().some(
        c => getDb(c.id).channels?.instagram?.verifyToken === token
      );
      if (anyMatch) return res.status(200).send(challenge);
    }
  }
  res.status(403).send('Verify token Instagram inválido');
});

app.post('/api/webhooks/instagram/:companyId?', async (req, res) => {
  try {
    const cid = resolveCompanyForInstagramWebhook(req);
    const db = getDb(cid);
    const igCfg = db.channels.instagram || {};

    if (!verifyMetaSignatureIfConfigured(req, igCfg.appSecret)) {
      return res.status(401).json({ error: 'Assinatura X-Hub-Signature-256 inválida.' });
    }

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
          companyId: cid,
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

    // 2. Comentários em Posts / Reels do Instagram
    const change = entry?.changes?.[0];
    if (change?.field === 'comments' && change?.value?.text) {
      const commentId = change.value.id;
      const fromUser = change.value.from?.username || 'seguidor_ig';
      const fromId = change.value.from?.id || commentId;
      const commentText = change.value.text;

      const result = await handleIncomingChannelMessage({
        companyId: cid,
        channel: 'instagram',
        externalSessionId: `ig-${fromId}`,
        customerName: `@${fromUser}`,
        customerContact: `@${fromUser}`,
        text: commentText,
        personaIdOverride: igCfg.personaId
      });

      if (result.repliedByBot && igCfg.accessToken) {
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

// Webhook Oficial Meta WhatsApp Cloud API (com ou sem :companyId)
app.get('/api/webhooks/whatsapp/:companyId?', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe') {
    if (req.params.companyId) {
      const db = getDb(req.params.companyId);
      if (token === db.channels?.whatsapp?.verifyToken) {
        return res.status(200).send(challenge);
      }
    } else {
      const anyMatch = listCompanies().some(
        c => getDb(c.id).channels?.whatsapp?.verifyToken === token
      );
      if (anyMatch) return res.status(200).send(challenge);
    }
  }
  res.status(403).send('Verify token inválido');
});

app.post('/api/webhooks/whatsapp/:companyId?', async (req, res) => {
  try {
    const cid = resolveCompanyForWhatsAppWebhook(req);
    const db = getDb(cid);
    const waCfg = db.channels.whatsapp || {};

    if (!verifyMetaSignatureIfConfigured(req, waCfg.appSecret)) {
      return res.status(401).json({ error: 'Assinatura X-Hub-Signature-256 inválida.' });
    }

    const entry = req.body?.entry?.[0]?.changes?.[0]?.value;
    const msg = entry?.messages?.[0];
    if (msg && msg.text?.body) {
      const from = msg.from;
      const contactName = entry?.contacts?.[0]?.profile?.name || `WhatsApp ${from}`;
      const result = await handleIncomingChannelMessage({
        companyId: cid,
        channel: 'whatsapp',
        externalSessionId: `wa-${from}`,
        customerName: contactName,
        customerContact: from,
        text: msg.text.body,
        personaIdOverride: waCfg.personaId
      });
      if (
        result.repliedByBot &&
        result.replyText &&
        waCfg.accessToken &&
        waCfg.phoneNumberId
      ) {
        await fetch(
          `https://graph.facebook.com/v20.0/${waCfg.phoneNumberId}/messages`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${waCfg.accessToken}`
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

// API Pública REST para sistemas externos (protegida por X-API-Key quando configurada)
app.post('/api/v1/external/chat', async (req, res) => {
  if (!isExternalApiKeyValid(req)) {
    return res.status(401).json({
      error: 'Chave de API externa inválida ou ausente (envie no header X-API-Key).'
    });
  }
  if (!isSystemLicensed()) {
    return res.status(402).json({ error: 'Assinatura do sistema vencida ou bloqueada.' });
  }

  const {
    sessionId = 'api-default',
    channel = 'api',
    userName = 'API User',
    message = ''
  } = req.body || {};
  const cid = resolveReqCompanyId(req);
  const result = await handleIncomingChannelMessage({
    companyId: cid,
    channel,
    externalSessionId: `ext-${sessionId}`,
    customerName: userName,
    text: String(message || '').slice(0, 4000)
  });
  res.json({
    ok: true,
    companyId: cid,
    reply: result.replyText,
    productImageUrl: result.productImageUrl || '',
    status: result.status,
    sessionId: `ext-${sessionId}`
  });
});

// Backup e Restauração do Banco da Empresa Ativa
app.post('/api/admin/import', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const updated = resetDb(req.body, cid);
  res.json({ ok: true, db: updated });
});

app.post('/api/admin/reset', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const fresh = resetDb(null, cid);
  res.json({ ok: true, db: fresh });
});

// ============================================================================
// 7B. CATÁLOGO POR CATEGORIAS, GERADOR PIX OFICIAL, CAMPANHAS & MEMÓRIA DA IA
// ============================================================================
app.put('/api/catalog/categories', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const list = Array.isArray(req.body.categories)
    ? req.body.categories.map(c => String(c || '').trim()).filter(Boolean)
    : [];
  db.categories = Array.from(new Set(list));
  saveDb(cid);
  res.json({ categories: db.categories });
});

app.post('/api/catalog', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(item);
});

app.delete('/api/catalog/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.catalog = db.catalog.filter(p => p.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.put('/api/pix/config', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.pixConfig = { ...db.pixConfig, ...req.body };
  saveDb(cid);
  res.json(db.pixConfig);
});

app.post('/api/pix/generate', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(camp);
});

app.post('/api/campaigns/:id/run', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const camp = await executeCampaignById(req.params.id, cid);
  res.json(camp || { error: 'Campanha não encontrada' });
});

app.delete('/api/campaigns/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.campaigns = db.campaigns.filter(c => c.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.post('/api/memories', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const mem = {
    id: `mem-${Date.now()}`,
    fact: req.body.fact || '',
    createdAt: new Date().toISOString()
  };
  db.memories.unshift(mem);
  saveDb(cid);
  res.json(mem);
});

app.delete('/api/memories/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.memories = db.memories.filter(m => m.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

// ============================================================================
// 7C. PERFIL DA EMPRESA, ATENDENTE HUMANO VIRTUAL, MENSAGENS ESPECÍFICAS
// ============================================================================
app.put('/api/human-profile', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json({ humanProfile: db.humanProfile, settings: db.settings });
});

app.post('/api/specific-messages', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(item);
});

app.delete('/api/specific-messages/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.specificMessages = (db.specificMessages || []).filter(m => m.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

// ============================================================================
// 7D. AGENDA INTELIGENTE DE CONSULTAS, HORÁRIOS LIVRES & LEMBRETES + MANYCHAT
// ============================================================================
app.put('/api/store-config', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const body = req.body || {};

  // Se enviou um presetId com applyPreset=true, aplica o preset completo como base!
  let basePreset = db.storeConfig || structuredClone(STORE_MENU_PRESETS.full_pro);
  if (body.applyPreset && body.presetId && STORE_MENU_PRESETS[body.presetId]) {
    basePreset = structuredClone(STORE_MENU_PRESETS[body.presetId]);
    basePreset.presetId = body.presetId;
  }

  const nextMenus = {
    ...ALL_MENU_DEFAULT,
    ...(basePreset.enabledMenus || {}),
    ...(body.enabledMenus || {}),
    settings: true
  };

  db.storeConfig = {
    ...basePreset,
    ...body,
    presetId: body.presetId || basePreset.presetId || 'custom',
    menuLabels: {
      ...(basePreset.menuLabels || {}),
      ...(body.menuLabels || {})
    },
    enabledMenus: nextMenus,
    operations: {
      ...(basePreset.operations || {}),
      ...(body.operations || {})
    }
  };
  delete db.storeConfig.applyPreset;

  // Sincroniza automaticamente o motor de agendamento com o menu de Agenda desta loja!
  db.bookingConfig = {
    ...DEFAULT_BOOKING_CONFIG,
    ...(db.bookingConfig || {}),
    enabled: Boolean(nextMenus.agenda)
  };

  saveDb(cid);
  res.json({
    ok: true,
    storeConfig: db.storeConfig,
    bookingConfig: db.bookingConfig
  });
});

app.put('/api/booking/config', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.bookingConfig = {
    ...DEFAULT_BOOKING_CONFIG,
    ...(db.bookingConfig || {}),
    ...(req.body || {})
  };
  saveDb(cid);
  res.json({ bookingConfig: db.bookingConfig });
});

app.get('/api/appointments/slots', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const date = String(req.query.date || formatLocalDateISO());
  const professional = String(req.query.professional || '');
  res.json(getDayScheduleSlots(db, date, professional));
});

app.post('/api/appointments', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.appointments = db.appointments || [];

  const date = req.body.date || formatLocalDateISO();
  const time = req.body.time || '14:00';
  const professional =
    req.body.professional ||
    db.bookingConfig?.professionals?.[0]?.name ||
    'Agenda Principal';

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

  saveDb(cid);
  res.json(item);
});

app.patch('/api/appointments/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const apt = (db.appointments || []).find(a => a.id === req.params.id);
  if (!apt) return res.status(404).json({ error: 'Agendamento não encontrado.' });

  Object.assign(apt, req.body);
  if (apt.date && apt.time) {
    apt.slot = `${formatDatePtBr(apt.date)} às ${apt.time}`;
  }
  saveDb(cid);
  res.json(apt);
});

app.post('/api/appointments/:id/remind', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
    await sendWhatsAppQrMessage(phone, msg, true, cid);
    apt.remindedAt = new Date().toISOString();
    saveDb(cid);
    res.json({ ok: true, message: 'Lembrete enviado no WhatsApp com sucesso!' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/appointments/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.appointments = (db.appointments || []).filter(a => a.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.post('/api/manychat-flows', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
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
  saveDb(cid);
  res.json(flow);
});

app.delete('/api/manychat-flows/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.manychatFlows = (db.manychatFlows || []).filter(f => f.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

// ============================================================================
// 7E. PEDIDOS, PDV BALCÃO, CUPONS DE DESCONTO, FIDELIDADE & VITRINE (/loja)
// ============================================================================
function evaluateCouponOnDb(db, rawCode = '', subtotal = 0) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { valid: false, error: 'Informe um código de cupom.' };

  const coupon = (db.coupons || []).find(
    c => c.active !== false && String(c.code || '').toUpperCase() === code
  );
  if (!coupon) {
    return { valid: false, error: 'Cupom inválido ou expirado.' };
  }
  if (coupon.maxUses > 0 && Number(coupon.usesCount || 0) >= Number(coupon.maxUses)) {
    return { valid: false, error: 'Este cupom já atingiu o limite máximo de usos.' };
  }
  if (Number(coupon.minOrder || 0) > 0 && Number(subtotal) < Number(coupon.minOrder)) {
    return {
      valid: false,
      error: `Este cupom exige pedido mínimo de R$ ${Number(coupon.minOrder).toFixed(2)}.`
    };
  }

  let discount =
    coupon.type === 'percent'
      ? Number(subtotal) * (Number(coupon.value || 0) / 100)
      : Number(coupon.value || 0);
  discount = Math.min(Number(subtotal), Math.max(0, Number(discount.toFixed(2))));

  return { valid: true, coupon, discount };
}

app.get('/api/public/store', (req, res) => {
  const cid = req.query.companyId || getActiveCompanyId();
  const db = getDb(cid);
  const activeCatalog = (db.catalog || []).filter(p => p.active !== false);
  const cats = Array.from(
    new Set([
      ...(db.categories || []),
      ...activeCatalog.map(p => p.category || 'Geral')
    ].filter(Boolean))
  );

  res.json({
    companyId: cid,
    companyName: db.settings?.companyName || 'Catálogo Oficial',
    businessNiche: db.humanProfile?.businessNiche || '',
    deliveryAndWarranty: db.humanProfile?.deliveryAndWarranty || '',
    contactPhone: db.humanProfile?.contactPhone || '',
    primaryColor: db.widget?.primaryColor || '#10b981',
    freeShippingThreshold: Number(db.storeConfig?.operations?.freeShippingThreshold || 0),
    allowStorePickup: db.storeConfig?.operations?.allowStorePickup !== false,
    orderVariationQuestion: db.storeConfig?.operations?.orderVariationQuestion || '',
    categories: cats,
    catalog: activeCatalog
  });
});

app.post('/api/public/store/validate-coupon', (req, res) => {
  const cid = req.query.companyId || req.body?.companyId || getActiveCompanyId();
  const db = getDb(cid);
  const result = evaluateCouponOnDb(db, req.body?.code, Number(req.body?.subtotal || 0));
  if (!result.valid) return res.status(400).json(result);
  res.json(result);
});

app.post('/api/public/store/checkout', async (req, res) => {
  if (!isSystemLicensed()) {
    return res.status(402).json({ error: 'Loja temporariamente indisponível.' });
  }
  const cid = req.query.companyId || req.body?.companyId || getActiveCompanyId();
  const db = getDb(cid);
  const {
    customerName = 'Cliente Loja',
    customerPhone = '',
    fulfillment = 'delivery',
    address = '',
    notes = '',
    couponCode = '',
    items = []
  } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Adicione pelo menos 1 item ao pedido.' });
  }

  // Recalcula preços a partir do catálogo oficial no servidor (evita adulteração de preço pelo navegador!)
  const validatedItems = [];
  let subtotal = 0;
  for (const rawItem of items) {
    const prod = (db.catalog || []).find(p => p.id === rawItem.id && p.active !== false);
    if (!prod) continue;
    const qty = Math.max(1, Math.min(99, Number(rawItem.qty || 1)));
    const unitPrice = Number(
      prod.promoPrice > 0 && prod.promoPrice < prod.price ? prod.promoPrice : prod.price || 0
    );
    validatedItems.push({
      id: prod.id,
      name: prod.name,
      price: unitPrice,
      qty
    });
    subtotal += unitPrice * qty;
  }

  if (!validatedItems.length) {
    return res.status(400).json({ error: 'Itens selecionados não estão mais disponíveis.' });
  }

  let discount = 0;
  let appliedCode = '';
  if (couponCode) {
    const cpnEval = evaluateCouponOnDb(db, couponCode, subtotal);
    if (cpnEval.valid) {
      discount = cpnEval.discount;
      appliedCode = cpnEval.coupon.code;
      cpnEval.coupon.usesCount = Number(cpnEval.coupon.usesCount || 0) + 1;
    }
  }

  const total = Math.max(0, Number((subtotal - discount).toFixed(2)));
  db.orders = db.orders || [];
  const nextNumber = String(1001 + db.orders.length);

  const pix = await generatePixCharge({
    pixKey: db.pixConfig?.pixKey || 'financeiro@suaempresa.com.br',
    merchantName: db.pixConfig?.merchantName || db.settings?.companyName || 'LOJA',
    merchantCity: db.pixConfig?.merchantCity || 'SAO PAULO',
    amount: total,
    txid: `PED${nextNumber}`,
    description: `Pedido #${nextNumber}`
  });

  const now = new Date().toISOString();
  const newOrder = {
    id: `ord-${Date.now()}`,
    number: nextNumber,
    customerName: String(customerName).trim().slice(0, 80),
    customerPhone: String(customerPhone).trim().slice(0, 30),
    channel: 'vitrine_online',
    fulfillment: fulfillment === 'pickup' ? 'pickup' : 'delivery',
    address: String(address || '').trim().slice(0, 220),
    notes: String(notes || '').trim().slice(0, 220),
    items: validatedItems,
    subtotal,
    discount,
    couponCode: appliedCode,
    total,
    status: 'pending_pix',
    pixCopyPaste: pix.pixCopyPaste,
    createdAt: now,
    updatedAt: now
  };
  db.orders.unshift(newOrder);

  // Registra também no CRM e no Inbox para a equipe acompanhar em tempo real!
  const cleanDigits = String(customerPhone || '').replace(/\D/g, '');
  if (cleanDigits) {
    const existsLead = (db.leads || []).some(l => String(l.phone || '').replace(/\D/g, '') === cleanDigits);
    if (!existsLead) {
      db.leads.unshift({
        id: `lead-${Date.now()}`,
        name: newOrder.customerName,
        email: '',
        phone: newOrder.customerPhone,
        channel: 'vitrine_online',
        interest: `Pedido #${nextNumber} (${validatedItems.map(i => `${i.qty}x ${i.name}`).join(', ')})`,
        dealValue: total,
        temperature: 'hot',
        status: 'Em Negociação',
        createdAt: now
      });
    }
  }

  db.inbox.unshift({
    id: `store-ord-${nextNumber}-${Date.now()}`,
    channel: 'widget',
    customerName: `${newOrder.customerName} (Pedido #${nextNumber})`,
    customerContact: newOrder.customerPhone,
    sentiment: 'hot',
    sentimentLabel: 'Novo Pedido na Vitrine Online',
    status: 'bot',
    unread: 1,
    updatedAt: now,
    messages: [
      {
        id: `im-${Date.now()}-s`,
        sender: 'customer',
        text: `Novo Pedido #${nextNumber} via Vitrine Online!\nItens: ${validatedItems
          .map(i => `${i.qty}x ${i.name}`)
          .join(', ')}\nTotal PIX: R$ ${total.toFixed(2)}\nEntrega: ${
          newOrder.fulfillment === 'pickup' ? 'Retirada na Loja' : newOrder.address || 'A combinar'
        }${newOrder.notes ? `\nObs: ${newOrder.notes}` : ''}`,
        createdAt: now
      }
    ]
  });

  saveDb(cid);
  res.json({ ok: true, order: newOrder, pix });
});

app.post('/api/orders', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.orders = db.orders || [];

  const body = req.body || {};
  const items = Array.isArray(body.items) ? body.items : [];
  const subtotal =
    body.subtotal !== undefined
      ? Number(body.subtotal)
      : items.reduce((acc, i) => acc + Number(i.price || 0) * Number(i.qty || 1), 0);

  let discount = Number(body.discount || 0);
  let couponCode = String(body.couponCode || '').trim().toUpperCase();
  if (couponCode && !body.discount) {
    const cpn = evaluateCouponOnDb(db, couponCode, subtotal);
    if (cpn.valid) {
      discount = cpn.discount;
      cpn.coupon.usesCount = Number(cpn.coupon.usesCount || 0) + 1;
    }
  }

  const total = Math.max(0, Number((subtotal - discount).toFixed(2)));
  const number = body.number || String(1001 + db.orders.length);
  const pix = await generatePixCharge({
    pixKey: db.pixConfig?.pixKey || 'financeiro@suaempresa.com.br',
    merchantName: db.pixConfig?.merchantName || db.settings?.companyName || 'LOJA',
    merchantCity: db.pixConfig?.merchantCity || 'SAO PAULO',
    amount: total,
    txid: `PED${number}`,
    description: `Pedido #${number}`
  });

  const now = new Date().toISOString();
  const order = {
    id: body.id || `ord-${Date.now()}`,
    number,
    customerName: body.customerName || 'Cliente Balcão / PDV',
    customerPhone: body.customerPhone || '',
    channel: body.channel || 'pdv',
    fulfillment: body.fulfillment || 'pickup',
    address: body.address || '',
    notes: body.notes || '',
    items,
    subtotal,
    discount,
    couponCode,
    total,
    status: body.status || 'pending_pix',
    pixCopyPaste: pix.pixCopyPaste,
    createdAt: now,
    updatedAt: now
  };

  db.orders.unshift(order);
  saveDb(cid);
  res.json({ ok: true, order, pix });
});

app.patch('/api/orders/:id', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const ord = (db.orders || []).find(o => o.id === req.params.id);
  if (!ord) return res.status(404).json({ error: 'Pedido não encontrado.' });

  const prevStatus = ord.status;
  const { notifyWhatsApp = false, ...patch } = req.body || {};
  Object.assign(ord, patch, { updatedAt: new Date().toISOString() });
  saveDb(cid);

  let whatsappSent = false;
  if (notifyWhatsApp && ord.customerPhone) {
    const digits = String(ord.customerPhone).replace(/\D/g, '');
    if (digits.length >= 10) {
      const company = db.settings?.companyName || 'Nossa Loja';
      const statusMessages = {
        paid: `Olá, *${ord.customerName}*! Pagamento do seu *Pedido #${ord.number}* confirmado aqui na *${company}*! Já estamos preparando tudo com capricho!`,
        preparing: `Olá, *${ord.customerName}*! Seu *Pedido #${ord.number}* já está em separação/preparo aqui na *${company}*!`,
        shipped:
          ord.fulfillment === 'pickup'
            ? `Boa notícia, *${ord.customerName}*! Seu *Pedido #${ord.number}* já está PRONTO para retirada aqui no balcão da *${company}*!`
            : `Oba, *${ord.customerName}*! Seu *Pedido #${ord.number}* da *${company}* acabou de SAIR PARA ENTREGA!`,
        completed: `Pedido *#${ord.number}* entregue/concluído! Muito obrigado por comprar na *${company}*, *${ord.customerName}*!${
          db.loyaltyConfig?.enabled && Number(db.loyaltyConfig?.cashbackPercent) > 0
            ? ` Você ganhou *R$ ${(
                (Number(ord.total || 0) * Number(db.loyaltyConfig.cashbackPercent)) /
                100
              ).toFixed(2)} de Cashback VIP* para sua próxima compra!`
            : ''
        }`,
        cancelled: `Olá, *${ord.customerName}*. Informamos que o *Pedido #${ord.number}* na *${company}* foi cancelado. Qualquer dúvida estamos à disposição!`
      };
      const msgToSend = statusMessages[ord.status];
      if (msgToSend && ord.status !== prevStatus) {
        try {
          const fullPhone = digits.startsWith('55') ? digits : `55${digits}`;
          await sendWhatsAppQrMessage(fullPhone, msgToSend, true, cid);
          whatsappSent = true;
        } catch {}
      }
    }
  }

  res.json({ ok: true, order: ord, whatsappSent });
});

app.delete('/api/orders/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.orders = (db.orders || []).filter(o => o.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.post('/api/coupons', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.coupons = db.coupons || [];
  const item = {
    id: req.body.id || `cpn-${Date.now()}`,
    code: String(req.body.code || 'PROMO10')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, ''),
    type: req.body.type === 'fixed' ? 'fixed' : 'percent',
    value: Math.max(0, Number(req.body.value ?? 10)),
    minOrder: Math.max(0, Number(req.body.minOrder ?? 0)),
    maxUses: Math.max(0, Number(req.body.maxUses ?? 0)),
    usesCount: Number(req.body.usesCount ?? 0),
    active: req.body.active !== false,
    description: String(req.body.description || '').trim()
  };
  const idx = db.coupons.findIndex(c => c.id === item.id);
  if (idx >= 0) db.coupons[idx] = item;
  else db.coupons.unshift(item);
  saveDb(cid);
  res.json(item);
});

app.delete('/api/coupons/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.coupons = (db.coupons || []).filter(c => c.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

app.put('/api/loyalty/config', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.loyaltyConfig = {
    ...(db.loyaltyConfig || {}),
    ...(req.body || {})
  };
  saveDb(cid);
  res.json(db.loyaltyConfig);
});

// ============================================================================
// 7F. ORDENS DE SERVIÇO TÉCNICAS (OS BANCADA / INFORMÁTICA / ASSISTÊNCIA)
// ============================================================================
app.post('/api/service-orders', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.serviceOrders = db.serviceOrders || [];

  const body = req.body || {};
  const partsTotal = Math.max(0, Number(body.partsTotal ?? 0));
  const laborTotal = Math.max(0, Number(body.laborTotal ?? 0));
  const total =
    body.total !== undefined ? Math.max(0, Number(body.total)) : Number((partsTotal + laborTotal).toFixed(2));
  const now = new Date().toISOString();

  const item = {
    id: body.id || `os-${Date.now()}`,
    osNumber: body.osNumber || String(5001 + db.serviceOrders.length),
    customerName: String(body.customerName || 'Cliente Bancada').trim(),
    customerPhone: String(body.customerPhone || '').trim(),
    deviceType: String(body.deviceType || 'Notebook / PC').trim(),
    brandModel: String(body.brandModel || '').trim(),
    serialNumber: String(body.serialNumber || '').trim(),
    accessories: String(body.accessories || 'Sem acessórios').trim(),
    devicePassword: String(body.devicePassword || '').trim(),
    reportedIssue: String(body.reportedIssue || '').trim(),
    technicalReport: String(body.technicalReport || '').trim(),
    partsTotal,
    laborTotal,
    total,
    warrantyDays: Math.max(0, Number(body.warrantyDays ?? 90)),
    status: body.status || 'received',
    createdAt: body.createdAt || now,
    updatedAt: now
  };

  const idx = db.serviceOrders.findIndex(o => o.id === item.id);
  if (idx >= 0) db.serviceOrders[idx] = item;
  else db.serviceOrders.unshift(item);

  saveDb(cid);

  let whatsappSent = false;
  if (body.notifyWhatsApp && item.customerPhone) {
    const digits = String(item.customerPhone).replace(/\D/g, '');
    if (digits.length >= 10) {
      try {
        const company = db.settings?.companyName || 'Assistência Técnica';
        const fullPhone = digits.startsWith('55') ? digits : `55${digits}`;
        const msg = `Olá, *${item.customerName}*! Confirmamos a entrada do seu equipamento (*${item.deviceType} ${item.brandModel}*) na bancada da *${company}* sob a *OS #${item.osNumber}*. Acompanhe quando quiser enviando *#${item.osNumber}* por aqui!`;
        await sendWhatsAppQrMessage(fullPhone, msg, true, cid);
        whatsappSent = true;
      } catch {}
    }
  }

  res.json({ ok: true, serviceOrder: item, whatsappSent });
});

app.patch('/api/service-orders/:id', async (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  const osItem = (db.serviceOrders || []).find(o => o.id === req.params.id);
  if (!osItem) return res.status(404).json({ error: 'Ordem de Serviço não encontrada.' });

  const prevStatus = osItem.status;
  const { notifyWhatsApp = false, ...patch } = req.body || {};
  if (patch.partsTotal !== undefined || patch.laborTotal !== undefined) {
    const p = Number(patch.partsTotal ?? osItem.partsTotal ?? 0);
    const l = Number(patch.laborTotal ?? osItem.laborTotal ?? 0);
    if (patch.total === undefined) patch.total = Number((p + l).toFixed(2));
  }
  Object.assign(osItem, patch, { updatedAt: new Date().toISOString() });
  saveDb(cid);

  let whatsappSent = false;
  if (notifyWhatsApp && osItem.customerPhone) {
    const digits = String(osItem.customerPhone).replace(/\D/g, '');
    if (digits.length >= 10) {
      const company = db.settings?.companyName || 'Assistência Técnica';
      const osMsgs = {
        received: `Olá, *${osItem.customerName}*! Confirmamos a entrada do seu equipamento (*${osItem.deviceType} ${osItem.brandModel}*) na bancada da *${company}* sob a *OS #${osItem.osNumber}*. Assim que sair o diagnóstico técnico te avisamos por aqui!`,
        diagnosing: `Olá, *${osItem.customerName}*! Seu equipamento da *OS #${osItem.osNumber}* (*${osItem.brandModel}*) já está em diagnóstico e testes na bancada da *${company}*.`,
        waiting_approval: `Olá, *${osItem.customerName}*! Concluímos o diagnóstico da sua *OS #${osItem.osNumber}* (*${osItem.brandModel}*) na *${company}*:\n\n- *Laudo Técnico:* ${osItem.technicalReport || 'Manutenção necessária'}\n- *Valor Total (Peças + Mão de Obra):* *R$ ${Number(osItem.total || 0).toFixed(2)}* (${osItem.warrantyDays} dias de garantia)\n\nResponda *"APROVO"* aqui no WhatsApp para iniciarmos o serviço agora mesmo!`,
        approved_repair: `Perfeito, *${osItem.customerName}*! Orçamento da *OS #${osItem.osNumber}* aprovado! Nossa equipe técnica da *${company}* já iniciou o reparo/upgrade do seu *${osItem.brandModel}*.`,
        ready: `Boa notícia, *${osItem.customerName}*! Seu *${osItem.deviceType} ${osItem.brandModel}* (*OS #${osItem.osNumber}*) já está *PRONTO, TESTADO E HIGIENIZADO* para retirada aqui na *${company}*!\n- *Total:* R$ ${Number(osItem.total || 0).toFixed(2)}\n- *Garantia:* ${osItem.warrantyDays} dias`,
        delivered: `Equipamento da *OS #${osItem.osNumber}* entregue! Agradecemos a confiança na *${company}*, *${osItem.customerName}*. Sua garantia técnica de *${osItem.warrantyDays} dias* já está ativa!`
      };
      const textToSend = osMsgs[osItem.status];
      if (textToSend && osItem.status !== prevStatus) {
        try {
          const fullPhone = digits.startsWith('55') ? digits : `55${digits}`;
          await sendWhatsAppQrMessage(fullPhone, textToSend, true, cid);
          whatsappSent = true;
        } catch {}
      }
    }
  }

  res.json({ ok: true, serviceOrder: osItem, whatsappSent });
});

app.delete('/api/service-orders/:id', (req, res) => {
  const cid = resolveReqCompanyId(req);
  const db = getDb(cid);
  db.serviceOrders = (db.serviceOrders || []).filter(o => o.id !== req.params.id);
  saveDb(cid);
  res.json({ ok: true });
});

// ============================================================================
// 8. ARQUIVOS ESTÁTICOS DO WIDGET, VITRINE (/loja) E BUILD DE PRODUÇÃO
// ============================================================================
const publicDir = path.join(__dirname, 'public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
  app.get(['/loja', '/loja/:companyId'], (req, res) => {
    res.sendFile(path.join(publicDir, 'loja.html'));
  });
}

const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/widget') || req.path.startsWith('/loja')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

process.on('SIGINT', () => {
  flushAllDbsSync();
  process.exit(0);
});
process.on('SIGTERM', () => {
  flushAllDbsSync();
  process.exit(0);
});

app.listen(PORT, async () => {
  console.log(`\n OmniBot Studio rodando em http://localhost:${PORT}`);
  await refreshLicenseVerification().catch(() => {});
  startLicenseHeartbeat();
  syncAllTelegramBots();
  autoResumeWhatsAppIfSaved();
  startCampaignScheduler();
});
