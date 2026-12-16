/* Pane renderer. Everything put into innerHTML goes through esc(); email bodies only ever render
   inside a sandboxed iframe with scripts disabled. */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const WALLS = {
  Graphite: ['#3A3D44', '#2A2C31', '#45484F', '#1d1f23'],
  Slate: ['#2F3A46', '#232B34', '#3A4552', '#1a2129'],
  Mocha: ['#463C35', '#302924', '#4A4038', '#221d1a'],
  Midnight: ['#232B3E', '#181E2B', '#2B344A', '#121725'],
  Forest: ['#2C3A33', '#1E2924', '#3A4B40', '#141b17'],
  Ocean: ['#1F3A4F', '#15283A', '#2A4A63', '#0e1822'],
  Plum: ['#3E2C47', '#2A1F33', '#4C3657', '#1a1320'],
  Ember: ['#4D2F25', '#331F19', '#5E3A2C', '#1c1210'],
  Rose: ['#4A2F3A', '#321F28', '#5A3845', '#1d1217'],
  Aurora: ['#1E4043', '#2E2749', '#2B4F52', '#11191f'],
  Sand: ['#4A4336', '#332E25', '#585040', '#1d1a15'],
  Black: ['#1B1B1E', '#101012', '#242428', '#08080a']
};
// Soft tints that tell accounts apart without turning the grey glass colourful.
const ACC_COLORS = ['#9db7d4', '#d4b49d', '#a7cfa0', '#c7a5d4', '#d4cb9d', '#9dd4cc'];

const ICONS = {
  inbox: '<path d="M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5"/>',
  star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
  snooze: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M5 3L2 6M19 3l3 3"/>',
  important: '<path d="M4 5h11l5 7-5 7H4l4-7z"/>',
  sent: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  draft: '<path d="M6 3h9l4 4v14H6zM14 3v5h5"/>',
  all: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
  spam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1"/>',
  drop: '<path d="M12 3s7 7 7 12a7 7 0 01-14 0c0-5 7-12 7-12z"/>',
  zen: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
  toInbox: '<path d="M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5M12 3v7M9 7l3 3 3-3"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/>',
  clip: '<path d="M21 11l-8.5 8.5a5 5 0 01-7-7L14 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L15 7"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  // Account icons
  work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',
  home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
  school: '<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  shop: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  game: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5M15 11.5h.01M18 14h.01"/>',
  money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
  plane: '<path d="M2 13l20-8-6 15-4-6z M12 14l-3 5"/>'
};
// Icons offered for accounts (first entry = the account's initial).
const ACC_ICON_CHOICES = ['', 'user', 'work', 'home', 'heart', 'star', 'school', 'code', 'shop', 'globe', 'game', 'money', 'plane', 'mail'];
const FOLDERS = [
  { id: 'INBOX', name: 'Inbox', icon: 'inbox', count: 'INBOX' },
  { id: 'STARRED', name: 'Starred', icon: 'star' },
  { id: 'SNOOZED', name: 'Snoozed', icon: 'snooze', count: 'SNOOZED' },
  { id: 'IMPORTANT', name: 'Important', icon: 'important' },
  { id: 'SENT', name: 'Sent', icon: 'sent' },
  { id: 'DRAFT', name: 'Drafts', icon: 'draft', count: 'DRAFT' },
  { id: 'ARCHIVED', name: 'Archived', icon: 'archive' },
  { id: 'ALL', name: 'All mail', icon: 'all' },
  { id: 'SPAM', name: 'Spam', icon: 'spam', count: 'SPAM' },
  { id: 'TRASH', name: 'Trash', icon: 'trash' }
];

const S = {
  settings: {},
  demo: false,
  accounts: [],          // [{id, email}]
  view: 'all',           // 'all' or an account id
  folder: 'INBOX',
  folderName: 'Inbox',
  category: 'primary',
  search: '',
  filter: '',            // quick filter chip: '', unread, starred, files, important, week
  items: [],
  next: null,
  sel: -1,
  thread: null,
  threads: new Map(),    // "account|threadId" -> Promise<thread>, for instant opening
  remoteOk: new Set(),
  labels: {},            // account -> {user, counts}
  snoozed: 0,
  needsAuth: new Set(),
  listErrors: [],
  loadToken: 0,
  threadToken: 0,
  compose: null,
  zen: null,
  palette: { items: [], sel: 0 }
};

// ---------- helpers ----------
const accById = (id) => S.accounts.find((a) => a.id === id);
const multi = () => S.accounts.length > 1;
const viewAccounts = () => (S.view === 'all' ? S.accounts.map((a) => a.id) : [S.view]);
const accColor = (id) => ACC_COLORS[Math.max(0, S.accounts.findIndex((a) => a.id === id)) % ACC_COLORS.length];
const accEmail = (id) => (accById(id) || {}).email || '';
// Your own name for an account ("Work", "Personal") and the icon shown for it.
const accMeta = (id) => ((S.settings.accountMeta || {})[id]) || {};
// School and work (Google Workspace) accounts usually have Gmail's inbox tabs off, so they start as one inbox.
// Same rule as main.js. An explicit choice in the account dialog wins.
const tabsOffByDefault = (email) => !!email && !/@(gmail|googlemail)\.com$/i.test(email);
const accNoTabs = (id) => { const m = accMeta(id); return typeof m.noTabs === 'boolean' ? m.noTabs : tabsOffByDefault(accEmail(id)); };
const accName = (id) => accMeta(id).name || accEmail(id) || 'Gmail';
const accLabel = (id) => (accMeta(id).name ? `${accMeta(id).name} · ${accEmail(id)}` : accEmail(id) || 'Gmail');
function accAvatar(id, size = 'xs') {
  const m = accMeta(id);
  if (m.icon && ICONS[m.icon]) return `<span class="avatar ${size} has-ic" style="--c:${accColor(id)}">${icon(m.icon)}</span>`;
  return `<span class="avatar ${size}" style="--c:${accColor(id)}">${esc(initial(m.name || accEmail(id)))}</span>`;
}
const tkey = (it) => `${it.account}|${it.threadId}`;

async function call(fn, ...args) {
  const r = await window.glass[fn](...args);
  if (!r.ok) {
    if (r.code === 'AUTH_REQUIRED') {
      if (r.account && accById(r.account)) { S.needsAuth.add(r.account); renderBanner(); renderAccounts(); }
      else if (!S.accounts.length) showSetup(r.error);
    }
    const err = new Error(r.error);
    err.code = r.code;
    throw err;
  }
  return r.data;
}

let toastTimer;
function toast(msg, opts = {}) {
  const t = $('#toast'), btn = $('#toastAction');
  clearTimeout(toastTimer);
  $('#toastText').textContent = msg;
  t.hidden = false;
  btn.hidden = !opts.action;
  btn.textContent = opts.action || '';
  btn.onclick = opts.action ? () => { t.hidden = true; clearTimeout(toastTimer); opts.onAction(); } : null;
  toastTimer = setTimeout(() => { t.hidden = true; }, opts.ms || (opts.action ? 6000 : 2600));
}

function fmtTime(ms) {
  const d = new Date(ms), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const days = (now - d) / 86400000;
  if (days < 6) return d.toLocaleDateString([], { weekday: 'short' });
  if (d.getFullYear() === now.getFullYear()) return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: '2-digit' });
}
const fmtFull = (ms) => new Date(ms).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function fmtSnooze(ms) {
  const d = new Date(ms), now = new Date();
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return 'Today ' + time;
  const tom = new Date(now); tom.setDate(now.getDate() + 1);
  if (d.toDateString() === tom.toDateString()) return 'Tomorrow ' + time;
  return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + time;
}
const fmtSize = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const initial = (s) => (String(s || '?').replace(/[^\p{L}\p{N}]/gu, '')[0] || '?');
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

// ---------- wallpaper & settings ----------
function applyWallpaper(name) {
  if (!WALLS[name]) name = 'Graphite';
  const w = WALLS[name];
  const root = document.documentElement.style;
  root.setProperty('--b1', w[0]); root.setProperty('--b2', w[1]); root.setProperty('--b3', w[2]); root.setProperty('--base', w[3]);
  const chips = $('#wallChips');
  if (!chips.children.length) {
    chips.innerHTML = Object.entries(WALLS).map(([n, c]) =>
      `<button data-w="${n}"><span class="swatch" style="background:linear-gradient(135deg, ${c[0]}, ${c[1]} 55%, ${c[2]})"></span>${n}</button>`).join('');
  }
  $$('#wallChips button').forEach((b) => b.classList.toggle('on', b.dataset.w === name));
}
async function saveSettings(patch) {
  S.settings = await call('setSettings', patch);
  applyWallpaper(S.settings.wallpaper);
}

