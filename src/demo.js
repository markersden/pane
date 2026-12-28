// Sample mailboxes (two accounts) used by "Try with sample mail". Same interface as gmail.js.
const now = Date.now();
const H = 3600_000;

// A small, valid one-page PDF so the sample attachments can be previewed.
function samplePdf(title) {
  const text = String(title).replace(/[()\\]/g, '');
  const stream = `BT /F1 28 Tf 72 720 Td (${text}) Tj ET\nBT /F1 14 Tf 72 690 Td (Sample attachment from Pane) Tj ET`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];
  let out = '%PDF-1.4\n';
  const offs = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

const ACCOUNTS = [
  { id: 'demo_personal', email: 'sample@gmail.com' },
  { id: 'demo_work', email: 'work.sample@gmail.com' }
];

let seq = 0;
function mk(acc, from, fromEmail, subject, text, hoursAgo, labels, extra = {}) {
  seq += 1;
  return {
    acc, id: 'demo' + seq, threadId: 'dt' + seq, from, fromEmail, to: 'Me', subject, text,
    html: extra.html || '', snippet: text.replace(/\s+/g, ' ').slice(0, 120),
    date: now - hoursAgo * H, labelIds: labels, attachments: extra.attachments || [], unsubscribe: extra.unsubscribe || null
  };
}

