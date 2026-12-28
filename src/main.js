const { app, BrowserWindow, ipcMain, shell, dialog, Notification, Tray, Menu, nativeImage, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const store = require('./store');
const auth = require('./auth');
const gmail = require('./gmail');
const demo = require('./demo');
const { webFetch } = require('./web');
const updater = require('./updater');

let win = null;
let tray = null;
let quitting = false;
let demoMode = false;
const backend = () => (demoMode ? demo : gmail);
const accountList = () => (demoMode ? demo.ACCOUNTS : store.listAccounts());

// The app used to be called "Glass Mail": bring its accounts, settings and snoozes over once.
(function migrateOldName() {
  try {
    const appData = app.getPath('appData');
    const now = app.getPath('userData');
    if (path.dirname(now) !== appData) return; // custom data folder (tests): leave alone
    const old = path.join(appData, 'Glass Mail');
    if (!fs.existsSync(old) || fs.existsSync(path.join(now, 'settings.json'))) return;
    fs.mkdirSync(now, { recursive: true });
    for (const f of ['settings.json', 'accounts.bin', 'tokens.bin', 'snoozes.bin', 'cache.bin']) {
      if (fs.existsSync(path.join(old, f))) fs.copyFileSync(path.join(old, f), path.join(now, f));
    }
  } catch {}
})();

const APP_ICON = path.join(__dirname, 'assets', 'icon.png');
// Pane's own identity on Windows: the taskbar button, its icon and notifications belong to Pane,
// not to Electron's default ID (which Windows shows with Electron's logo).
// Copies run from source (electron.exe, Electron's logo) get a separate ID, because Windows remembers
// one taskbar icon per ID and would otherwise show the Electron logo for the installed Pane too.
const APP_ID = app.isPackaged ? 'app.pane.desktop' : 'app.pane.dev';
if (process.platform === 'win32') app.setAppUserModelId(APP_ID);


// One window only: a second launch focuses the running app (it may be sitting in the tray).
if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => showWindow());

function showWindow() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

