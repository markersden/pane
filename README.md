<div align="center">

<img src="docs/banner.svg" alt="Pane: your inbox, through a clean pane of glass" width="900">

<br>

Gmail for Windows without the ads, the chat tab and the other forty buttons.<br>
Just your mail, floating on dark glass.

<br>

<a href="../../releases/latest"><img src="https://img.shields.io/badge/Download_for_Windows-f2f3f5?style=for-the-badge&logo=windows&logoColor=17181c" alt="Download for Windows" height="40"></a>
&nbsp;
<a href="https://markersden.github.io/pane/"><img src="https://img.shields.io/badge/Visit_the_website-6ea8ff?style=for-the-badge" alt="Website" height="40"></a>

<img src="https://img.shields.io/badge/Free-5fd08f?style=flat-square" alt="Free"> <img src="https://img.shields.io/badge/Windows_10_%7C_11-6ea8ff?style=flat-square&logo=windows&logoColor=white" alt="Windows 10 and 11"> <img src="https://img.shields.io/badge/No_ads_or_tracking-ff7aa8?style=flat-square" alt="No ads or tracking"> <img src="https://img.shields.io/badge/Updates_itself-b38cff?style=flat-square" alt="Updates itself">

<br><br>

<img src="docs/shots/reading.png" alt="Pane showing an inbox and an open email" width="920">

</div>

<br>

<p align="center"><img src="docs/divider.svg" width="900" alt=""></p>

## Why Pane?

Most mail apps want you to live in them. Pane wants you out of there in ten minutes.

It does the job of Gmail and then gets out of the way: a quiet window, a fast keyboard flow, and a finish line.
Open it, clear what matters, close it, go outside.

> **The idea:** an inbox should feel like looking out of a window, not like standing in a crowd.

<br>

<p align="center"><img src="docs/divider.svg" width="900" alt=""></p>

## A morning with Pane

**08:02** You open Pane. It's already on your inbox, and the next few emails are loading before you click them.

**08:03** Press **J**, **K** and **E** and the newsletters, receipts and "just checking in" mails are gone.

**08:05** Something needs thought but not right now? Press **B** and it comes back this afternoon.

**08:07** Still a pile? Press **Z** for *Focus mode*. One email at a time. Reply, snooze, archive, or keep.
Keep going until the screen says **All clear**.

**08:12** Done. Close the window. Nothing followed you out.

<br>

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

<br>

<p align="center"><img src="docs/divider.svg" width="900" alt=""></p>

## What you get

<table>
<tr>
<td width="33%" valign="top">

### ⚡ Quick
Opens straight on your inbox and fetches the next emails before you ask.

</td>
<td width="33%" valign="top">

### ⌨️ Keyboard-first
**J K E** to fly through mail. **Ctrl+K** to jump to anything. **?** shows every shortcut.

</td>
<td width="33%" valign="top">

### 🔒 Private
Your mail travels between your PC and Google, and nowhere else. No servers, no analytics.

</td>
</tr>
</table>

| | |
| --- | --- |
| 📥 **Every account, one window** | Mix several Gmail accounts into one inbox, or look at one at a time. Name them Work, School or Personal and give each an icon. |
| ✍️ **Writing that feels like Gmail** | Bold, lists, links, attachments you can drag in, Cc and Bcc, contact suggestions, your signature, drafts that save as you type, and schedule send. |
| 🎯 **Inbox-zero tools** | Focus mode, snooze, mute, one-click unsubscribe, labels, reminders if nobody replies, and undo for send, archive and delete. |
| 🔎 **Finding things** | Search, quick filters (Unread, Starred, Has files, This week) and a command palette for everything else. |
| 📎 **Attachments** | Preview PDFs and pictures inside Pane. Print any email. One-time codes can be copied straight from the list. |
| 🎨 **Yours to tweak** | Twelve glass themes, an accent colour, resizable panels, an icon-only sidebar and adjustable text size. |
| 🏫 **School and work accounts** | Google Workspace accounts show their whole inbox, the same as in Gmail. |
| 🛡️ **Careful by default** | Tracking images are blocked, emails run without scripts, and sign-ins are encrypted on your PC. |
| 🔄 **Looks after itself** | Pane updates from GitHub. Choose *Ask me first* or *Update by itself*. |

<br>

<p align="center"><img src="docs/divider.svg" width="900" alt=""></p>

## Get started in a minute

1. **Download** `Pane-Setup.exe` from the [latest release](../../releases/latest) and run it.
   *Don't want to install anything? Grab `Pane-Portable.exe` instead.*
2. If Windows says *"Windows protected your PC"*, click **More info → Run anyway**. Pane isn't code-signed yet.
3. Click **Continue with Google** and choose your account.
4. If Google says *"Google hasn't verified this app"*, click **Advanced → Go to Pane**, then **Continue**.

> **Just curious?** Click **Try with sample mail** on the first screen. No account needed.

<br>

<details>
<summary><b>⌨️ Keyboard shortcuts</b></summary>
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
<summary><b>🔒 Privacy, in plain words</b></summary>
<br>

Pane has no servers. It talks only to Google, and everything it keeps stays in `%APPDATA%\Pane` on your PC:
your settings, each account's sign-in, your snoozes and a small cache of inbox headers so it opens instantly.
These are encrypted with Windows' own per-user encryption. Email bodies are never saved to disk.

Pane asks Google for `gmail.modify`: read, label, archive, trash and send. It can't permanently delete mail.

The full version: [privacy policy](https://markersden.github.io/pane/privacy.html).

</details>

<details>
<summary><b>🛠️ Build it yourself</b></summary>
<br>

```powershell
npm install
npm start
```

A copy built from source opens with **Try with sample mail**. To use Pane with your Gmail, download it from the
[releases page](../../releases/latest).

There is also a test that clicks through every main feature with sample mail and saves screenshots:

```powershell
npx electron scripts/smoke.js C:\path\to\output
```

</details>

<br>

<div align="center">

Found a bug, or have an idea for Pane? **[Open an issue](../../issues)**

<sub>Made for people who'd rather be done with email.</sub>

</div>
