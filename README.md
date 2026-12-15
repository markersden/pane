<div align="center">

<img src="docs/icon.png" width="96" alt="Pane icon">

# Pane

**Your Gmail, calm.**<br>
A dark glass mail app for Windows: quick, keyboard-friendly, and built for getting through your inbox, not living in it.

[![Download for Windows](https://img.shields.io/badge/Download_for_Windows-f2f3f5?style=for-the-badge&logo=windows&logoColor=17181c)](../../releases/latest)
&nbsp;
[![Website](https://img.shields.io/badge/Website-2a2c31?style=for-the-badge)](https://markersden.github.io/pane/)

![Latest release](https://img.shields.io/github/v/release/markersden/pane?style=flat-square&color=3a3d44&label=latest)
![Windows 10 and 11](https://img.shields.io/badge/Windows-10_%7C_11-3a3d44?style=flat-square)
![Free](https://img.shields.io/badge/price-free-3a3d44?style=flat-square)
![No tracking](https://img.shields.io/badge/tracking-none-3a3d44?style=flat-square)

<br>

<img src="docs/shots/reading.png" alt="Pane showing an inbox and an open email" width="900">

</div>

## Why Pane?

Gmail in a browser tab is busy: ads, chat, Meet, a dozen buttons you never press. Pane is just your mail,
in a calm grey glass window that sits on your desktop like a real app.

- **No clutter.** No colourful buttons, no sidebar of apps. Your mail and nothing else.
- **Fast.** Opens on your inbox straight away and loads the next emails before you click them.
- **Keyboard-first.** Get through your inbox with J, K and E, or press Ctrl+K and jump anywhere.
- **Private.** Your mail goes only between your PC and Google. No servers, no analytics, no ads.

## A look around

<table>
<tr>
<td width="50%"><img src="docs/shots/focus-mode.png" alt="Focus mode"><br><b>Focus mode</b>: go through unread mail one email at a time. Archive, snooze, reply or keep, then move on.</td>
<td width="50%"><img src="docs/shots/command-palette.png" alt="Command palette"><br><b>Ctrl+K</b>: jump to any folder, account or action, or search your mail, without touching the mouse.</td>
</tr>
<tr>
<td><img src="docs/shots/rename-account.png" alt="Rename an account"><br><b>Name your accounts</b>: call them Work, Personal or School and give each its own icon.</td>
<td><img src="docs/shots/icon-sidebar.png" alt="Icon-only sidebar"><br><b>Icon-only sidebar</b>: press Ctrl+B for more room. Unread mail shows as a small white dot.</td>
</tr>
<tr>
<td><img src="docs/shots/right-click.png" alt="Right-click menu"><br><b>Right-click anything</b>: reply, archive, star, snooze or delete straight from the list.</td>
<td><img src="docs/shots/list-view.png" alt="Full-width list"><br><b>Room to breathe</b>: the reading panel stays hidden until you open an email.</td>
</tr>
<tr>
<td><img src="docs/shots/pdf-viewer.png" alt="PDF viewer"><br><b>Read PDFs in Pane</b>: open attachments in a built-in viewer with zoom, without downloading them first.</td>
<td><img src="docs/shots/filters.png" alt="Quick filters"><br><b>Quick filters</b>: show only unread, starred, important, this week's mail, or mail with files.</td>
</tr>
</table>

## Features

**Your inbox**
- Several Gmail accounts in one **All inboxes** view, or one at a time (Ctrl+1, Ctrl+2Ã¢â‚¬Â¦)
- Give accounts your own names and icons (Work, Personal, SchoolÃ¢â‚¬Â¦)
- Primary, Updates and Promotions tabs, emails grouped by day, sender logos
- One-time codes get a **copy** button right in the list
- **Quick filters** (Shift+F): Unread, Starred, Has files, Important, This week
- **PDF preview**: read PDF attachments inside Pane, with zoom and Save
- Works with Google Workspace (school and work) accounts: mailing lists and notices show in Primary, or turn on **Show all mail in one inbox** for that account

**Getting through it**
- **Focus mode** (Z): one email at a time, ending with "All clear"
- **Snooze** (B): hide an email until later; it comes back unread with a notification
- **Undo** for send, archive, delete and snooze
- **One-click unsubscribe** on newsletters
- An **Archived** folder with **Move to Inbox**

**Made to fit you**
- 12 backgrounds: Graphite, Slate, Mocha, Midnight, Forest, Ocean, Plum, Ember, Rose, Aurora, Sand and Black
- Resizable panels, an icon-only sidebar, and adjustable email text size
- A rounded glass window with its own controls; works on small laptop screens too
- Lives in the system tray with a white unread dot on the taskbar, and can start with Windows
- **Updates itself** from GitHub: choose *Ask me first* or *Update by itself* in Settings

**Private by default**
- Images that track when you open an email stay blocked until you allow them
- Emails are shown with scripts turned off
- Sign-ins are encrypted on your PC with Windows' own encryption

## Get started

1. Download **Pane-Setup.exe** from the [latest release](../../releases/latest) and run it. You choose where
   to install it; it adds Pane to the Start menu and desktop. (Prefer no install? Use **Pane-Portable.exe**.)
2. Windows may say *"Windows protected your PC"* because Pane isn't code-signed yet. Click
   **More info Ã¢â€ â€™ Run anyway**.
3. Click **Continue with Google** and pick your Gmail account.
4. Google shows *"Google hasn't verified this app"* while Pane waits for verification. Click
   **Advanced Ã¢â€ â€™ Go to Pane**, then **Continue**.

Just want to look around? Click **Try with sample mail** on the first screen. No account needed.

Uninstall any time from **Settings Ã¢â€ â€™ Apps**.

## Keyboard shortcuts

| Key | Action | | Key | Action |
| --- | --- | --- | --- | --- |
| J / K | Next / previous email | | E | Archive |
| C | New message | | B | Snooze |
| R / A / F | Reply / Reply all / Forward | | S | Star |
| Ctrl+K | Search or jump to anything | | U | Mark unread |
| / | Search mail | | # or Delete | Delete |
| Z | Focus mode | | I | Move back to Inbox |
| Ctrl+B | Icon-only sidebar | | Esc | Close the email |
| Ctrl + / Ã¢Ë†â€™ / 0 | Email text size | | Ctrl+Enter | Send |
| Ctrl+1, 2Ã¢â‚¬Â¦ | All inboxes / one account | | ? | Every shortcut |

## Privacy

Pane has no servers. It talks only to Google, and everything it keeps stays in `%APPDATA%\Pane` on your PC:
your settings, each account's sign-in token, your snoozes, and a small cache of inbox headers so it opens
instantly. The tokens, snoozes and cache are encrypted with Windows' own per-user encryption. Email bodies
are never saved to disk.

Pane asks Google for `gmail.modify`: read, label, archive, trash and send. It can't permanently delete mail.
Snoozes are kept by Pane, so a snoozed email comes back while Pane is running (in the tray is enough).

Full details: [privacy policy](https://markersden.github.io/pane/privacy.html).

## Build from source

```powershell
npm install
npm start
```

A copy built from source opens with **Try with sample mail**. To use Pane with your Gmail, download it from
the [releases page](../../releases/latest).

To run the automated test, which clicks through every main feature with sample mail and saves screenshots:

```powershell
npx electron scripts/smoke.js C:\path\to\output
```

## Feedback

Found a bug or have an idea? [Open an issue](../../issues).
