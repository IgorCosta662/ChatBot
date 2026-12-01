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
import { getDb, saveDb } from './db.js';
import { handleIncomingChannelMessage } from './channels.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUTH_DIR = path.join(__dirname, '..', 'data', 'wa-session');

let sock = null;
let starting = false;
const sentBySystemIds = new Set();
const contactNames = new Map();

let waState = {
  status: 'disconnected', // 'disconnected' | 'connecting' | 'qr_ready' | 'connected'
  qrDataUrl: null,
  meNumber: '',
  meName: '',
  syncedChatsCount: 0,
  lastError: null,
  connectedAt: null
};

export function getWhatsAppQrState() {
  return waState;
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

function upsertHistoryMessageIntoInbox(db, msg) {
  const remoteJid = msg?.key?.remoteJid || '';
  if (isIgnoredJid(remoteJid)) return false;

  // Por padrão sincroniza conversas individuais e grupos recentes de forma limpa
  const text = extractTextFromBaileysMessage(msg);
  if (!text) return false;

  const displayJid = msg.key?.remoteJidAlt || remoteJid;
  const digits = cleanDigits(displayJid.split('@')[0]);
  const isGroup = remoteJid.endsWith('@g.us');
  const knownName =
    contactNames.get(remoteJid) ||
    contactNames.get(displayJid) ||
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
    // Mantém mensagens ordenadas por horário e limita as últimas 40 por conversa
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

/**
 * Inicia (ou reconecta) a sessão direta do WhatsApp Web via QR Code
 * com sincronização automática das conversas na tela!
 */
export async function startWhatsAppQrSession() {
  if (starting) return waState;
  if (sock && waState.status === 'connected') return waState;

  starting = true;
  waState = {
    ...waState,
    status: 'connecting',
    qrDataUrl: null,
    lastError: null
  };

  try {
    if (!fs.existsSync(AUTH_DIR)) {
      fs.mkdirSync(AUTH_DIR, { recursive: true });
    }

    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

    let version;
    try {
      const latest = await fetchLatestBaileysVersion();
      version = latest.version;
    } catch {
      version = undefined;
    }

    const logger = pino({ level: 'silent' });

    sock = makeWASocket({
      ...(version ? { version } : {}),
      auth: state,
      logger,
      printQRInTerminal: false,
      browser: ['OmniBot Studio', 'Chrome', '120.0.0'],
      syncFullHistory: true,
      markOnlineOnConnect: true
    });

    sock.ev.on('creds.update', saveCreds);

    // Salva nomes dos contatos e chats sincronizados
    sock.ev.on('contacts.upsert', contacts => {
      const db = getDb();
      let updated = false;
      for (const c of contacts || []) {
        const label = c.name || c.notify || c.verifiedName;
        if (c.id && label) {
          contactNames.set(c.id, label);
          const th = db.inbox.find(t => t.id === `waqr-${c.id}`);
          if (th && th.customerName !== label) {
            th.customerName = label;
            updated = true;
          }
        }
      }
      if (updated) saveDb();
    });

    sock.ev.on('chats.upsert', chats => {
      const db = getDb();
      let changed = false;
      for (const ch of (chats || []).slice(0, 30)) {
        if (isIgnoredJid(ch.id)) continue;
        if (ch.name) contactNames.set(ch.id, ch.name);
        const extId = `waqr-${ch.id}`;
        if (!db.inbox.some(t => t.id === extId)) {
          const digits = cleanDigits(ch.id.split('@')[0]);
          const isGroup = ch.id.endsWith('@g.us');
          db.inbox.push({
            id: extId,
            channel: 'whatsapp',
            customerName: ch.name || contactNames.get(ch.id) || (isGroup ? `Grupo ${digits.slice(-5)}` : `+${digits}`),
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
        waState.syncedChatsCount = db.inbox.filter(t => t.channel === 'whatsapp').length;
        saveDb();
      }
    });

    // Sincroniza histórico recente ao conectar o QR Code para a tela do WhatsApp já abrir cheia!
    sock.ev.on('messaging-history.set', ({ chats = [], contacts = [], messages = [] }) => {
      const db = getDb();
      for (const c of contacts) {
        const label = c.name || c.notify || c.verifiedName;
        if (c.id && label) contactNames.set(c.id, label);
      }
      for (const ch of chats) {
        if (ch.id && ch.name) contactNames.set(ch.id, ch.name);
      }
      // Carrega as últimas 120 mensagens do histórico recente sem disparar auto-reply
      const recentSlice = messages.slice(-120);
      let added = false;
      for (const m of recentSlice) {
        if (upsertHistoryMessageIntoInbox(db, m)) added = true;
      }
      if (added) {
        db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        waState.syncedChatsCount = db.inbox.filter(t => t.channel === 'whatsapp').length;
        saveDb();
      }
    });

    sock.ev.on('connection.update', async update => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          const dataUrl = await QRCode.toDataURL(qr, {
            margin: 2,
            width: 300,
            color: { dark: '#0f172a', light: '#ffffff' }
          });
          waState = {
            ...waState,
            status: 'qr_ready',
            qrDataUrl: dataUrl,
            lastError: null
          };
        } catch (err) {
          waState.lastError = err.message;
        }
      }

      if (connection === 'open') {
        const rawId = sock?.user?.id || '';
        const numberOnly = rawId.split(':')[0].split('@')[0];
        const db = getDb();
        waState = {
          status: 'connected',
          qrDataUrl: null,
          meNumber: numberOnly,
          meName: sock?.user?.name || 'WhatsApp Conectado',
          syncedChatsCount: db.inbox.filter(t => t.channel === 'whatsapp').length,
          lastError: null,
          connectedAt: new Date().toISOString()
        };
        console.log(` WhatsApp conectado com sucesso: +${numberOnly}`);
      }

      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        sock = null;

        if (loggedOut) {
          try {
            fs.rmSync(AUTH_DIR, { recursive: true, force: true });
          } catch {}
          waState = {
            status: 'disconnected',
            qrDataUrl: null,
            meNumber: '',
            meName: '',
            syncedChatsCount: 0,
            lastError: 'Sessão encerrada pelo aparelho celular.',
            connectedAt: null
          };
        } else {
          waState = {
            ...waState,
            status: 'connecting',
            qrDataUrl: null,
            lastError: 'Reconectando ao WhatsApp...'
          };
          setTimeout(() => {
            startWhatsAppQrSession().catch(() => {});
          }, 3500);
        }
      }
    });

    const bootTimeSec = Math.floor(Date.now() / 1000) - 5;

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      const db = getDb();

      // Se forem mensagens de sincronização ('append'), apenas exibe na tela sem auto-responder!
      if (type !== 'notify') {
        let changed = false;
        for (const m of (messages || []).slice(-60)) {
          if (upsertHistoryMessageIntoInbox(db, m)) changed = true;
        }
        if (changed) {
          db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
          waState.syncedChatsCount = db.inbox.filter(t => t.channel === 'whatsapp').length;
          saveDb();
        }
        return;
      }

      for (const msg of messages || []) {
        try {
          if (!msg.message) continue;
          const remoteJid = msg.key?.remoteJid || '';
          if (isIgnoredJid(remoteJid)) continue;

          // Se foi enviada pelo próprio aparelho (celular físico) e não pelo sistema, mostra na tela!
          if (msg.key.fromMe) {
            if (sentBySystemIds.has(msg.key.id)) continue;
            if (upsertHistoryMessageIntoInbox(db, msg)) {
              db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
              saveDb();
            }
            continue;
          }

          // Mensagens anteriores ao boot são exibidas na tela mas não respondidas automaticamente
          const msgTs = Number(msg.messageTimestamp || 0);
          if (msgTs && msgTs < bootTimeSec) {
            if (upsertHistoryMessageIntoInbox(db, msg)) saveDb();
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
            contactNames.get(remoteJid) ||
            (isGroup ? `Grupo ${senderDigits.slice(-5)}` : `+${senderDigits}`);

          // Se for grupo e ignoreGroups estiver ativo, mostra na tela do WhatsApp mas não responde com IA!
          if (isGroup && qrCfg.ignoreGroups !== false) {
            upsertHistoryMessageIntoInbox(db, msg);
            saveDb();
            continue;
          }

          // Verifica números bloqueados
          const blockedList = String(qrCfg.blockedNumbers || '')
            .split(',')
            .map(cleanDigits)
            .filter(Boolean);
          if (blockedList.some(num => senderDigits.endsWith(num) || num.endsWith(senderDigits))) {
            upsertHistoryMessageIntoInbox(db, msg);
            saveDb();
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
            upsertHistoryMessageIntoInbox(db, msg);
            db.inbox.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
            saveDb();
            continue;
          }

          try {
            await sock.sendPresenceUpdate('composing', remoteJid);
          } catch {}

          const delay = Math.min(4000, Math.max(400, Number(qrCfg.typingDelayMs ?? 1000)));
          await new Promise(r => setTimeout(r, delay));

          const result = await handleIncomingChannelMessage({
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

          if (result.repliedByBot && result.replyText && sock) {
            const sent = await sock.sendMessage(remoteJid, { text: result.replyText });
            if (sent?.key?.id) sentBySystemIds.add(sent.key.id);
          }
        } catch (err) {
          console.error('Erro ao processar mensagem WhatsApp QR:', err.message);
        }
      }
    });
  } catch (err) {
    waState = {
      ...waState,
      status: 'disconnected',
      lastError: err.message
    };
  } finally {
    starting = false;
  }

  return waState;
}

export async function logoutWhatsAppQrSession() {
  try {
    if (sock) {
      await sock.logout().catch(() => {});
      sock.end?.();
      sock = null;
    }
  } catch {}
  try {
    fs.rmSync(AUTH_DIR, { recursive: true, force: true });
  } catch {}

  waState = {
    status: 'disconnected',
    qrDataUrl: null,
    meNumber: '',
    meName: '',
    syncedChatsCount: 0,
    lastError: null,
    connectedAt: null
  };
  return waState;
}

export async function sendWhatsAppQrMessage(targetJidOrPhone, text, recordInInbox = false) {
  if (!sock || waState.status !== 'connected') {
    throw new Error('O WhatsApp via QR Code não está conectado no momento.');
  }
  let jid = targetJidOrPhone;
  if (!jid.includes('@')) {
    const digits = cleanDigits(jid);
    if (!digits) throw new Error('Número de telefone inválido.');
    jid = `${digits}@s.whatsapp.net`;
  }
  const sent = await sock.sendMessage(jid, { text });
  if (sent?.key?.id) sentBySystemIds.add(sent.key.id);

  if (recordInInbox) {
    const db = getDb();
    const extId = `waqr-${jid}`;
    const now = new Date().toISOString();
    const digits = cleanDigits(jid.split('@')[0]);
    let thread = db.inbox.find(t => t.id === extId);
    if (!thread) {
      thread = {
        id: extId,
        channel: 'whatsapp',
        customerName: contactNames.get(jid) || `+${digits}`,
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
    saveDb();
  }

  return { ok: true, jid };
}

export function autoResumeWhatsAppIfSaved() {
  const credsFile = path.join(AUTH_DIR, 'creds.json');
  if (fs.existsSync(credsFile)) {
    console.log(' Sessão salva do WhatsApp encontrada! Reconectando automaticamente...');
    startWhatsAppQrSession().catch(() => {});
  }
}
