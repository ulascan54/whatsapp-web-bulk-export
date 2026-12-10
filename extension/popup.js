const WA_URL = 'https://web.whatsapp.com/';
const $ = id => document.getElementById(id);
const show = (id, on = true) => { $(id).hidden = !on; };
let tabId = null;

async function send(cmd, extra = {}) {
  try { return await chrome.tabs.sendMessage(tabId, { cmd, ...extra }); }
  catch { return null; } // content script not there (tab opened before the extension was installed)
}

function render(s) {
  if (!s) return;
  $('log').textContent = (s.log || []).join('\n');
  $('log').scrollTop = $('log').scrollHeight;

  if (s.running) {
    show('setup', false); show('result', false); show('progress');
    const pct = s.total ? Math.round((s.position / s.total) * 100) : 0;
    $('barFill').style.width = pct + '%';
    $('pos').textContent = s.position ? `Chat ${s.position} of ${s.total} (${pct}%)` : 'Starting…';
    $('cur').textContent = s.current || '';
    show('warn', !!s.waiting);
    $('nExported').textContent = s.exported || 0;
    $('nSkipped').textContent = (s.skipped || []).length;
    $('nFailed').textContent = (s.failed || []).length;
    return;
  }

  show('progress', false);
  const failed = s.failed || [];
  const head = s.error ? `⚠️ ${s.error}`
    : s.interrupted ? '⚠️ The export was interrupted (page reloaded or closed).'
    : s.stopped ? '⏹ Export stopped.'
    : '✅ Export finished.';
  $('resultText').textContent = `${head} Exported: ${s.exported || 0}, skipped: ${(s.skipped || []).length}, failed: ${failed.length}.`;
  $('failedList').innerHTML = '';
  failed.forEach(n => { const li = document.createElement('li'); li.textContent = n; $('failedList').appendChild(li); });
  show('result'); show('setup', false);

  // Offer to resume where the last run ended
  if ((s.interrupted || s.stopped) && s.position) {
    $('resumeAt').textContent = `#${s.position}` + (s.current ? ` (${s.current})` : '');
    $('resumeRow').dataset.pos = s.position;
    show('resumeRow');
  }
}

function readCfg() {
  const from = document.querySelector('input[name=from]:checked').value;
  const cfg = {
    dryRun: $('dryRun').checked,
    includeMedia: $('includeMedia').checked,
    betweenChats: Math.max(0, +$('betweenChats').value || 0),
  };
  if (+$('maxChats').value > 0) cfg.maxChats = +$('maxChats').value;
  if (from === 'pos') cfg.startAt = Math.max(1, +$('startAt').value || 1);
  if (from === 'resume') cfg.startAt = +$('resumeRow').dataset.pos;
  return cfg;
}

async function init() {
  let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !(tab.url || '').startsWith(WA_URL)) {
    show('notWa');
    $('openWa').onclick = async () => {
      const [wa] = await chrome.tabs.query({ url: WA_URL + '*' });
      if (wa) { await chrome.tabs.update(wa.id, { active: true }); await chrome.windows.update(wa.windowId, { focused: true }); }
      else await chrome.tabs.create({ url: WA_URL });
      window.close();
    };
    return;
  }
  tabId = tab.id;
  show('main');

  const p = await send('probe');
  if (!p) { $('info').textContent = 'Reload the WhatsApp Web tab once so the extension can connect to it.'; show('setup', false); return; }
  if (!p.loggedIn) { $('info').textContent = 'Log in to WhatsApp Web first (scan the QR code).'; show('setup', false); return; }
  $('info').textContent = `${p.total} chats in your list.`;
  $('openName').textContent = p.openChat ? `(${p.openChat})` : '(none – click a chat first)';
  if (!p.openChat) document.querySelector('input[value=pos]').checked = true;

  const { state } = await chrome.storage.local.get('state');
  if (p.running) render(state);
  else if (state && !state.running && (state.interrupted || state.stopped || state.finished || state.error)) render(state);
}

$('start').onclick = async () => {
  const cfg = readCfg();
  const r = await send('start', { cfg });
  if (!r || !r.ok) { $('info').textContent = (r && r.error) || 'Could not start. Reload the WhatsApp tab and try again.'; return; }
  render({ running: true, log: [] });
};
$('stop').onclick = () => { send('stop'); $('pos').textContent = 'Stopping after the current step…'; };
$('again').onclick = () => { show('result', false); show('setup'); };
$('saveLog').onclick = async () => {
  const r = await send('log');
  const blob = new Blob([(r?.log || []).join('\n')], { type: 'text/plain' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'wa-bulk-export-log.txt' });
  a.click();
};

chrome.storage.onChanged.addListener(ch => { if (ch.state) render(ch.state.newValue); });
init();
