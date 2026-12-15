---
# Keeps this file off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# shelf

Jonas's Blu-ray, 4K UHD and SteelBook collection as a shelf of cases, served at
www.spiiira.com/shelf/. The idea comes from
seanrobinsimmons.com/projects/crate. One shelf, in the order of the data file:
no sorting, genres or sections.

Read `STATUS.md` in this folder first.

## Files

| File | What it holds |
|---|---|
| `collection.csv` | The inventory, one row per case. The shelf shows rows in file order |
| `images/<id>-front.jpg` | Front of the case, from a product listing |
| `images/<id>-spine.jpg` | The real spine, cut from a retail insert scan |
| `images/<id>-thumb.jpg` | A 56px wide copy of the front. Only for titles with no real spine: the drawn stand-in takes its colours from it |
| `art.mjs` | Prepares artwork from `incoming/`, makes the stand-in thumbnails, and lists what is missing |
| `lookup.mjs` | Turns a scan file into finished rows, and fetches the fronts |
| `index.html`, `style.css`, `shelf.js`, `csv.js` | The page. No build step |
| `tokens.css` | The spiiira-ui colors and type, copied as is |
| `scan/` | The phone page that reads barcodes into rows for `collection.csv` |

After changing a `.css` or `.js` file, raise the `?v=` number on its link in
`index.html`, so browsers load the new one.

## Columns in collection.csv

Only `title` is required. Separate several values in one cell with semicolons.

| Column | Example | Notes |
|---|---|---|
| `id` | `dune-2021` | Names the two image files. Lowercase, hyphens, unique. Blank means title and year |
| `title` | `Dune` | |
| `year` | `2021` | |
| `format` | `4K UHD`, `Blu-ray`, `DVD` | The main disc. Sets the case color |
| `discs` | `4K UHD; Blu-ray` | Every disc in the case |
| `packaging` | `Standard`, `SteelBook`, `Digipak`, `Box set` | |
| `edition` | `Criterion Collection` | |
| `director` | | |
| `runtime` | `155` | Minutes |
| `tags` | `Dolby Vision; Dolby Atmos; Slipcover` | Shown as tags. `Generic cover` is special: see below |
| `status` | `Watched`, `Unwatched`, `Sealed`, `Loaned out` | Shown as dots |
| `spine_mm` | `32` | Case thickness. Blank means 13, SteelBook 15, box set 32 |
| `notes` | | |
| `upc` | `883929701711` | The barcode. Names the exact edition. The page ignores it |

Excel, Numbers and Google Sheets can all export this as CSV.

## Scanning (`scan/`)

`www.spiiira.com/shelf/scan/` is the phone side of the inventory: point the
camera at the barcode on the back of a case and it lands in a list. The list is
handed back as a CSV with these same columns, so its rows paste straight into
`collection.csv`.

It is a page of the shelf, not a tool of its own, so it gets no homepage card
and no README row, and it carries `noindex`.

- The camera needs https. It does nothing on a local preview, so test the
  camera on the published site. "Read a photo" works anywhere.
- `scan/reader/` holds zxing-wasm, which does the reading, because iPhone
  browsers cannot. One fixed version, committed, never loaded from a CDN. See
  `scan/reader/README.md`. Do not rename the folder `vendor/`: Jekyll has rules
  of its own for that name.
- The page checks the barcode's own check digit before accepting a reading.
- The list lives in `localStorage` under `shelf.scan.v1`. Nothing is sent
  anywhere unless a relay address is filled in under "Look titles up".
- The relay is Jonas's own small service, which asks a product database and
  answers `{"title": "..."}` or UPCitemdb's `{"items":[{"title":"..."}]}`. It
  exists because that database refuses to answer a web page directly. There is
  no relay yet.

## From a scan to rows (`lookup.mjs`)

    node shelf/lookup.mjs ~/Downloads/shelf-scan-2026-12-10.csv

It asks blu-ray.com for each barcode and writes a CSV of finished rows next to
the scan file, with the front covers in `shelf/incoming/`. Anything typed on
the phone is kept; only blank cells are filled. `--out`, `--images` and
`--no-images` change where things go.

What it can and cannot do, measured on a batch of 14:

- Nine were identified exactly, with title, year, director, runtime, discs and
  packaging all correct, and full-size covers.
