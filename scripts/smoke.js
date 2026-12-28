// Smoke test: launches the app in sample-mail mode (two sample accounts), clicks through, checks the DOM,
// saves screenshots, quits. Usage: npx electron scripts/smoke.js <outDir>
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const out = process.argv[process.argv.length - 1];
app.setPath('userData', path.join(out, 'userdata'));
require(path.join(__dirname, '..', 'src', 'main.js'));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  await wait(2500);
  const win = BrowserWindow.getAllWindows()[0];
  const js = (code) => win.webContents.executeJavaScript(code);
  const shot = async (name) => { await wait(300); fs.writeFileSync(path.join(out, name + '.png'), (await win.webContents.capturePage()).toPNG()); };
  const errors = [];
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });
  win.webContents.on('console-message', (e) => { if (e.level === 'error') errors.push(e.message); });
  // Wait (up to 5s) for something to be true in the page, instead of guessing how long it takes.
  const until = async (expr, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await js(expr)) return true; await wait(100); } return false; };
  const clickRow = async (subject) => {
    const find = `[...document.querySelectorAll('#list .row')].find(r => r.textContent.includes(${JSON.stringify(subject)}))`;
    await until(`!!${find}`);
    return js(`(${find} || {click(){}}).click()`);
  };
  const rows = () => js("document.querySelectorAll('#list .row').length");
  const demo = require(path.join(__dirname, '..', 'src', 'demo.js'));
  const type = (sel, text) => js(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.focus(); i.value = ${JSON.stringify(text)}; i.setSelectionRange(i.value.length, i.value.length); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  const keyOn = (sel, k) => js(`document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(k)}, bubbles: true }))`);
  const h2 = () => js("(document.querySelector('#thread h2')||{}).textContent");
  const key = (k, ctrl = false) => js(`document.dispatchEvent(new KeyboardEvent('keydown', {key: ${JSON.stringify(k)}, ctrlKey: ${ctrl}}))`);
  const toastText = () => js("document.querySelector('#toast').hidden ? '' : document.querySelector('#toastText').textContent");
  const count = (sel) => js(`(document.querySelector(${JSON.stringify(sel)})||{}).textContent || ''`);
  const palette = async (text) => {
    await key('k', true); await wait(200);
    await js(`(() => { const i = document.querySelector('#paletteInput'); i.value = ${JSON.stringify(text)}; i.dispatchEvent(new Event('input')); i.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})); })()`);
  };

  try {
    check('setup screen shown first', await js("!document.querySelector('#setup').hidden"));
    await shot('1-setup');

    await js("document.querySelector('#demoBtn').click()"); await wait(1600);
    check('first-run tour shows', await js("!document.querySelector('#tour').hidden"));
    check('tour starts on folders', (await count('#tourTitle')) === 'Your folders', await count('#tourTitle'));
    await shot('0-tour');
    await js("document.querySelector('#tourNext').click()"); await wait(150);
    await js("document.querySelector('#tourNext').click()"); await wait(450);
    check('tour moves on (3 of 7)', (await count('#tourStep')) === '3 of 7', await count('#tourStep'));
    await shot('0b-tour');
    await js("document.querySelector('#tourSkip').click()"); await wait(300);
    check('tour closes and is remembered', (await js("document.querySelector('#tour').hidden")) && (await js('S.settings.tourDone')) === true);
    await js("window.glass.setSettings({undoSeconds: 1}).then(r => { S.settings = r.data; })"); await wait(200);
    check('own rounded frame', (await js("getComputedStyle(document.querySelector('#frame')).borderTopLeftRadius")) === '18px');
    check('own window buttons', (await js("document.querySelectorAll('.winctl button').length")) === 3);
    check('sidebar names Focus mode', (await count('#zenBtn b')) === 'Focus mode');
    check('unified inbox lists 6 conversations from 2 accounts', (await rows()) === 6, await rows());
    check('account colour bars in unified view', (await js("document.querySelectorAll('#list .acct-bar').length")) === 6);
    check('All inboxes unread total is 6', (await count('[data-view=all] .count')) === '6', await count('[data-view=all] .count'));
    check('list grouped by day', (await js("[...document.querySelectorAll('#list .group')].map(g => g.textContent).join(',')")).startsWith('Today'), await js("[...document.querySelectorAll('#list .group')].map(g => g.textContent).join(',')"));
    check('avatars have per-sender tints', (await js("new Set([...document.querySelectorAll('#list .avatar')].map(a => a.style.getPropertyValue('--h'))).size")) >= 4);
    check('app name is Pane', (await js("document.querySelector('.brand').textContent.trim()")) === 'Pane');
    check('top unread conversations prefetched', (await js('S.threads.size')) >= 3, await js('S.threads.size'));
    await shot('2-unified');

    check('reading panel hidden until an email is open', (await js("document.body.classList.contains('reader-closed') && getComputedStyle(document.querySelector('.reader')).display === 'none'")));
    check('list takes the full width meanwhile', (await js("document.querySelector('.list-panel').offsetWidth")) > 900, await js("document.querySelector('.list-panel').offsetWidth"));
    await shot('2b-list-only');
    await clickRow('Trip plan'); await wait(800);
    check('reading panel appears when an email opens', !(await js("document.body.classList.contains('reader-closed')")) && (await js("!document.querySelector('#closeReader').hidden")));
    check('opens Emma thread', (await h2()) === 'Trip plan for Lisbon — final itinerary', await h2());
    // PDF preview: Pane's own viewer draws the pages.
    await until("!!document.querySelector('[data-preview]')");
    await js("document.querySelector('[data-preview]').click()");
    const drew = await until("!!document.querySelector('#pdfPages .pdf-page canvas')", 8000);
    check('PDF preview draws the pages in Pane', drew, await js("document.querySelector('#pdfPages').innerText"));
    check('PDF preview shows name and page count', (await js("document.querySelector('#pdfName').textContent")) === 'itinerary.pdf' && /1 page/.test(await js("document.querySelector('#pdfInfo').textContent")));
    await js("document.querySelector('#pdfIn').click()"); await until("!!document.querySelector('#pdfPages .pdf-page canvas')", 5000);
    check('PDF zoom in', (await js("document.querySelector('#pdfZoomLbl').textContent")) === '110%');
    await shot('3a-pdf-preview');
    await js("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))"); await wait(200);
    check('Esc closes the PDF viewer', await js("document.querySelector('#pdfWrap').hidden"));
    // Dragging a divider or resizing the window must not change how the glass looks.
    const glassLook = () => js("(() => { const g = getComputedStyle(document.querySelector('.sidebar')); return g.backdropFilter + '|' + g.backgroundColor; })()");
    const restLook = await glassLook();
    await js("document.body.classList.add('resizing', 'win-resizing')");
    const dragLook = await glassLook();
    await js("document.body.classList.remove('resizing', 'win-resizing')");
    check('glass looks the same while dragging', restLook === dragLook && !restLook.startsWith('none'), restLook + ' vs ' + dragLook);
    check('sidebar width glides between full and icons', /0\.22s/.test(await js("getComputedStyle(document.querySelector('.sidebar')).transitionDuration")), await js("getComputedStyle(document.querySelector('.sidebar')).transitionDuration"));
    // Opening greeting: name from your sent mail, unread count, click to skip.
    check('first name tidied from a college-style name', (await js("[firstName('UDAY PARTAP SINGH 2524230'), firstName('Sam Sample'), firstName('Singh, Uday'), firstName('')]")).join('|') === 'Uday|Sam|Singh|', await js("[firstName('UDAY PARTAP SINGH 2524230'), firstName('Sam Sample'), firstName('Singh, Uday'), firstName('')]"));
    await js("playHello(true)"); await until("!document.querySelector('#hello').hidden", 4000); await wait(1100);
    await shot('21-greeting');
    check('greeting says hello with the first name', /^(Good (morning|afternoon|evening)|Hello), Sam$/.test(await count('#helloTitle')), await count('#helloTitle'));
    check('greeting shows the unread count and accounts', /\d+ unread · 2 accounts|Inbox zero/.test(await count('#helloSub')), await count('#helloSub'));
    await js("document.querySelector('#hello').click()"); await wait(700);
    check('a click skips the greeting', await js("document.querySelector('#hello').hidden"));
    // Opening animation choices
    for (const st of ['snap', 'glow', 'type']) {
      await js(`(async () => { await saveSettings({ helloStyle: '${st}' }); closeHello(); })()`); await wait(560);
      await js('playHello(true)'); await wait(1700);
      const info = await js("({ cls: document.querySelector('#hello').className, bits: getComputedStyle(document.querySelector('.hello-bits')).display, chars: document.querySelectorAll('#helloTitle span').length, title: document.querySelector('#helloTitle').textContent })");
      check(`opening animation "${st}" plays`, info.cls.includes('s-' + st) && /Sam$/.test(info.title) && (st !== 'snap' || info.bits === 'flex') && (st !== 'type' || info.chars > 8), JSON.stringify(info));
      if (st === 'snap') await shot('22-hello-snap');
      await js("document.querySelector('#hello').click()"); await wait(560);
    }
    await js("saveSettings({ helloStyle: 'classic' })");
    // Accent colour and glass strength
    await js("saveSettings({ accent: '#5fd08f', glass: 0 })"); await wait(200);
    const look = await js("({ on: getComputedStyle(document.documentElement).getPropertyValue('--accent-on').trim(), strong: getComputedStyle(document.documentElement).getPropertyValue('--glass-strong'), blur: getComputedStyle(document.documentElement).getPropertyValue('--blur').trim(), chips: document.querySelectorAll('#accents button[data-accent]').length })");
    check('accent colour tints the glass and selected states', look.on === '#5fd08f' && look.strong.includes('color-mix') && look.chips === 7, JSON.stringify(look));
    check('glass slider at Clear lowers the blur', look.blur === '10px', look.blur);
    await shot('23-accent-green');
    await js("saveSettings({ glass: 100 })"); await wait(150);
    check('glass slider at Frosted raises the blur', (await js("getComputedStyle(document.documentElement).getPropertyValue('--blur').trim()")) === '70px');
    await js("saveSettings({ accent: '', glass: 50 })"); await wait(150);
    check('default look is restored', (await js("getComputedStyle(document.documentElement).getPropertyValue('--blur').trim()")) === '40px' && !(await js("getComputedStyle(document.documentElement).getPropertyValue('--accent-on').trim()")));
    // Sharper sender logos
    check('sender logos ask for the larger icon', (await js("avatarHtml('Acme', 'hello@acme-industries.com')")).includes('sz=128'));
    // Reminders if nobody replies
    await js("openRemindMenu(0, document.querySelector('#snoozeBtn'))"); await wait(250);
    check('reminder menu opens with four times', (await js("!document.querySelector('#remindMenu').hidden")) && (await js("document.querySelectorAll('#remindOptions .snooze-opt').length")) === 4);
    await shot('24-remind-menu');
    await js("document.querySelectorAll('#remindOptions .snooze-opt')[1].click()"); await wait(500);
    const rem = await js("(async () => { const l = await call('snoozes', S.accounts.map((a) => a.id)); return l.filter((x) => x.reminder).map((x) => ({ until: x.until, subject: x.subject })); })()");
    check('reminder is saved and listed', rem.length === 1 && rem[0].until > Date.now() + 2 * 86400000, JSON.stringify(rem));
    check('setting a reminder keeps the email in the inbox', (await rows()) === 6, await rows());
    await js("(async () => { const it = S.items[0]; await call('unsnooze', { account: it.account, threadId: it.threadId }); })()"); await wait(300);
    check('reminder can be cancelled without moving the email', (await js("(async () => (await call('snoozes', S.accounts.map((a) => a.id))).length)()")) === 0);
    // Pane's own colour picker
    await js("document.querySelector('#accentCustom').click()"); await wait(200);
    check('own colour picker opens', await js("!!document.querySelector('#accentPop #apSv') && document.querySelector('#accentCustom').tagName === 'BUTTON'"));
    await js("(() => { const i = document.querySelector('#apHex'); i.value = '#d6409f'; i.dispatchEvent(new Event('input', { bubbles: true })); })()"); await wait(400);
    check('typing a hex colour sets the accent', (await js("S.settings.accent")) === '#d6409f', await js("S.settings.accent"));
    await shot('26-colour-picker');
    await js("document.querySelector('#apDone').click()"); await wait(150);
    check('picker closes', await js("!document.querySelector('#accentPop')"));
    await js("saveSettings({ accent: '' })"); await wait(200);
    // Font, text size and privacy blur
    await js("saveSettings({ font: 'serif' })"); await wait(250);
    check('font choice changes the whole app', /Georgia/.test(await js("getComputedStyle(document.body).fontFamily")), await js("getComputedStyle(document.body).fontFamily"));
    await js("saveSettings({ uiSize: 112 })"); await wait(300);
    check('text size scales the app', (await js("Math.round(window.glass.getZoom() * 100)")) === 112, await js("window.glass.getZoom()"));
    await js("saveSettings({ privacy: true })"); await wait(300);
    check('privacy blur hides names and subjects', (await js("document.body.classList.contains('privacy')")) && /blur/.test(await js("getComputedStyle([...document.querySelectorAll('#list .row .row-main')].pop()).filter")), await js("getComputedStyle([...document.querySelectorAll('#list .row .row-main')].pop()).filter"));
    await shot('25-privacy-blur');
    await js("saveSettings({ font: 'system', uiSize: 100, privacy: false })"); await wait(300);
    check('settings return to normal', (await js("Math.round(window.glass.getZoom() * 100)")) === 100 && !(await js("document.body.classList.contains('privacy')")));
    // A newsletter that sizes itself to the window and has content spilling below it must show in full.
    await js(`(() => { const f = document.querySelector('#thread iframe[data-frame]'); f._tall = true;
      f.srcdoc = emailDoc({ html: '<style>html,body{height:100%}.w{height:100%;background:#0a4a6a}</style><div class="w"><table width="100%" style="height:900px"><tr><td>Top</td></tr></table></div><div style="position:relative;top:0;padding:40px">Rules and the last line of the email</div>' }, false, false);
      f.addEventListener('load', () => fitFrame(f), { once: true }); })()`);
    await until("document.querySelector('#thread iframe[data-frame]').offsetHeight > 950", 4000);
    check('a newsletter sized to the window shows in full', (await js("document.querySelector('#thread iframe[data-frame]').offsetHeight")) > 950, await js("document.querySelector('#thread iframe[data-frame]').offsetHeight"));
    // Quick filters
    const rowsAll = await js("document.querySelectorAll('#list .row').length");
    await js("document.querySelector('#filterBtn').click()");
    await js("document.querySelector('[data-filter=files]').click()");
    await until("document.querySelectorAll('#list .row').length > 0 && document.querySelectorAll('#list .row').length < " + rowsAll, 4000);
    const rowsFiles = await js("document.querySelectorAll('#list .row').length");
    check('Has files filter narrows the list', rowsFiles > 0 && rowsFiles < rowsAll, rowsAll + ' -> ' + rowsFiles);
    await shot('3b-filters');
    await js("document.querySelector('#filterBtn').click()");
    await until("document.querySelectorAll('#list .row').length === " + rowsAll, 4000);
    check('closing filters shows everything again', (await js("document.querySelectorAll('#list .row').length")) === rowsAll);
    check('thread shows which account', (await js("document.querySelector('.thread-meta').textContent")).includes('sample@gmail.com'));
    check('attachments shown', (await js("document.querySelectorAll('.att').length")) === 2);
    check('marked as read (total 5)', (await count('[data-view=all] .count')) === '5');
    await shot('3-reading');

    // Right-click on another email
    await js(`(() => { const r = [...document.querySelectorAll('#list .row')].find(r => r.textContent.includes('Freelance')); const b = r.getBoundingClientRect(); r.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: b.left + 60, clientY: b.top + 20})); })()`); await wait(250);
    const menu = await js("[...document.querySelectorAll('#ctxMenu .ctx-item span')].map(s => s.textContent).join('|')");
    check('right-click menu on an email', (await js("!document.querySelector('#ctxMenu').hidden")) && menu.includes('Reply') && menu.includes('Archive') && menu.includes('Delete'), menu);
    await shot('3c-rightclick');
    await js("[...document.querySelectorAll('#ctxMenu .ctx-item')].find(b => b.textContent.includes('Star')).click()"); await wait(500);
    check('right-click Star stars that email (open one unchanged)', (await js("S.items.find(m => m.subject.includes('Freelance')).starred")) && (await h2()) === 'Trip plan for Lisbon — final itinerary');
    await js(`document.querySelector('#thread h2').dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: 700, clientY: 200}))`); await wait(200);
    check('right-click in the reader offers text size', (await js("document.querySelector('#ctxMenu').textContent")).includes('Bigger text'));
    await js("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))"); await wait(100);
    check('Escape closes the menu', await js("document.querySelector('#ctxMenu').hidden"));

    // Text size
    await key('=', true); await wait(300);
    check('Ctrl + makes email text bigger', (await count('.zoomctl span')) === '110%' && (await js("document.querySelector('#thread iframe').contentDocument.documentElement.style.zoom")) === '1.1', await count('.zoomctl span'));
    await key('0', true); await wait(300);
    check('Ctrl 0 resets text size', (await count('.zoomctl span')) === '100%');

    // Panel resize
    const w0 = await js("document.querySelector('.list-panel').offsetWidth");
    await js(`(() => { const s = document.querySelector('.split[data-split=list]'), b = s.getBoundingClientRect(), x = b.left + 7, y = b.top + 200;
      s.setPointerCapture = () => {};
      s.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, clientX: x, clientY: y, pointerId: 1}));
      s.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, clientX: x + 120, clientY: y, pointerId: 1}));
      s.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, clientX: x + 120, clientY: y, pointerId: 1})); })()`); await wait(400);
    const w1 = await js("document.querySelector('.list-panel').offsetWidth");
    check('dragging the divider widens the list', w1 >= w0 + 100 && (await js('S.settings.layout.list')) === w1, [w0, w1]);
    await shot('3d-wider');
    await js("document.querySelector('.split[data-split=list]').dispatchEvent(new MouseEvent('dblclick', {bubbles: true}))"); await wait(300);
    check('double-click resets the width', (await js("document.querySelector('.list-panel').offsetWidth")) === w0);

    // Help sheet
    await key('?'); await wait(200);
    check('? opens the shortcuts sheet', (await js("!document.querySelector('#helpWrap').hidden")) && (await js("document.querySelectorAll('.help-row').length")) > 15);
    await shot('3e-help');
    await js("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))"); await wait(100);

    await key('2', true); await wait(1000);
    check('Ctrl+2 shows only the personal account (3)', (await rows()) === 3, await rows());
    check('labels appear for a single account', await js("!document.querySelector('#labelsHeading').hidden"));
    await key('1', true); await wait(1000);
    check('Ctrl+1 back to all inboxes', (await rows()) === 6, await rows());
    check('Forums mail (college lists) shows in Primary', await js("S.items.some(m => /Fest volunteers/.test(m.subject))"));
    // "Show all mail in one inbox" for the work account: tabs disappear, everything is listed.
    await js("saveSettings({ accountMeta: { ...(S.settings.accountMeta || {}), demo_work: { noTabs: true } } })"); await wait(200);
    await key('3', true); await wait(1000);
    check('one-inbox account hides the tabs', await js("document.querySelector('#tabs').hidden"));
    check('one-inbox account lists all its inbox mail', (await rows()) === 4, await rows());
    await js("saveSettings({ accountMeta: Object.fromEntries(Object.entries(S.settings.accountMeta || {}).filter(([k]) => k !== 'demo_work')) })"); await wait(200);
    await key('1', true); await wait(1000);

    await js("document.querySelector('[data-cat=updates]').click()"); await wait(1000);
    check('OTP code chip in the list', (await js("(document.querySelector('#list .otp')||{}).textContent")) === '482913');
    await shot('3b-updates');
    await clickRow('e-ticket'); await wait(1300);
    check('HTML email renders inside frame', (await js("document.querySelector('#thread iframe').offsetHeight")) > 250);
    check('HTML email in its own colours by default', !(await js("document.querySelector('.paper').classList.contains('dark')")));
    check('email frame sandbox has no scripts', !/allow-scripts/.test(await js("document.querySelector('#thread iframe').getAttribute('sandbox')")));

    await js("document.querySelector('[data-cat=promotions]').click()"); await wait(1000);
    await clickRow('Stories picked'); await wait(2000);
    const fr = "document.querySelector('#thread iframe')";
    const zoom = await js(`+(${fr}.contentDocument.documentElement.style.zoom || 1)`);
    check('wide newsletter shrunk to fit (no sideways scroll)', zoom < 1 && zoom >= 0.45, zoom);
    check('blocked images hidden, not broken boxes', (await js(`getComputedStyle(${fr}.contentDocument.querySelector('img')).visibility`)) === 'hidden');
    check('frame tall enough for the whole email', (await js(`${fr}.offsetHeight`)) >= (await js(`Math.ceil(${fr}.contentDocument.querySelector('table').getBoundingClientRect().bottom * ${'1'})`)) - 4,
      [await js(`${fr}.offsetHeight`), await js(`${fr}.contentDocument.querySelector('table').getBoundingClientRect().bottom`)]);
    check('company logo shown for a real domain', await js("!!document.querySelector('#list .avatar .logo.ok')"));
    await shot('4-newsletter');
    await js("document.querySelector('[data-trust]').click()"); await wait(800);
    check('always show images for this sender', (await js('S.settings.trustedSenders.includes("noreply@medium.com")')) && !(await js("!!document.querySelector('.img-note')")));

    await clickRow('This week'); await wait(800);
    check('unsubscribe banner on newsletter', await js("!!document.querySelector('[data-unsub]')"));
    await js("document.querySelector('[data-unsub]').click()"); await wait(600);
    check('one-click unsubscribe + archive', (await toastText()).startsWith('Unsubscribed') && (await rows()) === 1, await toastText());

    await js("document.querySelector('[data-cat=primary]').click()"); await wait(1000);
    await clickRow('Call me'); await wait(800);
    await js("document.querySelector('#replyBtn').click()"); await wait(400);
    check('reply prefilled from the right account', (await js("document.querySelector('#cFrom').value")) === 'demo_personal' && (await js("document.querySelector('#cTo').value")) === 'Mom <mom@example.com>');
    await js("(() => { const e = document.querySelector('#cBody'); e.innerHTML = 'Will call tonight!'; e.dispatchEvent(new Event('input', { bubbles: true })); })()");
    await until("!document.querySelector('#cSig').hidden", 3000);
    check('Gmail signature shows under the reply', /Sam Sample/.test(await js("document.querySelector('#cSigBody').textContent")));
    await until("aliasLists.has('demo_personal')", 3000);
    await js("renderFrom()");
    await js("document.querySelector('#cFromBtn').click()"); await wait(200);
    check('From menu lists both accounts, readable', await js("(() => { const o = [...document.querySelectorAll('#cFromMenu .from-opt')]; return o.length >= 3 && o.every(b => b.textContent.trim().length > 3 && getComputedStyle(b).color !== getComputedStyle(b).backgroundColor); })()"), await js("[...document.querySelectorAll('#cFromMenu .from-opt')].map(b => b.textContent.trim().replace(/\\s+/g, ' ')).join(' | ')"));
    await shot('5a-from-menu');
    await js("document.querySelector('#cFromBtn').click()"); await wait(100);
    await shot('5-reply');
    await js("document.querySelector('#sendBtn').click()"); await wait(200);
    check('undo send offered', (await toastText()) === 'Sending…' && (await js("!document.querySelector('#toastAction').hidden")));
    await js("document.querySelector('#toastAction').click()"); await wait(300);
    check('undo reopens the draft', (await js("!document.querySelector('#composeWrap').hidden && document.querySelector('#cBody').textContent.startsWith('Will call tonight!')")));
    await js("document.querySelector('#sendBtn').click()"); await wait(1800);
    check('sent after the undo window', (await toastText()) === 'Sent', [await toastText(), await js('JSON.stringify(S.settings)')]);
    const sentHtml = await js("(() => { const m = S.thread && S.thread.messages[S.thread.messages.length - 1]; return m ? (m.html || '') : ''; })()");
    check('sent reply carries the signature before the quote', /Will call tonight!/.test(sentHtml) && sentHtml.indexOf('Sam Sample') > sentHtml.indexOf('Will call tonight!') && sentHtml.indexOf('Sam Sample') < sentHtml.indexOf('gmail_quote') && sentHtml.indexOf('gmail_quote') > 0, sentHtml.slice(0, 300));
    check('reply appears in thread', (await js("document.querySelectorAll('#thread .msg').length")) === 2,
      await js("JSON.stringify({sel: S.sel, folder: S.folder, cat: S.category, thread: S.thread && S.thread.id, msgs: S.thread && S.thread.messages.length, rows: S.items.map(m => m.subject.slice(0, 12)), toast: document.querySelector('#toastText').textContent})"));

    const before = await rows();
    await key('e'); await wait(500);
    check('archive with E is instant', (await rows()) === before - 1);
    await js("document.querySelector('#toastAction').click()"); await wait(500);
    check('undo archive puts it back', (await rows()) === before, await rows());


    // ---------- 0.2.8: Gmail basics ----------
    // Picture attachments preview inside Pane.
    await clickRow('Photos'); await wait(700);
    await js("(document.querySelector('[data-preview]') || {click(){}}).click()");
    check('picture attachment opens in the viewer', await until("!document.querySelector('#pdfWrap').hidden && document.querySelector('#pdfWrap').classList.contains('img-mode') && (document.querySelector('.img-view') || {}).naturalWidth === 320"));
    await shot('14-image-preview');
    await key('Escape'); await wait(200);
    check('Esc closes the picture', await js("document.querySelector('#pdfWrap').hidden"));

    // New email: contact suggestions, Bcc, formatting, attachments, draft autosave.
    await key('c'); await wait(300);
    await type('#cTo', 'emm');
    check('contact suggestions while typing', await until("!document.querySelector('#cSuggest').hidden && /Emma Clarke/.test(document.querySelector('#cSuggest').textContent)"));
    await shot('15-suggest');
    await keyOn('#cTo', 'Enter'); await wait(150);
    check('picking a suggestion fills the address', (await js("document.querySelector('#cTo').value")).startsWith('Emma Clarke <emma@example.com>,'), await js("document.querySelector('#cTo').value"));
    check('Enter in an address field does not send', await js("!document.querySelector('#composeWrap').hidden"));
    await js("document.querySelector('#bccToggle').click()"); await wait(100);
    await type('#cBcc', 'james@example.com');
    await js("document.querySelector('#cSuggest').hidden = true");
    await type('#cSubject', 'Plan for Saturday');
    await js("(() => { const e = document.querySelector('#cBody'); e.focus(); e.innerHTML = 'Hi Emma, <b>bring snacks</b>!<ul><li>Chips</li><li>Juice</li></ul>'; e.dispatchEvent(new Event('input', { bubbles: true })); })()");
    check('formatting bar shown', await js("!document.querySelector('#fmtBar').hidden && document.querySelectorAll('#fmtBar [data-cmd]').length >= 7"));
    await js(`addFiles(call('addPaths', [${JSON.stringify(path.join(__dirname, '..', 'package.json'))}]))`);
    check('attached file shows as a chip', await until("/package\\.json/.test(document.querySelector('#cFiles').textContent) && !document.querySelector('#cFiles').hidden"));
    check('draft saves by itself', await until("/Draft saved/.test(document.querySelector('#draftState').textContent)", 6000), await js("document.querySelector('#draftState').textContent"));
    await shot('16-compose');
    // A signature with a big logo (like many school and work ones) stays small and tidy in the compose window.
    await js("document.querySelector('#cFromBtn').click()"); await wait(150);
    await js("document.querySelector('[data-from=demo_work]').click()");
    await until("/Alex Morgan/.test(document.querySelector('#cSigBody').textContent)", 3000);
    await wait(300);
    check('big signature logo is kept small while writing', await js("(() => { const i = document.querySelector('#cSigBody img'); return !!i && i.getBoundingClientRect().height <= 57; })()"), await js("(document.querySelector('#cSigBody img') || {}).outerHTML?.slice(0, 80)"));
    await js("document.querySelector('#cScroll').scrollTop = 999"); await shot('16b-signature-logo');
    // Send as a different address (Gmail "Send mail as"), with its own signature.
    await js("document.querySelector('#cFromBtn').click()"); await wait(150);
    check('From menu lists the send-as address', await js("!!document.querySelector('[data-alias=\"hello@samsample.design\"]')"));
    await js("document.querySelector('[data-alias=\"hello@samsample.design\"]').click()");
    check('alias signature replaces the account one', await until("/Sam Sample Studio/.test(document.querySelector('#cSigBody').textContent)", 3000), await js("document.querySelector('#cSigBody').textContent"));
    check('mail goes out from the chosen alias', (await js("payloadOf(readCompose()).from")) === '"Sam Sample Studio" <hello@samsample.design>', await js("payloadOf(readCompose()).from"));
    await shot('16d-from-alias');
    // Richer formatting bar: text size, colour, quote block, emoji.
    check('formatting bar has size, colour, quote and emoji', await js("['size', 'color', 'quote', 'emoji'].every((c) => !!document.querySelector('#fmtBar [data-cmd=' + c + ']'))"));
    await js("document.querySelector('#fmtBar [data-cmd=emoji]').click()"); await wait(150);
    check('emoji picker opens', (await js("document.querySelectorAll('#fmtPop .emo').length")) >= 20);
    await js("document.querySelector('#fmtPop .emo').click()"); await wait(150);
    check('picked emoji lands in the message', await js("document.querySelector('#cBody').textContent.includes('\\u{1F600}')"));
    await js("document.querySelector('#fmtBar [data-cmd=size]').click()"); await wait(120);
    check('text size offers four choices', (await js("document.querySelectorAll('#fmtPop [data-size]').length")) === 4);
    await js("document.querySelector('#fmtBar [data-cmd=color]').click()"); await wait(120);
    check('text colour offers swatches', (await js("document.querySelectorAll('#fmtPop [data-color]').length")) >= 9);
    await shot('16c-colour-pop');
    await js("document.querySelector('#fmtPop').hidden = true");
    await js("document.querySelector('#cFromBtn').click()"); await wait(150);
    await js("document.querySelector('[data-from=demo_personal]').click()"); await wait(400);
    await key('Escape');
    await js("document.querySelector('#compose').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))"); await wait(600);
    check('closing keeps it in Drafts', await js("document.querySelector('#composeWrap').hidden") && /Saved to Drafts/.test(await toastText()), await toastText());
    await js("document.querySelector('[data-view=demo_personal]').click()"); await wait(700);
    await js("document.querySelector('[data-folder=DRAFT]').click()"); await wait(900);
    check('draft listed in Drafts', /Plan for Saturday/.test(await js("document.querySelector('#list').textContent")));
    await clickRow('Plan for Saturday'); await wait(800);
    check('draft reopens with everything', await js("!document.querySelector('#composeWrap').hidden && /Emma/.test(document.querySelector('#cTo').value) && document.querySelector('#cBcc').value.includes('james@') && /bring snacks/.test(document.querySelector('#cBody').innerHTML) && /package\\.json/.test(document.querySelector('#cFiles').textContent)"),
      await js("JSON.stringify({to: document.querySelector('#cTo').value, bcc: document.querySelector('#cBcc').value, files: document.querySelector('#cFiles').textContent})"));
    await js("document.querySelector('#sendBtn').click()"); await wait(400);
    await js("document.querySelector('#toast').hidden = true");
    await until("/Sent/.test(document.querySelector('#toastText').textContent)", 9000);
    const sent = demo._lastSent() || {};
    check('sent with Bcc, formatting and the attachment', sent.bcc === 'james@example.com' && /<b>bring snacks<\/b>/.test(sent.html || '') && /<li>Chips<\/li>/.test(sent.html || '') && (sent.attachments || []).some((a) => a.name === 'package.json' && a.size > 100), JSON.stringify({ bcc: sent.bcc, att: sent.attachments }));
    check('sent draft leaves Drafts', await until("!/Plan for Saturday/.test(document.querySelector('#list').textContent)", 4000));

    // Schedule send.
    await key('c'); await wait(300);
    await type('#cTo', 'olivia@example.com'); await js("document.querySelector('#cSuggest').hidden = true");
    await type('#cSubject', 'Happy birthday');
    await js("(() => { const e = document.querySelector('#cBody'); e.innerHTML = 'Have a great day!'; e.dispatchEvent(new Event('input', { bubbles: true })); })()");
    await js("document.querySelector('#schedBtn').click()"); await wait(200);
    check('schedule menu opens', await js("!document.querySelector('#schedMenu').hidden && document.querySelectorAll('#schedMenu [data-sched]').length >= 2"));
    await shot('17-schedule');
    await js("document.querySelector('#schedMenu [data-sched]').click()"); await wait(800);
    check('scheduled', /^Scheduled for/.test(await toastText()) && await js("document.querySelector('#composeWrap').hidden"), await toastText());
    await js("document.querySelector('[data-folder=SCHEDULED]').click()"); await wait(800);
    check('Scheduled folder lists it', (await rows()) === 1 && /Happy birthday/.test(await js("document.querySelector('#list').textContent")));
    await clickRow('Happy birthday'); await wait(400);
    check('scheduled email shows when it sends', await js("!!document.querySelector('.sched-card') && !!document.querySelector('[data-sched-edit]')"));
    await shot('18-scheduled');
    await js("document.querySelector('[data-sched-edit]').click()"); await wait(800);
    check('Edit brings it back to the compose window', await js("!document.querySelector('#composeWrap').hidden && document.querySelector('#cSubject').value === 'Happy birthday'"));
    check('and it is no longer scheduled', (await rows()) === 0);
    await js("document.querySelector('#discardBtn').click()"); await wait(600);

    // Several emails at once.
    await js("document.querySelector('[data-view=all]').click()"); await wait(400);
    await js("document.querySelector('[data-folder=INBOX]').click()"); await wait(1200);
    const n0 = await rows();
    await js("document.querySelectorAll('#list .row [data-pick]')[0].click()");
    await js("document.querySelectorAll('#list .row [data-pick]')[1].click()"); await wait(150);
    check('ticking two emails shows the selection bar', await js("!document.querySelector('#bulkBar').hidden && document.querySelector('#bulkCount').textContent === '2 selected' && document.querySelectorAll('#list .row.picked').length === 2"));
    await shot('19-bulk');
    await js("document.querySelector('[data-bulk=archive]').click()"); await wait(700);
    check('archive both at once', (await rows()) === n0 - 2 && /Archived 2/.test(await toastText()), [await rows(), n0, await toastText()]);
    await js("document.querySelector('#toastAction').click()");
    check('undo brings both back', await until(`document.querySelectorAll('#list .row').length === ${n0}`, 4000), await rows());
    await key('a', true); await wait(150);
    check('Ctrl+A selects everything', await js("document.querySelectorAll('#list .row.picked').length === document.querySelectorAll('#list .row').length"));
    await key('Escape'); await wait(100);
    check('Esc clears the selection', await js("document.querySelector('#bulkBar').hidden && !document.querySelector('#list .row.picked')"));

    // Labels, spam and mute on the open email.
    await js("document.querySelector('[data-view=demo_personal]').click()"); await wait(1000);
    await clickRow('Call me'); await wait(700);
    await key('l'); await wait(200);
    check('L opens the label picker', await js("!document.querySelector('#labelMenu').hidden && document.querySelectorAll('#labelOpts .label-opt').length === 2"));
    await js("document.querySelector('#labelNewName').value = 'Family'; document.querySelector('#labelNew').requestSubmit()"); await wait(700);
    check('new label made and added', /Added to Family/.test(await toastText()) && await js("S.labels.demo_personal.user.some(l => l.name === 'Family') && /Family/.test(document.querySelector('#labels').textContent)"), await toastText());
    await shot('20-labels');
    await key('Escape'); await wait(100);
    const n1 = await rows();
    await key('!'); await wait(500);
    check('report spam with !', (await rows()) === n1 - 1 && /spam/.test(await toastText()));
    await js("document.querySelector('#toastAction').click()"); await wait(600);
    check('undo spam', (await rows()) === n1);
    await clickRow('Call me'); await wait(600);
    await key('m'); await wait(500);
    check('mute with M', /^Muted/.test(await toastText()) && (await rows()) === n1 - 1, await toastText());
    await js("document.querySelector('#toastAction').click()"); await wait(800);
    check('undo mute', (await rows()) === n1 && await js("!(S.settings.muted || []).length"));
    await js("document.querySelector('[data-view=all]').click()"); await wait(900);

    await clickRow('Photos'); await wait(700);
    await key('b'); await wait(300);
    check('snooze menu opens with B', await js("!document.querySelector('#snoozeMenu').hidden"));
    await shot('6-snooze');
    await js("document.querySelector('.snooze-opt').click()"); await wait(600);
    check('snoozed conversation leaves the inbox', (await rows()) === before - 1);
    await until("(document.querySelector('[data-folder=SNOOZED] .count')||{}).textContent === '1'");
    check('Snoozed folder count', (await count('[data-folder=SNOOZED] .count')) === '1');
    await js("document.querySelector('[data-folder=SNOOZED]').click()");
    await until("document.querySelectorAll('#list .row').length === 1 && !!document.querySelector('#list .until')");
    check('Snoozed folder lists it with its time', (await rows()) === 1 && (await js("!!document.querySelector('#list .until')")));
    await js("document.querySelector('[data-folder=INBOX]').click()");
    await until("document.querySelectorAll('#list .row').length > 1");

    await clickRow('Design review'); await wait(600);
    await key('#'); await wait(500);
    check('delete is instant', (await rows()) === before - 2);
    await js("document.querySelector('#toastAction').click()"); await wait(500);
    check('undo delete restores it', (await rows()) === before - 1);

    await clickRow('Trip plan'); await wait(600);
    const r0 = await rows();
    await js(`[...document.querySelectorAll('#list .row')].find(r => r.textContent.includes('Freelance')).querySelector('[data-quick=archive]').click()`); await wait(500);
    check('hover archive on another row keeps the open email', (await rows()) === r0 - 1 && (await h2()) === 'Trip plan for Lisbon — final itinerary');
    await js("document.querySelector('#toastAction').click()"); await wait(500);

    await palette('slate'); await wait(800);
    check('palette changes background', (await js("getComputedStyle(document.documentElement).getPropertyValue('--b1').trim()")) === '#2F3A46');
    await key('k', true); await wait(200);
    await js("(() => { const i = document.querySelector('#paletteInput'); i.value = 'go sent'; i.dispatchEvent(new Event('input')); })()"); await wait(200);
    await shot('7-palette');
    await key('k', true); await wait(200);
    await palette('invoice'); await wait(900);
    check('palette search finds invoice', (await rows()) === 1, await rows());

    await js("document.querySelector('[data-folder=INBOX]').click()"); await wait(1000);
    const total = await rows();
    await key('z'); await wait(800);
    check('zen mode hides sidebar and list', await js("document.body.classList.contains('zen') && getComputedStyle(document.querySelector('.list-panel')).display === 'none'"));
    check('zen progress', (await count('#zenProgress')) === `1 of ${total}`, await count('#zenProgress'));
    await shot('8-zen');
    await key('j'); await wait(600);
    check('J keeps and moves on', (await count('#zenProgress')) === `2 of ${total}`, await count('#zenProgress'));
    for (let i = 1; i < total; i++) { await key('e'); await wait(500); }
    check('zen finishes with All clear', await js("!!document.querySelector('.zen-done')"));
    await shot('9-zen-done');
    await js("document.querySelector('[data-action=zen-exit]').click()"); await wait(500);
    check('zen exits back to inbox (1 kept)', (await rows()) === 1 && !(await js("document.body.classList.contains('zen')")));

    await js("document.querySelector('[data-folder=ARCHIVED]').click()"); await wait(1000);
    const archived = await rows();
    check('Archived view lists archived mail', archived >= 4, archived);
    check('Move all to Inbox offered', await js("!document.querySelector('#moveAllBtn').hidden"));
    await js("document.querySelector('#list .row').click()"); await wait(700);
    check('Move to Inbox button on an archived email', await js("!document.querySelector('#inboxBtn').hidden"));
    await key('i'); await wait(600);
    check('I moves it back to the Inbox', (await rows()) === archived - 1 && (await toastText()) === 'Moved to Inbox', [await rows(), await toastText()]);
    await shot('11-archived');
    await js('window.confirm = () => true; 0');
    await js("document.querySelector('#moveAllBtn').click()"); await wait(1500);
    check('Move all brings the rest back', (await rows()) === 0, await rows());
    await js("document.querySelector('[data-folder=INBOX]').click()"); await wait(1000);
    check('Inbox has them again', (await rows()) >= 4, await rows());

    await js("document.querySelector('#list .row').click()"); await wait(700);
    await js("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))"); await wait(300);
    check('Esc closes the email and hides the reading panel', await js("document.body.classList.contains('reader-closed') && !S.thread"));

    await js("document.querySelector('#settingsBtn').click()"); await wait(300);
    await js("document.querySelector('#optAutoHide').scrollIntoView({block:'center'})"); await wait(200);
    await shot('5b-switches');
    check('settings use switches, not plain ticks', (await js("getComputedStyle(document.querySelector('#optLogos')).appearance")) === 'none' && (await js("document.querySelector('#optLogos').offsetWidth")) >= 40);
    check('12 themes to pick from', (await js("document.querySelectorAll('#wallChips button').length")) === 12);
    await js("document.querySelector('[data-w=Aurora]').click()"); await wait(500);
    check('Aurora theme applies', (await js("getComputedStyle(document.documentElement).getPropertyValue('--b1').trim()")) === '#1E4043');
    check('Settings stays visible in the full sidebar', await js("(() => { const s = document.querySelector('.sidebar').getBoundingClientRect(), b = document.querySelector('#settingsBtn').getBoundingClientRect(); return b.bottom <= s.bottom + 1; })()"),
      await js("[document.querySelector('.sidebar').getBoundingClientRect().bottom, document.querySelector('#settingsBtn').getBoundingClientRect().bottom]"));
    // Taskbar badge: save each size so it can be inspected for sharpness.
    for (const s of [1, 1.25, 1.5, 2]) {
      const data = await js(`drawBadge(${s})`);
      fs.writeFileSync(path.join(out, `badge-dot-${s}.png`), Buffer.from(data.split(',')[1], 'base64'));
    }
    // Account nickname + icon
    await js("document.querySelector('#settings').hidden = true; openAccountEdit(S.accounts[1].id)"); await wait(300);
    check('rename dialog opens', await js("!document.querySelector('#acctEditWrap').hidden"));
    await js("document.querySelector('#aeQuick [data-n=Work]').click()"); await wait(150);
    await shot('6a-rename');
    await js("document.querySelector('#aeSave').click()"); await wait(500);
    check('account shows its new name', (await js("document.querySelectorAll('#accounts .acct')[2].querySelector('.name').textContent")) === 'Work', await js("[...document.querySelectorAll('#accounts .acct .name')].map(n=>n.textContent)"));
    check('account shows its icon', await js("!!document.querySelectorAll('#accounts .acct')[2].querySelector('.avatar.has-ic svg')"));
    // Focus mode / Settings stay one line
    check('Focus mode button stays one line high', (await js("document.querySelector('#zenBtn').offsetHeight")) <= 64, await js("document.querySelector('#zenBtn').offsetHeight"));
    // Icon-only sidebar
    await js("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'b', ctrlKey: true}))"); await wait(400);
    check('Ctrl+B collapses the sidebar to icons', (await js("document.querySelector('.sidebar').offsetWidth")) <= 70, await js("document.querySelector('.sidebar').offsetWidth"));
    check('icon sidebar badges are round', await js("[...document.querySelectorAll('.sidebar .count')].every(c => { const r = c.getBoundingClientRect(); return r.width > 0 && Math.abs(r.width - r.height) < 1; })"),
      await js("[...document.querySelectorAll('.sidebar .count')].map(c => { const r = c.getBoundingClientRect(); return r.width + 'x' + r.height; })"));
    check('icon sidebar shows plain dots, no numbers', await js("[...document.querySelectorAll('.sidebar .count')].every(c => parseFloat(getComputedStyle(c).fontSize) === 0 && getComputedStyle(c, '::after').content === 'none' && c.getBoundingClientRect().width <= 9)"));
    // Updates section in Settings: both modes, saved.
    await js("openSettings()"); await wait(200);
    await js("document.querySelector('[data-umode=auto]').click()"); await wait(300);
    check('update mode can be set to Update by itself', (await js("document.querySelector('[data-umode=auto]').classList.contains('on')")) && (await js("S.settings.updateMode")) === 'auto');
    await js("document.querySelector('[data-umode=ask]').click()"); await wait(300);
    check('update mode back to Ask me first', await js("document.querySelector('[data-umode=ask]').classList.contains('on')"));
    check('dev build says updates work in the installed app', /installed app/.test(await js("document.querySelector('#updStatus').textContent")), await js("document.querySelector('#updStatus').textContent"));
    await js("renderUpdate({ status: 'ready', next: '9.9.9', version: '0.2.4', mode: 'ask' })"); await wait(200);
    check('ask mode shows the Restart now bar', !(await js("document.querySelector('#updBar').hidden")) && /9\.9\.9/.test(await js("document.querySelector('#updBarTitle').textContent")));
    await shot('13-update-bar');
    await js("renderUpdate({ status: 'ready', next: '9.9.9', version: '0.2.4', mode: 'auto' })"); await wait(100);
    check('auto mode installs quietly (no bar)', await js("document.querySelector('#updBar').hidden"));
    await js("renderUpdate({ status: 'unsupported', version: '0.2.4', mode: 'ask' }); document.querySelector('#settings').hidden = true"); await wait(100);
    check('icon sidebar buttons line up', await js("(() => { const xs = [...document.querySelectorAll('.sidebar .folder, .sidebar .acct, #settingsBtn')].map(b => { const r = b.getBoundingClientRect(); return Math.round(r.left + r.width / 2); }); return Math.max(...xs) - Math.min(...xs) <= 1; })()"));
    check('Settings stays visible in the icon sidebar', await js("(() => { const s = document.querySelector('.sidebar').getBoundingClientRect(), b = document.querySelector('#settingsBtn').getBoundingClientRect(); return b.bottom <= s.bottom + 1; })()"));
    check('collapsed sidebar shows no names', await js("[...document.querySelectorAll('.sidebar .name, .zen-text, .settings-btn .label-text')].every(n => n.offsetParent === null)"));
    await shot('6b-icon-sidebar');
    await js("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'b', ctrlKey: true}))"); await wait(400);
    check('Ctrl+B brings the names back', (await js("document.querySelector('.sidebar').offsetWidth")) > 150);
    await js("document.querySelector('#settingsBtn').click()"); await wait(300);
    check('settings lists both accounts', (await js("document.querySelectorAll('#accountsManage .acct-row').length")) === 2);
    await js("document.querySelector('#addAccountBtn').hidden = false");
    await shot('10-settings');
    await js("document.querySelector('#settings').scrollTop = 0"); await shot('10b-accounts');
    await js("document.querySelector('#settings').hidden = true");

    // Laptop-size windows: everything stays inside the frame.
    for (const [w, h] of [[1280, 720], [900, 600]]) {
      win.setBounds({ x: 20, y: 20, width: w, height: h }); await wait(700);
      await js("document.querySelector('#list .row').click()"); await wait(900);
      const fit = await js(`(() => { const F = document.querySelector('#frame').getBoundingClientRect();
        const bad = ['.sidebar', '.list-panel', '.reader', '#dock', '.winctl', '#thread h2'].filter(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.right > F.right + 1 || r.bottom > F.bottom + 1 || r.left < F.left - 1; });
        const d = document.querySelector('#dock').getBoundingClientRect(), rd = document.querySelector('.reader').getBoundingClientRect();
        if (d.left < rd.left || d.right > rd.right) bad.push('dock wider than reader');
        const c = document.querySelector('.compose-btn').getBoundingClientRect();
        if (c.height < 32) bad.push('compose squashed ' + c.height);
        return bad.join(', '); })()`);
      check(`everything fits at ${w}x${h}`, fit === '', fit);
      await wait(300);
      check(`sidebar needs no scrolling at ${w}x${h}`, await js("(() => { const s = document.querySelector('.sidebar'), z = document.querySelector('#settingsBtn').getBoundingClientRect(); return document.body.classList.contains('side-mini') || (s.scrollHeight <= s.clientHeight + 1 && z.bottom <= s.getBoundingClientRect().bottom + 1); })()"), await js("document.body.className + ' ' + document.querySelector('.sidebar').scrollHeight + '/' + document.querySelector('.sidebar').clientHeight"));
      await shot(`12-${w}x${h}`);
    }
    const preMax = { b: win.getBounds(), maxedClass: await js("document.body.classList.contains('maxed')"), isMax: win.isMaximized(), wins: BrowserWindow.getAllWindows().length };
    await js("document.querySelector('#wMax').click()"); await wait(700);
    check('maximize fills the screen work area', (await js("document.body.classList.contains('maxed')")) && win.getBounds().width === require('electron').screen.getDisplayMatching(win.getBounds()).workArea.width, { before: preMax, after: win.getBounds(), maxedClass: await js("document.body.classList.contains('maxed')") });
    await js("document.querySelector('#wMax').click()"); await wait(700);
    check('restore goes back to the previous size', win.getBounds().width === 900 && !(await js("document.body.classList.contains('maxed')")), win.getBounds());
  } catch (e) {
    checks.push({ name: 'fatal', ok: false, detail: String(e && e.stack || e) });
  }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ checks, errors: [...new Set(errors)] }, null, 2));
  app.exit(0);
});
