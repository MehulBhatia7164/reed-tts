// How Indians say common English words, written in Devanagari so the Hindi voice uses Hindi sounds. Add more as word:देवनागरी.
const table = s => Object.fromEntries(s.trim().split(/\s+/).map(p => p.split(':')));
module.exports = table(`
technology:टेक्नोलॉजी computer:कंप्यूटर mobile:मोबाइल phone:फ़ोन laptop:लैपटॉप charger:चार्जर battery:बैटरी screen:स्क्रीन internet:इंटरनेट online:ऑनलाइन offline:ऑफ़लाइन
school:स्कूल college:कॉलेज office:ऑफ़िस doctor:डॉक्टर teacher:टीचर student:स्टूडेंट class:क्लास exam:एग्ज़ाम result:रिज़ल्ट video:वीडियो audio:ऑडियो photo:फ़ोटो camera:कैमरा
music:म्यूज़िक movie:मूवी game:गेम app:ऐप apps:ऐप्स software:सॉफ़्टवेयर hardware:हार्डवेयर website:वेबसाइट email:ईमेल message:मैसेज call:कॉल data:डेटा file:फ़ाइल folder:फ़ोल्डर system:सिस्टम
network:नेटवर्क server:सर्वर download:डाउनलोड upload:अपलोड update:अपडेट install:इंस्टॉल password:पासवर्ड account:अकाउंट login:लॉगिन social:सोशल media:मीडिया google:गूगल youtube:यूट्यूब whatsapp:व्हाट्सऐप
instagram:इंस्टाग्राम facebook:फ़ेसबुक time:टाइम life:लाइफ़ work:वर्क job:जॉब business:बिज़नेस company:कंपनी market:मार्केट money:मनी bank:बैंक bill:बिल price:प्राइस free:फ़्री busy:बिज़ी help:हेल्प
problem:प्रॉब्लम solution:सॉल्यूशन question:क्वेश्चन answer:आंसर project:प्रोजेक्ट report:रिपोर्ट meeting:मीटिंग team:टीम manager:मैनेजर boss:बॉस friend:फ़्रेंड family:फ़ैमिली party:पार्टी birthday:बर्थडे
holiday:हॉलिडे weekend:वीकेंड morning:मॉर्निंग night:नाइट today:टुडे tomorrow:टुमॉरो please:प्लीज़ thank:थैंक thanks:थैंक्स sorry:सॉरी okay:ओके hello:हेलो bye:बाय good:गुड bad:बैड best:बेस्ट better:बेटर
new:न्यू old:ओल्ड big:बिग small:स्मॉल first:फ़र्स्ट last:लास्ट next:नेक्स्ट simple:सिंपल easy:ईज़ी hard:हार्ड important:इंपॉर्टेंट special:स्पेशल normal:नॉर्मल possible:पॉसिबल impossible:इंपॉसिबल
perfect:परफ़ेक्ट ready:रेडी start:स्टार्ट stop:स्टॉप close:क्लोज़ open:ओपन check:चेक test:टेस्ट try:ट्राई use:यूज़ used:यूज़्ड user:यूज़र like:लाइक love:लव happy:हैप्पी sad:सैड light:लाइट fan:फ़ैन bus:बस
train:ट्रेन car:कार bike:बाइक road:रोड ticket:टिकट hotel:होटल food:फ़ूड water:वॉटर book:बुक pen:पेन paper:पेपर table:टेबल chair:चेयर room:रूम door:डोर window:विंडो bed:बेड bag:बैग shop:शॉप mall:मॉल
park:पार्क hospital:हॉस्पिटल police:पुलिस city:सिटी village:विलेज country:कंट्री world:वर्ल्ड english:इंग्लिश hindi:हिंदी language:लैंग्वेज word:वर्ड speak:स्पीक read:रीड write:राइट learn:लर्न study:स्टडी
idea:आइडिया plan:प्लान goal:गोल success:सक्सेस power:पावर energy:एनर्जी science:साइंस history:हिस्ट्री maths:मैथ्स digital:डिजिटल smart:स्मार्ट machine:मशीन robot:रोबोट future:फ़्यूचर modern:मॉडर्न
education:एजुकेशन health:हेल्थ sport:स्पोर्ट cricket:क्रिकेट football:फ़ुटबॉल player:प्लेयर match:मैच score:स्कोर win:विन lose:लूज़ set:सेट feel:फ़ील need:नीड want:वॉन्ट know:नो think:थिंक make:मेक
take:टेक give:गिव show:शो tell:टेल look:लुक see:सी find:फ़ाइंड get:गेट put:पुट run:रन play:प्ले watch:वॉच share:शेयर post:पोस्ट follow:फ़ॉलो search:सर्च click:क्लिक type:टाइप save:सेव delete:डिलीट
copy:कॉपी paste:पेस्ट send:सेंड receive:रिसीव reply:रिप्लाई chat:चैट group:ग्रुप style:स्टाइल level:लेवल point:पॉइंट side:साइड part:पार्ट full:फ़ुल half:हाफ़ each:ईच every:एवरी very:वेरी much:मच
more:मोर less:लेस also:ऑल्सो only:ओनली just:जस्ट then:देन than:दैन when:व्हेन what:व्हॉट which:व्हिच who:हू why:व्हाय how:हाउ where:व्हेयर here:हियर there:देयर this:दिस that:दैट these:दीज़ those:दोज़
with:विद from:फ़्रॉम into:इनटू over:ओवर under:अंडर after:आफ़्टर before:बिफ़ोर about:अबाउट because:बिकॉज़ and:एंड or:ऑर but:बट yes:येस no:नो not:नॉट can:कैन will:विल would:वुड should:शुड could:कुड
have:हैव has:हैज़ had:हैड was:वॉज़ were:वर been:बीन being:बीइंग are:आर am:ऐम be:बी it:इट its:इट्स my:माय your:योर our:आवर their:देयर his:हिज़ her:हर them:देम they:दे we:वी you:यू he:ही she:शी of:ऑफ़
on:ऑन at:ऐट by:बाय for:फ़ॉर as:ऐज़ if:इफ़ so:सो up:अप out:आउट off:ऑफ़ all:ऑल any:एनी some:सम one:वन two:टू three:थ्री the:द to:टू is:इज़ me:मी do:डू in:इन us:अस par:पार
`);
