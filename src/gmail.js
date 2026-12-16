// Gmail REST API client (https://developers.google.com/gmail/api/reference/rest). Every call names an account.
const auth = require('./auth');
const { webFetch } = require('./web');

const ROOT = 'https://gmail.googleapis.com';
const BASE = ROOT + '/gmail/v1/users/me';

async function request(acc, url, opts = {}, retried = false) {
  const token = await auth.getAccessToken(acc);
  const headers = { Authorization: 'Bearer ' + token, ...(opts.headers || {}) };
  if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const res = await webFetch(url, { ...opts, headers });
  if (res.status === 401 && !retried) { auth.invalidate(acc); return request(acc, url, opts, true); }
  if (!res.ok) {
    let msg = `Gmail error ${res.status}`;
    try { const j = await res.json(); if (j.error && j.error.message) msg = j.error.message; } catch {}
    throw new Error(msg);
  }
  return res;
}
async function api(acc, path, opts) {
  const res = await request(acc, BASE + path, opts);
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const qs = (o) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) v.forEach((x) => p.append(k, x)); else p.append(k, v);
  }
  const s = p.toString();
  return s ? '?' + s : '';
};

// Up to 50 GETs in one HTTP round trip (Gmail batch endpoint). Falls back to parallel requests on failure.
async function batchGet(acc, paths) {
  if (!paths.length) return [];
  try {
    const boundary = 'glassmail' + Date.now().toString(36);
    const body = paths.map((p, i) =>
      `--${boundary}\r\nContent-Type: application/http\r\nContent-ID: <i${i}>\r\n\r\nGET /gmail/v1/users/me${p}\r\n\r\n`).join('') + `--${boundary}--`;
    const res = await request(acc, ROOT + '/batch/gmail/v1', {
      method: 'POST', body, headers: { 'Content-Type': `multipart/mixed; boundary=${boundary}` }
    });
    const ct = res.headers.get('content-type') || '';
    const rb = (/boundary=("?)([^";]+)\1/.exec(ct) || [])[2];
    const text = await res.text();
    if (!rb) throw new Error('bad batch');
    const out = new Array(paths.length).fill(null);
    for (const part of text.split('--' + rb)) {
      const idm = /Content-ID:\s*<response-i(\d+)>/i.exec(part);
      if (!idm) continue;
      const status = /HTTP\/1\.1 (\d+)/.exec(part);
      if (!status || status[1] !== '200') continue;
      const s = part.indexOf('{'), e = part.lastIndexOf('}');
      if (s >= 0 && e > s) { try { out[+idm[1]] = JSON.parse(part.slice(s, e + 1)); } catch {} }
    }
    if (out.every((x) => x === null)) throw new Error('empty batch');
    return out;
  } catch (e) {
    if (e.code === 'AUTH_REQUIRED') throw e;
    return Promise.all(paths.map((p) => api(acc, p).catch(() => null)));
  }
}

const decodeB64 = (data) => Buffer.from(data || '', 'base64url').toString('utf8');
const header = (headers, name) => {
  const h = (headers || []).find((x) => x.name.toLowerCase() === name.toLowerCase());
  return h ? h.value : '';
};
const decodeEntities = (s) => String(s || '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function parseAddress(v) {
  const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(v || '');
  if (m) return { name: m[1].trim() || m[2], email: m[2].trim() };
  return { name: (v || '').trim(), email: (v || '').trim() };
}

// ---------- profile, labels, counts ----------
const profile = (acc) => api(acc, '/profile');

