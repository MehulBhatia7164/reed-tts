// Splits text into short pieces by sentence and by script (Hindi or English). The first piece is kept short.
module.exports = function chunks(text) {
  const out = [];
  for (const sentence of text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?;:।])\s+/)) {
    let part = '', lang;
    // A mostly Hindi sentence goes to one Hindi voice, English words included: it says them as English,
    // and the voice does not change in the middle of a sentence.
    const words = sentence.split(' '), hindi = words.filter(w => /[\u0900-\u0963\u0966-\u097F]/.test(w)).length;
    const oneVoice = hindi > 0 && hindi >= words.filter(w => /[A-Za-z\u0900-\u097F]/.test(w)).length * 0.4;
    const push = () => { if (part) out.push({ text: part, lang: lang || 'en' }); part = ''; };
    for (const w of words) {
      const l = oneVoice ? 'hi' : /[\u0900-\u0963\u0966-\u097F]/.test(w) ? 'hi' : /[A-Za-z]/.test(w) ? 'en' : lang;
      if (part && ((lang && l !== lang) || part.length + w.length > (out.length ? 200 : 70) || (!out.length && part.endsWith(',') && part.length >= 25))) push();
      part += (part ? ' ' : '') + w; lang = l;
    }
    push();
  }
  // Very short pieces ("Hey," / "Ok.") are joined to the next one of the same language: a voice has a fixed cost on every
  // piece, so tiny pieces leave gaps between them while the next one is still being made.
  const joined = [];
  for (const c of out) {
    const last = joined[joined.length - 1];
    if (last && last.lang === c.lang && last.text.length < (joined.length === 1 ? 25 : 60) && last.text.length + 1 + c.text.length <= (joined.length === 1 ? 70 : 200)) last.text += ' ' + c.text;
    else joined.push({ ...c });
  }
  return joined;
};
