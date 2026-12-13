/*
 * Which language the site opens in.
 *
 * Until 2026-09-01 the answer was: whatever the visitor had picked before,
 * and otherwise English. Always English. Thirty-seven translated
 * dictionaries, 976 keys each, and a first-time visitor anywhere in the
 * world was served the English one -- reachable only by noticing the flag
 * in the header and picking from a list of thirty-eight. Someone arriving
 * in Romanian, from a Romanian ad, landed on an English page.
 *
 * The browser has been saying which languages its owner reads since the
 * 1990s and fx.js already reads it, to decide which currency to quote in.
 * The site simply never asked it about language.
 *
 * Since 2026-12-03 the country the visitor connects from comes before the
 * browser: opened in Italy the site is in Italian, whatever the laptop is
 * set to. The country is Cloudflare's own answer on this origin
 * (/cdn-cgi/trace), so no third party is asked and no address is kept.
 *
 * Order of authority:
 *   1. A saved choice. The visitor said so; nothing overrides that.
 *   2. The country. Where it has several languages (Switzerland, Belgium,
 *      Canada), the browser picks among those, and the first one listed is
 *      the answer when it names none of them.
 *   3. navigator.languages -- for a country whose language the site does
 *      not carry, or when the country is unknown.
 *   4. English.
 *
 * The country takes one request, so a page asks through ready(): the
 * callback runs at once when the answer is already known or not needed, and
 * otherwise when it lands, or after WAIT without it.
 *
 * A language detected either way is deliberately NOT saved. Only picking from the menu
 * writes to storage, so a visitor who changes their browser language is
 * followed rather than pinned to whatever they were served the first time.
 */