// The window is frameless and transparent: Pane draws its own rounded glass frame, shadow, buttons and
// resize edges (see #frame and .grip in the renderer).
const MIN_W = 820, MIN_H = 560;
const workArea = (b) => (b ? screen.getDisplayMatching(b) : screen.getPrimaryDisplay()).workArea;
// Opens where it was last time if that still fits on a screen; otherwise centred, never bigger than the screen.
function startBounds() {
  const saved = store.getSettings().windowBounds;
  if (saved && saved.width && saved.height) {
    const wa = workArea(saved);
    const width = Math.min(saved.width, wa.width), height = Math.min(saved.height, wa.height);
    const x = Math.min(Math.max(saved.x, wa.x), wa.x + wa.width - width);
    const y = Math.min(Math.max(saved.y, wa.y), wa.y + wa.height - height);
    return { x, y, width, height };
  }
  const wa = workArea();
  const width = Math.min(1340, Math.round(wa.width * 0.92)), height = Math.min(860, Math.round(wa.height * 0.92));
  return { x: wa.x + Math.round((wa.width - width) / 2), y: wa.y + Math.round((wa.height - height) / 2), width, height };
}
// Transparent windows can't use Windows' own maximize reliably, so Pane fills the screen's work area itself.
let maxed = false, restoreBounds = null, resizingSelf = false, lastNormal = null;
function sendWinState() { if (win) win.webContents.send('win:state', { maximized: maxed }); }
function setMaxed(on) {
  if (!win || on === maxed) return;
  // Windows can report "maximize"/"move" while the bounds change; resizingSelf tells those handlers it was us.
  maxed = on;
  resizingSelf = true;
  if (on) restoreBounds = lastNormal || win.getBounds();
  const target = on ? workArea(restoreBounds) : restoreBounds;
  if (target) applyBounds(target);
  sendWinState();
  // Windows now and then ignores a resize of a transparent window. Check it took; ask again; and if it
  // still didn't, don't claim to be maximized.
  let tries = 0;
  const verify = () => {
    if (!win || win.isDestroyed() || maxed !== on || !target) { resizingSelf = false; return; }
    const b = win.getBounds();
    const ok = Math.abs(b.width - target.width) <= 4 && Math.abs(b.height - target.height) <= 4;
    if (ok) { resizingSelf = false; return; }
    // A window exactly the size of the work area can snap back to the size it first opened at; on a
    // retry, ask for 1px less height, which Windows doesn't treat as "maximized".
    if (++tries <= 3) { applyBounds(tries === 1 ? target : { ...target, height: target.height - 1 }); setTimeout(verify, 120); return; }
    resizingSelf = false;
    if (on) { maxed = false; sendWinState(); }
  };
  setTimeout(verify, 120);
}
function applyBounds(b) {
  win.setBounds({ x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) });
}
function createWindow() {
  win = new BrowserWindow({
    ...startBounds(),
    minWidth: Math.min(MIN_W, workArea().width),
    minHeight: Math.min(MIN_H, workArea().height),
    show: false,
    title: 'Pane',
    icon: APP_ICON,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Undo-send and snooze timers must fire on time even when Pane is minimized or hidden in the tray.
      backgroundThrottling: false,
      spellcheck: true
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win.show(); });

  // Links inside emails (target=_blank) open in the default browser; nothing navigates the app window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());

  maxed = false;
  lastNormal = null;
  // Windows' own maximize (Win+Up, snapping to the top) already fills the screen: just note it, and
  // remember the last normal size to go back to. (Never call unmaximize(): for transparent windows it
  // jumps back to the size the window first opened at.)
  win.on('maximize', () => {
    if (maxed || resizingSelf) return;
    // Electron sometimes reports "maximize" for transparent windows that didn't change size: only
    // believe it when the window really fills the screen.
    const b = win.getBounds(), wa = workArea(b);
    if (b.width < wa.width - 4 || b.height < wa.height - 4) return;
    restoreBounds = lastNormal || restoreBounds;
    maxed = true;
    sendWinState();
  });
  win.webContents.on('did-finish-load', sendWinState);
  // Dragging a filled-screen window by its top bar turns it back into a normal rounded window.
  win.on('will-move', () => { if (maxed && !resizingSelf) { maxed = false; sendWinState(); } });
  // Remember size and place for next time.
  let boundsTimer;
  const saveBounds = () => {
    if (!maxed && !resizingSelf && !win.isMinimized()) lastNormal = win.getBounds();
    clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => { if (win && !maxed && !win.isMinimized()) store.setSettings({ windowBounds: win.getBounds() }); }, 600);
  };
  win.on('resize', saveBounds);
  win.on('move', saveBounds);

  // Right-click on text, inputs, links and images (including inside emails). Email rows and the reader
  // have their own menu in the renderer, which suppresses this one.
  win.webContents.on('context-menu', (_e, p) => {
    const items = [];
    if (p.isEditable) {
      for (const s of (p.dictionarySuggestions || []).slice(0, 5)) items.push({ label: s, click: () => win.webContents.replaceMisspelling(s) });
      if (p.misspelledWord) items.push({ label: 'Add to dictionary', click: () => win.webContents.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: 'separator' });
      items.push({ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { type: 'separator' }, { role: 'selectAll' });
    } else {
      if (p.linkURL && /^(https?|mailto):/i.test(p.linkURL)) {
        items.push({ label: 'Open link in browser', click: () => shell.openExternal(p.linkURL) },
          { label: p.linkURL.startsWith('mailto:') ? 'Copy email address' : 'Copy link address', click: () => require('electron').clipboard.writeText(p.linkURL.replace(/^mailto:/i, '')) });
      }
      if (p.selectionText && p.selectionText.trim()) {
        if (items.length) items.push({ type: 'separator' });
        items.push({ role: 'copy' },
          { label: `Search mail for “${p.selectionText.trim().slice(0, 28)}${p.selectionText.trim().length > 28 ? '…' : ''}”`, click: () => win.webContents.send('ctx:search', p.selectionText.trim().slice(0, 200)) });
      }
      if (p.mediaType === 'image' && p.hasImageContents) {
        if (items.length) items.push({ type: 'separator' });
        items.push({ label: 'Copy image', click: () => win.webContents.copyImageAt(p.x, p.y) });
      }
    }
    if (items.length) Menu.buildFromTemplate(items).popup({ window: win });
  });

  // Closing hides to the tray so new-mail notifications and snoozes keep working.
  win.on('close', (e) => {
    if (!quitting && tray && store.getSettings().closeToTray) { e.preventDefault(); win.hide(); updater.windowHidden(); }
  });
  win.on('minimize', () => updater.windowHidden());
  win.on('closed', () => { win = null; });
}

