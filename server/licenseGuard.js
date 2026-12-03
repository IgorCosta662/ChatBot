import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import QRCode from 'qrcode';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const CONFIG_PATH = path.join(ROOT_DIR, 'config', 'license-config.json');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const TOKEN_PATH = path.join(DATA_DIR, '.license-state.dat');

const INTERNAL_SIGN_KEY = 'omnibot-hw-seal-v1-9f8e7d6c5b4a';

let cachedState = {
  enforced: false,
  valid: true,
  status: 'unlocked_master', // 'unlocked_master' | 'unactivated' | 'active' | 'expired' | 'blocked' | 'hwid_mismatch' | 'invalid_key'
  licenseKey: '',
  companyName: '',
  planName: '',
  monthlyPrice: 0,
  expiresAt: null,
  daysLeft: 999,
  blockReason: '',
  vendorName: 'Suporte Comercial',
  vendorPixKey: '',
  supportWhatsApp: '',
  pixCopyPaste: '',
  pixQrDataUrl: '',
  hwid: '',
  allowMultiCompany: true,
  lastCheckedAt: null
};

let heartbeatTimer = null;

export function getMachineHwid() {
  const raw = [
    os.hostname(),
    os.platform(),
    os.arch(),
    os.cpus()?.[0]?.model || 'cpu',
    String(os.totalmem())
  ].join('|');
  const hash = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 10).toUpperCase();
  return `PC-${hash}`;
}

function loadLicenseConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    return { enforceLicense: false };
  }
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
  } catch {
    return { enforceLicense: true };
  }
}

function signPayload(obj) {
  const json = JSON.stringify(obj);
  const sig = crypto
    .createHmac('sha256', INTERNAL_SIGN_KEY + getMachineHwid())
    .update(json)
    .digest('hex');
  return Buffer.from(JSON.stringify({ data: obj, sig }), 'utf-8').toString('base64');
}

