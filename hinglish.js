// Turns Hindi typed in English letters into Devanagari, fully offline: common words from a list, the rest by sound.
const KNOWN = Object.fromEntries(('hai:है hain:हैं tha:था thi:थी hoga:होगा kya:क्या kyu:क्यों kyun:क्यों kyon:क्यों kaise:कैसे kaisa:कैसा kaisi:कैसी kahan:कहाँ kab:कब kaun:कौन mera:मेरा meri:मेरी mere:मेरे tera:तेरा teri:तेरी tere:तेरे tum:तुम tumhe:तुम्हें tumhara:तुम्हारा aap:आप aapka:आपका aapko:आपको hum:हम humko:हमको mujhe:मुझे mujhko:मुझको tujhe:तुझे nahi:नहीं nahin:नहीं nhi:नहीं haan:हाँ acha:अच्छा accha:अच्छा achha:अच्छा bahut:बहुत bohot:बहुत bhai:भाई yaar:यार karo:करो karna:करना karta:करता karti:करती kar:कर raha:रहा rahi:रही rahe:रहे gaya:गया gayi:गई aaya:आया jao:जाओ jana:जाना chahiye:चाहिए sakta:सकता sakti:सकती wala:वाला wali:वाली liye:लिए lekin:लेकिन aur:और bhi:भी kuch:कुछ koi:कोई abhi:अभी aaj:आज kal:कल phir:फिर fir:फिर matlab:मतलब samajh:समझ dekho:देखो bolo:बोलो batao:बताओ naam:नाम ghar:घर kaam:काम paisa:पैसा pyaar:प्यार theek:ठीक thik:ठीक sahi:सही hoon:हूँ hu:हूँ ho:हो ko:को ka:का ki:की ke:के se:से mein:में yeh:यह ye:ये woh:वह vo:वो iska:इसका uska:उसका apna:अपना apni:अपनी sab:सब main:मैं samay:समय hamara:हमारा hamare:हमारे hamari:हमारी humare:हमारे humara:हमारा jeevan:जीवन jivan:जीवन ek:एक mahatvapurn:महत्वपूर्ण mahatvpurn:महत्वपूर्ण mahatvapurna:महत्वपूर्ण mahatvpurna:महत्वपूर्ण mahtvapurna:महत्वपूर्ण mahtvapurn:महत्वपूर्ण mahtapurna:महत्वपूर्ण mahtapurn:महत्वपूर्ण mahatva:महत्व hissa:हिस्सा ban:बन chuka:चुका chuki:चुकी chuke:चुके iski:इसकी iske:इसके uski:उसकी uske:उसके madad:मदद unka:उनका unki:उनकी unke:उनके inka:इनका inki:इनकी inke:इनके usne:उसने isne:इसने unhe:उन्हें inhe:इन्हें unhone:उन्होंने maine:मैंने hamne:हमने humne:हमने tumne:तुमने aapne:आपने apne:अपने hamein:हमें humein:हमें hame:हमें mujhse:मुझसे tumse:तुमसे aapse:आपसे kisi:किसी kisko:किसको kiska:किसका kitna:कितना kitni:कितनी kitne:कितने itna:इतना itni:इतनी itne:इतने utna:उतना jab:जब tab:तब jahan:जहाँ wahan:वहाँ yahan:यहाँ yahaan:यहाँ waha:वहाँ yaha:यहाँ jaise:जैसे jaisa:जैसा aise:ऐसे aisa:ऐसा aisi:ऐसी waise:वैसे kyunki:क्योंकि kyonki:क्योंकि kyuki:क्योंकि isliye:इसलिए agar:अगर magar:मगर ya:या sirf:सिर्फ bas:बस hi:ही na:ना mat:मत saath:साथ sath:साथ baad:बाद pehle:पहले pahle:पहले andar:अंदर bahar:बाहर upar:ऊपर neeche:नीचे paas:पास door:दूर tak:तक dwara:द्वारा baare:बारे bare:बारे har:हर sabhi:सभी kaafi:काफ़ी kafi:काफ़ी zyada:ज़्यादा jyada:ज़्यादा kam:कम thoda:थोड़ा thodi:थोड़ी bada:बड़ा badi:बड़ी bade:बड़े chota:छोटा choti:छोटी chote:छोटे naya:नया nayi:नई naye:नए purana:पुराना achhi:अच्छी acchi:अच्छी achi:अच्छी aasan:आसान asaan:आसान mushkil:मुश्किल zaroori:ज़रूरी zaruri:ज़रूरी zaroorat:ज़रूरत zarurat:ज़रूरत hota:होता hoti:होती hote:होते hua:हुआ hui:हुई hue:हुए honge:होंगे hogi:होगी hona:होना karte:करते karke:करके kiya:किया kiye:किए karenge:करेंगे karunga:करूँगा karungi:करूँगी kare:करे karein:करें sakte:सकते paate:पाते pata:पता deta:देता deti:देती dete:देते diya:दिया dena:देना leta:लेता lete:लेते liya:लिया lena:लेना milta:मिलता milti:मिलती mila:मिला jata:जाता jaata:जाता jati:जाती jaate:जाते gaye:गए aata:आता aati:आती aate:आते aaye:आए aao:आओ rehta:रहता rehte:रहते chahte:चाहते chahta:चाहता din:दिन raat:रात saal:साल log:लोग logo:लोगों logon:लोगों duniya:दुनिया desh:देश baat:बात baatein:बातें cheez:चीज़ cheezein:चीज़ें tarah:तरह tareeka:तरीका tarika:तरीका zindagi:ज़िंदगी padhai:पढ़ाई padhna:पढ़ना likhna:लिखना bolna:बोलना sunna:सुनना dekhna:देखना samajhna:समझना seekhna:सीखना sikhna:सीखना vikas:विकास shiksha:शिक्षा gyaan:ज्ञान gyan:ज्ञान vishay:विषय prakar:प्रकार adhik:अधिक anek:अनेक keval:केवल dhanyavad:धन्यवाद namaste:नमस्ते to:तो the:थे is:इस me:में do:दो in:इन us:उस par:पर pe:पे').split(' ').map(p => p.split(':')));
// These frequent forms need lexical spelling: a letter by letter guess loses Hindi vowels.
Object.assign(KNOWN, {
  bitna: 'बितना', bitne: 'बितने', bitati: 'बिताती', bitata: 'बिताता', bitaya: 'बिताया',
  kitab: 'किताब', kitabe: 'किताबें', kitabein: 'किताबें', kitabon: 'किताबों', kitabo: 'किताबों', kitbo: 'किताबों',
  samman: 'सम्मान', sammaan: 'सम्मान', smmn: 'सम्मान',
  lage: 'लगे', lagne: 'लगने', lagenge: 'लगेंगे', lagta: 'लगता', lagti: 'लगती',
  rahul: 'राहुल', rohan: 'रोहन', delhi: 'दिल्ली', bharat: 'भारत',
  vidyalaya: 'विद्यालय', vidyalay: 'विद्यालय', vidyalaye: 'विद्यालय', vidyalayon: 'विद्यालयों',
  pustakalaya: 'पुस्तकालय', pustakalay: 'पुस्तकालय', pustakalaye: 'पुस्तकालय',
  tumhari: 'तुम्हारी', tumhara: 'तुम्हारा', tumhare: 'तुम्हारे',
  badhai: 'बधाई', badhaiyan: 'बधाइयाँ', kamzori: 'कमज़ोरी', bachpan: 'बचपन',
  sundar: 'सुंदर', samajhdar: 'समझदार', prarthana: 'प्रार्थना', swatantrata: 'स्वतंत्रता',
  vyavastha: 'व्यवस्था', sambandh: 'संबंध', parivartan: 'परिवर्तन', bharatiya: 'भारतीय',
  insaaniyat: 'इंसानियत', rishta: 'रिश्ता', shaadi: 'शादी', mehnat: 'मेहनत'
});
const C = { chh: 'छ', kh: 'ख', gh: 'घ', ch: 'च', jh: 'झ', th: 'थ', dh: 'ध', ph: 'फ', bh: 'भ', sh: 'श', k: 'क', g: 'ग', j: 'ज', t: 'त', d: 'द', n: 'न', p: 'प', f: 'फ़', b: 'ब', m: 'म', y: 'य', r: 'र', l: 'ल', v: 'व', w: 'व', s: 'स', h: 'ह', z: 'ज़', q: 'क', c: 'क', x: 'क्स' };
const V = { aa: ['आ', 'ा'], ai: ['ऐ', 'ै'], au: ['औ', 'ौ'], ee: ['ई', 'ी'], oo: ['ऊ', 'ू'], a: ['अ', ''], i: ['इ', 'ि'], u: ['उ', 'ु'], e: ['ए', 'े'], o: ['ओ', 'ो'] };
function sound(word) {
  const parts = word.match(/chh|kh|gh|ch|jh|th|dh|ph|bh|sh|aa|ai|au|ee|oo|[a-z]/g) || [];
  let out = '', after = false;
  parts.forEach((p, i) => {
    const next = parts[i + 1], last = !next;
    if (V[p]) {
      const long = last && after && { a: 'ा', i: 'ी', u: 'ू' }[p];
      out += long || V[p][after ? 1 : 0]; after = false;
    } else if (p === 'n' && i && next && C[next] && !/^[ny]$/.test(next)) { out += 'ं'; after = false; }
    else {
      out += C[p] || p; after = true;
      if (next && (next === p || (!i && /^[ry]$/.test(next)) || (p === 's' && /^[tkp]$/.test(next)))) out += '्';
    }
  });
  return out;
}
// English words are respelled the Indian way (see english.js).
const SAY = require('./english');
const hindiWord = require('./words');
const ENGLISH = new Set(Object.keys(SAY));
// Letter names, for AI, USB, PDF.
const LETTERS = 'ए बी सी डी ई एफ़ जी एच आई जे के एल एम एन ओ पी क्यू आर एस टी यू वी डब्ल्यू एक्स वाई ज़ेड'.split(' ');
function english(word) {
  const l = word.toLowerCase();
  if (word.length > 1 && word === word.toUpperCase()) return [...l].map(c => LETTERS[c.charCodeAt(0) - 97]).join(' ');
  if (Object.hasOwn(SAY, l)) return SAY[l];
  if (l.endsWith('s') && Object.hasOwn(SAY, l.slice(0, -1))) { const one = SAY[l.slice(0, -1)]; return one + (/(क|ट|प|फ़)$/.test(one) ? '्स' : 'ज़'); }
  return word; // not listed: the voice reads it as written
}
// Endings and letter pairs that typed Hindi almost never has, for English words missing from the list.
const LOOKS_ENGLISH = /(tion|sion|ology|ment|ness|ity|ing|ous|ive|able|ance|ence|ware|ful|ship)s?$|ck|^wh|^x|ight/;
function isEnglish(word) {
  const l = word.toLowerCase();
  if (word.length > 1 && word === word.toUpperCase()) return true; // AI, USB, PDF
  return ENGLISH.has(l) || (l.endsWith('s') && ENGLISH.has(l.slice(0, -1))) || LOOKS_ENGLISH.test(l);
}
// Spelled the same as common English words, so they don't count as a sign of Hindi.
const BOTH = new Set('main to the is me do in us par ban log hi bare door din ya'.split(' '));
function isHinglish(s) {
  const w = s.toLowerCase().match(/[a-z]+/g) || [];
  const hits = w.filter(x => Object.hasOwn(KNOWN, x) && !BOTH.has(x)).length;
  // English words mixed in don't count against the sentence being Hindi.
  const rest = w.filter(x => !(ENGLISH.has(x) && !Object.hasOwn(KNOWN, x))).length;
  return hits > 0 && (hits === w.length || (hits >= rest * 0.3 && hits >= w.length * 0.2));
}
const toHindi = s => s.replace(/[A-Za-z]+/g, w => { const l = w.toLowerCase(); return Object.hasOwn(KNOWN, l) ? KNOWN[l] : ENGLISH.has(l) ? english(w) : hindiWord(l) || (isEnglish(w) ? english(w) : sound(l)); });
// Typed in Devanagari with some English words: the same share chunks.js uses to pick the Hindi voice.
const mostlyHindi = s => {
  const hindi = s.split(' ').filter(w => /[\u0900-\u0963\u0966-\u097F]/.test(w)).length;
  return hindi > 0 && hindi >= s.split(' ').filter(w => /[A-Za-z\u0900-\u097F]/.test(w)).length * 0.4;
};
module.exports = async text => text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?;])\s+/).map(s => isHinglish(s) ? toHindi(s) : mostlyHindi(s) ? s.replace(/[A-Za-z]+/g, english) : s).join(' ');
module.exports.isHinglish = isHinglish;
