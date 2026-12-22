#!/usr/bin/env node
/*
 * The contract address, everywhere a machine reads it.
 *
 *   node scripts/build-crypto.mjs           writes them from TOKEN.MINT
 *   node scripts/build-crypto.mjs --check   exits 1 if any is stale
 *
 * The page sets the address with JavaScript, which is right for the box the
 * reader copies from -- it is one string in one config block, and the three
 * states of the page turn on it. It is wrong for everyone else. Google will
 * render the script eventually and X never will: a link preview reads the
 * meta tags off the served HTML and nothing else, so the card for the page
 * whose whole purpose is publishing an address was showing everything about
 * the coin except the address.
 *
 * So the address is also written into the markup, into three descriptions,
 * into the JSON-LD, into the chart and explorer links and into the share links --
 * and because a string copied ten times is a string that goes stale in nine
 * of them, none of those are edited by hand. They are derived from
 * TOKEN.MINT, and --check fails the moment one of them disagrees.
 *
 * It handles the empty mint too, which is the state this page shipped in and
 * the state it would go back to for another launch: no address anywhere, and
 * the wording that says so rather than a stale one left behind.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fisier = join(root, "crypto.html");
const src = readFileSync(fisier, "utf8");

const m = /MINT:\s*'([^']*)'/.exec(src);
if (!m) {
  console.error("build-crypto: cannot find TOKEN.MINT in crypto.html.");
  process.exit(2);
}
const MINT = m[1];

/* Solana addresses are base58 and 32-44 characters; pump.fun's own end in
   "pump". A typo caught here is a typo that never reaches a reader. */
if (MINT && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(MINT)) {
  console.error(`build-crypto: TOKEN.MINT is not a base58 Solana address: ${MINT}`);
  process.exit(2);
}

const descPagina = MINT
  ? `The Rotabo token on Solana. Official contract address: ${MINT}. ` +
    `Launch information, market data and the public chain record.`
  : `The Rotabo token, launching on pump.fun on Solana. The official contract ` +
    `address and launch information are published on this page.`;

const descCard = MINT
  ? `Official contract address: ${MINT} — the Rotabo token, launched on ` +
    `pump.fun on Solana. Published here and nowhere else.`
  : `Launching on pump.fun. The official contract address is published here ` +
    `and nowhere else.`;

/* The whole "about" object, not just the address inside it: an earlier
   version spliced the two address lines in and out, and with no mint that
   left a comma with nothing after it -- invalid JSON, which Google throws
   away whole rather than reading the half that is still fine. */
const despre = MINT
  ? `"about": {
    "@type": "Thing",
    "name": "Rotabo",
    "alternateName": "Rotabo token",
    "url": "https://solscan.io/token/${MINT}",
    "identifier": {
      "@type": "PropertyValue",
      "propertyID": "Solana contract address",
      "value": "${MINT}"
    }
  }`
  : `"about": {
    "@type": "Thing",
    "name": "Rotabo",
    "alternateName": "Rotabo token"
  }`;

/* Where to buy: pump.fun, where the coin lives, and four places that trade
   the same pool. Each href carries the mint, on both pages. */
const CUMPARA = [
  ["pump.fun link", /href="https:\/\/pump\.fun\/coin\/[^"]*"/g, `href="https://pump.fun/coin/${MINT}"`],
  /* Jupiter dropped the /swap/SOL-<mint> form: it now opens SOL -> USDC and
     ignores the mint. The query form is the one that selects the coin. The
     pattern takes both, so a page still carrying the old link is rewritten. */
  ["Jupiter link", /href="https:\/\/jup\.ag\/swap[^"]*"/g,
   `href="https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&amp;buy=${MINT}"`],
  ["GMGN link", /href="https:\/\/gmgn\.ai\/sol\/token\/[^"]*"/g, `href="https://gmgn.ai/sol/token/${MINT}"`],
  ["BullX link", /href="https:\/\/neo\.bullx\.io\/terminal\?chainId=1399811149&amp;address=[^"]*"/g,
   `href="https://neo.bullx.io/terminal?chainId=1399811149&amp;address=${MINT}"`],
  ["OKX link", /href="https:\/\/web3\.okx\.com\/token\/solana\/[^"]*"(?! data-okx)/g, `href="https://web3.okx.com/token/solana/${MINT}"`],
];

