// Talks to the Kokoro worker process. One worker serves every Kokoro voice; it is started on first use.
const { fork } = require('child_process'), path = require('path');
const pending = new Map();
let w = null, n = 0, log = '';

function start() {
  if (w) return w;
  const me = w = fork(path.join(__dirname, 'kokoro-worker.js'), [], { silent: true, windowsHide: true });
  me.stderr.on('data', d => { log = (log + d).slice(-600); });
  me.stdout.resume(); // never let an unread pipe fill up
  me.on('message', m => {
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id); clearTimeout(p.timer);
    m.error ? p.reject(new Error(m.error)) : p.resolve(Buffer.from(m.wav, 'base64'));
  });
  const gone = (why, sig) => {
    why = why?.message ?? why ?? (sig ? `closed by ${sig}` : 'closed');
    if (w === me) w = null;
    for (const [id, p] of pending) if (p.worker === me) { pending.delete(id); clearTimeout(p.timer); p.reject(new Error(`Kokoro stopped (${why}) ${log.trim().split('\n').pop()}`)); }
  };
  me.on('error', gone); me.on('exit', gone);
  return me;
}
// If the worker was closed while a request was waiting (for example by a voice change), start a new one and try once more.
function make(voice, text, dir) {
  return once(voice, text, dir).catch(e => /^Kokoro stopped/.test(e.message) ? once(voice, text, dir) : Promise.reject(e));
}
function once(voice, text, dir) {
  return new Promise((resolve, reject) => {
    const worker = start(), id = ++n;
    // The first request also loads the model, so allow a long time.
    const timer = setTimeout(() => { pending.delete(id); reject(new Error('Kokoro took too long')); worker.kill(); }, 120000);
    pending.set(id, { resolve, reject, timer, worker });
    worker.send({ id, voice, text, dir });
  });
}
// Load the model and the voices ahead of time; with no Kokoro voice chosen, free its memory.
function warm(list, dir) {
  if (!list.length) return pending.size ? undefined : quit(); // never close the worker while it is making speech
  // A sentence, not one word: the first real request would otherwise still pay for new buffer sizes. The Hindi one has an English
  // word in it so the English phonemizer is loaded now too.
  for (const v of list) make(v, v[0] === 'h' ? 'ठीक है, यह आवाज़ की एक छोटी जाँच है, ok.' : 'Okay, this is a quick check of the voice.', dir).catch(() => {});
}
const quit = () => { const old = w; w = null; old?.kill(); };
module.exports = { make, warm, quit };
