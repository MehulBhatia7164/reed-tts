// Copies picked voice files into the voices folder. Returns a message for the settings window.
const fs = require('fs'), path = require('path');
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
module.exports = function add(files, dir, hindi) {
  const added = [], problems = [];
  const mark = (name, hi) => (hi && !name.startsWith('hi_') ? 'hi_' : '') + name;
  const copy = (from, name) => { const to = path.join(dir, name); if (path.resolve(from) !== path.resolve(to)) fs.copyFileSync(from, to); };
  fs.mkdirSync(dir, { recursive: true });
  // Picking a .onnx or only its .onnx.json is enough: the partner is taken from the same folder.
  const picked = [...new Set(files.map(f => f.endsWith('.onnx.json') ? f.slice(0, -5) : f))];
  for (const f of picked) {
    const base = path.basename(f);
    try {
      if (f.endsWith('.onnx')) {
        const c = json(f + '.json');
        if (!c.phoneme_id_map) throw new Error('not a Piper voice');
        const name = mark(base.slice(0, -5), hindi || /^hi/i.test(c.language?.code || c.espeak?.voice || ''));
        copy(f, name + '.onnx'); copy(f + '.json', name + '.onnx.json');
        added.push(name);
      } else if (f.endsWith('.voice.json')) {
        const v = json(f);
        if (!v.command && !v.http?.url) throw new Error('it needs a "command" or an "http" server');
        const name = mark(base.slice(0, -11), hindi);
        copy(f, name + '.voice.json');
        added.push(name);
      } else if (/\.(pth|pt|safetensors|gguf|ckpt|bin)$/i.test(f) && !picked.some(x => x.endsWith('.voice.json'))) {
        throw new Error('this model needs its own engine; pick it together with a .voice.json file');
      } else copy(f, base); // scripts and model files used by a .voice.json
    } catch (e) { problems.push(`${base}: ${e.code === 'ENOENT' ? 'its .onnx or .onnx.json partner is missing' : e.message}`); }
  }
  return [added.length ? `Added ${added.join(', ')}.` : 'No new voice added.', ...problems].join(' ');
};
