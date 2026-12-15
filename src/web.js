// All of Pane's internet requests go through Chromium's network stack (Electron's net.fetch), not Node's.
// That way Pane uses the same proxy, VPN and certificate settings as your browser, including antivirus
// HTTPS scanning, which Node's own fetch doesn't trust.
const { net } = require('electron');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Only requests that are safe to repeat are retried after a dropped connection (never "send").
const repeatable = (url, opts) =>
  !opts.method || opts.method === 'GET' || /oauth2\.googleapis\.com\/token|\/batch\/|\/modify$|\/trash$|\/untrash$/.test(url);

async function webFetch(url, opts = {}) {
  const body = opts.body instanceof URLSearchParams ? opts.body.toString() : opts.body;
  const tries = repeatable(url, opts) ? 3 : 1;
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      return await net.fetch(url, { ...opts, body });
    } catch (e) {
      last = e;
      if (i < tries - 1) await wait(500 * (i + 1));
    }
  }
  const err = new Error("Couldn't connect to the internet. Check your connection, VPN or proxy, and that your antivirus or firewall isn't blocking Pane.");
  err.code = 'OFFLINE';
  err.detail = last && last.message;
  throw err;
}

module.exports = { webFetch };
