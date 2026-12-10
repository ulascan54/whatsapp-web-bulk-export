<p align="center">
  <img src="docs/logo.png" alt="Bulk Chat Exporter logo" width="128" height="128">
</p>

<h1 align="center">Bulk Chat Exporter for WhatsApp Web</h1>

<p align="center">
  <b>Export all of your WhatsApp / WhatsApp Business chats at once, from the browser, for free.</b>
</p>

<p align="center">
  <a href="https://github.com/ulascan54/whatsapp-web-bulk-export/releases/latest"><img src="https://img.shields.io/github/v/release/ulascan54/whatsapp-web-bulk-export?color=16a34a" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-16a34a" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-16a34a?logo=googlechrome&logoColor=white" alt="Manifest V3">
</p>

<p align="center">
  <a href="https://github.com/ulascan54/whatsapp-web-bulk-export/releases/latest/download/wa-bulk-export-extension.zip"><b>⬇️ Download the extension (.zip)</b></a> ·
  <a href="#option-a-chrome-extension-recommended">Install guide</a> ·
  <a href="wa-bulk-export.js">Console script</a>
</p>

A **Chrome extension** (or a single JavaScript file you paste into the browser console) for [web.whatsapp.com](https://web.whatsapp.com). It walks through your chat list one by one, loads the full history of each chat, and runs WhatsApp's own **Export chat** for every conversation. You end up with one `.zip` (containing `chat.txt`) per chat in your Downloads folder.

No installation, no account, no server, no data leaves your browser.

---

## Why?

WhatsApp only lets you export chats **one at a time**. If you have hundreds of conversations (very common on WhatsApp Business), that means hours of clicking. You may want a full export because you are:

- moving from **WhatsApp Business to personal WhatsApp** (or back), or to a new phone or account,
- keeping an archive of customer conversations before closing or resetting an account,
- backing up chats in a readable, portable format (plain text) that is not locked to Google Drive or iCloud backups,
- feeding your own conversation history into analysis or CRM tools.

Paid desktop tools such as **Backuptrans** and similar "WhatsApp transfer" apps cover this use case. They usually need a license, a desktop installation and a cable connection to your phone. This script covers the most common need, **"give me all my chats as files"**, with nothing but the browser you already have open.

| | This script | Typical paid transfer tools |
|---|---|---|
| Price | Free, MIT licensed | Paid license |
| Install | Browser extension, or nothing (paste into console) | Desktop app + phone drivers |
| Phone cable | Not needed | Usually needed |
| Data handling | Stays in your browser | Processed by third-party software |
| Output | WhatsApp's official export (`.zip` → `chat.txt`) | Proprietary / various formats |
| Source code | Open, ~300 lines, auditable | Closed |
| Restore into WhatsApp | ❌ (export only) | ✅ some tools can |

> If you need to **restore** messages back into the WhatsApp app on another phone, this script is not for you. It *exports* chats, it does not *transfer* the WhatsApp database.

## Features

- Starts at the chat that is currently open and continues **down the whole list**
- For every chat, scrolls up and clicks **"Click here to get older messages from your phone"** repeatedly, and stops when WhatsApp says **"Use WhatsApp on your phone to see older messages"**
- Exports through **⋮ → Export chat → All messages**
- Works with the virtualized chat list (tested with 400+ chats)
- Skips broadcast lists (WhatsApp does not offer export for them)
- Pauses automatically when the tab goes to the background, and resumes when you come back
- Resumable: start again from any position with `startAt`
- Dry-run mode, progress log and a final report of failed chats
- English and Turkish UI supported; other languages need a few regex additions

## Option A: Chrome extension (recommended)

<img src="docs/popup.png" alt="Extension popup" width="340">

<p>
  <a href="https://github.com/ulascan54/whatsapp-web-bulk-export/releases/latest/download/wa-bulk-export-extension.zip"><img src="https://img.shields.io/badge/Download-extension%20.zip-16a34a?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Download the extension"></a>
</p>

1. **[Download `wa-bulk-export-extension.zip`](https://github.com/ulascan54/whatsapp-web-bulk-export/releases/latest/download/wa-bulk-export-extension.zip)** (also in [`dist/`](dist) and on the [releases page](https://github.com/ulascan54/whatsapp-web-bulk-export/releases/latest)) and **unzip it** into a folder you will keep. Chrome loads the extension from that folder, so don't delete it.
2. Open `chrome://extensions` (Edge: `edge://extensions`), turn on **Developer mode**, click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).
3. Open **https://web.whatsapp.com**, log in, and click the chat you want to start from (usually the first one).
4. Click the extension icon → **Export all chats**.
5. Allow *"download multiple files"* if Chrome asks, and keep the WhatsApp tab visible until it finishes.

The popup shows a progress bar, the current chat and the counts of exported / skipped / failed chats. You can close it and reopen it at any time. The toolbar badge shows the current position, and you get a notification when the export ends. If the run is stopped or the page reloads, the popup offers **Resume at #N**.

Works in Chrome, Edge, Brave, Opera, Arc and other Chromium browsers. The extension is not in the Chrome Web Store; it is installed from this repository.

**Updating:** download the new zip, unzip it over the same folder, then click the ↻ reload button on the extension card in `chrome://extensions`.

## Option B: Console script

1. Open **https://web.whatsapp.com** in Chrome (or another Chromium browser) and log in.
2. Click the chat you want to start from, usually the **first chat** at the top of the list.
3. Open the console: `F12` or `Ctrl+Shift+J` (Windows/Linux), `Cmd+Opt+J` (macOS).
4. Paste the full contents of [`wa-bulk-export.js`](wa-bulk-export.js) and press **Enter**.
   - Chrome may ask you to type `allow pasting` first.
   - Chrome may ask *"This site is trying to download multiple files"*: click **Allow**.
5. **Keep the WhatsApp tab visible** (its own window, not minimized) until it finishes. Use another window for other work.

Each chat takes roughly 10–20 seconds, so about **1–2 hours for 400 chats**. Chats with long histories take longer.

### Controls

Run these in the same console:

```js
window.__waStop = true          // stop after the current chat
window.__waLog.slice(-20)       // last 20 log lines
window.__waDone                 // true when finished
window.__waFailed               // chats that could not be exported
window.__waSkipped              // broadcast lists that were skipped
```

### Options

Set `window.__waCfg` **before** pasting the script:

```js
window.__waCfg = {
  startAt: 150,        // resume from the 150th chat in the list (1-based). 0 = currently open chat
  dryRun: true,        // only navigate and load history, don't export
  maxChats: 10,        // process at most 10 chats
  includeMedia: false, // choose "Include media" if WhatsApp offers it
  betweenChats: 4000,  // ms to wait between chats
};
```

| Option | Default | Description |
|---|---|---|
| `startAt` | `0` | `0` starts at the open chat; `N` starts at the N-th chat in the list |
| `dryRun` | `false` | Load history but skip exporting |
| `maxChats` | `Infinity` | Limit how many chats are processed |
| `includeMedia` | `false` | Pick "Include media" when WhatsApp asks |
| `olderMaxRounds` | `300` | Max scroll-up rounds per chat |
| `olderIdleRounds` | `6` | Stop loading after this many rounds without change |
| `delay` | `1200` | Base delay (ms) between UI actions |
| `betweenChats` | `4000` | Delay (ms) between chats |

## Output

One file per chat in your Downloads folder, named after the chat (contact name or phone number), for example `John Doe.zip`. Each zip contains WhatsApp's plain-text export (`chat.txt`). Recent WhatsApp Web versions do not include media in web exports.

Tip: point Chrome's download folder to an empty folder before you start. To unzip everything at once (macOS/Linux), run this inside that folder:

```bash
for f in *.zip; do unzip -o "$f" -d "exports/${f%.zip}"; done
```

## Limitations

- **History depth:** WhatsApp Web can only fetch as much history as your phone is willing to sync. When it shows *"Use WhatsApp on your phone to see older messages"*, older messages can only be exported from the phone app.
- **Not exportable:** broadcast lists and official accounts (such as the WhatsApp or operator accounts) have no "Export chat" option. They are reported in `__waFailed` / `__waSkipped`.
- **List order:** WhatsApp sorts chats by last activity. If a new message arrives during the run, that chat moves to the top and the list shifts by one, so check `__waLog` at the end and re-run single chats if needed.
- **Background tabs:** Chrome stops rendering hidden tabs. The script waits until the tab is visible again.
- **UI changes:** WhatsApp Web changes often. If something breaks, please open an issue with the log (`__waLog`).

## Roadmap

- [x] Browser extension with a start/stop button and progress bar
- [ ] Select specific chats (or filter by label / unread / groups)
- [ ] Combine exports into a single searchable archive (HTML / JSON / CSV)
- [ ] More UI languages

## Project structure

```
wa-bulk-export.js        # the exporter core; paste into the console, or used by the extension
extension/
  manifest.json          # Manifest V3, only runs on web.whatsapp.com
  exporter.js            # copy of wa-bulk-export.js (run scripts/sync-extension.sh after editing)
  content.js             # bridge between popup and exporter, saves progress
  popup.html/.js/.css    # UI
  background.js          # toolbar badge + "finished" notification
scripts/sync-extension.sh  # copy the core into extension/
scripts/build.sh           # sync + build dist/wa-bulk-export-extension.zip
dist/                      # ready-to-install extension package
```

See the [privacy policy](PRIVACY.md). Permissions: `storage` (progress for the popup), `notifications` (finished message) and access to `web.whatsapp.com` only. No analytics, no network requests, no remote code.

## Contributing

Issues and pull requests are welcome, especially for **other UI languages**: add the localized strings to the `RX` object at the top of [`wa-bulk-export.js`](wa-bulk-export.js), then run `scripts/sync-extension.sh`.

## Disclaimer

This project is **not affiliated with, endorsed by or connected to WhatsApp LLC or Meta Platforms, Inc.** "WhatsApp" is a trademark of its respective owner. Backuptrans is mentioned only for comparison and is a trademark of its respective owner.

The script only automates clicks that you could do yourself in the WhatsApp Web interface, on your own account. Use it only for your own data, and comply with WhatsApp's Terms of Service and the privacy laws that apply to the people in your chats (e.g. GDPR / KVKK). Use at your own risk.

## License

[MIT](LICENSE)
