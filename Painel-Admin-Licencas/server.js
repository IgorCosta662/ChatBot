import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn, exec } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'licenses-db.json');
const KEYS_FILE = path.join(DATA_DIR, 'signing-keys.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const CLIENT_CONFIG_PATH = path.join(__dirname, '..', 'Versao-Cliente', 'config', 'license-config.json');

const PORT = Number(process.env.PORT || 4000);

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// ============================================================================
// 0. CRIPTOGRAFIA ASSIMÉTRICA (Ed25519) & AUTENTICAÇÃO DO PAINEL ADMIN
// ============================================================================
function loadOrCreateSigningKeys() {
  if (fs.existsSync(KEYS_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf-8'));
      if (parsed.privateKeyPem && parsed.publicKeyPem && parsed.sessionSecret) {
        return parsed;
      }
    } catch {}
  }

  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const bundle = {
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }),
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    generatedBootstrapPassword: `OMNI-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    createdAt: new Date().toISOString()
  };
  fs.writeFileSync(KEYS_FILE, JSON.stringify(bundle, null, 2), 'utf-8');
  return bundle;
}

const SIGNING_KEYS = loadOrCreateSigningKeys();

function signLicenseReceipt(receiptObj) {
  const payloadJson = JSON.stringify(receiptObj);
  const sig = crypto.sign(null, Buffer.from(payloadJson, 'utf-8'), SIGNING_KEYS.privateKeyPem);
  return {
    payload: receiptObj,
    signature: sig.toString('base64')
  };
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  if (!password || !salt || !expectedHash) return false;
  try {
    const computed = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (computed.length !== expected.length) return false;
    return crypto.timingSafeEqual(computed, expected);
  } catch {
    return false;
  }
}

function safeEqualStrings(a = '', b = '') {
  const bufA = Buffer.from(String(a), 'utf-8');
  const bufB = Buffer.from(String(b), 'utf-8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function createAdminSessionToken() {
  const exp = Date.now() + 7 * 24 * 3600 * 1000; // 7 dias
  const data = JSON.stringify({ role: 'vendor_admin', exp });
  const sig = crypto
    .createHmac('sha256', SIGNING_KEYS.sessionSecret)
    .update(data)
    .digest('hex');
  return Buffer.from(JSON.stringify({ data, sig }), 'utf-8').toString('base64url');
}

function verifyAdminSessionToken(token = '') {
  if (!token) return false;
  try {
    const parsed = JSON.parse(Buffer.from(String(token), 'base64url').toString('utf-8'));
    const expectedSig = crypto
      .createHmac('sha256', SIGNING_KEYS.sessionSecret)
      .update(String(parsed.data || ''))
      .digest('hex');
    if (!safeEqualStrings(parsed.sig, expectedSig)) return false;
    const payload = JSON.parse(parsed.data);
    return payload.role === 'vendor_admin' && Number(payload.exp) > Date.now();
  } catch {
    return false;
  }
}

function isDirectLocalRequest(req) {
  const remote = req.socket?.remoteAddress || '';
  const isLoopback =
    remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  if (!isLoopback) return false;

  // Se vier através de proxy reverso / túnel (Cloudflare, ngrok, Nginx), NÃO é acesso local direto!
  if (
    req.headers['x-forwarded-for'] ||
    req.headers['cf-connecting-ip'] ||
    req.headers['x-real-ip'] ||
    req.headers['x-forwarded-host']
  ) {
    return false;
  }

  const host = String(req.headers.host || '').split(':')[0].toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

const loginAttemptsMap = new Map();
function checkLoginRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttemptsMap.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + 60000;
  }
  entry.count += 1;
  loginAttemptsMap.set(ip, entry);
  return entry.count <= 10;
}

// ============================================================================
// 1. GERADOR PIX BRCode EMVCo + CRC16 NATIVO
// ============================================================================
function crc16CCITT(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function emvField(id, value) {
  const str = String(value || '');
  return `${id}${String(str.length).padStart(2, '0')}${str}`;
}

function sanitizeAscii(str = '', maxLen = 25) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .slice(0, maxLen)
    .toUpperCase();
}

function buildStaticPixCopyPaste({ pixKey, merchantName, merchantCity, amount, txid = 'MENSALIDADE' }) {
  if (!pixKey) return '';
  const gui = emvField('00', 'br.gov.bcb.pix');
  const keyField = emvField('01', String(pixKey).trim());
  const mai = emvField('26', gui + keyField);
  const numAmount = Number(amount || 0);
  const amountField = numAmount > 0 ? emvField('54', numAmount.toFixed(2)) : '';
  const name = sanitizeAscii(merchantName || 'LICENCA SISTEMA', 25) || 'LICENCA SISTEMA';
  const city = sanitizeAscii(merchantCity || 'SAO PAULO', 15) || 'SAO PAULO';
  const cleanTx = sanitizeAscii(txid, 20).replace(/\s+/g, '') || 'MENSAL01';
  const addData = emvField('62', emvField('05', cleanTx));

  const base =
    emvField('00', '01') +
    mai +
    emvField('52', '0000') +
    emvField('53', '986') +
    amountField +
    emvField('58', 'BR') +
    emvField('59', name) +
    emvField('60', city) +
    addData +
    '6304';
  return base + crc16CCITT(base);
}

// ============================================================================
// 2. ESTRUTURA DO BANCO DE LICENÇAS & FINANCEIRO
// ============================================================================
function generateLicenseKey(prefix = 'OMNI') {
  const cleanPref = String(prefix || 'OMNI').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6) || 'OMNI';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () =>
    Array.from({ length: 4 }, () => chars[crypto.randomInt(0, chars.length)]).join('');
  return `${cleanPref}-${seg()}-${seg()}-${seg()}`;
}

function addDaysISO(days = 30, baseDate = null) {
  const now = new Date();
  const parsedBase = baseDate ? new Date(baseDate) : now;
  const start = Number.isFinite(parsedBase.getTime()) && parsedBase > now ? parsedBase : now;
  const result = new Date(start);
  result.setDate(result.getDate() + Number(days));
  return result.toISOString();
}

const DEFAULT_DB = {
  vendorSettings: {
    vendorName: 'OmniBot Sistemas & IA',
    keyPrefix: 'OMNI',
    pixKey: 'seu-pix@email.com.br',
    merchantCity: 'SAO PAULO',
    supportWhatsApp: '5511999999999',
    graceDays: 0,
    manualUnlockDefaultDays: 5,
    globalBroadcastNotice: '',
    connectionMode: 'direct', // 'direct' | 'supabase'
    serverPublicUrl: 'http://localhost:4000',
    supabaseUrl: '',
    supabaseAnonKey: '',
    autoPaymentProvider: 'none', // 'none' | 'mercadopago' | 'asaas'
    mercadoPagoAccessToken: '',
    asaasApiKey: '',
    asaasEnvironment: 'production',
    webhookSecret: `whsec_${crypto.randomBytes(16).toString('hex')}`,
    adminPasswordSalt: '',
    adminPasswordHash: ''
  },
  licenses: [
    {
      id: 'lic-demo-1',
      key: 'OMNI-TEST-2026-VIP1',
      companyName: 'Cliente Demonstração (Teste no Seu PC)',
      ownerName: 'Cliente Teste',
      email: 'cliente@exemplo.com',
      phone: '5511999990000',
      planName: 'Plano Mensal Completo',
      monthlyPrice: 149.9,
      billingCycleDays: 30,
      isLifetime: false,
      allowMultiCompany: false,
      maxMachines: 1,
      machines: [],
      status: 'active',
      trustUnlockUntil: null,
      expiresAt: addDaysISO(30),
      clientNotice: '',
      pendingCharge: null,
      lastCheckAt: null,
      notes: 'Chave pronta para testar ativação, bloqueio e destravamento instantâneo!',
      createdAt: new Date().toISOString()
    }
  ],
  payments: []
};

function normalizeLicenseItem(l) {
  let machines = Array.isArray(l.machines) ? l.machines : [];
  if (l.hwid && !machines.some(m => m.hwid === l.hwid)) {
    machines.push({
      hwid: l.hwid,
      machineName: l.machineName || 'PC Cliente',
      activatedAt: l.createdAt || new Date().toISOString(),
      lastSeenAt: l.lastCheckAt || new Date().toISOString()
    });
  }
  return {
    id: l.id || `lic-${Date.now()}`,
    key: String(l.key || '').toUpperCase(),
    companyName: l.companyName || 'Empresa Cliente',
    ownerName: l.ownerName || '',
    email: l.email || '',
    phone: l.phone || '',
    planName: l.planName || 'Plano Mensal',
    monthlyPrice: Number(l.monthlyPrice ?? 149.9),
    billingCycleDays: Number(l.billingCycleDays || 30),
    isLifetime: Boolean(l.isLifetime),
    allowMultiCompany: Boolean(l.allowMultiCompany),
    maxMachines: Math.max(1, Number(l.maxMachines || 1)),
    machines,
    status: l.status || 'active',
    trustUnlockUntil: l.trustUnlockUntil || null,
    expiresAt: l.expiresAt || addDaysISO(30),
    clientNotice: l.clientNotice || '',
    pendingCharge: l.pendingCharge || null,
    lastCheckAt: l.lastCheckAt || null,
    notes: l.notes || '',
    createdAt: l.createdAt || new Date().toISOString()
  };
}

function loadDb() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
      const mergedSettings = {
        ...DEFAULT_DB.vendorSettings,
        ...(parsed.vendorSettings || {})
      };
      if (!mergedSettings.webhookSecret) {
        mergedSettings.webhookSecret = `whsec_${crypto.randomBytes(16).toString('hex')}`;
      }
      return {
        vendorSettings: mergedSettings,
        licenses: Array.isArray(parsed.licenses)
          ? parsed.licenses.map(normalizeLicenseItem)
          : DEFAULT_DB.licenses,
        payments: Array.isArray(parsed.payments) ? parsed.payments : []
      };
    } catch {}
  }
  const fresh = structuredClone(DEFAULT_DB);
  fs.writeFileSync(DB_FILE, JSON.stringify(fresh, null, 2), 'utf-8');
  return fresh;
}

let db = loadDb();
let saveTimer = null;

function flushDbSync() {
  const payload = JSON.stringify(db, null, 2);
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmp, payload, 'utf-8');
    fs.renameSync(tmp, DB_FILE);
  } catch {
    try {
      fs.writeFileSync(DB_FILE, payload, 'utf-8');
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    } catch {}
  }
}

function saveDb() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushDbSync();
  }, 150);
}

process.on('SIGINT', () => {
  if (saveTimer) flushDbSync();
  process.exit(0);
});
process.on('SIGTERM', () => {
  if (saveTimer) flushDbSync();
  process.exit(0);
});

function hasGatewayPaymentAlreadyRecorded(externalTxId) {
  if (!externalTxId) return false;
  return (db.payments || []).some(p => p.externalTxId && p.externalTxId === String(externalTxId));
}

function recordPayment({ lic, amount, method = 'PIX Manual', notes = '', externalTxId = '' }) {
  const entry = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    externalTxId: externalTxId ? String(externalTxId) : '',
    licenseId: lic.id,
    licenseKey: lic.key,
    companyName: lic.companyName,
    amount: Number(amount ?? lic.monthlyPrice ?? 0),
    method,
    notes,
    paidAt: new Date().toISOString()
  };
  db.payments.unshift(entry);
  return entry;
}

function isRequestAuthenticatedAdmin(req) {
  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearer || String(req.headers['x-admin-token'] || '').trim();

  if (token && verifyAdminSessionToken(token)) {
    return true;
  }

  const hasCustomPassword = Boolean(
    db.vendorSettings.adminPasswordHash && db.vendorSettings.adminPasswordSalt
  );
  const envPassword = process.env.LICENSE_ADMIN_PASSWORD || '';

  // Se não cadastrou senha personalizada ainda e o acesso é 100% local na máquina do vendedor, permite abrir direto.
  // Se vier da internet/túnel/VPS, SEMPRE exige login (usando a senha cadastrada ou a senha gerada no terminal).
  if (!hasCustomPassword && !envPassword && isDirectLocalRequest(req)) {
    return true;
  }

  return false;
}

function validateAdminPasswordInput(passwordInput = '') {
  const envPassword = process.env.LICENSE_ADMIN_PASSWORD || '';
  if (envPassword && safeEqualStrings(passwordInput, envPassword)) {
    return true;
  }
  const { adminPasswordSalt, adminPasswordHash } = db.vendorSettings;
  if (adminPasswordHash && adminPasswordSalt) {
    return verifyPassword(passwordInput, adminPasswordSalt, adminPasswordHash);
  }
  return safeEqualStrings(passwordInput, SIGNING_KEYS.generatedBootstrapPassword);
}

// ============================================================================
// 3. COBRANÇA PIX DINÂMICA & VERIFICAÇÃO AUTOMÁTICA DE PAGAMENTO (MERCADO PAGO)
// ============================================================================
async function ensureDynamicPixChargeIfConfigured(lic) {
  const s = db.vendorSettings;
  const amount = Number(lic.monthlyPrice || 0);
  if (amount <= 0) return null;

  if (
    lic.pendingCharge &&
    lic.pendingCharge.provider === s.autoPaymentProvider &&
    Number(lic.pendingCharge.amount) === amount &&
    Date.now() - new Date(lic.pendingCharge.createdAt).getTime() < 12 * 3600 * 1000
  ) {
    return lic.pendingCharge;
  }

  if (s.autoPaymentProvider === 'mercadopago' && s.mercadoPagoAccessToken?.trim()) {
    try {
      const token = s.mercadoPagoAccessToken.trim();
      const idempKey = `omnibot-${lic.id}-${Date.now()}`;
      const r = await fetch('https://api.mercadopago.com/v1/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Idempotency-Key': idempKey
        },
        body: JSON.stringify({
          transaction_amount: amount,
          description: `Mensalidade ${lic.companyName} (${lic.key})`,
          payment_method_id: 'pix',
          external_reference: lic.id,
          payer: {
            email: lic.email?.includes('@') ? lic.email : 'cliente@omnibot.com.br',
            first_name: lic.ownerName || lic.companyName
          }
        })
      });
      const data = await r.json();
      const copyPaste = data?.point_of_interaction?.transaction_data?.qr_code;
      if (r.ok && data?.id && copyPaste) {
        lic.pendingCharge = {
          provider: 'mercadopago',
          paymentId: String(data.id),
          pixCopyPaste: copyPaste,
          amount,
          createdAt: new Date().toISOString()
        };
        saveDb();
        return lic.pendingCharge;
      }
    } catch (err) {
      console.error('Aviso Mercado Pago PIX:', err.message);
    }
  }

  return null;
}

async function checkAndAutoApprovePendingPayment(lic) {
  const s = db.vendorSettings;
  if (!lic.pendingCharge?.paymentId) return false;

  if (
    lic.pendingCharge.provider === 'mercadopago' &&
    s.mercadoPagoAccessToken?.trim()
  ) {
    try {
      const paymentId = String(lic.pendingCharge.paymentId);
      if (hasGatewayPaymentAlreadyRecorded(`mp:${paymentId}`)) {
        lic.pendingCharge = null;
        saveDb();
        return false;
      }

      const r = await fetch(
        `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
        {
          headers: { Authorization: `Bearer ${s.mercadoPagoAccessToken.trim()}` }
        }
      );
      if (r.ok) {
        const data = await r.json();
        if (data.status === 'approved') {
          const paidAmount = Number(data.transaction_amount || lic.monthlyPrice || 0);
          lic.expiresAt = addDaysISO(lic.billingCycleDays || 30, lic.expiresAt);
          lic.status = 'active';
          lic.trustUnlockUntil = null;
          lic.pendingCharge = null;
          recordPayment({
            lic,
            externalTxId: `mp:${data.id}`,
            amount: paidAmount,
            method: 'PIX Automático (Mercado Pago)',
            notes: `Pagamento #${data.id} aprovado e liberado automaticamente!`
          });
          saveDb();
          await syncLicenseToSupabase(lic);
          console.log(` [AUTO-LIBERAÇÃO] Pagamento aprovado p/ ${lic.companyName}! Liberado +${lic.billingCycleDays || 30}d!`);
          return true;
        }
      }
    } catch {}
  }
  return false;
}