// ---------- taskbar badge + tray icon (drawn here, shown by Windows) ----------
let lastBadge = -1;
function updateBadge() {
  const count = S.accounts.reduce((n, a) => n + unreadFor(a.id), 0);
  document.title = count ? `Pane (${count})` : 'Pane';
  // The taskbar shows a plain white dot when anything is unread (no number).
  const has = count > 0 ? 1 : 0;
  if (has === lastBadge) return;
  lastBadge = has;
  // Windows shows the overlay at 16px × the display scale: draw a pixel-exact dot for every common scale.
  const overlays = has ? [1, 1.25, 1.5, 1.75, 2, 2.5, 3].map((scale) => ({ scale, data: drawBadge(scale) })) : [];
  window.glass.setBadge({ count, overlays }).catch(() => {});
}
function drawBadge(scale) {
  const px = Math.round(16 * scale);
  const c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d');
  const ring = Math.max(1.5, 2 * scale), r = px * 0.34;
  const cx = px - r - ring, cy = px - r - ring; // sits in the icon's corner
  g.fillStyle = 'rgba(16,17,20,.9)'; g.beginPath(); g.arc(cx, cy, r + ring, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  return c.toDataURL('image/png');
}

// ---------- screens ----------
function showSetup(error) {
  $('#app').hidden = true;
  $('#setup').hidden = false;
  $('#settings').hidden = true;
  $('#paletteHint').hidden = true;
  $('#setupCancel').hidden = !S.accounts.length;
  const e = $('#setupError');
  e.hidden = !error;
  e.textContent = error || '';
}

async function showApp() {
  $('#setup').hidden = true;
  $('#app').hidden = false;
  $('#paletteHint').hidden = false;
  $('#demoBadge').hidden = !S.demo;
  $('#exitDemoBtn').hidden = !S.demo;
  if (!multi()) S.view = S.accounts[0].id;
  else if (S.view !== 'all' && !accById(S.view)) S.view = 'all';
  renderAccounts();
  // The list (from cache) and the labels load side by side, so mail shows up straight away.
  selectFolder('INBOX');
  loadLabels();
  // First time in: a short tour of where things are.
  if (!S.settings.tourDone && tourIdx < 0) setTimeout(() => { if ($('#app').hidden === false && tourIdx < 0) startTour(); }, 700);
  if (!S.demo && S.accounts.some((a) => !a.email)) {
    try { S.accounts = await call('fillAccounts'); renderAccounts(); } catch {}
  }
}

// ---------- accounts + sidebar ----------
// Full number in the wide sidebar; "99+" in the icon-only one (CSS swaps them) so badges stay round.
const countBadge = (n) => `<span class="count" data-short="${n > 99 ? '99+' : n}" title="${n} unread">${n}</span>`;
const unreadFor = (id) => (((S.labels[id] || {}).counts || {}).INBOX) || 0;
const countFor = (key) => (key === 'SNOOZED' ? S.snoozed : viewAccounts().reduce((n, a) => n + ((((S.labels[a] || {}).counts || {})[key]) || 0), 0));

async function loadLabels() {
  const ids = S.accounts.map((a) => a.id);
  try {
    S.labels = await call('labels', ids);
    for (const [id, l] of Object.entries(S.labels)) {
      if (l.code === 'AUTH_REQUIRED') S.needsAuth.add(id); else if (!l.error) S.needsAuth.delete(id);
    }
  } catch {}
  try { S.snoozed = (await call('snoozes', viewAccounts())).length; } catch {}
  renderAccounts();
  renderSidebar();
  renderBanner();
  updateBadge();
}
let countsTimer;
const scheduleCounts = () => { clearTimeout(countsTimer); countsTimer = setTimeout(loadLabels, 1500); };

function renderAccounts() {
  const rows = [];
  if (multi()) {
    const tot = S.accounts.reduce((n, a) => n + unreadFor(a.id), 0);
    rows.push(`<button class="acct ${S.view === 'all' ? 'on' : ''}" data-view="all" title="All inboxes (Ctrl+1)">
      <span class="acct-ic">${icon('layers')}</span><span class="name">All inboxes</span>${tot ? countBadge(tot) : ''}</button>`);
  }
  S.accounts.forEach((a, i) => {
    const n = unreadFor(a.id);
    const badge = S.needsAuth.has(a.id) ? '<span class="warn" title="Needs sign-in">!</span>' : (n ? countBadge(n) : '');
    rows.push(`<button class="acct ${S.view === a.id ? 'on' : ''}" data-view="${esc(a.id)}" title="${esc(accLabel(a.id))}${multi() ? ` (Ctrl+${i + 2})` : ''} · right-click to rename">
      ${accAvatar(a.id)}<span class="name ell">${esc(accName(a.id))}</span>${badge}</button>`);
  });
  if (!S.demo) rows.push(`<button class="acct add" data-action="add-account" title="Add another Gmail account"><span class="acct-ic">${icon('plus')}</span><span class="name">Add account</span></button>`);
  $('#accounts').innerHTML = rows.join('');
}

function renderSidebar() {
  $('#folders').innerHTML = FOLDERS.map((f) => {
    const n = f.count ? countFor(f.count) : 0;
    return `<button class="folder ${S.folder === f.id ? 'on' : ''}" data-folder="${f.id}" title="${esc(f.name)}">
      ${icon(f.icon)}<span class="name">${esc(f.name)}</span>${n ? countBadge(n) : ''}</button>`;
  }).join('');
  const labels = S.view !== 'all' ? ((S.labels[S.view] || {}).user || []) : [];
  $('#labelsHeading').hidden = !labels.length;
  $('#labels').innerHTML = labels.map((l) =>
    `<button class="folder ${S.folder === l.id ? 'on' : ''}" data-folder="${esc(l.id)}" data-name="${esc(l.name)}"><span class="dot"></span><span class="name ell">${esc(l.name)}</span></button>`
  ).join('');
  $('#zenSub').textContent = 'One email at a time';
  updateUnreadNote();
}
function updateUnreadNote() {
  const n = countFor('INBOX');
  $('#unreadNote').textContent = S.folder === 'INBOX' && !S.search && n ? `${n} unread` : '';
}

function renderBanner() {
  const parts = [...S.needsAuth].filter(accById).map((id) =>
    `<div class="banner"><span><b>${esc(accEmail(id) || 'An account')}</b> was signed out by Google.</span><button class="btn" data-reauth="${esc(id)}">Sign in again</button></div>`);
  S.listErrors.filter((e) => e.code !== 'AUTH_REQUIRED').forEach((e) =>
    parts.push(`<div class="banner"><span>Couldn't load <b>${esc(accEmail(e.account) || 'an account')}</b>: ${esc(e.error)}</span></div>`));
  $('#listError').innerHTML = parts.join('');
  $('#listError').hidden = !parts.length;
}

function selectView(v) {
  if (v !== 'all' && !accById(v)) return;
  if (v === 'all' && !multi()) return;
  S.view = v;
  if (!FOLDERS.some((f) => f.id === S.folder)) { S.folder = 'INBOX'; S.folderName = 'Inbox'; }
  S.listErrors = [];
  renderAccounts();
  renderSidebar();
  renderBanner();
  return loadList();
}

function selectFolder(id, name) {
  S.folder = id;
  const f = FOLDERS.find((x) => x.id === id);
  S.folderName = f ? f.name : (name || id);
  S.search = '';
  $('#search').value = '';
  renderSidebar();
  return loadList();
}

// ---------- list ----------
function toggleFilters(force) {
  const box = $('#filters');
  const open = force === undefined ? box.hidden : force;
  box.hidden = !open;
  $('#filterBtn').setAttribute('aria-expanded', String(open));
  if (!open && S.filter) setFilter('');
}
function setFilter(f) {
  if ((S.filter || '') === f) return;
  S.filter = f;
  $$('#filters [data-filter]').forEach((b) => b.classList.toggle('on', b.dataset.filter === f));
  $('#filterBtn').classList.toggle('active', !!f);
  loadList({ keepSelection: true });
}
const FILTER_Q = { unread: 'is:unread', starred: 'is:starred', files: 'has:attachment', important: 'is:important', week: 'newer_than:7d' };
function currentQuery() {
  const f = FILTER_Q[S.filter] || '';
  if (S.search) return { label: undefined, q: (S.search + ' ' + f).trim() };
  const parts = f ? [f] : [];
  let label = S.folder;
  if (S.folder === 'INBOX') parts.push('category:' + S.category);
  if (S.folder === 'ALL') { label = undefined; parts.push('-in:spam -in:trash'); }
  // Archived = everything that isn't in the Inbox and isn't only your own sent mail or drafts.
  if (S.folder === 'ARCHIVED') { label = undefined; parts.push('-in:inbox -in:sent -in:drafts -in:spam -in:trash -in:chats'); }
  return { label, q: parts.join(' ') };
}

// One row per conversation (newest message wins).
function dedupeThreads(items) {
  const seen = new Set();
  return items.filter((m) => (seen.has(tkey(m)) ? false : seen.add(tkey(m))));
}

async function loadList({ append = false, keepSelection = false, silent = false } = {}) {
  const token = ++S.loadToken;
  // A single account set to "all mail in one inbox" has no tabs: always its Primary (= whole inbox).
  const oneNoTabs = S.view !== 'all' && accNoTabs(S.view);
  if (oneNoTabs && S.category !== 'primary') { S.category = 'primary'; $$('#tabs [data-cat]').forEach((b) => b.classList.toggle('on', b.dataset.cat === 'primary')); }
  const inbox = S.folder === 'INBOX' && !S.search;
  $('#tabs').hidden = !inbox || oneNoTabs;
  $('#listTitle').textContent = S.search ? 'Search' : S.folderName;
  updateUnreadNote();
  const accounts = viewAccounts();
  const keepId = keepSelection && S.thread ? `${S.thread.account}|${S.thread.id}` : null;
  const reselect = () => { const id = S.thread ? `${S.thread.account}|${S.thread.id}` : null; S.sel = id ? S.items.findIndex((m) => tkey(m) === id) : -1; };
  const resetReader = () => { if (!keepId) { S.sel = -1; S.thread = null; renderThread(); } };

  if (S.folder === 'SNOOZED' && !S.search) {
    try {
      const list = await call('snoozes', accounts);
      if (token !== S.loadToken) return;
      S.items = list.map((s) => ({ ...s, id: s.threadId, unread: false, starred: false }));
      S.next = null;
      S.snoozed = list.length;
      resetReader(); reselect();
      renderList(); renderSidebar();
    } catch (e) { $('#list').innerHTML = `<div class="list-note">${esc(e.message)}</div>`; }
    return;
  }

  const { label, q } = currentQuery();
  if (!append && !silent) {
    // Show the last-seen list instantly, then swap in fresh results.
    const cached = S.search ? [] : await call('cached', { accounts, label, q }).catch(() => []);
    if (token !== S.loadToken) return;
    resetReader();
    if (cached.length) { S.items = dedupeThreads(cached); S.next = null; reselect(); renderList(); }
    else { S.items = []; $('#list').innerHTML = '<div class="skeleton"></div>'.repeat(6); }
    $('#syncState').textContent = 'Updating…';
  }
  try {
    const res = await call('list', { accounts, label, q, pageToken: append ? S.next : undefined });
    if (token !== S.loadToken) return;
    S.items = dedupeThreads(append ? S.items.concat(res.items) : res.items);
    S.next = res.nextPageToken;
    reselect();
    S.listErrors = res.errors || [];
    S.listErrors.forEach((e) => { if (e.code === 'AUTH_REQUIRED') S.needsAuth.add(e.account); });
    renderBanner();
    renderAccounts();
    renderList();
    $('#syncState').textContent = S.demo ? 'Sample mailbox' : 'Up to date';
    if (inbox && S.category === 'primary') checkZero();
    prefetchTop();
  } catch (e) {
    if (token !== S.loadToken) return;
    $('#syncState').textContent = 'Offline';
    if (S.items.length) toast("Couldn't refresh: " + e.message);
    else $('#list').innerHTML = `<div class="list-note">Couldn't load mail.<br><span class="small">${esc(e.message)}</span></div>`;
  }
}

function emptyNote() {
  if (S.search) return '<div class="list-note">No results</div>';
  if (S.filter) return `<div class="list-note">No ${esc($(`#filters [data-filter="${S.filter}"]`).textContent.toLowerCase())} mail here.<br><button class="btn ghost" style="margin-top:10px" data-clearfilter>Show all</button></div>`;
  if (S.folder === 'INBOX' && S.category === 'primary') {
    const st = S.settings.zeroStreak || 0;
    return `<div class="zero"><div class="zero-orb"></div><h3>Inbox zero</h3>
      <p class="muted">${st > 1 ? `${st}-day streak. Keep it going.` : 'Nothing needs you right now.'}</p></div>`;
  }
  if (S.folder === 'SNOOZED') return '<div class="list-note">Nothing snoozed.<br><span class="small">Press B on an email to bring it back later.</span></div>';
  return '<div class="list-note">Nothing here.</div>';
}

// ---------- sender avatars: the company's logo when it has a proper one, otherwise tinted initials ----------
const FREEMAIL = /^(gmail|googlemail|yahoo|ymail|rocketmail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|pm|rediffmail|zoho|zohomail|gmx|yandex|mail|hey|fastmail|tutanota)\./i;
function senderDomain(email) {
  const d = (String(email || '').split('@')[1] || '').toLowerCase().replace(/[^a-z0-9.-]/g, '');
  if (!d || !d.includes('.') || FREEMAIL.test(d)) return '';
  const parts = d.split('.');
  const n = parts.length > 2 && /^(co|com|org|net|gov|ac|edu)$/.test(parts[parts.length - 2]) && parts[parts.length - 1].length === 2 ? 3 : 2;
  return parts.slice(-n).join('.');
}
function hue(s) { let h = 0; for (const c of String(s || '').toLowerCase()) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 360; }
const logoState = new Map(); // domain -> 'ok' | 'bad'
function avatarHtml(name, email, cls = '') {
  const dom = S.settings.senderLogos !== false ? senderDomain(email) : '';
  const st = dom ? logoState.get(dom) : 'bad';
  const img = dom && st !== 'bad'
    ? `<img class="logo ${st === 'ok' ? 'ok' : ''}" data-dom="${esc(dom)}" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(dom)}&amp;sz=64" alt="" referrerpolicy="no-referrer">` : '';
  return `<span class="avatar ${cls}" style="--h:${hue(email || name)}"><span class="ini">${esc(initial(name || email))}</span>${img}</span>`;
}

function dayGroup(ms) {
  const now = new Date(), d = new Date(ms);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (ms >= start) return 'Today';
  if (ms >= start - 86400000) return 'Yesterday';
  if (ms >= start - 6 * 86400000) return 'This week';
  if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) return 'Earlier this month';
  return d.toLocaleDateString([], d.getFullYear() === now.getFullYear() ? { month: 'long' } : { month: 'long', year: 'numeric' });
}

// One-time codes in the last day get a copy chip right in the list.
function otpOf(m) {
  if (!m.date || Date.now() - m.date > 86400000) return null;
  const txt = `${m.subject} ${m.snippet}`;
  if (!/\b(otp|one[- ]?time|verification|verify|passcode|security code|login code|sign[- ]?in code|your code|code is|pin)\b/i.test(txt)) return null;
  const c = (txt.match(/\b\d{4,8}\b/g) || []).find((x) => !/^(19|20)\d{2}$/.test(x));
  return c || null;
}

const outOfInbox = (m) => !m.until && !(m.labelIds || []).includes('INBOX');

function renderList() {
  const list = $('#list');
  $('#moveAllBtn').hidden = !((S.folder === 'ARCHIVED' || S.search) && S.items.some(outOfInbox));
  if (!S.items.length) { list.innerHTML = emptyNote(); return; }
  const showTo = S.folder === 'SENT' || S.folder === 'DRAFT';
  const dots = multi() && S.view === 'all';
  const grouped = S.folder !== 'SNOOZED';
  const quick = S.folder !== 'SNOOZED';
  const starSvg = `<svg class="star" viewBox="0 0 24 24">${ICONS.star}</svg>`;
  let group = '';
  list.innerHTML = S.items.map((m, i) => {
    const g = grouped ? dayGroup(m.date) : '';
    const head = g && g !== group ? `<div class="group">${esc((group = g))}</div>` : '';
    const code = otpOf(m);
    const q = (kind, ic, title) => `<span class="q" data-quick="${kind}" title="${title}">${icon(ic)}</span>`;
    return `${head}
    <div class="row ${m.unread ? 'unread' : ''} ${i === S.sel ? 'on' : ''}" data-i="${i}" role="button">
      ${dots ? `<span class="acct-bar" style="--c:${accColor(m.account)}" title="${esc(accLabel(m.account))}"></span>` : ''}
      ${avatarHtml(showTo ? m.to : m.from, showTo ? '' : m.fromEmail)}
      <span class="row-main">
        <span class="row-top"><span class="from ell">${esc(showTo ? 'To: ' + m.to : m.from)}</span>
          <span class="time">${m.until ? `<span class="until">${icon('snooze')}${esc(fmtSnooze(m.until))}</span>` : `${m.starred ? starSvg : ''}${m.unread ? '<span class="udot"></span>' : ''}${esc(fmtTime(m.date))}`}</span>
          ${quick ? `<span class="quick">${outOfInbox(m) && S.folder !== 'SENT' && S.folder !== 'DRAFT' ? q('inbox', 'toInbox', 'Move to Inbox') : ''}${S.folder === 'INBOX' ? q('archive', 'all', 'Archive') : ''}${q('snooze', 'snooze', 'Snooze')}${q('read', 'mail', m.unread ? 'Mark as read' : 'Mark as unread')}${q('delete', 'trash', 'Delete')}</span>` : ''}</span>
        <span class="subj ell">${esc(m.subject)}</span>
        <span class="snip-row"><span class="snip ell">${esc(m.snippet)}</span>${code ? `<span class="otp" data-copy="${esc(code)}" title="Copy code">${icon('copy')}${esc(code)}</span>` : ''}</span>
      </span>
    </div>`;
  }).join('') + (S.next ? '<button class="btn more-btn" id="moreBtn">Load more</button>' : '');
}

async function checkZero() {
  if (S.demo || S.items.length || S.search) return;
  const today = new Date().toDateString();
  if (S.settings.zeroLastDay === today) return;
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const streak = S.settings.zeroLastDay === yesterday ? (S.settings.zeroStreak || 0) + 1 : 1;
  try { S.settings = await call('setSettings', { zeroStreak: streak, zeroLastDay: today }); } catch {}
  if (!S.items.length) renderList();
}

function select(i) {
  if (i < 0 || i >= S.items.length) return;
  S.sel = i;
  $$('#list .row').forEach((r) => r.classList.toggle('on', +r.dataset.i === i));
  const row = $(`#list .row[data-i="${i}"]`);
  if (row) row.scrollIntoView({ block: 'nearest' });
  return openThread(S.items[i]);
}

// ---------- reading (with prefetch, so opening feels instant) ----------
function fetchThread(it) {
  const k = tkey(it);
  let p = S.threads.get(k);
  if (!p) {
    p = call('thread', it.account, it.threadId).then((t) => { t.account = it.account; return t; });
    p.catch(() => S.threads.delete(k));
    S.threads.set(k, p);
    if (S.threads.size > 80) S.threads.delete(S.threads.keys().next().value);
  }
  return p;
}
function prefetchTop() {
  const unread = S.items.filter((m) => m.unread).slice(0, 4);
  (unread.length ? unread : S.items.slice(0, 2)).forEach((m) => fetchThread(m).catch(() => {}));
}

async function openThread(item) {
  const token = ++S.threadToken;
  document.body.classList.remove('reader-closed');
  $('#readerEmpty').hidden = true;
  $('#thread').hidden = false;
  $('#dock').hidden = false;
  if (!S.threads.has(tkey(item))) $('#thread').innerHTML = `<h2>${esc(item.subject)}</h2><div class="skeleton" style="height:160px"></div>`;
  try {
    const t = await fetchThread(item);
    if (S.threadToken !== token) return;
    S.thread = t;
    renderThread();
    if (t.messages.some((m) => m.unread)) {
      call('modifyThread', t.account, t.id, [], ['UNREAD']).catch(() => {});
      t.messages.forEach((m) => { m.unread = false; });
      if (item.unread && (item.labelIds || []).includes('INBOX')) {
        const c = (S.labels[item.account] || {}).counts;
        if (c && c.INBOX) c.INBOX -= 1;
        renderAccounts(); renderSidebar(); updateBadge();
      }
      item.unread = false;
      const row = $(`#list .row[data-i="${S.items.indexOf(item)}"]`);
      if (row) { row.classList.remove('unread'); const d = row.querySelector('.udot'); if (d) d.remove(); }
    }
    const next = S.items[S.items.indexOf(item) + 1];
    if (next) fetchThread(next).catch(() => {});
  } catch (e) {
    if (S.threadToken !== token) return;
    $('#thread').innerHTML = `<h2>${esc(item.subject)}</h2><p class="error">${esc(e.message)}</p>`;
  }
}

