# Pane

A calm, dark glass Gmail client for Windows.

![Pane](docs/screenshot.png)

## Download

Get **Pane.exe** from the [latest release](../../releases/latest). It's a single portable file:
double-click it to run, with no installer and nothing to set up.

1. Click **Continue with Google** and pick your Gmail account in the browser.
2. Google shows "Google hasn't verified this app". Click **Advanced → Go to Pane** (you only see this once).
3. Your inbox opens. A short tour shows you around; press **?** any time for shortcuts.

Windows may warn that the file is from an unknown publisher (it isn't code-signed). Click **More info → Run anyway**.

> **Early access:** while Pane's Google sign-in is in testing, only Gmail addresses the maintainer has
> added can sign in. Everyone else sees "Access blocked". Open an issue to ask for access, or click
> **Try with sample mail** to look around without an account.

## Features

- **Multiple Gmail accounts** with one **All inboxes** view (each account gets its own soft colour), or one account at a time (Ctrl+1, Ctrl+2…)
- **Right-click menus** on emails, the reader, accounts, links and text
- **Resizable panels** (drag the gaps), adjustable **email text size** (− / +, Ctrl + scroll)
- **Focus mode** (Z): one email at a time, full screen. Archive, snooze, reply or keep, and finish with "All clear"
- **Search or jump to anything** (Ctrl+K): folders, accounts, labels, actions, or search your mail
- **Snooze** (B): hide an email until later and get it back unread with a notification
- **Archived** folder with **Move to Inbox** (I) and **Move all to Inbox**
- **Undo** for send, archive, delete and snooze
- **One-click unsubscribe** on newsletters
- Sender logos, copyable one-time codes, emails grouped by day
- Remote images blocked until you allow them (per email or per sender); emails render with scripts off
- Fast start: opens on your last-seen inbox straight away and preloads emails you're likely to open next
- Lives in the **system tray** with an unread badge; can start with Windows
- A rounded glass window with its own controls; backgrounds Graphite, Slate, Mocha and Midnight
- Inbox-zero streak

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| J / K | Next / previous email |
| C | New message |
| R / A / F | Reply / Reply all / Forward |
| E | Archive |
| I | Move back to Inbox |
| B | Snooze |
| # or Delete | Delete |
| S | Star |
| U | Mark unread |
| Z | Focus mode (J keeps an email and moves on, Esc exits) |
| Ctrl+K | Search or jump to anything |
| / | Search mail |
| Ctrl + / Ctrl − / Ctrl 0 | Email text size |
| Ctrl+1 / Ctrl+2… | All inboxes / one account |
| Ctrl+Enter | Send |
| ? | All shortcuts |

## Privacy

Pane talks only to Google. Everything it keeps is in `%APPDATA%\Pane` on your PC: settings, your
accounts' sign-in tokens, your snoozes and a small cache of inbox headers (so it opens instantly). The
tokens, snoozes and cache are encrypted with Windows' own per-user encryption. Email bodies are never
stored on disk.

Pane asks for `gmail.modify`: read, label, archive, trash and send. It cannot permanently delete mail.
Snoozes are kept by Pane, not Gmail: a snoozed email is archived and comes back while Pane is running
(in the tray is enough).

## Build from source

```powershell
npm install
npm start
```

Click **Try with sample mail** to explore without an account.

To sign in with a build from source you need a Google key (the release .exe has one built in):
either paste your own under **Advanced: use your own Google key** on the sign-in screen, or set up a
built-in one:

1. Create a project at https://console.cloud.google.com/projectcreate
2. Enable the Gmail API: https://console.cloud.google.com/apis/library/gmail.googleapis.com
3. Google Auth Platform → Branding / Audience: **External**, add the scope
   `https://www.googleapis.com/auth/gmail.modify`, and add test users (or publish the app).
4. Clients → **Create client → Desktop app**.
5. Save the downloaded JSON as `src/oauth-client.json` (or fill in `src/oauth-client.example.json` and rename it).

`src/oauth-client.json` is in `.gitignore`, so it stays out of the repo but is packed into the `.exe`
you build with `npm run dist` (output in `dist/`).

## Test

```powershell
npx electron scripts/smoke.js C:\path\to\output
```

Runs the app with sample mail, clicks through the main flows (tour, right-click, resizing, reading,
reply, archive, snooze, Focus mode, Archived, small windows) and writes `result.json` plus screenshots.
