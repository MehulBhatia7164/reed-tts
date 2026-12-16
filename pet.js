const LOOKS = ['classic', 'jarvis', 'glayos', 'ultren', 'jocasta', 'anime', 'sarah', 'adrian', 'rita'];
const audio = new Audio(), msg = document.getElementById('msg'), canvas = document.getElementById('c');
const view = makeLook(canvas, 220, 180, 'classic', 1);
let look = 'classic', clips = [], at = 0, speed = 1, stopped = false, fallback = '', fallbackParts = [], fallbackFrom = 0, cur = null, sent = '';

const say = t => { msg.textContent = t; msg.style.visibility = t ? 'visible' : 'hidden'; };
const tell = (part, word) => { const k = part + ':' + word; if (k !== sent) { sent = k; api.send('now', { part, word }); } };

// ---- Word highlight ----
// Piper gives no word times, so each word gets a share of the clip's spoken part
// (the silence at both ends is trimmed) in proportion to its length, plus a pause after , . ! ?
function weights(text) {
  const cum = []; let sum = 0;
  const list = text.split(/\s+/).filter(Boolean);
  list.forEach((w, i) => {
    const len = w.replace(/[^\p{L}\p{N}]/gu, '').length || 1;
    // The pause after the last word is silence at the end of the clip, which is trimmed away.
    sum += len + (i === list.length - 1 ? 0 : /[.!?।]$/.test(w) ? 6 : /[;:]$/.test(w) ? 4 : /,$/.test(w) ? 3 : 0);
    cum.push(sum);
  });
  return cum;
}
// Where the voice really starts and ends inside a 16-bit WAV, as fractions of its length.
function voiced(wav) {
  try {
    const v = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    if (v.getUint32(0) !== 0x52494646 || v.getUint16(20, true) !== 1 || v.getUint16(34, true) !== 16) return [0, 1];
    for (let p = 12; p + 8 <= v.byteLength;) {
      const id = v.getUint32(p), size = v.getUint32(p + 4, true);
      if (id === 0x64617461) { // "data"
        const n = Math.min(size, v.byteLength - p - 8) >> 1;
        let peak = 0;
        for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(v.getInt16(p + 8 + i * 2, true)));
        const gate = peak * 0.05;
        let a = 0, b = n - 1;
        while (a < n && Math.abs(v.getInt16(p + 8 + a * 2, true)) <= gate) a++;
        while (b > a && Math.abs(v.getInt16(p + 8 + b * 2, true)) <= gate) b--;
        return b - a > n * 0.2 ? [a / n, (b + 1) / n] : [0, 1];
      }
      p += 8 + size + (size & 1);
    }
  } catch {}
  return [0, 1];
}
// Runs every frame: which word of the clip that is playing is being said now.
function track() {
  if (cur && !audio.paused && Number.isFinite(audio.duration) && audio.duration > 0 && cur.cum.length) {
    const [a, b] = cur.span, f = Math.min(1, Math.max(0, (audio.currentTime / audio.duration - a) / (b - a)));
    const total = cur.cum[cur.cum.length - 1];
    let i = cur.cum.findIndex(c => c / total > f);
    tell(cur.index, i < 0 ? cur.cum.length - 1 : i);
  }
  requestAnimationFrame(track);
}
requestAnimationFrame(track);

function halt() { stopped = true; audio.pause(); speechSynthesis.cancel(); view.talking = false; }
function playNext() {
  if (stopped || (!audio.paused && !audio.ended)) return;
  if (at >= clips.length) { view.talking = false; return speakFallback(); }
  cur = { ...clips[at], index: at };
  tell(at, 0);
  audio.src = clips[at++].url; audio.playbackRate = speed; view.talking = true; say(''); audio.play().catch(() => {});
}
// Windows voice for whatever the main engine could not make. It reports each word it reaches.
function speakFallback() {
  if (!fallback) return;
  const u = new SpeechSynthesisUtterance(fallback);
  u.lang = /[\u0900-\u097F]/.test(fallback) ? 'hi-IN' : 'en-US'; u.rate = speed;
  u.onstart = () => { view.talking = true; cur = null; };
  u.onboundary = e => {
    if (e.name && e.name !== 'word') return;
    let start = 0;
    for (let i = 0; i < fallbackParts.length; i++) {
      const end = start + fallbackParts[i].length;
      if (e.charIndex <= end) { tell(fallbackFrom + i, fallbackParts[i].slice(0, Math.max(0, e.charIndex - start)).split(/\s+/).filter(Boolean).length); break; }
      start = end + 1;
    }
  };
  u.onend = u.onerror = () => { view.talking = false; };
  speechSynthesis.speak(u);
}
api.on('start', o => {
  halt(); audio.removeAttribute('src'); audio.load(); clips.forEach(c => URL.revokeObjectURL(c.url));
  clips = []; at = 0; fallback = ''; fallbackParts = []; cur = null; sent = ''; stopped = false; speed = o.speed; say('Thinking...');
  const l = LOOKS.includes(o.look) ? o.look : 'classic'; if (l !== look) view.set(look = l);
});
api.on('audio', ({ wav, text }) => { clips.push({ url: URL.createObjectURL(new Blob([wav])), cum: weights(text), span: voiced(wav) }); playNext(); });
api.on('done', playNext);
api.on('fail', ({ error, rest, from }) => { fallbackParts = rest; fallbackFrom = from; fallback = rest.join(' '); say('Using Windows voice. ' + error); playNext(); });
api.on('notice', say);
api.on('halt', halt);
audio.onended = playNext;
document.getElementById('look').onclick = () => api.send('box');
document.getElementById('replay').onclick = () => { halt(); audio.currentTime = 0; audio.removeAttribute('src'); audio.load(); stopped = false; at = 0; sent = ''; playNext(); };
document.getElementById('stop').onclick = () => { halt(); say(''); };
document.getElementById('close').onclick = () => api.send('stop');

// ---- Click-through ----
// The main process sends the mouse position; answer whether something visible is there.
const pixels = canvas.getContext('2d');
function solid(x, y) {
  if (document.elementFromPoint(x, y)?.closest('button, #msg')) return true;
  // The character is made of dots, so look a little around the pointer, not only at one pixel.
  const r = canvas.getBoundingClientRect(), k = canvas.width / r.width, pad = 14;
  if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) return false;
  const d = pixels.getImageData((x - r.left - pad) * k, (y - r.top - pad) * k, pad * 2 * k, pad * 2 * k).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 60) return true;
  return false;
}
api.on('cursor', ({ x, y }) => {
  dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y })); // eyes keep following the mouse
  api.send('hit', dragging || solid(x, y));
});

// ---- Dragging ----
// Grab it anywhere except a button (character, gaps, message line). The page only says
// "start / move / end"; the main process reads the mouse position itself.
let dragging = false;
const endDrag = () => { if (dragging) { dragging = false; api.send('drag', 'end'); } };
document.addEventListener('pointerdown', e => {
  api.send('freeze'); // also stops a throw that is still sliding, so a click can't land on a moving target
  if (e.button || e.target.closest('button')) return;
  try { document.body.setPointerCapture(e.pointerId); } catch {} // a failed capture must not cancel the drag
  dragging = true; api.send('drag', 'start');
  try { view.act('hype'); } catch {}
}, true);
document.addEventListener('pointermove', e => { if (!dragging) return; if (!e.buttons) return endDrag(); api.send('drag', 'move'); });
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
window.addEventListener('blur', endDrag);
document.getElementById('bar').addEventListener('pointerenter', () => api.send('freeze'));
