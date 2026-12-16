// npm run voices            -> starter voices
// npm run voices -- all     -> every voice
const path = require('path'), { VOICES, starter } = require('./catalog'), dl = require('./download');
(async () => {
  const dir = path.join(__dirname, 'voices'), ids = process.argv[2] === 'all' ? VOICES.map(v => v.id) : starter;
  for (const id of ids) {
    if (dl.have(dir, id)) { console.log('Have', id); continue; }
    process.stdout.write('Downloading ' + id + ' ');
    try { await dl.voice(dir, id, undefined, p => process.stdout.write(`\rDownloading ${id} ${Math.round(p * 100)}%  `)); console.log('\rDownloaded ' + id + '        '); }
    catch (e) { console.log('\nFAILED', id, e.message); }
  }
})();
