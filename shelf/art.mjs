#!/usr/bin/env node
// Turns the files in shelf/incoming/ into shelf artwork, then lists what is
// still missing. Uses sips, the image tool built into macOS.
//
//   incoming/<id>-front.jpg   a front cover from a product listing
//   incoming/<id>-wrap.jpg    a full insert scan: back, spine and front in one
//
// Run from the repository folder:  node shelf/art.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
await import('./csv.js');

const [inDir = join(here, 'incoming'), outDir = join(here, 'images')] = process.argv.slice(2);
const SPINE_SHARE = 0.045;   // how much of a full Blu-ray insert's width is spine

const bar = (done, total, label) => {
  const filled = total ? Math.round((done / total) * 20) : 20;
  process.stdout.write(`\r\x1b[K[${'#'.repeat(filled)}${' '.repeat(20 - filled)}] ${done}/${total} ${label}`);
};
const sips = (...args) => execFileSync('sips', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const dimension = (file, key) => Number(sips('-g', key, file).match(new RegExp(`${key}: (\\d+)`))[1]);

const incoming = (existsSync(inDir) ? readdirSync(inDir) : [])
  .map((name) => name.match(/^(.+)-(front|wrap)\.(jpe?g|png|webp|heic|tiff?)$/i))
  .filter(Boolean);

mkdirSync(outDir, { recursive: true });
incoming.forEach(([name, id, type], i) => {
  bar(i, incoming.length, name);
  const source = join(inDir, name);
  if (type.toLowerCase() === 'front') {
    const shrink = dimension(source, 'pixelHeight') > 1200 ? ['--resampleHeight', '1200'] : [];
    sips(...shrink, '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', source, '--out', join(outDir, `${id}-front.jpg`));
  } else {
    const width = dimension(source, 'pixelWidth');
    const height = dimension(source, 'pixelHeight');
    const spine = Math.round(width * SPINE_SHARE);
    sips('-c', String(height), String(spine), '--cropOffset', '0', String(Math.round((width - spine) / 2)),
      '-s', 'format', 'jpeg', '-s', 'formatOptions', '90', source, '--out', join(outDir, `${id}-spine.jpg`));
  }
});
if (incoming.length) { bar(incoming.length, incoming.length, 'done'); console.log(); }

// What the page will show, row by row.
const rows = parseShelfCSV(readFileSync(join(here, 'collection.csv'), 'utf8'));
const ids = new Set();
const problems = [];
const missing = { front: [], spine: [] };

for (const row of rows) {
  const id = shelfId(row);
  if (ids.has(id)) problems.push(`the id "${id}" is used twice`);
  ids.add(id);
  for (const type of ['front', 'spine']) {
    if (!existsSync(join(outDir, `${id}-${type}.jpg`))) missing[type].push(id);
  }
}
for (const [name, id] of incoming) {
  if (!ids.has(id)) problems.push(`incoming/${name} matches no id in collection.csv`);
}

console.log(`\n${rows.length} titles in collection.csv`);
for (const type of ['front', 'spine']) {
  console.log(`Missing ${type}: ${missing[type].length}`);
  missing[type].forEach((id) => console.log(`  ${id}`));
}
if (problems.length) {
  console.log('Check these:');
  problems.forEach((p) => console.log(`  ${p}`));
}