// With "hide the reading panel" on, the reader only shows while an email is open (or in Focus mode).
function updateReaderVisibility() {
  const auto = S.settings.autoHideReader !== false;
  document.body.classList.toggle('reader-closed', auto && !S.thread && !S.zen);
  $('#closeReader').hidden = !S.thread || !!S.zen;
}
function closeReader() {
  if (!S.thread || S.zen) return;
  S.thread = null; S.sel = -1; S.threadToken += 1;
  $$('#list .row.on').forEach((r) => r.classList.remove('on'));
  renderThread();
}
function renderThread() {
  const t = S.thread;
  updateReaderVisibility();
  if (!t) {
    $('#readerEmpty').hidden = false;
    $('#thread').hidden = true;
    $('#dock').hidden = true;
    return;
  }
  $('#readerEmpty').hidden = true;
  $('#thread').hidden = false;
  $('#dock').hidden = false;
  const last = t.messages.length - 1;
  $('#starBtn').classList.toggle('on', t.messages.some((m) => m.starred));
  const curItem = cur();
  $('#inboxBtn').hidden = !(curItem && outOfInbox(curItem) && S.folder !== 'SENT' && S.folder !== 'DRAFT');
  $('#snoozeBtn').title = S.folder === 'SNOOZED' ? 'Unsnooze: back to inbox now (B)' : 'Snooze (B)';
  const unsubMsg = t.messages.slice().reverse().find((m) => m.unsubscribe);
  const chips = [
    multi() ? `<span class="chip" title="${esc(accEmail(t.account))}"><span class="cdot" style="--c:${accColor(t.account)}"></span>${esc(accName(t.account))}</span>` : '',
    t.messages.length > 1 ? `<span class="chip">${t.messages.length} messages</span>` : '',
    `<span class="zoomctl" title="Text size (Ctrl + scroll, Ctrl + / Ctrl −)"><button data-zoom="-1" aria-label="Smaller text">−</button><span data-zoom="0" title="Reset text size">${Math.round(readZoom() * 100)}%</span><button data-zoom="1" aria-label="Bigger text">+</button></span>`
  ].join('');
  $('#thread').innerHTML = `<h2>${esc(t.messages[0].subject)}</h2>${chips ? `<div class="thread-meta">${chips}</div>` : ''}
    ${unsubMsg ? `<div class="unsub"><span>${icon('mail')}Newsletter from <b>${esc(unsubMsg.from)}</b></span><button class="btn" data-unsub>Unsubscribe</button></div>` : ''}` +
    t.messages.map((m, i) => {
      const open = i === last || m.expanded;
      const head = `<div class="msg-head">
          ${avatarHtml(m.from, m.fromEmail, 'lg')}
          <span class="msg-who"><b class="ell">${esc(m.from)} <span class="muted small">${esc(m.fromEmail !== m.from ? m.fromEmail : '')}</span></b>
            <span class="muted small ell">${open ? 'to ' + esc(m.toLine || 'me') + (m.ccLine ? ', cc ' + esc(m.ccLine) : '') : esc(m.snippet)}</span></span>
          <span class="msg-date">${esc(fmtFull(m.date))}</span></div>`;
      if (!open) return `<div class="msg collapsed" data-expand="${i}">${head}</div>`;
      const hasRemote = m.html && /(<img[^>]+src=["']?(https?:)?\/\/)|url\(["']?https?:/i.test(m.html);
      const remote = imagesAllowed(m);
      const atts = (m.attachments || []).map((a, ai) => {
        const ext = (a.filename.split('.').pop() || 'file').slice(0, 4);
        const pdf = /\.pdf$/i.test(a.filename) || a.mimeType === 'application/pdf';
        const body = `<span class="ext">${esc(ext)}</span>
          <span class="att-text"><span class="ell">${esc(a.filename)}</span><span class="muted small">${esc(fmtSize(a.size))}${pdf ? ' · Preview' : ''}</span></span>`;
        if (!pdf) return `<button class="att" data-msg="${i}" data-att="${ai}" title="Save ${esc(a.filename)}">${body}</button>`;
        return `<span class="att-wrap"><button class="att" data-msg="${i}" data-preview="${ai}" title="Preview ${esc(a.filename)}">${body}</button><button class="att-save" data-msg="${i}" data-att="${ai}" title="Save ${esc(a.filename)}" aria-label="Save ${esc(a.filename)}">${icon('download')}</button></span>`;
      }).join('');
      return `<div class="msg">${head}
        ${hasRemote && !remote ? `<div class="img-note">${icon('shield')}<span>Images are hidden so senders can't track when you open this.</span><button class="btn" data-images="${i}">Show</button><button class="btn ghost" data-trust="${i}" title="Always show images from ${esc(m.fromEmail)}">Always for this sender</button></div>` : ''}
        <div class="paper ${m.html ? 'html' : 'plain'} ${m.html && S.settings.darkenEmails ? 'dark' : ''}"><iframe sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" data-frame="${i}" title="Email from ${esc(m.from)}"></iframe></div>
        ${atts ? `<div class="atts">${atts}</div>` : ''}
      </div>`;
    }).join('');

  $$('#thread iframe[data-frame]').forEach((f) => {
    const m = t.messages[+f.dataset.frame];
    const remote = imagesAllowed(m);
    f.addEventListener('load', () => fitFrame(f));
    f.srcdoc = emailDoc(m, remote, m.html && S.settings.darkenEmails);
  });
  $('#thread').scrollTop = 0;
}

function linkify(text) {
  return esc(text).replace(/\bhttps?:\/\/[^\s<>"']+/g, (u) => `<a href="${u}">${u}</a>`);
}

const senderKey = (email) => String(email || '').trim().toLowerCase();
const imagesAllowed = (m) => S.settings.loadRemoteImages || S.remoteOk.has(m.id) || (S.settings.trustedSenders || []).includes(senderKey(m.fromEmail));

function emailDoc(m, remote, dark) {
  const csp = `default-src 'none'; img-src data: ${remote ? 'https: http:' : ''}; style-src 'unsafe-inline'; font-src data: https:;`;
  const plain = !m.html;
  const body = plain ? `<div class="plain">${linkify(m.text || m.snippet || '')}</div>` : m.html;
  // With images blocked, hide the broken-image boxes and alt text instead of showing them.
  const hideBlocked = remote ? '' : 'img:not([src^="data:"]){visibility:hidden!important}';
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank">
<style>
html,body{margin:0}
body{font:14px/1.7 "Segoe UI Variable Text","Segoe UI",sans-serif;overflow:hidden;word-wrap:break-word;${plain ? 'color:rgba(255,255,255,.88);background:transparent;' : 'color:#1a1a1a;background:#fff;'}}
.plain{white-space:pre-wrap}
${plain ? 'a{color:#cfe0ff}' : ''}
img{max-width:100%;height:auto}
${hideBlocked}
${dark ? 'img,video,[style*="background-image"]{filter:invert(1) hue-rotate(180deg)}' : ''}
</style></head><body>${body}</body></html>`;
}

// Sizes the frame to its content, and shrinks emails designed wider than the reader (no sideways scrolling).
function fitFrame(f) {
  let lastH = 0, z = 1, queued = false, lastW = 0;
  const doc = () => f.contentDocument;
  const width = () => {
    try {
      const d = doc(); if (!d || !d.body) return;
      const root = d.documentElement, avail = f.clientWidth;
      lastW = avail;
      root.style.zoom = '';
      const natural = Math.max(d.body.scrollWidth, root.scrollWidth);
      const want = readZoom();
      if (natural > avail + 2) {
        // Designed wider than the reader: shrink to fit (no sideways scrolling).
        z = Math.max(0.45, Math.min(want, avail / natural));
      } else {
        // Your chosen text size, unless a fixed-width layout would then stick out on the right.
        z = want;
        if (z !== 1) {
          root.style.zoom = String(z);
          if (root.scrollWidth > root.clientWidth + 2) z = Math.max(0.45, Math.min(want, avail / natural));
        }
      }
      root.style.zoom = z !== 1 ? String(z) : '';
    } catch {}
  };
  const height = () => {
    queued = false;
    try {
      const d = doc(); if (!d || !d.body) return;
      const h = Math.ceil(d.documentElement.getBoundingClientRect().height * (z !== 1 && !zoomScalesRect ? z : 1));
      if (Math.abs(h - lastH) > 2) { lastH = h; f.style.height = h + 'px'; }
    } catch {}
  };
  const both = () => { width(); height(); };
  f._fit = both;
  both();
  try {
    // Re-measure height when images inside the email finish loading; batched to one update per frame.
    new ResizeObserver(() => { if (!queued) { queued = true; requestAnimationFrame(height); } }).observe(f.contentDocument.body);
    // Re-fit when the reader gets wider or narrower (window or panel resize).
    new ResizeObserver(() => { if (Math.abs(f.clientWidth - lastW) > 4) requestAnimationFrame(both); }).observe(f);
    // Ctrl + scroll inside the email changes the text size.
    f.contentDocument.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); stepZoom(e.deltaY < 0 ? 1 : -1); } }, { passive: false });
    f.contentDocument.addEventListener('contextmenu', () => hideCtx());
  } catch {}
  setTimeout(both, 400);
  setTimeout(both, 1500);
}
// Whether getBoundingClientRect already reports zoomed sizes (newer Chromium does); checked once.
const zoomScalesRect = (() => {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;visibility:hidden;width:100px;zoom:.5';
  document.documentElement.appendChild(d);
  const w = d.getBoundingClientRect().width;
  d.remove();
  return w < 75;
})();

// ---------- actions (optimistic: the list updates first, Gmail catches up; every one can be undone) ----------
const cur = () => (S.sel >= 0 ? S.items[S.sel] : null);
const lastMsg = () => (S.thread ? S.thread.messages[S.thread.messages.length - 1] : null);

// Removes row i from the list; if it was the open conversation, the next one opens.
function take(i) {
  const it = S.items[i];
  if (!it) return null;
  const open = i === S.sel;
  S.items.splice(i, 1);
  if (open) { S.thread = null; S.sel = -1; } else if (S.sel > i) S.sel -= 1;
  return { it, i, open };
}
function afterTake(t) {
  renderList();
  if (!t.open) { if (!S.items.length && S.folder === 'INBOX') checkZero(); return; }
  if (S.zen) return zenNext();
  renderThread();
  if (S.items.length) select(Math.min(t.i, S.items.length - 1));
  else if (S.folder === 'INBOX') checkZero();
}
function putBack({ it, i }) {
  if (S.items.some((m) => tkey(m) === tkey(it))) return;
  S.items.splice(Math.min(i, S.items.length), 0, it);
  if (S.sel >= i) S.sel += 1;
  renderList();
}

