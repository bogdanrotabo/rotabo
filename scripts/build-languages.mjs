#!/usr/bin/env node
/*
 * Every language at an address of its own.
 *
 *   node scripts/build-languages.mjs           writes /<code>/*.html and sitemap.xml
 *   node scripts/build-languages.mjs --check   exits 1 if any of them is stale
 *
 * The site carries 38 dictionaries, but until 2026-12-13 they were applied
 * only in the browser, on one address per page, under a canonical that named
 * that one address. A search engine saw one English page each time, and none
 * of the 37 translations was findable in its own language.
 *
 * This writes the four public pages -- the home page, business, crypto and
 * the posters -- into each language other than English:
 *
 *   /fr/  /fr/business.html  /fr/crypto.html  /fr/afise.html   ... x 37
 *
 * Each copy is the page with the dictionary already applied, exactly as the
 * browser would apply it (data-i18n as text, data-i18n-html as markup,
 * data-i18n-placeholder), the marketplace's first paint drawn in that
 * language, its own title, description, canonical and og:url, and links to
 * the other public pages kept in the language. English stays at the root,
 * which is also where every language falls back to (x-default).
 *
 * The hreflang list is in sitemap.xml only -- every address with all its
 * alternates -- so the root pages are not touched and build-business.mjs and
 * build-sw.mjs keep owning them.
 *
 * Order, after changing a page, a script or a dictionary:
 *   node scripts/build-market.mjs
 *   node scripts/build-business.mjs
 *   node scripts/build-sw.mjs
 *   node scripts/build-languages.mjs
 * The copies are made from the root pages as they are on disk, ?v= stamps
 * included, so this one runs last. Never edit a copy under /<code>/.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import market from "../market.js";
import partnerLabels from "../collaborateurs/navigation.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://rotabo.app";
const CHECK = process.argv.includes("--check");
const read = (f) => readFileSync(join(root, f), "utf8");

// The same order as lang.js. English is the root and has no copy.
const CODES = [...read("lang.js").match(/var CODES = \[([\s\S]*?)\];/)[1].matchAll(/"([a-z]{2})"/g)].map((m) => m[1]);
const onDisk = readdirSync(join(root, "locales")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
if ([...CODES].sort().join() !== onDisk.join()) {
  console.error("build-languages: lang.js CODES and /locales disagree.");
  process.exit(2);
}
const RTL = ["ar", "ur"];
// The contract address, read from crypto.html so a new mint reaches every language.
const CRYPTO_MINT = read("crypto.html").match(/MINT:\s*'([^']*)'/)[1];

// The marketplace's fallback wording, as build-market.mjs gives it.
const english = JSON.parse(read("locales/en.json"));
const SECTIONS = ["neighbourhood", "categories", "nav", "works", "supporters", "hero", "footer",
  "lang_selector", "business", "ideas", "safety", "share", "company_form", "main_partner"];
const defaults = Object.fromEntries(SECTIONS.map((k) => [k, english[k]]));

// og:locale wants language_TERRITORY.
const OG = {
  en: "en_US", it: "it_IT", ro: "ro_RO", es: "es_ES", fr: "fr_FR", de: "de_DE", pt: "pt_PT",
  zh: "zh_CN", ar: "ar_AR", ja: "ja_JP", ko: "ko_KR", ru: "ru_RU", ms: "ms_MY", hi: "hi_IN",
  sw: "sw_KE", vi: "vi_VN", th: "th_TH", id: "id_ID", tr: "tr_TR", bn: "bn_BD", ur: "ur_PK",
  bg: "bg_BG", cs: "cs_CZ", hr: "hr_HR", da: "da_DK", et: "et_EE", fi: "fi_FI", el: "el_GR",
  ga: "ga_IE", lv: "lv_LV", lt: "lt_LT", hu: "hu_HU", mt: "mt_MT", nl: "nl_NL", pl: "pl_PL",
  sk: "sk_SK", sl: "sl_SI", sv: "sv_SE",
};

const PAGES = ["", "business.html", "crypto.html", "afise.html"];
const fileOf = (page) => page || "index.html";
const address = (code, page) => SITE + (code === "en" ? "/" : "/" + code + "/") + page;

const get = (obj, path) => path.split(".").reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => esc(s).replace(/"/g, "&quot;");
const plain = (s) => String(s).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

// business.html reads its own wording from dict.business, merged over the
// rest -- the same deep, copying merge as forThisSide() in index.html.
function forBusiness(dict) {
  if (!dict.business) return dict;
  const out = { ...dict };
  (function deep(src, dst) {
    for (const k of Object.keys(src)) {
      const v = src[k];
      if (v && typeof v === "object" && !Array.isArray(v)) {
        dst[k] = { ...(dst[k] && typeof dst[k] === "object" ? dst[k] : {}) };
        deep(v, dst[k]);
      } else dst[k] = v;
    }
  })(dict.business, out);
  return out;
}

// Script, style and comment bodies are left as they are: what is written in
// them is code or notes, not the page, and the browser's querySelectorAll
// never reaches into them either.
function maskedRanges(s) {
  const ranges = [];
  const re = /<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi;
  let m;
  while ((m = re.exec(s))) ranges.push([m.index, m.index + m[0].length]);
  return ranges;
}
const inside = (ranges, i) => ranges.some(([a, b]) => i >= a && i < b);

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

// The end of the element whose opening tag ends at `from`: counts nested
// elements of the same name, outside scripts, styles and comments.
function closing(s, name, from, ranges) {
  const re = new RegExp(`<(/?)${name}\\b[^>]*>`, "gi");
  re.lastIndex = from;
  let depth = 1, m;
  while ((m = re.exec(s))) {
    if (inside(ranges, m.index)) continue;
    if (m[1]) { if (--depth === 0) return [m.index, m.index + m[0].length]; }
    else if (!m[0].endsWith("/>")) depth++;
  }
  throw Error(`unclosed <${name}> at ${from}`);
}

function translate(s, dict, page) {
  const ranges = maskedRanges(s);
  const tags = [];
  const re = /<([a-zA-Z][\w-]*)\b[^>]*\sdata-i18n(?:-html|-placeholder)?="[^"]+"[^>]*>/g;
  let m;
  while ((m = re.exec(s))) if (!inside(ranges, m.index)) tags.push({ start: m.index, end: m.index + m[0].length, tag: m[0], name: m[1].toLowerCase() });

  let missing = 0;
  // Last to first, so every earlier offset still holds; an element inside
  // another translated one is written and then replaced with its parent,
  // which is what the browser's textContent/innerHTML does too.
  for (const t of tags.reverse()) {
    let open = t.tag;
    const ph = /\sdata-i18n-placeholder="([^"]+)"/.exec(open);
    if (ph) {
      const v = get(dict, ph[1]);
      if (v === undefined) missing++;
      else open = /\splaceholder="[^"]*"/.test(open)
        ? open.replace(/(\splaceholder=")[^"]*(")/, (_, a, b) => a + escAttr(v) + b)
        : open.replace(/\s*\/?>$/, (end) => ` placeholder="${escAttr(v)}"${end}`);
    }
    const txt = /\sdata-i18n="([^"]+)"/.exec(open);
    const htm = /\sdata-i18n-html="([^"]+)"/.exec(open);
    if ((txt || htm) && !VOID.has(t.name)) {
      const v = get(dict, (htm || txt)[1]);
      const [cStart] = closing(s, t.name, t.end, ranges);
      if (v === undefined || typeof v === "object") { missing++; s = s.slice(0, t.start) + open + s.slice(t.end); continue; }
      s = s.slice(0, t.start) + open + (htm ? String(v) : esc(v)) + s.slice(cStart);
    } else {
      s = s.slice(0, t.start) + open + s.slice(t.end);
    }
  }
  return { s, missing, count: tags.length };
}

function setMeta(s, re, value) {
  return s.replace(re, (_, a, b) => a + escAttr(value) + b);
}

// Search and social previews for localised home pages. English lives in index.html.
const HOME_META = {
  ar: ["اطلب المساعدة أو قدّمها في حيّك | Rotabo", "تحتاج إلى مثقاب أو مساعدة في نقل الأثاث؟ انشر إعلانًا مجانيًا على Rotabo وتواصل مباشرة مع جيرانك لطلب المساعدة أو عرضها."],
  bg: ["Потърси или предложи помощ в квартала | Rotabo", "Търсиш бормашина назаем или помощ при преместване? Публикувай безплатна обява в Rotabo и се свържи директно с хора наблизо."],
  bn: ["এলাকায় সাহায্য চান বা সাহায্যের হাত বাড়ান | Rotabo", "ড্রিল ধার নিতে চান বা বাসা বদলাতে সাহায্য দরকার? Rotabo-তে বিনামূল্যে বিজ্ঞাপন দিন এবং সরাসরি প্রতিবেশীদের সঙ্গে কথা বলুন।"],
  cs: ["Najděte nebo nabídněte pomoc v okolí | Rotabo", "Potřebujete půjčit vrtačku nebo pomoct se stěhováním? Na Rotabo můžete zdarma podat inzerát a domluvit se přímo se sousedy."],
  da: ["Find eller tilbyd hjælp i dit nabolag | Rotabo", "Skal du låne en boremaskine eller bruge hjælp til at flytte? Opret et gratis opslag på Rotabo, og få direkte kontakt med dine naboer."],
  de: ["Nachbarschaftshilfe finden oder anbieten | Rotabo", "Eine Bohrmaschine ausleihen oder beim Umzug helfen? Auf Rotabo kannst du kostenlos inserieren und direkt Menschen in deiner Nähe kontaktieren."],
  el: ["Ζήτησε ή πρόσφερε βοήθεια στη γειτονιά σου | Rotabo", "Θέλεις να δανειστείς ένα τρυπάνι ή χρειάζεσαι βοήθεια στη μετακόμιση; Βάλε δωρεάν αγγελία στο Rotabo και μίλα απευθείας με τους γείτονές σου."],
  es: ["Busca u ofrece ayuda en tu barrio | Rotabo", "¿Necesitas un taladro prestado o ayuda con la mudanza? Publica un anuncio gratis en Rotabo y habla directamente con tus vecinos."],
  et: ["Küsi või paku abi oma kodukohas | Rotabo", "Kas soovid laenata trelli või vajad kolimisel abi? Lisa Rotabosse tasuta kuulutus ja võta otse ühendust oma naabritega."],
  fi: ["Pyydä tai tarjoa apua naapurustossasi | Rotabo", "Tarvitsetko porakonetta lainaksi tai apua muuttoon? Jätä maksuton ilmoitus Rotaboon ja sovi asioista suoraan naapurien kanssa."],
  fr: ["Trouver ou proposer de l’aide entre voisins | Rotabo", "Besoin d’une perceuse ou d’un coup de main pour déménager ? Publiez une annonce gratuite sur Rotabo et contactez directement vos voisins."],
  ga: ["Iarr nó tairg cabhair i do cheantar | Rotabo", "An bhfuil druil ar iasacht nó cabhair le bogadh tí uait? Cuir fógra saor in aisce ar Rotabo agus labhair go díreach le do chomharsana."],
  hi: ["अपने आस-पास मदद माँगें या मदद की पेशकश करें | Rotabo", "ड्रिल उधार चाहिए या घर बदलने में मदद चाहिए? Rotabo पर मुफ़्त विज्ञापन दें और अपने पड़ोसियों से सीधे संपर्क करें।"],
  hr: ["Zatraži ili ponudi pomoć u susjedstvu | Rotabo", "Trebaš posuditi bušilicu ili tražiš pomoć pri selidbi? Objavi besplatan oglas na platformi Rotabo i poveži se izravno sa susjedima."],
  hu: ["Kérj vagy ajánlj fel segítséget a környékeden | Rotabo", "Fúrót kérnél kölcsön, vagy segítség kell a költözéshez? Adj fel ingyenes hirdetést a Rotabón, és beszélj közvetlenül a szomszédaiddal."],
  id: ["Cari atau tawarkan bantuan di sekitar Anda | Rotabo", "Perlu meminjam bor atau butuh bantuan saat pindah rumah? Pasang iklan gratis di Rotabo dan hubungi tetangga Anda secara langsung."],
  it: ["Cerca o offri aiuto nel tuo quartiere | Rotabo", "Ti serve un trapano in prestito o una mano per il trasloco? Pubblica un annuncio gratuito su Rotabo e contatta direttamente i tuoi vicini."],
  ja: ["近所で助けを探す・手伝いを申し出る | Rotabo", "電動ドリルを借りたい、引っ越しを手伝ってほしい。Rotaboなら、頼みたいことや自分にできることを無料で投稿し、近所の人と直接やり取りできます。"],
  ko: ["우리 동네에서 도움을 주고받으세요 | Rotabo", "전동 드릴을 빌리거나 이삿짐 옮기는 데 도움이 필요하세요? Rotabo에 필요한 일이나 도울 수 있는 일을 무료로 올리고 이웃과 직접 연락하세요."],
  lt: ["Ieškokite arba siūlykite pagalbą kaimynystėje | Rotabo", "Norite pasiskolinti grąžtą ar reikia pagalbos kraustantis? Įkelkite nemokamą skelbimą į „Rotabo“ ir susisiekite tiesiogiai su kaimynais."],
  lv: ["Meklē vai piedāvā palīdzību tuvumā | Rotabo", "Vēlies aizņemties urbi vai vajag palīdzību pārvācoties? Ievieto bezmaksas sludinājumu platformā Rotabo un sazinies tieši ar kaimiņiem."],
  ms: ["Cari atau tawarkan bantuan di kejiranan anda | Rotabo", "Perlu meminjam gerudi atau mahu bantuan untuk berpindah rumah? Siarkan iklan percuma di Rotabo dan hubungi jiran anda secara langsung."],
  mt: ["Itlob jew offri l-għajnuna fl-inħawi tiegħek | Rotabo", "Trid tissellef trapan jew għandek bżonn l-għajnuna biex tiċċaqlaq għal dar oħra? Poġġi avviż b’xejn fuq Rotabo u kellem lill-ġirien direttament."],
  nl: ["Vraag of bied hulp aan in je buurt | Rotabo", "Wil je een boormachine lenen of heb je hulp nodig bij het verhuizen? Plaats gratis een oproep op Rotabo en neem rechtstreeks contact op met je buren."],
  pl: ["Znajdź lub zaoferuj pomoc w okolicy | Rotabo", "Chcesz pożyczyć wiertarkę lub potrzebujesz pomocy przy przeprowadzce? Dodaj bezpłatne ogłoszenie na Rotabo i skontaktuj się bezpośrednio z sąsiadami."],
  pt: ["Peça ou ofereça ajuda na sua zona | Rotabo", "Precisa de um berbequim emprestado ou de ajuda nas mudanças? Publique um anúncio gratuito no Rotabo e fale diretamente com os seus vizinhos."],
  ro: ["Caută sau oferă ajutor în cartierul tău | Rotabo", "Ai nevoie de o bormașină cu împrumut sau de ajutor la mutat? Publică gratuit un anunț pe Rotabo și vorbește direct cu oamenii din apropiere."],
  ru: ["Найдите или предложите помощь по соседству | Rotabo", "Хотите одолжить дрель или нужна помощь с переездом? Бесплатно разместите объявление на Rotabo и свяжитесь с соседями напрямую."],
  sk: ["Nájdite alebo ponúknite pomoc v okolí | Rotabo", "Chcete si požičať vŕtačku alebo potrebujete pomoc so sťahovaním? Pridajte bezplatný inzerát na Rotabo a dohodnite sa priamo so susedmi."],
  sl: ["Poiščite ali ponudite pomoč v svoji okolici | Rotabo", "Si želite izposoditi vrtalnik ali potrebujete pomoč pri selitvi? Na Rotabu brezplačno objavite oglas in se dogovorite neposredno s sosedi."],
  sv: ["Hitta eller erbjud hjälp i ditt område | Rotabo", "Behöver du låna en borrmaskin eller få hjälp med flytten? Lägg upp en gratis annons på Rotabo och ta direktkontakt med dina grannar."],
  sw: ["Omba au toa msaada katika eneo lako | Rotabo", "Unahitaji kuazima drili au kupata msaada wa kuhama nyumba? Weka tangazo bila malipo kwenye Rotabo na uwasiliane moja kwa moja na majirani zako."],
  th: ["ขอหรือเสนอความช่วยเหลือในละแวกบ้าน | Rotabo", "อยากยืมสว่านหรือต้องการคนช่วยย้ายบ้านไหม ลงประกาศฟรีบน Rotabo เพื่อบอกสิ่งที่คุณต้องการหรือสิ่งที่คุณช่วยได้ แล้วติดต่อเพื่อนบ้านโดยตรง"],
  tr: ["Mahallende yardım iste veya yardım teklif et | Rotabo", "Ödünç bir matkap mı arıyorsun, yoksa taşınırken yardıma mı ihtiyacın var? Rotabo’da ücretsiz ilan ver ve komşularınla doğrudan iletişime geç."],
  ur: ["اپنے محلے میں مدد مانگیں یا مدد کی پیشکش کریں | Rotabo", "ڈرل ادھار چاہیے یا گھر منتقل کرنے میں مدد درکار ہے؟ Rotabo پر مفت اشتہار دیں اور اپنے پڑوسیوں سے براہ راست رابطہ کریں۔"],
  vi: ["Tìm hoặc đề nghị giúp đỡ hàng xóm | Rotabo", "Bạn cần mượn máy khoan hay cần người phụ chuyển nhà? Đăng tin miễn phí trên Rotabo và liên hệ trực tiếp với những người sống gần bạn."],
  zh: ["在附近寻求帮助，或为邻居搭把手 | Rotabo", "想借一把电钻，或是搬家时需要人帮忙？在 Rotabo 免费发布需求或写下你能提供的帮助，直接联系附近的邻居。"],
};

function head(s, code, page, dict) {
  const dir = RTL.includes(code) ? "rtl" : "ltr";
  s = s.replace(/<html lang="en"/, `<html lang="${code}" dir="${dir}"`);

  let title, desc;
  if (page === "") {
    [title, desc] = HOME_META[code];
  } else if (page === "business.html") {
    title = "Rotabo — " + [dict.idea.tagline1, dict.idea.tagline2].join(" ");   // dict is already the business side
    desc = [dict.idea.tagline1, dict.idea.tagline2, dict.idea.tagline3].join(" ");
  } else if (page === "crypto.html") {
    const lede = plain(dict.crypto.lede);
    const first = lede.split(/(?<=[.!?])\s+|(?<=。)/)[0];
    title = "Rotabo Community Token — " + (first.length < 24 ? lede : first);
    desc = plain(dict.crypto.k_addr) + ": " + CRYPTO_MINT + " — " + lede;
  } else {
    title = plain(dict.posters.title) + " — rotabo.app";
    desc = plain(dict.posters.lead);
  }
  s = s.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  s = setMeta(s, /(<meta name="description" content=")[^"]*(")/, desc);
  s = setMeta(s, /(<meta property="og:title" content=")[^"]*(")/, title);
  s = setMeta(s, /(<meta property="og:description" content=")[^"]*(")/, desc);
  s = setMeta(s, /(<meta name="twitter:title" content=")[^"]*(")/, title);
  s = setMeta(s, /(<meta name="twitter:description" content=")[^"]*(")/, desc);
  s = setMeta(s, /(<meta property="og:locale" content=")[^"]*(")/, OG[code]);
  s = setMeta(s, /(<meta property="og:url" content=")[^"]*(")/, address(code, page));
  s = setMeta(s, /(<link rel="canonical" href=")[^"]*(")/, address(code, page));
  if (!s.includes(`<link rel="canonical" href="${address(code, page)}">`)) throw Error(`${code}/${fileOf(page)}: no canonical to set`);
  return s;
}

// Links between the public pages stay in the language being read.
function relink(s, code) {
  const ranges = maskedRanges(s);
  // The share row offers the address of the page being read.
  s = s.replace(/(\sdata-share-url=")https:\/\/rotabo\.app\/(index\.html|business\.html|crypto\.html|afise\.html|)(")/g,
    (all, a, page, z, offset) => inside(ranges, offset) ? all : `${a}${SITE}/${code}/${page === "index.html" ? "" : page}${z}`);
  return s.replace(/(\shref=")(?:https:\/\/rotabo\.app)?\/(index\.html|business\.html|crypto\.html|afise\.html|)([?#][^"]*)?(")/g,
    (all, a, page, rest, z, offset) => inside(ranges, offset) ? all
      : `${a}/${code}/${page === "index.html" ? "" : page}${rest || ""}${z}`);
}

const BANNER = (code, file) =>
  `<!-- GENERATED FILE. Do not edit.\n     /${code}/${file} is ${file} in this language, written by scripts/build-languages.mjs.\n     Change ${file} or locales/${code}.json, then run: node scripts/build-languages.mjs -->`;

const outputs = new Map();
const report = [];
for (const code of CODES) {
  if (code === "en") continue;
  const base = JSON.parse(read(`locales/${code}.json`));
  for (const page of PAGES) {
    const file = fileOf(page);
    const business = page === "business.html";
    const dict = business ? forBusiness(base) : base;
    let s = read(file);
    s = s.replace(/^<!DOCTYPE html>\n(?:<!-- GENERATED FILE[\s\S]*?-->\n)?/i, (d) => "<!DOCTYPE html>\n" + BANNER(code, file) + "\n");
    if (page === "" || business) {
      s = s.replace(/<!-- NB_HOME_START -->[\s\S]*?<!-- NB_HOME_END -->/, () =>
        "<!-- NB_HOME_START -->" + market.build(market.stateFor("", "", business), base, defaults) + "<!-- NB_HOME_END -->");
    }
    const t = translate(s, dict, file);
    s = relink(head(t.s, code, page, dict), code);
    if (!page) {
      if (!partnerLabels[code]) throw new Error("Missing partner label for " + code);
      s = s.replace('<span>Official partners</span>', '<span>' + partnerLabels[code] + '</span>');
    }
    outputs.set(`${code}/${file}`, s);
    if (t.missing) report.push(`${code}/${file}: ${t.missing} of ${t.count} keys not in locales/${code}.json, left in English`);
  }
}

// The sitemap: every public address with all its alternates, then the pages
// that exist in one language only, as they were.
const old = read("sitemap.xml");
const keep = [...old.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)]
  .filter((m) => !PAGES.some((p) => m[1] === address("en", p)) && !/^https:\/\/rotabo\.app\/[a-z]{2}\//.test(m[1]))
  .map((m) => `  <url>\n    <loc>${m[1]}</loc>${m[2].replace(/\s*<xhtml:link[^>]*>/g, "").replace(/\s+$/, "")}\n  </url>`);
const meta = Object.fromEntries([...old.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)]
  .map((m) => [m[1], m[2].replace(/\s*<xhtml:link[^>]*>/g, "").replace(/\s+$/, "")]));
const entries = [];
for (const page of PAGES) {
  const alternates = CODES.map((c) => `\n    <xhtml:link rel="alternate" hreflang="${c}" href="${address(c, page)}"/>`).join("")
    + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${address("en", page)}"/>`;
  for (const code of CODES) {
    const extra = meta[address("en", page)] || "";
    entries.push(`  <url>\n    <loc>${address(code, page)}</loc>${extra}${alternates}\n  </url>`);
  }
}
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n'
  + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
  + entries.concat(keep).join("\n") + "\n</urlset>\n";
outputs.set("sitemap.xml", sitemap);

const stale = [];
for (const [path, s] of outputs) {
  const full = join(root, path);
  const now = existsSync(full) ? readFileSync(full, "utf8") : null;
  if (now === s) continue;
  stale.push(path);
  if (!CHECK) { mkdirSync(dirname(full), { recursive: true }); writeFileSync(full, s); }
}
for (const r of report) console.log("build-languages: " + r);
if (CHECK && stale.length) {
  console.error(`build-languages: ${stale.length} file(s) stale, e.g. ${stale.slice(0, 3).join(", ")}. Run: node scripts/build-languages.mjs`);
  process.exit(1);
}
console.log(`build-languages: ${CODES.length - 1} languages x ${PAGES.length} pages, sitemap with ${entries.length + keep.length} addresses${stale.length && !CHECK ? `, ${stale.length} written` : ""}.`);