// Wrap every IPC handler so the renderer gets {ok, data} or {ok:false, error, code, account}.
function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try { return { ok: true, data: await fn(...args) }; }
    catch (err) { return { ok: false, error: err.message || String(err), code: err.code || null, account: err.account || null }; }
  });
}

// ---------- window buttons + resizing from Pane's own edges ----------
handle('win:minimize', () => { if (win) win.minimize(); return true; });
handle('win:toggleMax', () => { setMaxed(!maxed); return true; });
handle('win:close', () => { if (win) win.close(); return true; });
let resizeStart = null;
handle('win:resizeStart', () => { resizeStart = win && !maxed ? win.getBounds() : null; return true; });
ipcMain.on('win:resizeMove', (_e, { edge, dx, dy }) => {
  if (!win || !resizeStart) return;
  let { x, y, width, height } = resizeStart;
  if (edge.includes('e')) width = Math.max(MIN_W, width + dx);
  if (edge.includes('s')) height = Math.max(MIN_H, height + dy);
  if (edge.includes('w')) { const w = Math.max(MIN_W, width - dx); x += width - w; width = w; }
  if (edge.includes('n')) { const h = Math.max(MIN_H, height - dy); y += height - h; height = h; }
  win.setBounds({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) });
});

// ---------- app & accounts ----------
handle('app:state', () => ({
  demo: demoMode,
  hasBuiltInKey: auth.hasBuiltInClient(),
  accounts: accountList(),
  signedIn: demoMode || store.listAccounts().length > 0,
  settings: store.getSettings()
}));

// Adds (or re-authorises) an account through Google's sign-in page.
handle('accounts:add', async () => {
  demoMode = false;
  const tokens = await auth.signIn();
  const tmp = store.newId();
  store.upsertAccount({ id: tmp, email: '', tokens });
  try {
    const p = await gmail.profile(tmp);
    const existing = store.listAccounts().find((a) => a.email.toLowerCase() === String(p.emailAddress).toLowerCase() && a.id !== tmp);
    if (existing) {
      store.updateTokens(existing.id, tokens);
      store.removeAccount(tmp);
    } else {
      store.upsertAccount({ id: tmp, email: p.emailAddress, tokens: store.getAccount(tmp).tokens });
    }
  } catch (e) { store.removeAccount(tmp); throw e; }
  startPolling();
  return store.listAccounts();
});
handle('accounts:remove', async (id) => {
  const acc = store.getAccount(id);
  store.removeAccount(id);
  if (acc) await auth.revoke(acc.tokens);
  store.saveSnoozes(store.getSnoozes().filter((s) => s.account !== id));
  const cache = store.getCache();
  for (const k of Object.keys(cache)) if (k.startsWith(id + '|')) delete cache[k];
  store.saveCache(cache);
  if (!store.listAccounts().length) stopPolling();
  return store.listAccounts();
});
handle('accounts:fill', async () => {
  // Earlier versions stored one account without its email; look it up.
  for (const a of store.listAccounts()) {
    if (!a.email) {
      try { const p = await gmail.profile(a.id); store.upsertAccount({ ...store.getAccount(a.id), email: p.emailAddress }); } catch {}
    }
  }
  return store.listAccounts();
});
handle('demo:start', () => { demoMode = true; return accountList(); });
handle('demo:stop', () => { demoMode = false; return true; });

handle('settings:set', (patch) => {
  const next = store.setSettings(patch);
  if ('startWithWindows' in patch && app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: !!next.startWithWindows, args: ['--hidden'] });
  }
  return next;
});

// ---------- mail ----------
const cacheKey = (acc, label, q) => `${acc}|${label || ''}|${q || ''}`;
let cacheMem = null;
let cacheTimer = null;
function cacheGet() { if (!cacheMem) cacheMem = demoMode ? {} : store.getCache(); return cacheMem; }
function cachePut(key, items) {
  if (demoMode) return;
  const c = cacheGet();
  c[key] = { at: Date.now(), items: items.slice(0, 40) };
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => store.saveCache(c), 1500);
}

