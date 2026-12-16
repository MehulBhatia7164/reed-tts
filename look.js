// Draws a character the way the Roamies panel does (same detail, palette and size).
function makeLook(canvas, w, h, look, zoom, hot) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  const ctx = canvas.getContext('2d');
  w /= zoom; h /= zoom;
  const env = { w, h, dpr, t: 0, unit: 340, transparent: true, spawn: { x: w / 2, y: h * 0.55 }, safe: { left: 0, right: 0, top: 0, bottom: 0 },
    mouse: { x: w * 1.6, y: h * 0.55, inside: true, active: true }, sleepy: 0, reduced: false };
  const me = { talking: false, last: 0, hot: hot !== false };
  let K, until = 0;
  // Wave or cheer, the same acts the Roamies panel plays.
  me.act = name => { if (K && !matchMedia('(prefers-reduced-motion: reduce)').matches) { K.startAct(name); until = env.t + 3; } };
  addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); env.mouse.x = (e.clientX - r.left) / zoom; env.mouse.y = (e.clientY - r.top) / zoom; });
  const kit = Roamie.ditherKit({ id: 'panel', label: 'Panel', compactReactions: true, matrix: true, pixel: 1.3, glow: 0.55, speed: 80,
    pal: [[4,16,18],[14,92,96],[40,196,184],[120,255,226],[230,255,250]],
    plugin: k => (K = k, { busy: () => true, pose: () => env.t >= until && me.talking ? { mode: 'talk', mouth: env.t % 0.26 < 0.13 ? 'talk1' : 'talk2' } : null }) }).create(env);
  me.set = l => { kit.setLook(l); kit.setForm('default'); kit.resize(env); kit.mover.anchor = { x: w / 2, y: h * 0.55, r: 1.5 }; kit.vanish(null, true); kit.appear('crt', w / 2, h * 0.55); for (let i = 0; i < 24; i++) kit.update(1 / 30, env); };
  me.set(look);
  let raf = 0;
  const shown = () => canvas.isConnected && canvas.offsetParent !== null; // false while its page is hidden
  function draw(now) {
    const dt = Math.min(1 / 30, (now - (me.last || now)) / 1000); me.last = now; env.t += dt;
    kit.update(dt, env);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0); ctx.save(); kit.draw(ctx, env); ctx.restore();
  }
  function frame(now) {
    raf = 0;
    if (!shown()) { me.last = 0; return; }
    if (me.hot || !me.last || now - me.last >= 66) draw(now); // idle tiles ~15fps
    raf = requestAnimationFrame(frame);
  }
  // Watchdog: don't trust observers or visibility events (Electron can miss them at startup). Every 200ms,
  // if the canvas is on screen but no frame ran recently, restart the loop.
  setInterval(() => {
    if (!shown()) return;
    if (!raf || performance.now() - me.last > 400) { if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  }, 200);
  for (const ms of [0, 60, 200]) setTimeout(() => { if (shown()) draw(performance.now()); }, ms);
  raf = requestAnimationFrame(frame);
  return me;
}