const P = 'demo_personal', W = 'demo_work';
const messages = [
  mk(P, 'Emma Clarke', 'emma@example.com', 'Trip plan for Lisbon — final itinerary',
    'Hey both,\n\nLocked everything in. We fly out Friday morning and check in at the villa by 2 pm. Day two is the boat trip, so pack light and bring sunscreen.\n\nI\'ve attached the bookings below. Let me know by Wednesday if anything needs changing.\n\n— Emma',
    0.5, ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL', 'Label_travel'],
    { attachments: [{ attachmentId: 'a1', filename: 'itinerary.pdf', mimeType: 'application/pdf', size: 245760 }, { attachmentId: 'a2', filename: 'villa-booking.pdf', mimeType: 'application/pdf', size: 1153434 }] }),
  mk(W, 'James Carter', 'james@example.com', 'Re: Freelance invoice #0142',
    'Paid today, should reflect by tomorrow. Thanks for turning it around so quickly!\n\nJames', 2, ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL']),
  mk(P, 'Flight desk', 'no-reply@example.com', 'Your e-ticket: LHR → LIS, 19 Dec',
    'Booking confirmed.', 3, ['INBOX', 'UNREAD', 'CATEGORY_UPDATES', 'Label_travel'],
    { html: '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;background:#ffffff;color:#1a1a1a;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5"><div style="background:#0f4c81;color:#fff;padding:20px 24px;font-size:20px;font-weight:bold">Booking confirmed</div><div style="padding:24px"><p>Hi,</p><p>Your flight <b>LHR → LIS</b> on <b>19 Dec</b> is confirmed.</p><table style="width:100%;border-collapse:collapse;margin:16px 0"><tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Departure</td><td style="padding:8px;border-bottom:1px solid #eee">07:40</td></tr><tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Arrival</td><td style="padding:8px;border-bottom:1px solid #eee">10:15</td></tr><tr><td style="padding:8px;color:#666">Seat</td><td style="padding:8px">14C</td></tr></table><p><a href="https://example.com/checkin" style="display:inline-block;background:#0f4c81;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Web check-in</a></p><p style="color:#888;font-size:12px">Web check-in opens 48 hours before departure.</p></div></div>' }),
  mk(W, 'Olivia Bennett', 'olivia@example.com', 'Design review moved to Thursday',
    'Hi! Quick heads-up: the design review is now Thursday 3 pm. Same room. Bring the latest mockups if you can.', 5, ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL']),
  mk(W, 'Student Council', 'council@example.edu', 'Fest volunteers: sign-ups close Friday',
    'We still need 20 volunteers for the cultural fest. Sign up through the form before Friday evening.', 7, ['INBOX', 'UNREAD', 'CATEGORY_FORUMS']),
  mk(P, 'Sophie Hughes', 'sophie@example.com', 'Photos from Saturday',
    '32 photos shared with you. The sunset ones came out really well, have a look when you get a chance.', 26, ['INBOX', 'CATEGORY_PERSONAL', 'STARRED'],
    { attachments: [{ attachmentId: 'img1', filename: 'sunset.png', mimeType: 'image/png', size: 4096 }] }),
  mk(P, 'Dev Weekly', 'digest@example.com', 'This week: faster builds, smaller bundles',
    'Five tools worth trying, plus a deep dive into how incremental builds actually work.', 30, ['INBOX', 'CATEGORY_PROMOTIONS'],
    { unsubscribe: { http: 'https://example.com/unsubscribe', mailto: null, oneClick: true } }),
  mk(P, 'Mom', 'mom@example.com', 'Call me when free',
    'Nothing urgent, just want to talk about the plans for next week.', 50, ['INBOX', 'CATEGORY_PERSONAL', 'STARRED']),
  mk(P, 'Card services', 'alerts@example.com', 'Your December statement is ready',
    'Your statement for the period ending 14 Dec is now available.', 70, ['INBOX', 'CATEGORY_UPDATES', 'Label_receipts']),
  mk(W, 'Team calendar', 'calendar@example.com', 'Weekly planning — notes',
    'Agenda: scope, timeline, owners.', 80, ['INBOX', 'CATEGORY_UPDATES']),
  mk(P, 'Bank alerts', 'alerts@example.com', 'Your one-time password',
    'Your OTP for login is 482913. It is valid for 10 minutes. Do not share it with anyone.', 0.2, ['INBOX', 'UNREAD', 'CATEGORY_UPDATES']),
  mk(P, 'Medium Daily Digest', 'noreply@medium.com', 'Stories picked for you today',
    'Read deeper. Five stories on design, focus and building things.', 8, ['INBOX', 'CATEGORY_PROMOTIONS'],
    { html: '<table width="720" cellpadding="0" cellspacing="0" style="width:720px;margin:auto;font-family:Georgia,serif;color:#242424;background:#fff"><tr><td style="padding:24px"><img src="https://example.com/banner.png" width="672" height="120" alt="Medium banner"><h1 style="font-size:28px">Stories picked for you</h1><p style="font-size:16px;line-height:1.6">Five reads on design, focus and building things you care about. This layout is 720px wide, like many newsletters.</p><p><a href="https://example.com/read" style="background:#1a8917;color:#fff;padding:10px 18px;border-radius:99px;text-decoration:none">Read now</a></p><img src="https://example.com/footer.png" width="672" height="60" alt="Footer"></td></tr></table>',
      unsubscribe: { http: 'https://example.com/unsubscribe', mailto: null, oneClick: false } })
];

const byThread = (acc, id) => messages.filter((m) => m.acc === acc && m.threadId === id);
const summary = (m) => ({
  id: m.id, threadId: m.threadId, from: m.from, fromEmail: m.fromEmail, to: m.to,
  subject: m.subject, snippet: m.snippet, date: m.date,
  unread: m.labelIds.includes('UNREAD'), starred: m.labelIds.includes('STARRED'), labelIds: m.labelIds
});

function matches(m, label, q) {
  if (label && !m.labelIds.includes(label)) return false;
  if (m.labelIds.includes('TRASH') && label !== 'TRASH') return false;
  if (!q) return true;
  let s = q;
  const CATS = { primary: 'CATEGORY_PERSONAL', updates: 'CATEGORY_UPDATES', promotions: 'CATEGORY_PROMOTIONS', social: 'CATEGORY_SOCIAL', forums: 'CATEGORY_FORUMS' };
  for (const [all, name] of [...s.matchAll(/-category:(\w+)/g)]) { if (m.labelIds.includes(CATS[name])) return false; s = s.replace(all, ''); }
  const cat = /category:(\w+)/.exec(s);
  if (cat) {
    const map = { primary: 'CATEGORY_PERSONAL', updates: 'CATEGORY_UPDATES', promotions: 'CATEGORY_PROMOTIONS', social: 'CATEGORY_SOCIAL' };
    if (!m.labelIds.includes(map[cat[1]])) return false;
    s = s.replace(cat[0], '');
  }
  if (/is:unread/.test(s)) { if (!m.labelIds.includes('UNREAD')) return false; s = s.replace('is:unread', ''); }
  if (/is:starred/.test(s)) { if (!m.labelIds.includes('STARRED')) return false; s = s.replace('is:starred', ''); }
  if (/is:important/.test(s)) { if (!m.labelIds.includes('IMPORTANT')) return false; s = s.replace('is:important', ''); }
  if (/has:attachment/.test(s)) { if (!(m.attachments || []).length) return false; s = s.replace('has:attachment', ''); }
  if (/newer_than:7d/.test(s)) { if (m.date < now - 7 * 24 * H) return false; s = s.replace('newer_than:7d', ''); }
  const IN = { inbox: 'INBOX', sent: 'SENT', drafts: 'DRAFT', spam: 'SPAM', trash: 'TRASH' };
  for (const [, name] of s.matchAll(/-in:(\w+)/g)) if (IN[name] && m.labelIds.includes(IN[name])) return false;
  s = s.replace(/-in:\w+/g, '').trim().toLowerCase();
  return !s || (m.subject + ' ' + m.from + ' ' + m.text).toLowerCase().includes(s);
}

const userLabels = { [P]: [{ id: 'Label_travel', name: 'Travel' }, { id: 'Label_receipts', name: 'Receipts' }], [W]: [] };
const drafts = new Map();
const sentFiles = new Map();
let lastSent = null;
function keepFiles(atts) {
  return (atts || []).map((a) => { const id = 'sf' + (++seq); sentFiles.set(id, a.data); return { attachmentId: id, filename: a.name, mimeType: a.mimeType, size: a.data.length }; });
}
// A small gradient picture, so image attachments can be previewed.
function samplePng() {
  const zlib = require('zlib'), w = 320, h = 200;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 255 - y; raw[o + 1] = 120 + (x >> 2); raw[o + 2] = 90 + (y >> 1); } }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const mod = (m, add, remove) => { m.labelIds = [...new Set([...m.labelIds.filter((l) => !remove.includes(l)), ...add])]; };
const delay = (v) => new Promise((r) => setTimeout(() => r(v), 120));

module.exports = {
  ACCOUNTS,
  async myName() { return 'Sam Sample'; },
  async profile(acc) { return { emailAddress: (ACCOUNTS.find((a) => a.id === acc) || {}).email }; },
  async labels(acc) {
    const mine = messages.filter((m) => m.acc === acc);
    return {
      user: (userLabels[acc] || []).slice().sort((a, b) => a.name.localeCompare(b.name)),
      counts: { INBOX: mine.filter((m) => m.labelIds.includes('INBOX') && m.labelIds.includes('UNREAD')).length, DRAFT: mine.filter((m) => m.labelIds.includes('DRAFT')).length, SPAM: 0 }
    };
  },
  async list(acc, { label, q, noTabs }) {
    // Same tab rules as gmail.js.
    if (label === 'INBOX' && /\bcategory:\w+/.test(q || '')) {
      if (noTabs) { if (!/\bcategory:primary\b/.test(q)) return delay({ items: [], nextPageToken: null }); q = q.replace(/\bcategory:primary\b/, '').trim(); }
      else q = q.replace(/\bcategory:primary\b/, '-category:updates -category:promotions').trim();
    }
    return delay({ items: messages.filter((m) => m.acc === acc && matches(m, label, q)).sort((a, b) => b.date - a.date).map(summary), nextPageToken: null });
  },
  async threadSummaries(acc, ids) {
    return ids.map((id) => byThread(acc, id).pop()).filter(Boolean).map(summary);
  },
  async thread(acc, id) {
    return delay({
      id,
      messages: byThread(acc, id).map((m) => ({ ...summary(m), toLine: 'me', ccLine: '', replyTo: '', messageIdHeader: `<${m.id}@example.com>`, references: '', unsubscribe: m.unsubscribe, html: m.html, text: m.text, attachments: m.attachments }))
    });
  },
  async modify(acc, id, add = [], remove = []) { const m = messages.find((x) => x.acc === acc && x.id === id); if (m) mod(m, add, remove); return {}; },
  async modifyThread(acc, id, add = [], remove = []) { byThread(acc, id).forEach((m) => mod(m, add, remove)); return {}; },
  async trashThread(acc, id) { byThread(acc, id).forEach((m) => { m.wasInbox = m.labelIds.includes('INBOX'); mod(m, ['TRASH'], ['INBOX']); }); return {}; },
  async untrashThread(acc, id) { byThread(acc, id).forEach((m) => mod(m, m.wasInbox ? ['INBOX'] : [], ['TRASH'])); return {}; },
  async attachment(acc, messageId, attachmentId) {
    if (sentFiles.has(attachmentId)) return sentFiles.get(attachmentId);
    if (attachmentId === 'img1') return samplePng();
    return attachmentId === 'a1' || attachmentId === 'a2' ? samplePdf(attachmentId === 'a1' ? 'Lisbon itinerary' : 'Villa booking') : Buffer.from('This is a sample attachment from Pane demo mode.\n', 'utf8');
  },
  async aliases(acc) {
    if (acc !== P) return [{ email: 'alex@example.edu', name: 'Alex Morgan', signature: '', isPrimary: true }];
    return [
      { email: 'sam@example.com', name: 'Sam Sample', signature: '', isPrimary: true },
      { email: 'hello@samsample.design', name: 'Sam Sample Studio', signature: '<div><b>Sam Sample Studio</b><br>hello@samsample.design</div>', isPrimary: false }
    ];
  },
  async signature(acc, alias) {
    if (acc === P && alias === 'hello@samsample.design') return '<div><b>Sam Sample Studio</b><br>hello@samsample.design</div>';
    if (acc === P) return '<div><b>Sam Sample</b><br>Product designer · <a href="https://example.com">example.com</a></div>';
    // A typical school/work signature: a big logo next to several lines.
    return `<table cellpadding="0" cellspacing="0"><tr><td><img src="data:image/png;base64,${samplePng().toString('base64')}" width="240" height="150" style="width:240px;height:150px"></td>`
      + '<td style="padding-left:12px;font-family:Georgia;color:#333">Alex Morgan<br>Student, BBA (Business Analytics) | Reg. No. 1234567<br>+1 555 0100 | <a href="mailto:alex@example.edu">alex@example.edu</a><br>Example University<br>North Campus<br>Springfield 12345 | USA</td></tr></table>';
  },
  async send(acc, msg) {
    const m = mk(acc, 'Me', 'me@example.com', msg.subject || '(no subject)', msg.body || '', 0, ['SENT'], { html: msg.html || '', attachments: keepFiles(msg.attachments) });
    if (msg.threadId) m.threadId = msg.threadId;
    m.to = msg.to; m.cc = msg.cc || ''; m.bcc = msg.bcc || '';
    messages.push(m);
    lastSent = { acc, ...msg, attachments: (msg.attachments || []).map((a) => ({ name: a.name, mimeType: a.mimeType, size: a.data.length })) };
    return { id: m.id };
  },
  async sendRaw(acc, raw, threadId) { const m = mk(acc, 'Me', 'me@example.com', '(scheduled)', '', 0, ['SENT']); if (threadId) m.threadId = threadId; messages.push(m); return { id: m.id }; },
  buildMime: (msg) => Buffer.from(JSON.stringify({ ...msg, attachments: (msg.attachments || []).map((a) => ({ name: a.name, mimeType: a.mimeType, size: a.data.length })) })).toString('base64url'),
  async saveDraft(acc, draftId, msg) {
    let d = draftId && drafts.get(draftId);
    if (!d) { d = { id: 'dr' + (++seq), acc }; drafts.set(d.id, d); }
    Object.assign(d, { ...msg, attachments: keepFiles(msg.attachments) });
    let m = messages.find((x) => x.draftOf === d.id);
    if (!m) { m = mk(acc, 'Me', 'me@example.com', '', '', 0, ['DRAFT']); m.draftOf = d.id; messages.push(m); }
    m.subject = msg.subject || '(no subject)'; m.text = msg.body || ''; m.snippet = m.text.slice(0, 120); m.to = msg.to; m.date = Date.now(); m.attachments = d.attachments;
    return { id: d.id, messageId: m.id };
  },
  async deleteDraft(acc, draftId) { drafts.delete(draftId); const i = messages.findIndex((x) => x.draftOf === draftId); if (i >= 0) messages.splice(i, 1); return null; },
  async openDraft(acc, messageId) {
    const m = messages.find((x) => x.id === messageId && x.draftOf);
    const d = m && drafts.get(m.draftOf);
    if (!d) throw new Error("This draft couldn't be found. It may have been sent or deleted.");
    return { draftId: d.id, messageId: m.id, threadId: d.threadId || null, to: d.to || '', cc: d.cc || '', bcc: d.bcc || '', subject: d.subject || '', inReplyTo: d.inReplyTo || '', references: d.references || '', html: d.html || '', text: d.body || '', attachments: d.attachments || [] };
  },
  async contacts(acc) {
    return [{ name: 'Emma Clarke', email: 'emma@example.com', count: 6, last: now }, { name: 'James Carter', email: 'james@example.com', count: 3, last: now - 5 * H },
      { name: 'Olivia Bennett', email: 'olivia@example.com', count: 2, last: now - 30 * H }, { name: '', email: 'mom@example.com', count: 9, last: now - 2 * H }];
  },
  async createLabel(acc, name) { const l = { id: 'Label_' + (++seq), name: String(name).trim() }; (userLabels[acc] = userLabels[acc] || []).push(l); return l; },
  _lastSent: () => lastSent
};
