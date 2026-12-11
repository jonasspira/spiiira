// Turns a scan file from shelf/scan/ into rows for collection.csv.
//
//   node shelf/lookup.mjs ~/Downloads/shelf-scan-2026-12-10.csv
//
// For every barcode it asks blu-ray.com, which knows the exact pressing: the
// right country, the right number of discs, DVD rather than Blu-ray. It writes
// a CSV of finished rows and downloads each front cover into shelf/incoming/.
//
// Nothing Jonas typed on the phone is overwritten; only blank cells are filled.
//
//   --out <file>     where to write the rows (default: next to the scan file)
//   --images <dir>   where to put the covers (default: shelf/incoming)
//   --no-images      look things up without downloading anything
//
// Spines are not downloaded: see "Where artwork comes from" in AGENTS.md.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
await import('./csv.js');

// ---------------------------------------------------------------- arguments

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(name);
  return i === -1 ? fallback : argv[i + 1];
};
const scanFile = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--out'
  && argv[argv.indexOf(a) - 1] !== '--images');
if (!scanFile) {
  console.error('Give it a scan file:  node shelf/lookup.mjs ~/Downloads/shelf-scan.csv');
  process.exit(1);
}
if (!existsSync(scanFile)) { console.error(`There is no file at ${scanFile}`); process.exit(1); }

const outFile = resolve(flag('--out', join(dirname(resolve(scanFile)), basename(scanFile, '.csv') + '-rows.csv')));
const imageDir = resolve(flag('--images', join(here, 'incoming')));
const wantImages = !argv.includes('--no-images');

// ------------------------------------------------------------------ fetching

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const PAUSE = 1500;   // be a polite guest: one request every 1.5 seconds
let lastRequest = 0;
let jar = '';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function send(url, asBuffer = false) {
  const since = Date.now() - lastRequest;
  if (since < PAUSE) await wait(PAUSE - since);
  lastRequest = Date.now();
  const response = await fetch(url, {
    headers: {
      'user-agent': UA,
      accept: asBuffer ? 'image/*,*/*;q=0.8' : 'text/html,application/xhtml+xml,*/*;q=0.8',
      'accept-language': 'en-US,en;q=0.9',
      ...(jar ? { cookie: jar } : {}),
    },
    redirect: 'follow',
  });
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  return { url: response.url, body: asBuffer ? bytes : asText(bytes) };
}

// blu-ray.com serves ISO-8859-1, which it declares in the page rather than in
// the headers. Reading it as UTF-8, which is what fetch assumes, turns the dot
// in WALL-E and every accented letter into a question mark.
function asText(bytes) {
  // Let the bytes decide rather than trust a declaration: the site sends no
  // charset header and buries the meta tag deep in the page. Text that is not
  // valid UTF-8 is this site's ISO-8859-1, which Windows-1252 reads correctly.
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}

const get = async (url, asBuffer = false) => (await send(url, asBuffer)).body;

// Without cookies the site treats every barcode as a vague browse request and
// answers with dozens of unrelated discs. Handed the two cookies the front
// page gives any visitor, it instead redirects to the one release the barcode
// belongs to. That redirect is the site confirming the match, so it is worth
// far more than reading the results. One visit, at the start of the run.
async function warmUp() {
  try {
    const response = await fetch('https://www.blu-ray.com/', {
      headers: { 'user-agent': UA, accept: 'text/html,*/*;q=0.8', 'accept-language': 'en-US,en;q=0.9' },
    });
    const handed = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
    jar = handed.map((c) => c.split(';')[0]).join('; ');
    await response.text();
    lastRequest = Date.now();
  } catch { /* carry on without them; the fallback below still works */ }
}

// -------------------------------------------------------------------- lookup

// When the barcode matches, the search lists the pressing and usually one
// reissue of it: a handful of results, all the same film. When it matches
// nothing, the site does not say so. It answers with a browse list of dozens
// of loosely related discs, and the first of those is the wrong disc, so a
// long list has to be read as a miss. Tested against 14 known barcodes: every
// short list was right, every long one was wrong, once a different film.
const EXACT_ENOUGH = 3;