/* Each rule is [what it is, the pattern, what it should be]. A pattern that
   does not match exactly once is a page that changed shape under this script,
   which is an error rather than something to guess around. */
const REGULI = [
  ["meta description",
   /<meta name="description" content="[^"]*">/g,
   `<meta name="description" content="${descPagina}">`],
  ["og:description",
   /<meta property="og:description" content="[^"]*">/g,
   `<meta property="og:description" content="${descCard}">`],
  ["twitter:description",
   /<meta name="twitter:description" content="[^"]*">/g,
   `<meta name="twitter:description" content="${descCard}">`],
  ["JSON-LD about",
   /"about": \{[\s\S]*?\n  \}/g,
   despre],
  ["addrV",
   /<div class="v" id="addrV">[^<]*<\/div>/g,
   `<div class="v" id="addrV">${MINT}</div>`],
  /* Each chart or explorer link includes the mint in a
     URL shape somebody else decided, which is exactly the kind of string
     that gets copied once and then goes stale. The block is hidden without
     a mint: before a coin exists there is nothing on the other end. */
  ["DexScreener link",
   /href="https:\/\/dexscreener\.com\/solana\/(?!az3gutncd5ndjwaiechc4c7umqd2cekacojj6u3x6zdf)[^"]*"/g,
   `href="https://dexscreener.com/solana/${MINT}"`],
  ["GeckoTerminal link",
   /href="https:\/\/www\.geckoterminal\.com\/solana\/(?:tokens|pools)\/[^"]*"/g,
   `href="https://www.geckoterminal.com/solana/${MINT === '8EdzHKSEGTp4cex8sTX55rGhVBiEoWWeih24VyeRpump' ? 'pools/B4a1Pxgij6vMqVVjfvW9K4m7R1FVPTGywpGrQjLgn8BZ?embed=1' : 'tokens/' + MINT}"`],
  ["CoinMarketCap link",
   /href="https:\/\/dex\.coinmarketcap\.com\/token\/solana\/[^"]*"/g,
   `href="https://dex.coinmarketcap.com/token/solana/${MINT}/"`],
  ["Solscan link",
   /href="https:\/\/solscan\.io\/token\/[^"]*"/g,
   `href="https://solscan.io/token/${MINT}"`],
  ["the block itself",
   /<div class="mkt" id="mkt"[^>]*>/g,
   `<div class="mkt" id="mkt"${MINT ? "" : " hidden"}>`],  /* The violet stage reads the mint off its own attribute, for the live
     numbers from DexScreener. */
  ["stage data-mint",
   /<div class="hero cs-stage cs-hero" data-mint="[^"]*">/g,
   `<div class="hero cs-stage cs-hero" data-mint="${MINT}">`],
];

REGULI.push(...CUMPARA,
  ["the buy block", /<div class="buy" id="buy"[^>]*>/g, `<div class="buy" id="buy"${MINT ? "" : " hidden"}>`]);

/* The share row: X, Telegram, WhatsApp and Threads put the address in the
   text they post, exactly as the script's share sheet does -- " Contract:"
   and the mint after the sentence, and nothing after it when there is no
   mint. Four links, one rule; Reddit's title carries no address. */
REGULI.push(["share-link text (x4)",
  /Rotabo%20has%20a%20token%20on%20Solana\.(?:%20Contract%3A%20[1-9A-HJ-NP-Za-km-z]*)?/g,
  `Rotabo%20has%20a%20token%20on%20Solana.${MINT ? `%20Contract%3A%20${MINT}` : ""}`,
  4]);

