const { app, BrowserWindow, Tray, Menu, globalShortcut, clipboard, ipcMain, nativeImage, screen, dialog, shell } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const HOTKEY = 'Control+Alt+S';
const tts = require('./engines'), chunks = require('./chunks'), convert = require('./hinglish'), add = require('./add'), dl = require('./download'), { VOICES, starter } = require('./catalog');
let box, parts = [], now = 0, word = 0, motion, drag = null;
const PET = { w: 240, h: 195 }, BOX = { w: 280, h: 220 }; // always passed to setBounds so Windows display scaling can't make the windows drift in size
let pet, settingsWin, tray, ps, job = 0, busy = false, shown = false, watcher;
// The voices of each character, English and Hindi; changed on the Voice page.
// Every voice here is a Piper voice, made by `npm run setup`.
const VER = 5; // bump to give everyone the default voices again
const OWN = { classic: 'en_US-ljspeech-high', anime: 'en_US-amy-medium', sarah: 'en_US-lessac-high', adrian: 'en_US-ryan-high', rita: 'en_GB-cori-high', jarvis: 'jarvis-piper', glayos: 'en_US-john-medium', ultren: 'en_US-joe-medium', jocasta: 'en_GB-alba-medium' };
const HI = { classic: 'hi_IN-priyamvada-medium', anime: 'hi_IN-priyamvada-medium', sarah: 'hi_IN-priyamvada-medium', adrian: 'hi_IN-pratham-medium', rita: 'hi_IN-priyamvada-medium', jarvis: 'hi_IN-pratham-medium', glayos: 'hi_IN-rohan-medium', ultren: 'hi_IN-rohan-medium', jocasta: 'hi_IN-priyamvada-medium' };
// If a default voice is not installed (a download failed), the character uses the next one that is.
const ALT = { 'jarvis-piper': ['en_GB-alan-medium'], 'en_US-lessac-high': ['en_US-amy-medium'], 'en_US-ryan-high': ['en_US-ryan-medium'],
  'en_US-john-medium': ['en_US-ryan-medium'], 'en_US-ljspeech-high': ['en_US-amy-medium'], 'en_GB-cori-high': ['en_GB-alba-medium'], 'en_US-joe-medium': ['en_US-ryan-medium'] };
// Voices live inside the app folder, wherever it is installed, unless the user picks another folder.
const VOICE_DIR = path.join(__dirname, 'voices');
const cfg = { ver: VER, cast: { ...OWN }, castHi: { ...HI }, hi: 'hi_IN-priyamvada-medium', speed: 1, look: 'classic', dir: VOICE_DIR, custom: false, boot: true };
const NAMES = { classic: 'EDITH', anime: 'Anime Girl', sarah: 'Sarah', adrian: 'Adrian', rita: 'FRIDAY', jarvis: 'JARVIS', glayos: 'GlayOS', ultren: 'Ultron', jocasta: 'Jocasta' };
const file = () => path.join(app.getPath('userData'), 'settings.json');
const save = () => fs.writeFileSync(file(), JSON.stringify(cfg));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const prefs = { preload: path.join(__dirname, 'preload.js') };

function startHelpers() {
  ps = spawn('powershell.exe', ['-NoProfile', '-Command', '-'], { windowsHide: true });
  ps.stdin.write("Add-Type -AssemblyName System.Windows.Forms\n");
  ps.stdin.write(`Add-Type -Name K -Namespace W -MemberDefinition '[DllImport("user32.dll")] public static extern short GetAsyncKeyState(int k);'\n`);
}

// Wait until Ctrl and Alt are released, then press Ctrl+C in the active window.
function copyKey() {
  return new Promise(resolve => {
    const done = () => { clearTimeout(t); ps.stdout.off('data', onData); resolve(); };
    const onData = d => String(d).includes('COPIED') && done();
    const t = setTimeout(done, 3000);
    ps.stdout.on('data', onData);
    ps.stdin.write("while(([W.K]::GetAsyncKeyState(17) -band 0x8000) -or ([W.K]::GetAsyncKeyState(18) -band 0x8000)){Start-Sleep -m 20}; [System.Windows.Forms.SendKeys]::SendWait('^c'); 'COPIED'\n");
  });
}

async function readSelection() {
  if (busy) return;
  busy = true;
  const oldText = clipboard.readText(), oldImage = clipboard.readImage();
  clipboard.clear();
  await copyKey(); await sleep(150);
  const text = clipboard.readText().trim().slice(0, 5000);
  if (oldText) clipboard.writeText(oldText); else if (!oldImage.isEmpty()) clipboard.writeImage(oldImage);
  busy = false;
  speak(text);
}

