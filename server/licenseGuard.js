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

// Constantes injetadas pelo esbuild ao gerar a pasta Versao-Cliente (imutáveis pelo usuário final)
const IS_CLIENT_BUILD = Boolean(globalThis.__OMNIBOT_CLIENT_BUILD__);
const EMBEDDED_PUBLIC_KEY = String(globalThis.__OMNIBOT_LICENSE_PUBKEY__ || '').trim();

let cachedState = {
  enforced: IS_CLIENT_BUILD,
  valid: !IS_CLIENT_BUILD,
  status: IS_CLIENT_BUILD ? 'unactivated' : 'unlocked_master',
  licenseKey: '',
  companyName: '',
  planName: '',
  monthlyPrice: 0,
  expiresAt: null,
  daysLeft: IS_CLIENT_BUILD ? 0 : 999,
  blockReason: '',
  vendorName: 'Suporte Comercial',
  vendorPixKey: '',
  supportWhatsApp: '',
  pixCopyPaste: '',
  pixQrDataUrl: '',
  hwid: '',
  allowMultiCompany: !IS_CLIENT_BUILD,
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
  let parsed = {};
  if (fs.existsSync(CONFIG_PATH)) {
    try {
      parsed = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8')) || {};
    } catch {
      parsed = { enforceLicense: true };
    }
  } else if (IS_CLIENT_BUILD) {
    parsed = { enforceLicense: true };
  } else {
    return { enforceLicense: false };
  }

  // Em builds de cliente (__OMNIBOT_CLIENT_BUILD__), NUNCA permite desligar enforceLicense via JSON!
  if (IS_CLIENT_BUILD) {
    parsed.enforceLicense = true;
  }
  return parsed;
}

function getEffectivePublicKey(cfg = {}) {
  return EMBEDDED_PUBLIC_KEY || String(cfg.licensePublicKey || '').trim();
}