// Lists one folder across one or more accounts and merges by date. pageToken is a JSON map of per-account tokens.
handle('mail:list', async ({ accounts, label, q, pageToken }) => {
  const tokens = pageToken ? JSON.parse(pageToken) : null;
  const ids = tokens ? accounts.filter((a) => tokens[a]) : accounts;
  const results = await Promise.all(ids.map(async (acc) => {
    try {
      // School/work accounts (not @gmail.com) default to one inbox; an explicit choice in Pane wins.
      const meta = (store.getSettings().accountMeta || {})[acc] || {};
      const email = (accountList().find((a) => a.id === acc) || {}).email || '';
      const noTabs = typeof meta.noTabs === 'boolean' ? meta.noTabs : (!!email && !/@(gmail|googlemail)\.com$/i.test(email));
      const r = await backend().list(acc, { label, q, pageToken: tokens ? tokens[acc] : undefined, noTabs });
      r.items.forEach((m) => { m.account = acc; });
      if (!tokens) cachePut(cacheKey(acc, label, q), r.items);
      return { acc, r };
    } catch (e) { return { acc, e }; }
  }));
  const failed = results.filter((x) => x.e);
  if (failed.length === results.length && failed.length) throw failed[0].e;
  const items = results.filter((x) => x.r).flatMap((x) => x.r.items).sort((a, b) => b.date - a.date);
  const next = {};
  results.forEach((x) => { if (x.r && x.r.nextPageToken) next[x.acc] = x.r.nextPageToken; });
  return {
    items,
    nextPageToken: Object.keys(next).length ? JSON.stringify(next) : null,
    errors: failed.map((x) => ({ account: x.acc, error: x.e.message, code: x.e.code || null }))
  };
});
handle('mail:cached', ({ accounts, label, q }) => {
  const c = cacheGet();
  const items = accounts.flatMap((acc) => ((c[cacheKey(acc, label, q)] || {}).items || []).map((m) => ({ ...m, account: acc })));
  return items.sort((a, b) => b.date - a.date);
});
handle('mail:labels', async (accounts) => {
  const out = {};
  await Promise.all(accounts.map(async (acc) => {
    try { out[acc] = await backend().labels(acc); } catch (e) { out[acc] = { user: [], counts: {}, error: e.message, code: e.code || null }; }
  }));
  return out;
});
handle('mail:thread', (acc, id) => backend().thread(acc, id));
handle('mail:modify', (acc, id, add, remove) => backend().modify(acc, id, add, remove));
handle('mail:modifyThread', (acc, id, add, remove) => backend().modifyThread(acc, id, add, remove));
handle('mail:trashThread', (acc, id) => backend().trashThread(acc, id));
handle('mail:untrashThread', (acc, id) => backend().untrashThread(acc, id));
handle('mail:signature', (acc, alias) => backend().signature(acc, alias));
handle('mail:aliases', (acc) => backend().aliases(acc));
handle('mail:saveAttachment', async ({ account, messageId, attachmentId, filename }) => {
  const safeName = String(filename || 'attachment').replace(/[\\/:*?"<>|]+/g, '_');
  const { canceled, filePath } = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), safeName) });
  if (canceled || !filePath) return null;
  const buf = await backend().attachment(account, messageId, attachmentId);
  fs.writeFileSync(filePath, buf);
  shell.showItemInFolder(filePath);
  return filePath;
});

// PDF preview: Pane's own viewer (PDF.js in the window) draws the pages. The bytes go straight to it;
// nothing is written to disk.
// Pictures are checked by their first bytes, not their name, before Pane shows them.
const IMAGE_MAGIC = [
  ['image/png', (b) => b[0] === 0x89 && b.subarray(1, 4).toString('latin1') === 'PNG'],
  ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/gif', (b) => b.subarray(0, 4).toString('latin1') === 'GIF8'],
  ['image/webp', (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
  ['image/bmp', (b) => b.subarray(0, 2).toString('latin1') === 'BM']
];
handle('mail:previewAttachment', async ({ account, messageId, attachmentId, filename }) => {
  const name = String(filename || '');
  const isPdf = /\.pdf$/i.test(name), isImg = /\.(png|jpe?g|gif|webp|bmp)$/i.test(name);
  if (!isPdf && !isImg) throw new Error('Only PDFs and pictures can be previewed.');
  const buf = await backend().attachment(account, messageId, attachmentId);
  if (isPdf) {
    if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Error("This file isn't a readable PDF. Save it instead.");
    return { kind: 'pdf', data: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength) };
  }
  const hit = IMAGE_MAGIC.find(([, test]) => buf.length > 12 && test(buf));
  if (!hit) throw new Error("This picture can't be shown. Save it instead.");
  return { kind: 'image', mimeType: hit[0], data: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength) };
});

