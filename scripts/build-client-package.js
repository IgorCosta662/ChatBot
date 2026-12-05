import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'Versao-Cliente');
const ADMIN_DATA_DIR = path.join(ROOT, 'Painel-Admin-Licencas', 'data');
const ADMIN_DB = path.join(ADMIN_DATA_DIR, 'licenses-db.json');
const SIGNING_KEYS_FILE = path.join(ADMIN_DATA_DIR, 'signing-keys.json');

console.log('========================================================');
console.log(' Empacotando pasta Versao-Cliente (Protegida e Assinada Ed25519)');
console.log('========================================================');

function ensureVendorPublicKey() {
  if (!fs.existsSync(ADMIN_DATA_DIR)) {
    fs.mkdirSync(ADMIN_DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(SIGNING_KEYS_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(SIGNING_KEYS_FILE, 'utf-8'));
      if (parsed.publicKeyPem && parsed.privateKeyPem) {
        return parsed.publicKeyPem;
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
  fs.writeFileSync(SIGNING_KEYS_FILE, JSON.stringify(bundle, null, 2), 'utf-8');
  return bundle.publicKeyPem;
}

const publicKeyPem = ensureVendorPublicKey();

// 1. Garante estrutura limpa em Versao-Cliente (preservando config se já existir)
const existingConfigPath = path.join(OUT_DIR, 'config', 'license-config.json');
let existingConfig = null;
if (fs.existsSync(existingConfigPath)) {
  try {
    existingConfig = JSON.parse(fs.readFileSync(existingConfigPath, 'utf-8'));
  } catch {}
}

fs.mkdirSync(path.join(OUT_DIR, 'server', 'public'), { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, 'desktop'), { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, 'config'), { recursive: true });

// 2. Empacota e minifica todo o backend com trava imutável (__OMNIBOT_CLIENT_BUILD__) + Chave Pública Ed25519 embutida
await esbuild.build({
  entryPoints: [path.join(ROOT, 'server', 'index.js')],
  outfile: path.join(OUT_DIR, 'server', 'index.js'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  minify: true,
  legalComments: 'none',
  define: {
    'globalThis.__OMNIBOT_CLIENT_BUILD__': 'true',
    'globalThis.__OMNIBOT_LICENSE_PUBKEY__': JSON.stringify(publicKeyPem)
  }
});
console.log('✓ Servidor backend empacotado, assinado (Ed25519) e minificado com sucesso!');

// 3. Copia frontend compilado (/dist) e arquivos públicos do widget
const distSrc = path.join(ROOT, 'dist');
if (!fs.existsSync(distSrc)) {
  throw new Error('Pasta dist/ não encontrada. Rode "npm run build" antes.');
}
fs.rmSync(path.join(OUT_DIR, 'dist'), { recursive: true, force: true });
fs.cpSync(distSrc, path.join(OUT_DIR, 'dist'), { recursive: true });

const pubSrc = path.join(ROOT, 'server', 'public');
if (fs.existsSync(pubSrc)) {
  fs.cpSync(pubSrc, path.join(OUT_DIR, 'server', 'public'), { recursive: true });
}

// 4. Copia launcher Desktop
fs.copyFileSync(
  path.join(ROOT, 'desktop', 'launch-desktop.js'),
  path.join(OUT_DIR, 'desktop', 'launch-desktop.js')
);

// 5. Gera package.json enxuto apenas com dependências de execução do servidor
const clientPkg = {
  name: 'omnibot-cliente-licenciado',
  version: '1.0.0',
  private: true,
  type: 'module',
  scripts: {
    start: 'node desktop/launch-desktop.js',
    web: 'node server/index.js'
  },
  dependencies: {
    '@whiskeysockets/baileys': '^7.0.0-rc14',
    cors: '^2.8.5',
    express: '^4.21.2',
    pino: '^10.4.0',
    qrcode: '^1.5.4',
    unpdf: '^0.12.1'
  }
};
fs.writeFileSync(
  path.join(OUT_DIR, 'package.json'),
  JSON.stringify(clientPkg, null, 2),
  'utf-8'
);

// 6. Gera config/license-config.json sincronizado com o Painel-Admin-Licencas
let vendorCfg = {
  vendorName: 'OmniBot Sistemas & IA',
  pixKey: 'seu-pix@email.com.br',
  supportWhatsApp: '5511999999999',
  connectionMode: 'direct',
  serverPublicUrl: 'http://localhost:4000',
  supabaseUrl: '',
  supabaseAnonKey: ''
};
if (fs.existsSync(ADMIN_DB)) {
  try {
    const parsedAdmin = JSON.parse(fs.readFileSync(ADMIN_DB, 'utf-8'));
    if (parsedAdmin.vendorSettings) {
      vendorCfg = { ...vendorCfg, ...parsedAdmin.vendorSettings };
    }
  } catch {}
}

const finalLicenseCfg = {
  ...(existingConfig || {}),
  enforceLicense: true,
  allowMultiCompany: Boolean(existingConfig?.allowMultiCompany ?? false),
  connectionMode: vendorCfg.connectionMode || existingConfig?.connectionMode || 'direct',
  licenseServerUrl: (
    vendorCfg.serverPublicUrl ||
    existingConfig?.licenseServerUrl ||
    'http://localhost:4000'
  ).replace(/\/$/, ''),
  supabaseUrl: vendorCfg.supabaseUrl || existingConfig?.supabaseUrl || '',
  supabaseAnonKey: vendorCfg.supabaseAnonKey || existingConfig?.supabaseAnonKey || '',
  vendorName: vendorCfg.vendorName || existingConfig?.vendorName || 'Suporte Comercial',
  supportWhatsApp: vendorCfg.supportWhatsApp || existingConfig?.supportWhatsApp || '',
  vendorPixKey: vendorCfg.pixKey || existingConfig?.vendorPixKey || '',
  licensePublicKey: publicKeyPem
};
fs.writeFileSync(existingConfigPath, JSON.stringify(finalLicenseCfg, null, 2), 'utf-8');

// 7. Cria atalho de inicialização automática para o PC do Cliente
const clientBat = `@echo off
chcp 65001 >nul
set "PATH=C:\\Program Files\\nodejs;%PATH%"
title OmniBot Studio - Sistema Inteligente de Atendimento
cd /d "%~dp0"
echo ========================================================
echo Iniciando Sistema de Atendimento Inteligente...
echo ========================================================
where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [ATENCAO] Instale primeiro o Node.js LTS em: https://nodejs.org
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo [Primeira Inicializacao] Instalando componentes no computador... Aguarde...
  call npm install --omit=dev
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001" ^| findstr "LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)
node desktop/launch-desktop.js
pause
`;
fs.writeFileSync(path.join(OUT_DIR, 'Iniciar-Sistema-Cliente.bat'), clientBat, 'utf-8');

console.log('✓ Pasta Versao-Cliente gerada e pronta para copiar para o PC do cliente!');
