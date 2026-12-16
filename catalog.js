// The list of voices Reed TTS can download. Nothing here is bundled in the installer.
// Piper voices come from https://huggingface.co/rhasspy/piper-voices ; "mb" is the approximate download size.
const HUB = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/';
const piper = (loc, name, q, mb, label, extra = {}) => ({
  id: `${loc}-${name}-${q}`, label, lang: loc.startsWith('hi') ? 'hi' : 'en', mb,
  files: ['.onnx', '.onnx.json'].map(ext => ({ ext, url: `${HUB}${loc.slice(0, 2)}/${loc}/${name}/${q}/${loc}-${name}-${q}${ext}` })), ...extra
});
const VOICES = [
  // starter = the smallest set that makes every character speak (English + Hindi)
  piper('en_US', 'amy', 'medium', 63, 'Amy (American)', { starter: true }),
  piper('en_US', 'ryan', 'medium', 63, 'Ryan (American)', { starter: true }),
  piper('hi_IN', 'priyamvada', 'medium', 63, 'Priyamvada (Hindi, female)', { starter: true }),
  piper('en_US', 'ryan', 'high', 116, 'Ryan high (American)'),
  piper('en_US', 'lessac', 'high', 109, 'Lessac high (American)'),
  piper('en_US', 'ljspeech', 'high', 109, 'LJSpeech high (American)'),
  piper('en_US', 'john', 'medium', 63, 'John (American)'),
  piper('en_US', 'joe', 'medium', 63, 'Joe (American)'),
  piper('en_GB', 'alba', 'medium', 63, 'Alba (British)'),
  piper('en_GB', 'alan', 'medium', 63, 'Alan (British)'),
  piper('en_GB', 'cori', 'high', 109, 'Cori high (British)'),
  piper('hi_IN', 'pratham', 'medium', 63, 'Pratham (Hindi, male)'),
  piper('hi_IN', 'rohan', 'medium', 63, 'Rohan (Hindi, male)'),
  piper('en_US', 'hfc_female', 'medium', 63, 'HFC female (American)'),
  piper('en_US', 'kathleen', 'medium', 63, 'Kathleen (American)'),
  piper('en_GB', 'jenny_dioco', 'medium', 63, 'Jenny (British)'),
  // The JARVIS voice lives in a community dataset; its file names are looked up when downloading.
  { id: 'jarvis-piper', label: 'JARVIS (community voice)', lang: 'en', mb: 63, repo: { kind: 'datasets', name: 'Laso244/jarvis-piper-checkpoints' } }
];
const ENGINE = { url: 'https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip' };
module.exports = { VOICES, ENGINE, starter: VOICES.filter(v => v.starter).map(v => v.id) };