function readSignedToken() {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  try {
    const raw = Buffer.from(fs.readFileSync(TOKEN_PATH, 'utf-8'), 'base64').toString('utf-8');
    const parsed = JSON.parse(raw);
    const expectedSig = crypto
      .createHmac('sha256', INTERNAL_SIGN_KEY + getMachineHwid())
      .update(JSON.stringify(parsed.data))
      .digest('hex');
    if (expectedSig !== parsed.sig) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeSignedToken(dataObj) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(TOKEN_PATH, signPayload(dataObj), 'utf-8');
}

async function attachQrIfPresent(pixCopyPaste) {
  if (!pixCopyPaste) return '';
  try {
    return await QRCode.toDataURL(pixCopyPaste, {
      margin: 2,
      width: 260,
      color: { dark: '#0f172a', light: '#ffffff' }
    });
  } catch {
    return '';
  }
}

/**
 * Valida chave diretamente no Supabase REST (modo nuvem 24h grátis)
 */
async function verifyAgainstSupabase(cfg, licenseKey, hwid) {
  const baseUrl = String(cfg.supabaseUrl || '').replace(/\/$/, '');
  const apiKey = String(cfg.supabaseAnonKey || '').trim();
  const res = await fetch(
    `${baseUrl}/rest/v1/omnibot_licenses?license_key=eq.${encodeURIComponent(licenseKey)}&select=*`,
    {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`
      }
    }
  );
  if (!res.ok) throw new Error(`Falha ao consultar servidor Supabase (${res.status})`);
  const rows = await res.json();
  const lic = rows?.[0];
  if (!lic) {
    return {
      valid: false,
      computedStatus: 'invalid_key',
      blockReason: 'Chave de licença não encontrada. Verifique se digitou corretamente.'
    };
  }

  // Vincula HWID no primeiro uso
  if (!lic.hwid) {
    await fetch(
      `${baseUrl}/rest/v1/omnibot_licenses?license_key=eq.${encodeURIComponent(licenseKey)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({ hwid })
      }
    ).catch(() => {});
  } else if (lic.hwid !== hwid) {
    return {
      valid: false,
      computedStatus: 'hwid_mismatch',
      blockReason:
        'Esta chave já está vinculada a outro computador. Solicite liberação ao suporte.',
      vendorName: lic.vendor_name || cfg.vendorName,
      supportWhatsApp: lic.support_whatsapp || cfg.supportWhatsApp
    };
  }

  const now = Date.now();
  const expMs = new Date(lic.expires_at).getTime();
  const daysLeft = Math.ceil((expMs - now) / 86400000);
  const isBlocked = lic.status === 'blocked';
  const isExpired = Number.isFinite(expMs) && now > expMs;

  let computedStatus = 'active';
  let blockReason = '';
  if (isBlocked) {
    computedStatus = 'blocked';
    blockReason = 'Sua licença foi suspensa pelo administrador. Entre em contato para regularizar.';
  } else if (isExpired) {
    computedStatus = 'expired';
    blockReason = `Sua assinatura mensal venceu em ${new Date(lic.expires_at).toLocaleDateString('pt-BR')}. Realize o pagamento abaixo para destravar imediatamente!`;
  }

  return {
    valid: computedStatus === 'active',
    computedStatus,
    daysLeft,
    blockReason,
    companyName: lic.company_name || '',
    planName: lic.plan_name || 'Plano Mensal',
    monthlyPrice: Number(lic.monthly_price || 0),
    expiresAt: lic.expires_at,
    vendorName: lic.vendor_name || cfg.vendorName,
    vendorPixKey: lic.vendor_pix_key || cfg.vendorPixKey,
    supportWhatsApp: lic.support_whatsapp || cfg.supportWhatsApp,
    pixCopyPaste: lic.pix_copy_paste || '',
    serverTime: now
  };
}

/**
 * Valida chave no servidor direto (Painel-Admin-Licencas na porta 4000 / VPS / Túnel)
 */
async function verifyAgainstDirectServer(cfg, licenseKey, hwid) {
  const serverUrl = String(cfg.licenseServerUrl || 'http://localhost:4000').replace(/\/$/, '');
  const res = await fetch(`${serverUrl}/api/license/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      licenseKey,
      hwid,
      machineName: os.hostname()
    })
  });
  const data = await res.json();
  return data;
}

/**
 * Atualiza e valida o estado atual da licença
 */
export async function refreshLicenseVerification(explicitKey = null) {
  const cfg = loadLicenseConfig();
  const hwid = getMachineHwid();

  // Na pasta Mestre do Desenvolvedor (sem enforceLicense), nunca trava!
  if (!cfg.enforceLicense) {
    cachedState = {
      ...cachedState,
      enforced: false,
      valid: true,
      status: 'unlocked_master',
      hwid,
      allowMultiCompany: true
    };
    return cachedState;
  }

  const savedToken = readSignedToken();
  const keyToCheck = String(explicitKey || savedToken?.licenseKey || '')
    .trim()
    .toUpperCase();

  if (!keyToCheck) {
    cachedState = {
      enforced: true,
      valid: false,
      status: 'unactivated',
      licenseKey: '',
      companyName: '',
      planName: '',
      monthlyPrice: 0,
      expiresAt: null,
      daysLeft: 0,
      blockReason: 'Ative o programa inserindo sua Chave de Licença fornecida na contratação.',
      vendorName: cfg.vendorName || 'Suporte Comercial',
      vendorPixKey: cfg.vendorPixKey || '',
      supportWhatsApp: cfg.supportWhatsApp || '',
      pixCopyPaste: '',
      pixQrDataUrl: '',
      hwid,
      allowMultiCompany: Boolean(cfg.allowMultiCompany),
      lastCheckedAt: new Date().toISOString()
    };
    return cachedState;
  }

  try {
    const remote =
      cfg.connectionMode === 'supabase' && cfg.supabaseUrl && cfg.supabaseAnonKey
        ? await verifyAgainstSupabase(cfg, keyToCheck, hwid)
        : await verifyAgainstDirectServer(cfg, keyToCheck, hwid);

    const qrDataUrl = await attachQrIfPresent(remote.pixCopyPaste || '');
    const effectiveMulti =
      remote.allowMultiCompany !== undefined
        ? Boolean(remote.allowMultiCompany)
        : Boolean(cfg.allowMultiCompany);

    const nextToken = {
      licenseKey: keyToCheck,
      valid: Boolean(remote.valid),
      status: remote.computedStatus || (remote.valid ? 'active' : 'blocked'),
      inTrustOverride: Boolean(remote.inTrustOverride),
      trustUnlockUntil: remote.trustUnlockUntil || null,
      companyName: remote.companyName || '',
      planName: remote.planName || 'Mensal',
      monthlyPrice: Number(remote.monthlyPrice || 0),
      expiresAt: remote.expiresAt || null,
      daysLeft: remote.daysLeft ?? 0,
      blockReason: remote.blockReason || '',
      clientNotice: remote.clientNotice || '',
      allowMultiCompany: effectiveMulti,
      vendorName: remote.vendorName || cfg.vendorName || 'Suporte Comercial',
      vendorPixKey: remote.vendorPixKey || cfg.vendorPixKey || '',
      supportWhatsApp: remote.supportWhatsApp || cfg.supportWhatsApp || '',
      pixCopyPaste: remote.pixCopyPaste || '',
      lastObservedTime: Math.max(Date.now(), Number(remote.serverTime || 0))
    };

    if (remote.computedStatus !== 'invalid_key') {
      writeSignedToken(nextToken);
    }

    cachedState = {
      enforced: true,
      ...nextToken,
      pixQrDataUrl: qrDataUrl,
      hwid,
      allowMultiCompany: effectiveMulti,
      lastCheckedAt: new Date().toISOString()
    };
    return cachedState;
  } catch (err) {
    // Caso a internet oscile momentaneamente, usa token assinado local respeitando também liberação em confiança!
    if (savedToken && savedToken.licenseKey === keyToCheck) {
      const now = Date.now();
      const clockRolledBack = savedToken.lastObservedTime && now + 300000 < savedToken.lastObservedTime;
      const expMs = savedToken.expiresAt ? new Date(savedToken.expiresAt).getTime() : 0;
      const trustMs = savedToken.trustUnlockUntil ? new Date(savedToken.trustUnlockUntil).getTime() : 0;
      const expiredLocally = expMs > 0 && now > expMs && now > trustMs && savedToken.status !== 'lifetime';

      if (clockRolledBack) {
        cachedState = {
          ...cachedState,
          enforced: true,
          valid: false,
          status: 'blocked',
          licenseKey: keyToCheck,
          blockReason:
            'Detectada alteração no relógio do sistema. Conecte-se à internet para revalidar sua licença.',
          hwid,
          allowMultiCompany: Boolean(savedToken.allowMultiCompany)
        };
        return cachedState;
      }

      if (!expiredLocally && savedToken.valid) {
        cachedState = {
          enforced: true,
          ...savedToken,
          daysLeft: Math.ceil((Math.max(expMs, trustMs) - now) / 86400000),
          pixQrDataUrl: await attachQrIfPresent(savedToken.pixCopyPaste || ''),
          hwid,
          allowMultiCompany: Boolean(savedToken.allowMultiCompany),
          lastCheckedAt: new Date().toISOString()
        };
        return cachedState;
      }

      const qrDataUrl = await attachQrIfPresent(savedToken.pixCopyPaste || '');
      cachedState = {
        enforced: true,
        ...savedToken,
        valid: false,
        status: expiredLocally ? 'expired' : savedToken.status,
        blockReason:
          savedToken.blockReason ||
          'Sua assinatura mensal venceu. Conecte-se e realize a renovação para liberar o sistema.',
        pixQrDataUrl: qrDataUrl,
        hwid,
        allowMultiCompany: Boolean(savedToken.allowMultiCompany),
        lastCheckedAt: new Date().toISOString()
      };
      return cachedState;
    }

    cachedState = {
      enforced: true,
      valid: false,
      status: 'unactivated',
      licenseKey: keyToCheck,
      blockReason:
        'Não foi possível conectar ao servidor de licenças para validar esta chave. Verifique sua conexão ou se o servidor de licenças está online.',
      vendorName: cfg.vendorName || 'Suporte Comercial',
      vendorPixKey: cfg.vendorPixKey || '',
      supportWhatsApp: cfg.supportWhatsApp || '',
      pixCopyPaste: '',
      pixQrDataUrl: '',
      hwid,
      allowMultiCompany: Boolean(cfg.allowMultiCompany),
      lastCheckedAt: new Date().toISOString()
    };
    return cachedState;
  }
}

export function getLicenseState() {
  return cachedState;
}

export function isSystemLicensed() {
  if (!cachedState.enforced) return true;
  return Boolean(cachedState.valid);
}

export function startLicenseHeartbeat() {
  refreshLicenseVerification().catch(() => {});
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  // Verifica a cada 8 segundos em background para bloquear ou destravar quase instantaneamente!
  heartbeatTimer = setInterval(() => {
    refreshLicenseVerification().catch(() => {});
  }, 8000);
}
