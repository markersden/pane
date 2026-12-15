// Updates from Pane's GitHub releases (electron-updater). The installed app checks shortly after it starts
// and every few hours, and downloads a new version quietly in the background. Downloads are checked against
// the SHA-512 listed in the release's latest.yml.
// Two modes, picked in Settings:
//   ask  — Pane shows "Restart now / Later" and installs only when you say so.
//   auto — Pane installs by itself when its window is hidden (in the tray) or when you quit it.
// The portable copy can't replace itself, so it only says a new version exists and opens the download page.
const { app } = require('electron');

const RELEASES = 'https://github.com/markersden/pane/releases/latest';
const EVERY = 6 * 3600_000;

let updater = null;
let send = () => {};
let hooks = { isWindowVisible: () => true, beforeQuit: () => {} };
let mode = 'ask';
let state = { status: 'idle', version: app.getVersion(), next: null, progress: 0, error: null, mode, portable: !!process.env.PORTABLE_EXECUTABLE_DIR, releases: RELEASES };
let timer = null;

const set = (patch) => { state = { ...state, ...patch }; send(state); };

function init(onState, opts = {}) {
  send = onState;
  hooks = { ...hooks, ...opts };
  setMode(opts.mode);
  if (!(app.isPackaged && process.platform === 'win32')) { set({ status: 'unsupported' }); return; }
  try { updater = require('electron-updater').autoUpdater; } catch (e) { set({ status: 'unsupported', error: e.message }); return; }
  updater.autoDownload = !state.portable;
  updater.autoInstallOnAppQuit = mode === 'auto' && !state.portable;
  updater.allowPrerelease = false;
  updater.logger = null;
  updater.on('checking-for-update', () => set({ status: 'checking', error: null }));
  updater.on('update-not-available', () => set({ status: 'current', checkedAt: Date.now() }));
  updater.on('update-available', (i) => set({ status: state.portable ? 'available' : 'downloading', next: i.version, progress: 0 }));
  updater.on('download-progress', (p) => set({ status: 'downloading', progress: Math.round(p.percent || 0) }));
  updater.on('update-downloaded', (i) => { set({ status: 'ready', next: i.version, progress: 100 }); maybeAutoInstall(); });
  updater.on('error', (e) => set({ status: 'error', error: friendly(e) }));
  setTimeout(check, 15_000);
  timer = setInterval(check, EVERY);
}

function friendly(e) {
  const m = String((e && e.message) || e || '');
  if (/net::|ENOTFOUND|ETIMEDOUT|ECONN|network/i.test(m)) return "Couldn't reach GitHub to check for updates.";
  if (/404|latest\.yml/i.test(m)) return 'No update information on GitHub yet.';
  return "Couldn't check for updates.";
}

function setMode(m) {
  mode = m === 'auto' ? 'auto' : 'ask';
  if (updater) updater.autoInstallOnAppQuit = mode === 'auto' && !state.portable;
  set({ mode });
  maybeAutoInstall();
}

// In "update by itself" mode, never restart Pane under you: wait until the window is hidden in the tray.
function maybeAutoInstall() {
  if (mode !== 'auto' || state.status !== 'ready' || state.portable) return;
  if (!hooks.isWindowVisible()) install();
}
// main.js calls this when the window gets hidden to the tray.
function windowHidden() { maybeAutoInstall(); }

async function check() {
  if (!updater) return state;
  if (state.status === 'downloading' || state.status === 'ready') return state;
  try { await updater.checkForUpdates(); } catch (e) { set({ status: 'error', error: friendly(e) }); }
  return state;
}

function install() {
  if (!updater || state.status !== 'ready') return false;
  set({ status: 'installing' });
  hooks.beforeQuit();
  setImmediate(() => updater.quitAndInstall(true, true)); // silent install, then reopen Pane
  return true;
}

module.exports = { init, check, install, setMode, windowHidden, getState: () => state };