// ---------- writing: attachments, drafts, scheduled mail ----------
// Files you attach stay on disk until you send; the window only ever sees an id, name and size.
const MAX_ATTACH = 25 * 1024 * 1024; // Gmail's limit for one email
const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', txt: 'text/plain', csv: 'text/csv',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', zip: 'application/zip', mp3: 'audio/mpeg', mp4: 'video/mp4', html: 'text/html', json: 'application/json' };
const mimeOf = (name) => MIME[(String(name).split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
const files = new Map(); // id -> { name, size, mimeType, path } or { ..., data }
const fileInfo = (id) => { const f = files.get(id); return { id, name: f.name, size: f.size, mimeType: f.mimeType }; };
function registerPath(p) {
  const st = fs.statSync(p);
  if (!st.isFile()) throw new Error(`${path.basename(p)} isn't a file.`);
  if (st.size > MAX_ATTACH) throw new Error(`${path.basename(p)} is bigger than Gmail's 25 MB limit.`);
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  files.set(id, { name: path.basename(p), size: st.size, mimeType: mimeOf(p), path: p });
  return fileInfo(id);
}
function registerData(name, mimeType, data) {
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  files.set(id, { name, size: data.length, mimeType: mimeType || mimeOf(name), data });
  return fileInfo(id);
}
handle('compose:pickFiles', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Attach files', properties: ['openFile', 'multiSelections'] });
  if (r.canceled) return [];
  return r.filePaths.map(registerPath);
});
handle('compose:addPaths', (paths) => (paths || []).filter(Boolean).map(registerPath));
// Pasted pictures (no file on disk).
handle('compose:addData', (name, mimeType, bytes) => {
  const data = Buffer.from(bytes || []);
  if (data.length > MAX_ATTACH) throw new Error(`${name} is bigger than Gmail's 25 MB limit.`);
  return registerData(String(name || 'pasted.png').slice(0, 120), String(mimeType || ''), data);
});
// Attachments of the email you forward come along (Gmail does the same).
async function resolveAttachments(acc, msg) {
  const out = [];
  for (const id of msg.files || []) {
    const f = files.get(id);
    if (!f) continue;
    out.push({ name: f.name, mimeType: f.mimeType, data: f.data || fs.readFileSync(f.path) });
  }
  for (const a of msg.fwd || []) out.push({ name: a.filename, mimeType: a.mimeType || mimeOf(a.filename), data: await backend().attachment(acc, a.messageId, a.attachmentId) });
  const total = out.reduce((n, a) => n + a.data.length, 0);
  if (total > MAX_ATTACH) throw new Error(`Attachments add up to ${(total / 1048576).toFixed(1)} MB. Gmail allows 25 MB per email.`);
  const { files: _f, fwd: _w, draftId: _d, ...rest } = msg;
  return { ...rest, attachments: out };
}
handle('mail:send', async (acc, msg) => {
  const full = await resolveAttachments(acc, msg);
  const r = await backend().send(acc, full);
  if (msg.draftId) await backend().deleteDraft(acc, msg.draftId);
  return r;
});
handle('draft:save', async (acc, draftId, msg) => backend().saveDraft(acc, draftId, await resolveAttachments(acc, msg)));
handle('draft:delete', (acc, draftId) => backend().deleteDraft(acc, draftId));
handle('draft:open', async (acc, messageId) => {
  const d = await backend().openDraft(acc, messageId);
  // Bring its attachments into Pane now: saving the draft again replaces the message they live in.
  const att = [];
  for (const a of d.attachments || []) {
    try { att.push(registerData(a.filename, a.mimeType, await backend().attachment(acc, d.messageId, a.attachmentId))); } catch {}
  }
  return { ...d, attachments: att };
});
const contactCache = new Map();
handle('mail:contacts', async (acc) => {
  const hit = contactCache.get(acc);
  if (hit && Date.now() - hit.at < 3600_000) return hit.list;
  const list = await backend().contacts(acc);
  contactCache.set(acc, { list, at: Date.now() });
  return list;
});
handle('mail:createLabel', (acc, name) => backend().createLabel(acc, name));

// Your name for the opening greeting: what you typed in Settings, else the name on your sent mail.
handle('profile:name', async () => {
  const typed = String(store.getSettings().userName || '').trim();
  if (typed) return typed;
  for (const a of accountList()) {
    try {
      const n = await backend().myName(a.id);
      if (n) { if (!demoMode) store.setSettings({ userName: n }); return n; }
    } catch {}
  }
  return '';
});

// Print: the email goes into a hidden window with scripts off, and Windows' print dialog opens.
handle('mail:print', async (html) => {
  const pw = new BrowserWindow({ show: false, ...(win && !win.isDestroyed() ? { parent: win } : {}), webPreferences: { javascript: false, sandbox: true, contextIsolation: true, nodeIntegration: false } });
  try {
    await pw.loadURL('data:text/html;charset=utf-8;base64,' + Buffer.from(String(html), 'utf8').toString('base64'));
    await new Promise((res) => setTimeout(res, 400)); // let pictures finish loading
    await new Promise((res, rej) => pw.webContents.print({ printBackground: true }, (ok, why) => (ok || why === 'cancelled' ? res() : rej(new Error("Couldn't print: " + why)))));
  } finally { if (!pw.isDestroyed()) pw.destroy(); }
  return true;
});

// Mute: a muted conversation skips the inbox from now on (Pane archives new replies and doesn't notify).
const muteKey = (acc, threadId) => `${acc}|${threadId}`;
const mutedSet = () => new Set(store.getSettings().muted || []);
handle('thread:mute', async (acc, threadId, on) => {
  const set = mutedSet();
  if (on) { set.add(muteKey(acc, threadId)); await backend().modifyThread(acc, threadId, [], ['INBOX']); }
  else set.delete(muteKey(acc, threadId));
  store.setSettings({ muted: [...set].slice(-2000) });
  return true;
});

// Schedule send: Gmail's API can't schedule, so Pane keeps the finished email (encrypted on this PC) and
// sends it at the time you picked. Pane has to be running then (the tray is enough); if it isn't, the email
// goes the next time Pane starts.
let demoScheduled = [];
const getScheduled = () => (demoMode ? demoScheduled : store.getScheduled());
const saveScheduled = (list) => { if (demoMode) demoScheduled = list; else store.saveScheduled(list); };
handle('schedule:add', async (acc, at, msg, draft) => {
  const full = await resolveAttachments(acc, msg);
  const entry = {
    id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), account: acc, at,
    raw: backend().buildMime(full), threadId: msg.threadId || null,
    to: msg.to, subject: msg.subject || '(no subject)', snippet: String(msg.body || '').replace(/\s+/g, ' ').slice(0, 120),
    draft, // what you typed, so "Edit" can bring it back
    files: full.attachments.map((a) => ({ name: a.name, mimeType: a.mimeType, b64: a.data.toString('base64') }))
  };
  saveScheduled([...getScheduled(), entry]);
  if (msg.draftId) await backend().deleteDraft(acc, msg.draftId);
  return { id: entry.id, at };
});
handle('schedule:list', (accounts) => getScheduled().filter((s) => accounts.includes(s.account)).sort((a, b) => a.at - b.at)
  .map(({ raw, files: f, draft, ...rest }) => ({ ...rest, files: (f || []).length })));