// Every voice in the voices folder: Piper voices and <name>.voice.json files.
const voices = () => tts.list(cfg.dir);
function model(lang, look = cfg.look) {
  const all = voices().filter(v => v.startsWith('hi_') === (lang === 'hi'));
  const want = lang === 'hi' ? cfg.castHi[look] || cfg.hi : cfg.cast[look];
  const id = [want, ...(ALT[want] || []), cfg.hi].find(v => all.includes(v)) || all[0];
  return id && tts.file(cfg.dir, id);
}
const warm = () => tts.warm([model('en'), model('hi')].filter(m => m && tts.ready(m)));

async function speak(text, look = cfg.look) {
  const id = ++job;
  const send = (name, data) => { if (id === job && alive(pet)) pet.webContents.send(name, data); };
  showPet();
  if (!text) return send('notice', 'Select some text first');
  parts = []; now = 0; word = 0; showText();
  send('start', { speed: cfg.speed, look });
  let done = 0;
  try {
    parts = chunks(await convert(text));
    if (id !== job) return;
    showText();
    for (const part of parts) {
      if (id !== job) return;
      const m = model(part.lang, look);
      if (!m || !tts.ready(m)) { send('notice', 'No voice yet. Opening Downloads...'); openSettings('download'); return; }
      send('audio', { wav: await tts.make(m, part.text), text: part.text });
      done++;
    }
    send('done');
  } catch (e) { console.error(e.message); send('fail', { error: e.message, rest: parts.slice(done).map(p => p.text), from: done }); }
}
const alive = w => w && !w.isDestroyed();
// "Hide" makes the window invisible but keeps it open: a see-through window that is really hidden
// and shown again can come back frozen on Windows.
function showPet() { shown = true; pet.setOpacity(1); if (!pet.isVisible()) pet.showInactive(); pet.moveTop(); }
const stop = () => { job++; clearInterval(motion); drag = null; shown = false; pet.webContents.send('halt'); pet.setOpacity(0); box.hide(); };

const showText = () => alive(box) && box.webContents.send('text', { parts: parts.map(p => p.text), now, word });
// The text box sits on whichever side of the character has room.
function placeBox() {
  const p = pet.getBounds(), a = screen.getDisplayMatching(p).workArea;
  const x = p.x - BOX.w - 10 >= a.x ? p.x - BOX.w - 10 : p.x + PET.w + 10;
  box.setBounds({ x: Math.round(x), y: Math.round(Math.min(Math.max(p.y, a.y), a.y + a.height - BOX.h)), width: BOX.w, height: BOX.h });
}
function moveTo(x, y) {
  x = Math.round(x); y = Math.round(y);
  const c = pet.getBounds();
  if (c.x === x && c.y === y) return;
  pet.setBounds({ x, y, width: PET.w, height: PET.h }); // size is always given: setPosition alone can shrink or grow the window on scaled displays
  if (box.isVisible()) placeBox();
}
// Dragging is driven by pointer events from the page (start / move / end), so it can only move
// while the mouse is really held; nothing keeps running if a release is missed.
// A fast release throws it. A click without movement does nothing.
function dragEvent(phase) {
  if (phase === 'start') {
    clearInterval(motion);
    const c = screen.getCursorScreenPoint(), b = pet.getBounds();
    drag = { sx: c.x, sy: c.y, bx: b.x, by: b.y, last: c, t: Date.now(), vx: 0, vy: 0, moved: false };
  } else if (drag && phase === 'move') {
    const c = screen.getCursorScreenPoint(), ts = Date.now(), k = 16 / Math.max(1, ts - drag.t);
    drag.vx = drag.vx * 0.5 + (c.x - drag.last.x) * k * 0.5; drag.vy = drag.vy * 0.5 + (c.y - drag.last.y) * k * 0.5;
    drag.last = c; drag.t = ts;
    if (Math.hypot(c.x - drag.sx, c.y - drag.sy) > 4) drag.moved = true;
    if (drag.moved) moveTo(drag.bx + c.x - drag.sx, drag.by + c.y - drag.sy);
  } else if (drag && phase === 'end') {
    const d = drag; drag = null;
    // Held still before letting go: no throw.
    if (d.moved && Date.now() - d.t < 100 && Math.hypot(d.vx, d.vy) > 6) fling(d.vx, d.vy);
  }
}
// No gravity: it flies as hard as it was thrown, bounces off the edges, slows down and stops.
function fling(vx, vy) {
  let { x, y } = pet.getBounds();
  const a = screen.getDisplayMatching(pet.getBounds()).workArea;
  const right = a.x + a.width - PET.w, bottom = a.y + a.height - PET.h;
  const slow = Math.min(1, 60 / Math.hypot(vx, vy)); // a hard throw is fast
  vx *= slow; vy *= slow;
  clearInterval(motion);
  motion = setInterval(() => {
    x += vx; y += vy; vx *= 0.975; vy *= 0.975; // friction
    if (x < a.x || x > right) { x = Math.min(Math.max(x, a.x), right); vx *= -0.9; }
    if (y < a.y || y > bottom) { y = Math.min(Math.max(y, a.y), bottom); vy *= -0.9; }
    moveTo(x, y);
    if (Math.hypot(vx, vy) < 0.5) clearInterval(motion); // come to rest
  }, 16);
}

