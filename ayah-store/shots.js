// Captures six 1920x1080 Store screenshots (run: electron shots.js)
process.env.AYAH_SHOTS = '1';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { serve } = require('./main.js');

const PAGES = ['home', 'today', 'amthal', 'index', 'kids', 'guide'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');

app.whenReady().then(async () => {
  serve();
  const out = path.join(__dirname, 'screenshots');
  fs.mkdirSync(out, { recursive: true });
  const win = new BrowserWindow({ width: 1920, height: 1080, show: false, webPreferences: { offscreen: true } });
  win.webContents.setContentSize?.(1920, 1080);
  win.setContentSize(1920, 1080);
  for (const [i, page] of PAGES.entries()) {
    await win.loadURL('app://ayah/index.html#' + page);
    await wait(6000);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(out, `${i + 1}-${page}.png`), img.resize({ width: 1920, height: 1080 }).toPNG());
  }
  app.quit();
});
