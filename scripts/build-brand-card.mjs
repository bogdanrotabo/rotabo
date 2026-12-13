#!/usr/bin/env node
// Compose around the shipped original SVG; never redraw the two-diamond mark.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'og-image.png');
if (process.argv.includes('--check')) {
  const b = readFileSync(out);
  if (b.toString('ascii', 1, 4) !== 'PNG' || b.readUInt32BE(16) !== 1200 || b.readUInt32BE(20) !== 630) throw new Error('Expected 1200x630 PNG');
  console.log('Brand card: 1200x630 PNG verified.');
  process.exit(0);
}
const require = createRequire(process.env.BRAND_RENDERER_NODE_MODULES
  ? join(process.env.BRAND_RENDERER_NODE_MODULES, '__brand.cjs') : import.meta.url);
const sharp = require('sharp');
const mark = readFileSync(join(root, 'icons/rotabo-mark.svg')).toString('base64');
const symbol = (x,y,w) => `<image x="${x}" y="${y}" width="${w}" height="${w*260/446}" xlink:href="data:image/svg+xml;base64,${mark}"/>`;
const canvas = (w,h,body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

// Give small app icons a light backing so both diamonds read on dark tabs and tickers.
for (const [file, size, width] of [
  ['favicon-32.png',32,496], ['apple-touch-icon-180.png',180,448],
  ['icon-192.png',192,464], ['icon-512.png',512,464], ['icon-512-maskable.png',512,394],
]) {
  const corners = file.startsWith('icon-') && !file.includes('maskable') ? 106 : 0;
  const art = canvas(512,512, `<rect width="512" height="512" rx="${corners}" fill="#fcf4ff"/>${symbol((512-width)/2,(512-width*260/446)/2,width)}`);
  await sharp(Buffer.from(art), {density:144}).resize(size,size).png().toFile(join(root,'icons',file));
}

const svg = canvas(1200,630,`
  <defs>
    <linearGradient id="field" x1="0" y1="1" x2="1" y2="0">
      <stop stop-color="#321142"/><stop offset=".62" stop-color="#662183"/><stop offset="1" stop-color="#9d3fc1"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#field)"/>
  <g stroke="#fff" fill="none" opacity=".13" stroke-width="2">
    <circle cx="-182" cy="270" r="294"/><circle cx="-182" cy="270" r="339"/>
    <circle cx="1382" cy="270" r="294"/><circle cx="1382" cy="270" r="339"/>
  </g>
  <rect x="68" y="56" width="1064" height="252" rx="68" fill="#fcf4ff"/>
  ${symbol(134,99,282)}
  <g font-family="Segoe UI, Arial, sans-serif" text-anchor="middle">
    <text x="753" y="237" font-size="163" font-weight="800" letter-spacing="-6" fill="#70248e">Rotabo</text>
    <text x="600" y="434" font-weight="700" font-size="98" letter-spacing="-4" fill="#ffffff">Need Me? <tspan fill="#ffda32">Find Me!</tspan></text>
    <text x="600" y="505" font-size="33" fill="#f9eaff">People need things. People have things. <tspan font-weight="700" fill="white">Rotabo connects them.</tspan></text>
  </g>`);
await sharp(Buffer.from(svg), { density: 144 }).resize(1200, 630).png({compressionLevel:9}).toFile(out);
console.log('Rotabo mark composed into the website icons and og-image.png.');
