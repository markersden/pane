// Gmail REST API client (https://developers.google.com/gmail/api/reference/rest). Every call names an account.
const auth = require('./auth');
const { webFetch } = require('./web');

const ROOT = 'https://gmail.googleapis.com';
const BASE = ROOT + '/gmail/v1/users/me';
const UPLOAD = ROOT + '/upload/gmail/v1/users/me';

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

// Gmail doesn't hand out your display name to a mail app, but it's on the "From" line of what you've sent.
async function myName(acc) {
  const l = await api(acc, '/messages' + qs({ labelIds: 'SENT', maxResults: 1 }));
  const id = ((l.messages || [])[0] || {}).id;
  if (!id) return '';
  const m = await api(acc, `/messages/${id}` + qs({ format: 'metadata', metadataHeaders: 'From' }));
  const from = parseAddress(header(m.payload.headers, 'From'));
  return from.name && !from.name.includes('@') ? from.name : '';
}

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

// Some senders (and Gmail itself) mark pictures used inside the email as attachments. If the email shows it
// with cid:, it belongs in the email.
function markInline(out) {
  for (const a of out.attachments) if (a.cid && /^image\//.test(a.mimeType) && out.html.includes('cid:' + a.cid)) a.inline = true;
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
    markInline(out);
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

// ---------- writing: one MIME builder for sending, drafts and scheduled mail ----------
const encodeHeader = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`);
const clean = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim();
const b64lines = (buf) => Buffer.from(buf).toString('base64').replace(/(.{76})/g, '$1\r\n');
const boundary = () => 'pane_' + require('crypto').randomBytes(9).toString('hex');
// RFC 2231 file names (non-English names keep working).
const fileParam = (name) => {
  const n = String(name || 'file').replace(/[\r\n"\\]+/g, '_');
  return /^[\x20-\x7e]*$/.test(n) ? `filename="${n}"` : `filename*=UTF-8''${encodeURIComponent(n)}`;
};

// msg: { to, cc, bcc, subject, body (plain text), html?, inReplyTo?, references?, attachments?: [{ name, mimeType, data: Buffer }] }
function buildMime(msg) {
  const head = [
    msg.from && clean(msg.from) ? `From: ${clean(msg.from)}` : null,
    msg.to && clean(msg.to) ? `To: ${clean(msg.to)}` : null,
    msg.cc && clean(msg.cc) ? `Cc: ${clean(msg.cc)}` : null,
    msg.bcc && clean(msg.bcc) ? `Bcc: ${clean(msg.bcc)}` : null,
    `Subject: ${encodeHeader(clean(msg.subject))}`,
    msg.inReplyTo ? `In-Reply-To: ${clean(msg.inReplyTo)}` : null,
    msg.inReplyTo ? `References: ${clean([msg.references, msg.inReplyTo].filter(Boolean).join(' '))}` : null,
    'MIME-Version: 1.0'
  ].filter(Boolean);
  const text = Buffer.from(String(msg.body || ''), 'utf8');
  const textPart = `Content-Type: text/plain; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64lines(text)}\r\n`;
  let bodyPart;
  if (msg.html) {
    // Pictures embedded in the HTML (signature logos, pasted images) go as inline parts the email points to
    // with cid:, so every mail app shows them in place instead of as a separate file.
    const pics = [];
    const html = String(msg.html).replace(/(<img\b[^>]*?\bsrc\s*=\s*)(["'])data:(image\/[a-z0-9.+-]+);base64,([^"']+)\2/gi, (all, pre, q, type, data) => {
      const cid = `pane${pics.length}.${require('crypto').randomBytes(6).toString('hex')}@pane`;
      const ext = (type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/\+.*/, '');
      pics.push({ cid, type, data: Buffer.from(data.replace(/\s+/g, ''), 'base64'), name: `image${pics.length + 1}.${ext}` });
      return `${pre}${q}cid:${cid}${q}`;
    });
    const b = boundary();
    const alt = `Content-Type: multipart/alternative; boundary="${b}"\r\n\r\n` +
      `--${b}\r\n${textPart}` +
      `--${b}\r\nContent-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64lines(Buffer.from(html, 'utf8'))}\r\n` +
      `--${b}--\r\n`;
    if (pics.length) {
      const r = boundary();
      bodyPart = `Content-Type: multipart/related; boundary="${r}"\r\n\r\n--${r}\r\n${alt}` +
        pics.map((p) => `--${r}\r\nContent-Type: ${p.type}; name="${p.name}"\r\nContent-Disposition: inline; filename="${p.name}"\r\n` +
          `Content-ID: <${p.cid}>\r\nX-Attachment-Id: ${p.cid.split('@')[0]}\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64lines(p.data)}\r\n`).join('') +
        `--${r}--\r\n`;
    } else bodyPart = alt;
  } else bodyPart = textPart;
  const atts = msg.attachments || [];
  let mime;
  if (atts.length) {
    const b = boundary();
    mime = head.join('\r\n') + `\r\nContent-Type: multipart/mixed; boundary="${b}"\r\n\r\n` +
      `--${b}\r\n${bodyPart}` +
      atts.map((a) => `--${b}\r\nContent-Type: ${clean(a.mimeType) || 'application/octet-stream'}; name="${encodeHeader(String(a.name || 'file').replace(/[\r\n"\\]+/g, '_'))}"\r\n` +
        `Content-Disposition: attachment; ${fileParam(a.name)}\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64lines(a.data)}\r\n`).join('') +
      `--${b}--\r\n`;
  } else mime = head.join('\r\n') + '\r\n' + bodyPart;
  return Buffer.from(mime, 'utf8').toString('base64url');
}

