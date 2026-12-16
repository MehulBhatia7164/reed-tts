// Tries every voice on its own and prints what goes wrong.
const fs = require('fs'), path = require('path'), tts = require('./engines');
(async () => {
  const dir = path.join(__dirname, 'voices');
  console.log('Voices folder:', dir);
  for (const id of tts.list(dir).sort()) {
    const f = tts.file(dir, id), t0 = Date.now();
    try {
      const text = id.startsWith('hi_') ? 'नमस्ते, आप कैसे हैं? मैं ठीक हूँ।' : 'The quick brown fox jumps over the lazy dog, and then it runs far away.';
      await tts.make(f, 'ok'); // the first call also loads the voice, so it is not timed
      const t1 = Date.now(), wav = await tts.make(f, text), took = (Date.now() - t1) / 1000;
      const secs = (wav.length - 44) / (wav.readUInt32LE(24) * 2); // 16-bit mono
      // Under 1.0 the voice makes speech faster than it plays. Over 1.0 it falls behind and the speech has gaps.
      console.log('OK  ', id, secs.toFixed(1) + 's of speech in ' + took.toFixed(1) + 's', 'speed x' + (took / secs).toFixed(2), '(first call ' + (t1 - t0) + ' ms)');
    }
    catch (e) { console.log('FAIL', id, e.message); }
  }
  tts.quit();
})();
