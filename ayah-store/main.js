// «نعيش مع آية» — desktop shell for Microsoft Store
// إعداد م. أحمد خضر عريقات — على روح الحاجة سليمة محمود عريقات
const { app, BrowserWindow, shell, protocol } = require('electron');
const path = require('path');
const fs = require('fs');

// The app loads data/*.json with fetch(), which does not work over file://
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

const ROOT = path.join(__dirname, 'app');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.png': 'image/png'
};
const CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; " +
  "script-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; media-src https://everyayah.com";
const isExternal = (url) => /^https?:|^mailto:/i.test(url);

function serve() {
  protocol.handle('app', async (req) => {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (p === '/') p = '/index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
    try {
      const body = await fs.promises.readFile(file);
      return new Response(body, { headers: {
        'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
        'content-security-policy': CSP
      } });
    } catch { return new Response('', { status: 404 }); }
  });
}

function create() {
  const win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 520, backgroundColor: '#06444e',
    title: 'نعيش مع آية', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  win.loadURL('app://ayah/index.html#today');
  win.webContents.setWindowOpenHandler(({ url }) => { if (isExternal(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (isExternal(url)) { e.preventDefault(); shell.openExternal(url); } });
}

// shots.js reuses serve() to capture the Store screenshots
module.exports = { serve };

if (!process.env.AYAH_SHOTS) {
  if (!app.requestSingleInstanceLock()) app.quit();
  else {
    app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
    app.whenReady().then(() => { serve(); create(); });
    app.on('window-all-closed', () => app.quit());
  }
}
