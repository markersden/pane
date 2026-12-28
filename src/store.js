// Local storage: settings, Google key config, accounts (encrypted), snoozes and a small inbox cache (encrypted).
const { app, safeStorage } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dir = () => app.getPath('userData');
const file = (name) => path.join(dir(), name);

function readJson(name, fallback) {
  try { return JSON.parse(fs.readFileSync(file(name), 'utf8')); } catch { return fallback; }
}
function writeJson(name, value) {
  fs.mkdirSync(dir(), { recursive: true });
  fs.writeFileSync(file(name), JSON.stringify(value, null, 2));
}

// Secrets are encrypted with Windows DPAPI via Electron safeStorage, so only this Windows user can read them.
function readSecret(name) {
  try {
    const raw = fs.readFileSync(file(name));
    const text = safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(raw) : raw.toString('utf8');
    return JSON.parse(text);
  } catch { return null; }
}
function writeSecret(name, value) {
  fs.mkdirSync(dir(), { recursive: true });
  const text = JSON.stringify(value);
  const data = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(text) : Buffer.from(text, 'utf8');
  fs.writeFileSync(file(name), data);
}
function removeFile(name) {
  try { fs.unlinkSync(file(name)); } catch {}
}

const DEFAULT_SETTINGS = {
  wallpaper: 'Graphite',
  darkenEmails: false,
  loadRemoteImages: false,
  trustedSenders: [],
  senderLogos: true,
  greeting: true,
  userName: '',
  accent: '',
  glass: 50,
  helloStyle: 'classic',
  font: 'system',
  uiSize: 100,
  privacy: false,
  notifications: true,
  closeToTray: true,
  startWithWindows: false,
  undoSeconds: 6,
  zeroStreak: 0,
  zeroLastDay: ''
};

// ---------- accounts ----------
// [{ id, email, tokens: { clientId, clientSecret, refresh_token, access_token, expiry } }]
let accountsCache = null;
function accounts() {
  if (accountsCache) return accountsCache;
  let list = readSecret('accounts.bin');
  if (!list) {
    list = [];
    const legacy = readSecret('tokens.bin'); // single-account sign-in from earlier versions
    if (legacy && legacy.refresh_token) list.push({ id: newId(), email: '', tokens: legacy });
    if (list.length) writeSecret('accounts.bin', list);
    removeFile('tokens.bin');
  }
  accountsCache = list;
  return list;
}
const saveAccounts = (list) => { accountsCache = list; writeSecret('accounts.bin', list); };
const newId = () => 'acc_' + crypto.randomBytes(6).toString('hex');

module.exports = {
  newId,
  getSettings: () => {
    const saved = readJson('settings.json', {});
    if (saved.settingsVersion !== 2) {
      // v2: emails show in their own colours by default (darkening made many promo emails unreadable).
      delete saved.darkenEmails;
      saved.settingsVersion = 2;
      if (Object.keys(saved).length > 1) writeJson('settings.json', saved);
    }
    return { ...DEFAULT_SETTINGS, ...saved };
  },
  setSettings: (patch) => {
    const next = { ...module.exports.getSettings(), ...patch };
    writeJson('settings.json', next);
    return next;
  },

  listAccounts: () => accounts().map(({ id, email }) => ({ id, email })),
  getAccount: (id) => accounts().find((a) => a.id === id) || null,
  upsertAccount(acc) {
    const list = accounts().filter((a) => a.id !== acc.id);
    list.push(acc);
    saveAccounts(list);
  },
  updateTokens(id, tokens) {
    const list = accounts().map((a) => (a.id === id ? { ...a, tokens } : a));
    saveAccounts(list);
  },
  removeAccount(id) {
    saveAccounts(accounts().filter((a) => a.id !== id));
  },

  // Snoozed conversations: [{ account, threadId, until, subject, from, snippet, date }]
  getSnoozes: () => readSecret('snoozes.bin') || [],
  saveSnoozes: (list) => writeSecret('snoozes.bin', list),

  // Reminders: [{ account, threadId, due, setAt, from, fromEmail, subject, snippet, date }] woken only if nobody replied.
  getReminders: () => readSecret('reminders.bin') || [],
  saveReminders: (list) => writeSecret('reminders.bin', list),

  // Emails waiting to be sent later (the finished message, encrypted).
  getScheduled: () => readSecret('scheduled.bin') || [],
  saveScheduled: (list) => writeSecret('scheduled.bin', list),

  // Last-seen list pages (headers + snippets only), for instant start-up.
  getCache: () => readSecret('cache.bin') || {},
  saveCache: (c) => writeSecret('cache.bin', c),
  clearCache: () => removeFile('cache.bin')
};