// ============================================================================
// 4. AVALIAÇÃO INTELIGENTE DE STATUS DA LICENÇA
// ============================================================================
function evaluateLicenseRecord(lic) {
  const now = Date.now();
  const isBlockedManually = lic.status === 'blocked';

  if (lic.isLifetime && !isBlockedManually) {
    return {
      valid: true,
      computedStatus: 'lifetime',
      daysLeft: 9999,
      blockReason: '',
      pixCopyPaste: ''
    };
  }

  const expMs = new Date(lic.expiresAt).getTime();
  const graceMs = Number(db.vendorSettings.graceDays || 0) * 86400000;
  const trustMs = lic.trustUnlockUntil ? new Date(lic.trustUnlockUntil).getTime() : 0;
  const inTrustOverride = trustMs > now;
  const isDateExpired = Number.isFinite(expMs) && now > expMs + graceMs;
  const daysLeft = Math.ceil((expMs - now) / 86400000);

  let computedStatus = 'active';
  let blockReason = '';

  if (isBlockedManually) {
    computedStatus = 'blocked';
    blockReason = 'Acesso temporariamente suspenso pelo administrador. Realize a regularização abaixo para liberar na hora!';
  } else if (isDateExpired && !inTrustOverride) {
    computedStatus = 'expired';
    blockReason = `Sua assinatura mensal venceu em ${new Date(lic.expiresAt).toLocaleDateString('pt-BR')}. Pague via PIX abaixo para destravar automaticamente!`;
  } else if (inTrustOverride && isDateExpired) {
    computedStatus = 'trust_unlocked';
  }

  const valid = computedStatus === 'active' || computedStatus === 'trust_unlocked';

  const pixCopyPaste =
    lic.pendingCharge?.pixCopyPaste ||
    buildStaticPixCopyPaste({
      pixKey: db.vendorSettings.pixKey,
      merchantName: db.vendorSettings.vendorName,
      merchantCity: db.vendorSettings.merchantCity,
      amount: lic.monthlyPrice,
      txid: lic.key.replace(/[^A-Z0-9]/g, '').slice(-12)
    });

  return {
    valid,
    computedStatus,
    daysLeft,
    inTrustOverride,
    blockReason,
    pixCopyPaste
  };
}

