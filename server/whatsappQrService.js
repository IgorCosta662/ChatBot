import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';
import pino from 'pino';
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import { getDb, saveDb, getActiveCompanyId, listCompanies } from './db.js';
import { handleIncomingChannelMessage } from './channels.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LEGACY_AUTH_DIR = path.join(__dirname, '..', 'data', 'wa-session');
const MULTI_AUTH_BASE = path.join(__dirname, '..', 'data', 'wa-sessions');

// Mapa de sessões simultâneas por empresa (cada empresa roda seu próprio WhatsApp 24h)
const sessionsMap = new Map();

function createInitialState() {
  return {
    status: 'disconnected', // 'disconnected' | 'connecting' | 'qr_ready' | 'connected'
    qrDataUrl: null,
    meNumber: '',
    meName: '',
    syncedChatsCount: 0,
    lastError: null,
    connectedAt: null
  };
}

function getAuthDirForCompany(companyId) {
  if (companyId === 'comp-main' && fs.existsSync(path.join(LEGACY_AUTH_DIR, 'creds.json'))) {
    return LEGACY_AUTH_DIR;
  }
  return path.join(MULTI_AUTH_BASE, companyId);
}

function getSessionEntry(companyId = null) {
  const cid = companyId || getActiveCompanyId();
  if (!sessionsMap.has(cid)) {
    sessionsMap.set(cid, {
      companyId: cid,
      sock: null,
      starting: false,
      manualDisconnecting: false,
      reconnectTimer: null,
      sentBySystemIds: new Set(),
      contactNames: new Map(),
      state: createInitialState()
    });
  }
  return sessionsMap.get(cid);
}

export function getWhatsAppQrState(companyId = null) {
  return getSessionEntry(companyId).state;
}

export function getAllWhatsAppQrStates() {
  const result = {};
  for (const comp of listCompanies()) {
    result[comp.id] = getSessionEntry(comp.id).state;
  }
  return result;
}

function cleanDigits(str = '') {
  return String(str).replace(/\D/g, '');
}

function extractTextFromBaileysMessage(msg) {
  const m = msg?.message;
  if (!m) return '';
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.buttonsResponseMessage?.selectedDisplayText ||
    m.listResponseMessage?.title ||
    (m.imageMessage ? ' [Imagem]' : '') ||
    (m.audioMessage ? ' [Áudio de Voz]' : '') ||
    (m.videoMessage ? ' [Vídeo]' : '') ||
    (m.documentMessage ? ` [${m.documentMessage.fileName || 'Documento'}]` : '') ||
    (m.stickerMessage ? ' [Figurinha]' : '') ||
    ''
  ).trim();
}

function isIgnoredJid(jid = '') {
  return !jid || jid === 'status@broadcast' || jid.endsWith('@newsletter') || jid.endsWith('@broadcast');
}

function upsertHistoryMessageIntoInbox(db, entry, msg) {
  const remoteJid = msg?.key?.remoteJid || '';
  if (isIgnoredJid(remoteJid)) return false;

  const text = extractTextFromBaileysMessage(msg);
  if (!text) return false;

  const displayJid = msg.key?.remoteJidAlt || remoteJid;
  const digits = cleanDigits(displayJid.split('@')[0]);
  const isGroup = remoteJid.endsWith('@g.us');
  const knownName =
    entry.contactNames.get(remoteJid) ||
    entry.contactNames.get(displayJid) ||
    (!msg.key?.fromMe ? msg.pushName : '') ||
    (isGroup ? `Grupo ${digits.slice(-6)}` : `+${digits || remoteJid.split('@')[0]}`);

  const externalSessionId = `waqr-${remoteJid}`;
  const tsMs = Number(msg.messageTimestamp || 0) * 1000 || Date.now();
  const isoTime = new Date(tsMs).toISOString();
  const msgUniqueId = `wa-${msg.key?.id || tsMs}`;

  let thread = db.inbox.find(t => t.id === externalSessionId);
  if (!thread) {
    thread = {
      id: externalSessionId,
      channel: 'whatsapp',
      customerName: knownName,
      customerContact: isGroup ? 'Grupo WhatsApp' : `+${digits}`,
      isGroup,
      status: 'bot',
      unread: 0,
      updatedAt: isoTime,
      messages: []
    };
    db.inbox.push(thread);
  } else if (knownName && (thread.customerName.startsWith('+') || thread.customerName.startsWith('Grupo'))) {
    thread.customerName = knownName;
  }

  if (!thread.messages.some(m => m.id === msgUniqueId)) {
    thread.messages.push({
      id: msgUniqueId,
      sender: msg.key?.fromMe ? 'operator' : 'customer',
      text,
      createdAt: isoTime
    });
    thread.messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    if (thread.messages.length > 40) {
      thread.messages = thread.messages.slice(-40);
    }
    if (new Date(isoTime) > new Date(thread.updatedAt || 0)) {
      thread.updatedAt = isoTime;
    }
    return true;
  }
  return false;
}

