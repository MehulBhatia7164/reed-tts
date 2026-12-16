// Picks the engine for a voice: Piper (.onnx), or any command line engine described by a <name>.voice.json file.
const fs = require('fs'), path = require('path'), os = require('os'), { execFile } = require('child_process');
const piper = require('./tts');
const servers = new Map(); // voice file -> { child, ready: Promise } for voices that run their own server (GPT-SoVITS and the like)
const EXT = '.voice.json';
let n = 0;

function list(dir) {
  try {
    const files = fs.readdirSync(dir);
    const own = files.filter(f => f.endsWith(EXT)).map(f => f.slice(0, -EXT.length));
    const onnx = files.filter(f => f.endsWith('.onnx') && files.includes(f + '.json')).map(f => f.slice(0, -5));
    return [...new Set([...onnx, ...own])];
  } catch { return []; }
}
function file(dir, id) {
  const own = path.join(dir, id + EXT);
  return fs.existsSync(own) ? own : path.join(dir, id + '.onnx');
}
const ready = model => model.endsWith(EXT) || fs.existsSync(piper.bin);

function run(v, dir, text) {
  const out = path.join(os.tmpdir(), `reed-${process.pid}-${++n}.${v.output || 'wav'}`);
  const fill = s => String(s).replaceAll('{text}', () => text).replaceAll('{out}', () => out);
  const cmd = /[\\/]/.test(v.command) ? path.resolve(dir, v.command) : v.command;
  return new Promise((resolve, reject) => {
    // No shell, so selected text can never be run as a command.
    const p = execFile(cmd, (v.args || []).map(fill), { cwd: dir, windowsHide: true, timeout: 120000, env: { ...process.env, PYTHONUTF8: '1' } }, (err, _, stderr) => {
      try {
        if (err) throw new Error(String(stderr).trim().split('\n').pop() || err.message);
        resolve(fs.readFileSync(out));
      } catch (e) { reject(e); } finally { fs.rmSync(out, { force: true }); }
    });
    p.stdin.on('error', () => {});
    p.stdin.end(v.stdin ? text : '');
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const alive = async url => { try { await fetch(url, { signal: AbortSignal.timeout(2000) }); return true; } catch { return false; } };
const mapStr = (x, f) => typeof x === 'string' ? f(x) : Array.isArray(x) ? x.map(i => mapStr(i, f)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, i]) => [k, mapStr(i, f)])) : x;
const fillAll = (x, text) => mapStr(x, s => s.replaceAll('{text}', () => text));
// {dir} in a voice file means the voices folder, so a voice and its server can live inside the app and move with it.
const withDir = (v, dir) => mapStr(v, s => s.replaceAll('{dir}', () => dir.replace(/\\/g, '/')));
// Starts the voice's server once (if it has a "start" command and is not already running), waits for it, then runs its "setup" URLs.
function server(model, v, dir) {
  if (servers.has(model)) return servers.get(model).ready;
  const h = v.http, e = { child: null };
  e.ready = (async () => {
    const up = h.ready || new URL(h.url).origin + '/';
    if (!(await alive(up))) {
      if (!h.start) throw new Error(`The voice server is not running (${up}). Start it first.`);
      let log = '';
      e.child = execFile(/[\\/]/.test(h.start.command) ? path.resolve(dir, h.start.command) : h.start.command, h.start.args || [], { cwd: h.start.cwd ? path.resolve(dir, h.start.cwd) : dir, windowsHide: true, env: { ...process.env, PYTHONUTF8: '1' } }, () => {});
      e.child.stderr.on('data', d => { log = (log + d).slice(-600); });
      let gone = false; e.child.on('exit', () => { gone = true; });
      for (let i = 0; i < 180 && !(await alive(up)); i++) {
        if (gone) throw new Error('The voice server stopped: ' + (log.trim().split('\n').pop() || 'no message'));
        await sleep(1000);
      }
      if (!(await alive(up))) throw new Error('The voice server did not start in 3 minutes.');
    }
    for (const u of h.setup || []) { const r = await fetch(u, { signal: AbortSignal.timeout(120000) }); if (!r.ok) throw new Error(`${u} gave ${r.status}: ${(await r.text()).slice(0, 150)}`); }
  })();
  servers.set(model, e);
  e.ready.catch(() => { if (servers.get(model) === e) { e.child?.kill(); servers.delete(model); } }); // try again next time
  return e.ready;
}
async function http(model, v, text) {
  const h = v.http;
  await server(model, v, path.dirname(model));
  const r = await fetch(h.url, { method: h.method || 'POST', headers: { 'Content-Type': 'application/json' }, body: (h.method || 'POST') === 'GET' ? undefined : JSON.stringify(fillAll(h.body || {}, text)), signal: AbortSignal.timeout(120000) });
  if (!r.ok) throw new Error(`Voice server said ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return Buffer.from(await r.arrayBuffer());
}
async function make(model, text) {
  if (!model.endsWith(EXT)) return piper.make(model, text);
  const v = withDir(JSON.parse(fs.readFileSync(model, 'utf8')), path.dirname(model));
  if (v.http) return http(model, v, text);
  if (v.command) return run(v, path.dirname(model), text);
  throw new Error(`${path.basename(model)} needs a "command"`);
}
function warm(models) { piper.warm(models.filter(m => !m.endsWith(EXT))); }
module.exports = { list, file, ready, make, warm, quit: () => { piper.quit(); servers.forEach(e => e.child?.kill()); } };