async function archive(msg = 'Archived', i = S.sel) {
  const it = S.items[i]; if (!it || S.folder === 'SNOOZED') return;
  const taken = S.folder === 'INBOX' || S.zen ? take(i) : null;
  if (taken) afterTake(taken);
  try {
    await call('modifyThread', it.account, it.threadId, [], ['INBOX']);
    scheduleCounts();
    toast(msg, { action: 'Undo', onAction: async () => {
      try { await call('modifyThread', it.account, it.threadId, ['INBOX'], []); if (taken) putBack(taken); scheduleCounts(); } catch (e) { toast(e.message); }
    } });
  } catch (e) { if (taken) putBack(taken); toast(e.message); }
}
async function trash(i = S.sel) {
  const it = S.items[i]; if (!it) return;
  const taken = take(i);
  afterTake(taken);
  try {
    await call('trashThread', it.account, it.threadId);
    scheduleCounts();
    toast('Moved to Trash', { action: 'Undo', onAction: async () => {
      try { await call('untrashThread', it.account, it.threadId); putBack(taken); scheduleCounts(); } catch (e) { toast(e.message); }
    } });
  } catch (e) { putBack(taken); toast(e.message); }
}
async function toggleStar() {
  const it = cur(), m = lastMsg(); if (!it || !m) return;
  const on = !S.thread.messages.some((x) => x.starred);
  try {
    if (on) await call('modify', S.thread.account, m.id, ['STARRED'], []);
    else await call('modifyThread', S.thread.account, it.threadId, [], ['STARRED']);
    S.thread.messages.forEach((x) => { x.starred = false; });
    m.starred = on;
    it.starred = on;
    $('#starBtn').classList.toggle('on', on);
    renderList();
    toast(on ? 'Starred' : 'Star removed');
  } catch (e) { toast(e.message); }
}
async function markUnread() {
  const it = cur(); if (!it) return;
  try {
    await call('modifyThread', it.account, it.threadId, ['UNREAD'], []);
    it.unread = true;
    S.threads.delete(tkey(it));
    S.thread = null; S.sel = -1;
    renderList(); renderThread();
    scheduleCounts();
    toast('Marked as unread');
  } catch (e) { toast(e.message); }
}
async function toggleRead(i) {
  const it = S.items[i]; if (!it) return;
  const makeUnread = !it.unread;
  it.unread = makeUnread;
  renderList();
  try {
    await call('modifyThread', it.account, it.threadId, makeUnread ? ['UNREAD'] : [], makeUnread ? [] : ['UNREAD']);
    S.threads.delete(tkey(it));
    scheduleCounts();
  } catch (e) { it.unread = !makeUnread; renderList(); toast(e.message); }
}
// Puts a conversation back in the Inbox (from Archived, All mail, a label, search, Spam or Trash).
async function moveToInbox(i = S.sel, { quiet = false } = {}) {
  const it = S.items[i]; if (!it) return;
  const leaves = ['ARCHIVED', 'SPAM', 'TRASH'].includes(S.folder) && !S.search;
  const fromTrash = S.folder === 'TRASH' || (it.labelIds || []).includes('TRASH');
  const taken = leaves ? take(i) : null;
  if (taken) afterTake(taken);
  try {
    if (fromTrash) await call('untrashThread', it.account, it.threadId);
    await call('modifyThread', it.account, it.threadId, ['INBOX'], ['SPAM']);
    it.labelIds = [...new Set([...(it.labelIds || []).filter((l) => l !== 'TRASH' && l !== 'SPAM'), 'INBOX'])];
    S.threads.delete(tkey(it));
    if (!taken) { renderList(); if (S.thread && tkey(it) === `${S.thread.account}|${S.thread.id}`) $('#inboxBtn').hidden = true; }
    scheduleCounts();
    if (!quiet) toast('Moved to Inbox', { action: 'Undo', onAction: async () => {
      try { await call('modifyThread', it.account, it.threadId, [], ['INBOX']); it.labelIds = it.labelIds.filter((l) => l !== 'INBOX'); if (taken) putBack(taken); else renderList(); scheduleCounts(); } catch (e) { toast(e.message); }
    } });
  } catch (e) { if (taken) putBack(taken); toast(e.message); }
}
async function moveAllToInbox() {
  const targets = S.items.filter((m) => !(m.labelIds || []).includes('INBOX'));
  if (!targets.length) { toast('All of these are already in your Inbox'); return; }
  if (!confirm(`Move ${targets.length} conversation${targets.length === 1 ? '' : 's'} back to your Inbox?`)) return;
  const btn = $('#moveAllBtn');
  btn.disabled = true;
  let done = 0, failed = 0;
  for (let k = 0; k < targets.length; k += 8) {
    await Promise.all(targets.slice(k, k + 8).map(async (m) => {
      try { await call('modifyThread', m.account, m.threadId, ['INBOX'], []); m.labelIds = [...(m.labelIds || []), 'INBOX']; done += 1; }
      catch { failed += 1; }
    }));
    btn.textContent = `Moving… ${done}/${targets.length}`;
  }
  btn.disabled = false;
  btn.textContent = 'Move all to Inbox';
  S.threads.clear();
  scheduleCounts();
  toast(failed ? `Moved ${done}; ${failed} couldn't be moved` : `Moved ${done} to your Inbox`);
  loadList({ keepSelection: true, silent: true });
}
function quick(kind, i, el) {
  if (kind === 'inbox') moveToInbox(i);
  else if (kind === 'archive') archive('Archived', i);
  else if (kind === 'delete') trash(i);
  else if (kind === 'read') toggleRead(i);
  else if (kind === 'snooze') openSnoozeMenu(i, el);
}
// ---------- PDF viewer (PDF.js, drawn inside Pane) ----------
let pdfjsLib = null;
const PDF = { doc: null, loading: null, zoom: 1, fit: 1, pages: [], obs: null, token: 0, mi: -1, ai: -1 };
async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import('./vendor/pdfjs/pdf.min.mjs');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
  return pdfjsLib;
}
async function previewAttachment(mi, ai) {
  const m = S.thread.messages[mi], a = m.attachments[ai];
  const token = ++PDF.token;
  PDF.mi = mi; PDF.ai = ai;
  $('#pdfName').textContent = a.filename;
  $('#pdfInfo').textContent = fmtSize(a.size) + ' · Opening…';
  $('#pdfPages').innerHTML = '<div class="pdf-page loading" style="width:min(820px,90%);aspect-ratio:1/1.3"></div>';
  $('#pdfWrap').hidden = false;
  try {
    const [lib, bytes] = await Promise.all([
      loadPdfJs(),
      call('previewAttachment', { account: S.thread.account, messageId: m.id, attachmentId: a.attachmentId, filename: a.filename })
    ]);
    if (token !== PDF.token) return;
    const base = new URL('./vendor/pdfjs/', location.href).href;
    const loading = lib.getDocument({
      data: bytes, isEvalSupported: false, enableXfa: false,
      cMapUrl: base + 'cmaps/', cMapPacked: true, standardFontDataUrl: base + 'standard_fonts/', wasmUrl: base + 'wasm/'
    });
    const doc = await loading.promise;
    if (token !== PDF.token) { loading.destroy(); return; }
    if (PDF.loading) PDF.loading.destroy();
    PDF.doc = doc; PDF.loading = loading;
    $('#pdfInfo').textContent = `${doc.numPages} page${doc.numPages === 1 ? '' : 's'} · ${fmtSize(a.size)}`;
    // Sizes of every page first (cheap), so the scrollbar is right before anything is drawn.
    PDF.pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const p = await doc.getPage(n);
      if (token !== PDF.token) return;
      PDF.pages.push({ page: p, w: p.view[2] - p.view[0], h: p.view[3] - p.view[1], drawn: 0, task: null });
    }
    const avail = $('#pdfScroll').clientWidth - 48;
    PDF.fit = Math.min(1.6, avail / Math.max(...PDF.pages.map((p) => p.w)));
    PDF.zoom = PDF.fit;
    layoutPdf();
  } catch (e) {
    if (token !== PDF.token) return;
    $('#pdfInfo').textContent = fmtSize(a.size);
    $('#pdfPages').innerHTML = `<div class="pdf-note">Couldn't open this PDF.<br><span class="small">${esc(e.message || String(e))}</span></div>`;
  }
}
function layoutPdf() {
  if (PDF.obs) PDF.obs.disconnect();
  $('#pdfZoomLbl').textContent = Math.round((PDF.zoom / PDF.fit) * 100) + '%';
  const box = $('#pdfPages');
  box.innerHTML = PDF.pages.map((p, i) =>
    `<div class="pdf-page loading" data-i="${i}" data-n="${i + 1} / ${PDF.pages.length}" style="width:${Math.round(p.w * PDF.zoom)}px;height:${Math.round(p.h * PDF.zoom)}px"></div>`).join('');
  PDF.pages.forEach((p) => { if (p.task) p.task.cancel(); p.task = null; p.drawn = 0; });
  // Draw pages only when they come near the screen.
  PDF.obs = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) drawPdfPage(+en.target.dataset.i, en.target); }),
    { root: $('#pdfScroll'), rootMargin: '600px 0px' });
  $$('#pdfPages .pdf-page').forEach((el) => PDF.obs.observe(el));
}
async function drawPdfPage(i, el) {
  const p = PDF.pages[i];
  if (!p || p.drawn === PDF.zoom || p.task) return;
  const zoom = PDF.zoom;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const vp = p.page.getViewport({ scale: zoom * dpr });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
  p.task = p.page.render({ canvasContext: canvas.getContext('2d'), viewport: vp });
  try {
    await p.task.promise;
    if (zoom !== PDF.zoom) return;
    el.replaceChildren(canvas); el.classList.remove('loading'); p.drawn = zoom;
  } catch {} finally { p.task = null; }
}
function zoomPdf(dir) {
  if (!PDF.doc) return;
  const steps = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const rel = PDF.zoom / PDF.fit;
  let next = 1;
  if (dir > 0) next = steps.find((s) => s > rel + 0.01) || 3;
  else if (dir < 0) next = [...steps].reverse().find((s) => s < rel - 0.01) || 0.5;
  const sc = $('#pdfScroll'), frac = sc.scrollTop / Math.max(1, sc.scrollHeight);
  PDF.zoom = PDF.fit * next;
  layoutPdf();
  sc.scrollTop = frac * sc.scrollHeight;
}
function closePdf() {
  PDF.token++;
  if (PDF.obs) PDF.obs.disconnect();
  PDF.pages.forEach((p) => { if (p.task) p.task.cancel(); });
  PDF.pages = [];
  if (PDF.loading) { PDF.loading.destroy(); PDF.loading = null; }
  PDF.doc = null;
  $('#pdfPages').innerHTML = '';
  $('#pdfWrap').hidden = true;
}
function bindPdf() {
  $('#pdfClose').addEventListener('click', closePdf);
  $('#pdfIn').addEventListener('click', () => zoomPdf(1));
  $('#pdfOut').addEventListener('click', () => zoomPdf(-1));
  $('#pdfZoomLbl').addEventListener('click', () => zoomPdf(0));
  $('#pdfSave').addEventListener('click', () => { if (PDF.mi >= 0) saveAttachment(PDF.mi, PDF.ai); });
  $('#pdfScroll').addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); zoomPdf(e.deltaY < 0 ? 1 : -1); } }, { passive: false });
}
async function saveAttachment(mi, ai) {
  const m = S.thread.messages[mi], a = m.attachments[ai];
  try {
    const p = await call('saveAttachment', { account: S.thread.account, messageId: m.id, attachmentId: a.attachmentId, filename: a.filename });
    if (p) toast('Saved ' + a.filename);
  } catch (e) { toast(e.message); }
}

