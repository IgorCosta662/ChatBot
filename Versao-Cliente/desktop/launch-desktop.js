import { spawn, exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.join(__dirname, '..');

const APP_URL = 'http://localhost:3001';

console.log(' Iniciando OmniBot Studio em Modo Aplicativo Desktop Windows...');

// 1. Sobe o servidor backend (que também serve o frontend compilado em /dist)
const serverProc = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], {
  cwd: ROOT,
  stdio: 'inherit'
});

// 2. Localiza Microsoft Edge ou Google Chrome para abrir janela nativa estilo Desktop App (--app)
const browserCandidates = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
];

function openNativeWindow() {
  const foundBrowser = browserCandidates.find(p => fs.existsSync(p));
  if (foundBrowser) {
    spawn(
      foundBrowser,
      [`--app=${APP_URL}`, '--window-size=1360,860', '--new-window'],
      { detached: true, stdio: 'ignore' }
    ).unref();
    console.log(` Janela Desktop aberta via: ${path.basename(foundBrowser)}`);
  } else {
    exec(`start "" "${APP_URL}"`);
  }
}

setTimeout(openNativeWindow, 1500);

process.on('SIGINT', () => {
  serverProc.kill();
  process.exit(0);
});
