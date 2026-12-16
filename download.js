// Downloads voices into the voices folder, with progress and cancel. Used by the app and by `npm run voices`.
const fs = require('fs'), path = require('path');
const { VOICES } = require('./catalog');
const find = id => VOICES.find(v => v.id === id);
const have = (dir, id) => fs.existsSync(path.join(dir, id + '.onnx')) && fs.existsSync(path.join(dir, id + '.onnx.json'));

// A voice from a Hugging Face repo whose file names are not known in advance.
async function repoFiles(repo, signal) {
  const r = await fetch(`https://huggingface.co/api/${repo.kind}/${repo.name}`, { signal });
  if (!r.ok) throw new Error(`${repo.name} gave ${r.status}`);
  const files = (await r.json()).siblings.map(f => f.rfilename);
  const onnx = files.filter(f => f.endsWith('.onnx')).sort().reverse()[0];
  if (!onnx) throw new Error(`${repo.name} has no .onnx file`);
  const dirName = onnx.includes('/') ? onnx.slice(0, onnx.lastIndexOf('/') + 1) : '';
  const conf = [onnx + '.json', dirName + 'config.json'].find(f => files.includes(f));
  if (!conf) throw new Error(`${repo.name} has no settings .json file`);
  const url = f => `https://huggingface.co/${repo.kind === 'datasets' ? 'datasets/' : ''}${repo.name}/resolve/main/${f.split('/').map(encodeURIComponent).join('/')}`;
  return [{ ext: '.onnx.json', url: url(conf) }, { ext: '.onnx', url: url(onnx) }];
}
// Streams one file to <file>.part, then renames it, so a half download is never mistaken for a voice.
async function get(url, file, signal, onBytes) {
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`${r.status} for ${path.basename(file)}`);
  const out = fs.createWriteStream(file + '.part');
  try {
    for await (const chunk of r.body) { if (!out.write(chunk)) await new Promise(ok => out.once('drain', ok)); onBytes(chunk.length); }
    await new Promise((ok, no) => out.end(e => e ? no(e) : ok()));
  } catch (e) { out.destroy(); fs.rmSync(file + '.part', { force: true }); throw e; }
  fs.renameSync(file + '.part', file);
}
// Downloads one voice. onProgress(0..1). Throws on failure or cancel (signal).
async function voice(dir, id, signal, onProgress = () => {}) {
  const v = find(id); if (!v) throw new Error('Unknown voice ' + id);
  fs.mkdirSync(dir, { recursive: true });
  const files = v.files || await repoFiles(v.repo, signal);
  const total = v.mb * 1048576; let got = 0;
  try {
    for (const f of files) await get(f.url, path.join(dir, id + f.ext), signal, n => { got += n; onProgress(Math.min(0.99, got / total)); });
    if (!JSON.parse(fs.readFileSync(path.join(dir, id + '.onnx.json'), 'utf8')).phoneme_id_map) throw new Error('not a Piper voice');
  } catch (e) {
    for (const f of ['.onnx', '.onnx.json']) fs.rmSync(path.join(dir, id + f), { force: true }); // never leave half a voice behind
    throw e;
  }
  onProgress(1);
}
const remove = (dir, id) => { for (const x of ['.onnx', '.onnx.json']) fs.rmSync(path.join(dir, id + x), { force: true }); };
module.exports = { voice, remove, have, find };
