/*!
 * Bulk Chat Exporter for WhatsApp Web
 * https://github.com/ulascan54/whatsapp-web-bulk-export
 * MIT License
 *
 * Walks through every chat in WhatsApp Web, starting from the chat that is
 * currently open, and for each one:
 *   1. scrolls up and clicks "Click here to get older messages from your phone"
 *      until WhatsApp says "Use WhatsApp on your phone to see older messages",
 *   2. exports the chat via  ⋮ menu → "Export chat"  (downloads a .zip).
 *
 * Usage:
 *   1. Open https://web.whatsapp.com and log in.
 *   2. Click the chat you want to start from (usually the first one).
 *   3. Open DevTools (F12 / Cmd+Opt+J) → Console, paste this whole file, press Enter.
 *   4. Keep the WhatsApp tab in the foreground until it finishes.
 *
 * Stop:      window.__waStop = true
 * Progress:  window.__waLog            (array of log lines)
 * Result:    window.__waDone, window.__waFailed, window.__waSkipped
 * Options:   set  window.__waCfg = { startAt: 120, dryRun: true, ... }  before pasting.
 *
 * The same file is used by the Chrome extension (extension/exporter.js is a copy,
 * run `scripts/sync-extension.sh` after editing). There it only defines
 * window.waBulkExport(cfg, onEvent) and does not start by itself.
 *
 * Supports the English and Turkish WhatsApp Web UI. Other languages: extend `RX` below.
 */