// ============================================================================
// 5. SINCRONIZAÇÃO SUPABASE & CONFIGURAÇÃO DA PASTA CLIENTE
// ============================================================================
async function syncLicenseToSupabase(lic) {
  const { supabaseUrl, supabaseAnonKey, vendorName, pixKey, merchantCity, supportWhatsApp } =
    db.vendorSettings;
  if (!supabaseUrl || !supabaseAnonKey) return { synced: false };

  const evalInfo = evaluateLicenseRecord(lic);
  const cleanUrl = supabaseUrl.replace(/\/$/, '');
  const effectiveExp =
    lic.isLifetime
      ? new Date(Date.now() + 3650 * 86400000).toISOString()
      : evalInfo.inTrustOverride && new Date(lic.trustUnlockUntil) > new Date(lic.expiresAt)
      ? lic.trustUnlockUntil
      : lic.expiresAt;

  const payload = {
    license_key: lic.key,
    company_name: lic.companyName,
    plan_name: lic.planName,
    monthly_price: Number(lic.monthlyPrice || 0),
    status: evalInfo.valid ? 'active' : 'blocked',
    expires_at: effectiveExp,
    hwid: lic.machines?.[0]?.hwid || '',
    allow_multi_company: Boolean(lic.allowMultiCompany),
    max_machines: Math.max(1, Number(lic.maxMachines || 1)),
    vendor_name: vendorName,
    vendor_pix_key: pixKey,
    vendor_city: merchantCity,
    support_whatsapp: supportWhatsApp,
    pix_copy_paste: evalInfo.pixCopyPaste
  };

  try {
    const res = await fetch(`${cleanUrl}/rest/v1/omnibot_licenses?on_conflict=license_key`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        Prefer: 'resolution=merge-duplicates'
      },
      body: JSON.stringify(payload)
    });
    return { synced: res.ok, status: res.status };
  } catch (err) {
    return { synced: false, error: err.message };
  }
}

