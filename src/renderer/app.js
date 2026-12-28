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
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>',
  unmute: '<path d="M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 010 8"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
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
  { id: 'SCHEDULED', name: 'Scheduled', icon: 'clock', count: 'SCHEDULED' },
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
  scheduledN: 0,
  schedOpen: null,       // the scheduled email shown in the reader
  picked: new Set(),     // conversations ticked for bulk actions ("account|threadId")
  pickAnchor: -1,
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
// Accent colour and glass strength tint the glass surfaces, selected states, toggles and unread dots.
const ACCENTS = [['Blue', '#6ea8ff'], ['Violet', '#a493ff'], ['Rose', '#ff7aa8'], ['Amber', '#ffb35c'], ['Green', '#5fd08f'], ['Teal', '#4fd1c5']];
const FONTS = {
  system: '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif',
  serif: 'Georgia, "Cambria", "Times New Roman", serif',
  mono: '"Cascadia Mono", Consolas, "Courier New", monospace'
};
function applyLook() {
  const st = document.documentElement.style;
  st.setProperty('--font', FONTS[S.settings.font] || FONTS.system);
  document.body.classList.toggle('privacy', !!S.settings.privacy);
  const size = [90, 100, 112, 125].includes(Number(S.settings.uiSize)) ? Number(S.settings.uiSize) : 100;
  try { if (window.glass.setZoom && Math.round(window.glass.getZoom() * 100) !== size) window.glass.setZoom(size / 100); } catch {}
  $$('#fontChoices button').forEach((b) => b.classList.toggle('on', b.dataset.font === (S.settings.font || 'system')));
  $$('#sizeChoices button').forEach((b) => b.classList.toggle('on', Number(b.dataset.size) === size));
  const pv = $('#optPrivacy'); if (pv) pv.checked = !!S.settings.privacy;
  const g = Math.max(0, Math.min(100, Number(S.settings.glass ?? 50)));
  const hex = /^#[0-9a-f]{6}$/i.test(S.settings.accent || '') ? S.settings.accent : '';
  const strong = (0.06 + g * 0.0012).toFixed(3);
  st.setProperty('--glass', `rgba(255,255,255,${(0.015 + g * 0.001).toFixed(3)})`);
  st.setProperty('--blur', `${Math.round(10 + g * 0.6)}px`);
  if (hex) {
    st.setProperty('--glass-strong', `color-mix(in srgb, ${hex} 26%, rgba(255,255,255,${strong}))`);
    st.setProperty('--accent-on', hex);
    st.setProperty('--accent-link', `color-mix(in srgb, ${hex} 55%, #fff)`);
  } else {
    st.setProperty('--glass-strong', `rgba(255,255,255,${strong})`);
    st.removeProperty('--accent-on'); st.removeProperty('--accent-link');
  }
  const box = $('#accents');
  if (!box) return;
  if (!box.children.length) {
    box.innerHTML = '<button class="none" data-accent="" title="Default silver" aria-label="Default silver"></button>'
      + ACCENTS.map(([n, c]) => `<button data-accent="${c}" title="${n}" aria-label="${n}" style="--sw:${c}"></button>`).join('')
      + '<button type="button" id="accentCustom" class="accent-custom" title="Pick any colour" aria-label="Custom colour" aria-haspopup="dialog"></button>';
  }
  const preset = ACCENTS.some(([, c]) => c.toLowerCase() === hex.toLowerCase());
  $$('#accents button[data-accent]').forEach((b) => b.classList.toggle('on', b.dataset.accent.toLowerCase() === hex.toLowerCase()));
  const custom = $('#accentCustom');
  custom.classList.toggle('on', !!hex && !preset);
  if (hex && !preset) custom.style.setProperty('--custom', hex);
}

// Pane's own colour picker (the built-in one is a white box that clashes with the glass).
const hsvToHex = (h, s, v) => {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return '#' + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
};
const hexToHsv = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return [215, 0.57, 1];
  const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx ? d / mx : 0, mx];
};
function closeAccentPop() { const p = $('#accentPop'); if (p) p.remove(); }
function openAccentPop(anchor) {
  if ($('#accentPop')) { closeAccentPop(); return; }
  let [h, s, v] = hexToHsv(S.settings.accent || '#6ea8ff');
  const pop = document.createElement('div');
  pop.id = 'accentPop'; pop.className = 'accent-pop glass';
  pop.innerHTML = '<div class="ap-sv" id="apSv"><i id="apDot"></i></div><div class="ap-hue" id="apHue"><i id="apHueDot"></i></div>'
    + '<div class="ap-row"><span class="ap-prev" id="apPrev"></span><input id="apHex" spellcheck="false" maxlength="7" aria-label="Hex colour"><button type="button" class="btn" id="apDone">Done</button></div>';
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(r.left - 100, innerWidth - 248)) + 'px';
  pop.style.top = Math.max(8, Math.min(r.bottom + 8, innerHeight - 250)) + 'px';
  const paint = () => {
    const hex = hsvToHex(h, s, v);
    $('#apSv').style.background = `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${h},100%,50%))`;
    $('#apDot').style.cssText = `left:${s * 100}%;top:${(1 - v) * 100}%;background:${hex}`;
    $('#apHueDot').style.left = (h / 360 * 100) + '%';
    $('#apPrev').style.background = hex;
    if (document.activeElement !== $('#apHex')) $('#apHex').value = hex;
    return hex;
  };
  const live = () => { const hex = paint(); S.settings.accent = hex; applyLook(); return hex; };
  const drag = (el, fn) => {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const go = (ev) => { const b = el.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (ev.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (ev.clientY - b.top) / b.height))); live(); };
      go(e);
      const up = () => { el.removeEventListener('pointermove', go); el.removeEventListener('pointerup', up); saveSettings({ accent: hsvToHex(h, s, v) }); };
      el.addEventListener('pointermove', go); el.addEventListener('pointerup', up);
    });
  };
  drag($('#apSv'), (x, y) => { s = x; v = 1 - y; });
  drag($('#apHue'), (x) => { h = x * 360; });
  $('#apHex').addEventListener('input', (e) => {
    const t = e.target.value.trim(); const m = /^#?[0-9a-f]{6}$/i.test(t);
    if (m) { [h, s, v] = hexToHsv(t); live(); saveSettings({ accent: hsvToHex(h, s, v) }); }
  });
  $('#apDone').addEventListener('click', closeAccentPop);
  paint();
}
// The sidebar never needs scrolling: when it doesn't fit, rows and gaps tighten step by step.
let fitQueued = false;
function fitSidebar() {
  fitQueued = false;
  const sb = $('.sidebar'), lab = $('#labels'); if (!sb || !lab) return;
  const cl = document.body.classList; cl.remove('fit1', 'fit2');
  const over = () => sb.scrollHeight > sb.clientHeight + 1 || lab.scrollHeight > lab.clientHeight + 1;
  if (over()) { cl.add('fit1'); if (over()) cl.add('fit2'); }
}
function queueFit() { if (!fitQueued) { fitQueued = true; requestAnimationFrame(fitSidebar); } }
function initSidebarFit() {
  const sb = $('.sidebar'); if (!sb) return;
  new ResizeObserver(queueFit).observe(sb);
  const mo = new MutationObserver(queueFit);
  ['#accounts', '#folders', '#labels', '#labelsHeading'].forEach((s) => { const n = $(s); if (n) mo.observe(n, { childList: true, attributes: true, attributeFilter: ['hidden'] }); });
  queueFit();
}
async function saveSettings(patch) {
  S.settings = await call('setSettings', patch);
  applyWallpaper(S.settings.wallpaper);
  applyLook();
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
  if (!S.helloDone) { S.helloDone = true; playHello(); }
  // First time in: a short tour of where things are.
  if (!S.settings.tourDone && tourIdx < 0) setTimeout(() => { if ($('#app').hidden === false && tourIdx < 0) startTour(); }, 700);
  if (!S.demo && S.accounts.some((a) => !a.email)) {
    try { S.accounts = await call('fillAccounts'); renderAccounts(); } catch {}
  }
}