(() => {
async function waBulkExport(userCfg = {}, onEvent = () => {}) {
  const CFG = {
    includeMedia: false,   // pick "Include media" instead of "Without media" if WhatsApp asks
    olderMaxRounds: 300,   // max scroll-up rounds per chat
    olderIdleRounds: 6,    // stop loading after this many rounds with no change
    delay: 1200,           // base delay in ms
    betweenChats: 4000,    // pause between chats in ms
    dryRun: false,         // true: navigate and load history but do not export
    maxChats: Infinity,    // process at most this many chats
    startAt: 0,            // 0 = start at the open chat; N = start at the N-th chat in the list (1-based)
    ...userCfg,
  };
  const visited = new Set();
  const failed = [];
  const skipped = [];
  window.__waStop = false;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  window.__waLog = [];
  window.__waDone = false;
  // Progress snapshot for UIs (the extension popup); `position` is 1-based
  const status = { running: true, position: 0, total: 0, current: '', exported: 0, waiting: false };
  const emit = (extra = {}) => {
    Object.assign(status, extra);
    try {
      onEvent({ ...status, processed: visited.size, failed: [...failed], skipped: [...skipped], log: window.__waLog.slice(-30) });
    } catch (e) { /* a broken listener must not stop the export */ }
  };
  const log = (...a) => {
    window.__waLog.push(new Date().toTimeString().slice(0, 8) + ' ' + a.filter(x => typeof x !== 'object').join(' '));
    console.log('%c[WA-EXPORT]', 'color:#25D366;font-weight:bold', ...a);
    emit();
  };

  // UI texts (English + Turkish). Add your language here if needed.
  const RX = {
    // "Use WhatsApp on your phone to see older messages" → stop loading here
    useApp: /use whatsapp on your phone|whatsapp on your phone to see older|uygulamasını kullan|telefonunuzdaki whatsapp|daha eski mesajları görmek/i,
    older: /older messages from your phone|get older messages|eski mesajlar.*(tıkla|al)/i,
    more: /^(more|diğer|daha fazla)$/i,
    export: /^(export chat|sohbeti dışa aktar)$/i,
    withMedia: /include media|attach media|medya ekle|medyayı ekle/i,
    noMedia: /without media|medya olmadan|medyasız/i,
    confirm: /^(export|ok|save|dışa aktar|tamam|kaydet)$/i,
    allMessages: /all messages|tüm mesajlar/i,
  };
  const SEL = {
    menuBtn: '#main header [aria-label="Menu"], #main header [aria-label="Menü"], #main header [data-icon="menu"], #main header [data-icon="more-refreshed"]',
    broadcast: '#main header [aria-label="Broadcast list info"], #main header [aria-label="Toplu mesaj listesi bilgisi"]',
  };

  const visible = el => el && el.offsetParent !== null;

  // Deepest visible element whose text matches `rx`
  function findText(rx, root = document) {
    if (!root) return null;
    const hits = [...root.querySelectorAll('[role="button"],[role="menuitem"],button,li,a,span,div')]
      .filter(el => {
        if (!visible(el)) return false;
        const t = (el.innerText || el.getAttribute('aria-label') || '').trim();
        return t && t.length < 160 && rx.test(t);
      });
    return hits.find(h => !hits.some(o => o !== h && h.contains(o))) || null;
  }

  // Full mouse event chain so React handlers fire
  function fire(el) {
    const t = el.closest('[role="button"],[role="menuitem"],[role="row"],[role="listitem"],button,li,a') || el;
    t.scrollIntoView({ block: 'center' });
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      t.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
  }

  // Coordinate-based click, closest to a real mouse click
  function realClick(el) {
    const r = el.getBoundingClientRect();
    const x = r.left + Math.min(r.width / 2, 60), y = r.top + r.height / 2;
    const target = document.elementFromPoint(x, y) || el;
    const base = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 };
    const P = window.PointerEvent || MouseEvent;
    target.dispatchEvent(new P('pointerover', base));
    target.dispatchEvent(new P('pointerdown', { ...base, buttons: 1, pointerType: 'mouse', isPrimary: true }));
    target.dispatchEvent(new MouseEvent('mousedown', { ...base, buttons: 1 }));
    target.dispatchEvent(new P('pointerup', { ...base, pointerType: 'mouse', isPrimary: true }));
    target.dispatchEvent(new MouseEvent('mouseup', base));
    target.dispatchEvent(new MouseEvent('click', base));
  }

  async function waitFor(fn, timeout = 8000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) { const r = fn(); if (r) return r; await sleep(250); }
    return null;
  }

  // ---- Chat list ----
  // The list is virtualized: ~20 DOM rows are recycled while scrolling, so
  // data-testid numbers are NOT positions. Real position = translateY / row height.
  const pane = () => document.querySelector('#pane-side');
  const rows = () => [...(pane()?.querySelectorAll('[role="listitem"], [role="row"]') || [])]
    .filter(visible)
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  const rowName = r => r.querySelector('span[title]')?.getAttribute('title') || (r.innerText || '').split('\n')[0].trim();
  const rowIndex = r => { const m = /translateY\((-?[\d.]+)px\)/.exec(r.style.transform || ''); return m ? Math.round(+m[1] / (r.offsetHeight || 76)) : -1; };
  const rowAt = i => rows().find(r => rowIndex(r) === i);
  const isSelected = r => !!(r && (r.getAttribute('aria-selected') === 'true' || r.querySelector('[aria-selected="true"]')));
  const totalRows = () => parseInt(pane()?.querySelector('[role="grid"]')?.getAttribute('aria-rowcount') || '0', 10);
  const selectedIndex = () => { const r = rows().find(isSelected); return r ? rowIndex(r) : -1; };

  // Scroll the list so that row i is fully visible
  async function bringRow(i) {
    const p = pane();
    for (let t = 0; t < 10 && !window.__waStop; t++) {
      const r = rowAt(i);
      if (r) {
        const rr = r.getBoundingClientRect(), pr = p.getBoundingClientRect();
        if (rr.top >= pr.top && rr.bottom <= pr.bottom) return r;
      }
      const h = rows()[0]?.offsetHeight || 76;
      p.scrollTop = Math.max(0, i * h - p.clientHeight / 2 + h / 2);
      await sleep(600);
    }
    return rowAt(i);
  }

  // Open row i; tries several click strategies, done when the row becomes selected
  async function openIndex(i) {
    const row = await bringRow(i);
    if (!row) return false;
    const opened = () => isSelected(rowAt(i));
    if (opened()) return true;
    const tries = [
      r => realClick(r.querySelector('span[title]') || r),
      r => realClick(r),
      r => realClick(r.querySelector('[tabindex]') || r),
      r => (r.querySelector('[aria-selected]') || r).click(),
    ];
    for (let k = 0; k < tries.length; k++) {
      const r = rowAt(i) || await bringRow(i);
      if (!r) return false;
      tries[k](r);
      if (await waitFor(opened, 2500)) { await waitFor(() => document.querySelector('#main header'), 4000); return true; }
      log(`   click strategy ${k + 1} did not work, trying the next one…`);
    }
    return false;
  }

  // ---- Load older messages ----
  function messageScroller() {
    const main = document.querySelector('#main');
    if (!main) return null;
    const known = main.querySelector('[data-testid="conversation-panel-messages"]');
    if (known) return known;
    let best = null;
    main.querySelectorAll('div').forEach(d => {
      if (d.scrollHeight > d.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(d).overflowY))
        if (!best || d.scrollHeight > best.scrollHeight) best = d;
    });
    return best;
  }

  async function loadOlder() {
    let idle = 0, lastH = -1, clicks = 0;
    for (let i = 0; i < CFG.olderMaxRounds && idle < CFG.olderIdleRounds && !window.__waStop; i++) {
      const sc = messageScroller();
      if (!sc) break;
      sc.scrollTop = 0;
      await sleep(CFG.delay);
      const main = document.querySelector('#main');
      if (findText(RX.useApp, main)) {
        log('   "use WhatsApp on your phone" notice reached → stop loading');
        break;
      }
      // Ignore matches inside message bubbles (e.g. a message that contains the same words)
      let btn = findText(RX.older, main);
      if (btn && btn.closest('[data-id], .message-in, .message-out')) btn = null;
      if (btn) { fire(btn); clicks++; await sleep(CFG.delay * 2); }
      const h = sc.scrollHeight;
      idle = (h === lastH && !btn) ? idle + 1 : 0;
      lastH = h;
    }
    log(`   finished loading older messages (requested from phone: ${clicks}x)`);
  }

  // ---- Export ----
  async function exportChat() {
    const headerBtns = [...document.querySelectorAll('#main header [role="button"], #main header button')].filter(visible);
    const menuBtn = document.querySelector(SEL.menuBtn) || headerBtns[headerBtns.length - 1];
    if (!menuBtn) throw new Error('chat menu (⋮) not found');
    fire(menuBtn);
    await sleep(800);

    const menuItem = rx => [...document.querySelectorAll('[role="menuitem"]')].filter(visible).find(e => rx.test((e.innerText || '').trim()));
    let exp = await waitFor(() => menuItem(RX.export), 2000);
    if (!exp) {
      const more = await waitFor(() => menuItem(RX.more), 1500);
      if (!more) { fire(menuBtn); await sleep(400); throw new Error('no "Export chat" in menu'); }
      fire(more);
      exp = await waitFor(() => menuItem(RX.export), 4000);
    }
    if (!exp) throw new Error('"Export chat" not found');
    fire(exp);

    // Dialog: make sure "All messages" is selected, then press "Export"
    const dlg = await waitFor(() => document.querySelector('[role="dialog"]'), 5000);
    if (!dlg) throw new Error('export dialog did not open');
    const all = [...dlg.querySelectorAll('label')].find(l => RX.allMessages.test(l.innerText));
    const allRadio = all && (all.querySelector('input[type=radio]') || document.getElementById(all.htmlFor) || all.parentElement.querySelector('input[type=radio]'));
    if (allRadio && !allRadio.checked) { all.click(); await sleep(400); }

    // Confirm; if a media choice shows up, pick according to CFG.includeMedia
    for (let step = 0; step < 3; step++) {
      const d = document.querySelector('[role="dialog"]');
      if (!d) break;
      const opt = findText(CFG.includeMedia ? RX.withMedia : RX.noMedia, d);
      if (opt) { fire(opt); await sleep(600); }
      const btn = [...d.querySelectorAll('button,[role="button"]')].find(b => RX.confirm.test((b.innerText || '').trim()));
      if (!btn) break;
      btn.click();
      await sleep(CFG.delay * 1.5);
    }

    await sleep(CFG.delay * 3); // let the download start
    if (document.querySelector('[role="dialog"], [role="menuitem"]'))
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }

  async function processOpenChat(name) {
    log(`▶ ${name}`);
    try {
      await sleep(CFG.delay);
      // WhatsApp offers no export for broadcast lists → skip
      if (document.querySelector(SEL.broadcast)) {
        log('   broadcast list, cannot be exported → skipped');
        skipped.push(name); visited.add(name + '#' + visited.size); return;
      }
      await loadOlder();
      if (window.__waStop) return;
      if (CFG.dryRun) log('   (dry run: export skipped)');
      else { await exportChat(); status.exported++; }
      log(`✔ ${name}`);
    } catch (e) {
      failed.push(name);
      log(`✖ ${name}: ${e.message}`);
    }
    visited.add(name + '#' + visited.size);
  }

  // ---- Main loop: start at the open chat and walk down the list ----
  const abort = msg => { log(msg); emit({ running: false, error: msg }); window.__waDone = true; return status; };
  if (!pane()) return abort('Chat list (#pane-side) not found. Is WhatsApp Web open and logged in?');
  let i = CFG.startAt ? CFG.startAt - 1 : selectedIndex();
  if (i < 0) return abort('No open chat found. Click the chat you want to start from, then run the script again.');
  let curName = '', lastName = null;
  log(`Starting at chat ${i + 1} of ${totalRows()}`);

  for (; i < totalRows() && !window.__waStop && visited.size < CFG.maxChats; i++) {
    // Chrome stops rendering the list while the tab is hidden → wait until it is visible again
    let row = null;
    for (let tries = 0; tries < 5 && !row && !window.__waStop; tries++) {
      if (document.hidden) {
        log('   WhatsApp tab is in the background, waiting for it to be visible…');
        emit({ waiting: true });
        while (document.hidden && !window.__waStop) await sleep(2000);
        emit({ waiting: false });
      }
      row = await bringRow(i);
      if (!row) await sleep(3000);
    }
    if (window.__waStop) break;
    if (!row) { log(`✖ row ${i + 1} not found`); failed.push(`row ${i + 1}`); continue; }
    curName = rowName(row);
    // A new message may move the same chat down the list → don't export it twice in a row
    if (curName === lastName) { log(`   ${curName} was just exported, skipping`); continue; }
    emit({ position: i + 1, total: totalRows(), current: curName });
    log(`→ ${i + 1}/${totalRows()}: ${curName}`);
    if (!(await openIndex(i))) { failed.push(curName); log(`✖ ${curName}: could not open chat`); continue; }
    await processOpenChat(curName);
    lastName = curName;
    await sleep(CFG.betweenChats);
  }

  log(window.__waStop ? `Stopped. Last chat: ${curName}.` : 'Reached the end of the list.',
    `Processed: ${visited.size}, skipped (broadcast): ${skipped.length}, failed: ${failed.length}`);
  if (failed.length) console.table(failed);
  window.__waFailed = failed;
  window.__waSkipped = skipped;
  window.__waDone = true;
  emit({ running: false, stopped: !!window.__waStop, finished: !window.__waStop });
  return status;
}

window.waBulkExport = waBulkExport;
// Pasted into the console → start right away. Loaded by the extension → wait for the popup.
if (!window.__WA_EXTENSION__) {
  waBulkExport(window.__waCfg || {})
    .catch(e => { (window.__waLog || []).push('CRASHED: ' + e.message); console.error(e); window.__waDone = true; });
}
})();
