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

  function preferred(supported) {
    var list = (supported && supported.length) ? supported : CODES;
    var pick = saved();
    if (pick && list.indexOf(pick) !== -1) return pick;
    return fromCountry(list) || fromBrowser(list) || "en";
  }

  // Old callers get exactly one callback, even if the lookup arrives late.
  function ready(fn) {
    if (released || saved() || knownCountry() !== null || !global.fetch) { fn(); return; }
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
    preferred: preferred,
    ready: ready,
    observe: observe,
    select: select
  };
})(window);