function trackSystemMessageId(sentBySystemIds, id) {
  if (!id) return;
  sentBySystemIds.add(id);
  if (sentBySystemIds.size > 500) {
    const oldest = sentBySystemIds.values().next().value;
    if (oldest !== undefined) sentBySystemIds.delete(oldest);
  }
}

async function sendBaileysPayload(entry, jid, text, imageUrl = '') {
  const { sock, sentBySystemIds } = entry;
  if (!sock) return null;

  const cleanImg = String(imageUrl || '').trim();
  if (cleanImg) {
    try {
      let imagePayload = null;
      if (cleanImg.startsWith('data:image/')) {
        const b64 = cleanImg.includes(',') ? cleanImg.split(',')[1] : cleanImg;
        imagePayload = Buffer.from(b64, 'base64');
      } else if (cleanImg.startsWith('http://') || cleanImg.startsWith('https://')) {
        imagePayload = { url: cleanImg };
      }

      if (imagePayload) {
        const sentImg = await sock.sendMessage(jid, {
          image: imagePayload,
          caption: text
        });
        trackSystemMessageId(sentBySystemIds, sentImg?.key?.id);
        return sentImg;
      }
    } catch {
      // Se a imagem falhar ao carregar, garante envio do texto de venda normalmente
    }
  }

  const sent = await sock.sendMessage(jid, { text });
  trackSystemMessageId(sentBySystemIds, sent?.key?.id);
  return sent;
}

/**
 * Inicia (ou reconecta) a sessão direta do WhatsApp Web via QR Code para uma empresa específica
 */