handle('schedule:cancel', (id) => {
  const list = getScheduled(), e = list.find((s) => s.id === id);
  if (!e) throw new Error('This email was already sent.');
  saveScheduled(list.filter((s) => s.id !== id));
  return { account: e.account, draft: e.draft, files: (e.files || []).map((f) => registerData(f.name, f.mimeType, Buffer.from(f.b64, 'base64'))) };
});
let sendingDue = false;
async function sendDue() {
  if (sendingDue) return;
  sendingDue = true;
  try {
    const due = getScheduled().filter((s) => s.at <= Date.now());
    for (const s of due) {
      try {
        await backend().sendRaw(s.account, s.raw, s.threadId);
        saveScheduled(getScheduled().filter((x) => x.id !== s.id));
        notify('Scheduled email sent', `${s.subject} → ${s.to}`);
        if (win) win.webContents.send('schedule:sent', s.id);
      } catch {} // stays in the list; tried again in 30 seconds
    }
  } finally { sendingDue = false; }
}
setInterval(sendDue, 30_000);
app.whenReady().then(() => setTimeout(sendDue, 8000));
// Older versions opened previews from a temp folder: remove anything left behind.
try { fs.rmSync(path.join(app.getPath('temp'), 'Pane-preview'), { recursive: true, force: true }); } catch {}