let out = src;
let rele = 0;
for (const [nume, tipar, cum, cate = 1] of REGULI) {
  const gasite = src.match(tipar);
  if (!gasite || gasite.length !== cate) {
    console.error(`build-crypto: expected exactly ${cate} ${nume} in crypto.html, found ${gasite ? gasite.length : 0}.`);
    process.exit(2);
  }
  const inainte = out;
  out = out.replace(tipar, cum);
  if (out !== inainte) rele++;
}

/* The JSON-LD has to parse. It is the one thing on this page a person never
   sees, so a broken one stays broken until somebody checks a search result. */
const ld = /<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/.exec(out);
if (!ld) {
  console.error("build-crypto: no JSON-LD block in crypto.html.");
  process.exit(2);
}
try { JSON.parse(ld[1]); }
catch (e) {
  console.error(`build-crypto: the JSON-LD would not parse — ${e.message}`);
  process.exit(2);
}

/* The front page carries the token too, between two markers in index.html:
   the same address, the two links that carry it, and the attribute the live
   numbers are read with. Everything inside the markers that names the mint is
   rewritten from TOKEN.MINT, so the front page cannot publish a stale one.
   With no mint the stage is still written, empty, and crypto-stage.js hides
   it: there is nothing on the front page to point at before a coin exists. */
const fisierAcasa = join(root, "index.html");
const acasa = readFileSync(fisierAcasa, "utf8");
const scena = /<!-- CRYPTO_STAGE_START[\s\S]*?<!-- CRYPTO_STAGE_END -->/g;
const blocuri = acasa.match(scena);
if (!blocuri || blocuri.length !== 1) {
  console.error(`build-crypto: expected exactly 1 crypto stage in index.html, found ${blocuri ? blocuri.length : 0}.`);
  process.exit(2);
}
const REGULI_ACASA = [
  ["data-mint", /(<section class="cs-stage cs-home"[^>]*\sdata-mint=")[^"]*(")/g, `$1${MINT}$2`],
  ["the address", /(<code class="cs-mint"[^>]*>)[^<]*(<\/code>)/g, `$1${MINT}$2`],
  ["DexScreener link", /href="https:\/\/dexscreener\.com\/solana\/(?!az3gutncd5ndjwaiechc4c7umqd2cekacojj6u3x6zdf)[^"]*"/g, `href="https://dexscreener.com/solana/${MINT}"`],
  ["Solscan link", /href="https:\/\/solscan\.io\/token\/[^"]*"/g, `href="https://solscan.io/token/${MINT}"`],  ...CUMPARA,
];
let bloc = blocuri[0];
for (const [nume, tipar, cum] of REGULI_ACASA) {
  const gasite = bloc.match(tipar);
  if (!gasite || gasite.length !== 1) {
    console.error(`build-crypto: expected exactly 1 ${nume} in the index.html crypto stage, found ${gasite ? gasite.length : 0}.`);
    process.exit(2);
  }
  bloc = bloc.replace(tipar, cum);
}
const acasaNou = acasa.replace(scena, () => bloc);

if (out === src && acasaNou === acasa) {
  console.log(`crypto.html and the index.html stage are up to date${MINT ? ` with ${MINT}` : " (no mint yet)"}.`);
  process.exit(0);
}
if (process.argv.includes("--check")) {
  console.error(`STALE — ${out !== src ? `crypto.html (${rele} place(s))` : ""}` +
                `${out !== src && acasaNou !== acasa ? " and " : ""}` +
                `${acasaNou !== acasa ? "the index.html crypto stage" : ""} do not match TOKEN.MINT. ` +
                `Run: node scripts/build-crypto.mjs`);
  process.exit(1);
}
if (out !== src) writeFileSync(fisier, out);
if (acasaNou !== acasa) writeFileSync(fisierAcasa, acasaNou);
console.log(`Rewritten from ${MINT || "no mint"}: ${out !== src ? `crypto.html (${rele} place(s))` : ""}` +
            `${acasaNou !== acasa ? " index.html crypto stage" : ""}.`);
