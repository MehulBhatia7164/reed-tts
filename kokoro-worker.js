// Runs Kokoro in its own process so loading and making speech never freezes the app. Spoken to by kokoro.js.
const fs = require('fs'), path = require('path');
const hindi = require('./hindi');
const ONLINE = Boolean(process.env.KOKORO_ONLINE); // only `npm run setup` may use the internet, to fetch the model once
let tts, queue = Promise.resolve();

function load(dir) {
  return tts ||= (async () => {
    const { env } = require('@huggingface/transformers');
    const { KokoroTTS } = require('kokoro-js');
    const home = path.join(__dirname, 'voices');
    // The model lives in the voices folder, in a folder called onnx-community.
    env.cacheDir = [dir, home].find(d => d && fs.existsSync(path.join(d, 'onnx-community'))) || dir || home;
    env.allowRemoteModels = ONLINE;
    return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });
  })().catch(e => { tts = null; throw new Error(ONLINE ? e.message : 'Kokoro model not found. Run "npm run setup".'); });
}
// An English word left inside a Hindi sentence.
const latin = async w => (await (await import('phonemizer')).phonemize(w, 'en-us')).join(' ');

function wav(samples, rate) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return b;
}
async function speak({ voice, text, dir }) {
  const k = await load(dir);
  let a;
  if (voice[0] === 'h') { // Hindi voices: kokoro-js cannot phonemize Hindi, so we do it and hand over the sounds
    const { input_ids } = k.tokenizer(await hindi.phonemes(text, latin), { truncation: true });
    a = await k.generate_from_ids(input_ids, { voice });
  } else a = await k.generate(text, { voice });
  return wav(a.audio, a.sampling_rate);
}
process.on('message', m => {
  queue = queue.then(async () => {
    try { process.send({ id: m.id, wav: (await speak(m)).toString('base64') }); }
    catch (e) { process.send({ id: m.id, error: e.message }); }
  });
});
// `node kokoro-worker.js --preload` (used by setup): download the model once.
if (process.argv[2] === '--preload') load().then(() => { console.log('Kokoro model ready.'); process.exit(0); }, e => { console.error(e.message); process.exit(1); });