async function labels(acc) {
  const [{ labels: all = [] }, ...sys] = await Promise.all([
    api(acc, '/labels'),
    ...['INBOX', 'DRAFT', 'SPAM'].map((id) => api(acc, '/labels/' + id).catch(() => null))
  ]);
  const user = all
    .filter((l) => l.type === 'user' && l.labelListVisibility !== 'labelHide')
    .map((l) => ({ id: l.id, name: l.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    user,
    counts: {
      INBOX: sys[0] ? sys[0].messagesUnread : 0,
      DRAFT: sys[1] ? sys[1].messagesTotal : 0,
      SPAM: sys[2] ? sys[2].messagesUnread : 0
    }
  };
}

// ---------- listing ----------
function summarize(m) {
  const h = m.payload ? m.payload.headers : [];
  const from = parseAddress(header(h, 'From'));
  const to = parseAddress(header(h, 'To'));
  const labelIds = m.labelIds || [];
  return {
    id: m.id,
    threadId: m.threadId,
    from: from.name,
    fromEmail: from.email,
    to: to.name,
    subject: header(h, 'Subject') || '(no subject)',
    snippet: decodeEntities(m.snippet),
    date: Number(m.internalDate),
    unread: labelIds.includes('UNREAD'),
    starred: labelIds.includes('STARRED'),
    labelIds
  };
}

const META = qs({ format: 'metadata', metadataHeaders: ['From', 'To', 'Subject'], fields: 'id,threadId,labelIds,snippet,internalDate,payload/headers' });

// Many Google Workspace (work/school) accounts have Gmail's Primary/Updates/Promotions tabs turned off.
// Their mail is never put in a category, so "category:primary" finds nothing. Check once per account.
const tabsCache = new Map();
async function usesTabs(acc) {
  const hit = tabsCache.get(acc);
  if (hit && Date.now() - hit.at < 30 * 60000) return hit.on;
  const [personal, inbox] = await Promise.all([
    api(acc, '/labels/CATEGORY_PERSONAL').catch(() => null),
    api(acc, '/labels/INBOX').catch(() => null)
  ]);
  const inboxTotal = (inbox && inbox.messagesTotal) || 0;
  const on = !!(personal && personal.messagesTotal) || inboxTotal === 0;
  tabsCache.set(acc, { on, at: Date.now() });
  return on;
}

// Primary = everything in the inbox that isn't Updates or Promotions (Gmail's own definition). Asking for
// "category:primary" would hide Forums and Social mail (mailing lists, college notices…), which Pane has no tab for.
const PRIMARY = '-category:updates -category:promotions';

async function list(acc, { label, q, pageToken, max = 30, noTabs = false }) {
  if (label === 'INBOX' && /\bcategory:\w+/.test(q || '')) {
    if (noTabs || !(await usesTabs(acc))) {
      // No tabs: Primary shows the whole inbox; Updates and Promotions have nothing for this account.
      if (!/\bcategory:primary\b/.test(q)) return { items: [], nextPageToken: null };
      q = q.replace(/\bcategory:primary\b/, '').trim();
    } else {
      q = q.replace(/\bcategory:primary\b/, PRIMARY).trim();
    }
  }
  const path = '/messages' + qs({ labelIds: label || undefined, q, pageToken, maxResults: max, fields: 'messages(id),nextPageToken' });
  // Google occasionally answers with an empty body (seen on some Workspace/school accounts): ask once more.
  const res = (await api(acc, path)) || (await api(acc, path)) || {};
  const ids = (res.messages || []).map((m) => m.id);
  const metas = await batchGet(acc, ids.map((id) => `/messages/${id}${META}`));
  return { items: metas.filter(Boolean).map(summarize), nextPageToken: res.nextPageToken || null };
}

// Fetch summaries for specific thread ids (used by the Snoozed view).
async function threadSummaries(acc, threadIds) {
  const res = await batchGet(acc, threadIds.map((id) =>
    `/threads/${id}` + qs({ format: 'metadata', metadataHeaders: ['From', 'To', 'Subject'] })));
  return res.filter((t) => t && t.messages && t.messages.length).map((t) => summarize(t.messages[t.messages.length - 1]));
}

// ---------- reading a thread ----------
function walk(part, out) {
  if (!part) return;
  const mime = (part.mimeType || '').toLowerCase();
  const filename = part.filename;
  const cid = header(part.headers, 'Content-ID').replace(/[<>]/g, '');
  if (part.body && part.body.attachmentId && (filename || cid)) {
    out.attachments.push({
      attachmentId: part.body.attachmentId,
      filename: filename || 'inline',
      mimeType: mime,
      size: part.body.size || 0,
      cid,
      inline: !!cid && /^image\//.test(mime) && !/attachment/i.test(header(part.headers, 'Content-Disposition'))
    });
  } else if (mime === 'text/html' && part.body && part.body.data && !out.html) {
    out.html = decodeB64(part.body.data);
  } else if (mime === 'text/plain' && part.body && part.body.data && !out.text) {
    out.text = decodeB64(part.body.data);
  }
  (part.parts || []).forEach((p) => walk(p, out));
}

async function inlineImages(acc, messageId, html, atts) {
  const inline = atts.filter((a) => a.inline && a.cid && a.size < 3 * 1024 * 1024 && html.includes('cid:' + a.cid));
  await Promise.all(inline.map(async (a) => {
    try {
      const { data } = await api(acc, `/messages/${messageId}/attachments/${a.attachmentId}`);
      html = html.split('cid:' + a.cid).join(`data:${a.mimeType};base64,${Buffer.from(data, 'base64url').toString('base64')}`);
    } catch {}
  }));
  return html;
}

// List-Unsubscribe: "<https://…>, <mailto:…>" plus List-Unsubscribe-Post for RFC 8058 one-click.
function unsubscribeInfo(h) {
  const raw = header(h, 'List-Unsubscribe');
  if (!raw) return null;
  const links = [...raw.matchAll(/<([^>]+)>/g)].map((m) => m[1].trim());
  const http = links.find((l) => /^https:/i.test(l));
  const mailto = links.find((l) => /^mailto:/i.test(l));
  const oneClick = /List-Unsubscribe=One-Click/i.test(header(h, 'List-Unsubscribe-Post'));
  if (!http && !mailto) return null;
  return { http: http || null, mailto: mailto || null, oneClick: !!(http && oneClick) };
}

async function thread(acc, threadId) {
  const t = await api(acc, `/threads/${threadId}` + qs({ format: 'full' }));
  const messages = await Promise.all((t.messages || []).map(async (m) => {
    const out = { html: '', text: '', attachments: [] };
    walk(m.payload, out);
    if (out.html) out.html = await inlineImages(acc, m.id, out.html, out.attachments);
    const h = m.payload.headers;
    return {
      ...summarize(m),
      toLine: header(h, 'To'),
      ccLine: header(h, 'Cc'),
      replyTo: header(h, 'Reply-To'),
      messageIdHeader: header(h, 'Message-ID') || header(h, 'Message-Id'),
      references: header(h, 'References'),
      unsubscribe: unsubscribeInfo(h),
      html: out.html,
      text: out.text,
      attachments: out.attachments.filter((a) => !a.inline)
    };
  }));
  return { id: t.id, messages };
}

// ---------- actions ----------
const modify = (acc, id, add = [], remove = []) =>
  api(acc, `/messages/${id}/modify`, { method: 'POST', body: JSON.stringify({ addLabelIds: add, removeLabelIds: remove }) });
const modifyThread = (acc, id, add = [], remove = []) =>
  api(acc, `/threads/${id}/modify`, { method: 'POST', body: JSON.stringify({ addLabelIds: add, removeLabelIds: remove }) });
const trashThread = (acc, id) => api(acc, `/threads/${id}/trash`, { method: 'POST' });
const untrashThread = (acc, id) => api(acc, `/threads/${id}/untrash`, { method: 'POST' });

async function attachment(acc, messageId, attachmentId) {
  const { data } = await api(acc, `/messages/${messageId}/attachments/${attachmentId}`);
  return Buffer.from(data, 'base64url');
}

// ---------- sending ----------
const encodeHeader = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`);
const clean = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim();

// The account's Gmail signature (HTML), from Gmail's own settings. Cached for 10 minutes.
const sigCache = new Map();
async function signature(acc) {
  const hit = sigCache.get(acc);
  if (hit && Date.now() - hit.at < 10 * 60000) return hit.html;
  const r = (await api(acc, '/settings/sendAs')) || {};
  const list = r.sendAs || [];
  const me = list.find((s) => s.isPrimary) || list.find((s) => s.isDefault) || list[0];
  const html = (me && me.signature) || '';
  sigCache.set(acc, { html, at: Date.now() });
  return html;
}

const b64lines = (s) => Buffer.from(String(s || ''), 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n');

async function send(acc, { to, cc, bcc, subject, body, html, threadId, inReplyTo, references }) {
  if (!clean(to)) throw new Error('Add at least one recipient.');
  const head = [
    `To: ${clean(to)}`,
    cc && clean(cc) ? `Cc: ${clean(cc)}` : null,
    bcc && clean(bcc) ? `Bcc: ${clean(bcc)}` : null,
    `Subject: ${encodeHeader(clean(subject))}`,
    inReplyTo ? `In-Reply-To: ${clean(inReplyTo)}` : null,
    inReplyTo ? `References: ${clean([references, inReplyTo].filter(Boolean).join(' '))}` : null,
    'MIME-Version: 1.0'
  ].filter(Boolean);
  if (html) {
    // Text and HTML versions of the same message (the HTML one carries the signature's formatting).
    const b = 'pane_' + Math.random().toString(36).slice(2);
    const mime = head.concat([`Content-Type: multipart/alternative; boundary="${b}"`]).join('\r\n') + '\r\n\r\n' +
      `--${b}\r\nContent-Type: text/plain; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64lines(body)}\r\n` +
      `--${b}\r\nContent-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64lines(html)}\r\n` +
      `--${b}--\r\n`;
    const raw = Buffer.from(mime, 'utf8').toString('base64url');
    return api(acc, '/messages/send', { method: 'POST', body: JSON.stringify(threadId ? { raw, threadId } : { raw }) });
  }
  return sendPlain(acc, { to, cc, bcc, subject, body, threadId, inReplyTo, references });
}

async function sendPlain(acc, { to, cc, bcc, subject, body, threadId, inReplyTo, references }) {
  const lines = [
    `To: ${clean(to)}`,
    cc && clean(cc) ? `Cc: ${clean(cc)}` : null,
    bcc && clean(bcc) ? `Bcc: ${clean(bcc)}` : null,
    `Subject: ${encodeHeader(clean(subject))}`,
    inReplyTo ? `In-Reply-To: ${clean(inReplyTo)}` : null,
    inReplyTo ? `References: ${clean([references, inReplyTo].filter(Boolean).join(' '))}` : null,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64'
  ].filter(Boolean);
  const bodyB64 = Buffer.from(String(body || ''), 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n');
  const raw = Buffer.from(lines.join('\r\n') + '\r\n\r\n' + bodyB64, 'utf8').toString('base64url');
  return api(acc, '/messages/send', { method: 'POST', body: JSON.stringify(threadId ? { raw, threadId } : { raw }) });
}

module.exports = { profile, labels, list, threadSummaries, thread, modify, modifyThread, trashThread, untrashThread, attachment, send, signature };