// ---------- snooze ----------
function snoozeOptions() {
  const now = new Date(), day = now.getDay();
  const at = (d, h) => { const x = new Date(d); x.setHours(h, 0, 0, 0); return +x; };
  const plusDays = (n) => { const x = new Date(now); x.setDate(now.getDate() + n); return x; };
  const opts = [];
  const later = new Date(now.getTime() + 3 * 3600000);
  if (later.toDateString() === now.toDateString()) opts.push({ label: 'Later today', at: +later - (later % 60000) });
  if (now.getHours() < 17) opts.push({ label: 'This evening', at: at(now, 18) });
  opts.push({ label: 'Tomorrow morning', at: at(plusDays(1), 8) });
  if (day >= 1 && day <= 4) opts.push({ label: 'This weekend', at: at(plusDays(6 - day), 9) });
  opts.push({ label: 'Next week', at: at(plusDays(((8 - day) % 7) || 7), 8) });
  return opts;
}
function openSnoozeMenu(i = S.sel, anchor = $('#snoozeBtn')) {
  const it = S.items[i]; if (!it) return;
  if (S.folder === 'SNOOZED') return unsnooze(i);
  S.snoozeIdx = i;
  $('#snoozeOptions').innerHTML = snoozeOptions().map((o) =>
    `<button class="snooze-opt" data-snooze="${o.at}"><span>${esc(o.label)}</span><span class="muted small">${esc(fmtSnooze(o.at))}</span></button>`).join('');
  const d = new Date(Date.now() + 2 * 86400000); d.setHours(9, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  $('#snoozeAt').value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T09:00`;
  const menu = $('#snoozeMenu'), r = relRect(anchor), F = frameRect();
  menu.style.left = Math.max(12, Math.min(F.width - 292, r.left + r.width / 2 - 140)) + 'px';
  if (r.top > 380) { menu.style.bottom = (F.height - r.top + 12) + 'px'; menu.style.top = 'auto'; }
  else { menu.style.top = (r.bottom + 8) + 'px'; menu.style.bottom = 'auto'; }
  menu.hidden = false;
  menu.querySelector('.snooze-opt').focus();
}
async function doSnooze(at) {
  $('#snoozeMenu').hidden = true;
  const i = S.snoozeIdx ?? S.sel, it = S.items[i]; if (!it) return;
  if (!(at > Date.now() + 60000)) { toast('Pick a time in the future'); return; }
  const taken = take(i);
  afterTake(taken);
  const entry = { account: it.account, threadId: it.threadId, until: at, from: it.from, fromEmail: it.fromEmail, subject: it.subject, snippet: it.snippet, date: it.date };
  try {
    await call('snooze', entry);
    S.snoozed += 1;
    renderSidebar();
    scheduleCounts();
    toast(`Snoozed until ${fmtSnooze(at)}`, { action: 'Undo', onAction: async () => {
      try { await call('unsnooze', { account: it.account, threadId: it.threadId }); putBack(taken); scheduleCounts(); } catch (e) { toast(e.message); }
    } });
  } catch (e) { putBack(taken); toast(e.message); }
}
async function unsnooze(i = S.sel) {
  const it = S.items[i]; if (!it) return;
  const taken = take(i);
  afterTake(taken);
  try { await call('unsnooze', { account: it.account, threadId: it.threadId }); scheduleCounts(); toast('Back in your inbox'); }
  catch (e) { putBack(taken); toast(e.message); }
}

// ---------- unsubscribe ----------
async function unsubscribe(btn) {
  const m = S.thread && S.thread.messages.slice().reverse().find((x) => x.unsubscribe);
  if (!m) return;
  const u = m.unsubscribe;
  if (u.oneClick) {
    btn.disabled = true;
    btn.textContent = 'Unsubscribing…';
    try { await call('unsubscribe', u.http); archive(`Unsubscribed from ${m.from} and archived`); }
    catch (e) { btn.disabled = false; btn.textContent = 'Unsubscribe'; toast(e.message); }
  } else if (u.http) {
    window.glass.openExternal(u.http);
    toast('Opened the unsubscribe page in your browser');
  } else if (u.mailto) {
    const mu = new URL(u.mailto);
    openCompose('new', { to: decodeURIComponent(mu.pathname), subject: mu.searchParams.get('subject') || 'unsubscribe', body: mu.searchParams.get('body') || 'unsubscribe', account: S.thread.account });
  }
}

// ---------- compose (with undo send) ----------
function plainOf(m) {
  if (m.text) return m.text;
  const doc = new DOMParser().parseFromString(m.html || '', 'text/html');
  return (doc.body && doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}
const quote = (m) => `\n\nOn ${fmtFull(m.date)}, ${m.from} <${m.fromEmail}> wrote:\n` + plainOf(m).split('\n').map((l) => '> ' + l).join('\n');
const splitAddrs = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const addrOf = (s) => { const mm = /<([^>]+)>/.exec(s); return (mm ? mm[1] : s).trim().toLowerCase(); };

// ----- signature -----
// Gmail signatures are HTML written by the user. Keep formatting, links and images; drop anything that runs.
function cleanSig(html, forDisplay) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,input,button,link,meta,base,svg,math').forEach((n) => n.remove());
  doc.body.querySelectorAll('*').forEach((el) => {
    for (const a of [...el.attributes]) {
      const n = a.name.toLowerCase(), v = a.value.trim();
      if (n.startsWith('on')) el.removeAttribute(a.name);
      else if (n === 'href' && !/^(https?:|mailto:|tel:)/i.test(v)) el.removeAttribute(a.name);
      else if (n === 'src' && !/^(https:|data:image\/)/i.test(v)) el.removeAttribute(a.name);
      else if (forDisplay && (n === 'style' || n === 'color' || n === 'bgcolor' || n === 'face')) el.removeAttribute(a.name);
    }
    if (el.tagName === 'A') { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer'); }
  });
  return doc.body.innerHTML.trim();
}
function sigText(html) {
  const doc = new DOMParser().parseFromString(String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|tr|li|h\d)>/gi, '$&\n'), 'text/html');
  return (doc.body.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const sigs = new Map(); // account -> Promise<html>
function loadSig(acc) {
  if (!sigs.has(acc)) sigs.set(acc, call('signature', acc).catch(() => { sigs.delete(acc); return ''; }));
  return sigs.get(acc);
}
async function showSig() {
  const c = S.compose; if (!c) return;
  const acc = $('#cFrom').value;
  const html = await loadSig(acc);
  if (S.compose !== c || $('#cFrom').value !== acc) return;
  c.sigHtml = html || '';
  const on = !!c.sigHtml && c.sigOn !== false;
  $('#cSigBody').innerHTML = on ? cleanSig(c.sigHtml, true) : '';
  $('#cSig').hidden = !on;
  $('#cSigAdd').hidden = !c.sigHtml || on;
}

// ----- From: Pane's own account picker (the Windows one is white and hard to read) -----
function renderFrom() {
  const cur = $('#cFrom').value;
  $('#cFromBtn').innerHTML = `${accAvatar(cur)}<span class="from-text">${esc(accName(cur))}${accMeta(cur).name ? `<span class="muted small">${esc(accEmail(cur))}</span>` : ''}</span>${icon('chev').replace('<svg', '<svg class="chev"')}`;
  $('#cFromMenu').innerHTML = S.accounts.map((a) => `<button type="button" class="from-opt ${a.id === cur ? 'on' : ''}" role="option" aria-selected="${a.id === cur}" data-from="${esc(a.id)}">
    ${accAvatar(a.id)}<span class="from-text"><b>${esc(accName(a.id))}</b>${accMeta(a.id).name ? `<span>${esc(accEmail(a.id))}</span>` : ''}</span>${icon('check').replace('<svg', '<svg class="tick"')}</button>`).join('');
}
function toggleFromMenu(open) {
  const m = $('#cFromMenu'), show = open === undefined ? m.hidden : open;
  m.hidden = !show; $('#cFromBtn').setAttribute('aria-expanded', String(show));
  if (show) { const on = m.querySelector('.on') || m.querySelector('.from-opt'); if (on) on.focus(); }
}
function bindFrom() {
  $('#cFromBtn').addEventListener('click', () => toggleFromMenu());
  $('#cFromMenu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-from]'); if (!b) return;
    $('#cFrom').value = b.dataset.from; renderFrom(); toggleFromMenu(false); $('#cFromBtn').focus();
    if (S.compose) { S.compose.sigOn = undefined; showSig(); }
  });
  $('#cFromMenu').addEventListener('keydown', (e) => {
    const opts = [...$$('#cFromMenu .from-opt')], i = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = opts[(i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length]; if (n) n.focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); toggleFromMenu(false); $('#cFromBtn').focus(); }
  });
  document.addEventListener('mousedown', (e) => { if (!$('#cFromMenu').hidden && !e.target.closest('.from-field')) toggleFromMenu(false); });
  $('#cSigRemove').addEventListener('click', () => { if (S.compose) { S.compose.sigOn = false; showSig(); } });
  $('#cSigAdd').addEventListener('click', () => { if (S.compose) { S.compose.sigOn = true; showSig(); } });
}

// Turn the plain message into HTML: your text, then the signature, then the quoted email (as Gmail does).
const textHtml = (s) => esc(s).replace(/\r?\n/g, '<br>');
function quoteHtml(rest) {
  const out = []; let q = [];
  const flush = () => { if (q.length) { out.push(`<blockquote class="gmail_quote" style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex">${textHtml(q.join('\n'))}</blockquote>`); q = []; } };
  for (const line of rest.replace(/^\s+/, '').split('\n')) {
    if (/^>/.test(line)) q.push(line.replace(/^> ?/, ''));
    else { flush(); out.push(textHtml(line) + '<br>'); }
  }
  flush();
  return `<div class="gmail_quote">${out.join('')}</div>`;
}
function buildMessage(c, body) {
  const sig = c.sigOn !== false && c.sigHtml ? c.sigHtml : '';
  if (!sig) return { body, html: null };
  const q = c.quote || '';
  const split = q && body.endsWith(q) ? body.length - q.length : body.length;
  const mine = body.slice(0, split).replace(/\s+$/, ''), rest = body.slice(split);
  const text = mine + '\n\n' + sigText(sig) + (rest ? '\n\n' + rest.replace(/^\s+/, '') : '');
  const html = `<div dir="ltr">${textHtml(mine)}</div><br><div class="gmail_signature" data-smartmail="gmail_signature">${cleanSig(sig, false)}</div>` + (rest.trim() ? '<br>' + quoteHtml(rest) : '');
  return { body: text, html };
}

function fillCompose(c) {
  if (c.quote === undefined) c.quote = c.body; // the quoted / forwarded part that starts in the box
  S.compose = c;
  $('#composeTitle').textContent = c.title;
  $('#cFrom').value = c.account;
  renderFrom();
  toggleFromMenu(false);
  $('#fromRow').hidden = !multi();
  $('#cSig').hidden = true; $('#cSigAdd').hidden = true;
  showSig();
  $('#cTo').value = c.to;
  $('#cCc').value = c.cc;
  $('#ccRow').hidden = !c.cc;
  $('#cSubject').value = c.subject;
  $('#cBody').value = c.body;
  $('#composeError').hidden = true;
  $('#sendBtn').disabled = false;
  $('#composeWrap').hidden = false;
  if (!c.to) $('#cTo').focus();
  else { const b = $('#cBody'); b.focus(); b.setSelectionRange(0, 0); b.scrollTop = 0; }
}

function openCompose(mode, preset) {
  const m = lastMsg();
  const defaultAcc = S.thread && mode !== 'new' ? S.thread.account : (S.view !== 'all' ? S.view : S.accounts[0].id);
  let c = { title: 'New message', account: defaultAcc, to: '', cc: '', subject: '', body: '', threadId: null, inReplyTo: null, references: null, ...(preset || {}) };
  if (m && mode !== 'new') {
    const me = accEmail(S.thread.account).toLowerCase();
    const subj = m.subject.replace(/^((re|fwd?|fw):\s*)+/i, '');
    if (mode === 'forward') {
      c = { ...c, title: 'Forward', subject: 'Fwd: ' + subj,
        body: `\n\n---------- Forwarded message ----------\nFrom: ${m.from} <${m.fromEmail}>\nDate: ${fmtFull(m.date)}\nSubject: ${m.subject}\nTo: ${m.toLine}\n\n${plainOf(m)}` };
    } else {
      const fromMe = addrOf(m.fromEmail) === me;
      const to = fromMe ? m.toLine : (m.replyTo || `${m.from} <${m.fromEmail}>`);
      let cc = '';
      if (mode === 'replyAll') {
        const skip = new Set([me, ...splitAddrs(to).map(addrOf)]);
        cc = [...splitAddrs(m.toLine), ...splitAddrs(m.ccLine)].filter((a) => !skip.has(addrOf(a))).join(', ');
      }
      c = { ...c, title: mode === 'replyAll' ? 'Reply all' : 'Reply', to, cc, subject: 'Re: ' + subj, body: quote(m),
        threadId: S.thread.id, inReplyTo: m.messageIdHeader, references: m.references };
    }
  }
  fillCompose(c);
}

function closeCompose(force) {
  if (!force && $('#cBody').value.trim() && S.compose && $('#cBody').value !== S.compose.body) {
    if (!confirm('Discard this message?')) return;
  }
  $('#composeWrap').hidden = true;
  S.compose = null;
}

function sendCompose() {
  const payload = {
    to: $('#cTo').value, cc: $('#cCc').value, subject: $('#cSubject').value, body: $('#cBody').value,
    threadId: S.compose.threadId, inReplyTo: S.compose.inReplyTo, references: S.compose.references
  };
  if (!payload.to.trim()) { $('#composeError').textContent = 'Add at least one recipient.'; $('#composeError').hidden = false; return; }
  const account = $('#cFrom').value || S.accounts[0].id;
  // Undo brings back exactly what you typed (the signature is added again on its own).
  const snapshot = { ...S.compose, ...payload, account, title: S.compose.title, body: payload.body };
  const built = buildMessage(S.compose, payload.body);
  payload.body = built.body;
  if (built.html) payload.html = built.html;
  closeCompose(true);
  const secs = Math.max(0, S.settings.undoSeconds ?? 6);
  const timer = setTimeout(async () => {
    try {
      await call('send', account, payload);
      toast('Sent');
      if (payload.threadId) {
        S.threads.delete(`${account}|${payload.threadId}`);
        const it = cur();
        if (it && S.thread && S.thread.id === payload.threadId) openThread(it);
      }
    } catch (e) {
      toast("Couldn't send: " + e.message, { action: 'Edit', ms: 10000, onAction: () => fillCompose(snapshot) });
    }
  }, secs * 1000);
  toast('Sending…', { action: 'Undo', ms: secs * 1000, onAction: () => { clearTimeout(timer); fillCompose(snapshot); } });
}

// ---------- zen triage: one email at a time, full screen ----------
async function enterZen() {
  if (S.folder !== 'INBOX' || S.search) await selectFolder('INBOX');
  if (!S.items.length) { toast('Your inbox is clear. Nothing to triage.'); return; }
  S.zen = { total: S.items.length, skipped: new Set() };
  document.body.classList.add('zen');
  $('#zenBar').hidden = false;
  zenNext();
}
async function zenNext() {
  let it = S.items.find((m) => !S.zen.skipped.has(tkey(m)));
  // Reached the end of what's loaded: fetch the next page and keep going.
  if (!it && S.next && !S.zen.loading) {
    S.zen.loading = true;
    $('#zenProgress').textContent = 'Loading more…';
    const before = S.items.length;
    try { await loadList({ append: true, keepSelection: true }); } catch {}
    if (!S.zen) return;
    S.zen.loading = false;
    S.zen.total += Math.max(0, S.items.length - before);
    it = S.items.find((m) => !S.zen.skipped.has(tkey(m)));
  }
  if (!it) return zenDone();
  S.sel = S.items.indexOf(it);
  renderList();
  openThread(it);
  const left = S.items.filter((m) => !S.zen.skipped.has(tkey(m))).length;
  $('#zenProgress').textContent = `${Math.min(S.zen.total - left + 1, S.zen.total)} of ${S.zen.total}${S.next ? '+' : ''}`;
}
function zenSkip() {
  const it = cur();
  if (it) S.zen.skipped.add(tkey(it));
  zenNext();
}
function zenDone() {
  S.thread = null;
  S.sel = -1;
  $('#readerEmpty').hidden = true;
  $('#dock').hidden = true;
  $('#thread').hidden = false;
  const kept = S.zen.skipped.size, handled = S.zen.total - kept;
  $('#zenProgress').textContent = 'Done';
  $('#thread').innerHTML = `<div class="zen-done"><div class="zero-orb"></div><h2>All clear</h2>
    <p class="muted">You handled ${handled} email${handled === 1 ? '' : 's'}${kept ? `, and kept ${kept} in your inbox` : ''}.</p>
    <button class="btn primary" data-action="zen-exit">Back to inbox</button></div>`;
}
function exitZen() {
  S.zen = null;
  document.body.classList.remove('zen');
  $('#zenBar').hidden = true;
  renderList();
  renderThread();
  if (S.folder === 'INBOX' && !S.items.length) checkZero();
}

// ---------- command palette ----------
function paletteItems(q) {
  const items = [];
  const add = (group, label, run, opts = {}) => items.push({ group, label, run, ...opts });
  if (S.thread) {
    add('This email', 'Reply', () => openCompose('reply'), { key: 'R', ic: 'mail' });
    add('This email', 'Archive', () => archive(), { key: 'E', ic: 'all' });
    add('This email', 'Snooze', openSnoozeMenu, { key: 'B', ic: 'snooze' });
    add('This email', 'Delete', () => trash(), { key: '#', ic: 'trash' });
    const it = cur();
    if (it && outOfInbox(it)) add('This email', 'Move to Inbox', () => moveToInbox(), { key: 'I', ic: 'toInbox' });
  }
  add('Actions', 'New message', () => openCompose('new'), { key: 'C', ic: 'mail' });
  add('Actions', 'Focus mode: go through mail one by one', enterZen, { key: 'Z', ic: 'zen' });
  add('Filter', 'Show only unread', () => { toggleFilters(true); setFilter('unread'); }, { ic: 'mail' });
  add('Filter', 'Show only mail with files', () => { toggleFilters(true); setFilter('files'); }, { ic: 'mail' });
  add('Filter', 'Show only starred', () => { toggleFilters(true); setFilter('starred'); }, { ic: 'star' });
  if (!narrowMq.matches) add('View', S.settings.sideMini ? 'Expand sidebar' : 'Collapse sidebar to icons', toggleSideMini, { key: 'Ctrl B', ic: 'sidebar' });
  add('Help', 'Keyboard shortcuts', openHelp, { key: '?', ic: 'bolt' });
  add('Help', 'Show the tour', startTour, { ic: 'bolt' });
  add('Actions', 'Refresh', refreshAll, { ic: 'bolt' });
  if (!S.demo) add('Actions', 'Add a Gmail account', addAccountFlow, { ic: 'plus' });
  add('Actions', 'Settings', openSettings, { ic: 'gear' });
  FOLDERS.forEach((f) => add('Go to', f.name, () => selectFolder(f.id), { ic: f.icon }));
  if (S.view !== 'all') ((S.labels[S.view] || {}).user || []).forEach((l) => add('Labels', l.name, () => selectFolder(l.id, l.name), { ic: 'tag' }));
  if (multi()) {
    add('Accounts', 'All inboxes', () => selectView('all'), { key: 'Ctrl 1', ic: 'layers' });
    S.accounts.forEach((a, i) => add('Accounts', accLabel(a.id), () => selectView(a.id), { key: `Ctrl ${i + 2}`, ic: accMeta(a.id).icon || 'user' }));
    if (!S.demo || S.accounts.length) S.accounts.forEach((a) => add('Accounts', `Rename ${accName(a.id)}…`, () => openAccountEdit(a.id), { ic: 'pencil' }));
  }
  Object.keys(WALLS).forEach((w) => add('Background', w, () => saveSettings({ wallpaper: w }), { ic: 'drop' }));
  add('Reading', S.settings.darkenEmails ? 'Show HTML emails in original colours' : 'Darken HTML emails',
    async () => { await saveSettings({ darkenEmails: !S.settings.darkenEmails }); renderThread(); }, { ic: 'drop' });
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = items.filter((it) => words.every((w) => (it.group + ' ' + it.label).toLowerCase().includes(w))).slice(0, 40);
  // Commands first; searching your mail is always the last option (and the only one when nothing else matches).
  if (q) hits.push({ group: 'Search', label: `Search mail for “${q}”`, ic: 'bolt', run: () => { if (S.zen) exitZen(); $('#search').value = q; S.search = q; loadList(); } });
  return hits;
}
function renderPalette() {
  const q = $('#paletteInput').value.trim();
  const P = S.palette;
  P.items = paletteItems(q);
  P.sel = Math.min(P.sel, Math.max(0, P.items.length - 1));
  let group = '';
  $('#paletteList').innerHTML = P.items.map((it, i) => {
    const head = it.group !== group ? `<div class="palette-group">${esc((group = it.group))}</div>` : '';
    return `${head}<button class="palette-item ${i === P.sel ? 'on' : ''}" data-pi="${i}" role="option">${icon(it.ic)}<span class="ell">${esc(it.label)}</span>${it.key ? `<kbd>${esc(it.key)}</kbd>` : ''}</button>`;
  }).join('') || '<div class="list-note">No matches</div>';
  const on = $('#paletteList .palette-item.on');
  if (on) on.scrollIntoView({ block: 'nearest' });
}
function openPalette() {
  if ($('#app').hidden) return;
  $('#settings').hidden = true;
  $('#snoozeMenu').hidden = true;
  S.palette.sel = 0;
  $('#paletteInput').value = '';
  $('#paletteWrap').hidden = false;
  renderPalette();
  $('#paletteInput').focus();
}
const closePalette = () => { $('#paletteWrap').hidden = true; };
function runPalette(i) {
  const it = S.palette.items[i];
  closePalette();
  if (it) it.run();
}

// ---------- accounts / settings ----------
// ---------- updates ----------
let UPD = { status: 'idle' }, updDismissed = '';
function renderUpdate(s) {
  UPD = s || UPD;
  const u = UPD;
  $('#updVersion').textContent = 'Pane ' + (u.version || '');
  const msg = {
    idle: 'Checks for updates shortly after Pane starts.',
    checking: 'Checking for updates…',
    current: 'You have the latest version.',
    available: `Pane ${u.next} is out. Download it from GitHub.`,
    downloading: `Downloading Pane ${u.next}… ${u.progress || 0}%`,
    ready: u.mode === 'auto' ? `Pane ${u.next} is ready. It installs when Pane is in the tray or closed.` : `Pane ${u.next} is ready to install.`,
    installing: 'Installing…',
    error: u.error || "Couldn't check for updates.",
    unsupported: 'Updates work in the installed app.'
  }[u.status] || '';
  $('#updStatus').textContent = msg;
  const btn = $('#updCheck');
  btn.textContent = u.status === 'ready' ? 'Restart now' : u.status === 'available' ? 'Download' : 'Check now';
  btn.disabled = ['checking', 'downloading', 'installing', 'unsupported'].includes(u.status);
  $$('[data-umode]').forEach((b) => { const on = b.dataset.umode === (u.mode || 'ask'); b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  // The bar: "ask" mode asks; "auto" mode only tells you about the portable download.
  const showReady = u.status === 'ready' && u.mode !== 'auto';
  const showPortable = u.status === 'available' && u.portable;
  const key = u.status + ':' + u.next;
  $('#updBar').hidden = !(showReady || showPortable) || updDismissed === key;
  $('#updBarTitle').textContent = showPortable ? `Pane ${u.next} is out` : `Pane ${u.next} is ready`;
  $('#updBarText').textContent = showPortable ? 'Download the new version from GitHub.' : 'Restart to update. Your mail and settings stay.';
  $('#updRestart').textContent = showPortable ? 'Download' : 'Restart now';
}
function updateAction() {
  if (UPD.status === 'ready') { $('#updRestart').disabled = true; call('installUpdate'); }
  else if (UPD.status === 'available') call('openExternal', UPD.releases);
  else call('checkUpdate');
}
function bindUpdates() {
  window.glass.onUpdate(renderUpdate);
  call('updateState').then(renderUpdate).catch(() => {});
  $('#updCheck').addEventListener('click', updateAction);
  $('#updRestart').addEventListener('click', updateAction);
  $('#updLater').addEventListener('click', () => { updDismissed = UPD.status + ':' + UPD.next; $('#updBar').hidden = true; toast('Pane will ask again next time it starts.'); });
  $$('[data-umode]').forEach((b) => b.addEventListener('click', async () => {
    const s = await call('setUpdateMode', b.dataset.umode);
    S.settings.updateMode = b.dataset.umode;
    renderUpdate(s);
  }));
}

function openSettings() {
  const s = $('#settings');
  s.hidden = false;
  $('#optDarken').checked = !!S.settings.darkenEmails;
  $('#optImages').checked = !!S.settings.loadRemoteImages;
  $('#optLogos').checked = S.settings.senderLogos !== false;
  $('#optAutoHide').checked = S.settings.autoHideReader !== false;
  $('#optNotify').checked = !!S.settings.notifications;
  $('#optTray').checked = !!S.settings.closeToTray;
  $('#optStartup').checked = !!S.settings.startWithWindows;
  $('#addAccountBtn').hidden = S.demo;
  $('#accountsManage').innerHTML = S.accounts.map((a) => `<div class="acct-row">
      ${accAvatar(a.id)}<span class="ell" title="${esc(a.email)}">${esc(accLabel(a.id))}</span>
      <button class="link-btn" data-edit-acct="${esc(a.id)}">Rename</button>
      ${S.demo ? '' : `<button class="link-btn" data-remove="${esc(a.id)}">Remove</button>`}</div>`).join('');
}

async function addAccountFlow() {
  toast('Finish signing in to Google in your browser…', { ms: 300000 });
  try {
    const before = new Set(S.accounts.map((a) => a.id));
    const wasDemo = S.demo;
    S.accounts = await call('addAccount', false);
    S.demo = false;
    if (wasDemo) S.threads.clear();
    const added = S.accounts.find((a) => !before.has(a.id));
    S.needsAuth.clear();
    toast(added ? `Added ${added.email}` : 'Signed in again');
    if (added && multi()) S.view = 'all';
    $('#settings').hidden = true;
    showApp();
  } catch (e) { toast(e.message, { ms: 12000 }); }
}

async function removeAccount(id) {
  const a = accById(id); if (!a) return;
  if (!confirm(`Remove ${a.email} from Pane?\n\nYour mail stays in Gmail; this only signs Pane out of it.`)) return;
  try {
    S.accounts = await call('removeAccount', id);
    S.needsAuth.delete(id);
    S.threads.clear();
    $('#settings').hidden = true;
    toast(`Removed ${a.email}`);
    lastBadge = -1;
    if (S.accounts.length) showApp(); else { updateBadge(); showSetup(); }
  } catch (e) { toast(e.message); }
}

function refreshAll() {
  S.threads.clear();
  loadLabels();
  return loadList({ keepSelection: true, silent: true });
}

// ---------- window frame ----------
// Popups are positioned inside the rounded #frame, which sits a few pixels in from the window edge.
const frameRect = () => $('#frame').getBoundingClientRect();
function relRect(el) {
  const F = frameRect(), r = el.getBoundingClientRect();
  return { left: r.left - F.left, top: r.top - F.top, right: r.right - F.left, bottom: r.bottom - F.top, width: r.width, height: r.height };
}
function bindWindow() {
  // Resizing the whole window: pause the blur until it settles (see body.win-resizing in the CSS).
  let wrTimer;
  window.addEventListener('resize', () => {
    document.body.classList.add('win-resizing');
    clearTimeout(wrTimer);
    wrTimer = setTimeout(() => document.body.classList.remove('win-resizing'), 180);
  });
  $('#wMin').addEventListener('click', () => window.glass.minimize());
  $('#wMax').addEventListener('click', () => window.glass.toggleMax());
  $('#wClose').addEventListener('click', () => window.glass.close());
  $('.titlebar').addEventListener('dblclick', (e) => { if (!e.target.closest('button')) window.glass.toggleMax(); });
  window.glass.onWinState(({ maximized }) => {
    document.body.classList.toggle('maxed', maximized);
    $('#wMax').title = maximized ? 'Restore' : 'Maximize';
    $('#wMax').innerHTML = maximized
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="8" width="11" height="11" rx="3"/><path d="M9 5h7a3 3 0 013 3v7"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="3.5"/></svg>';
  });
  // Resize from any edge or corner of the rounded frame.
  $$('.grip').forEach((g) => g.addEventListener('pointerdown', async (e) => {
    e.preventDefault();
    g.setPointerCapture(e.pointerId);
    const sx = e.screenX, sy = e.screenY;
    await window.glass.resizeStart();
    const move = (ev) => window.glass.resizeMove(g.dataset.edge, ev.screenX - sx, ev.screenY - sy);
    const up = () => { g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); };
    g.addEventListener('pointermove', move);
    g.addEventListener('pointerup', up);
  }));
}

// ---------- resizable panels ----------
const SPLIT_VAR = { side: '--side-w', list: '--list-w' };
function applyLayout() {
  const l = S.settings.layout || {}, app = $('#app');
  for (const k of Object.keys(SPLIT_VAR)) {
    if (l[k]) app.style.setProperty(SPLIT_VAR[k], l[k] + 'px'); else app.style.removeProperty(SPLIT_VAR[k]);
  }
}
function bindSplits() {
  $$('.split').forEach((sp) => {
    const which = sp.dataset.split;
    const panel = which === 'side' ? $('.sidebar') : $('.list-panel');
    sp.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sp.setPointerCapture(e.pointerId);
      const x0 = e.clientX, w0 = panel.getBoundingClientRect().width;
      // Always leave the reader at least 440px.
      const max = which === 'side' ? 340 : Math.min(720, frameRect().width - $('.sidebar').offsetWidth - 480);
      const min = which === 'side' ? 190 : 300;
      document.body.classList.add('resizing'); sp.classList.add('drag');
      // Sidebar: drag it narrow and it snaps to icons only; drag it back out to bring the names back.
      const startW = which === 'side' && document.body.classList.contains('side-mini') ? 64 : w0;
      let mini = which === 'side' && document.body.classList.contains('side-mini');
      // Apply at most once per screen frame, and only when something changed.
      let raf = 0, lastX = x0, lastPx = -1;
      const apply = () => {
        raf = 0;
        const w = startW + lastX - x0;
        if (which === 'side') {
          const m = w < 140;
          if (m !== mini) { mini = m; document.body.classList.toggle('side-mini', mini); }
          if (mini) return;
        }
        const px = Math.round(Math.max(min, Math.min(max, w)));
        if (px !== lastPx) { lastPx = px; $('#app').style.setProperty(SPLIT_VAR[which], px + 'px'); }
      };
      const move = (ev) => { lastX = ev.clientX; if (!raf) raf = requestAnimationFrame(apply); };
      const up = async () => {
        if (raf) { cancelAnimationFrame(raf); apply(); }
        sp.removeEventListener('pointermove', move); sp.removeEventListener('pointerup', up);
        document.body.classList.remove('resizing'); sp.classList.remove('drag');
        if (which === 'side') {
          const patch = { sideMini: mini };
          if (!mini) patch.layout = { ...(S.settings.layout || {}), side: Math.round(panel.getBoundingClientRect().width) };
          await saveSettings(patch);
          applySideMini();
          return;
        }
        saveSettings({ layout: { ...(S.settings.layout || {}), [which]: Math.round(panel.getBoundingClientRect().width) } });
      };
      sp.addEventListener('pointermove', move);
      sp.addEventListener('pointerup', up);
    });
    sp.addEventListener('dblclick', async () => {
      const l = { ...(S.settings.layout || {}) }; delete l[which];
      await saveSettings({ layout: l });
      applyLayout();
    });
  });
}