async function send(acc, msg) {
  if (!clean(msg.to) && !clean(msg.cc) && !clean(msg.bcc)) throw new Error('Add at least one recipient.');
  return sendRaw(acc, buildMime(msg), msg.threadId);
}
// Gmail's plain endpoints only take small messages. Bigger ones (attachments) go through its upload
// endpoint as a multipart/related request: the JSON part, then the email itself (up to 35 MB).
const BIG = 3 * 1024 * 1024;
async function uploadMessage(acc, path, method, raw, meta) {
  const b = boundary();
  const body = Buffer.concat([
    Buffer.from(`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: message/rfc822\r\n\r\n`, 'utf8'),
    Buffer.from(raw, 'base64url'),
    Buffer.from(`\r\n--${b}--\r\n`, 'utf8')
  ]);
  const res = await request(acc, UPLOAD + path + '?uploadType=multipart', { method, body, headers: { 'Content-Type': `multipart/related; boundary=${b}` } });
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
const sendRaw = (acc, raw, threadId) => (raw.length > BIG
  ? uploadMessage(acc, '/messages/send', 'POST', raw, threadId ? { threadId } : {})
  : api(acc, '/messages/send', { method: 'POST', body: JSON.stringify(threadId ? { raw, threadId } : { raw }) }));

// ---------- drafts (Gmail's own, so they show up in Gmail too) ----------
async function saveDraft(acc, draftId, msg) {
  const raw = buildMime(msg);
  const thread = msg.threadId ? { threadId: msg.threadId } : {};
  let r;
  if (raw.length > BIG) {
    r = await uploadMessage(acc, draftId ? `/drafts/${draftId}` : '/drafts', draftId ? 'PUT' : 'POST', raw, draftId ? { id: draftId, message: thread } : { message: thread });
  } else {
    const message = { raw, ...thread };
    r = draftId
      ? await api(acc, `/drafts/${draftId}`, { method: 'PUT', body: JSON.stringify({ id: draftId, message }) })
      : await api(acc, '/drafts', { method: 'POST', body: JSON.stringify({ message }) });
  }
  return { id: r.id, messageId: r.message && r.message.id };
}
const deleteDraft = (acc, draftId) => api(acc, `/drafts/${draftId}`, { method: 'DELETE' }).catch(() => null);

// Opening a message from the Drafts folder: find its draft and read it back into the compose window.
async function openDraft(acc, messageId) {
  let pageToken, found = null;
  do {
    const r = (await api(acc, '/drafts' + qs({ maxResults: 500, pageToken, fields: 'drafts(id,message/id),nextPageToken' }))) || {};
    found = (r.drafts || []).find((d) => d.message && d.message.id === messageId);
    pageToken = r.nextPageToken;
  } while (!found && pageToken);
  if (!found) throw new Error("This draft couldn't be found. It may have been sent or deleted.");
  const d = await api(acc, `/drafts/${found.id}` + qs({ format: 'full' }));
  const m = d.message;
  const out = { html: '', text: '', attachments: [] };
  walk(m.payload, out);
  markInline(out);
  if (out.html) out.html = await inlineImages(acc, m.id, out.html, out.attachments);
  const h = m.payload.headers;
  return {
    draftId: d.id, messageId: m.id, threadId: m.threadId,
    to: header(h, 'To'), cc: header(h, 'Cc'), bcc: header(h, 'Bcc'), subject: header(h, 'Subject'),
    inReplyTo: header(h, 'In-Reply-To'), references: header(h, 'References'),
    html: out.html, text: out.text,
    attachments: out.attachments.filter((a) => !a.inline).map((a) => ({ attachmentId: a.attachmentId, filename: a.filename, mimeType: a.mimeType, size: a.size }))
  };
}

// ---------- contacts: people you've written to (from your Sent mail) ----------
async function contacts(acc) {
  const r = (await api(acc, '/messages' + qs({ labelIds: 'SENT', maxResults: 150, fields: 'messages(id)' }))) || {};
  const ids = (r.messages || []).map((m) => m.id);
  const people = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const metas = await batchGet(acc, ids.slice(i, i + 50).map((id) => `/messages/${id}` + qs({ format: 'metadata', metadataHeaders: ['To', 'Cc'], fields: 'internalDate,payload/headers' })));
    for (const m of metas) {
      if (!m || !m.payload) continue;
      const line = [header(m.payload.headers, 'To'), header(m.payload.headers, 'Cc')].filter(Boolean).join(',');
      for (const part of line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)) {
        const a = parseAddress(part.trim());
        if (!a.email || !/@/.test(a.email)) continue;
        const k = a.email.toLowerCase();
        const p = people.get(k) || { name: '', email: a.email, count: 0, last: 0 };
        if (a.name && a.name !== a.email) p.name = a.name;
        p.count += 1; p.last = Math.max(p.last, Number(m.internalDate) || 0);
        people.set(k, p);
      }
    }
  }
  return [...people.values()];
}