async function deleteLicenseFromSupabase(licenseKey) {
  const { supabaseUrl, supabaseAnonKey } = db.vendorSettings;
  if (!supabaseUrl || !supabaseAnonKey) return;
  const cleanUrl = supabaseUrl.replace(/\/$/, '');
  try {
    await fetch(
      `${cleanUrl}/rest/v1/omnibot_licenses?license_key=eq.${encodeURIComponent(licenseKey)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`
        }
      }
    );
  } catch {}
}

function writeClientFolderConfig() {
  const s = db.vendorSettings;
  const cfgObj = {
    enforceLicense: true,
    allowMultiCompany: false,
    connectionMode: s.connectionMode || 'direct',
    licenseServerUrl: (s.serverPublicUrl || `http://localhost:${PORT}`).replace(/\/$/, ''),
    supabaseUrl: (s.supabaseUrl || '').replace(/\/$/, ''),
    supabaseAnonKey: s.supabaseAnonKey || '',
    vendorName: s.vendorName || 'Suporte Comercial',
    supportWhatsApp: s.supportWhatsApp || '',
    vendorPixKey: s.pixKey || '',
    licensePublicKey: SIGNING_KEYS.publicKeyPem
  };

  const dir = path.dirname(CLIENT_CONFIG_PATH);
  if (fs.existsSync(path.join(__dirname, '..', 'Versao-Cliente'))) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CLIENT_CONFIG_PATH, JSON.stringify(cfgObj, null, 2), 'utf-8');
    return true;
  }
  return false;
}