async function findReleases(upc) {
  let hint = null;
  for (const section of ['bluraymovies', 'dvdmovies']) {
    const url = 'https://www.blu-ray.com/search/?quicksearch=1&quicksearch_country=all'
      + `&quicksearch_keyword=${encodeURIComponent(upc)}&section=${section}`;
    const answer = await send(url);
    const html = answer.body;

    // Landed on a release page: the barcode is that release, full stop.
    const landed = answer.url.match(/blu-ray\.com\/(?:movies|dvd)\/([^/]+)\/(\d+)\/?$/);
    if (landed) {
      return { found: [{ id: landed[2], url: answer.url, label: landed[1].replace(/-/g, ' ') }] };
    }
    const seen = new Map();
    // Only the search's own result links carry this class; the rails of
    // recommendations further down the page do not.
    for (const m of html.matchAll(/class="hoverlink"[^>]*data-productid="(\d+)"[^>]*href="([^"]+)"[^>]*title="([^"]*)"/g)) {
      if (!seen.has(m[1])) seen.set(m[1], { id: m[1], url: m[2], label: decode(m[3]) });
    }
    if (!seen.size) continue;
    const found = [...seen.values()];
    if (found.length <= EXACT_ENOUGH) return { found };
    if (!hint) hint = { label: found[0].label, count: found.length, url };
  }
  return { found: [], hint };
}

const decode = (s) => s
  .replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

const flatten = (html) => html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ');

// What a disc's capacity says it is. BD-100 and BD-66 only exist as 4K.
function discKind(code) {
  if (/^BD-(100|66)$/i.test(code)) return '4K UHD';
  if (/^BD-/i.test(code)) return 'Blu-ray';
  if (/^DVD/i.test(code)) return 'DVD';
  return '';
}

