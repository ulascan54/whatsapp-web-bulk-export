// Toolbar badge with progress + a notification when the export ends.
chrome.runtime.onMessage.addListener(msg => {
  if (msg.type !== 'progress') return;
  const s = msg.state;
  if (s.running) {
    chrome.action.setBadgeBackgroundColor({ color: s.waiting ? '#d97706' : '#16a34a' });
    chrome.action.setBadgeText({ text: s.waiting ? '❚❚' : String(s.position || '') });
    return;
  }
  chrome.action.setBadgeText({ text: '' });
  const failed = (s.failed || []).length;
  chrome.notifications.create('wa-bulk-export-done', {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: s.error ? 'Export stopped with an error' : s.stopped ? 'Export stopped' : 'Export finished',
    message: s.error || `Exported ${s.exported || 0} chats` + (failed ? `, ${failed} failed` : '') + '. Files are in your Downloads folder.',
  });
});