export async function startWhatsAppQrSession(companyId = null) {
  const entry = getSessionEntry(companyId);
  const cid = entry.companyId;

  if (entry.starting) return entry.state;
  if (entry.sock && entry.state.status === 'connected') return entry.state;

  entry.manualDisconnecting = false;
  if (entry.reconnectTimer) {
    clearTimeout(entry.reconnectTimer);
    entry.reconnectTimer = null;
  }

  entry.starting = true;
  entry.state = {
    ...entry.state,
    status: 'connecting',
    qrDataUrl: null,
    lastError: null
  };

  const authDir = getAuthDirForCompany(cid);

  try {
    if (!fs.existsSync(authDir)) {
      fs.mkdirSync(authDir, { recursive: true });
    }

    const { state, saveCreds } = await useMultiFileAuthState(authDir);

    let version;
    try {
      const latest = await fetchLatestBaileysVersion();
      version = latest.version;
    } catch {
      version = undefined;
    }

    const logger = pino({ level: 'silent' });
    const cdbBoot = getDb(cid);
    const browserLabel = cdbBoot?.settings?.companyName || 'OmniBot Studio';

    const sock = makeWASocket({
      ...(version ? { version } : {}),
      auth: state,
      logger,
      printQRInTerminal: false,
      browser: [browserLabel.slice(0, 24), 'Chrome', '120.0.0'],
      syncFullHistory: true,
      markOnlineOnConnect: true
    });

    entry.sock = sock;
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('contacts.upsert', contacts => {
      const db = getDb(cid);
      let updated = false;
      for (const c of contacts || []) {
        const label = c.name || c.notify || c.verifiedName;
        if (c.id && label) {
          entry.contactNames.set(c.id, label);
          const th = db.inbox.find(t => t.id === `waqr-${c.id}`);
          if (th && th.customerName !== label) {
            th.customerName = label;
            updated = true;
          }
        }
      }
      if (updated) saveDb(cid);
    });

    sock.ev.on('chats.upsert', chats => {
      const db = getDb(cid);
      let changed = false;
      for (const ch of (chats || []).slice(0, 30)) {
        if (isIgnoredJid(ch.id)) continue;
        if (ch.name) entry.contactNames.set(ch.id, ch.name);
        const extId = `waqr-${ch.id}`;
        if (!db.inbox.some(t => t.id === extId)) {
          const digits = cleanDigits(ch.id.split('@')[0]);
          const isGroup = ch.id.endsWith('@g.us');
          db.inbox.push({
            id: extId,
            channel: 'whatsapp',
            customerName:
              ch.name ||
              entry.contactNames.get(ch.id) ||
              (isGroup ? `Grupo ${digits.slice(-5)}` : `+${digits}`),
            customerContact: isGroup ? 'Grupo WhatsApp' : `+${digits}`,
            isGroup,
            status: 'bot',
            unread: Number(ch.unreadCount || 0),
            updatedAt: ch.conversationTimestamp
              ? new Date(Number(ch.conversationTimestamp) * 1000).toISOString()
              : new Date().toISOString(),
            messages: []
          });
          changed = true;
        }
      }
      if (changed) {
        db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        entry.state.syncedChatsCount = db.inbox.filter(t => t.channel === 'whatsapp').length;
        saveDb(cid);
      }
    });

    sock.ev.on('messaging-history.set', ({ chats = [], contacts = [], messages = [] }) => {
      const db = getDb(cid);
      for (const c of contacts) {
        const label = c.name || c.notify || c.verifiedName;
        if (c.id && label) entry.contactNames.set(c.id, label);
      }
      for (const ch of chats) {
        if (ch.id && ch.name) entry.contactNames.set(ch.id, ch.name);
      }
      const recentSlice = messages.slice(-120);
      let added = false;
      for (const m of recentSlice) {
        if (upsertHistoryMessageIntoInbox(db, entry, m)) added = true;
      }
      if (added) {
        db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        entry.state.syncedChatsCount = db.inbox.filter(t => t.channel === 'whatsapp').length;
        saveDb(cid);
      }
    });

    sock.ev.on('connection.update', async update => {
      // Ignora eventos atrasados se o usuário já pediu para desconectar ou trocou de socket
      if (entry.manualDisconnecting || entry.sock !== sock) return;

      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          const dataUrl = await QRCode.toDataURL(qr, {
            margin: 2,
            width: 300,
            color: { dark: '#0f172a', light: '#ffffff' }
          });
          if (entry.manualDisconnecting) return;
          entry.state = {
            ...entry.state,
            status: 'qr_ready',
            qrDataUrl: dataUrl,
            lastError: null
          };
        } catch (err) {
          entry.state.lastError = err.message;
        }
      }

      if (connection === 'open') {
        const rawId = sock?.user?.id || '';
        const numberOnly = rawId.split(':')[0].split('@')[0];
        const db = getDb(cid);
        entry.state = {
          status: 'connected',
          qrDataUrl: null,
          meNumber: numberOnly,
          meName: sock?.user?.name || 'WhatsApp Conectado',
          syncedChatsCount: db.inbox.filter(t => t.channel === 'whatsapp').length,
          lastError: null,
          connectedAt: new Date().toISOString()
        };
        console.log(` [${db.settings?.companyName || cid}] WhatsApp conectado: +${numberOnly}`);
      }

      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut || entry.manualDisconnecting;
        entry.sock = null;

        if (loggedOut) {
          try {
            fs.rmSync(authDir, { recursive: true, force: true });
          } catch {}
          // Remove conversas sincronizadas do aparelho para sair da tela quando desconectado pelo celular
          const db = getDb(cid);
          db.inbox = (db.inbox || []).filter(t => !String(t.id || '').startsWith('waqr-'));
          saveDb(cid);

          entry.state = {
            status: 'disconnected',
            qrDataUrl: null,
            meNumber: '',
            meName: '',
            syncedChatsCount: 0,
            lastError: null,
            connectedAt: null
          };
        } else {
          entry.state = {
            ...entry.state,
            status: 'connecting',
            qrDataUrl: null,
            lastError: 'Reconectando ao WhatsApp...'
          };
          if (entry.reconnectTimer) clearTimeout(entry.reconnectTimer);
          entry.reconnectTimer = setTimeout(() => {
            entry.reconnectTimer = null;
            if (!entry.manualDisconnecting) {
              startWhatsAppQrSession(cid).catch(() => {});
            }
          }, 3500);
        }
      }
    });

    const bootTimeSec = Math.floor(Date.now() / 1000) - 5;

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      const db = getDb(cid);

      if (type !== 'notify') {
        let changed = false;
        for (const m of (messages || []).slice(-60)) {
          if (upsertHistoryMessageIntoInbox(db, entry, m)) changed = true;
        }
        if (changed) {
          db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
          entry.state.syncedChatsCount = db.inbox.filter(t => t.channel === 'whatsapp').length;
          saveDb(cid);
        }
        return;
      }

      for (const msg of messages || []) {
        try {
          if (!msg.message) continue;
          const remoteJid = msg.key?.remoteJid || '';
          if (isIgnoredJid(remoteJid)) continue;

          if (msg.key.fromMe) {
            if (entry.sentBySystemIds.has(msg.key.id)) continue;
            if (upsertHistoryMessageIntoInbox(db, entry, msg)) {
              db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
              saveDb(cid);
            }
            continue;
          }

          const msgTs = Number(msg.messageTimestamp || 0);
          if (msgTs && msgTs < bootTimeSec) {
            if (upsertHistoryMessageIntoInbox(db, entry, msg)) saveDb(cid);
            continue;
          }

          const qrCfg = db.channels?.whatsappQr || {};
          const isGroup = remoteJid.endsWith('@g.us');
          const text = extractTextFromBaileysMessage(msg);
          if (!text) continue;

          const displayJid = msg.key.remoteJidAlt || remoteJid;
          const senderDigits = cleanDigits(displayJid.split('@')[0]);
          const pushName =
            msg.pushName ||
            entry.contactNames.get(remoteJid) ||
            (isGroup ? `Grupo ${senderDigits.slice(-5)}` : `+${senderDigits}`);

          if (isGroup && qrCfg.ignoreGroups !== false) {
            upsertHistoryMessageIntoInbox(db, entry, msg);
            saveDb(cid);
            continue;
          }

          const blockedList = String(qrCfg.blockedNumbers || '')
            .split(',')
            .map(cleanDigits)
            .filter(Boolean);
          if (blockedList.some(num => senderDigits.endsWith(num) || num.endsWith(senderDigits))) {
            upsertHistoryMessageIntoInbox(db, entry, msg);
            saveDb(cid);
            continue;
          }

          let shouldAutoReply =
            qrCfg.autoReplyEnabled !== false && db.settings?.globalAutoReply !== false;

          if (shouldAutoReply && qrCfg.replyMode === 'whitelist') {
            const allowedList = String(qrCfg.allowedNumbers || '')
              .split(',')
              .map(cleanDigits)
              .filter(Boolean);
            const isAllowed = allowedList.some(
              num => senderDigits.endsWith(num) || num.endsWith(senderDigits)
            );
            if (!isAllowed) shouldAutoReply = false;
          }

          let cleanedUserText = text;
          if (shouldAutoReply && qrCfg.replyMode === 'keyword_prefix') {
            const kw = (qrCfg.triggerKeyword || '#bot').trim().toLowerCase();
            if (kw && !text.toLowerCase().includes(kw)) {
              shouldAutoReply = false;
            } else if (kw && text.toLowerCase().startsWith(kw)) {
              cleanedUserText = text.slice(kw.length).trim() || 'Olá!';
            }
          }

          const externalSessionId = `waqr-${remoteJid}`;

          if (!shouldAutoReply) {
            upsertHistoryMessageIntoInbox(db, entry, msg);
            db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
            saveDb(cid);
            continue;
          }

          try {
            await sock.sendPresenceUpdate('composing', remoteJid);
          } catch {}

          const delay = Math.min(4000, Math.max(400, Number(qrCfg.typingDelayMs ?? 1000)));
          await new Promise(r => setTimeout(r, delay));

          const result = await handleIncomingChannelMessage({
            companyId: cid,
            channel: 'whatsapp',
            externalSessionId,
            customerName: pushName,
            customerContact: `+${senderDigits}`,
            text: cleanedUserText,
            personaIdOverride: qrCfg.personaId || 'sales-closer'
          });

          try {
            await sock.sendPresenceUpdate('paused', remoteJid);
          } catch {}

          if (result.repliedByBot && result.replyText && entry.sock) {
            await sendBaileysPayload(entry, remoteJid, result.replyText, result.productImageUrl || '');
          }
        } catch (err) {
          console.error(`Erro ao processar mensagem WhatsApp QR (${cid}):`, err.message);
        }
      }
    });
  } catch (err) {
    entry.state = {
      ...entry.state,
      status: 'disconnected',
      lastError: err.message
    };
  } finally {
    entry.starting = false;
  }

  return entry.state;
}

