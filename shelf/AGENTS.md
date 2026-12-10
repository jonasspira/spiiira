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
| `art.mjs` | Prepares artwork from `incoming/` and lists what is missing |
| `index.html`, `style.css`, `shelf.js`, `csv.js` | The page. No build step |
| `tokens.css` | The spiiira-ui colors and type, copied as is |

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
| `tags` | `Dolby Vision; Dolby Atmos; Slipcover` | Shown as tags |
| `status` | `Watched`, `Unwatched`, `Sealed`, `Loaned out` | Shown as dots |
| `spine_mm` | `32` | Case thickness. Blank means 13, SteelBook 15, box set 32 |
| `notes` | | |

Excel, Numbers and Google Sheets can all export this as CSV.

## Adding films

1. Add a row to `collection.csv`.
2. Put the artwork in `shelf/incoming/` (not committed), named
   `<id>-front.jpg` and `<id>-wrap.jpg`.
3. From the repository folder run `node shelf/art.mjs`.
4. Look at the shelf. A spine cut off-center shows a sliver of the front or
   back; recut that one by hand with `sips --cropOffset`.

## Where artwork comes from

Match the exact edition Jonas owns (the barcode settles it).

- **Fronts:** the release page on blu-ray.com. The large front is
  `images.static-bluray.com/movies/covers/<release number>_front.jpg`. Some are
  photographed at an angle and show a sliver of spine: trim it.
- **Spines:** retail insert scans on dvdcover.com. Use the free low-resolution
  version, which is plenty for a spine. Skip anything labelled Custom (fan art),
  and do not take the files behind its paid membership.
- **SteelBooks:** flat spine scans are rare. A straight-on photo of Jonas's own
  case, cropped to the spine and saved as `images/<id>-spine.jpg`, is the best
  source. Until then the page draws a stand-in and tags it "Stand-in spine".

Never pass off made-up or fan-made art as the real spine.