// ---------- reading text size ----------
const ZOOMS = [0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6];
const readZoom = () => S.settings.readZoom || 1;
let zoomSaveTimer;
function stepZoom(d) {
  const z = readZoom();
  let n = 1;
  if (d) {
    let idx = ZOOMS.findIndex((x) => x >= z - 0.001); if (idx < 0) idx = ZOOMS.length - 1;
    n = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, idx + d))];
  }
  if (n === z) return;
  S.settings.readZoom = n;
  $$('#thread iframe').forEach((f) => f._fit && f._fit());
  $$('.zoomctl span').forEach((s) => { s.textContent = Math.round(n * 100) + '%'; });
  clearTimeout(zoomSaveTimer);
  zoomSaveTimer = setTimeout(() => saveSettings({ readZoom: n }), 400);
}

// ---------- right-click menus ----------
const CTX_IC = {
  open: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
  reply: '<path d="M10 8l-5 5 5 5M5 13h9a5 5 0 015 5v1"/>',
  replyAll: '<path d="M7 8l-5 5 5 5M12 8l-5 5 5 5M7 13h9a5 5 0 015 5v1"/>',
  forward: '<path d="M15 8l5 5-5 5M20 13H9a5 5 0 00-5 5v1"/>',
  read: '<path d="M3 9l9-6 9 6v10H3zM3 9l9 6 9-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M8 11h6M11 8v6"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>'
};
const ctxIcon = (k) => CTX_IC[k] || ICONS[k] || '';
function showCtx(x, y, head, items) {
  const m = $('#ctxMenu');
  m.innerHTML = (head ? `<div class="ctx-head">${esc(head)}</div>` : '') + items.map((it, k) => it === '-'
    ? '<div class="ctx-sep"></div>'
    : `<button class="ctx-item${it.danger ? ' danger' : ''}" data-ctx="${k}" role="menuitem"><svg viewBox="0 0 24 24" aria-hidden="true">${ctxIcon(it.ic)}</svg><span>${esc(it.label)}</span>${it.key ? `<kbd>${esc(it.key)}</kbd>` : ''}</button>`).join('');
  m._items = items;
  m.hidden = false;
  const F = frameRect(), r = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(x - F.left, F.width - r.width - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(y - F.top, F.height - r.height - 8)) + 'px';
  const first = m.querySelector('.ctx-item'); if (first) first.focus();
}
function hideCtx() { $('#ctxMenu').hidden = true; }
function rowMenu(i) {
  const it = S.items[i]; if (!it) return null;
  const snoozedView = S.folder === 'SNOOZED';
  const openFirst = (fn) => async () => { if (S.sel !== i) await select(i); fn(); };
  const items = [
    { label: 'Open', ic: 'open', run: () => select(i) },
    '-',
    { label: 'Reply', ic: 'reply', key: 'R', run: openFirst(() => openCompose('reply')) },
    { label: 'Reply all', ic: 'replyAll', key: 'A', run: openFirst(() => openCompose('replyAll')) },
    { label: 'Forward', ic: 'forward', key: 'F', run: openFirst(() => openCompose('forward')) },
    '-',
    { label: it.unread ? 'Mark as read' : 'Mark as unread', ic: it.unread ? 'read' : 'mail', key: 'U', run: () => toggleRead(i) },
    { label: it.starred ? 'Remove star' : 'Star', ic: 'star', key: 'S', run: () => starAt(i) },
    snoozedView ? { label: 'Unsnooze now', ic: 'snooze', run: () => unsnooze(i) }
      : { label: 'Snooze…', ic: 'snooze', key: 'B', run: () => { const row = $(`#list .row[data-i="${i}"]`); openSnoozeMenu(i, row || $('#snoozeBtn')); } }
  ];
  if (outOfInbox(it) && S.folder !== 'SENT' && S.folder !== 'DRAFT') items.push({ label: 'Move to Inbox', ic: 'toInbox', key: 'I', run: () => moveToInbox(i) });
  else if (!snoozedView && (it.labelIds || ['INBOX']).includes('INBOX')) items.push({ label: 'Archive', ic: 'archive', key: 'E', run: () => archive('Archived', i) });
  const sender = it.fromEmail || '';
  items.push('-');
  if (sender) {
    items.push({ label: `Find all from ${it.from || sender}`.slice(0, 48), ic: 'search', run: () => searchFor(`from:${sender}`) });
    items.push({ label: 'Copy sender address', ic: 'copy', run: () => copyText(sender) });
  }
  if (S.folder !== 'TRASH') items.push('-', { label: 'Delete', ic: 'trash', key: '#', danger: true, run: () => trash(i) });
  return items.filter((x, k, a) => !(x === '-' && (k === 0 || a[k - 1] === '-' || k === a.length - 1)));
}
function readerMenu() {
  if (!S.thread) return null;
  return [
    { label: 'Reply', ic: 'reply', key: 'R', run: () => openCompose('reply') },
    { label: 'Reply all', ic: 'replyAll', key: 'A', run: () => openCompose('replyAll') },
    { label: 'Forward', ic: 'forward', key: 'F', run: () => openCompose('forward') },
    '-',
    { label: 'Bigger text', ic: 'zoom', key: 'Ctrl +', run: () => stepZoom(1) },
    { label: 'Smaller text', ic: 'zoom', key: 'Ctrl −', run: () => stepZoom(-1) },
    { label: 'Normal text size', ic: 'zoom', key: 'Ctrl 0', run: () => stepZoom(0) },
    '-',
    { label: 'Copy subject', ic: 'copy', run: () => copyText(S.thread.messages[0].subject || '') }
  ];
}
// ---------- account names and icons ----------
let aeId = null, aeIcon = '';
function aeRefresh() {
  const name = $('#aeName').value.trim();
  const fake = { name, icon: aeIcon };
  const c = accColor(aeId);
  $('#aePreview').innerHTML = fake.icon && ICONS[fake.icon]
    ? `<span class="avatar lg has-ic" style="--c:${c}">${icon(fake.icon)}</span>`
    : `<span class="avatar lg" style="--c:${c}">${esc(initial(name || accEmail(aeId)))}</span>`;
  $('#aeTitle').textContent = name || 'Name this account';
  $$('#aeIcons button').forEach((b) => b.classList.toggle('on', b.dataset.i === aeIcon));
  $$('#aeQuick button').forEach((b) => b.classList.toggle('on', b.dataset.n === name));
}
function openAccountEdit(id) {
  if (!accById(id)) return;
  aeId = id;
  const m = accMeta(id);
  aeIcon = m.icon || '';
  $('#aeEmail').textContent = accEmail(id);
  $('#aeName').value = m.name || '';
  $('#aeNoTabs').checked = accNoTabs(id);
  $('#aeIcons').innerHTML = ACC_ICON_CHOICES.map((i) =>
    `<button type="button" data-i="${i}" title="${i ? i[0].toUpperCase() + i.slice(1) : 'First letter'}">${i ? icon(i) : `<b>${esc(initial(accEmail(id)).toUpperCase())}</b>`}</button>`).join('');
  aeRefresh();
  $('#settings').hidden = true;
  $('#acctEditWrap').hidden = false;
  setTimeout(() => $('#aeName').focus(), 30);
}
function closeAccountEdit() { $('#acctEditWrap').hidden = true; aeId = null; }
async function saveAccountEdit() {
  if (!aeId) return;
  const meta = { ...(S.settings.accountMeta || {}) };
  const name = $('#aeName').value.trim().slice(0, 24);
  const noTabs = $('#aeNoTabs').checked;
  const tabsChanged = noTabs !== accNoTabs(aeId);
  // Remember the tabs choice only when it differs from the default for this kind of account.
  const custom = noTabs !== tabsOffByDefault(accEmail(aeId));
  if (name || aeIcon || custom) meta[aeId] = { name, icon: aeIcon, ...(custom ? { noTabs } : {}) }; else delete meta[aeId];
  await saveSettings({ accountMeta: meta });
  closeAccountEdit();
  renderAccounts(); renderList(); if (S.thread) renderThread();
  if (tabsChanged) loadList({ keepSelection: true });
  toast(name ? `Renamed to ${name}` : 'Account updated');
}
function bindAccountEdit() {
  $('#aeName').addEventListener('input', aeRefresh);
  $('#aeQuick').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('#aeName').value = b.dataset.n; aeIcon = b.dataset.i; aeRefresh();
  });
  $('#aeIcons').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    aeIcon = b.dataset.i; aeRefresh();
  });
  $('#aeReset').addEventListener('click', () => { $('#aeName').value = ''; aeIcon = ''; aeRefresh(); });
  $('#aeCancel').addEventListener('click', closeAccountEdit);
  $('#acctEdit').addEventListener('submit', (e) => { e.preventDefault(); saveAccountEdit(); });
  $('#acctEditWrap').addEventListener('mousedown', (e) => { if (e.target.id === 'acctEditWrap') closeAccountEdit(); });
}

