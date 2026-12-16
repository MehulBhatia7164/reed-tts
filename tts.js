// Keeps one Piper process per voice loaded, so each sentence is made at once.
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), readline = require('readline');
const bin = path.join(__dirname, 'piper', process.platform === 'win32' ? 'piper.exe' : 'piper');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reed-'));
const procs = new Map();
let n = 0;

// Some voices (Hindi ones) are marked with a newer file version than Piper reads; the contents load fine as version 8.
function relabel(model) {
  const fd = fs.openSync(model, 'r+'), head = Buffer.alloc(2);
  fs.readSync(fd, head, 0, 2, 0);
  if (head[0] === 8 && head[1] > 8) fs.writeSync(fd, Buffer.from([8]), 0, 1, 1);
  fs.closeSync(fd);
}
// Newer voice settings list two-character sounds (like "aɪ") that this Piper rejects. It never produces them, so drop them.
function tidy(file) {
  try {
    const c = JSON.parse(fs.readFileSync(file, 'utf8'));
    const all = Object.entries(c.phoneme_id_map), ok = all.filter(([k]) => [...k].length === 1);
    if (ok.length < all.length) fs.writeFileSync(file, JSON.stringify({ ...c, phoneme_id_map: Object.fromEntries(ok) }));
  } catch {} // a broken file is reported by Piper itself
}
function engine(model) {
  if (procs.has(model)) return procs.get(model);
  relabel(model);
  tidy(model + '.json');
  const p = spawn(bin, ['--model', model, '--json-input', '--output_dir', tmp], { windowsHide: true });
  const e = { p, waiting: [] };
  let log = '';
  const fail = (why, sig) => {
    why = why?.message ?? why ?? (sig ? `closed by ${sig}` : 'closed'); if (procs.get(model) === e) procs.delete(model); e.waiting.splice(0).forEach(w => w.reject(new Error(`Voice engine stopped (${why}) ${log.trim().split('\n').pop()}`))); };
  p.on('error', fail); p.on('exit', fail); p.stdin.on('error', fail); p.stderr.on('data', d => { log = (log + d).slice(-600); });
  readline.createInterface({ input: p.stdout }).on('line', () => {
    const w = e.waiting.shift();
    if (!w) return;
    try { w.resolve(fs.readFileSync(w.out)); fs.unlinkSync(w.out); } catch (err) { w.reject(err); }
  });
  procs.set(model, e);
  return e;
}
function make(model, text) {
  return new Promise((resolve, reject) => {
    const e = engine(model), out = path.join(tmp, `${++n}.wav`);
    // If the engine hangs, restart it so the next request still works.
    const timer = setTimeout(() => { procs.delete(model); e.p.kill(); }, 60000);
    e.waiting.push({ out, resolve: v => { clearTimeout(timer); resolve(v); }, reject: err => { clearTimeout(timer); reject(err); } });
    // Non-ASCII is escaped so Hindi survives any Windows code page.
    const line = JSON.stringify({ text, output_file: out }).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
    e.p.stdin.write(line + '\n');
  });
}
// Load the chosen voices ahead of time and drop the others.
function warm(models) {
  for (const [m, e] of procs) if (!models.includes(m) && !e.waiting.length) { procs.delete(m); e.p.kill(); } // an engine that is busy is left alone
  models.forEach(m => make(m, /[\\/]hi_[^\\/]*$/.test(m) ? 'ठीक' : 'ok').catch(() => {}));
}
const quit = () => { procs.forEach(e => e.p.kill()); fs.rmSync(tmp, { recursive: true, force: true }); };
module.exports = { make, warm, quit, bin };