export async function logoutWhatsAppQrSession(companyId = null, { clearChats = true } = {}) {
  const entry = getSessionEntry(companyId);
  const cid = entry.companyId;
  const authDir = getAuthDirForCompany(cid);

  // 1. Trava imediatamente qualquer reconexão automática ou escrita de credenciais
  entry.manualDisconnecting = true;
  entry.starting = false;
  if (entry.reconnectTimer) {
    clearTimeout(entry.reconnectTimer);
    entry.reconnectTimer = null;
  }

  const activeSock = entry.sock;
  entry.sock = null;
  entry.state = createInitialState();
  entry.contactNames.clear();
  entry.sentBySystemIds.clear();

  // 2. Desanexa listeners antes de encerrar e aplica timeout curto (2s) para nunca travar a resposta
  if (activeSock) {
    try {
      activeSock.ev?.removeAllListeners?.('connection.update');
      activeSock.ev?.removeAllListeners?.('creds.update');
      activeSock.ev?.removeAllListeners?.('messages.upsert');
      activeSock.ev?.removeAllListeners?.('chats.upsert');
      activeSock.ev?.removeAllListeners?.('contacts.upsert');
      activeSock.ev?.removeAllListeners?.('messaging-history.set');
    } catch {}

    try {
      await Promise.race([
        activeSock.logout().catch(() => {}),
        new Promise(resolve => setTimeout(resolve, 2000))
      ]);
    } catch {}

    try {
      activeSock.end?.(undefined);
    } catch {}
    try {
      activeSock.ws?.close?.();
    } catch {}
  }

  // 3. Apaga credenciais salvas em disco (tanto diretório novo quanto legado se for comp-main)
  try {
    fs.rmSync(authDir, { recursive: true, force: true });
  } catch {}
  if (cid === 'comp-main') {
    try {
      fs.rmSync(LEGACY_AUTH_DIR, { recursive: true, force: true });
    } catch {}
    try {
      fs.rmSync(path.join(MULTI_AUTH_BASE, 'comp-main'), { recursive: true, force: true });
    } catch {}
  }

  // 4. Limpa as conversas sincronizadas do aparelho para saírem imediatamente da tela
  if (clearChats) {
    const db = getDb(cid);
    db.inbox = (db.inbox || []).filter(
      t => !(t.channel === 'whatsapp' || String(t.id || '').startsWith('waqr-'))
    );
    saveDb(cid);
  }

  entry.state = createInitialState();
  return entry.state;
}