// One-click unsubscribe (RFC 8058): an empty-bodied POST to the sender's https link. Only after the user clicks.
handle('mail:unsubscribe', async (url) => {
  if (!/^https:\/\//i.test(url)) throw new Error('Not a secure unsubscribe link.');
  if (demoMode) return true;
  const res = await webFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'List-Unsubscribe=One-Click',
    redirect: 'follow'
  });
  if (!res.ok) throw new Error(`The sender's unsubscribe page answered ${res.status}. Try opening it instead.`);
  return true;
});
handle('shell:openExternal', (url) => {
  if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
  return true;
});

// ---------- snooze ----------
// Snoozing archives the conversation; when its time comes we put it back in the inbox as unread.
handle('snooze:list', async (accounts) => {
  // Reminders ("tell me if nobody replies") show in the same folder, marked as reminders.
  const snoozes = demoMode ? demoSnoozes : store.getSnoozes();
  const reminders = (demoMode ? demoReminders : store.getReminders()).map((r) => ({ ...r, until: r.due, reminder: true }));
  const all = [...snoozes, ...reminders].filter((s) => accounts.includes(s.account));
  return all.sort((a, b) => a.until - b.until);
});
handle('snooze:add', async (entry) => {
  await backend().modifyThread(entry.account, entry.threadId, [], ['INBOX']);
  if (!demoMode) {
    const list = store.getSnoozes().filter((s) => !(s.account === entry.account && s.threadId === entry.threadId));
    list.push(entry);
    store.saveSnoozes(list);
  } else demoSnoozes.push(entry);
  return true;
});
handle('snooze:cancel', async ({ account, threadId }) => {
  const same = (s) => s.account === account && s.threadId === threadId;
  const wasSnoozed = (demoMode ? demoSnoozes : store.getSnoozes()).some(same);
  const wasReminder = (demoMode ? demoReminders : store.getReminders()).some(same);
  // Cancelling only a reminder must not touch the conversation; a snooze puts it back in the inbox.
  if (wasSnoozed || !wasReminder) await backend().modifyThread(account, threadId, ['INBOX'], []);
  store.saveSnoozes(store.getSnoozes().filter((s) => !same(s)));
  demoSnoozes = demoSnoozes.filter((s) => !same(s));
  if (wasReminder) {
    if (!demoMode) store.saveReminders(store.getReminders().filter((r) => !same(r)));
    demoReminders = demoReminders.filter((r) => !same(r));
  }
  return true;
});
handle('remind:add', async (entry) => {
  const e = { ...entry, setAt: Date.now() };
  const same = (r) => r.account === e.account && r.threadId === e.threadId;
  if (demoMode) { demoReminders = demoReminders.filter((r) => !same(r)); demoReminders.push(e); return true; }
  store.saveReminders([...store.getReminders().filter((r) => !same(r)), e]);
  return true;
});
let demoReminders = [];
let demoSnoozes = [];

async function wakeSnoozes() {
  const due = store.getSnoozes().filter((s) => s.until <= Date.now());
  if (!due.length) return;
  const keep = [];
  for (const s of store.getSnoozes()) {
    if (s.until > Date.now()) { keep.push(s); continue; }
    try { await gmail.modifyThread(s.account, s.threadId, ['INBOX', 'UNREAD'], []); }
    catch { keep.push(s); continue; }
    notify('Back from snooze', `${s.from}: ${s.subject}`);
  }
  store.saveSnoozes(keep);
  if (win) win.webContents.send('mail:new', due.length);
}

// A reminder is due: if nobody has written back since you set it, the conversation returns to your inbox as unread.
async function wakeReminders() {
  const now = Date.now();
  const list = store.getReminders();
  if (!list.some((r) => r.due <= now)) return;
  const keep = []; let woke = 0;
  for (const r of list) {
    if (r.due > now) { keep.push(r); continue; }
    try {
      const t = await gmail.thread(r.account, r.threadId);
      const replied = (t.messages || []).some((m) => (m.date || 0) > r.setAt && !(m.labelIds || []).includes('SENT'));
      if (!replied) {
        await gmail.modifyThread(r.account, r.threadId, ['INBOX', 'UNREAD'], []);
        notify('No reply yet', r.subject || 'Your email');
        woke++;
      }
    } catch (e) { if (!/404|not found/i.test(String(e && e.message))) keep.push(r); } // network trouble: try again later
  }
  store.saveReminders(keep);
  if (woke && win) win.webContents.send('mail:new', woke);
}
// ---------- new-mail polling + Windows notifications ----------
let pollTimer = null;
const seen = new Map(); // account -> Set(ids)

