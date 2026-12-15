// Renders src/assets/logo.svg to src/assets/icon.png (256px) and src/assets/icon.ico (16–256px).
// Usage: npx electron scripts/make-icon.js
const { app, BrowserWindow, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'src', 'assets');
const svg = fs.readFileSync(path.join(dir, 'logo.svg'), 'utf8');

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 256, height: 256, show: false, transparent: true, frame: false, webPreferences: { offscreen: true } });
  win.webContents.setZoomFactor(1);
  const html = `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', '<svg width="256" height="256" ')}</body></html>`;
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  await new Promise((r) => setTimeout(r, 500));
  const shot = (await win.webContents.capturePage()).resize({ width: 256, height: 256, quality: 'best' });
  fs.writeFileSync(path.join(dir, 'icon.png'), shot.toPNG());

  // ICO with PNG-compressed entries (supported since Windows Vista).
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const pngs = sizes.map((s) => (s === 256 ? shot : shot.resize({ width: s, height: s, quality: 'best' })).toPNG());
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((s, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(s === 256 ? 0 : s, e); header.writeUInt8(s === 256 ? 0 : s, e + 1);
    header.writeUInt8(0, e + 2); header.writeUInt8(0, e + 3);
    header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(pngs[i].length, e + 8); header.writeUInt32LE(offset, e + 12);
    offset += pngs[i].length;
  });
  fs.writeFileSync(path.join(dir, 'icon.ico'), Buffer.concat([header, ...pngs]));
  console.log('wrote icon.png and icon.ico');
  app.exit(0);
});
