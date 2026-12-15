// Checks the sign-in screen. Run once with src/oauth-client.json present and once without.
// Usage: npx electron scripts/signin-check.js <outDir> <label>
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const label = process.argv[process.argv.length - 1];
const out = process.argv[process.argv.length - 2];
app.setPath('userData', path.join(out, 'userdata-signin-' + label));
require(path.join(__dirname, '..', 'src', 'main.js'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  await wait(2500);
  const win = BrowserWindow.getAllWindows()[0];
  const js = (code) => win.webContents.executeJavaScript(code);
  let result;
  try {
    result = await js(`({
      googleButton: !document.querySelector('#googleBlock').hidden,
      noKeyNote: !document.querySelector('#noKeyNote').hidden,
      advancedOpen: document.querySelector('#advanced').open,
      appPasswordForm: !!document.querySelector('#imapForm'),
      demoLink: !!document.querySelector('#demoBtn')
    })`);
    fs.writeFileSync(path.join(out, 'signin-' + label + '.png'), (await win.webContents.capturePage()).toPNG());
  } catch (ex) {
    result = { fatal: String(ex) };
  }
  fs.writeFileSync(path.join(out, 'signin-' + label + '.json'), JSON.stringify(result, null, 2));
  app.exit(0);
});
