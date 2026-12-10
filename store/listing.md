# Chrome Web Store listing

## Name
Bulk Chat Exporter for WhatsApp Web

## Summary (max 132 chars)
Export all your WhatsApp & WhatsApp Business chats at once from WhatsApp Web. Free, open source, runs locally.

## Category
Tools  (alternative: Productivity → Tools)

## Language
English

## Description
WhatsApp only lets you export chats one at a time. With hundreds of conversations, especially on WhatsApp Business, that means hours of clicking.

Bulk Chat Exporter for WhatsApp Web does it for you. Open WhatsApp Web, click the extension, press "Export all chats", and it walks through your whole chat list:

• Loads the full history of every chat ("get older messages from your phone") until WhatsApp says older messages are only on the phone
• Runs WhatsApp's own "Export chat" (All messages) for each conversation
• Saves one .zip (chat text) per chat to your Downloads folder

FEATURES
• Starts at the open chat, a position you choose, or resumes where it stopped
• Progress bar, current chat, exported / skipped / failed counts and a log
• Toolbar badge with the current position and a notification when finished
• Pauses automatically while the WhatsApp tab is in the background
• Dry-run mode and a limit on how many chats to process
• Tested with 400+ chats; English and Turkish WhatsApp UI

PRIVACY
Everything happens in your browser. The extension makes no network requests, has no analytics and sends no data anywhere. The exported files are created by WhatsApp Web itself. Source code: https://github.com/ulascan54/whatsapp-web-bulk-export

GOOD TO KNOW
• Keep the WhatsApp tab visible while the export runs (Chrome pauses hidden tabs).
• Allow "download multiple files" when Chrome asks.
• Broadcast lists and official accounts have no export option in WhatsApp and are skipped.
• This tool exports chats to files; it does not restore messages into WhatsApp.

Not affiliated with, endorsed by or connected to WhatsApp LLC or Meta Platforms, Inc. WhatsApp is a trademark of its respective owner.

## Single purpose
Export all chats of the user's own WhatsApp Web account to files by automating WhatsApp Web's built-in "Export chat" feature.

## Permission justifications
- Host permission (https://web.whatsapp.com/*): The extension must run on WhatsApp Web to open each chat, load its older messages and click WhatsApp's own "Export chat" button. It runs on no other site.
- storage: Stores export progress (position, current chat name, counts, recent log lines) locally so the popup can show progress after being reopened and can resume an interrupted export.
- notifications: Shows a single notification when the export has finished or stopped.

## Remote code
No, I am not using remote code. All JavaScript is packaged in the extension.

## Data usage (Privacy practices tab)
- Collected data types: none of the listed types are collected or transmitted. (Chat names are only processed locally in the browser and stored locally in chrome.storage.local for the progress display.)
- Certify: not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not used for creditworthiness or lending.

## Privacy policy URL
https://github.com/ulascan54/whatsapp-web-bulk-export/blob/main/PRIVACY.md

## Homepage / Support URL
https://github.com/ulascan54/whatsapp-web-bulk-export
https://github.com/ulascan54/whatsapp-web-bulk-export/issues
