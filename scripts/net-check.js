// Checks that Pane can reach Google's sign-in and Gmail servers the way the app does (Chromium networking).
// Usage: npx electron scripts/net-check.js
const { app } = require('electron');
const path = require('path');

app.whenReady().then(async () => {
  const { webFetch } = require(path.join(__dirname, '..', 'src', 'web.js'));
  let ok = true;
  for (const [url, opts] of [
    ['https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token' }) }],
    ['https://gmail.googleapis.com/gmail/v1/users/me/profile', {}]
  ]) {
    try {
      const r = await webFetch(url, opts);
      console.log('OK    ', url, r.status, '(Google answered; an error status is expected without signing in)');
    } catch (e) { ok = false; console.log('FAILED', url, e.message, e.detail || ''); }
  }
  app.exit(ok ? 0 : 1);
});