function openSettings(page, first) {
  if (settingsWin) { settingsWin.webContents.send('page', page); return settingsWin.focus(); }
  settingsWin = new BrowserWindow({ width: 660, height: 500, resizable: false, useContentSize: true, backgroundColor: '#061618', autoHideMenuBar: true, title: 'Reed TTS', icon: path.join(__dirname, 'icon.ico'), webPreferences: { ...prefs, backgroundThrottling: false } });
  settingsWin.loadFile('settings.html', { query: { page: page || '', first: first ? '1' : '' } });
  settingsWin.on('closed', () => { settingsWin = null; });
}

// ---- Voice downloads (voices are not bundled in the installer) ----
const dls = new Map(); // voice id -> { ctl, p } while downloading
const tellDl = d => alive(settingsWin) && settingsWin.webContents.send('dl', d);
const piperOk = () => fs.existsSync(tts.bin);
function catalog() {
  return { dir: cfg.dir, engine: piperOk(), voices: VOICES.map(v => ({ id: v.id, label: v.label, lang: v.lang, mb: v.mb, starter: Boolean(v.starter),
    state: dls.has(v.id) ? 'busy' : dl.have(cfg.dir, v.id) ? 'ok' : 'missing', p: dls.get(v.id)?.p || 0 })) };
}
async function download(ids) {
  for (const id of ids) {
    if (dls.has(id) || dl.have(cfg.dir, id)) continue;
    const e = { ctl: new AbortController(), p: 0 }; dls.set(id, e); tellDl({ id, state: 'busy', p: 0 });
    try { await dl.voice(cfg.dir, id, e.ctl.signal, p => { e.p = p; tellDl({ id, state: 'busy', p }); }); dls.delete(id); tellDl({ id, state: 'ok', p: 1 }); warm(); }
    catch (err) { dls.delete(id); tellDl({ id, state: 'missing', p: 0, error: e.ctl.signal.aborted ? 'Cancelled' : err.message }); if (e.ctl.signal.aborted) break; }
  }
}

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => {
  const first = !fs.existsSync(file());
  try {
    const saved = JSON.parse(fs.readFileSync(file()));
    Object.assign(cfg, saved);
    // A folder the user did not pick follows the app. Older versions saved no "custom" mark: keep their
    // folder only if it still exists and is not the default of an installed copy.
    if (saved.custom === undefined) cfg.custom = Boolean(saved.dir) && fs.existsSync(saved.dir) && !/[\\/]resources[\\/]app[\\/]voices$/i.test(saved.dir);
    if (!cfg.custom) cfg.dir = VOICE_DIR;
    // Older versions did not save the checkbox preference. Preserve their OS setting when packaged.
    if (!Object.hasOwn(saved, 'boot') && app.isPackaged) cfg.boot = app.getLoginItemSettings().openAtLogin;
    // Voices picked in an older version are replaced once by the new defaults; after that, choices are kept.
    const same = saved.ver === VER;
    cfg.ver = VER;
    cfg.cast = { ...OWN, ...(same && saved.cast) };
    cfg.castHi = { ...HI, ...(same && saved.castHi) };
    if (!same) save();
  } catch {}
  if (first) save();
  // Kokoro was removed: delete the small voice files older versions made for it.
  try { fs.mkdirSync(cfg.dir, { recursive: true }); for (const f of fs.readdirSync(cfg.dir)) if (/kokoro-.*\.voice\.json$/.test(f)) fs.rmSync(path.join(cfg.dir, f), { force: true }); } catch {}
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: Boolean(cfg.boot) });
  const { workArea: a } = screen.getPrimaryDisplay();
  pet = new BrowserWindow({ width: PET.w, height: PET.h, x: a.x + a.width - PET.w - 20, y: a.y + a.height - PET.h,
    show: false, frame: false, transparent: true, resizable: false, alwaysOnTop: true, skipTaskbar: true, focusable: false,
    webPreferences: { ...prefs, autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: false } });
  pet.loadFile('pet.html');
  box = new BrowserWindow({ width: 280, height: 220, show: false, frame: false, transparent: true, resizable: false, alwaysOnTop: true, skipTaskbar: true, focusable: false, webPreferences: prefs });
  box.loadFile('box.html');
  // The pet window is a rectangle, but only the character, message and buttons should take clicks.
  // Ask the page what is under the mouse and let everything else pass through to the app behind.
  let through = true;
  const pass = on => { if (on !== through) { through = on; pet.setIgnoreMouseEvents(on); } };
  pet.setIgnoreMouseEvents(true);
  watcher = setInterval(() => {
    if (!alive(pet)) return;
    if (!shown) return pass(true);
    if (drag) return pass(false);
    const c = screen.getCursorScreenPoint(), b = pet.getBounds(), x = c.x - b.x, y = c.y - b.y;
    if (x < 0 || y < 0 || x >= PET.w || y >= PET.h) return pass(true);
    pet.webContents.send('cursor', { x, y });
  }, 30);
  ipcMain.on('hit', (_, hit) => { if (!drag) pass(!hit); });
  startHelpers();
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 }));
  tray.setToolTip('Reed TTS (Ctrl+Alt+S)');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Settings', click: () => openSettings() }, { label: 'Quit', click: () => app.quit() }]));
  tray.on('click', () => openSettings());
  if (!globalShortcut.register(HOTKEY, readSelection)) dialog.showErrorBox('Reed TTS', 'Ctrl+Alt+S is used by another app.');
  for (const w of [pet, box]) w.setAlwaysOnTop(true, 'screen-saver'); // stay above the taskbar and other top windows, so clicks reach us
  ipcMain.on('freeze', () => clearInterval(motion)); // pointer is on a button: hold still so the click lands
  ipcMain.on('stop', stop);
  ipcMain.on('quit', () => app.quit());
  ipcMain.on('drag', (_, phase) => dragEvent(phase));
  ipcMain.on('box', () => { if (box.isVisible()) box.hide(); else { placeBox(); showText(); box.showInactive(); } });
  ipcMain.on('now', (_, p) => { now = p.part; word = p.word; showText(); });
  ipcMain.handle('get', () => ({ ...cfg, voices: voices() }));
  ipcMain.on('set', (_, { boot, voices: _v, ...rest }) => {
    const before = String([model('en'), model('hi')]);
    Object.assign(cfg, rest);
    if (boot !== undefined) cfg.boot = Boolean(boot);
    save();
    if (boot !== undefined && app.isPackaged) app.setLoginItemSettings({ openAtLogin: cfg.boot });
    if (String([model('en'), model('hi')]) !== before) warm();
  });
  ipcMain.handle('folder', async () => {
    const r = await dialog.showOpenDialog(settingsWin, { properties: ['openDirectory'], defaultPath: cfg.dir });
    if (!r.canceled) { cfg.dir = r.filePaths[0]; cfg.custom = path.relative(VOICE_DIR, cfg.dir) !== ''; save(); warm(); }
  });
  ipcMain.on('open', () => shell.openPath(cfg.dir));
  ipcMain.handle('catalog', catalog);
  ipcMain.on('dl', (_, ids) => download(ids));
  ipcMain.on('dl-cancel', (_, id) => dls.get(id)?.ctl.abort());
  ipcMain.on('dl-delete', (_, id) => { dls.get(id)?.ctl.abort(); dl.remove(cfg.dir, id); tellDl({ id, state: 'missing', p: 0 }); warm(); });
  ipcMain.on('test', (_, t) => {
    const l = NAMES[t?.look] ? t.look : cfg.look;
    speak(t?.hindi ? 'नमस्ते, मेरी आवाज़ ऐसी है।' : `Hey, I am ${NAMES[l]}. This is how I sound.`, l);
  });
  ipcMain.handle('add', async (_, hindi) => {
    const r = await dialog.showOpenDialog(settingsWin, { title: 'Pick voice files', properties: ['openFile', 'multiSelections'] });
    if (r.canceled) return '';
    if (r.filePaths.some(f => f.endsWith('.voice.json'))) {
      const ok = await dialog.showMessageBox(settingsWin, { type: 'warning', buttons: ['Cancel', 'Add'], defaultId: 0, cancelId: 0, message: 'A .voice.json voice can run programs on this PC.', detail: 'Add it only if you wrote it or trust where it came from.' });
      if (!ok.response) return '';
    }
    const msg = add(r.filePaths, cfg.dir, hindi); warm(); return msg;
  });
  warm();
  // First run, or the voices were deleted: open the Downloads page and fetch the starter voices.
  if (!voices().some(v => fs.existsSync(path.join(cfg.dir, v + '.onnx')))) { openSettings('download', true); download(starter); }
});
app.on('window-all-closed', () => {});
app.on('before-quit', () => { job++; clearInterval(watcher); clearInterval(motion); });
app.on('will-quit', () => { globalShortcut.unregisterAll(); ps?.kill(); tts.quit(); });
