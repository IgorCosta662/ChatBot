import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const SECURITY_FILE = path.join(DATA_DIR, 'security-auth.json');

function loadOrCreateSecurityConfig() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(SECURITY_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(SECURITY_FILE, 'utf-8'));
      if (parsed && parsed.sessionSecret) {
        return parsed;
      }
    } catch {}
  }

  const initial = {
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    passwordSalt: '',
    passwordHash: '',
    externalApiKey: '',
    updatedAt: new Date().toISOString()
  };
  fs.writeFileSync(SECURITY_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

let secCfg = loadOrCreateSecurityConfig();

function persistSecurityConfig() {
  secCfg.updatedAt = new Date().toISOString();
  const tmp = `${SECURITY_FILE}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(secCfg, null, 2), 'utf-8');
    fs.renameSync(tmp, SECURITY_FILE);
  } catch {
    fs.writeFileSync(SECURITY_FILE, JSON.stringify(secCfg, null, 2), 'utf-8');
  }
}

function safeEqualStrings(a = '', b = '') {
  const bufA = Buffer.from(String(a), 'utf-8');
  const bufB = Buffer.from(String(b), 'utf-8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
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

export function isDirectLocalRequest(req) {
  const remote = req.socket?.remoteAddress || req.ip || '';
  const isLoopback =
    remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  if (!isLoopback) return false;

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

export function hasAdminPasswordConfigured() {
  return Boolean(
    process.env.ADMIN_PASSWORD || (secCfg.passwordHash && secCfg.passwordSalt)
  );
}

export function getPublicSecuritySummary() {
  return {
    hasAdminPassword: hasAdminPasswordConfigured(),
    hasExternalApiKey: Boolean(process.env.EXTERNAL_API_KEY || secCfg.externalApiKey),
    externalApiKeyPreview: secCfg.externalApiKey
      ? `${secCfg.externalApiKey.slice(0, 6)}...${secCfg.externalApiKey.slice(-4)}`
      : ''
  };
}

export function updateSecuritySettings({ newAdminPassword, clearAdminPassword, externalApiKey } = {}) {
  if (clearAdminPassword) {
    secCfg.passwordSalt = '';
    secCfg.passwordHash = '';
  } else if (typeof newAdminPassword === 'string' && newAdminPassword.trim().length >= 4) {
    const { salt, hash } = hashPassword(newAdminPassword.trim());
    secCfg.passwordSalt = salt;
    secCfg.passwordHash = hash;
  }

  if (externalApiKey !== undefined) {
    secCfg.externalApiKey = String(externalApiKey || '').trim();
  }

  persistSecurityConfig();
  return {
    summary: getPublicSecuritySummary(),
    sessionToken: createStudioSessionToken()
  };
}

export function createStudioSessionToken() {
  const exp = Date.now() + 7 * 24 * 3600 * 1000;
  const data = JSON.stringify({ role: 'studio_admin', exp });
  const sig = crypto
    .createHmac('sha256', secCfg.sessionSecret)
    .update(data)
    .digest('hex');
  return Buffer.from(JSON.stringify({ data, sig }), 'utf-8').toString('base64url');
}

export function verifyStudioSessionToken(token = '') {
  if (!token) return false;
  try {
    const parsed = JSON.parse(Buffer.from(String(token), 'base64url').toString('utf-8'));
    const expectedSig = crypto
      .createHmac('sha256', secCfg.sessionSecret)
      .update(String(parsed.data || ''))
      .digest('hex');
    if (!safeEqualStrings(parsed.sig, expectedSig)) return false;
    const payload = JSON.parse(parsed.data);
    return payload.role === 'studio_admin' && Number(payload.exp) > Date.now();
  } catch {
    return false;
  }
}

const loginRateMap = new Map();
export function checkStudioLoginRateLimit(ip = 'unknown') {
  const now = Date.now();
  const rec = loginRateMap.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > rec.resetAt) {
    rec.count = 0;
    rec.resetAt = now + 60000;
  }
  rec.count += 1;
  loginRateMap.set(ip, rec);
  return rec.count <= 10;
}

export function validateStudioAdminPassword(password = '') {
  if (process.env.ADMIN_PASSWORD) {
    return safeEqualStrings(password, process.env.ADMIN_PASSWORD);
  }
  if (secCfg.passwordHash && secCfg.passwordSalt) {
    return verifyPassword(password, secCfg.passwordSalt, secCfg.passwordHash);
  }
  return false;
}

export function isStudioRequestAuthorized(req) {
  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearer || String(req.headers['x-admin-token'] || '').trim();

  if (token && verifyStudioSessionToken(token)) {
    return { ok: true };
  }

  // Se houver senha configurada, SEMPRE exige token válido (local ou remoto)
  if (hasAdminPasswordConfigured()) {
    return {
      ok: false,
      reason: 'password_required',
      message: 'Faça login com a Senha de Administrador para acessar o painel.'
    };
  }

  // Se não houver senha configurada: permite uso Desktop local direto (localhost),
  // mas BLOQUEIA qualquer tentativa vinda de túnel/proxy/internet pública!
  if (isDirectLocalRequest(req)) {
    return { ok: true };
  }

  return {
    ok: false,
    reason: 'remote_blocked_no_password',
    message:
      'Acesso externo bloqueado por segurança. Abra o painel localmente no PC servidor e cadastre uma Senha de Administrador em Empresa/IA > Segurança antes de acessar via internet/túnel.'
  };
}

export function isExternalApiKeyValid(req) {
  const requiredKey = String(process.env.EXTERNAL_API_KEY || secCfg.externalApiKey || '').trim();
  if (!requiredKey) return true; // Se não configurou chave ainda, mantém compatibilidade

  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const provided =
    bearer ||
    String(req.headers['x-api-key'] || req.body?.apiKey || req.query?.apiKey || '').trim();

  return safeEqualStrings(provided, requiredKey);
}

export function verifyMetaSignatureIfConfigured(req, appSecret = '') {
  const secret = String(appSecret || '').trim();
  if (!secret) return true;
  const sigHeader = String(req.headers['x-hub-signature-256'] || '').trim();
  if (!sigHeader.startsWith('sha256=') || !req.rawBody) return false;
  const expected =
    'sha256=' + crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
  return safeEqualStrings(sigHeader, expected);
}