function verifyEd25519Receipt(signedReceipt, publicKeyPem, expectedKey, expectedHwid) {
  if (!signedReceipt?.payload || !signedReceipt?.signature || !publicKeyPem) {
    return false;
  }
  try {
    const payloadJson = JSON.stringify(signedReceipt.payload);
    const sigBuf = Buffer.from(String(signedReceipt.signature), 'base64');
    const ok = crypto.verify(null, Buffer.from(payloadJson, 'utf-8'), publicKeyPem, sigBuf);
    if (!ok) return false;

    const p = signedReceipt.payload;
    if (String(p.licenseKey || '').toUpperCase() !== String(expectedKey || '').toUpperCase()) {
      return false;
    }
    if (expectedHwid && p.hwid && p.hwid !== expectedHwid) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Sela estado local combinando recibo Ed25519 (quando disponível) + vínculo de máquina (HWID)
 */
function computeLocalHardwareSeal(dataObj) {
  const machineKey = crypto
    .createHash('sha256')
    .update(`omnibot-local-seal|${getMachineHwid()}|${os.userInfo?.()?.username || ''}`)
    .digest();
  return crypto
    .createHmac('sha256', machineKey)
    .update(JSON.stringify(dataObj))
    .digest('hex');
}

function writeSignedToken(dataObj) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const seal = computeLocalHardwareSeal(dataObj);
  const encoded = Buffer.from(JSON.stringify({ data: dataObj, seal }), 'utf-8').toString('base64');
  fs.writeFileSync(TOKEN_PATH, encoded, 'utf-8');
}

function readSignedToken(cfg = {}) {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  try {
    const raw = Buffer.from(fs.readFileSync(TOKEN_PATH, 'utf-8'), 'base64').toString('utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed?.data || !parsed?.seal) return null;

    const expectedSeal = computeLocalHardwareSeal(parsed.data);
    const bufA = Buffer.from(String(parsed.seal), 'utf-8');
    const bufB = Buffer.from(expectedSeal, 'utf-8');
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      return null;
    }

    // Se houver chave pública Ed25519 configurada e o modo for servidor direto, exige recibo criptográfico autêntico!
    const pubKey = getEffectivePublicKey(cfg);
    if (pubKey && cfg.connectionMode !== 'supabase') {
      const okReceipt = verifyEd25519Receipt(
        parsed.data.signedReceipt,
        pubKey,
        parsed.data.licenseKey,
        getMachineHwid()
      );
      if (!okReceipt) return null;
    }

    return parsed.data;
  } catch {
    return null;
  }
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
 * Valida chave no Supabase (prioriza função RPC SECURITY DEFINER e mantém fallback REST)
 */
async function verifyAgainstSupabase(cfg, licenseKey, hwid) {
  const baseUrl = String(cfg.supabaseUrl || '').replace(/\/$/, '');
  const apiKey = String(cfg.supabaseAnonKey || '').trim();
  const headers = {
    'Content-Type': 'application/json',
    apikey: apiKey,
    Authorization: `Bearer ${apiKey}`
  };

  let lic = null;

  // 1) Tenta primeiro via RPC segura (verify_omnibot_license)
  const rpcRes = await fetch(`${baseUrl}/rest/v1/rpc/verify_omnibot_license`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ p_key: licenseKey, p_hwid: hwid })
  });

  if (rpcRes.ok) {
    const rpcRows = await rpcRes.json();
    lic = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
  } else if (rpcRes.status === 404) {
    // 2) Fallback compatível caso o SQL antigo da tabela esteja em uso
    const res = await fetch(
      `${baseUrl}/rest/v1/omnibot_licenses?license_key=eq.${encodeURIComponent(licenseKey)}&select=*`,
      { headers }
    );
    if (!res.ok) throw new Error(`Falha ao consultar servidor Supabase (${res.status})`);
    const rows = await res.json();
    lic = rows?.[0];

    if (lic && !lic.hwid) {
      await fetch(
        `${baseUrl}/rest/v1/omnibot_licenses?license_key=eq.${encodeURIComponent(licenseKey)}`,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ hwid })
        }
      ).catch(() => {});
      lic.hwid = hwid;
    }
  } else {
    throw new Error(`Falha ao validar no Supabase (${rpcRes.status})`);
  }

  if (!lic) {
    return {
      valid: false,
      computedStatus: 'invalid_key',
      blockReason: 'Chave de licença não encontrada. Verifique se digitou corretamente.'
    };
  }

  if (lic.hwid && lic.hwid !== hwid) {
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
    allowMultiCompany: Boolean(lic.allow_multi_company),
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
 * verificando assinatura digital assimétrica Ed25519 contra servidores falsos!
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

  // Se a chave for válida/encontrada e tivermos a chave pública Ed25519 do vendedor, exige assinatura autêntica!
  const pubKey = getEffectivePublicKey(cfg);
  if (pubKey && data?.computedStatus !== 'invalid_key' && data?.computedStatus !== 'hwid_mismatch') {
    const authentic = verifyEd25519Receipt(data.signedReceipt, pubKey, licenseKey, hwid);
    if (!authentic) {
      return {
        valid: false,
        computedStatus: 'blocked',
        blockReason:
          'Assinatura digital do servidor de licenças inválida ou adulterada. Contate o fornecedor oficial.'
      };
    }
    // Usa os valores autenticados pelo recibo Ed25519
    const r = data.signedReceipt.payload;
    data.valid = Boolean(r.valid);
    data.computedStatus = r.computedStatus;
    data.expiresAt = r.expiresAt;
    data.trustUnlockUntil = r.trustUnlockUntil;
    data.allowMultiCompany = Boolean(r.allowMultiCompany);
    data.serverTime = r.serverTime;
  }

  return data;
}

/**
 * Atualiza e valida o estado atual da licença
 */
export async function refreshLicenseVerification(explicitKey = null) {
  const cfg = loadLicenseConfig();
  const hwid = getMachineHwid();

  // Na pasta Mestre do Desenvolvedor (onde IS_CLIENT_BUILD === false e sem enforceLicense), nunca trava!
  if (!IS_CLIENT_BUILD && !cfg.enforceLicense) {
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

  const savedToken = readSignedToken(cfg);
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
      allowMultiCompany: false,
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
      signedReceipt: remote.signedReceipt || null,
      lastObservedTime: Math.max(Date.now(), Number(remote.serverTime || 0))
    };

    if (remote.computedStatus !== 'invalid_key' && remote.computedStatus !== 'hwid_mismatch') {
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
  } catch {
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
      allowMultiCompany: false,
      lastCheckedAt: new Date().toISOString()
    };
    return cachedState;
  }
}

export function getLicenseState() {
  return cachedState;
}

export function isSystemLicensed() {
  if (!IS_CLIENT_BUILD && !cachedState.enforced) return true;
  return Boolean(cachedState.valid);
}

export function startLicenseHeartbeat() {
  refreshLicenseVerification().catch(() => {});
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = setInterval(() => {
    refreshLicenseVerification().catch(() => {});
  }, 8000);
}