(function (global) {
  var STORAGE_KEY = "rotabo_lang";
  // Generated from the locale files, so a browser with a pre-redesign cache
  // can display the current platform description and controls immediately.
  var currentLabels = /* ROTABO_LABELS_START */{"ar":["تربط Rotabo بين الناس. وهي لا تقدّم الخدمات الواردة في الإعلانات ولا تتقاضى عمولات على ما يتفق عليه المستخدمون فيما بينهم.","للأفراد","الشركات","ألصق الرابط في رسالة على إنستغرام أو أضفه إلى قصتك باستخدام ملصق الرابط."],"bg":["Rotabo свързва хората. Платформата не предоставя услугите, предлагани в обявите, и не начислява комисиони за договорености между потребители.","За хора","Бизнес","Поставете връзката в съобщение в Instagram или в стикер за връзка в историята си."],"bn":["Rotabo মানুষকে একে অপরের সঙ্গে যুক্ত করে। পোস্টে যে সেবার কথা বলা হয়, Rotabo নিজে তা দেয় না এবং ব্যবহারকারীদের নিজেদের মধ্যে হওয়া সমঝোতার জন্য কোনো কমিশন নেয় না।","ব্যক্তিদের জন্য","ব্যবসা","লিংকটি Instagram মেসেজে অথবা আপনার স্টোরির লিংক স্টিকারে পেস্ট করুন।"],"cs":["Rotabo propojuje lidi. Neposkytuje služby nabízené v inzerátech ani neúčtuje provize z dohod mezi uživateli.","Pro lidi","Firmy","Vložte odkaz do zprávy na Instagramu nebo do samolepky s odkazem ve svém příběhu."],"da":["Rotabo sætter mennesker i kontakt med hinanden. Rotabo leverer ikke de ydelser, der annonceres, og opkræver ingen provision af aftaler mellem brugere.","For private","Virksomheder","Indsæt linket i en Instagram-besked eller i et linkmærkat i din story."],"de":["Rotabo bringt Menschen miteinander in Kontakt. Rotabo erbringt die in Inseraten angebotenen Leistungen nicht selbst und erhebt keine Provision auf Vereinbarungen zwischen Nutzerinnen und Nutzern.","Für Privatpersonen","Unternehmen","Füge den Link in eine Instagram-Nachricht oder in den Link-Sticker deiner Story ein."],"el":["Το Rotabo φέρνει τους ανθρώπους σε επαφή. Δεν παρέχει τις υπηρεσίες που προσφέρονται στις αγγελίες ούτε εισπράττει προμήθεια για συμφωνίες μεταξύ χρηστών.","Για ιδιώτες","Επιχειρήσεις","Επικολλήστε τον σύνδεσμο σε μήνυμα Instagram ή σε αυτοκόλλητο συνδέσμου στην ιστορία σας."],"en":["Rotabo connects people. It does not provide the services advertised in listings or charge commissions on arrangements between users.","Individuals","Businesses","Paste the link into an Instagram message or a link sticker in your story."],"es":["Rotabo pone en contacto a las personas. No presta los servicios que se ofrecen en los anuncios ni cobra comisiones por los acuerdos entre usuarios.","Para personas","Empresas","Pega el enlace en un mensaje de Instagram o en el sticker de enlace de una historia."],"et":["Rotabo viib inimesi kokku. Rotabo ei osuta kuulutustes pakutavaid teenuseid ega võta kasutajatevahelistelt kokkulepetelt vahendustasu.","Eraisikutele","Ettevõtted","Kleebi link Instagrami sõnumisse või oma loo lingikleebisele."],"fi":["Rotabo auttaa ihmisiä löytämään toisensa. Rotabo ei tarjoa ilmoituksissa mainostettuja palveluja eikä peri välityspalkkiota käyttäjien keskinäisistä sopimuksista.","Yksityisille","Yritykset","Liitä linkki Instagram-viestiin tai tarinasi linkkitarraan."],"fr":["Rotabo met les personnes en relation. Rotabo ne fournit pas les services proposés dans les annonces et ne perçoit aucune commission sur les accords conclus entre utilisateurs.","Pour les particuliers","Entreprises","Collez le lien dans un message Instagram ou dans le sticker Lien d’une story."],"ga":["Cuireann Rotabo daoine i dteagmháil lena chéile. Ní sholáthraíonn Rotabo na seirbhísí a luaitear sna fógraí agus ní ghearrann sé coimisiún ar shocruithe idir úsáideoirí.","Do dhaoine","Gnó","Greamaigh an nasc i dteachtaireacht Instagram nó sa ghreamán naisc ar do scéal."],"hi":["Rotabo लोगों को आपस में जोड़ता है। पोस्ट में बताई गई सेवाएँ Rotabo खुद नहीं देता और उपयोगकर्ताओं के बीच हुए समझौतों पर कोई कमीशन नहीं लेता।","व्यक्तियों के लिए","व्यवसाय","लिंक को Instagram संदेश में या अपनी स्टोरी के लिंक स्टिकर में पेस्ट करें।"],"hr":["Rotabo povezuje ljude. Ne pruža usluge koje se nude u oglasima niti naplaćuje proviziju na dogovore između korisnika.","Za osobe","Tvrtke","Zalijepi poveznicu u poruku na Instagramu ili u naljepnicu s poveznicom u svojoj priči."],"hu":["A Rotabo összeköti az embereket. A hirdetésekben szereplő szolgáltatásokat nem a Rotabo nyújtja, és a felhasználók közötti megállapodások után nem számít fel jutalékot.","Magánszemélyeknek","Cégek","Illeszd be a linket egy Instagram-üzenetbe vagy a történetedben elhelyezett hivatkozásmatricába."],"id":["Rotabo mempertemukan orang-orang. Rotabo tidak menyediakan layanan yang ditawarkan dalam pengumuman dan tidak memungut komisi atas kesepakatan antar pengguna.","Untuk perorangan","Bisnis","Tempel tautan di pesan Instagram atau di stiker tautan pada cerita Anda."],"it":["Rotabo mette in contatto le persone. Non fornisce i servizi proposti negli annunci e non applica commissioni sugli accordi tra utenti.","Per le persone","Aziende","Incolla il link in un messaggio su Instagram o nell’adesivo link di una storia."],"ja":["Rotabo は人と人をつなぐ場です。投稿で紹介されたサービスを提供することはなく、利用者同士の取り決めに対して手数料を請求することもありません。","個人のお客様","法人","Instagram のメッセージか、ストーリーズのリンクスタンプに貼り付けてください。"],"ko":["Rotabo는 사람들을 연결합니다. 게시글에 소개된 서비스를 직접 제공하거나 이용자 간 합의에 대해 중개 수수료를 받지 않습니다.","개인","기업","인스타그램 메시지나 스토리의 링크 스티커에 링크를 붙여넣으세요."],"lt":["„Rotabo“ padeda žmonėms susisiekti. Platforma pati neteikia skelbimuose siūlomų paslaugų ir neima komisinių už naudotojų tarpusavio susitarimus.","Privatiems","Verslas","Įklijuokite nuorodą į „Instagram“ žinutę arba į savo istorijos nuorodos lipduką."],"lv":["Rotabo palīdz cilvēkiem sazināties. Platforma pati nesniedz sludinājumos piedāvātos pakalpojumus un neiekasē komisijas maksu par lietotāju savstarpējiem darījumiem.","Privātpersonām","Uzņēmumi","Ielīmē saiti Instagram ziņojumā vai sava stāsta saites uzlīmē."],"ms":["Rotabo menghubungkan orang ramai. Rotabo tidak menyediakan perkhidmatan yang diiklankan dalam hantaran dan tidak mengenakan komisen atas persetujuan antara pengguna.","Untuk individu","Perniagaan","Tampal pautan dalam mesej Instagram atau pada pelekat pautan dalam cerita anda."],"mt":["Rotabo jlaqqa’ n-nies ma’ xulxin. Ma jipprovdix is-servizzi msemmija fl-avviżi u ma jitlobx kummissjoni fuq ftehim bejn l-utenti.","Għall-individwi","Negozji","Waħħal il-link f’messaġġ fuq Instagram jew fi sticker tal-link fl-istorja tiegħek."],"nl":["Rotabo brengt mensen met elkaar in contact. Rotabo levert de diensten uit de advertenties niet zelf en rekent geen commissie over afspraken tussen gebruikers.","Voor particulieren","Bedrijven","Plak de link in een Instagram-bericht of in de linksticker van je verhaal."],"pl":["Rotabo łączy ludzi. Nie świadczy usług opisanych w ogłoszeniach ani nie pobiera prowizji od umów zawieranych między użytkownikami.","Dla osób","Firmy","Wklej link do wiadomości na Instagramie lub do naklejki z linkiem w swojej relacji."],"pt":["O Rotabo põe as pessoas em contacto. Não presta os serviços anunciados nem cobra comissões pelos acordos entre utilizadores.","Para pessoas","Empresas","Cole o link numa mensagem do Instagram ou no autocolante de ligação de uma história."],"ro":["Rotabo este o platformă de conectare între oameni. Rotabo nu oferă serviciile din anunțuri și nu percepe comisioane pentru înțelegerile dintre utilizatori.","Privați","Firme","Lipește linkul într-un mesaj pe Instagram sau adaugă-l într-un Story folosind stickerul de link."],"ru":["Rotabo помогает людям находить друг друга. Платформа не оказывает услуги, предлагаемые в объявлениях, и не берёт комиссию за сделки между пользователями.","Для людей","Бизнес","Вставьте ссылку в сообщение Instagram или в стикер со ссылкой в истории."],"sk":["Rotabo spája ľudí. Neposkytuje služby ponúkané v inzerátoch ani neúčtuje provízie z dohôd medzi používateľmi.","Pre ľudí","Firmy","Vložte odkaz do správy na Instagrame alebo do nálepky s odkazom vo svojom príbehu."],"sl":["Rotabo povezuje ljudi. Ne izvaja storitev, oglaševanih v objavah, in ne zaračunava provizij za dogovore med uporabniki.","Za posameznike","Podjetja","Prilepi povezavo v sporočilo na Instagramu ali v nalepko s povezavo v svoji zgodbi."],"sv":["Rotabo förmedlar kontakt mellan människor. Rotabo utför inte tjänsterna som erbjuds i annonserna och tar inte ut någon provision på överenskommelser mellan användare.","För privatpersoner","Företag","Klistra in länken i ett Instagram-meddelande eller i en länkdekal i din händelse."],"sw":["Rotabo huwakutanisha watu. Haitoi huduma zilizotangazwa wala haitozi kamisheni kwa makubaliano kati ya watumiaji.","Kwa watu binafsi","Biashara","Bandika kiungo kwenye ujumbe wa Instagram au kwenye kibandiko cha kiungo katika Story yako."],"th":["Rotabo ช่วยให้ผู้คนติดต่อกัน โดยไม่ได้ให้บริการตามที่ระบุในประกาศและไม่เรียกเก็บค่านายหน้าจากข้อตกลงระหว่างผู้ใช้","สำหรับบุคคล","ธุรกิจ","วางลิงก์ในข้อความ Instagram หรือในสติกเกอร์ลิงก์บนสตอรี่ของคุณ"],"tr":["Rotabo insanları bir araya getirir. İlanlarda yer alan hizmetleri kendisi sunmaz ve kullanıcıların kendi aralarında yaptıkları anlaşmalardan komisyon almaz.","Bireyler için","İşletmeler","Bağlantıyı bir Instagram mesajına veya hikâyendeki bağlantı çıkartmasına yapıştır."],"ur":["Rotabo لوگوں کو ایک دوسرے سے ملاتا ہے۔ اشتہارات میں پیش کی گئی خدمات Rotabo خود فراہم نہیں کرتا اور صارفین کے آپس کے معاہدوں پر کوئی کمیشن نہیں لیتا۔","افراد کے لیے","کاروبار","لنک کو انسٹاگرام کے پیغام میں یا اپنی اسٹوری کے لنک اسٹیکر میں پیسٹ کریں۔"],"vi":["Rotabo kết nối mọi người với nhau. Rotabo không cung cấp các dịch vụ được giới thiệu trong bài đăng và không thu hoa hồng từ các thỏa thuận giữa người dùng.","Cho cá nhân","Doanh nghiệp","Dán liên kết vào tin nhắn Instagram hoặc vào nhãn dán liên kết trong tin của bạn."],"zh":["Rotabo 帮助人们取得联系。平台不提供帖子中介绍的服务，也不对用户之间达成的约定收取佣金。","个人","企业","将链接粘贴到 Instagram 私信中，或添加到快拍的链接贴纸中。"]}/* ROTABO_LABELS_END */;
  function applyCurrentLabels(code, dict) {
    var row = currentLabels[code];
    if (!row || !dict) return dict;
    return Object.assign({}, dict, {
      footer: Object.assign({}, dict.footer, { legal: row[0] }),
      nav: Object.assign({}, dict.nav, { personal: row[1], business: row[2] }),
      share: Object.assign({}, dict.share, { instagram_hint: row[3] })
    });
  }

  // Every locale that exists under /locales. Kept in step with that
  // directory by scripts/check-locales.mjs, which fails if they disagree --
  // a list like this drifts silently otherwise, and the failure is invisible
  // (a visitor is simply served English and nobody hears about it).
  var CODES = [
    "en","it","ro","es","fr","de","pt","zh","ar","ja","ko","ru","ms","hi","sw",
    "vi","th","id","tr","bn","ur","bg","cs","hr","da","et","fi","el","ga","lv",
    "lt","hu","mt","nl","pl","sk","sl","sv"
  ];

  // The flag images are the ones used by the existing Rotabo language menu.
  // Use the PNG for display so every operating system shows the same flag.
  var LABELS = {
    en: ["English", "gb"],
    it: ["Italiano", "it"],
    ro: ["Română", "ro"],
    es: ["Español", "es"],
    fr: ["Français", "fr"],
    de: ["Deutsch", "de"],
    pt: ["Português", "pt"],
    zh: ["中文", "cn"],
    ar: ["العربية", "sa"],
    ja: ["日本語", "jp"],
    ko: ["한국어", "kr"],
    ru: ["Русский", "ru"],
    ms: ["Bahasa Melayu", "my"],
    hi: ["हिन्दी", "in"],
    sw: ["Kiswahili", "ke"],
    vi: ["Tiếng Việt", "vn"],
    th: ["ไทย", "th"],
    id: ["Bahasa Indonesia", "id"],
    tr: ["Türkçe", "tr"],
    bn: ["বাংলা", "bd"],
    ur: ["اردو", "pk"],
    bg: ["Български", "bg"],
    cs: ["Čeština", "cz"],
    hr: ["Hrvatski", "hr"],
    da: ["Dansk", "dk"],
    et: ["Eesti", "ee"],
    fi: ["Suomi", "fi"],
    el: ["Ελληνικά", "gr"],
    ga: ["Gaeilge", "ie"],
    lv: ["Latviešu", "lv"],
    lt: ["Lietuvių", "lt"],
    hu: ["Magyar", "hu"],
    mt: ["Malti", "mt"],
    nl: ["Nederlands", "nl"],
    pl: ["Polski", "pl"],
    sk: ["Slovenčina", "sk"],
    sl: ["Slovenščina", "si"],
    sv: ["Svenska", "se"]
  };
  var catalog = CODES.map(function (code) {
    var info = LABELS[code];
    var iso = info[1].toUpperCase();
    return {
      code: code,
      name: info[0],
      flag: String.fromCodePoint(127397 + iso.charCodeAt(0), 127397 + iso.charCodeAt(1)),
      flagPath: "/flags/" + info[1] + ".png",
      dir: code === "ar" || code === "ur" ? "rtl" : "ltr"
    };
  });


  // Country -> its languages, the default first. Only languages the site
  // has. A country is absent when none of its own is here (Ukraine, Serbia,
  // Norway): its browser answers better than a neighbour's language would.
  var COUNTRY_LANGS = {
    CH: ["de","fr","it"], LI: ["de"], DE: ["de"], AT: ["de"],
    LU: ["fr","de"], BE: ["nl","fr","de"], NL: ["nl"], FR: ["fr"], MC: ["fr"],
    IT: ["it"], SM: ["it"], VA: ["it"], ES: ["es"], AD: ["es","fr"], PT: ["pt"],
    GB: ["en"], IE: ["en","ga"], MT: ["mt","en"], GI: ["en","es"],
    IM: ["en"], JE: ["en"], GG: ["en"],
    RO: ["ro"], MD: ["ro","ru"], BG: ["bg"], GR: ["el"], CY: ["el","tr"],
    HR: ["hr"], BA: ["hr"], SI: ["sl"], HU: ["hu"], CZ: ["cs"], SK: ["sk"],
    PL: ["pl"], LT: ["lt"], LV: ["lv"], EE: ["et"], FI: ["fi","sv"],
    AX: ["sv"], SE: ["sv"], DK: ["da"], FO: ["da"], GL: ["da"],
    RU: ["ru"], BY: ["ru"], KZ: ["ru"], KG: ["ru"], TR: ["tr"],

    US: ["en","es"], CA: ["en","fr"], AU: ["en"], NZ: ["en"],
    MX: ["es"], GT: ["es"], SV: ["es"], HN: ["es"], NI: ["es"], CR: ["es"],
    PA: ["es"], CU: ["es"], DO: ["es"], PR: ["es","en"], CO: ["es"],
    VE: ["es"], EC: ["es"], PE: ["es"], BO: ["es"], PY: ["es"], UY: ["es"],
    AR: ["es"], CL: ["es"], BR: ["pt"], SR: ["nl"], AW: ["nl"], CW: ["nl"],
    SX: ["nl","en"], BQ: ["nl"], BZ: ["en","es"], GY: ["en"], JM: ["en"],
    TT: ["en"], BB: ["en"], BS: ["en"], BM: ["en"], KY: ["en"], AG: ["en"],
    DM: ["en"], GD: ["en"], KN: ["en"], LC: ["en"], VC: ["en"], VG: ["en"],
    VI: ["en"], AI: ["en"], TC: ["en"], MS: ["en"], FK: ["en"],
    HT: ["fr"], GP: ["fr"], MQ: ["fr"], GF: ["fr"], BL: ["fr"], MF: ["fr"],
    PM: ["fr"], RE: ["fr"], YT: ["fr"], NC: ["fr"], PF: ["fr"], WF: ["fr"],

    SA: ["ar"], AE: ["ar","en"], QA: ["ar"], KW: ["ar"], BH: ["ar"],
    OM: ["ar"], YE: ["ar"], IQ: ["ar"], JO: ["ar"], LB: ["ar","fr"],
    SY: ["ar"], PS: ["ar"], EG: ["ar"], LY: ["ar"], TN: ["ar","fr"],
    DZ: ["ar","fr"], MA: ["ar","fr"], MR: ["ar","fr"], SD: ["ar"],
    TD: ["fr","ar"], DJ: ["fr","ar"], KM: ["fr","ar"],

    CN: ["zh"], TW: ["zh"], HK: ["zh","en"], MO: ["zh","pt"], JP: ["ja"],
    KR: ["ko"], KP: ["ko"], VN: ["vi"], TH: ["th"], ID: ["id"],
    MY: ["ms","en","zh"], BN: ["ms","en"], SG: ["en","zh","ms"],
    PH: ["en"], IN: ["hi","en","bn","ur"], BD: ["bn"], PK: ["ur","en"],
    TL: ["pt"], PG: ["en"], FJ: ["en","hi"], GU: ["en"], SB: ["en"],
    VU: ["en","fr"],

    KE: ["sw","en"], TZ: ["sw","en"], UG: ["en","sw"], RW: ["en","fr","sw"],
    BI: ["fr","sw"], CD: ["fr","sw"], CG: ["fr"], CF: ["fr"], CM: ["fr","en"],
    GA: ["fr"], GN: ["fr"], CI: ["fr"], SN: ["fr"], ML: ["fr"], NE: ["fr"],
    BF: ["fr"], BJ: ["fr"], TG: ["fr"], MG: ["fr"], SC: ["en","fr"],
    MU: ["en","fr"], GQ: ["es","fr","pt"], AO: ["pt"], MZ: ["pt"],
    CV: ["pt"], GW: ["pt"], ST: ["pt"], NG: ["en"], GH: ["en"], SL: ["en"],
    LR: ["en"], GM: ["en"], ZA: ["en"], ZW: ["en"], ZM: ["en"], MW: ["en"],
    BW: ["en"], NA: ["en"], LS: ["en"], SZ: ["en"], SS: ["en"]
  };

  // Only the two-letter country is read and kept. The key is shared with
  // fx.js and the visit counter; an empty previous result can be retried.
  var GEO_KEY = "rotabo_geo";
  var WAIT = 1500;
  var country = null;
  var explicitChoice = null;

  function knownCountry() {
    if (country !== null) return country;
    try {
      var cached = global.sessionStorage.getItem(GEO_KEY);
      if (/^[A-Z]{2}$/.test(cached)) country = cached;
    } catch (e) {}
    return country;
  }

  var waiting = [];
  var asking = false;
  var released = false;
  var observers = [];

  function settle() {
    released = true;
    var run = waiting;
    waiting = [];
    for (var i = 0; i < run.length; i++) {
      try { run[i](); } catch (e) { if (global.console) console.error(e); }
    }
  }

  function ask() {
    if (asking) return;
    asking = true;
    var timer = setTimeout(settle, WAIT);
    Promise.resolve()
      .then(function () {
        return global.fetch("/cdn-cgi/trace", { cache: "no-store", credentials: "omit" });
      })
      .then(function (res) { return res.ok ? res.text() : ""; })
      .then(function (txt) {
        var m = /(?:^|\n)loc=([A-Z]{2})(?:\r?\n|$)/.exec(txt || "");
        if (m) {
          country = m[1];
          try { global.sessionStorage.setItem(GEO_KEY, country); } catch (e) {}
        }
      })
      .catch(function () { /* the browser answers instead */ })
      .then(function () {
        clearTimeout(timer);
        settle();
        notify();
      });
  }

  function fromCountry(supported) {
    var langs = COUNTRY_LANGS[knownCountry() || ""];
    if (!langs) return null;
    langs = langs.filter(function (c) { return supported.indexOf(c) !== -1; });
    return langs.length ? (fromBrowser(langs) || langs[0]) : null;
  }

  function saved() {
    if (explicitChoice) return explicitChoice;
    try {
      var code = global.localStorage.getItem(STORAGE_KEY);
      return CODES.indexOf(code) === -1 ? null : code;
    } catch (e) { return null; }
  }

  // Region subtags are dropped before matching: the site carries one Chinese
  // and one Portuguese, so pt-BR has to find "pt" and zh-TW has to find "zh"
  // or they find nothing at all.
  function fromBrowser(supported) {
    var tags = [];
    try {
      if (global.navigator && global.navigator.languages) tags = tags.concat(global.navigator.languages);
      if (global.navigator && global.navigator.language) tags.push(global.navigator.language);
    } catch (e) { /* no navigator: fall through to English */ }
    for (var i = 0; i < tags.length; i++) {
      var base = String(tags[i] || "").toLowerCase().split("-")[0];
      if (supported.indexOf(base) !== -1) return base;
    }
    return null;
  }

  // /fr/, /fr/business.html: a copy of the page written in that language by
  // scripts/build-languages.mjs, so a search engine finds every language at
  // an address of its own. The address is the language there, before any
  // saved choice or country: somebody who followed a French search result
  // reads French. English is the site root.
  // A host that drops ".html" (/fr/business) is the same page.
  var PAGES = ["", "index", "business", "crypto", "afise"];
  function pageOf(name) {
    var bare = String(name || "").replace(/\.html$/, "");
    return PAGES.indexOf(bare) === -1 ? null : bare;
  }
  var pathLang = (function () {
    try {
      var m = /^\/([a-z]{2})\/([^\/]*)$/.exec(global.location.pathname || "");
      return m && m[1] !== "en" && CODES.indexOf(m[1]) !== -1 && pageOf(m[2]) !== null ? m[1] : null;
    } catch (e) { return null; }
  })();

  // The address of the page being read, in another language: /fr/crypto.html
  // in Japanese is /ja/crypto.html, in English /crypto.html.
  function pathFor(code) {
    var name = (global.location.pathname || "/").split("/").pop();
    var page = pageOf(name);
    if (page === null) return null;
    if (page === "index") name = "";
    return (code === "en" ? "/" : "/" + code + "/") + name;
  }

  function preferred(supported) {
    var list = (supported && supported.length) ? supported : CODES;
    if (pathLang && list.indexOf(pathLang) !== -1) return pathLang;
    var pick = saved();
    if (pick && list.indexOf(pick) !== -1) return pick;
    return fromCountry(list) || fromBrowser(list) || "en";
  }

  // Old callers get exactly one callback, even if the lookup arrives late.
  function ready(fn) {
    if (pathLang || released || saved() || knownCountry() !== null || !global.fetch) { fn(); return; }
    waiting.push(fn);
    ask();
  }

  function deliver(observer) {
    var code = preferred(observer.supported);
    if (observer.active && observer.last !== code) {
      observer.last = code;
      observer.callback(code);
    }
  }

  function notify() {
    observers.slice().forEach(function (observer) {
      try { deliver(observer); } catch (e) { if (global.console) global.console.error(e); }
    });
  }

  // Live pages receive an initial decision, a manual selection, or a late
  // country result if it actually changes the language being displayed.
  function observe(callback, supported) {
    var observer = { callback: callback, supported: supported, active: true, last: null };
    observers.push(observer);
    ready(function () { deliver(observer); });
    return function () {
      observer.active = false;
      observers = observers.filter(function (item) { return item !== observer; });
    };
  }

  function select(code) {
    if (CODES.indexOf(code) === -1) return false;
    explicitChoice = code;
    try { global.localStorage.setItem(STORAGE_KEY, code); } catch (e) {}
    // On a page written in one language, another language is another page:
    // the markup there is already translated, so it is loaded rather than
    // repainted over.
    if (pathLang && code !== pathLang) {
      var target = pathFor(code);
      if (target) {
        global.location.replace(target + (global.location.search || "") + (global.location.hash || ""));
        return true;
      }
    }
    notify();
    return true;
  }

  if (global.addEventListener) {
    global.addEventListener("storage", function (event) {
      if (event.key === STORAGE_KEY || event.key === null) {
        explicitChoice = null;
        ready(notify);
      }
    });
  }

  global.RotaboLang = {
    CODES: CODES,
    STORAGE_KEY: STORAGE_KEY,
    catalog: catalog,
    applyCurrentLabels: applyCurrentLabels,
    preferred: preferred,
    pathLang: pathLang,
    pathFor: pathFor,
    ready: ready,
    observe: observe,
    select: select
  };
})(window);

