// One-time setup for building from source: downloads the Piper voice engine into ./piper.
// Voices are NOT downloaded here: the app downloads them itself (Download page).
// Optional, for developers: `npm run voices` downloads the starter voices, `npm run voices -- all` downloads everything.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { ENGINE } = require('./catalog');
const at = (...p) => path.join(__dirname, ...p);
(async () => {
  if (process.platform !== 'win32') return console.log('Reed TTS targets Windows. Put a Piper build in ./piper to try it elsewhere.');
  if (fs.existsSync(at('piper', 'piper.exe'))) return console.log('Voice engine already installed. Now run: npm start');
  console.log('Downloading the Piper voice engine (about 20 MB)...');
  const r = await fetch(ENGINE.url);
  if (!r.ok) throw new Error(`${r.status} for ${ENGINE.url}`);
  fs.writeFileSync(at('piper.zip'), Buffer.from(await r.arrayBuffer()));
  execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-xf', 'piper.zip'], { cwd: __dirname });
  fs.rmSync(at('piper.zip'));
  console.log('Done. Now run: npm start (the app downloads the voices on first launch)');
})().catch(e => { console.error('Setup failed:', e.message); process.exit(1); });
