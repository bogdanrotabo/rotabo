#!/usr/bin/env node
/*
 * CACHE_VERSION, computed from what the service worker actually precaches.
 *
 *   node scripts/build-sw.mjs           writes the version into service-worker.js
 *   node scripts/build-sw.mjs --check   exits 1 if it is stale
 *
 * It was a number someone had to remember to raise. Nobody did: locales/*.json
 * gained keys across many deploys while the version stayed at v207, so every
 * returning visitor kept being served the dictionaries from before -- the site
 * switched language correctly and the one new string on the page did not,
 * because the key was missing from the copy in their cache and the code leaves
 * a string alone rather than blank it.
 *
 * A hash of the precached files cannot be forgotten: change one of them and
 * the version changes with it.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fisier = join(root, "service-worker.js");
const src = readFileSync(fisier, "utf8");

/* The list is read out of the worker itself rather than kept in step by hand,
   so a URL added there is hashed here without a second edit. */
const lista = /const PRECACHE_URLS = \[([\s\S]*?)\]\s*\.concat/.exec(src);
const coduri = /const LOCALE_CODES = \[([\s\S]*?)\];/.exec(src);
if (!lista || !coduri) {
  console.error("build-sw: cannot find PRECACHE_URLS or LOCALE_CODES in service-worker.js.");
  process.exit(2);
}
const urls = [...lista[1].matchAll(/"([^"]+)"/g)].map(m => m[1])
  .concat([...coduri[1].matchAll(/"([^"]+)"/g)].map(m => `/locales/${m[1]}.json`));

/* The pages name each script and stylesheet with a hash of its content
   (/bands.js?v=1a2b3c4d), so a page never runs with last deploy's copy: a
   changed file is a new address, which no cache has ever seen. Stamped here,
   before the pages themselves are hashed below. */
const activ = new Map(urls.filter(u => /^\/[\w-]+\.(js|css)$/.test(u)).map(u => [u,
  createHash("sha256").update(readFileSync(join(root, u.slice(1)), "utf8").replaceAll(String.fromCharCode(13), ""))
    .digest("hex").slice(0, 8)]));
const nestampilate = [];
for (const u of urls.filter(u => u.endsWith(".html"))) {
  const p = join(root, u.slice(1));
  if (!existsSync(p)) continue;
  const inainte = readFileSync(p, "utf8");
  const dupa = inainte.replace(/((?:src|href)=")(\/[\w-]+\.(?:js|css))(?:\?v=[0-9a-f]*)?(")/g,
    (tot, a, cale, z) => activ.has(cale) ? `${a}${cale}?v=${activ.get(cale)}${z}` : tot);
  if (dupa === inainte) continue;
  nestampilate.push(u);
  if (!process.argv.includes("--check")) writeFileSync(p, dupa);
}
if (nestampilate.length && process.argv.includes("--check")) {
  console.error("build-sw: stale ?v= in " + nestampilate.join(", ") + ". Run: node scripts/build-sw.mjs");
  process.exit(1);
}

const h = createHash("sha256");
const lipsa = [];
for (const u of urls.sort()) {
  const rel = u === "/" ? "index.html" : u.replace(/^\//, "");
  const p = join(root, rel);
  if (!existsSync(p)) { lipsa.push(u); continue; }
  h.update(u); h.update(readFileSync(p));
}
/* A precached URL with no file behind it is a 404 the worker will keep
   retrying on every install, so it is an error, not a warning. */
if (lipsa.length) {
  console.error("build-sw: precached but not on disk — " + lipsa.join(", "));
  process.exit(2);
}
// The worker itself is not in its own list, but a change to its logic must
// also reach visitors holding an old copy.
h.update(src.replace(/const CACHE_VERSION = "[^"]*";/, ""));

const versiune = "v" + h.digest("hex").slice(0, 10);
const out = src.replace(/const CACHE_VERSION = "[^"]*";/,
                        `const CACHE_VERSION = "${versiune}";`);
if (out === src) { console.log(`service-worker.js is up to date: ${versiune}.`); process.exit(0); }
if (process.argv.includes("--check")) {
  console.error(`service-worker.js is STALE — CACHE_VERSION should be ${versiune}. ` +
                `Run: node scripts/build-sw.mjs`);
  process.exit(1);
}
writeFileSync(fisier, out);
console.log(`service-worker.js: CACHE_VERSION = ${versiune} (${urls.length} precached files).`);
