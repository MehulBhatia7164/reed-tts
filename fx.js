// Voice styles: a tone for each character, made by processing the voice as it plays (offline, no extra downloads).
// JARVIS: clean and polished. Ultron: lower, slower, cold and metallic. GlayOS: flat and machine-like.
const STYLES = {
  jarvis: { rate: 1, hp: 110, shelf: [180, -2], peak: [3200, 4], echo: [0.011, 0.22, 0.18], ring: 0, drive: 0 },
  ultren: { rate: 0.9, hp: 70, shelf: [220, 6], peak: [2400, 3], echo: [0.018, 0.3, 0.22], ring: [70, 0.35], drive: 2.5 },
  glayos: { rate: 0.97, hp: 220, lp: 4800, shelf: [300, -3], peak: [1800, 5], echo: [0.006, 0.45, 0.25], ring: [38, 0.3], drive: 1 },
};
function curve(k) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = k ? Math.tanh(x * (1 + k)) / Math.tanh(1 + k) : x; }
  return c;
}
// Connects src -> style -> out. Returns { rate, off() }.
function applyStyle(ctx, src, out, look, on) {
  const s = on && STYLES[look];
  if (!s) { src.connect(out); return { rate: 1, off() { src.disconnect(); } } };
  const nodes = [];
  const add = n => (nodes.push(n), n);
  const hp = add(ctx.createBiquadFilter()); hp.type = 'highpass'; hp.frequency.value = s.hp;
  const shelf = add(ctx.createBiquadFilter()); shelf.type = 'lowshelf'; [shelf.frequency.value, shelf.gain.value] = s.shelf;
  const peak = add(ctx.createBiquadFilter()); peak.type = 'peaking'; peak.Q.value = 0.9; [peak.frequency.value, peak.gain.value] = s.peak;
  src.connect(hp); hp.connect(shelf); shelf.connect(peak);
  let tail = peak;
  if (s.lp) { const lp = add(ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.frequency.value = s.lp; tail.connect(lp); tail = lp; }
  const mix = add(ctx.createGain());
  const dry = add(ctx.createGain()); tail.connect(dry); dry.connect(mix);
  if (s.ring) { // ring modulation: the metallic, robotic edge
    const [hz, amt] = s.ring, osc = add(ctx.createOscillator()), ring = add(ctx.createGain()), wet = add(ctx.createGain());
    osc.frequency.value = hz; ring.gain.value = 0; osc.connect(ring.gain); osc.start();
    wet.gain.value = amt; dry.gain.value = 1 - amt * 0.5; tail.connect(ring); ring.connect(wet); wet.connect(mix);
  }
  const [t, fb, amt] = s.echo; // a very short echo: a hard, hollow room
  const d = add(ctx.createDelay(0.1)), f = add(ctx.createGain()), e = add(ctx.createGain());
  d.delayTime.value = t; f.gain.value = fb; e.gain.value = amt;
  tail.connect(d); d.connect(f); f.connect(d); d.connect(e); e.connect(mix);
  const shape = add(ctx.createWaveShaper()); shape.curve = curve(s.drive); shape.oversample = '2x';
  const comp = add(ctx.createDynamicsCompressor()); comp.threshold.value = -20; comp.ratio.value = 4;
  const level = add(ctx.createGain()); level.gain.value = 0.9;
  mix.connect(shape); shape.connect(comp); comp.connect(level); level.connect(out);
  return { rate: s.rate, off() { src.disconnect(); for (const n of nodes) { try { n.stop?.(); } catch {} try { n.disconnect(); } catch {} } } };
}