async function readRelease(release) {
  const html = await get(release.url);
  const text = decode(flatten(html).replace(/\s+/g, ' '));
  const out = { source: release.url };

  // "Warner Bros. | 1980 | 144 min | Rated R" — the line under the title. Some
  // releases slip an extra fact in between ("| 1 Movie, 2 Cuts |"), so allow
  // a few segments before the runtime.
  const line = text.match(/\|\s*(19\d{2}|20\d{2})\s*\|(?:[^|]{0,40}\|){0,3}\s*(\d{1,3})\s*min\b/);
  if (line) { out.year = line[1]; out.runtime = line[2]; }
  if (!out.year) {
    const fromLabel = release.label.match(/\((19\d{2}|20\d{2})\)\s*$/);
    if (fromLabel) out.year = fromLabel[1];
  }

  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1];
  const heading = h1 ? decode(h1.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')) : release.label;
  // "The Shining 4K Blu-ray" -> title "The Shining", format "4K UHD".
  out.format = /\b4K\b/.test(heading) || /4K Ultra HD/i.test(text.slice(0, 4000)) ? '4K UHD'
    : /\/dvd\//.test(release.url) ? 'DVD' : 'Blu-ray';
  out.title = heading
    .replace(/\s*\b(4K\s+)?(Blu-ray|DVD)\b.*$/i, '')
    .replace(/\s*\(\d{4}\)\s*$/, '')
    .trim() || release.label.replace(/\s*\(\d{4}\)\s*$/, '').trim();

  // "Director: Rob Reiner" or, for two of them, "Directors: Stanley Donen , Gene Kelly".
  const director = text.match(/Directors?:\s*([^|]{2,80}?)\s+(?:Writers?|Starring|Studio):/);
  if (director) {
    out.director = director[1].split(/\s*,\s*/).map((n) => n.trim()).filter(Boolean).join('; ');
  }

  // "Two-disc set (1 BD-100, 1 BD-50)" — the parenthetical is the truth.
  const discs = text.match(/Disc\s+[A-Za-z-]*\s*disc\s+set\s*\(([^)]+)\)/i)
    || text.match(/Disc\s*\(([^)]+)\)/i);
  if (discs) {
    const kinds = [];
    for (const part of discs[1].split(',')) {
      const m = part.trim().match(/^(\d+)\s*(\S+)/);
      if (!m) continue;
      const kind = discKind(m[2]);
      for (let n = 0; n < Number(m[1]); n += 1) if (kind) kinds.push(kind);
    }
    if (kinds.length) out.discs = kinds.join('; ');
  }
  if (!out.discs) out.discs = out.format;

  const packaging = text.match(/Packaging\s+([A-Za-z ,'-]{3,60}?)\s+(?:Playback|Disc|Digital|Video|Audio)\b/i);
  const bag = `${packaging ? packaging[1] : ''} ${heading}`;
  out.packaging = /steel\s*book/i.test(bag) ? 'SteelBook'
    : /digi\s*pack|digipak/i.test(bag) ? 'Digipak'
    : /box\s*set/i.test(bag) ? 'Box set'
    : 'Standard';
  if (/slip\s*(cover|box|case)/i.test(bag)) out.tags = 'Slipcover';

  // The full-size front lives at covers/<release number>_front.jpg, for DVD
  // releases as well as Blu-ray ones. The dvdcovers folder holds the same art
  // much smaller, so it is only a fallback. Never the page's og:image: that is
  // a 195px thumbnail.
  const art = 'https://images.static-bluray.com/movies';
  out.covers = [
    `${art}/covers/${release.id}_front.jpg`,
    `${art}/dvdcovers/${release.id}_front.jpg`,
    `${art}/dvdcovers/${release.id}_large.jpg`,
  ];
  return out;
}

// --------------------------------------------------------------------- rows

const COLUMNS = ['id', 'title', 'year', 'format', 'discs', 'packaging', 'edition',
  'director', 'runtime', 'tags', 'status', 'spine_mm', 'notes', 'upc'];

const slug = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

const cell = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// Only to warn about art that is too small; sips comes with macOS.
const width = (file) => {
  try {
    const out = execFileSync('sips', ['-g', 'pixelWidth', file], { encoding: 'utf8' });
    return Number((out.match(/pixelWidth: (\d+)/) || [])[1]) || 0;
  } catch { return 0; }
};

const bar = (done, total, label) => {
  const filled = total ? Math.round((done / total) * 20) : 20;
  process.stdout.write(`\r\x1b[K[${'#'.repeat(filled)}${' '.repeat(20 - filled)}] ${done}/${total} ${label}`);
};

// ---------------------------------------------------------------------- run

const scanned = parseShelfCSV(readFileSync(scanFile, 'utf8'),
  (row) => (row.upc || '').trim() || (row.title || '').trim());
if (!scanned.length) { console.error('That file has no barcodes and no titles in it.'); process.exit(1); }

if (wantImages) mkdirSync(imageDir, { recursive: true });
await warmUp();

const rows = [];
const notes = { missed: [], ambiguous: [], noCover: [], smallArt: [], keptImage: [] };

for (const [i, scan] of scanned.entries()) {
  const upc = (scan.upc || '').trim();
  bar(i, scanned.length, scan.title || upc || '(blank)');
  let found = {};
  if (upc) {
    try {
      const { found: releases, hint } = await findReleases(upc);
      if (!releases.length) {
        notes.missed.push(hint
          ? `${upc} — no match. Nearest listing says "${hint.label}", among ${hint.count}.\n    ${hint.url}`
          : `${upc} — nothing found at all.`);
      } else {
        // Several results that name the same film are the same pressing
        // listed twice; only genuinely different titles are worth a look.
        const titles = new Set(releases.map((r) => r.label));
        if (titles.size > 1) {
          notes.ambiguous.push(`${upc} -> ${[...titles].join(' / ')} (used ${releases[0].id})`);
        }
        found = await readRelease(releases[0]);
      }
    } catch (error) {
      notes.missed.push(`${upc} (${error.message})`);
    }
  }

  // Anything typed on the phone wins; the lookup only fills what is blank.
  const row = {};
  for (const key of COLUMNS) row[key] = (scan[key] || '').trim();
  for (const key of ['title', 'year', 'format', 'discs', 'packaging', 'director', 'runtime', 'tags']) {
    if (!row[key] && found[key]) row[key] = found[key];
  }
  row.upc = upc;
  if (!row.id && row.title) row.id = slug(row.title + (row.year ? `-${row.year}` : ''));
  rows.push(row);

  if (wantImages && row.id) {
    const target = join(imageDir, `${row.id}-front.jpg`);
    if (existsSync(target)) notes.keptImage.push(row.id);
    else if (!found.covers) notes.noCover.push(row.id);
    else {
      let saved = false;
      for (const url of found.covers) {
        try {
          const bytes = await get(url, true);
          if (bytes.length < 2000) continue;          // a placeholder, not art
          writeFileSync(target, bytes);
          saved = true;
          const wide = width(target);
          if (wide && wide < 600) notes.smallArt.push(`${row.id} (${wide}px wide)`);
          break;
        } catch { /* try the next address */ }
      }
      if (!saved) notes.noCover.push(row.id);
    }
  }
}
bar(scanned.length, scanned.length, 'done');
console.log('\n');

const csv = [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(','))].join('\n') + '\n';
writeFileSync(outFile, csv);

const named = rows.filter((r) => r.title).length;
console.log(`${named} of ${rows.length} identified`);
console.log(`Rows written to ${outFile}`);
if (wantImages) console.log(`Covers in ${imageDir}`);

const tell = (label, list) => { if (list.length) console.log(`\n${label}\n  ${list.join('\n  ')}`); };
tell('No match for these barcodes. Look them up by hand:', notes.missed);  // see EXACT_ENOUGH
tell('More than one pressing shares the barcode. The first was used; check these:', notes.ambiguous);
tell('No cover found:', notes.noCover);
tell('Cover saved but small. Worth looking for better art:', notes.smallArt);
tell('Cover already in place, left alone:', notes.keptImage);

console.log('\nNext: check the rows, paste them into shelf/collection.csv, add any\n'
  + 'wrap scans to shelf/incoming/, then run node shelf/art.mjs');