// ============================================================================
// 6. SERVIDOR HTTP + ENDPOINTS DE VERIFICAÇÃO, WEBHOOKS E ADMIN
// ============================================================================
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 2_000_000) req.destroy();
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token, X-Webhook-Secret, Asaas-Access-Token'
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token, X-Webhook-Secret, Asaas-Access-Token'
    });
    return res.end();
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  try {
    // ------------------------------------------------------------------------
    // A0) CHAVE PÚBLICA Ed25519 E LOGIN DO ADMINISTRADOR
    // ------------------------------------------------------------------------
    if (pathname === '/api/license/public-key' && req.method === 'GET') {
      return sendJson(res, 200, { publicKeyPem: SIGNING_KEYS.publicKeyPem });
    }

    if (pathname === '/api/admin/login' && req.method === 'POST') {
      const ip =
        String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
        req.socket?.remoteAddress ||
        'unknown';
      if (!checkLoginRateLimit(ip)) {
        return sendJson(res, 429, {
          error: 'Muitas tentativas de login. Aguarde 1 minuto e tente novamente.'
        });
      }
      const body = await readJsonBody(req);
      if (!validateAdminPasswordInput(body.password || '')) {
        return sendJson(res, 401, { error: 'Senha de administrador incorreta.' });
      }
      return sendJson(res, 200, {
        ok: true,
        token: createAdminSessionToken()
      });
    }

    // ------------------------------------------------------------------------
    // A) ENDPOINT CHAMADO AUTOMATICAMENTE PELO CLIENTE A CADA POUCOS SEGUNDOS
    // ------------------------------------------------------------------------
    if (pathname === '/api/license/verify' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const keyClean = String(body.licenseKey || '').trim().toUpperCase();
      const hwid = String(body.hwid || '').trim();
      const machineName = String(body.machineName || 'PC Cliente').trim().slice(0, 60);

      const lic = db.licenses.find(l => l.key.toUpperCase() === keyClean);
      if (!lic) {
        return sendJson(res, 404, {
          valid: false,
          computedStatus: 'invalid_key',
          blockReason: 'Chave de licença inválida ou não encontrada. Confira os caracteres digitados.',
          vendorName: db.vendorSettings.vendorName,
          supportWhatsApp: db.vendorSettings.supportWhatsApp
        });
      }

      if (hwid) {
        const existingMachine = lic.machines.find(m => m.hwid === hwid);
        if (existingMachine) {
          existingMachine.lastSeenAt = new Date().toISOString();
          existingMachine.machineName = machineName || existingMachine.machineName;
        } else if (lic.machines.length < (lic.maxMachines || 1)) {
          lic.machines.push({
            hwid,
            machineName,
            activatedAt: new Date().toISOString(),
            lastSeenAt: new Date().toISOString()
          });
        } else {
          return sendJson(res, 403, {
            valid: false,
            computedStatus: 'hwid_mismatch',
            blockReason: `Esta chave permite até ${lic.maxMachines || 1} computador(es) e já atingiu o limite (${lic.machines.map(m => m.machineName).join(', ')}). Peça liberação ao suporte.`,
            vendorName: db.vendorSettings.vendorName,
            supportWhatsApp: db.vendorSettings.supportWhatsApp
          });
        }
      }

      lic.lastCheckAt = new Date().toISOString();

      let evalInfo = evaluateLicenseRecord(lic);
      if (!evalInfo.valid) {
        const autoPaid = await checkAndAutoApprovePendingPayment(lic);
        if (autoPaid) {
          evalInfo = evaluateLicenseRecord(lic);
        } else {
          await ensureDynamicPixChargeIfConfigured(lic);
          evalInfo = evaluateLicenseRecord(lic);
        }
      }

      saveDb();

      const combinedNotice = [
        db.vendorSettings.globalBroadcastNotice,
        lic.clientNotice
      ]
        .map(s => String(s || '').trim())
        .filter(Boolean)
        .join(' • ');

      const serverTime = Date.now();
      const signedReceipt = signLicenseReceipt({
        licenseKey: lic.key,
        hwid,
        valid: evalInfo.valid,
        computedStatus: evalInfo.computedStatus,
        inTrustOverride: Boolean(evalInfo.inTrustOverride),
        trustUnlockUntil: lic.trustUnlockUntil || null,
        companyName: lic.companyName,
        planName: lic.planName,
        monthlyPrice: lic.monthlyPrice,
        expiresAt: lic.expiresAt,
        daysLeft: evalInfo.daysLeft,
        allowMultiCompany: Boolean(lic.allowMultiCompany),
        serverTime
      });

      return sendJson(res, 200, {
        valid: evalInfo.valid,
        computedStatus: evalInfo.computedStatus,
        daysLeft: evalInfo.daysLeft,
        inTrustOverride: Boolean(evalInfo.inTrustOverride),
        blockReason: evalInfo.blockReason,
        companyName: lic.companyName,
        planName: lic.planName,
        monthlyPrice: lic.monthlyPrice,
        expiresAt: lic.expiresAt,
        trustUnlockUntil: lic.trustUnlockUntil,
        allowMultiCompany: Boolean(lic.allowMultiCompany),
        clientNotice: combinedNotice,
        vendorName: db.vendorSettings.vendorName,
        vendorPixKey: db.vendorSettings.pixKey,
        supportWhatsApp: db.vendorSettings.supportWhatsApp,
        pixCopyPaste: evalInfo.pixCopyPaste,
        serverTime,
        signedReceipt,
        publicKeyPem: SIGNING_KEYS.publicKeyPem
      });
    }

    // ------------------------------------------------------------------------
    // B) WEBHOOK AUTOMÁTICO DE PAGAMENTOS (AUTENTICADO CONTRA FALSIFICAÇÃO)
    // ------------------------------------------------------------------------
    if (pathname === '/api/webhooks/payment' && req.method === 'POST') {
      const body = await readJsonBody(req);

      // 1. Mercado Pago Webhook: valida consultando diretamente a API oficial do Mercado Pago (server-to-server)
      if (body.data?.id && db.vendorSettings.mercadoPagoAccessToken) {
        const payId = String(body.data.id);
        const targetLic = db.licenses.find(l => l.pendingCharge?.paymentId === payId);
        if (targetLic) {
          await checkAndAutoApprovePendingPayment(targetLic);
          return sendJson(res, 200, { ok: true });
        }
      }

      // Para Asaas / Kiwify / Kirvano, exige o segredo do Webhook (?token=... ou header x-webhook-secret / asaas-access-token)
      const expectedSecret = String(db.vendorSettings.webhookSecret || '').trim();
      const providedSecret = String(
        url.searchParams.get('token') ||
          req.headers['x-webhook-secret'] ||
          req.headers['asaas-access-token'] ||
          body.token ||
          ''
      ).trim();

      if (!expectedSecret || !safeEqualStrings(providedSecret, expectedSecret)) {
        return sendJson(res, 401, {
          error: 'Webhook não autorizado. Informe o token secreto do webhook (?token=... ou header x-webhook-secret).'
        });
      }

      // 2. Formato Asaas
      if (
        (body.event === 'PAYMENT_RECEIVED' || body.event === 'PAYMENT_CONFIRMED') &&
        body.payment
      ) {
        const txId = `asaas:${body.payment.id || ''}`;
        if (body.payment.id && hasGatewayPaymentAlreadyRecorded(txId)) {
          return sendJson(res, 200, { ok: true, duplicate: true });
        }

        const ref = String(body.payment.externalReference || body.payment.description || '');
        const lic = db.licenses.find(
          l =>
            l.id === ref ||
            ref.toUpperCase().includes(l.key) ||
            (l.email && body.payment.customerEmail === l.email)
        );
        if (lic) {
          lic.expiresAt = addDaysISO(lic.billingCycleDays || 30, lic.expiresAt);
          lic.status = 'active';
          lic.trustUnlockUntil = null;
          lic.pendingCharge = null;
          recordPayment({
            lic,
            externalTxId: body.payment.id ? txId : '',
            amount: Number(body.payment.value || lic.monthlyPrice),
            method: 'Webhook Automático (Asaas)',
            notes: `Fatura Asaas confirmada (${body.event})`
          });
          saveDb();
          await syncLicenseToSupabase(lic);
          return sendJson(res, 200, { ok: true, unlocked: lic.key });
        }
      }

      // 3. Formato Genérico / Kiwify / Kirvano
      const buyerEmail = String(
        body.Customer?.email || body.customer?.email || body.email || ''
      )
        .trim()
        .toLowerCase();
      const orderApproved =
        body.order_status === 'paid' ||
        body.status === 'APPROVED' ||
        body.status === 'paid';
      if (buyerEmail && orderApproved) {
        const orderId = String(body.order_id || body.id || body.transaction_id || '');
        const txKey = orderId ? `chk:${orderId}` : '';
        if (txKey && hasGatewayPaymentAlreadyRecorded(txKey)) {
          return sendJson(res, 200, { ok: true, duplicate: true });
        }

        const lic = db.licenses.find(l => l.email?.toLowerCase() === buyerEmail);
        if (lic) {
          lic.expiresAt = addDaysISO(lic.billingCycleDays || 30, lic.expiresAt);
          lic.status = 'active';
          lic.trustUnlockUntil = null;
          recordPayment({
            lic,
            externalTxId: txKey,
            amount: lic.monthlyPrice,
            method: 'Webhook Checkout Online',
            notes: `Liberado pelo e-mail ${buyerEmail}`
          });
          saveDb();
          await syncLicenseToSupabase(lic);
          return sendJson(res, 200, { ok: true, unlocked: lic.key });
        }
      }

      return sendJson(res, 200, { received: true });
    }

    // ------------------------------------------------------------------------
    // C) PROTEÇÃO OBRIGATÓRIA DE TODAS AS ROTAS /api/admin/*
    // ------------------------------------------------------------------------
    if (pathname.startsWith('/api/admin/')) {
      if (!isRequestAuthenticatedAdmin(req)) {
        return sendJson(res, 401, {
          error: 'Autenticação necessária para acessar o Painel Mestre de Licenças.',
          authRequired: true
        });
      }
    }

    if (pathname === '/api/admin/bootstrap' && req.method === 'GET') {
      const enriched = db.licenses.map(l => ({
        ...l,
        ...evaluateLicenseRecord(l)
      }));
      const { adminPasswordSalt, adminPasswordHash, ...safeVendorSettings } = db.vendorSettings;
      return sendJson(res, 200, {
        vendorSettings: {
          ...safeVendorSettings,
          hasAdminPassword: Boolean(adminPasswordHash && adminPasswordSalt)
        },
        licenses: enriched,
        payments: db.payments || [],
        clientFolderDetected: fs.existsSync(path.join(__dirname, '..', 'Versao-Cliente'))
      });
    }

    if (pathname === '/api/admin/settings' && req.method === 'PUT') {
      const body = await readJsonBody(req);
      const { newAdminPassword, adminPasswordHash: _h, adminPasswordSalt: _s, ...allowedSettings } = body;

      db.vendorSettings = { ...db.vendorSettings, ...allowedSettings };

      if (typeof newAdminPassword === 'string' && newAdminPassword.trim().length >= 4) {
        const { salt, hash } = hashPassword(newAdminPassword.trim());
        db.vendorSettings.adminPasswordSalt = salt;
        db.vendorSettings.adminPasswordHash = hash;
      }

      flushDbSync();
      const updatedClientCfg = writeClientFolderConfig();
      const { adminPasswordSalt, adminPasswordHash, ...safeVendorSettings } = db.vendorSettings;
      return sendJson(res, 200, {
        ok: true,
        vendorSettings: {
          ...safeVendorSettings,
          hasAdminPassword: Boolean(adminPasswordHash && adminPasswordSalt)
        },
        sessionToken: createAdminSessionToken(),
        updatedClientCfg
      });
    }

    if (pathname === '/api/admin/licenses' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const days = Number(body.days ?? 30);
      const isLifetime = days === 9999 || Boolean(body.isLifetime);
      const newLic = normalizeLicenseItem({
        id: `lic-${Date.now()}`,
        key:
          body.key?.trim()?.toUpperCase() ||
          generateLicenseKey(db.vendorSettings.keyPrefix || 'OMNI'),
        companyName: String(body.companyName || 'Nova Empresa Cliente').trim(),
        ownerName: String(body.ownerName || '').trim(),
        email: String(body.email || '').trim(),
        phone: String(body.phone || '').trim(),
        planName: String(body.planName || (body.allowMultiCompany ? 'Plano Agência Multi-Empresas' : 'Plano Mensal')).trim(),
        monthlyPrice: Number(body.monthlyPrice ?? 149.9),
        billingCycleDays: isLifetime ? 3650 : days,
        isLifetime,
        allowMultiCompany: Boolean(body.allowMultiCompany),
        maxMachines: Math.max(1, Number(body.maxMachines || 1)),
        machines: [],
        status: 'active',
        trustUnlockUntil: null,
        expiresAt: addDaysISO(isLifetime ? 3650 : days),
        clientNotice: String(body.clientNotice || '').trim(),
        notes: String(body.notes || '').trim(),
        createdAt: new Date().toISOString()
      });

      if (body.registerInitialPayment) {
        recordPayment({
          lic: newLic,
          amount: newLic.monthlyPrice,
          method: 'Ativação Inicial',
          notes: `1ª Mensalidade / Adesão (${newLic.planName})`
        });
      }

      db.licenses.unshift(newLic);
      saveDb();
      await syncLicenseToSupabase(newLic);
      return sendJson(res, 200, { ok: true, license: newLic });
    }

    if (pathname.startsWith('/api/admin/licenses/') && req.method === 'PATCH') {
      const id = pathname.split('/').pop();
      const body = await readJsonBody(req);
      const lic = db.licenses.find(l => l.id === id);
      if (!lic) return sendJson(res, 404, { error: 'Licença não encontrada' });

      if (body.action === 'confirm_payment') {
        const addD = Number(body.days || lic.billingCycleDays || 30);
        lic.expiresAt = addDaysISO(addD, lic.expiresAt);
        lic.status = 'active';
        lic.trustUnlockUntil = null;
        lic.pendingCharge = null;
        recordPayment({
          lic,
          amount: Number(body.amount ?? lic.monthlyPrice ?? 0),
          method: body.method || 'PIX / Manual',
          notes: body.notes || `Renovação +${addD} dias`
        });
      } else if (body.action === 'manual_unlock_now') {
        const trustDays = Number(
          body.days ?? db.vendorSettings.manualUnlockDefaultDays ?? 5
        );
        lic.status = 'active';
        const now = Date.now();
        const expMs = new Date(lic.expiresAt).getTime();
        if (now > expMs) {
          const until = new Date(now + Math.max(1, trustDays) * 86400000);
          lic.trustUnlockUntil = until.toISOString();
        } else {
          lic.trustUnlockUntil = null;
        }
      } else if (body.action === 'block_now') {
        lic.status = 'blocked';
        lic.trustUnlockUntil = null;
      } else if (body.action === 'expire_now') {
        lic.status = 'active';
        lic.isLifetime = false;
        lic.trustUnlockUntil = null;
        lic.expiresAt = new Date(Date.now() - 86400000).toISOString();
      } else if (body.action === 'reset_hwid') {
        lic.machines = [];
      } else if (body.action === 'regenerate_key') {
        const oldKey = lic.key;
        lic.key = generateLicenseKey(db.vendorSettings.keyPrefix || 'OMNI');
        lic.machines = [];
        await deleteLicenseFromSupabase(oldKey);
      } else if (body.action === 'edit_details') {
        if (body.companyName !== undefined) lic.companyName = String(body.companyName).trim();
        if (body.ownerName !== undefined) lic.ownerName = String(body.ownerName).trim();
        if (body.email !== undefined) lic.email = String(body.email).trim();
        if (body.phone !== undefined) lic.phone = String(body.phone).trim();
        if (body.planName !== undefined) lic.planName = String(body.planName).trim();
        if (body.monthlyPrice !== undefined) lic.monthlyPrice = Number(body.monthlyPrice);
        if (body.maxMachines !== undefined) lic.maxMachines = Math.max(1, Number(body.maxMachines));
        if (body.allowMultiCompany !== undefined) lic.allowMultiCompany = Boolean(body.allowMultiCompany);
        if (body.isLifetime !== undefined) lic.isLifetime = Boolean(body.isLifetime);
        if (body.expiresAt) lic.expiresAt = new Date(body.expiresAt).toISOString();
        if (body.clientNotice !== undefined) lic.clientNotice = String(body.clientNotice).trim();
        if (body.notes !== undefined) lic.notes = String(body.notes).trim();
      }

      saveDb();
      await syncLicenseToSupabase(lic);
      return sendJson(res, 200, {
        ok: true,
        license: { ...lic, ...evaluateLicenseRecord(lic) }
      });
    }

    if (pathname.startsWith('/api/admin/licenses/') && req.method === 'DELETE') {
      const id = pathname.split('/').pop();
      const target = db.licenses.find(l => l.id === id);
      db.licenses = db.licenses.filter(l => l.id !== id);
      saveDb();
      if (target) await deleteLicenseFromSupabase(target.key);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith('/api/admin/payments/') && req.method === 'DELETE') {
      const id = pathname.split('/').pop();
      db.payments = (db.payments || []).filter(p => p.id !== id);
      saveDb();
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/admin/sync-supabase' && req.method === 'POST') {
      let okCount = 0;
      for (const lic of db.licenses) {
        const r = await syncLicenseToSupabase(lic);
        if (r.synced) okCount++;
      }
      writeClientFolderConfig();
      return sendJson(res, 200, { ok: true, syncedCount: okCount, total: db.licenses.length });
    }

    // Serve interface principal do Painel Mestre
    const indexHtml = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(indexHtml)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(fs.readFileSync(indexHtml, 'utf-8'));
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  writeClientFolderConfig();
  const appUrl = `http://localhost:${PORT}`;
  const hasCustomPwd = Boolean(db.vendorSettings.adminPasswordHash);
  console.log(`\n========================================================`);
  console.log(` PAINEL MESTRE DE LICENCAS PRO RODANDO EM: ${appUrl}`);
  if (!hasCustomPwd) {
    console.log(` [SEGURANCA] Senha provisória p/ acesso remoto: ${SIGNING_KEYS.generatedBootstrapPassword}`);
    console.log(` (Defina sua senha personalizada na aba "Meu PIX & Nuvem")`);
  }
  console.log(`========================================================\n`);

  if (process.argv.includes('--open')) {
    const candidates = [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    ];
    const found = candidates.find(p => fs.existsSync(p));
    if (found) {
      spawn(found, [`--app=${appUrl}`, '--window-size=1340,860', '--new-window'], {
        detached: true,
        stdio: 'ignore'
      }).unref();
    } else {
      exec(`start "" "${appUrl}"`);
    }
  }
});