// ---------- opening greeting ----------
let helloTimers = [];
const helloWord = () => { const h = new Date().getHours(); return h < 5 ? 'Hello' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Hello'; };
// "UDAY PARTAP SINGH 2524230" on a college mail account becomes "Uday".
const firstName = (full) => {
  const w = String(full || '').replace(/,.*$/, '').trim().split(/\s+/).find((x) => /[a-z]/i.test(x)) || '';
  return w.length > 1 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w;
};
function closeHello() {
  const el = $('#hello');
  if (!el || el.hidden) return;
  helloTimers.forEach(clearTimeout); helloTimers = [];
  el.classList.add('out');
  setTimeout(() => { el.hidden = true; el.classList.remove('out', 't1', 't2'); }, 450);
}
async function playHello(force) {
  const el = $('#hello');
  if (!el || !el.hidden) return;
  if (!force && (S.settings.greeting === false || !S.settings.tourDone || document.visibilityState !== 'visible')) return;
  // Cover the window straight away (in the theme's own colours) so the inbox never flashes before the greeting.
  $('#helloTitle').textContent = ''; $('#helloSub').textContent = '';
  const style = ['classic', 'snap', 'glow', 'type'].includes(S.settings.helloStyle) ? S.settings.helloStyle : 'classic';
  el.className = 'hello s-' + style; el.hidden = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Your name and the unread counts, but never keep you waiting more than about a second.
  const name = await Promise.race([call('myName').catch(() => ''), wait(1000).then(() => '')]);
  for (let t = 0; t < 8 && !S.accounts.every((a) => S.labels[a.id]); t++) await wait(100);
  if (el.hidden) return;
  const first = firstName(name);
  const n = S.accounts.reduce((sum, a) => sum + unreadFor(a.id), 0);
  const many = S.accounts.length > 1 ? ` · ${S.accounts.length} accounts` : '';
  const title = helloWord() + (first ? ', ' + first : '');
  if (style === 'type') $('#helloTitle').innerHTML = [...title].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('');
  else $('#helloTitle').textContent = title;
  $('#helloSub').textContent = n ? `${n} unread${many}` : 'Inbox zero. Nicely done.';
  void el.offsetWidth;
  el.classList.add('t1');
  helloTimers = [setTimeout(() => el.classList.add('t2'), style === 'type' ? 1100 : style === 'snap' ? 900 : 600), setTimeout(closeHello, style === 'classic' ? 2300 : 3000)];
}
// ---------- accounts + sidebar ----------
// Full number in the wide sidebar; "99+" in the icon-only one (CSS swaps them) so badges stay round.
const countBadge = (n) => `<span class="count" data-short="${n > 99 ? '99+' : n}" title="${n} unread">${n}</span>`;
const unreadFor = (id) => (((S.labels[id] || {}).counts || {}).INBOX) || 0;
const countFor = (key) => (key === 'SNOOZED' ? S.snoozed : key === 'SCHEDULED' ? S.scheduledN : viewAccounts().reduce((n, a) => n + ((((S.labels[a] || {}).counts || {})[key]) || 0), 0));

async function loadLabels() {
  const ids = S.accounts.map((a) => a.id);
  try {
    S.labels = await call('labels', ids);
    for (const [id, l] of Object.entries(S.labels)) {
      if (l.code === 'AUTH_REQUIRED') S.needsAuth.add(id); else if (!l.error) S.needsAuth.delete(id);
    }
  } catch {}
  try { S.snoozed = (await call('snoozes', viewAccounts())).length; } catch {}
  try { S.scheduledN = (await call('scheduled', viewAccounts())).length; } catch {}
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
  // Like Gmail, Scheduled only shows while something is scheduled.
  $('#folders').innerHTML = FOLDERS.filter((f) => f.id !== 'SCHEDULED' || S.scheduledN || S.folder === 'SCHEDULED').map((f) => {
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
  if (!append && !keepSelection) { S.picked.clear(); S.pickAnchor = -1; }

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

  if (S.folder === 'SCHEDULED' && !S.search) {
    try {
      const list = await call('scheduled', accounts);
      if (token !== S.loadToken) return;
      S.items = list.map((s) => ({ account: s.account, id: s.id, schedId: s.id, threadId: 'sched:' + s.id, from: '', fromEmail: '', to: s.to, subject: s.subject,
        snippet: s.snippet, date: s.at, sendAt: s.at, files: s.files, unread: false, starred: false, labelIds: [] }));
      S.next = null;
      S.scheduledN = list.length;
      if (!keepSelection) { S.sel = -1; S.thread = null; renderThread(); }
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
  if (S.folder === 'SNOOZED') return '<div class="list-note">Nothing snoozed or waiting on a reply.<br><span class="small">Press B on an email to bring it back later, or right-click it to be reminded if nobody replies.</span></div>';
  if (S.folder === 'SCHEDULED') return '<div class="list-note">Nothing scheduled.<br><span class="small">Use the arrow next to Send to send an email later.</span></div>';
  if (S.folder === 'DRAFT') return '<div class="list-note">No drafts.<br><span class="small">Pane saves what you write here as you type.</span></div>';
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
    ? `<img class="logo ${st === 'ok' ? 'ok' : ''}" data-dom="${esc(dom)}" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(dom)}&amp;sz=128" alt="" referrerpolicy="no-referrer">` : '';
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
  if (!S.items.length) { list.innerHTML = emptyNote(); renderPicks(); return; }
  const showTo = S.folder === 'SENT' || S.folder === 'DRAFT' || S.folder === 'SCHEDULED';
  const dots = multi() && S.view === 'all';
  const grouped = S.folder !== 'SNOOZED' && S.folder !== 'SCHEDULED';
  const quick = S.folder !== 'SNOOZED' && S.folder !== 'SCHEDULED' && S.folder !== 'DRAFT';
  const pickable = S.folder !== 'SNOOZED' && S.folder !== 'SCHEDULED';
  const pickSvg = `<span class="pick-ck">${icon('check')}</span>`;
  const starSvg = `<svg class="star" viewBox="0 0 24 24">${ICONS.star}</svg>`;
  let group = '';
  list.innerHTML = S.items.map((m, i) => {
    const g = grouped ? dayGroup(m.date) : '';
    const head = g && g !== group ? `<div class="group">${esc((group = g))}</div>` : '';
    const code = otpOf(m);
    const q = (kind, ic, title) => `<span class="q" data-quick="${kind}" title="${title}">${icon(ic)}</span>`;
    return `${head}
    <div class="row ${m.unread ? 'unread' : ''} ${i === S.sel ? 'on' : ''} ${S.picked.has(tkey(m)) ? 'picked' : ''}" data-i="${i}" style="--c:${accColor(m.account)}" role="button">
      ${dots ? `<span class="acct-bar" style="--c:${accColor(m.account)}" title="${esc(accLabel(m.account))}"></span>` : ''}
      ${pickable ? `<span class="pick" data-pick title="Select (X)">${avatarHtml(showTo ? m.to : m.from, showTo ? '' : m.fromEmail)}${pickSvg}</span>` : avatarHtml(showTo ? m.to : m.from, showTo ? '' : m.fromEmail)}
      <span class="row-main">
        <span class="row-top"><span class="from ell">${esc(showTo ? 'To: ' + m.to : m.from)}</span>
          <span class="time">${m.sendAt ? `<span class="until">${icon('clock')}${esc(fmtSnooze(m.sendAt))}</span>` : m.reminder ? `<span class="until">${icon('clock')}${esc('No reply by ' + fmtSnooze(m.until))}</span>` : m.until ? `<span class="until">${icon('snooze')}${esc(fmtSnooze(m.until))}</span>` : `${m.starred ? starSvg : ''}${m.unread ? '<span class="udot"></span>' : ''}${esc(fmtTime(m.date))}`}</span>
          ${quick ? `<span class="quick">${outOfInbox(m) && S.folder !== 'SENT' && S.folder !== 'DRAFT' ? q('inbox', 'toInbox', 'Move to Inbox') : ''}${S.folder === 'INBOX' ? q('archive', 'all', 'Archive') : ''}${q('snooze', 'snooze', 'Snooze')}${q('read', 'mail', m.unread ? 'Mark as read' : 'Mark as unread')}${q('delete', 'trash', 'Delete')}</span>` : ''}</span>
        <span class="subj ell">${esc(m.subject)}</span>
        <span class="snip-row"><span class="snip ell">${esc(m.snippet)}</span>${code ? `<span class="otp" data-copy="${esc(code)}" title="Copy code">${icon('copy')}${esc(code)}</span>` : ''}</span>
      </span>
    </div>`;
  }).join('') + (S.next ? '<button class="btn more-btn" id="moreBtn">Load more</button>' : '');
  renderPicks();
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
  const it = S.items[i];
  // Drafts open where you write; scheduled emails show when they'll go.
  if (S.folder === 'DRAFT' && !S.search) return openDraftItem(it);
  S.sel = i;
  $$('#list .row').forEach((r) => r.classList.toggle('on', +r.dataset.i === i));
  const row = $(`#list .row[data-i="${i}"]`);
  if (row) row.scrollIntoView({ block: 'nearest' });
  if (it.schedId) return showScheduled(it);
  return openThread(it);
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
  document.body.classList.toggle('reader-closed', auto && !S.thread && !S.zen && !S.schedOpen);
  $('#closeReader').hidden = !(S.thread || S.schedOpen) || !!S.zen;
}
function closeReader() {
  if ((!S.thread && !S.schedOpen) || S.zen) return;
  S.thread = null; S.sel = -1; S.threadToken += 1;
  $$('#list .row.on').forEach((r) => r.classList.remove('on'));
  renderThread();
}
function renderThread() {
  const t = S.thread;
  S.schedOpen = null;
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
        const pdf = canPreview(a.filename);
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
html,body{height:auto!important;min-height:0!important;max-height:none!important}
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
      // Newsletters often size themselves to the window (height:100%, fixed heights, overflowing tables), so
      // take the tallest of the page box and everything that spills out of it.
      const root = d.documentElement;
      let h = Math.ceil(root.getBoundingClientRect().height * (z !== 1 && !zoomScalesRect ? z : 1));
      if (z === 1) {
        // scrollHeight is never less than the frame itself, so measure it with the frame collapsed
        // (in one go, nothing is drawn in between), keeping the reader's scroll position.
        const sc = f.closest('#thread'), top = sc ? sc.scrollTop : 0, was = f.style.height;
        f.style.height = '1px';
        h = Math.max(h, root.scrollHeight, d.body.scrollHeight);
        f.style.height = was;
        if (sc) sc.scrollTop = top;
      }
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
// ---------- spam, mute, print ----------
async function reportSpam(i = S.sel) {
  const it = S.items[i]; if (!it) return;
  const wasInbox = (it.labelIds || ['INBOX']).includes('INBOX');
  const taken = take(i);
  afterTake(taken);
  try {
    await call('modifyThread', it.account, it.threadId, ['SPAM'], ['INBOX']);
    scheduleCounts();
    toast('Reported as spam', { action: 'Undo', onAction: async () => {
      try { await call('modifyThread', it.account, it.threadId, wasInbox ? ['INBOX'] : [], ['SPAM']); putBack(taken); scheduleCounts(); } catch (e) { toast(e.message); }
    } });
  } catch (e) { putBack(taken); toast(e.message); }
}
const isMuted = (it) => !!it && (S.settings.muted || []).includes(tkey(it));
async function muteAt(i = S.sel) {
  const it = S.items[i]; if (!it || it.schedId) return;
  const on = !isMuted(it);
  const wasInbox = (it.labelIds || []).includes('INBOX');
  const taken = on && S.folder === 'INBOX' && !S.search ? take(i) : null;
  if (taken) afterTake(taken);
  const setMuted = (v) => { const set = new Set(S.settings.muted || []); if (v) set.add(tkey(it)); else set.delete(tkey(it)); S.settings.muted = [...set]; };
  try {
    await call('mute', it.account, it.threadId, on);
    setMuted(on);
    if (on) it.labelIds = (it.labelIds || []).filter((l) => l !== 'INBOX');
    scheduleCounts();
    if (!on) { toast('Unmuted'); return; }
    toast('Muted. New replies will skip your inbox.', { action: 'Undo', onAction: async () => {
      try {
        await call('mute', it.account, it.threadId, false);
        if (wasInbox) { await call('modifyThread', it.account, it.threadId, ['INBOX'], []); it.labelIds = [...(it.labelIds || []), 'INBOX']; }
        setMuted(false);
        if (taken) putBack(taken);
        scheduleCounts();
      } catch (e) { toast(e.message); }
    } });
  } catch (e) { if (taken) putBack(taken); toast(e.message); }
}
// Printing: the conversation goes to a hidden window (scripts off) and Windows' print dialog.
function printThread() {
  const t = S.thread; if (!t) return;
  const remote = t.messages.some(imagesAllowed);
  const msgs = t.messages.map((m) => {
    const body = m.html ? cleanHtml(m.html, { noRemote: !imagesAllowed(m) }) : `<div class="plain">${linkify(m.text || m.snippet || '')}</div>`;
    const atts = (m.attachments || []).length ? `<p class="atts">Attachments: ${m.attachments.map((a) => esc(a.filename)).join(', ')}</p>` : '';
    return `<section><div class="meta"><b>${esc(m.from)}</b> &lt;${esc(m.fromEmail)}&gt;<span class="d">${esc(fmtFull(m.date))}</span><br>To: ${esc(m.toLine || '')}${m.ccLine ? `<br>Cc: ${esc(m.ccLine)}` : ''}</div>${body}${atts}</section>`;
  }).join('');
  const subj = t.messages[0].subject || '(no subject)';
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: ${remote ? 'https:' : ''}; style-src 'unsafe-inline'">
<title>${esc(subj)}</title><style>
body{font:13px/1.55 "Segoe UI",Arial,sans-serif;color:#111;margin:28px}
h1{font-size:20px;margin:0 0 4px}.n{color:#666;margin:0 0 18px;font-size:12px}
section{border-top:1px solid #ccc;padding:14px 0 18px;break-inside:auto}
.meta{color:#444;font-size:12px;margin-bottom:12px}.meta .d{float:right;color:#666}
.plain{white-space:pre-wrap}img{max-width:100%;height:auto}.atts{color:#555;font-size:12px}
</style></head><body><h1>${esc(subj)}</h1><p class="n">${t.messages.length} message${t.messages.length === 1 ? '' : 's'} · ${esc(accEmail(t.account))}</p>${msgs}</body></html>`;
  call('print', html).catch((e) => toast(e.message));
}

// ---------- labels ----------
const LM = { items: [], acc: null };
function openLabelMenu(items, anchor) {
  items = (items || []).filter((m) => m && !m.schedId && !m.until);
  if (!items.length) return;
  if (new Set(items.map((m) => m.account)).size > 1) { toast('Pick emails from one account to label them together'); return; }
  LM.items = items; LM.acc = items[0].account;
  renderLabelMenu();
  $('#labelNewName').value = '';
  const menu = $('#labelMenu'), F = frameRect();
  menu.hidden = false;
  const r = anchor ? relRect(anchor) : { left: F.width / 2 - 140, right: F.width / 2 + 140, top: F.height / 2 - 150, bottom: F.height / 2 - 150, width: 280 };
  const h = menu.offsetHeight;
  menu.style.left = Math.max(12, Math.min(F.width - 292, r.left + r.width / 2 - 140)) + 'px';
  menu.style.top = Math.max(12, r.bottom + 8 + h > F.height - 12 ? r.top - h - 8 : r.bottom + 8) + 'px';
  menu.style.bottom = 'auto';
  const first = menu.querySelector('.label-opt') || $('#labelNewName');
  first.focus();
}
function hideLabelMenu() { $('#labelMenu').hidden = true; }
function renderLabelMenu() {
  const labels = (S.labels[LM.acc] || {}).user || [];
  $('#labelMenuTitle').textContent = LM.items.length > 1 ? `Label ${LM.items.length} conversations` : 'Label as';
  $('#labelOpts').innerHTML = labels.length ? labels.map((l) => {
    const n = LM.items.filter((m) => (m.labelIds || []).includes(l.id)).length;
    const st = !n ? '' : n === LM.items.length ? 'on' : 'some';
    return `<button type="button" class="label-opt ${st}" data-label="${esc(l.id)}" role="menuitemcheckbox" aria-checked="${st === 'on' ? 'true' : st ? 'mixed' : 'false'}"><span class="box">${icon('check')}</span><span class="ell">${esc(l.name)}</span></button>`;
  }).join('') : '<p class="muted small label-empty">No labels yet. Make one below.</p>';
}
async function toggleLabel(id) {
  const items = LM.items, acc = LM.acc;
  const l = ((S.labels[acc] || {}).user || []).find((x) => x.id === id);
  const add = !items.every((m) => (m.labelIds || []).includes(id));
  const failed = await batchRun(items, (m) => call('modifyThread', m.account, m.threadId, add ? [id] : [], add ? [] : [id]));
  items.forEach((m) => { m.labelIds = add ? [...new Set([...(m.labelIds || []), id])] : (m.labelIds || []).filter((x) => x !== id); });
  S.threads.clear();
  if (!$('#labelMenu').hidden && LM.items === items) renderLabelMenu();
  if (failed) toast(`${failed} couldn't be changed`);
  else toast(add ? `Added to ${l ? l.name : 'label'}` : `Removed from ${l ? l.name : 'label'}`);
  if (!add && S.folder === id && !S.search) removeItems(items);
}
async function createLabel(name) {
  name = String(name || '').trim(); if (!name) return;
  const acc = LM.acc;
  try {
    const l = await call('createLabel', acc, name);
    const L = S.labels[acc] || (S.labels[acc] = { user: [], counts: {} });
    L.user = [...(L.user || []).filter((x) => x.id !== l.id), l].sort((a, b) => a.name.localeCompare(b.name));
    renderSidebar();
    $('#labelNewName').value = '';
    await toggleLabel(l.id);
  } catch (e) { toast(/exists|conflict/i.test(e.message) ? `There's already a label called “${name}”` : e.message); }
}

// ---------- picking several emails ----------
const pickedItems = () => S.items.filter((m) => S.picked.has(tkey(m)));
function togglePick(i, range) {
  const it = S.items[i]; if (!it || it.until || it.schedId) return;
  if (range && S.pickAnchor >= 0 && S.items[S.pickAnchor]) {
    const [a, b] = [Math.min(S.pickAnchor, i), Math.max(S.pickAnchor, i)];
    for (let k = a; k <= b; k++) S.picked.add(tkey(S.items[k]));
  } else {
    const k = tkey(it);
    if (S.picked.has(k)) S.picked.delete(k); else S.picked.add(k);
    S.pickAnchor = i;
  }
  renderPicks();
}
function clearPicks() { S.picked.clear(); S.pickAnchor = -1; renderPicks(); }
function renderPicks() {
  const keys = new Set(S.items.map(tkey));
  for (const k of [...S.picked]) if (!keys.has(k)) S.picked.delete(k);
  const items = pickedItems(), n = items.length;
  document.body.classList.toggle('picking', n > 0);
  $$('#list .row').forEach((r) => { const m = S.items[+r.dataset.i]; r.classList.toggle('picked', !!m && S.picked.has(tkey(m))); });
  $('#bulkBar').hidden = !n;
  if (!n) return;
  $('#bulkCount').textContent = `${n} selected`;
  $('#pickAll').classList.toggle('on', n === S.items.filter((m) => !m.until && !m.schedId).length);
  const b = (kind, ic, title) => `<button class="icon-btn sm" data-bulk="${kind}" title="${esc(title)}" aria-label="${esc(title)}">${icon(ic)}</button>`;
  const inbox = S.folder === 'INBOX' && !S.search;
  const anyUnread = items.some((m) => m.unread);
  $('#bulkActions').innerHTML = [
    inbox ? b('archive', 'archive', 'Archive (E)') : '',
    items.some(outOfInbox) && S.folder !== 'SENT' && S.folder !== 'DRAFT' ? b('inbox', 'toInbox', 'Move to Inbox (I)') : '',
    b(anyUnread ? 'read' : 'unread', anyUnread ? 'read' : 'mail', anyUnread ? 'Mark as read' : 'Mark as unread (U)'),
    b('star', 'star', items.every((m) => m.starred) ? 'Remove star' : 'Star (S)'),
    new Set(items.map((m) => m.account)).size === 1 ? b('label', 'tag', 'Label (L)') : '',
    S.folder !== 'SPAM' ? b('spam', 'spam', 'Report spam (!)') : '',
    S.folder !== 'TRASH' ? b('trash', 'trash', 'Delete (#)') : ''
  ].join('');
}
async function batchRun(items, fn) {
  let failed = 0;
  for (let k = 0; k < items.length; k += 8) await Promise.all(items.slice(k, k + 8).map((m) => fn(m).catch(() => { failed += 1; })));
  return failed;
}
// Takes conversations out of the list (archive, delete, spam with several picked).
function removeItems(items) {
  const gone = new Set(items.map(tkey));
  const openKey = S.thread ? `${S.thread.account}|${S.thread.id}` : null;
  S.items = S.items.filter((m) => !gone.has(tkey(m)));
  if (openKey && gone.has(openKey)) { S.thread = null; S.sel = -1; renderThread(); }
  else S.sel = openKey ? S.items.findIndex((m) => tkey(m) === openKey) : -1;
  renderList();
}
async function bulk(kind, anchor) {
  const items = pickedItems(); if (!items.length) return;
  const n = items.length, what = `${n} conversation${n === 1 ? '' : 's'}`;
  const refresh = () => { S.threads.clear(); scheduleCounts(); loadList({ keepSelection: true, silent: true }); };
  const done = (failed, msg, undo) => {
    if (failed) toast(`${msg}; ${failed} couldn't be changed`);
    else toast(msg, undo ? { action: 'Undo', onAction: async () => { await batchRun(items, undo); refresh(); } } : {});
  };
  if (kind === 'label') { openLabelMenu(items, anchor || $('#bulkBar')); return; }
  if (kind === 'archive' || kind === 'trash' || kind === 'spam') {
    const inbox = new Set(items.filter((m) => (m.labelIds || ['INBOX']).includes('INBOX')).map(tkey));
    clearPicks();
    if (kind !== 'archive' || S.folder === 'INBOX') removeItems(items);
    if (kind === 'archive') {
      const f = await batchRun(items, (m) => call('modifyThread', m.account, m.threadId, [], ['INBOX']));
      done(f, `Archived ${what}`, (m) => call('modifyThread', m.account, m.threadId, ['INBOX'], []));
    } else if (kind === 'trash') {
      const f = await batchRun(items, (m) => call('trashThread', m.account, m.threadId));
      done(f, `Moved ${what} to Trash`, (m) => call('untrashThread', m.account, m.threadId));
    } else {
      const f = await batchRun(items, (m) => call('modifyThread', m.account, m.threadId, ['SPAM'], ['INBOX']));
      done(f, `Reported ${what} as spam`, (m) => call('modifyThread', m.account, m.threadId, inbox.has(tkey(m)) ? ['INBOX'] : [], ['SPAM']));
    }
    scheduleCounts();
    return;
  }
  if (kind === 'inbox') {
    clearPicks();
    const leaves = ['ARCHIVED', 'SPAM', 'TRASH'].includes(S.folder) && !S.search;
    if (leaves) removeItems(items);
    const f = await batchRun(items, async (m) => {
      if (S.folder === 'TRASH' || (m.labelIds || []).includes('TRASH')) await call('untrashThread', m.account, m.threadId);
      await call('modifyThread', m.account, m.threadId, ['INBOX'], ['SPAM']);
      m.labelIds = [...new Set([...(m.labelIds || []).filter((l) => l !== 'TRASH' && l !== 'SPAM'), 'INBOX'])];
    });
    if (!leaves) renderList();
    done(f, `Moved ${what} to your Inbox`);
    S.threads.clear(); scheduleCounts();
    return;
  }
  if (kind === 'read' || kind === 'unread') {
    const unread = kind === 'unread';
    items.forEach((m) => { m.unread = unread; });
    renderList();
    const f = await batchRun(items, (m) => call('modifyThread', m.account, m.threadId, unread ? ['UNREAD'] : [], unread ? [] : ['UNREAD']));
    done(f, unread ? `Marked ${what} as unread` : `Marked ${what} as read`);
    S.threads.clear(); scheduleCounts();
    return;
  }
  if (kind === 'star') {
    const on = !items.every((m) => m.starred);
    items.forEach((m) => { m.starred = on; });
    renderList();
    const f = await batchRun(items, (m) => (on ? call('modify', m.account, m.id, ['STARRED'], []) : call('modifyThread', m.account, m.threadId, [], ['STARRED'])));
    done(f, on ? `Starred ${what}` : `Removed star from ${what}`);
    S.threads.clear();
  }
}
function pickAll() {
  const all = S.items.filter((m) => !m.until && !m.schedId);
  if (all.length && all.every((m) => S.picked.has(tkey(m)))) S.picked.clear();
  else all.forEach((m) => S.picked.add(tkey(m)));
  renderPicks();
}
// The label menu's button for the open email: L, the dock's "…" or right-click.
const labelAnchor = (i) => $(`#list .row[data-i="${i}"]`) || $('#dockMore');

// ---------- PDF viewer (PDF.js, drawn inside Pane) ----------
let pdfjsLib = null;
const PDF = { doc: null, loading: null, zoom: 1, fit: 1, pages: [], obs: null, token: 0, mi: -1, ai: -1 };
async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import('./vendor/pdfjs/pdf.min.mjs');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
  return pdfjsLib;
}
const IMG_RE = /\.(png|jpe?g|gif|webp|bmp)$/i;
const canPreview = (name) => /\.pdf$/i.test(name || '') || IMG_RE.test(name || '');
async function previewAttachment(mi, ai) {
  const m = S.thread.messages[mi], a = m.attachments[ai];
  if (IMG_RE.test(a.filename)) return previewImage(mi, ai);
  const token = ++PDF.token;
  PDF.mi = mi; PDF.ai = ai;
  $('#pdfWrap').classList.remove('img-mode');
  $('#pdfBadge').textContent = 'PDF';
  $('#pdfName').textContent = a.filename;
  $('#pdfInfo').textContent = fmtSize(a.size) + ' · Opening…';
  $('#pdfPages').innerHTML = '<div class="pdf-page loading" style="width:min(820px,90%);aspect-ratio:1/1.3"></div>';
  $('#pdfWrap').hidden = false;
  try {
    const [lib, res] = await Promise.all([
      loadPdfJs(),
      call('previewAttachment', { account: S.thread.account, messageId: m.id, attachmentId: a.attachmentId, filename: a.filename })
    ]);
    const bytes = res.data;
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
// Pictures open in the same viewer: fitted to the window, click to see full size.
async function previewImage(mi, ai) {
  const m = S.thread.messages[mi], a = m.attachments[ai];
  const token = ++PDF.token;
  PDF.mi = mi; PDF.ai = ai;
  $('#pdfWrap').classList.add('img-mode');
  $('#pdfBadge').textContent = (a.filename.split('.').pop() || 'IMG').toUpperCase().slice(0, 4);
  $('#pdfName').textContent = a.filename;
  $('#pdfInfo').textContent = fmtSize(a.size) + ' · Opening…';
  $('#pdfPages').innerHTML = '<div class="img-loading"></div>';
  $('#pdfWrap').hidden = false;
  try {
    const res = await call('previewAttachment', { account: S.thread.account, messageId: m.id, attachmentId: a.attachmentId, filename: a.filename });
    if (token !== PDF.token) return;
    if (PDF.imgUrl) URL.revokeObjectURL(PDF.imgUrl);
    PDF.imgUrl = URL.createObjectURL(new Blob([res.data], { type: res.mimeType }));
    const img = new Image();
    img.className = 'img-view fit';
    img.alt = a.filename;
    img.title = 'Click to see full size';
    img.onload = () => { if (token === PDF.token) $('#pdfInfo').textContent = `${img.naturalWidth} × ${img.naturalHeight} · ${fmtSize(a.size)}`; };
    img.onclick = () => img.classList.toggle('fit');
    img.src = PDF.imgUrl;
    $('#pdfPages').replaceChildren(img);
  } catch (e) {
    if (token !== PDF.token) return;
    $('#pdfInfo').textContent = fmtSize(a.size);
    $('#pdfPages').innerHTML = `<div class="pdf-note">Couldn't open this picture.<br><span class="small">${esc(e.message || String(e))}</span></div>`;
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
  if (PDF.imgUrl) { URL.revokeObjectURL(PDF.imgUrl); PDF.imgUrl = null; }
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
  try { await call('unsnooze', { account: it.account, threadId: it.threadId }); scheduleCounts(); toast(it.reminder ? 'Reminder cancelled' : 'Back in your inbox'); }
  catch (e) { putBack(taken); toast(e.message); }
}

// ---------- remind me if nobody replies ----------
function remindOptions() {
  const at = (n) => { const x = new Date(); x.setDate(x.getDate() + n); x.setHours(9, 0, 0, 0); return +x; };
  return [{ label: 'Tomorrow', at: at(1) }, { label: 'In 3 days', at: at(3) }, { label: 'In a week', at: at(7) }, { label: 'In 2 weeks', at: at(14) }];
}
function openRemindMenu(i = S.sel, anchor = $('#snoozeBtn')) {
  const it = S.items[i]; if (!it) return;
  S.remindIdx = i;
  $('#snoozeMenu').hidden = true;
  $('#remindOptions').innerHTML = remindOptions().map((o) =>
    `<button class="snooze-opt" data-remind="${o.at}"><span>${esc(o.label)}</span><span class="muted small">${esc(fmtSnooze(o.at))}</span></button>`).join('');
  const d = new Date(Date.now() + 3 * 86400000); d.setHours(9, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  $('#remindAt').value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T09:00`;
  const menu = $('#remindMenu'), r = relRect(anchor), F = frameRect();
  menu.style.left = Math.max(12, Math.min(F.width - 292, r.left + r.width / 2 - 140)) + 'px';
  if (r.top > 380) { menu.style.bottom = (F.height - r.top + 12) + 'px'; menu.style.top = 'auto'; }
  else { menu.style.top = (r.bottom + 8) + 'px'; menu.style.bottom = 'auto'; }
  menu.hidden = false;
  menu.querySelector('.snooze-opt').focus();
}
async function doRemind(at) {
  $('#remindMenu').hidden = true;
  const i = S.remindIdx ?? S.sel, it = S.items[i]; if (!it) return;
  if (!(at > Date.now() + 60000)) { toast('Pick a time in the future'); return; }
  const entry = { account: it.account, threadId: it.threadId, due: at, from: it.to || it.from, fromEmail: it.fromEmail, subject: it.subject, snippet: it.snippet, date: it.date };
  try {
    await call('remind', entry);
    scheduleCounts();
    toast(`If nobody replies, I'll remind you ${fmtSnooze(at)}`, { ms: 4200 });
  } catch (e) { toast(e.message); }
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

// ---------- compose: formatting, attachments, contacts, drafts, schedule send, undo send ----------
function plainOf(m) {
  if (m.text) return m.text;
  const doc = new DOMParser().parseFromString(m.html || '', 'text/html');
  return (doc.body && doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}
const quote = (m) => `On ${fmtFull(m.date)}, ${m.from} <${m.fromEmail}> wrote:\n` + plainOf(m).split('\n').map((l) => '> ' + l).join('\n');
const splitAddrs = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const addrOf = (s) => { const mm = /<([^>]+)>/.exec(s); return (mm ? mm[1] : s).trim().toLowerCase(); };
const textHtml = (s) => esc(s).replace(/\r?\n/g, '<br>');

// Email HTML we didn't write (signatures, quoted mail, pasted text): keep formatting, links and pictures; drop anything that runs.
// display: also drop colours and fonts so it reads well on glass. noRemote: drop pictures loaded from the web.
function cleanHtml(html, { display = false, noRemote = false } = {}) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  doc.querySelectorAll('script,style,iframe,frame,object,embed,form,input,button,textarea,select,link,meta,base,svg,math,template').forEach((n) => n.remove());
  doc.body.querySelectorAll('*').forEach((el) => {
    for (const a of [...el.attributes]) {
      const n = a.name.toLowerCase(), v = a.value.trim();
      if (n.startsWith('on') || n === 'srcset' || n === 'formaction' || n === 'contenteditable') el.removeAttribute(a.name);
      else if (n === 'href' && !/^(https?:|mailto:|tel:)/i.test(v)) el.removeAttribute(a.name);
      else if (n === 'src' && !/^(https:|data:image\/)/i.test(v)) el.removeAttribute(a.name);
      else if (n === 'style' && /url\s*\(|expression\s*\(/i.test(v)) el.removeAttribute(a.name);
      else if (display && (n === 'style' || n === 'color' || n === 'bgcolor' || n === 'face' || n === 'class')) el.removeAttribute(a.name);
    }
    if (el.tagName === 'IMG' && (!el.getAttribute('src') || (noRemote && !/^data:/i.test(el.getAttribute('src'))))) el.remove();
    if (el.tagName === 'A') { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer'); }
  });
  return doc.body.innerHTML.trim();
}
const cleanSig = (html, display) => cleanHtml(html, { display });
function sigText(html) {
  const doc = new DOMParser().parseFromString(String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|tr|li|h\d)>/gi, '$&\n'), 'text/html');
  return (doc.body.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ----- signature (shown the way Gmail shows it: under your text, no box) -----
const sigs = new Map(); // account -> Promise<html>
function loadSig(acc, alias) {
  const key = acc + '|' + (alias || '');
  if (!sigs.has(key)) sigs.set(key, call('signature', acc, alias || '').catch(() => { sigs.delete(key); return ''; }));
  return sigs.get(key);
}
// Addresses each account can send as (Gmail "Send mail as"), loaded once per account.
const aliasLists = new Map(); // account -> [{ email, name, ... }]
function loadAliases(acc) {
  if (aliasLists.has(acc)) return Promise.resolve(aliasLists.get(acc));
  return call('aliases', acc).then((l) => { aliasLists.set(acc, l || []); return aliasLists.get(acc); }).catch(() => []);
}
const sendingAs = (c) => (c && c.alias && c.alias.toLowerCase() !== accEmail(c.account).toLowerCase() ? c.alias : '');
async function showSig() {
  const c = S.compose; if (!c) return;
  const acc = $('#cFrom').value;
  const alias = sendingAs(c);
  const html = await loadSig(acc, alias);
  if (S.compose !== c || $('#cFrom').value !== acc || sendingAs(c) !== alias) return;
  c.sigHtml = html || '';
  const on = !!c.sigHtml && c.sigOn !== false;
  $('#cSigBody').innerHTML = on ? cleanHtml(c.sigHtml, { display: true }) : '';
  $('#cSig').hidden = !on;
  $('#cSigAdd').hidden = !c.sigHtml || on;
}

// ----- From: Pane's own account picker (the Windows one is white and hard to read) -----
function renderFrom() {
  const cur = $('#cFrom').value;
  const as = sendingAs(S.compose);
  const curEmail = as || accEmail(cur);
  const showMail = !!as || !!accMeta(cur).name;
  $('#cFromBtn').innerHTML = `${accAvatar(cur)}<span class="from-text">${esc(as ? as : accName(cur))}${!as && showMail ? `<span class="muted small">${esc(curEmail)}</span>` : ''}</span>${icon('chev').replace('<svg', '<svg class="chev"')}`;
  const opt = (acc, email, title, sub, on) => `<button type="button" class="from-opt ${on ? 'on' : ''}" role="option" aria-selected="${on}" data-from="${esc(acc)}" data-alias="${esc(email)}">
    ${accAvatar(acc)}<span class="from-text"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span>${icon('check').replace('<svg', '<svg class="tick"')}</button>`;
  $('#cFromMenu').innerHTML = S.accounts.flatMap((a) => {
    const extra = (aliasLists.get(a.id) || []).filter((x) => x.email.toLowerCase() !== accEmail(a.id).toLowerCase());
    const main = opt(a.id, '', accName(a.id), accMeta(a.id).name ? accEmail(a.id) : '', a.id === cur && !as);
    return [main, ...extra.map((x) => opt(a.id, x.email, x.name || x.email, x.name ? x.email : 'Send as', a.id === cur && as.toLowerCase() === x.email.toLowerCase()))];
  }).join('');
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
    $('#cFrom').value = b.dataset.from;
    if (S.compose) { S.compose.account = b.dataset.from; S.compose.alias = b.dataset.alias || ''; S.compose.aliasName = (b.querySelector('b') || {}).textContent || ''; }
    renderFrom(); toggleFromMenu(false); $('#cFromBtn').focus();
    if (S.compose) { S.compose.sigOn = undefined; showSig(); markDirty(); }
  });
  $('#cFromMenu').addEventListener('keydown', (e) => {
    const opts = [...$$('#cFromMenu .from-opt')], i = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = opts[(i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length]; if (n) n.focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); toggleFromMenu(false); $('#cFromBtn').focus(); }
  });
  document.addEventListener('mousedown', (e) => { if (!$('#cFromMenu').hidden && !e.target.closest('.from-field')) toggleFromMenu(false); });
  $('#cSigRemove').addEventListener('click', () => { if (S.compose) { S.compose.sigOn = false; showSig(); markDirty(); } });
  $('#cSigAdd').addEventListener('click', () => { if (S.compose) { S.compose.sigOn = true; showSig(); markDirty(); } });
}

// ----- the message itself -----
const editor = () => $('#cBody');
const editorEmpty = () => !editor().innerText.trim() && !editor().querySelector('img');
function editorText() { return editor().innerText.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, ''); }

function replyQuote(m) {
  const inner = m.html ? cleanHtml(m.html) : textHtml(plainOf(m));
  return {
    html: `<div class="gmail_quote"><div dir="ltr" class="gmail_attr">On ${esc(fmtFull(m.date))}, ${esc(m.from)} &lt;${esc(m.fromEmail)}&gt; wrote:<br></div><blockquote class="gmail_quote" style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex">${inner}</blockquote></div>`,
    text: quote(m)
  };
}
function forwardQuote(m) {
  const lines = [['From', `${m.from} <${m.fromEmail}>`], ['Date', fmtFull(m.date)], ['Subject', m.subject], ['To', m.toLine || '']];
  if (m.ccLine) lines.push(['Cc', m.ccLine]);
  const head = '---------- Forwarded message ---------';
  const inner = m.html ? cleanHtml(m.html) : textHtml(plainOf(m));
  return {
    html: `<div class="gmail_quote"><div dir="ltr" class="gmail_attr">${head}<br>${lines.map(([k, v]) => `${k}: ${esc(v)}<br>`).join('')}</div><br>${inner}</div>`,
    text: `${head}\n${lines.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${plainOf(m)}`
  };
}
// What goes out: your text, then the signature, then the quoted email (as Gmail does).
function buildMessage(c) {
  const sig = c.sigOn !== false && c.sigHtml ? c.sigHtml : '';
  let html = `<div dir="ltr">${c.bodyHtml || ''}</div>`, text = c.bodyText || '';
  if (sig) { html += `<br><div dir="ltr" class="gmail_signature" data-smartmail="gmail_signature">${cleanHtml(sig)}</div>`; text += '\n\n-- \n' + sigText(sig); }
  if (c.quoteHtml) { html += '<br>' + c.quoteHtml; text += '\n\n' + (c.quoteText || ''); }
  return { html, body: text };
}
function payloadOf(c) {
  const b = buildMessage(c);
  return {
    to: c.to || '', cc: c.cc || '', bcc: c.bcc || '', subject: c.subject || '', body: b.body, html: b.html,
    from: sendingAs(c) ? (c.aliasName && c.aliasName !== c.alias ? `"${c.aliasName.replace(/["\\]/g, '')}" <${c.alias}>` : c.alias) : undefined,
    threadId: c.threadId || null, inReplyTo: c.inReplyTo || null, references: c.references || null,
    files: (c.files || []).map((f) => f.id),
    fwd: (c.fwd || []).map((a) => ({ messageId: a.messageId, attachmentId: a.attachmentId, filename: a.filename, mimeType: a.mimeType })),
    draftId: c.draftId || null
  };
}
// Copies what's on screen into the compose object.
function readCompose() {
  const c = S.compose; if (!c) return null;
  c.account = $('#cFrom').value || c.account;
  c.to = $('#cTo').value; c.cc = $('#cCc').value; c.bcc = $('#cBcc').value; c.subject = $('#cSubject').value;
  c.bodyHtml = editorEmpty() ? '' : cleanHtml(editor().innerHTML);
  c.bodyText = editorText();
  return c;
}
const hasContent = (c) => !!((c.to || '').trim() || (c.cc || '').trim() || (c.bcc || '').trim() || (c.subject || '').trim() || (c.bodyText || '').trim() || (c.files || []).length);
// A copy that can be stored (for schedule send), without anything tied to this window.
const draftSnapshot = (c) => ({ title: c.title, account: c.account, alias: c.alias || '', aliasName: c.aliasName || '', to: c.to, cc: c.cc, bcc: c.bcc, subject: c.subject, bodyHtml: c.bodyHtml, bodyText: c.bodyText,
  quoteHtml: c.quoteHtml || '', quoteText: c.quoteText || '', quoteOpen: !!c.quoteOpen, sigOn: c.sigOn, sigHtml: c.sigHtml || '',
  threadId: c.threadId || null, inReplyTo: c.inReplyTo || null, references: c.references || null });

function setDraftState(t) { $('#draftState').textContent = t || ''; }
function composeError(msg) { $('#composeError').textContent = msg; $('#composeError').hidden = !msg; }

function fillCompose(c) {
  S.compose = c;
  c.files = c.files || []; c.fwd = c.fwd || [];
  c.ver = c.ver || 0; c.savedVer = c.savedVer ?? c.ver;
  c.sent = false;
  $('#composeTitle').textContent = c.title || 'New message';
  $('#cFrom').value = c.account;
  renderFrom();
  const fromVisible = () => multi() || S.accounts.some((a) => (aliasLists.get(a.id) || []).length > 1);
  S.accounts.forEach((a) => { if (!aliasLists.has(a.id)) loadAliases(a.id).then(() => { if (S.compose === c) { renderFrom(); $('#fromRow').hidden = !fromVisible(); } }); });
  toggleFromMenu(false);
  $('#fromRow').hidden = !fromVisible();
  $('#cSig').hidden = true; $('#cSigAdd').hidden = true;
  showSig();
  $('#cTo').value = c.to || ''; $('#cCc').value = c.cc || ''; $('#cBcc').value = c.bcc || '';
  $('#ccRow').hidden = !c.cc; $('#bccRow').hidden = !c.bcc;
  $('#cSubject').value = c.subject || '';
  editor().innerHTML = c.bodyHtml || '';
  $('#cQuote').textContent = c.quoteText || '';
  $('#cQuote').hidden = !c.quoteText || !c.quoteOpen;
  $('#cQuoteToggle').hidden = !c.quoteText || !!c.quoteOpen;
  renderFiles();
  hideSuggest();
  $('#schedMenu').hidden = true;
  $('#linkBox').hidden = true;
  $('#fmtBar').hidden = !!S.settings.fmtHidden;
  $('#fmtToggle').setAttribute('aria-pressed', String(!S.settings.fmtHidden));
  setDraftState(c.draftId ? 'Draft' : '');
  composeError('');
  $('#sendBtn').disabled = false;
  $('#composeWrap').hidden = false;
  $('#cScroll').scrollTop = 0;
  if (!c.to) $('#cTo').focus();
  else if (!c.subject) $('#cSubject').focus();
  else { const ed = editor(); ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); r.collapse(!!c.caretEnd ? false : true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
}

function openCompose(mode, preset) {
  const m = lastMsg();
  const defaultAcc = S.thread && mode !== 'new' ? S.thread.account : (S.view !== 'all' ? S.view : S.accounts[0].id);
  const p = { ...(preset || {}) };
  if (p.body !== undefined) { p.bodyHtml = textHtml(p.body); delete p.body; }
  let c = { title: 'New message', account: defaultAcc, to: '', cc: '', bcc: '', subject: '', bodyHtml: '', threadId: null, inReplyTo: null, references: null, ...p };
  if (m && mode !== 'new') {
    const me = accEmail(S.thread.account).toLowerCase();
    const subj = m.subject.replace(/^((re|fwd?|fw):\s*)+/i, '');
    if (mode === 'forward') {
      const q = forwardQuote(m);
      c = { ...c, title: 'Forward', subject: 'Fwd: ' + subj, quoteHtml: q.html, quoteText: q.text, quoteOpen: true,
        fwd: (m.attachments || []).map((a) => ({ messageId: m.id, attachmentId: a.attachmentId, filename: a.filename, mimeType: a.mimeType, size: a.size })) };
    } else {
      const fromMe = addrOf(m.fromEmail) === me;
      const to = fromMe ? m.toLine : (m.replyTo || `${m.from} <${m.fromEmail}>`);
      let cc = '';
      if (mode === 'replyAll') {
        const skip = new Set([me, ...splitAddrs(to).map(addrOf)]);
        cc = [...splitAddrs(m.toLine), ...splitAddrs(m.ccLine)].filter((a) => !skip.has(addrOf(a))).join(', ');
      }
      const q = replyQuote(m);
      c = { ...c, title: mode === 'replyAll' ? 'Reply all' : 'Reply', to, cc, subject: 'Re: ' + subj, quoteHtml: q.html, quoteText: q.text,
        threadId: S.thread.id, inReplyTo: m.messageIdHeader, references: m.references };
    }
  }
  fillCompose(c);
}

// ----- drafts: saved to Gmail's Drafts a moment after you stop typing -----
function markDirty() {
  const c = S.compose; if (!c || c.sent) return;
  c.ver = (c.ver || 0) + 1;
  clearTimeout(c.saveTimer);
  c.saveTimer = setTimeout(() => queueDraftSave(c), 2500);
}
function queueDraftSave(c) {
  clearTimeout(c.saveTimer);
  if (c.sent) return c.chain || Promise.resolve();
  if (S.compose === c) readCompose();
  if (!hasContent(c) || c.ver === c.savedVer) return c.chain || Promise.resolve();
  const ver = c.ver, acc = c.account, msg = payloadOf(c);
  c.chain = (c.chain || Promise.resolve()).then(async () => {
    if (c.sent) return;
    if (c.draftId && c.draftAcc && c.draftAcc !== acc) { call('deleteDraft', c.draftAcc, c.draftId).catch(() => {}); c.draftId = null; }
    if (S.compose === c) setDraftState('Saving…');
    try {
      const r = await call('saveDraft', acc, c.draftId || null, msg);
      if (c.sent) { call('deleteDraft', acc, r.id).catch(() => {}); if (c.draftId === r.id) c.draftId = null; return; }
      c.draftId = r.id; c.draftAcc = acc; c.savedVer = Math.max(c.savedVer || 0, ver);
      if (S.compose === c) setDraftState('Draft saved');
      if (S.folder === 'DRAFT') loadList({ keepSelection: true, silent: true });
      scheduleCounts();
    } catch (e) { if (S.compose === c) setDraftState("Couldn't save draft"); }
  });
  return c.chain;
}
// Close (X / Esc): keep what you wrote in Drafts.
async function closeCompose() {
  const c = S.compose; if (!c) return;
  readCompose();
  hideCompose();
  if (!hasContent(c)) return;
  if (c.ver !== c.savedVer) await queueDraftSave(c);
  toast(c.draftId ? 'Saved to Drafts' : "Couldn't save the draft", c.draftId ? { action: 'Open', onAction: () => fillCompose(c) } : {});
}
async function discardCompose() {
  const c = S.compose; if (!c) return;
  readCompose();
  hideCompose();
  c.sent = true;
  clearTimeout(c.saveTimer);
  await (c.chain || Promise.resolve());
  if (c.draftId) { await call('deleteDraft', c.draftAcc || c.account, c.draftId).catch(() => {}); c.draftId = null; scheduleCounts(); if (S.folder === 'DRAFT') loadList({ keepSelection: true, silent: true }); }
  if (hasContent(c)) toast('Draft discarded', { action: 'Undo', onAction: () => { c.ver = (c.ver || 0) + 1; fillCompose(c); markDirty(); } });
}
function hideCompose() {
  const c = S.compose;
  if (c) clearTimeout(c.saveTimer);
  hideSuggest();
  $('#schedMenu').hidden = true;
  $('#composeWrap').hidden = true;
  S.compose = null;
}
async function openDraftItem(it) {
  try {
    const d = await call('openDraft', it.account, it.id);
    const html = d.html ? cleanHtml(d.html) : textHtml(d.text || '');
    const reply = !!d.inReplyTo;
    fillCompose({ title: 'Draft', account: it.account, to: d.to, cc: d.cc, bcc: d.bcc, subject: d.subject, bodyHtml: html,
      files: d.attachments || [], fwd: [], draftId: d.draftId, draftAcc: it.account,
      threadId: reply ? d.threadId : null, inReplyTo: d.inReplyTo || null, references: d.references || null,
      // Drafts already hold the signature (Gmail's and Pane's alike).
      sigOn: /gmail_signature/.test(d.html || '') ? false : undefined, caretEnd: true });
  } catch (e) { toast(e.message); }
}

// ----- sending (with undo) -----
const EMAIL_RE = /^[^@\s<>,;"]+@[^@\s<>,;"]+\.[^@\s<>,;"]+$/;
function checkCompose(c) {
  if (!(c.to.trim() || c.cc.trim() || c.bcc.trim())) return 'Add at least one recipient.';
  const bad = [...splitAddrs(c.to), ...splitAddrs(c.cc), ...splitAddrs(c.bcc)].map(addrOf).find((a) => !EMAIL_RE.test(a));
  if (bad) return `Check this address: ${bad}`;
  const size = (c.files || []).reduce((n, f) => n + (f.size || 0), 0) + (c.fwd || []).reduce((n, f) => n + (f.size || 0), 0);
  if (size > 25 * 1048576) return `Attachments add up to ${fmtSize(size)}. Gmail allows 25 MB per email.`;
  return '';
}
function sendCompose() {
  const c = readCompose(); if (!c) return;
  const err = checkCompose(c);
  if (err) { composeError(err); return; }
  if (!c.subject.trim() && !confirm('Send this email without a subject?')) return;
  const account = c.account;
  c.sent = true; // no more draft saves from this window
  hideCompose();
  const secs = Math.max(0, S.settings.undoSeconds ?? 6);
  const timer = setTimeout(async () => {
    await (c.chain || Promise.resolve()); // a draft save in flight finishes first, so the draft can be removed after sending
    try {
      await call('send', account, payloadOf(c));
      c.draftId = null;
      toast('Sent');
      if (c.threadId) {
        S.threads.delete(`${account}|${c.threadId}`);
        const it = cur();
        if (it && S.thread && S.thread.id === c.threadId) openThread(it);
      }
      if (S.folder === 'DRAFT' || S.folder === 'SENT') loadList({ keepSelection: true, silent: true });
      scheduleCounts();
    } catch (e) {
      toast("Couldn't send: " + e.message, { action: 'Edit', ms: 10000, onAction: () => fillCompose(c) });
    }
  }, secs * 1000);
  toast('Sending…', { action: 'Undo', ms: secs * 1000, onAction: () => { clearTimeout(timer); fillCompose(c); } });
}

// ----- schedule send -----
function schedOptions() {
  const now = new Date(), day = now.getDay();
  const at = (d, h) => { const x = new Date(d); x.setHours(h, 0, 0, 0); return +x; };
  const plus = (n) => { const x = new Date(now); x.setDate(now.getDate() + n); return x; };
  const opts = [{ label: 'Tomorrow morning', at: at(plus(1), 8) }, { label: 'Tomorrow afternoon', at: at(plus(1), 13) }];
  const toMon = ((8 - day) % 7) || 7;
  if (toMon > 1) opts.push({ label: 'Monday morning', at: at(plus(toMon), 8) });
  return opts;
}
function openSchedMenu() {
  const m = $('#schedMenu');
  if (!m.hidden) { m.hidden = true; return; }
  $('#schedOptions').innerHTML = schedOptions().map((o) =>
    `<button type="button" class="snooze-opt" data-sched="${o.at}"><span>${esc(o.label)}</span><span class="muted small">${esc(fmtSnooze(o.at))}</span></button>`).join('');
  const d = new Date(Date.now() + 2 * 86400000); d.setHours(9, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  $('#schedAt').value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T09:00`;
  m.hidden = false;
  m.querySelector('.snooze-opt').focus();
}
async function scheduleCompose(at) {
  $('#schedMenu').hidden = true;
  const c = readCompose(); if (!c) return;
  if (!(at > Date.now() + 60000)) { composeError('Pick a time at least a minute from now.'); return; }
  const err = checkCompose(c);
  if (err) { composeError(err); return; }
  clearTimeout(c.saveTimer);
  c.sent = true;
  $('#sendBtn').disabled = true;
  await (c.chain || Promise.resolve());
  try {
    const r = await call('schedule', c.account, at, payloadOf(c), draftSnapshot(c));
    if (S.compose === c) hideCompose();
    loadLabels();
    if (S.folder === 'SCHEDULED' || S.folder === 'DRAFT') loadList({ keepSelection: true, silent: true });
    toast(`Scheduled for ${fmtSnooze(at)}`, { action: 'Undo', onAction: () => editScheduled(r.id) });
  } catch (e) { c.sent = false; $('#sendBtn').disabled = false; composeError(e.message); }
}
async function editScheduled(id, { keepAsDraft = false } = {}) {
  try {
    const r = await call('unschedule', id);
    const c = { ...r.draft, files: r.files || [], fwd: [], draftId: null, draftAcc: null, ver: 1, savedVer: 0 };
    S.schedOpen = null;
    loadLabels();
    if (S.folder === 'SCHEDULED') loadList();
    if (keepAsDraft) {
      await call('saveDraft', c.account, null, payloadOf(c));
      toast("Scheduled send cancelled. It's in Drafts now.");
    } else fillCompose(c);
  } catch (e) { toast(e.message); if (S.folder === 'SCHEDULED') loadList(); }
}
function showScheduled(it) {
  S.thread = null; S.threadToken += 1;
  S.schedOpen = it;
  updateReaderVisibility();
  $('#readerEmpty').hidden = true;
  $('#dock').hidden = true;
  $('#thread').hidden = false;
  $('#thread').innerHTML = `<h2>${esc(it.subject)}</h2>
    <div class="sched-card">
      <div class="sched-when">${icon('clock')}<span>Sends <b>${esc(fmtFull(it.sendAt))}</b></span></div>
      <p class="muted small">${multi() ? esc(accName(it.account)) + ' → ' : 'To '}${esc(it.to)}${it.files ? ` · ${it.files} attachment${it.files === 1 ? '' : 's'}` : ''}</p>
      ${it.snippet ? `<p class="sched-snip">${esc(it.snippet)}</p>` : ''}
      <div class="sched-actions"><button class="btn primary" data-sched-edit="${esc(it.schedId)}">Edit</button><button class="btn" data-sched-cancel="${esc(it.schedId)}">Cancel send</button></div>
      <p class="muted small">Pane sends it at that time while it's open or in the tray. If Pane is closed then, it goes out as soon as Pane starts.</p>
    </div>`;
}

// ----- attachments -----
function renderFiles() {
  const c = S.compose; if (!c) return;
  const all = [...c.files.map((f, i) => ({ key: 'f:' + i, name: f.name, size: f.size })), ...c.fwd.map((a, i) => ({ key: 'w:' + i, name: a.filename, size: a.size }))];
  const box = $('#cFiles');
  box.hidden = !all.length;
  const total = all.reduce((n, f) => n + (f.size || 0), 0);
  box.innerHTML = all.map((f) => {
    const ext = (String(f.name).includes('.') ? f.name.split('.').pop() : 'file').slice(0, 4);
    return `<span class="file-chip" title="${esc(f.name)}"><span class="ext">${esc(ext)}</span><span class="ell">${esc(f.name)}</span><span class="muted small">${esc(fmtSize(f.size || 0))}</span>
      <button type="button" class="file-x" data-unfile="${f.key}" aria-label="Remove ${esc(f.name)}">${icon('x')}</button></span>`;
  }).join('') + (total > 25 * 1048576 ? `<span class="file-warn">${esc(fmtSize(total))} in all. Gmail allows 25 MB.</span>` : '');
}
async function addFiles(work) {
  const c = S.compose; if (!c) return;
  try {
    const list = await work;
    if (S.compose !== c || !list || !list.length) return;
    c.files.push(...list);
    renderFiles(); markDirty();
  } catch (e) { toast(e.message, { ms: 6000 }); }
}
async function addDroppedFiles(fileList) {
  const files = [...(fileList || [])];
  if (!files.length) return;
  const paths = [], loose = [];
  files.forEach((f) => { const p = window.glass.pathForFile(f); if (p) paths.push(p); else loose.push(f); });
  if (paths.length) await addFiles(call('addPaths', paths));
  for (const f of loose) {
    if (f.size > 25 * 1048576) { toast(`${f.name || 'This file'} is bigger than Gmail's 25 MB limit.`); continue; }
    const name = f.name || `pasted-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${(f.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`;
    await addFiles(call('addData', name, f.type, new Uint8Array(await f.arrayBuffer())).then((x) => [x]));
  }
}

// ----- contact suggestions: people you've written to, and people who wrote to you -----
const peopleCache = new Map();
function peopleFor(acc) {
  if (!peopleCache.has(acc)) peopleCache.set(acc, call('contacts', acc).catch(() => { peopleCache.delete(acc); return []; }));
  return peopleCache.get(acc);
}
const SUG = { input: null, items: [], sel: 0, token: 0 };
function addrToken(input) {
  const v = input.value, pos = input.selectionStart ?? v.length;
  const start = v.lastIndexOf(',', pos - 1) + 1;
  return { start, end: pos, text: v.slice(start, pos).trim() };
}
async function suggest(input) {
  const q = addrToken(input).text.toLowerCase();
  if (!q || q.length < 1) { hideSuggest(); return; }
  const my = ++SUG.token;
  const accs = [...new Set([$('#cFrom').value, ...S.accounts.map((a) => a.id)])].filter(Boolean);
  const lists = await Promise.all(accs.map(peopleFor));
  if (my !== SUG.token || !S.compose) return;
  const mine = new Set(S.accounts.map((a) => (a.email || '').toLowerCase()));
  const map = new Map();
  const add = (p, w) => {
    if (!p.email || !/@/.test(p.email)) return;
    const k = p.email.toLowerCase(); if (mine.has(k)) return;
    const e = map.get(k) || { name: '', email: p.email, score: 0 };
    if (p.name && p.name !== p.email && !e.name) e.name = String(p.name).replace(/[",<>]/g, '').trim();
    e.score += w; map.set(k, e);
  };
  lists.flat().forEach((p) => add(p, (p.count || 1) * 3 + (p.last > Date.now() - 30 * 86400000 ? 6 : 0)));
  S.items.forEach((m) => add({ name: m.from, email: m.fromEmail }, 1));
  const taken = new Set(['#cTo', '#cCc', '#cBcc'].flatMap((s) => splitAddrs($(s).value).map(addrOf)));
  const starts = (p) => (p.email.toLowerCase().startsWith(q) || p.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)) ? 1 : 0);
  SUG.items = [...map.values()]
    .filter((p) => !taken.has(p.email.toLowerCase()) && (p.email.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)))
    .sort((a, b) => (starts(b) - starts(a)) || (b.score - a.score)).slice(0, 6);
  if (!SUG.items.length) { hideSuggest(); return; }
  SUG.input = input; SUG.sel = 0;
  const box = $('#cSuggest'), field = input.closest('.field');
  box.style.top = (field.offsetTop + field.offsetHeight - 2) + 'px';
  renderSuggest();
  box.hidden = false;
}
function renderSuggest() {
  $('#cSuggest').innerHTML = SUG.items.map((p, i) => `<button type="button" class="sug ${i === SUG.sel ? 'on' : ''}" data-sug="${i}" role="option" tabindex="-1">
    ${avatarHtml(p.name || p.email, p.email, 'sm')}<span class="sug-text"><b class="ell">${esc(p.name || p.email)}</b>${p.name ? `<span class="ell">${esc(p.email)}</span>` : ''}</span></button>`).join('');
}
function hideSuggest() { $('#cSuggest').hidden = true; SUG.items = []; SUG.token += 1; }
function pickSuggest(i) {
  const p = SUG.items[i], input = SUG.input; if (!p || !input) return;
  const tk = addrToken(input), v = input.value;
  const addr = p.name ? `${p.name} <${p.email}>` : p.email;
  const before = v.slice(0, tk.start).replace(/\s*$/, ''), after = v.slice(tk.end).replace(/^\s*,?\s*/, '');
  input.value = (before ? before + ' ' : '') + addr + ', ' + after;
  const caret = input.value.length - after.length;
  input.setSelectionRange(caret, caret);
  hideSuggest(); input.focus(); markDirty();
}

// ----- formatting -----
let linkRange = null;
function updateFmtState() {
  if (!S.compose || $('#fmtBar').hidden) return;
  ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList'].forEach((cmd) => {
    const b = $(`#fmtBar [data-cmd="${cmd}"]`);
    let on = false; try { on = document.queryCommandState(cmd); } catch {}
    if (b) b.classList.toggle('on', on && editor().contains(getSelection().anchorNode));
  });
  const q = $('#fmtBar [data-cmd="quote"]');
  if (q) { let v = ''; try { v = String(document.queryCommandValue('formatBlock') || '').toLowerCase(); } catch {} q.classList.toggle('on', v === 'blockquote' && editor().contains(getSelection().anchorNode)); }
}
const FMT_SIZES = [['Small', 2], ['Normal', 3], ['Large', 5], ['Huge', 6]];
const FMT_COLORS = ['#e5484d', '#f76808', '#ffb224', '#30a46c', '#12a594', '#3e63dd', '#8e4ec6', '#d6409f', '#8b8d98'];
const FMT_EMOJI = ['😀', '😊', '😂', '😉', '😍', '🥳', '😎', '🤔', '🙏', '👍', '👏', '🙌', '💪', '🎉', '🔥', '✨', '❤️', '💙', '✅', '⭐', '📎', '📅', '📌', '💡', '👋', '🤝', '😅', '😢', '🚀', '☕'];
function openFmtPop(kind, anchor) {
  const pop = $('#fmtPop');
  if (!pop.hidden && pop.dataset.kind === kind) { pop.hidden = true; return; }
  pop.dataset.kind = kind;
  if (kind === 'size') pop.innerHTML = FMT_SIZES.map(([n, v]) => `<button type="button" data-size="${v}">${n}</button>`).join('');
  else if (kind === 'color') pop.innerHTML = '<button type="button" class="sw none" data-color="" title="Default colour" aria-label="Default colour">✕</button>' + FMT_COLORS.map((c) => `<button type="button" class="sw" data-color="${c}" style="--sw:${c}" aria-label="${c}"></button>`).join('');
  else pop.innerHTML = FMT_EMOJI.map((e) => `<button type="button" class="emo" data-emoji="${e}">${e}</button>`).join('');
  pop.hidden = false;
  const bar = $('#fmtBar').getBoundingClientRect(), r = anchor.getBoundingClientRect();
  pop.style.left = Math.max(4, Math.min(r.left - bar.left - 8, bar.width - 290)) + 'px';
}
function fmtApply(fn) {
  if (!editor().contains(getSelection().anchorNode)) editor().focus();
  try { document.execCommand('styleWithCSS', false, true); } catch {}
  fn();
  try { document.execCommand('styleWithCSS', false, false); } catch {}
  $('#fmtPop').hidden = true; updateFmtState(); markDirty();
}
function openLinkBox() {
  const sel = getSelection();
  linkRange = sel.rangeCount && editor().contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
  $('#fmtBar').hidden = false;
  $('#linkBox').hidden = false;
  $('#linkUrl').value = '';
  $('#linkUrl').focus();
}
function applyLink() {
  let url = $('#linkUrl').value.trim();
  $('#linkBox').hidden = true;
  editor().focus();
  const sel = getSelection();
  sel.removeAllRanges();
  if (linkRange) sel.addRange(linkRange);
  else { const r = document.createRange(); r.selectNodeContents(editor()); r.collapse(false); sel.addRange(r); }
  if (!url) return;
  if (!/^(https?:|mailto:)/i.test(url)) url = /@/.test(url) && !/\//.test(url) ? 'mailto:' + url : 'https://' + url;
  if (sel.isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(url)}">${esc(url.replace(/^mailto:/i, ''))}</a>&nbsp;`);
  else document.execCommand('createLink', false, url);
  markDirty();
}

function bindCompose() {
  $('#compose').addEventListener('submit', (e) => { e.preventDefault(); sendCompose(); });
  $('#composeClose').addEventListener('click', () => closeCompose());
  $('#discardBtn').addEventListener('click', () => discardCompose());
  $('#ccToggle').addEventListener('click', () => { $('#ccRow').hidden = false; $('#cCc').focus(); });
  $('#bccToggle').addEventListener('click', () => { $('#bccRow').hidden = false; $('#cBcc').focus(); });
  $('#compose').addEventListener('input', (e) => { if (!e.target.closest('#linkBox, #schedMenu')) markDirty(); });
  $('#compose').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); sendCompose(); return; }
    if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); return; } // Enter in a field never sends
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!$('#cSuggest').hidden) hideSuggest();
      else if (!$('#schedMenu').hidden) $('#schedMenu').hidden = true;
      else if (!$('#linkBox').hidden) { $('#linkBox').hidden = true; editor().focus(); }
      else closeCompose();
    }
  });
  // Addresses: suggestions as you type.
  $$('#compose [data-addr]').forEach((input) => {
    input.addEventListener('input', () => suggest(input));
    input.addEventListener('focus', () => { if (input.value.trim() && !/,\s*$/.test(input.value)) suggest(input); });
    input.addEventListener('blur', () => setTimeout(() => { if (SUG.input === input && !$('#cSuggest').matches(':hover')) hideSuggest(); }, 120));
    input.addEventListener('keydown', (e) => {
      if ($('#cSuggest').hidden || SUG.input !== input) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); SUG.sel = (SUG.sel + (e.key === 'ArrowDown' ? 1 : -1) + SUG.items.length) % SUG.items.length; renderSuggest(); }
      else if (e.key === 'Enter' || e.key === 'Tab') { if (SUG.items.length) { e.preventDefault(); pickSuggest(SUG.sel); } }
    });
  });
  $('#cSuggest').addEventListener('mousedown', (e) => { e.preventDefault(); const b = e.target.closest('[data-sug]'); if (b) pickSuggest(+b.dataset.sug); });
  // Formatting bar.
  $('#fmtToggle').addEventListener('click', () => {
    const show = $('#fmtBar').hidden;
    $('#fmtBar').hidden = !show; $('#fmtToggle').setAttribute('aria-pressed', String(show));
    saveSettings({ fmtHidden: !show }).catch(() => {});
  });
  $('#fmtBar').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  $('#fmtBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cmd]'); if (!b) return;
    if (b.dataset.cmd === 'link') { openLinkBox(); return; }
    if (['size', 'color', 'emoji'].includes(b.dataset.cmd)) { openFmtPop(b.dataset.cmd, b); return; }
    if (b.dataset.cmd === 'quote') {
      fmtApply(() => { let v = ''; try { v = String(document.queryCommandValue('formatBlock') || '').toLowerCase(); } catch {} document.execCommand('formatBlock', false, v === 'blockquote' ? 'div' : 'blockquote'); });
      return;
    }
    $('#fmtPop').hidden = true;
    if (!editor().contains(getSelection().anchorNode)) editor().focus();
    document.execCommand(b.dataset.cmd, false);
    if (b.dataset.cmd === 'removeFormat') document.execCommand('unlink', false);
    updateFmtState(); markDirty();
  });
  $('#fmtPop').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.size) fmtApply(() => document.execCommand('fontSize', false, b.dataset.size));
    else if (b.dataset.color !== undefined) fmtApply(() => {
      if (b.dataset.color) { document.execCommand('foreColor', false, b.dataset.color); $('#fmtClrDot').style.background = b.dataset.color; }
      else { document.execCommand('removeFormat', false); $('#fmtClrDot').style.background = ''; }
    });
    else if (b.dataset.emoji) fmtApply(() => document.execCommand('insertText', false, b.dataset.emoji));
  });
  document.addEventListener('mousedown', (e) => { if (!$('#fmtPop').hidden && !e.target.closest('#fmtBar')) $('#fmtPop').hidden = true; });
  $('#linkUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); applyLink(); } });
  document.addEventListener('selectionchange', () => { if (S.compose) updateFmtState(); });
  editor().addEventListener('keydown', (e) => {
    if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); openLinkBox(); }
  });
  // Pasting a picture attaches it; pasted text keeps its formatting minus anything unsafe.
  editor().addEventListener('paste', (e) => {
    const dt = e.clipboardData; if (!dt) return;
    if (dt.files && dt.files.length) { e.preventDefault(); addDroppedFiles(dt.files); return; }
    const html = dt.getData('text/html');
    if (html) { e.preventDefault(); document.execCommand('insertHTML', false, cleanHtml(html, { display: true })); }
  });
  // Quoted email.
  $('#cQuoteToggle').addEventListener('click', () => { if (S.compose) { S.compose.quoteOpen = true; $('#cQuote').hidden = false; $('#cQuoteToggle').hidden = true; } });
  // Attachments: button, drag and drop.
  $('#attachBtn').addEventListener('click', () => addFiles(call('pickFiles')));
  $('#cFiles').addEventListener('click', (e) => {
    const b = e.target.closest('[data-unfile]'); if (!b || !S.compose) return;
    const [kind, i] = b.dataset.unfile.split(':');
    (kind === 'f' ? S.compose.files : S.compose.fwd).splice(+i, 1);
    renderFiles(); markDirty();
  });
  let dragDepth = 0;
  const form = $('#compose');
  const hasFiles = (e) => [...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files');
  form.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth += 1; $('#dropHint').hidden = false; });
  form.addEventListener('dragover', (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  form.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('#dropHint').hidden = true; });
  form.addEventListener('drop', (e) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth = 0; $('#dropHint').hidden = true; addDroppedFiles(e.dataTransfer.files); });
  // Dropping a file anywhere else must not open it in the window.
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());
  // Schedule send.
  $('#schedBtn').addEventListener('click', openSchedMenu);
  $('#schedMenu').addEventListener('click', (e) => { const b = e.target.closest('[data-sched]'); if (b) scheduleCompose(+b.dataset.sched); });
  $('#schedSet').addEventListener('click', () => scheduleCompose(new Date($('#schedAt').value).getTime()));
  $('#schedAt').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); scheduleCompose(new Date($('#schedAt').value).getTime()); } });
  $('#schedMenu').addEventListener('keydown', (e) => {
    const opts = $$('#schedMenu .snooze-opt'), i = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (opts[i + 1] || opts[0]).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (opts[i - 1] || opts[opts.length - 1]).focus(); }
  });
  document.addEventListener('mousedown', (e) => { if (!$('#schedMenu').hidden && !e.target.closest('#schedMenu, #schedBtn')) $('#schedMenu').hidden = true; });
  window.glass.onScheduleSent(() => {
    loadLabels();
    if (S.folder === 'SCHEDULED' || S.folder === 'SENT') loadList({ keepSelection: true, silent: true });
  });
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
    add('This email', 'Remind me if no reply', () => openRemindMenu(), { ic: 'clock' });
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
  add('View', S.settings.privacy ? 'Privacy blur: turn off' : 'Privacy blur: hide names and subjects', () => saveSettings({ privacy: !S.settings.privacy }), { ic: 'drop' });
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
  $('#remindMenu').hidden = true;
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
  $('#optHello').checked = S.settings.greeting !== false;
  $('#optName').value = S.settings.userName || '';
  $('#optGlass').value = S.settings.glass ?? 50;
  $$('#helloStyles button').forEach((b) => b.classList.toggle('on', b.dataset.hs === (S.settings.helloStyle || 'classic')));
  applyLook();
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
          if (m !== mini) {
            mini = m;
            const sb = $('.sidebar'); sb.classList.add('snap'); setTimeout(() => sb.classList.remove('snap'), 260);
            document.body.classList.toggle('side-mini', mini);
          }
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
  if (it.schedId) return [
    { label: 'Edit', ic: 'pencil', run: () => editScheduled(it.schedId) },
    { label: 'Cancel send (keep as draft)', ic: 'x', run: () => editScheduled(it.schedId, { keepAsDraft: true }) }
  ];
  if (S.folder === 'DRAFT' && !S.search) return [{ label: 'Open draft', ic: 'pencil', run: () => openDraftItem(it) }];
  if (S.picked.size > 1 && S.picked.has(tkey(it))) {
    const n = S.picked.size;
    return [
      S.folder === 'INBOX' && !S.search ? { label: `Archive ${n}`, ic: 'archive', key: 'E', run: () => bulk('archive') } : null,
      { label: `Mark ${n} as read`, ic: 'read', run: () => bulk('read') },
      { label: `Mark ${n} as unread`, ic: 'mail', run: () => bulk('unread') },
      { label: 'Label…', ic: 'tag', key: 'L', run: () => bulk('label', $(`#list .row[data-i="${i}"]`)) },
      S.folder !== 'SPAM' ? { label: `Report ${n} as spam`, ic: 'spam', key: '!', run: () => bulk('spam') } : null,
      '-',
      { label: `Delete ${n}`, ic: 'trash', key: '#', danger: true, run: () => bulk('trash') },
      { label: 'Clear selection', ic: 'x', run: clearPicks }
    ].filter(Boolean);
  }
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
    snoozedView ? { label: it.reminder ? 'Cancel reminder' : 'Unsnooze now', ic: 'snooze', run: () => unsnooze(i) }
      : { label: 'Snooze…', ic: 'snooze', key: 'B', run: () => { const row = $(`#list .row[data-i="${i}"]`); openSnoozeMenu(i, row || $('#snoozeBtn')); } }
  ];
  if (!snoozedView) items.push({ label: 'Remind me if no reply…', ic: 'clock', run: () => { const row = $(`#list .row[data-i="${i}"]`); openRemindMenu(i, row || $('#snoozeBtn')); } });
  if (outOfInbox(it) && S.folder !== 'SENT' && S.folder !== 'DRAFT') items.push({ label: 'Move to Inbox', ic: 'toInbox', key: 'I', run: () => moveToInbox(i) });
  else if (!snoozedView && (it.labelIds || ['INBOX']).includes('INBOX')) items.push({ label: 'Archive', ic: 'archive', key: 'E', run: () => archive('Archived', i) });
  items.push('-', { label: S.picked.has(tkey(it)) ? 'Unselect' : 'Select', ic: 'check', key: 'X', run: () => togglePick(i) });
  items.push({ label: 'Label…', ic: 'tag', key: 'L', run: () => openLabelMenu([it], $(`#list .row[data-i="${i}"]`)) });
  items.push({ label: isMuted(it) ? 'Unmute' : 'Mute', ic: isMuted(it) ? 'unmute' : 'mute', key: 'M', run: () => muteAt(i) });
  if (S.folder !== 'SPAM') items.push({ label: 'Report spam', ic: 'spam', key: '!', run: () => reportSpam(i) });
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
    { label: 'Copy subject', ic: 'copy', run: () => copyText(S.thread.messages[0].subject || '') },
    '-',
    ...(cur() ? [
      { label: 'Label…', ic: 'tag', key: 'L', run: () => openLabelMenu([cur()], $('#dockMore')) },
      { label: isMuted(cur()) ? 'Unmute' : 'Mute', ic: isMuted(cur()) ? 'unmute' : 'mute', key: 'M', run: () => muteAt() },
      S.folder !== 'SPAM' ? { label: 'Report spam', ic: 'spam', key: '!', run: () => reportSpam() } : null
    ].filter(Boolean) : []),
    { label: 'Print', ic: 'print', key: 'Ctrl P', run: printThread }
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
  ['Reading and writing', [['Reply', 'R'], ['Reply all', 'A'], ['Forward', 'F'], ['New message', 'C'], ['Bigger / smaller text', 'Ctrl', '+ / −'], ['Send (in a message)', 'Ctrl', 'Enter'], ['Add a link (in a message)', 'Ctrl', 'K'], ['Print', 'Ctrl', 'P']]],
  ['Tidying up', [['Archive', 'E'], ['Move back to Inbox', 'I'], ['Snooze', 'B'], ['Star', 'S'], ['Mark unread', 'U'], ['Delete', '#'], ['Label', 'L'], ['Mute a conversation', 'M'], ['Report spam', '!']]],
  ['Several at once', [['Select / unselect', 'X'], ['Select many', 'Ctrl', 'click'], ['Select a range', 'Shift', 'click'], ['Select all', 'Ctrl', 'A'], ['Clear selection', 'Esc']]],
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
    const remindOpt = t.closest('[data-remind]');
    if (remindOpt) { doRemind(+remindOpt.dataset.remind); return; }
    if (!$('#remindMenu').hidden && !t.closest('#remindMenu') && !t.closest('#ctxMenu')) $('#remindMenu').hidden = true;
    if (!$('#snoozeMenu').hidden && !t.closest('#snoozeMenu') && !t.closest('#snoozeBtn') && !t.closest('[data-quick=snooze]') && !t.closest('#ctxMenu')) $('#snoozeMenu').hidden = true;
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
    const pk = t.closest('[data-pick]');
    if (pk) { togglePick(+pk.closest('.row').dataset.i, e.shiftKey); return; }
    const row = t.closest('#list .row');
    if (row) {
      if (e.ctrlKey || e.metaKey) { togglePick(+row.dataset.i); return; }
      if (e.shiftKey && S.pickAnchor >= 0) { togglePick(+row.dataset.i, true); return; }
      select(+row.dataset.i); return;
    }
    const se = t.closest('[data-sched-edit]');
    if (se) { editScheduled(se.dataset.schedEdit); return; }
    const sc = t.closest('[data-sched-cancel]');
    if (sc) { editScheduled(sc.dataset.schedCancel, { keepAsDraft: true }); return; }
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

  // Tabs: a glass pill slides between them; drag it with the mouse or scroll the wheel over it.
  const tabsEl = $('#tabs');
  const thumb = document.createElement('i');
  thumb.className = 'tab-thumb'; thumb.setAttribute('aria-hidden', 'true');
  tabsEl.prepend(thumb);
  const tabBtns = () => [...tabsEl.querySelectorAll('[data-cat]')];
  const placeThumb = (instant) => {
    const on = tabsEl.querySelector('[data-cat].on'); if (!on || tabsEl.hidden || !on.offsetWidth) return;
    if (instant) thumb.style.transition = 'none';
    thumb.style.width = on.offsetWidth + 'px';
    thumb.style.transform = `translateX(${on.offsetLeft}px)`;
    if (instant) { void thumb.offsetWidth; thumb.style.transition = ''; }
  };
  const pickTab = (b) => {
    if (!b) return;
    const changed = S.category !== b.dataset.cat;
    S.category = b.dataset.cat;
    tabBtns().forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    placeThumb(false);
    if (changed) loadList();
  };
  new ResizeObserver(() => placeThumb(true)).observe(tabsEl);
  new MutationObserver(() => placeThumb(false)).observe(tabsEl, { attributes: true, attributeFilter: ['class'], subtree: true });
  placeThumb(true);
  let tabDrag = null, tabDragged = false;
  tabsEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    tabDrag = { x: e.clientX, left: parseFloat((thumb.style.transform.match(/-?[\d.]+/) || [0])[0]), moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!tabDrag) return;
    const dx = e.clientX - tabDrag.x;
    if (!tabDrag.moved && Math.abs(dx) < 5) return;
    if (!tabDrag.moved) { tabDrag.moved = true; tabsEl.classList.add('dragging'); tabsEl.setPointerCapture?.(e.pointerId); thumb.style.transition = 'none'; }
    const btns = tabBtns(), first = btns[0], last = btns[btns.length - 1];
    const max = last.offsetLeft + last.offsetWidth - thumb.offsetWidth;
    const x = Math.max(first.offsetLeft, Math.min(max, tabDrag.left + dx));
    thumb.style.transform = `translateX(${x}px)`;
    const mid = x + thumb.offsetWidth / 2;
    const near = btns.find((b) => mid >= b.offsetLeft && mid < b.offsetLeft + b.offsetWidth) || last;
    btns.forEach((b) => b.classList.toggle('hot', b === near));
  });
  window.addEventListener('pointerup', () => {
    if (!tabDrag) return;
    const moved = tabDrag.moved; tabDrag = null;
    if (!moved) return;
    tabDragged = true; setTimeout(() => { tabDragged = false; }, 0);
    tabsEl.classList.remove('dragging'); thumb.style.transition = '';
    const hot = tabsEl.querySelector('.hot'); tabBtns().forEach((b) => b.classList.remove('hot'));
    pickTab(hot || tabsEl.querySelector('[data-cat].on'));
  });
  tabsEl.addEventListener('click', (e) => {
    if (tabDragged) return;
    pickTab(e.target.closest('[data-cat]'));
  });
  let wheelAt = 0;
  tabsEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (Date.now() - wheelAt < 280) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!d) return;
    const btns = tabBtns(), i = btns.findIndex((b) => b.classList.contains('on'));
    const n = btns[Math.max(0, Math.min(btns.length - 1, i + (d > 0 ? 1 : -1)))];
    if (n && n !== btns[i]) { wheelAt = Date.now(); pickTab(n); }
  }, { passive: false });
  tabsEl.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const btns = tabBtns(), i = btns.findIndex((b) => b.classList.contains('on'));
    const n = btns[i + (e.key === 'ArrowRight' ? 1 : -1)]; if (n) { e.preventDefault(); pickTab(n); n.focus(); }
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
  $('#remindCustom').addEventListener('submit', (e) => { e.preventDefault(); doRemind(new Date($('#remindAt').value).getTime()); });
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

  bindCompose();
  // Several emails at once.
  $('#bulkActions').addEventListener('click', (e) => { const b = e.target.closest('[data-bulk]'); if (b) bulk(b.dataset.bulk, b); });
  $('#bulkClose').addEventListener('click', clearPicks);
  $('#pickAll').addEventListener('click', pickAll);
  // Labels.
  $('#labelOpts').addEventListener('click', (e) => { const b = e.target.closest('[data-label]'); if (b) toggleLabel(b.dataset.label); });
  $('#labelNew').addEventListener('submit', (e) => { e.preventDefault(); createLabel($('#labelNewName').value); });
  $('#labelMenu').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideLabelMenu(); return; }
    const opts = $$('#labelMenu .label-opt'), i = opts.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); (opts[i + 1] || $('#labelNewName')).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (opts[i - 1] || opts[opts.length - 1]).focus(); }
  });
  document.addEventListener('mousedown', (e) => { if (!$('#labelMenu').hidden && !e.target.closest('#labelMenu, #ctxMenu, [data-bulk], #dockMore')) hideLabelMenu(); });
  $('#dockMore').addEventListener('click', () => {
    const r = $('#dockMore').getBoundingClientRect(), items = readerMenu();
    if (items) showCtx(r.right - 240, r.top - 12 - 36 * items.filter((x) => x !== '-').length, '', items);
  });

  $('#settingsBtn').addEventListener('click', () => ($('#settings').hidden ? openSettings() : ($('#settings').hidden = true)));
  $('#addAccountBtn').addEventListener('click', addAccountFlow);
  $('#wallChips').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) saveSettings({ wallpaper: b.dataset.w }); });
  $('#optDarken').addEventListener('change', async (e) => { await saveSettings({ darkenEmails: e.target.checked }); renderThread(); });
  $('#optImages').addEventListener('change', async (e) => { await saveSettings({ loadRemoteImages: e.target.checked }); renderThread(); });
  $('#optNotify').addEventListener('change', (e) => saveSettings({ notifications: e.target.checked }));
  $('#optLogos').addEventListener('change', async (e) => { await saveSettings({ senderLogos: e.target.checked }); renderList(); renderThread(); });
  $('#optHello').addEventListener('change', (e) => saveSettings({ greeting: e.target.checked }));
  $('#accents').addEventListener('click', (e) => { const b = e.target.closest('button[data-accent]'); if (b) saveSettings({ accent: b.dataset.accent }); });
  $('#accents').addEventListener('click', (e) => { const b = e.target.closest('#accentCustom'); if (b) openAccentPop(b); else closeAccentPop(); });
  document.addEventListener('mousedown', (e) => { if ($('#accentPop') && !e.target.closest('#accentPop, #accentCustom')) closeAccentPop(); });
  $('#fontChoices').addEventListener('click', (e) => { const b = e.target.closest('[data-font]'); if (b) saveSettings({ font: b.dataset.font }); });
  $('#sizeChoices').addEventListener('click', (e) => { const b = e.target.closest('[data-size]'); if (b) saveSettings({ uiSize: Number(b.dataset.size) }); });
  $('#optPrivacy').addEventListener('change', (e) => saveSettings({ privacy: e.target.checked }));
  initSidebarFit();
  $('#optGlass').addEventListener('input', (e) => { S.settings.glass = +e.target.value; applyLook(); });
  $('#optGlass').addEventListener('change', (e) => saveSettings({ glass: +e.target.value }));
  $('#helloStyles').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-hs]'); if (!b) return;
    await saveSettings({ helloStyle: b.dataset.hs });
    $$('#helloStyles button').forEach((x) => x.classList.toggle('on', x === b));
    closeHello(); setTimeout(() => playHello(true), 480);
  });
  $('#helloPreview').addEventListener('click', () => { closeHello(); setTimeout(() => playHello(true), 480); });
  $('#optName').addEventListener('change', (e) => saveSettings({ userName: e.target.value.trim() }));
  $('#optName').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); });
  $('#hello').addEventListener('click', closeHello);
  document.addEventListener('keydown', (e) => { if (!$('#hello').hidden) { closeHello(); e.stopPropagation(); } }, true);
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

  // Clicking a new-mail pop-up opens that email.
  window.glass.onOpenThread(async (t) => {
    if (!t || !t.threadId || S.compose) return;
    try {
      if (multi() && t.account) selectView(t.account);
      selectFolder('INBOX');
      for (let n = 0; n < 24; n++) {
        const i = S.items.findIndex((x) => x.threadId === t.threadId && (!t.account || x.account === t.account));
        if (i >= 0) { select(i); return; }
        await new Promise((r) => setTimeout(r, 250));
      }
    } catch {}
  });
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
    // The compose window handles its own keys (Ctrl+B is bold there).
    if (!$('#composeWrap').hidden) return;
    if (!$('#labelMenu').hidden) { if (k === 'Escape') { e.preventDefault(); hideLabelMenu(); } return; }
    if (e.ctrlKey && k.toLowerCase() === 'p') { e.preventDefault(); if (S.thread) printThread(); return; }
    if (e.ctrlKey && k.toLowerCase() === 'b') { e.preventDefault(); toggleSideMini(); return; }
    if (!$('#ctxMenu').hidden && k === 'Escape') { hideCtx(); return; }
    if (e.ctrlKey && k.toLowerCase() === 'k') { e.preventDefault(); $('#paletteWrap').hidden ? openPalette() : closePalette(); return; }
    if (e.ctrlKey && (k === '=' || k === '+')) { e.preventDefault(); stepZoom(1); return; }
    if (e.ctrlKey && (k === '-' || k === '_')) { e.preventDefault(); stepZoom(-1); return; }
    if (e.ctrlKey && k === '0') { e.preventDefault(); stepZoom(0); return; }
    if (!$('#paletteWrap').hidden || $('#app').hidden || !$('#composeWrap').hidden) return;
    if (!$('#remindMenu').hidden) {
      const opts = $$('#remindMenu .snooze-opt'), i = opts.indexOf(document.activeElement);
      if (k === 'Escape') { $('#remindMenu').hidden = true; }
      else if (k === 'ArrowDown') { e.preventDefault(); (opts[i + 1] || opts[0]).focus(); }
      else if (k === 'ArrowUp') { e.preventDefault(); (opts[i - 1] || opts[opts.length - 1]).focus(); }
      return;
    }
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
    const typing = e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
    if (!typing && e.ctrlKey && k.toLowerCase() === 'a' && S.items.length && !$('#app').hidden) { e.preventDefault(); pickAll(); return; }
    if (typing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (k === 'Escape') {
      if (S.picked.size) clearPicks();
      else if (S.zen) exitZen();
      else if (!$('#settings').hidden) $('#settings').hidden = true;
      else if (!$('#snoozeMenu').hidden) $('#snoozeMenu').hidden = true;
      else if (!$('#remindMenu').hidden) $('#remindMenu').hidden = true;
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
    if (k === 'x' && !S.zen) { e.preventDefault(); if (S.sel >= 0) togglePick(S.sel); return; }
    // With emails ticked, these act on all of them.
    if (S.picked.size) {
      const map = { e: 'archive', '#': 'trash', Delete: 'trash', '!': 'spam', l: 'label', s: 'star', u: 'unread', I: 'read', i: 'inbox' };
      if (map[k]) { e.preventDefault(); bulk(map[k], map[k] === 'label' ? $('#bulkBar') : undefined); return; }
    }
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
    else if (k === '!') reportSpam();
    else if (k === 'm' && !S.zen) muteAt();
    else if (k === 'l') { e.preventDefault(); openLabelMenu([cur()], labelAnchor(S.sel)); }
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
  applyLook();
  applyLayout();
  applySideMini();
  if (st.signedIn && S.accounts.length) showApp(); else showSetup();
  updateBadge();
})();
