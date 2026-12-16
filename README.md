<div align="center">

<img src="docs/icon.png" width="104" alt="Pane icon">

# Pane

### Your Gmail, calm.

A dark glass mail app for Windows. Just your inbox, nothing else on the screen.

<br>

<a href="../../releases/latest"><img src="https://img.shields.io/badge/Download_for_Windows-f2f3f5?style=for-the-badge&logo=windows&logoColor=17181c" alt="Download for Windows" height="38"></a>
&nbsp;
<a href="https://markersden.github.io/pane/"><img src="https://img.shields.io/badge/Website-2a2c31?style=for-the-badge" alt="Website" height="38"></a>

<sub>Free&nbsp;&nbsp;·&nbsp;&nbsp;Windows 10 and 11&nbsp;&nbsp;·&nbsp;&nbsp;No ads, no tracking&nbsp;&nbsp;·&nbsp;&nbsp;Updates itself</sub>

<br><br>

<img src="docs/shots/reading.png" alt="Pane with an inbox and an open email" width="920">

</div>

<br>

## Gmail without the noise

Gmail in a browser tab comes with ads, chat, Meet and a dozen buttons you never press. Pane is only your mail,
in a quiet grey glass window that feels like a real desktop app.

<table>
<tr>
<td width="33%" valign="top">

### ⚡ Fast
Opens straight on your inbox and fetches the next emails before you click them.

</td>
<td width="33%" valign="top">

### ⌨️ Keyboard-first
Get through your inbox with **J**, **K** and **E**. Press **Ctrl+K** to jump anywhere.

</td>
<td width="33%" valign="top">

### 🔒 Private
Your mail only goes between your PC and Google. No servers, no analytics.

</td>
</tr>
</table>

<table>
<tr>
<td width="50%"><img src="docs/shots/focus-mode.png" alt="Focus mode"></td>
<td width="50%"><img src="docs/shots/pdf-viewer.png" alt="PDF viewer"></td>
</tr>
<tr>
<td align="center"><b>Focus mode</b><br><sub>One email at a time until you reach "All clear"</sub></td>
<td align="center"><b>Built-in PDF viewer</b><br><sub>Read attachments without downloading them</sub></td>
</tr>
</table>

## What's inside

| | |
| --- | --- |
| 📥 **All your accounts** | Several Gmail accounts in one inbox, or one at a time. Name them Work, School or Personal and give each an icon. |
| ✍️ **Write like in Gmail** | Bold, lists and links, attachments (drag them in), Cc and Bcc, contact suggestions, your Gmail signature, drafts that save as you type, and schedule send. |
| 🎯 **Get to inbox zero** | Focus mode, snooze, mute, one-click unsubscribe, labels, and undo for send, archive and delete. Tick several emails to handle them at once. |
| 🔎 **Find things fast** | Search, quick filters (Unread, Starred, Has files, This week) and a command palette. |
| 📎 **Attachments** | Preview PDFs and pictures inside Pane. Print any email. Copy one-time codes straight from the list. |
| 🎨 **Make it yours** | 12 glass themes, resizable panels, an icon-only sidebar and adjustable text size. |
| 🏫 **School and work accounts** | Google Workspace accounts show their whole inbox, the same as Gmail does. |
| 🛡️ **Private by default** | Tracking images are blocked, emails run without scripts, and sign-ins are encrypted on your PC. |
| 🔄 **Always up to date** | Pane updates itself from GitHub. Choose *Ask me first* or *Update by itself*. |

## Get started

1. **Download** `Pane-Setup.exe` from the [latest release](../../releases/latest) and run it.
   *Prefer no install? Use `Pane-Portable.exe`.*
2. If Windows says *"Windows protected your PC"*, click **More info → Run anyway**. Pane isn't code-signed yet.
3. Click **Continue with Google** and pick your account.
4. If Google says *"Google hasn't verified this app"*, click **Advanced → Go to Pane**, then **Continue**.

> **Just looking?** Click **Try with sample mail** on the first screen. No account needed.

<details>
<summary><b>Keyboard shortcuts</b></summary>
<br>

| Key | Action | | Key | Action |
| --- | --- | --- | --- | --- |
| J / K | Next / previous email | | E | Archive |
| C | New message | | B | Snooze |
| R / A / F | Reply / Reply all / Forward | | S | Star |
| Ctrl+K | Search or jump to anything | | U | Mark unread |
| / | Search mail | | # or Delete | Delete |
| Shift+F | Quick filters | | I | Move back to Inbox |
| X | Select an email | | L | Label |
| Ctrl+A | Select all | | M / ! | Mute / Report spam |
| Z | Focus mode | | Esc | Close the email |
| Ctrl+B | Icon-only sidebar | | Ctrl+Enter | Send |
| Ctrl+P | Print | | Ctrl+K (writing) | Add a link |
| Ctrl + / − / 0 | Email text size | | ? | Every shortcut |

</details>

<details>
<summary><b>Privacy, in detail</b></summary>
<br>

Pane has no servers. It talks only to Google, and everything it keeps stays in `%APPDATA%\Pane` on your PC:
your settings, each account's sign-in, your snoozes and a small cache of inbox headers so it opens instantly.
These are encrypted with Windows' own per-user encryption. Email bodies are never saved to disk.

Pane asks Google for `gmail.modify`: read, label, archive, trash and send. It can't permanently delete mail.

Full details: [privacy policy](https://markersden.github.io/pane/privacy.html).

</details>

<details>
<summary><b>Build from source</b></summary>
<br>

```powershell
npm install
npm start
```

A copy built from source opens with **Try with sample mail**. To use Pane with your Gmail, download it from the
[releases page](../../releases/latest).

Run the automated test, which clicks through every main feature with sample mail and saves screenshots:

```powershell
npx electron scripts/smoke.js C:\path\to\output
```

</details>

<br>

<div align="center">

Found a bug or have an idea? **[Open an issue](../../issues)**

<sub>Made for people who'd rather be done with email.</sub>

</div>