// ---------- labels ----------
const createLabel = (acc, name) => api(acc, '/labels', { method: 'POST', body: JSON.stringify({ name: String(name).trim(), labelListVisibility: 'labelShow', messageListVisibility: 'show' }) })
  .then((l) => ({ id: l.id, name: l.name }));

// The account's Gmail signature (HTML), from Gmail's own settings. Cached for 10 minutes.
// The addresses this account may send as (Gmail "Send mail as"): the main one first, then verified aliases.
const aliasCache = new Map();
async function aliases(acc) {
  const hit = aliasCache.get(acc);
  if (hit && Date.now() - hit.at < 10 * 60000) return hit.list;
  const r = (await api(acc, '/settings/sendAs')) || {};
  const list = (r.sendAs || [])
    .filter((s) => s.isPrimary || !s.verificationStatus || s.verificationStatus === 'accepted')
    .map((s) => ({ email: s.sendAsEmail, name: s.displayName || '', signature: s.signature || '', isPrimary: !!s.isPrimary, isDefault: !!s.isDefault }))
    .sort((a, b) => (b.isPrimary - a.isPrimary));
  aliasCache.set(acc, { list, at: Date.now() });
  return list;
}
// The Gmail signature (HTML) of the account's main address, or of the alias you send as.
async function signature(acc, alias) {
  const list = await aliases(acc);
  const want = String(alias || '').toLowerCase();
  const me = (want && list.find((s) => s.email.toLowerCase() === want)) || list.find((s) => s.isPrimary) || list.find((s) => s.isDefault) || list[0];
  return (me && me.signature) || '';
}

module.exports = {
  profile, labels, list, threadSummaries, thread, modify, modifyThread, trashThread, untrashThread, attachment,
  send, sendRaw, buildMime, saveDraft, deleteDraft, openDraft, contacts, createLabel, signature, aliases, myName
};
