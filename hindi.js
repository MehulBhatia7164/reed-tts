// Turns Devanagari into the IPA symbols Kokoro's Hindi voices read. Written out by hand because the bundled
// phonemizer only knows English. Latin words that are left in a Hindi sentence go to `latin` (an English phonemizer).
const CONS = { क:'k', ख:'kʰ', ग:'ɡ', घ:'ɡʰ', ङ:'ŋ', च:'ʧ', छ:'ʧʰ', ज:'ʤ', झ:'ʤʰ', ञ:'ɲ', ट:'ʈ', ठ:'ʈʰ', ड:'ɖ', ढ:'ɖʰ', ण:'ɳ',
  त:'t', थ:'tʰ', द:'d', ध:'dʰ', न:'n', प:'p', फ:'pʰ', ब:'b', भ:'bʰ', म:'m', य:'j', र:'ɾ', ल:'l', ळ:'l', व:'ʋ', श:'ʃ', ष:'ʂ', स:'s', ह:'h' };
const NUKTA = { क:'q', ख:'x', ग:'ɣ', ज:'z', ड:'ɽ', ढ:'ɽʰ', फ:'f' };
const VOWEL = { अ:'ə', आ:'aː', इ:'ɪ', ई:'iː', उ:'ʊ', ऊ:'uː', ऋ:'ɾɪ', ए:'eː', ऐ:'ɛː', ओ:'oː', औ:'ɔː', ऑ:'ɔ', ऍ:'æ' };
const MATRA = { 'ा':'aː', 'ि':'ɪ', 'ी':'iː', 'ु':'ʊ', 'ू':'uː', 'ृ':'ɾɪ', 'े':'eː', 'ै':'ɛː', 'ो':'oː', 'ौ':'ɔː', 'ॉ':'ɔ', 'ॅ':'æ' };
const PUNCT = /([;:,.!?—…"()।॥]+)/;

function word(w) {
  const u = [];
  const cs = [...w.normalize('NFD')];
  let open = false; // the last consonant had a halant, so the next one joins its cluster
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (CONS[c]) {
      let s = CONS[c];
      if (cs[i + 1] === '़') { s = NUKTA[c] || s; i++; }
      if (open && u.length) {
        const last = u[u.length - 1];
        if (c === 'ञ' && last.c.at(-1) === 'ʤ') last.c[last.c.length - 1] = 'ɡj'; // ज्ञ
        else last.c.push(s);
        last.v = 'inh';
      } else u.push({ c: [s], v: 'inh' });
      open = false;
    } else if (c === '्') { if (u.length) u[u.length - 1].v = null; open = true; }
    else if (MATRA[c]) { if (u.length) u[u.length - 1].v = MATRA[c]; open = false; }
    else if (VOWEL[c]) { u.push({ c: [], v: VOWEL[c] }); open = false; }
    else if (c === 'ं' || c === 'ँ') { if (u.length) u[u.length - 1].nas = true; }
    else if (c === 'ः') { if (u.length) u[u.length - 1].after = 'h'; }
  }
  // Schwa deletion: "kamal" ends in a consonant, "samajhna" drops the middle a. Right to left, so
  // a dropped schwa lets the one before it stay.
  if (u.length > 1) for (let i = u.length - 1; i > 0; i--) {
    if (u[i].v !== 'inh') continue;
    if (i === u.length - 1 || (u[i + 1].v !== null && u[i + 1].c.length < 2)) u[i].v = null; // a cluster ahead keeps it: na-ma-ste
  }
  return u.map((x, i) => {
    let s = x.c.join('') + (x.v === 'inh' ? 'ə' : x.v || '');
    if (x.nas) {
      const n = (u[i + 1]?.c[0] || '')[0];
      s += 'pbm'.includes(n) && n ? 'm' : 'kɡ'.includes(n) && n ? 'ŋ' : 'ʧʤ'.includes(n) && n ? 'ɲ' : 'ʈɖ'.includes(n) && n ? 'ɳ' : 'n';
    }
    return s + (x.after || '');
  }).join('');
}

// Returns the phoneme string for a Hindi sentence piece. `latin(word)` gives phonemes for an English word.
async function phonemes(text, latin) {
  const out = [];
  for (const piece of text.split(PUNCT)) {
    if (!piece) continue;
    if (PUNCT.test(piece)) { out.push(piece.replace(/[।॥]/g, '.') + ' '); continue; }
    const ws = [];
    for (const w of piece.split(/\s+/).filter(Boolean)) {
      if (/[\u0900-\u097F]/.test(w)) ws.push(word(w.replace(/[^\u0900-\u097F]/g, '')));
      else if (/[A-Za-z]/.test(w) && latin) ws.push(await latin(w));
    }
    out.push(ws.join(' '));
  }
  return out.join('').replace(/\s+([;:,.!?—…"()])/g, '$1').replace(/ +/g, ' ').trim();
}
module.exports = { phonemes, word };