- Five were not, and it said so. A barcode blu-ray.com cannot place does not
  produce an error: the site answers with a browse list of dozens of loosely
  related discs. The script treats any list longer than three as a miss and
  prints the search address so the disc can be found by hand. Trusting the
  first entry of those lists named the wrong pressing every time, and once a
  different film altogether.
- Non-US pressings and DVDs are the ones that tend to miss.

It never guesses an edition, so `edition` always needs filling in by hand.

## Adding films

1. Add a row to `collection.csv`.
2. Put the artwork in `shelf/incoming/` (not committed), named
   `<id>-front.jpg` and `<id>-wrap.jpg`.
3. From the repository folder run `node shelf/art.mjs`.
4. Look at the shelf. A spine cut off-center shows a sliver of the front or
   back; recut that one by hand with `sips --cropOffset`.

The 4.5% spine cut is only an estimate, and a thick multi-disc case breaks it.
`art.mjs` never overwrites a spine that already exists, so a hand cut survives
later runs; it lists what it kept. To cut them all again, delete the file or
pass `--recut`.

## The stand-in spine

Most titles will never have a real spine scan, so the stand-in is what the
shelf mostly shows, and it has to look deliberate rather than missing. It is
drawn by the page, not generated as a picture, out of three things:

- the cover's colours, as a blurred wash, so a red case reads as red from
  across the shelf;
- the title in vertical type;
- a strip of the cover itself, unblurred, along the foot, which is what makes
  one stand-in tell itself apart from the next.

All three come from `images/<id>-thumb.jpg`, which `art.mjs` writes for every
title that has a front and no spine. The thumbnail is 56px wide and about 3 KB.
That size is the whole point: the wash used to be drawn from the full-size
cover, so opening the shelf downloaded about 11 MB of artwork in order to blur
it. It is now about 150 KB for the lot.

`--rethumb` makes them all again. A row with no thumbnail still gets a
stand-in, just without the cover's colours, so forgetting to run `art.mjs`
costs looks and nothing else.

Because a stand-in is drawn and not photographed, it is never passed off as
real: an opened case with one carries the "Stand-in spine" tag.

## Where artwork comes from

Match the exact edition Jonas owns (the barcode settles it).

- **Fronts:** the release page on blu-ray.com. The large front is
  `images.static-bluray.com/movies/covers/<release number>_front.jpg`. Some are
  photographed at an angle and show a sliver of spine: trim it.
- **Spines:** retail insert scans on dvdcover.com. Use the free low-resolution
  version, which is plenty for a spine. Skip anything labelled Custom (fan art),
  and do not take the files behind its paid membership.
- **Finding the right pressing.** A search on blu-ray.com returns a film's
  dozens of world pressings and the grid view names none of them. The site's
  "full" list layout does: send the cookie `listlayout_7=full` with the search
  request and every row gains an edition line (`SteelBook / 25th Anniversary /
  4K Ultra HD + Blu-ray`) and a studio line. The US pressing is the one whose
  rating carries no country prefix: `Rated PG`, not `Rated BBFC: PG`,
  `Rated FSK-6` or `Rated CA: PG`. Without that layout there is no way to tell
  a SteelBook from a standard case, because the edition never appears in the
  link title.
- **SteelBooks:** flat spine scans are rare. A straight-on photo of Jonas's own
  case, cropped to the spine and saved as `images/<id>-spine.jpg`, is the best
  source. Until then the page draws a stand-in and tags it "Stand-in spine".

Never pass off made-up or fan-made art as the real spine.

## When the cover is not this edition

Some discs cannot be matched to their own artwork: a DVD blu-ray.com does not
index, or a barcode reused across reissues so that it names no single release.
Rather than leave the case blank, the shelf may carry the nearest insert that
is free to use, and say so.

Put `Generic cover` in that row's `tags`, and explain in `notes` what the
picture actually is. The page draws that one tag with the dashed, muted outline
it uses for `Stand-in spine`, because it is a caveat about our data rather than
a feature of the disc. The list lives in `CAVEAT_TAGS` in `shelf.js`.

Today only Chitty Chitty Bang Bang uses it: the cover shown is the Blu-ray
insert and Jonas owns the DVD. A straight-on photo of his own case replaces it
whenever he takes one, and the tag comes off with it.
