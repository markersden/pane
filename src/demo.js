// Sample mailboxes (two accounts) used by "Try with sample mail". Same interface as gmail.js.
const now = Date.now();
const H = 3600_000;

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
  mk(P, 'Riya Kapoor', 'riya@example.com', 'Trip plan for Goa — final itinerary',
    'Hey both,\n\nLocked everything in. We fly out Friday morning and check in at the villa by 2 pm. Day two is the boat trip, so pack light and bring sunscreen.\n\nI\'ve attached the bookings below. Let me know by Wednesday if anything needs changing.\n\n— Riya',
    0.5, ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL', 'Label_travel'],
    { attachments: [{ attachmentId: 'a1', filename: 'itinerary.pdf', mimeType: 'application/pdf', size: 245760 }, { attachmentId: 'a2', filename: 'villa-booking.pdf', mimeType: 'application/pdf', size: 1153434 }] }),
  mk(W, 'Arjun Singh', 'arjun@example.com', 'Re: Freelance invoice #0142',
    'Paid today, should reflect by tomorrow. Thanks for turning it around so quickly!\n\nArjun', 2, ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL']),
  mk(P, 'Flight desk', 'no-reply@example.com', 'Your e-ticket: DEL → GOI, 19 Dec',
    'Booking confirmed.', 3, ['INBOX', 'UNREAD', 'CATEGORY_UPDATES', 'Label_travel'],
    { html: '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;background:#ffffff;color:#1a1a1a;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5"><div style="background:#0f4c81;color:#fff;padding:20px 24px;font-size:20px;font-weight:bold">Booking confirmed</div><div style="padding:24px"><p>Hi,</p><p>Your flight <b>DEL → GOI</b> on <b>19 Dec</b> is confirmed.</p><table style="width:100%;border-collapse:collapse;margin:16px 0"><tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Departure</td><td style="padding:8px;border-bottom:1px solid #eee">07:40</td></tr><tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Arrival</td><td style="padding:8px;border-bottom:1px solid #eee">10:15</td></tr><tr><td style="padding:8px;color:#666">Seat</td><td style="padding:8px">14C</td></tr></table><p><a href="https://example.com/checkin" style="display:inline-block;background:#0f4c81;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Web check-in</a></p><p style="color:#888;font-size:12px">Web check-in opens 48 hours before departure.</p></div></div>' }),
  mk(W, 'Priya Nair', 'priya@example.com', 'Design review moved to Thursday',
    'Hi! Quick heads-up: the design review is now Thursday 3 pm. Same room. Bring the latest mockups if you can.', 5, ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL']),
  mk(P, 'Neha Verma', 'neha@example.com', 'Photos from Saturday',
    '32 photos shared with you. The sunset ones came out really well, have a look when you get a chance.', 26, ['INBOX', 'CATEGORY_PERSONAL', 'STARRED']),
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
  const cat = /category:(\w+)/.exec(s);
  if (cat) {
    const map = { primary: 'CATEGORY_PERSONAL', updates: 'CATEGORY_UPDATES', promotions: 'CATEGORY_PROMOTIONS', social: 'CATEGORY_SOCIAL' };
    if (!m.labelIds.includes(map[cat[1]])) return false;
    s = s.replace(cat[0], '');
  }
  if (/is:unread/.test(s)) { if (!m.labelIds.includes('UNREAD')) return false; s = s.replace('is:unread', ''); }
  const IN = { inbox: 'INBOX', sent: 'SENT', drafts: 'DRAFT', spam: 'SPAM', trash: 'TRASH' };
  for (const [, name] of s.matchAll(/-in:(\w+)/g)) if (IN[name] && m.labelIds.includes(IN[name])) return false;
  s = s.replace(/-in:\w+/g, '').trim().toLowerCase();
  return !s || (m.subject + ' ' + m.from + ' ' + m.text).toLowerCase().includes(s);
}

const mod = (m, add, remove) => { m.labelIds = [...new Set([...m.labelIds.filter((l) => !remove.includes(l)), ...add])]; };
const delay = (v) => new Promise((r) => setTimeout(() => r(v), 120));

module.exports = {
  ACCOUNTS,
  async profile(acc) { return { emailAddress: (ACCOUNTS.find((a) => a.id === acc) || {}).email }; },
  async labels(acc) {
    const mine = messages.filter((m) => m.acc === acc);
    return {
      user: acc === P ? [{ id: 'Label_travel', name: 'Travel' }, { id: 'Label_receipts', name: 'Receipts' }] : [],
      counts: { INBOX: mine.filter((m) => m.labelIds.includes('INBOX') && m.labelIds.includes('UNREAD')).length, DRAFT: 0, SPAM: 0 }
    };
  },
  async list(acc, { label, q }) {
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
  async attachment() { return Buffer.from('This is a sample attachment from Pane demo mode.\n', 'utf8'); },
  async send(acc, { to, subject, body, threadId }) {
    const m = mk(acc, 'Me', 'me@example.com', subject || '(no subject)', body || '', 0, ['SENT']);
    if (threadId) m.threadId = threadId;
    m.to = to;
    messages.push(m);
    return { id: m.id };
  }
};