// ---------- icon-only sidebar ----------
const narrowMq = window.matchMedia('(max-width: 1100px)');
function applySideMini() {
  const mini = !!S.settings.sideMini || narrowMq.matches;
  document.body.classList.toggle('side-mini', mini);
  const t = $('#sideToggle');
  t.title = mini ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)';
  t.classList.toggle('on', mini);
  t.disabled = narrowMq.matches;
}
async function toggleSideMini() {
  if (narrowMq.matches) return;
  await saveSettings({ sideMini: !S.settings.sideMini });
  applySideMini();
}
narrowMq.addEventListener('change', applySideMini);

function accountMenu(id) {
  const a = accById(id); if (!a) return null;
  return [
    { label: 'Show only this account', ic: 'user', run: () => selectView(id) },
    { label: 'Show all inboxes', ic: 'layers', run: () => selectView('all') },
    { label: 'Rename and change icon…', ic: 'pencil', run: () => openAccountEdit(id) },
    { label: 'Copy address', ic: 'copy', run: () => copyText(a.email) },
    '-',
    { label: 'Sign out of this account', ic: 'logout', danger: true, run: () => removeAccount(id) }
  ];
}
async function starAt(i) {
  const it = S.items[i]; if (!it) return;
  if (S.sel === i && S.thread) return toggleStar();
  const on = !it.starred;
  it.starred = on; renderList();
  try {
    if (on) { const t = await fetchThread(it); await call('modify', it.account, t.messages[t.messages.length - 1].id, ['STARRED'], []); }
    else await call('modifyThread', it.account, it.threadId, [], ['STARRED']);
    S.threads.delete(tkey(it));
    toast(on ? 'Starred' : 'Star removed');
  } catch (e) { it.starred = !on; renderList(); toast(e.message); }
}
function copyText(s) { navigator.clipboard.writeText(s).then(() => toast('Copied')).catch(() => toast("Couldn't copy")); }
function searchFor(q) { if (S.zen) exitZen(); $('#search').value = q; S.search = q; loadList(); }

// ---------- first-run tour + shortcuts sheet ----------
const TOUR = [
  { el: '#folders', title: 'Your folders', text: 'Inbox, Starred, Snoozed and the rest. Anything you archive goes to Archived, and you can bring it back from there any time.' },
  { el: '#accounts', title: 'Your accounts', text: 'All inboxes shows every Gmail account together. Click one account to see only its mail, or right-click it for more. Ctrl + 1, 2, 3… switches quickly.' },
  { el: '.list-panel', title: 'Your emails', text: 'Hover an email for quick buttons (archive, snooze, delete). Right-click it for everything else. Drag the gap beside this panel to make it wider.' },
  { el: '#reader', title: 'Reading', text: 'The email opens here. Use − / + at the top (or Ctrl + scroll) to change the text size. The bar at the bottom has reply, snooze, star, archive and delete.' },
  { el: '#zenBtn', title: 'Focus mode', text: 'Shows your unread mail one email at a time, full screen. Archive it, snooze it, reply, or press J to keep it and see the next. Good for clearing a busy inbox.' },
  { el: '#paletteHint', title: 'Search or do anything', text: 'Press Ctrl + K and type: a folder, an account, an action like “compose”, or any words to search your mail.' },
  { el: '#helpBtn', title: 'You’re set', text: 'Press ? any time to see every keyboard shortcut or replay this tour.' }
];
let tourIdx = -1;
function startTour() {
  closePalette(); $('#helpWrap').hidden = true; $('#settings').hidden = true;
  if (S.zen) exitZen();
  tourIdx = 0; $('#tour').hidden = false; showTourStep();
}
function showTourStep() {
  const st = TOUR[tourIdx], el = $(st.el);
  const F = frameRect();
  const r = el && el.offsetParent !== null ? relRect(el) : { left: F.width / 2 - 100, top: F.height / 2 - 60, width: 200, height: 120, right: F.width / 2 + 100, bottom: F.height / 2 + 60 };
  const pad = 6, spot = $('#tourSpot');
  Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  $('#tourStep').textContent = `${tourIdx + 1} of ${TOUR.length}`;
  $('#tourTitle').textContent = st.title;
  $('#tourText').textContent = st.text;
  $('#tourBack').hidden = tourIdx === 0;
  $('#tourNext').textContent = tourIdx === TOUR.length - 1 ? 'Done' : 'Next';
  const card = $('#tourCard'), cw = 340, ch = card.offsetHeight || 200;
  // Beside the highlighted area if there is room, otherwise below or above it.
  let x, y;
  if (r.right + 20 + cw < F.width) { x = r.right + 20; y = r.top; }
  else if (r.left - 20 - cw > 0) { x = r.left - 20 - cw; y = r.top; }
  else { x = r.left + r.width / 2 - cw / 2; y = r.bottom + 20 + ch < F.height ? r.bottom + 20 : r.top - 20 - ch; }
  card.style.left = Math.max(12, Math.min(F.width - cw - 12, x)) + 'px';
  card.style.top = Math.max(56, Math.min(F.height - ch - 12, y)) + 'px';
  $('#tourNext').focus();
}
function endTour() {
  tourIdx = -1; $('#tour').hidden = true;
  if (!S.settings.tourDone) saveSettings({ tourDone: true });
}
const HELP = [
  ['Getting around', [['Next / previous email', 'J', 'K'], ['Search your mail', '/'], ['Filter the list', 'Shift', 'F'], ['Search or jump to anything', 'Ctrl', 'K'], ['Switch account', 'Ctrl', '1–9'], ['Collapse / expand sidebar', 'Ctrl', 'B'], ['This sheet', '?']]],
  ['Reading and writing', [['Reply', 'R'], ['Reply all', 'A'], ['Forward', 'F'], ['New message', 'C'], ['Bigger / smaller text', 'Ctrl', '+ / −'], ['Send (in a message)', 'Ctrl', 'Enter']]],
  ['Tidying up', [['Archive', 'E'], ['Move back to Inbox', 'I'], ['Snooze', 'B'], ['Star', 'S'], ['Mark unread', 'U'], ['Delete', '#']]],
  ['Focus mode', [['Start or stop', 'Z'], ['Keep it, show the next', 'J'], ['Leave', 'Esc']]]
];
function openHelp() {
  closePalette();
  $('#helpGrid').innerHTML = HELP.map(([g, rows]) => `<h4>${esc(g)}</h4>` + rows.map(([label, ...keys]) =>
    `<div class="help-row"><span>${esc(label)}</span><span>${keys.map((k) => `<kbd>${esc(k)}</kbd>`).join('')}</span></div>`).join('')).join('');
  $('#helpWrap').hidden = false;
  $('#helpClose').focus();
}

