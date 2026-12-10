# Privacy Policy – Bulk Chat Exporter for WhatsApp Web

_Last updated: 10 December 2026_

Bulk Chat Exporter for WhatsApp Web ("the extension") is an open-source browser extension that automates WhatsApp Web's own **Export chat** feature for all chats in your list.

## What data the extension handles

- The extension runs **only on `https://web.whatsapp.com`**, inside your own browser, on the account you are logged in to.
- To do its job it reads the chat list and the chat window on that page (chat names, the open chat, buttons and menus) and clicks WhatsApp's export buttons for you.
- The exported files are created **by WhatsApp Web itself** and saved by your browser to your own Downloads folder.

## What is stored

- Progress information (current position in the chat list, current chat name, counts of exported/skipped/failed chats, and the last log lines) is stored in `chrome.storage.local` **on your device**, so the popup can show progress and offer to resume. You can clear it by removing the extension.

## What is NOT done

- No data is sent to the developer or to any third party. The extension makes **no network requests** of its own.
- No analytics, tracking, advertising or remote code.
- No data is sold, transferred or used for any purpose other than the single purpose described above.

## Permissions

| Permission | Why |
|---|---|
| `https://web.whatsapp.com/*` | Run the exporter on WhatsApp Web |
| `storage` | Keep export progress locally for the popup and resume |
| `notifications` | Tell you when the export has finished |

## Contact

Questions or issues: https://github.com/ulascan54/whatsapp-web-bulk-export/issues

This extension is not affiliated with, endorsed by or connected to WhatsApp LLC or Meta Platforms, Inc.
