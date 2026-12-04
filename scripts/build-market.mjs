/* Keep the first paint and the browser renderer in sync, including when JavaScript is slow. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import market from '../market.js';

const root = new URL('../', import.meta.url);
const english = JSON.parse(readFileSync(new URL('locales/en.json', root), 'utf8'));
const sections = ['neighbourhood', 'categories', 'nav', 'works', 'supporters', 'hero', 'footer',
  'lang_selector', 'business', 'ideas', 'safety', 'share', 'company_form', 'main_partner'];
const defaults = Object.fromEntries(sections.map(key => [key, english[key]]));
const data = JSON.stringify(defaults).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export function renderFirstPaint(source, business = false) {
  const home = /<!-- NB_HOME_START -->[\s\S]*?<!-- NB_HOME_END -->/;
  const fallback = /<script>window\.RotaboMarketDefaults = [\s\S]*?<\/script>/;
  if (!home.test(source) || !fallback.test(source)) throw Error('The marketplace template is missing its homepage or fallback.');
  const state = market.stateFor('', '', business);
  return source.replace(home, () => '<!-- NB_HOME_START -->' + market.build(state, english, defaults) + '<!-- NB_HOME_END -->')
    .replace(fallback, () => '<script>window.RotaboMarketDefaults = ' + data + ';</script>');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = new URL('index.html',root);
  const source = readFileSync(target,'utf8');
  const output = renderFirstPaint(source);
  const packPath = new URL('market-copy.json',root);
  const directory = new URL('locales/',root);
  const pack = Object.fromEntries(readdirSync(directory).filter(n => n.endsWith('.json')).sort().map(name =>
    [name.slice(0,-5),JSON.parse(readFileSync(new URL(name,directory),'utf8')).neighbourhood]));
  const packed = JSON.stringify(pack) + '\n';
  const packCurrent = existsSync(packPath) && readFileSync(packPath,'utf8') === packed;
  if (process.argv.includes('--check')) {
    if (source !== output || !packCurrent) { console.error('Update the marketplace with node scripts/build-market.mjs'); process.exitCode = 1; }
  } else {
    if (source !== output) writeFileSync(target,output);
    if (!packCurrent) writeFileSync(packPath,packed);
  }
}