// open: { account, threadId } makes a click on the pop-up land on that email instead of just showing the window.
function notify(title, body, open) {
  if (!store.getSettings().notifications || !Notification.isSupported()) return;
  if (win && win.isVisible() && win.isFocused()) return;
  const n = new Notification({ title, body, silent: false });
  n.on('click', () => { showWindow(); if (open && win) win.webContents.send('open:thread', open); });
  n.show();
}

async function poll() {
  if (demoMode) return;
  wakeSnoozes().catch(() => {});
  wakeReminders().catch(() => {});
  const accs = store.listAccounts();
  let fresh = 0;
  await Promise.all(accs.map(async (a) => {
    try {
      const { items: all } = await gmail.list(a.id, { label: 'INBOX', q: 'is:unread', max: 10 });
      // Muted conversations: new replies go straight to the archive, quietly.
      const muted = mutedSet();
      const quiet = all.filter((m) => muted.has(muteKey(a.id, m.threadId)));
      for (const m of quiet) gmail.modifyThread(a.id, m.threadId, [], ['INBOX']).catch(() => {});
      const items = all.filter((m) => !quiet.includes(m));
      const known = seen.get(a.id);
      const news = known ? items.filter((m) => !known.has(m.id)) : [];
      seen.set(a.id, new Set([...(known || []), ...items.map((m) => m.id)]));
      if (news.length) {
        fresh += news.length;
        const who = accs.length > 1 ? ` · ${a.email}` : '';
        const snip = (news[0].snippet || '').replace(/\s+/g, ' ').trim().slice(0, 110);
        notify(news.length > 1 ? `${news.length} new emails${who}` : news[0].from + who,
          news.length > 1 ? `${news[0].from}: ${news[0].subject}` : `${news[0].subject}${snip ? '\n' + snip : ''}`,
          news.length === 1 ? { account: a.id, threadId: news[0].threadId } : undefined);
      }
    } catch {}
  }));
  if (fresh && win) win.webContents.send('mail:new', fresh);
}
function startPolling() {
  stopPolling();
  seen.clear();
  poll();
  pollTimer = setInterval(poll, 60_000);
}
function stopPolling() { if (pollTimer) clearInterval(pollTimer); pollTimer = null; }

// ---------- tray + taskbar badge (images are drawn by the renderer) ----------
handle('badge:set', ({ count, overlays }) => {
  const img = nativeImage.createFromPath(APP_ICON).resize({ width: 32, height: 32, quality: 'best' });
  if (!tray) {
    tray = new Tray(img);
    tray.on('click', showWindow);
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open Pane', click: showWindow },
      { type: 'separator' },
      { label: 'Quit', click: () => { quitting = true; app.quit(); } }
    ]));
  } else tray.setImage(img);
  tray.setToolTip(count ? `Pane · ${count} unread` : 'Pane');
  let overlay = null;
  if (count && Array.isArray(overlays) && overlays.length) {
    // One image with a sharp copy per display scale; Windows picks the one that matches the screen.
    overlay = nativeImage.createEmpty();
    for (const o of overlays) {
      if (!/^data:image\/png;base64,/.test(String(o.data))) continue;
      overlay.addRepresentation({ scaleFactor: Number(o.scale) || 1, dataURL: o.data });
    }
    if (overlay.isEmpty()) overlay = null;
  }
  if (win) win.setOverlayIcon(overlay, count ? `${count} unread` : '');
  return true;
});

// ---------- updates ----------
handle('update:state', () => updater.getState());
handle('update:check', () => updater.check());
handle('update:install', () => updater.install());
handle('update:mode', (m) => { store.setSettings({ updateMode: m === 'auto' ? 'auto' : 'ask' }); updater.setMode(m); return updater.getState(); });

app.on('before-quit', () => { quitting = true; });
app.whenReady().then(() => {
  // No hidden default menu: its shortcuts (Ctrl+R reload, Ctrl+= page zoom…) would clash with Pane's own.
  Menu.setApplicationMenu(null);
  createWindow();
  if (store.listAccounts().length) startPolling();
  updater.init((s) => { if (win && !win.isDestroyed()) win.webContents.send('update:state', s); }, {
    mode: store.getSettings().updateMode,
    isWindowVisible: () => !!win && !win.isDestroyed() && win.isVisible() && !win.isMinimized(),
    beforeQuit: () => { quitting = true; if (tray) { tray.destroy(); tray = null; } }
  });
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (!tray || !store.getSettings().closeToTray) app.quit(); });