// ---------- events ----------
function bind() {
  bindWindow();
  bindSplits();

  $('#helpBtn').addEventListener('click', openHelp);
  $('#helpClose').addEventListener('click', () => { $('#helpWrap').hidden = true; });
  $('#helpWrap').addEventListener('click', (e) => { if (!e.target.closest('.help-sheet')) $('#helpWrap').hidden = true; });
  $('#helpTour').addEventListener('click', () => { $('#helpWrap').hidden = true; startTour(); });
  $('#tourNext').addEventListener('click', () => { if (tourIdx >= TOUR.length - 1) endTour(); else { tourIdx += 1; showTourStep(); } });
  $('#tourBack').addEventListener('click', () => { if (tourIdx > 0) { tourIdx -= 1; showTourStep(); } });
  $('#tourSkip').addEventListener('click', endTour);
  window.addEventListener('resize', () => { if (tourIdx >= 0) showTourStep(); hideCtx(); });

  // Right-click: our own menu on emails, the reader and accounts; Pane's native menu handles text and links.
  document.addEventListener('contextmenu', (e) => {
    hideCtx();
    const t = e.target;
    if (t.closest('input, textarea, select, a, [contenteditable]')) return;
    if (window.getSelection && String(window.getSelection()).trim()) return;
    const row = t.closest('#list .row');
    const acc = t.closest('[data-view]');
    let items = null, head = '';
    if (row) { const it = S.items[+row.dataset.i]; items = rowMenu(+row.dataset.i); head = it ? (it.subject || it.from || '') : ''; }
    else if (acc && acc.dataset.view !== 'all') { items = accountMenu(acc.dataset.view); head = accEmail(acc.dataset.view); }
    else if (t.closest('#reader') && !t.closest('#dock')) items = readerMenu();
    if (!items) { e.preventDefault(); return; }
    e.preventDefault();
    showCtx(e.clientX, e.clientY, head, items);
  });
  $('#ctxMenu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ctx]'); if (!b) return;
    const item = $('#ctxMenu')._items[+b.dataset.ctx];
    hideCtx();
    if (item && item.run) item.run();
  });
  $('#ctxMenu').addEventListener('keydown', (e) => {
    const opts = $$('#ctxMenu .ctx-item'), i = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (opts[i + 1] || opts[0]).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (opts[i - 1] || opts[opts.length - 1]).focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideCtx(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!$('#ctxMenu').hidden && !e.target.closest('#ctxMenu')) hideCtx(); }, true);
  $('#list').addEventListener('scroll', hideCtx, { passive: true });
  $('#thread').addEventListener('scroll', hideCtx, { passive: true });
  window.glass.onCtxSearch((q) => searchFor(q));

  // Text size: the − / + pill, Ctrl + scroll over the reader, Ctrl + / − / 0.
  $('#thread').addEventListener('click', (e) => { const z = e.target.closest('[data-zoom]'); if (z) stepZoom(+z.dataset.zoom); });
  document.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    if (e.target.closest && e.target.closest('#reader')) stepZoom(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });

  document.addEventListener('click', (e) => {
    const t = e.target;
    const ext = t.closest('[data-ext]');
    if (ext) { e.preventDefault(); window.glass.openExternal(ext.dataset.ext); return; }
    const pi = t.closest('[data-pi]');
    if (pi) { runPalette(+pi.dataset.pi); return; }
    if (t.closest('#paletteWrap') && !t.closest('.palette')) { closePalette(); return; }
    const sn = t.closest('[data-snooze]');
    if (sn) { doSnooze(+sn.dataset.snooze); return; }
    if (!$('#snoozeMenu').hidden && !t.closest('#snoozeMenu') && !t.closest('#snoozeBtn') && !t.closest('[data-quick=snooze]')) $('#snoozeMenu').hidden = true;
    const cp = t.closest('[data-copy]');
    if (cp) {
      navigator.clipboard.writeText(cp.dataset.copy).then(() => {
        toast(`Copied ${cp.dataset.copy}`);
        cp.classList.add('done');
        setTimeout(() => cp.classList.remove('done'), 1500);
      }).catch(() => toast("Couldn't copy"));
      return;
    }
    const qk = t.closest('[data-quick]');
    if (qk) { quick(qk.dataset.quick, +qk.closest('.row').dataset.i, qk); return; }
    const settings = $('#settings');
    if (!settings.hidden && !t.closest('#settings') && !t.closest('#settingsBtn')) settings.hidden = true;

    const view = t.closest('[data-view]');
    if (view) { selectView(view.dataset.view); return; }
    const action = t.closest('[data-action]');
    if (action) {
      if (action.dataset.action === 'add-account') addAccountFlow();
      if (action.dataset.action === 'zen-exit') exitZen();
      return;
    }
    const re = t.closest('[data-reauth]');
    if (re) { addAccountFlow(); return; }
    const rm = t.closest('[data-remove]');
    if (rm) { removeAccount(rm.dataset.remove); return; }
    const ed = t.closest('[data-edit-acct]');
    if (ed) { openAccountEdit(ed.dataset.editAcct); return; }
    const f = t.closest('[data-folder]');
    if (f) { if (S.zen) exitZen(); selectFolder(f.dataset.folder, f.dataset.name); return; }
    const row = t.closest('#list .row');
    if (row) { select(+row.dataset.i); return; }
    if (t.closest('#moreBtn')) { loadList({ append: true, keepSelection: true }); return; }
    const exp = t.closest('[data-expand]');
    if (exp) { S.thread.messages[+exp.dataset.expand].expanded = true; renderThread(); return; }
    const img = t.closest('[data-images]');
    if (img) { S.remoteOk.add(S.thread.messages[+img.dataset.images].id); renderThread(); return; }
    const trust = t.closest('[data-trust]');
    if (trust) {
      const who = senderKey(S.thread.messages[+trust.dataset.trust].fromEmail);
      saveSettings({ trustedSenders: [...new Set([...(S.settings.trustedSenders || []), who])] }).then(() => { renderThread(); toast(`Images from ${who} will always show`); });
      return;
    }
    const pv = t.closest('[data-preview]');
    if (pv) { previewAttachment(+pv.dataset.msg, +pv.dataset.preview); return; }
    const att = t.closest('[data-att]');
    if (att) { saveAttachment(+att.dataset.msg, +att.dataset.att); return; }
    const un = t.closest('[data-unsub]');
    if (un) { unsubscribe(un); return; }
  });

  // Hovering a row starts loading that conversation, so the click opens it instantly.
  let hoverTimer;
  $('#list').addEventListener('mouseover', (e) => {
    const row = e.target.closest('.row'); if (!row) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => { const it = S.items[+row.dataset.i]; if (it && !it.until) fetchThread(it).catch(() => {}); }, 120);
  });

  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    S.category = b.dataset.cat;
    $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
    loadList();
  });

  let searchTimer;
  $('#search').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { S.search = e.target.value.trim(); loadList(); }, 350);
  });
  $('#search').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.target.value = ''; S.search = ''; loadList(); e.target.blur(); }
    if (e.key === 'Enter') { clearTimeout(searchTimer); S.search = e.target.value.trim(); loadList(); }
  });

  $('#refreshBtn').addEventListener('click', refreshAll);
  $('#filterBtn').addEventListener('click', () => toggleFilters());
  $('#filters').addEventListener('click', (e) => { const b = e.target.closest('[data-filter]'); if (b) setFilter(b.dataset.filter); });
  $('#list').addEventListener('click', (e) => { if (e.target.closest('[data-clearfilter]')) setFilter(''); });
  $('#composeBtn').addEventListener('click', () => openCompose('new'));
  $('#replyBtn').addEventListener('click', () => openCompose('reply'));
  $('#replyAllBtn').addEventListener('click', () => openCompose('replyAll'));
  $('#forwardBtn').addEventListener('click', () => openCompose('forward'));
  $('#archiveBtn').addEventListener('click', () => archive());
  $('#trashBtn').addEventListener('click', () => trash());
  $('#inboxBtn').addEventListener('click', () => moveToInbox());
  $('#moveAllBtn').addEventListener('click', moveAllToInbox);

  // Sender logos: keep only proper ones (unknown sites come back as a tiny 16px globe).
  document.addEventListener('load', (e) => {
    const im = e.target;
    if (im.tagName !== 'IMG' || !im.dataset.dom) return;
    const ok = im.naturalWidth >= 32;
    logoState.set(im.dataset.dom, ok ? 'ok' : 'bad');
    if (ok) im.classList.add('ok'); else im.remove();
  }, true);
  document.addEventListener('error', (e) => {
    const im = e.target;
    if (im.tagName === 'IMG' && im.dataset.dom) { logoState.set(im.dataset.dom, 'bad'); im.remove(); }
  }, true);
  $('#starBtn').addEventListener('click', toggleStar);
  $('#unreadBtn').addEventListener('click', markUnread);
  $('#snoozeBtn').addEventListener('click', () => ($('#snoozeMenu').hidden ? openSnoozeMenu() : ($('#snoozeMenu').hidden = true)));
  $('#snoozeCustom').addEventListener('submit', (e) => { e.preventDefault(); doSnooze(new Date($('#snoozeAt').value).getTime()); });
  $('#zenBtn').addEventListener('click', enterZen);
  $('#zenExit').addEventListener('click', exitZen);
  $('#paletteHint').addEventListener('click', openPalette);

  $('#paletteInput').addEventListener('input', () => { S.palette.sel = 0; renderPalette(); });
  $('#paletteInput').addEventListener('keydown', (e) => {
    const P = S.palette;
    if (e.key === 'ArrowDown') { e.preventDefault(); P.sel = Math.min(P.sel + 1, P.items.length - 1); renderPalette(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); P.sel = Math.max(P.sel - 1, 0); renderPalette(); }
    else if (e.key === 'Enter') { e.preventDefault(); runPalette(P.sel); }
    else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
  });

  $('#compose').addEventListener('submit', (e) => { e.preventDefault(); sendCompose(); });
  $('#composeClose').addEventListener('click', () => closeCompose());
  $('#discardBtn').addEventListener('click', () => closeCompose(true));
  $('#ccToggle').addEventListener('click', () => { $('#ccRow').hidden = false; $('#cCc').focus(); });
  $('#compose').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); sendCompose(); }
    if (e.key === 'Escape') { e.preventDefault(); closeCompose(); }
  });

  $('#settingsBtn').addEventListener('click', () => ($('#settings').hidden ? openSettings() : ($('#settings').hidden = true)));
  $('#addAccountBtn').addEventListener('click', addAccountFlow);
  $('#wallChips').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) saveSettings({ wallpaper: b.dataset.w }); });
  $('#optDarken').addEventListener('change', async (e) => { await saveSettings({ darkenEmails: e.target.checked }); renderThread(); });
  $('#optImages').addEventListener('change', async (e) => { await saveSettings({ loadRemoteImages: e.target.checked }); renderThread(); });
  $('#optNotify').addEventListener('change', (e) => saveSettings({ notifications: e.target.checked }));
  $('#optLogos').addEventListener('change', async (e) => { await saveSettings({ senderLogos: e.target.checked }); renderList(); renderThread(); });
  $('#optAutoHide').addEventListener('change', async (e) => { await saveSettings({ autoHideReader: e.target.checked }); updateReaderVisibility(); });
  $('#closeReader').addEventListener('click', closeReader);
  $('#sideToggle').addEventListener('click', toggleSideMini);
  bindAccountEdit();
  bindPdf();
  bindFrom();
  $('#optTray').addEventListener('change', (e) => saveSettings({ closeToTray: e.target.checked }));
  $('#optStartup').addEventListener('change', (e) => saveSettings({ startWithWindows: e.target.checked }));
  bindUpdates();
  $('#exitDemoBtn').addEventListener('click', async () => {
    await call('stopDemo');
    const st = await call('state');
    S.demo = false; S.accounts = st.accounts; S.threads.clear(); S.labels = {}; lastBadge = -1;
    $('#settings').hidden = true;
    if (S.accounts.length) showApp(); else { updateBadge(); showSetup(); }
  });

  // Runs a sign-in action with a busy label on its button and shows any error under the forms.
  async function attempt(btn, busyText, fn) {
    const err = $('#setupError');
    err.hidden = true;
    const label = btn.textContent;
    $$('#setup button').forEach((b) => { b.disabled = true; });
    btn.textContent = busyText;
    try {
      S.accounts = await fn();
      S.demo = false;
      S.threads.clear();
      showApp();
    } catch (ex) {
      err.textContent = ex.message;
      err.hidden = false;
    } finally {
      $$('#setup button').forEach((b) => { b.disabled = false; });
      btn.textContent = label;
    }
  }
  $('#googleBtn').addEventListener('click', () =>
    attempt($('#googleBtn'), 'Waiting for Google in your browser…', () => call('addAccount')));
  $('#demoBtn').addEventListener('click', async () => {
    S.accounts = await call('startDemo');
    S.demo = true; S.view = 'all'; S.threads.clear();
    showApp();
  });
  $('#setupCancel').addEventListener('click', showApp);

  window.glass.onNewMail(() => {
    S.threads.clear();
    loadLabels();
    if ((S.folder === 'INBOX' || S.folder === 'SNOOZED') && !S.search && !S.zen) loadList({ keepSelection: true, silent: true });
  });

  document.addEventListener('keydown', (e) => {
    const k = e.key;
    if (tourIdx >= 0) {
      if (k === 'Escape') endTour();
      else if (k === 'ArrowRight' || k === 'Enter') { e.preventDefault(); $('#tourNext').click(); }
      else if (k === 'ArrowLeft') $('#tourBack').click();
      return;
    }
    if (!$('#helpWrap').hidden) { if (k === 'Escape' || k === '?') { e.preventDefault(); $('#helpWrap').hidden = true; } return; }
    if (!$('#acctEditWrap').hidden) { if (k === 'Escape') { e.preventDefault(); closeAccountEdit(); } return; }
    if (!$('#pdfWrap').hidden) {
      if (k === 'Escape') { e.preventDefault(); closePdf(); }
      else if (e.ctrlKey && (k === '=' || k === '+')) { e.preventDefault(); zoomPdf(1); }
      else if (e.ctrlKey && (k === '-' || k === '_')) { e.preventDefault(); zoomPdf(-1); }
      else if (e.ctrlKey && k === '0') { e.preventDefault(); zoomPdf(0); }
      return;
    }
    if (e.ctrlKey && k.toLowerCase() === 'b') { e.preventDefault(); toggleSideMini(); return; }
    if (!$('#ctxMenu').hidden && k === 'Escape') { hideCtx(); return; }
    if (e.ctrlKey && k.toLowerCase() === 'k') { e.preventDefault(); $('#paletteWrap').hidden ? openPalette() : closePalette(); return; }
    if (e.ctrlKey && (k === '=' || k === '+')) { e.preventDefault(); stepZoom(1); return; }
    if (e.ctrlKey && (k === '-' || k === '_')) { e.preventDefault(); stepZoom(-1); return; }
    if (e.ctrlKey && k === '0') { e.preventDefault(); stepZoom(0); return; }
    if (!$('#paletteWrap').hidden || $('#app').hidden || !$('#composeWrap').hidden) return;
    if (!$('#snoozeMenu').hidden) {
      const opts = $$('#snoozeMenu .snooze-opt'), i = opts.indexOf(document.activeElement);
      if (k === 'Escape') { $('#snoozeMenu').hidden = true; }
      else if (k === 'ArrowDown') { e.preventDefault(); (opts[i + 1] || opts[0]).focus(); }
      else if (k === 'ArrowUp') { e.preventDefault(); (opts[i - 1] || opts[opts.length - 1]).focus(); }
      return;
    }
    if (e.ctrlKey && /^[1-9]$/.test(k)) {
      e.preventDefault();
      const n = +k;
      if (n === 1) selectView('all'); else if (S.accounts[n - 2]) selectView(S.accounts[n - 2].id);
      return;
    }
    const typing = e.target && e.target.closest && e.target.closest('input, textarea, select');
    if (typing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (k === 'Escape') {
      if (S.zen) exitZen();
      else if (!$('#settings').hidden) $('#settings').hidden = true;
      else if (!$('#snoozeMenu').hidden) $('#snoozeMenu').hidden = true;
      else closeReader();
      return;
    }
    if (k === 'z') { e.preventDefault(); S.zen ? exitZen() : enterZen(); return; }
    if (S.zen) {
      if (k === 'j' || k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); zenSkip(); return; }
    } else {
      if (k === 'j' || k === 'ArrowDown') { e.preventDefault(); select(Math.min(S.sel + 1, S.items.length - 1)); return; }
      if (k === 'k' || k === 'ArrowUp') { e.preventDefault(); select(Math.max(S.sel - 1, 0)); return; }
    }
    if (k === '?') { e.preventDefault(); openHelp(); return; }
    if (k === 'c') { e.preventDefault(); openCompose('new'); return; }
    if (k === '/') { e.preventDefault(); $('#search').focus(); return; }
    if (k === 'F') { e.preventDefault(); toggleFilters(); return; }
    if (!S.thread) return;
    if (k === 'r') { e.preventDefault(); openCompose('reply'); }
    else if (k === 'a') { e.preventDefault(); openCompose('replyAll'); }
    else if (k === 'f') { e.preventDefault(); openCompose('forward'); }
    else if (k === 'e') archive();
    else if (k === 'i') { const it = cur(); if (it && outOfInbox(it)) moveToInbox(); }
    else if (k === 'b') { e.preventDefault(); openSnoozeMenu(); }
    else if (k === '#' || k === 'Delete') trash();
    else if (k === 's') toggleStar();
    else if (k === 'u' && !S.zen) markUnread();
  });
}

// ---------- start ----------
(async function init() {
  bind();
  const st = await call('state');
  S.settings = st.settings;
  S.demo = st.demo;
  S.accounts = st.accounts;
  // A copy built from source has no Google sign-in; it can still show sample mail.
  $('#googleBlock').hidden = !st.hasBuiltInKey;
  $('#noKeyNote').hidden = st.hasBuiltInKey;
  applyWallpaper(S.settings.wallpaper);
  applyLayout();
  applySideMini();
  if (st.signedIn && S.accounts.length) showApp(); else showSetup();
  updateBadge();
})();
