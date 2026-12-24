#!/usr/bin/env node
// Guard the requested light panels and genuine, unfiltered brand assets.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
const root = new URL('../', import.meta.url);
for (const page of ['index.html', 'business.html']) {
  const html = readFileSync(new URL(page, root), 'utf8');
  const cards = html.match(/<div class="mp-brands" id="mainPartnerBrands">([\s\S]*?)<\/div>/)?.[1];
  assert(cards, `${page}: family panels present`);
  const brands = [['gift', 'gift.ceo', 'gift-mark.svg'], ['topten', 'topten.one', 'topten-mark.svg'], ['tanlas', 'tanlas.ch', 'tanlas-mark.svg'], ['selfies', 'selfies.lol', 'selfies-mark.png'], ['kissmyass', 'kissmyass.online', 'kissmyass.png']];
  for (const [name, domain, asset] of brands) {
    assert(cards.includes(`class="mp-brand mp-${name}" href="https://${domain}"`), `${page}: preserved ${domain} link`);
    assert(cards.includes(`src="/icons/${asset}" width="40" height="40"`), `${page}: original ${domain} image`);
    assert(readFileSync(new URL(`icons/${asset}`, root)).length > 100);
  }
  assert((cards.match(/<a /g) || []).length >= brands.length, `${page}: expected all family cards`);
  assert(!cards.includes('<svg'), `${page}: no substitute inline crown`);
  const common = html.match(/\.mp-brand\{([^}]+)\}/)?.[1] || '';
  assert(common.includes('background:#f6ecf9'), `${page}: lavender card background`);
  assert(!/\.mp-(gift|topten|selfies)\{/.test(html), `${page}: no dark per-brand override`);
  assert(html.includes('.mp-brand:focus-visible'), `${page}: visible keyboard focus`);
  for (const [i, script] of [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].entries()) {
    if (/\bsrc=|application\/ld\+json/.test(script[1])) continue;
    new Script(script[2], { filename: `${page}:inline-${i}` });
  }
}
const topTen = readFileSync(new URL('icons/topten-mark.svg', root));
assert.equal(createHash('sha256').update(topTen).digest('hex'), '0252e253adaf8f478ed6e4a5e5f5e4d6eeedbbd9a1f6f52107a7b8bc9c6cbace', 'TopTen official SVG logo preserved byte-for-byte');
console.log('Family panels: two pages, five official logos/links, light backgrounds and inline scripts verified.');