export async function sendWhatsAppQrMessage(
  targetJidOrPhone,
  text,
  recordInInbox = false,
  companyId = null,
  imageUrl = ''
) {
  const entry = getSessionEntry(companyId);
  const cid = entry.companyId;

  if (!entry.sock || entry.state.status !== 'connected') {
    throw new Error('O WhatsApp via QR Code desta empresa não está conectado no momento.');
  }

  let jid = targetJidOrPhone;
  if (!jid.includes('@')) {
    const digits = cleanDigits(jid);
    if (!digits) throw new Error('Número de telefone inválido.');
    jid = `${digits}@s.whatsapp.net`;
  }

  await sendBaileysPayload(entry, jid, text, imageUrl);

  if (recordInInbox) {
    const db = getDb(cid);
    const extId = `waqr-${jid}`;
    const now = new Date().toISOString();
    const digits = cleanDigits(jid.split('@')[0]);
    let thread = db.inbox.find(t => t.id === extId);
    if (!thread) {
      thread = {
        id: extId,
        channel: 'whatsapp',
        customerName: entry.contactNames.get(jid) || `+${digits}`,
        customerContact: `+${digits}`,
        status: 'human',
        unread: 0,
        updatedAt: now,
        messages: []
      };
      db.inbox.unshift(thread);
    }
    thread.updatedAt = now;
    thread.messages.push({
      id: `im-${Date.now()}-op`,
      sender: 'operator',
      text,
      createdAt: now
    });
    saveDb(cid);
  }

  return { ok: true, jid };
}

/**
 * Reconecta automaticamente TODAS as empresas que possuem sessão salva de WhatsApp
 * para rodarem simultaneamente 24/7!
 */
export function autoResumeWhatsAppIfSaved() {
  for (const comp of listCompanies()) {
    const authDir = getAuthDirForCompany(comp.id);
    const credsFile = path.join(authDir, 'creds.json');
    if (fs.existsSync(credsFile)) {
      console.log(` [${comp.name}] Sessão salva do WhatsApp encontrada! Reconectando...`);
      startWhatsAppQrSession(comp.id).catch(() => {});
    }
  }
}
