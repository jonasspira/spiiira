// Regenerates adgdash/tokens.css and adgdash/icons.js from Atlassian's own
// packages, keeping only the tokens and icons the page actually uses.
//
// Usage:
//   node adgdash/tools/build-assets.mjs <@atlaskit/tokens folder> <@atlaskit/icon folder>
//
// Each folder is an unpacked package (the folder that holds its package.json),
// for example from `npm pack @atlaskit/tokens` then `tar -xzf`.
// The package files are read as text, never run.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const [tokensDir, iconDir] = process.argv.slice(2);
if (!tokensDir || !iconDir) {
  console.error('Usage: node adgdash/tools/build-assets.mjs <@atlaskit/tokens folder> <@atlaskit/icon folder>');
  process.exit(1);
}
const version = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
const source = ['adgdash.css', 'adgdash.js'].map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');

// ---- Tokens ----
const THEMES = ['atlassian-light', 'atlassian-dark', 'atlassian-typography', 'atlassian-spacing', 'atlassian-shape'];
function themeCss(name) {
  const text = fs.readFileSync(path.join(tokensDir, 'dist/esm/artifacts/themes', name + '.js'), 'utf8');
  const m = text.match(/export default ("(?:[^"\\]|\\.)*");/s);
  if (!m) throw new Error(`Could not read ${name}`);
  return JSON.parse(m[1]);
}
const used = new Set(source.match(/--ds-[a-z0-9-]+/g));
const defined = new Set();
let out = `/*\n  Atlassian Design System tokens for adgdash.\n  Generated from @atlaskit/tokens ${version(tokensDir)} by tools/build-assets.mjs.\n  Only the tokens this page uses are kept. Do not edit by hand.\n*/\n`;
for (const name of THEMES) {
  const css = themeCss(name);
  for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = block[1].trim();
    const decls = block[2].split(';').map((d) => d.trim()).filter(Boolean);
    decls.forEach((d) => { const n = d.split(':')[0].trim(); if (n.startsWith('--ds-')) defined.add(n); });
    const keep = decls.filter((d) => { const n = d.split(':')[0].trim(); return n === 'color-scheme' || used.has(n); });
    if (keep.some((d) => d.startsWith('--ds-'))) out += `\n/* ${name} */\n${selector} {\n${keep.map((d) => `  ${d};`).join('\n')}\n}\n`;
  }
}
const unknown = [...used].filter((n) => !defined.has(n)).sort();
fs.writeFileSync(path.join(root, 'tokens.css'), out);
console.log(`tokens.css: ${used.size - unknown.length} tokens, ${Math.round(out.length / 1024)} KB`);

// ---- Icons ----
const coreDir = path.join(iconDir, 'core');
const names = [...new Set(source.match(/'([a-z][a-z0-9-]+)'/g).map((s) => s.slice(1, -1)))]
  .filter((n) => fs.existsSync(path.join(coreDir, n + '.js')))
  .sort();
const icons = {};
for (const n of names) {
  const m = fs.readFileSync(path.join(coreDir, n + '.js'), 'utf8').match(/dangerouslySetGlyph: `([^`]*)`/);
  if (m) icons[n] = m[1];
}
const js = `/* Atlassian Design System icons (core, 16px) for adgdash.\n   Generated from @atlaskit/icon ${version(iconDir)} by tools/build-assets.mjs. Do not edit by hand. */\nwindow.ADS_ICONS = ${JSON.stringify(icons, null, 1)};\n`;
fs.writeFileSync(path.join(root, 'icons.js'), js);
console.log(`icons.js: ${Object.keys(icons).length} icons, ${Math.round(js.length / 1024)} KB`);

if (unknown.length) {
  console.error(`\nThese tokens are used but don't exist in @atlaskit/tokens ${version(tokensDir)}:\n  ${unknown.join('\n  ')}`);
  process.exit(2);
}
