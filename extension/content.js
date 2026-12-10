// Bridge between the popup and the exporter running on web.whatsapp.com.
// Progress is mirrored to chrome.storage.local so the popup can be closed and reopened.

let running = false;

const save = state => chrome.storage.local.set({ state: { ...state, updatedAt: Date.now() } });

// A page reload kills a running export: mark it as interrupted so the popup can offer to resume.
chrome.storage.local.get('state').then(({ state }) => {
  if (state && state.running) save({ ...state, running: false, interrupted: true });
});

function start(cfg) {
  if (running) return { ok: false, error: 'An export is already running.' };
  running = true;
  window.__waStop = false;
  let last = null;
  const onEvent = s => {
    last = s;
    save(s);
    chrome.runtime.sendMessage({ type: 'progress', state: s }).catch(() => {});
  };
  window.waBulkExport(cfg, onEvent)
    .catch(e => {
      const s = { ...(last || {}), running: false, error: 'Crashed: ' + e.message };
      save(s);
      chrome.runtime.sendMessage({ type: 'progress', state: s }).catch(() => {});
    })
    .finally(() => { running = false; });
  return { ok: true };
}

function probe() {
  const pane = document.querySelector('#pane-side');
  const selected = pane && [...pane.querySelectorAll('[role="row"]')].find(r =>
    r.getAttribute('aria-selected') === 'true' || r.querySelector('[aria-selected="true"]'));
  return {
    loggedIn: !!pane,
    openChat: selected ? (selected.querySelector('span[title]')?.getAttribute('title') || '') : '',
    total: parseInt(pane?.querySelector('[role="grid"]')?.getAttribute('aria-rowcount') || '0', 10),
    running,
  };
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.cmd === 'probe') reply(probe());
  else if (msg.cmd === 'start') reply(start(msg.cfg || {}));
  else if (msg.cmd === 'stop') { window.__waStop = true; reply({ ok: true }); }
  else if (msg.cmd === 'log') reply({ log: window.__waLog || [] });
});
