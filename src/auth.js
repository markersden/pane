// Google OAuth for desktop apps: system browser + loopback redirect + PKCE. One token set per account.
// The app never sees your Google password; Google hands back a token after you approve.
const http = require('http');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { shell } = require('electron');
const store = require('./store');

const SCOPES = ['https://www.googleapis.com/auth/gmail.modify'];

// The app's own Google key, shipped in src/oauth-client.json (see oauth-client.example.json).
// If it's missing, fall back to a key the user entered under "Use your own Google key".
function builtInClient() {
  try {
    const c = JSON.parse(fs.readFileSync(path.join(__dirname, 'oauth-client.json'), 'utf8'));
    const id = c.clientId || (c.installed && c.installed.client_id);
    const secret = c.clientSecret || (c.installed && c.installed.client_secret);
    if (id && !/YOUR_CLIENT_ID/.test(id)) return { clientId: id, clientSecret: secret || '' };
  } catch {}
  return null;
}
function client(preferOwn) {
  const own = store.getConfig();
  if (preferOwn && own.clientId) return own;
  return builtInClient() || (own.clientId ? own : { clientId: '', clientSecret: '' });
}
const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

class AuthRequired extends Error {
  constructor(msg, account) { super(msg || 'Please sign in again.'); this.code = 'AUTH_REQUIRED'; this.account = account; }
}

function resultPage(message) {
  return `<!doctype html><meta charset="utf-8"><title>Pane</title>
<body style="margin:0;height:100vh;display:grid;place-items:center;background:#1c1d21;color:#fff;font-family:Segoe UI,sans-serif">
<div style="padding:32px 40px;border-radius:24px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);font-size:16px">${message}</div></body>`;
}

async function postForm(url, params) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params)
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error_description || json.error || `Token request failed (${res.status})`);
    err.oauthError = json.error;
    throw err;
  }
  return json;
}

// Opens Google's sign-in in the browser; resolves with a token set (not yet tied to an account).
async function signIn(preferOwn) {
  const { clientId, clientSecret } = client(preferOwn);
  if (!clientId) throw new Error('No Google key is set up. Add your own Google key under Advanced.');

  const verifier = b64url(crypto.randomBytes(32));
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  const state = b64url(crypto.randomBytes(16));

  const { code, redirectUri } = await new Promise((resolve, reject) => {
    let redirectUri;
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname !== '/callback') { res.writeHead(404); res.end(); return; }
      const ok = u.searchParams.get('state') === state && u.searchParams.get('code');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(resultPage(ok ? 'Signed in. You can close this tab and go back to Pane.' : 'Sign-in did not finish. Go back to Pane and try again.'));
      clearTimeout(timer);
      server.close();
      if (ok) resolve({ code: u.searchParams.get('code'), redirectUri });
      else reject(new Error(u.searchParams.get('error') === 'access_denied'
        ? 'Google did not allow this sign-in. If you cancelled, just try again. Otherwise, while the app is in Testing, the address must be added under Test users in Google Cloud (Google Auth Platform → Audience). School and work accounts may also be blocked by their admin.'
        : 'Sign-in failed.'));
    });
    const timer = setTimeout(() => { server.close(); reject(new Error('Sign-in timed out.')); }, 5 * 60 * 1000);
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      redirectUri = `http://127.0.0.1:${server.address().port}/callback`;
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: SCOPES.join(' '),
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state,
        access_type: 'offline',
        prompt: 'select_account consent'
      });
      shell.openExternal('https://accounts.google.com/o/oauth2/v2/auth?' + params);
    });
  });

  const tok = await postForm('https://oauth2.googleapis.com/token', {
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
    code_verifier: verifier
  });
  return {
    clientId,
    clientSecret,
    refresh_token: tok.refresh_token,
    access_token: tok.access_token,
    expiry: Date.now() + (tok.expires_in || 3600) * 1000
  };
}

const refreshing = new Map();
async function getAccessToken(accountId) {
  const acc = store.getAccount(accountId);
  const t = acc && acc.tokens;
  if (!t || !t.refresh_token) throw new AuthRequired('Not signed in.', accountId);
  if (t.access_token && t.expiry - 60_000 > Date.now()) return t.access_token;
  if (!refreshing.has(accountId)) {
    refreshing.set(accountId, (async () => {
      const { clientId, clientSecret } = t.clientId ? t : client(false);
      try {
        const tok = await postForm('https://oauth2.googleapis.com/token', {
          client_id: clientId, client_secret: clientSecret, refresh_token: t.refresh_token, grant_type: 'refresh_token'
        });
        store.updateTokens(accountId, { ...t, access_token: tok.access_token, expiry: Date.now() + (tok.expires_in || 3600) * 1000 });
        return tok.access_token;
      } catch (e) {
        if (e.oauthError === 'invalid_grant') {
          throw new AuthRequired(`Google signed out ${acc.email || 'this account'}. Please sign in again.`, accountId);
        }
        throw e;
      } finally { refreshing.delete(accountId); }
    })());
  }
  return refreshing.get(accountId);
}

function invalidate(accountId) {
  const acc = store.getAccount(accountId);
  if (acc) store.updateTokens(accountId, { ...acc.tokens, access_token: null, expiry: 0 });
}

async function revoke(tokens) {
  if (tokens && tokens.refresh_token) {
    try { await postForm('https://oauth2.googleapis.com/revoke', { token: tokens.refresh_token }); } catch {}
  }
}

const hasBuiltInClient = () => !!builtInClient();

module.exports = { signIn, getAccessToken, invalidate, revoke, hasBuiltInClient, AuthRequired };
