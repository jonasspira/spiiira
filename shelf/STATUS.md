---
# Keeps this file off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# shelf status

Committed on purpose so any AI tool can read it. Nothing in it is private.

## Now

Version 1 works locally with 10 sample titles. They are placeholders, not
Jonas's discs, and their Watched / Sealed / Loaned values are made up to show
the design. `scan/` reads barcodes with the phone camera and writes rows for
`collection.csv`. Not pushed or published, so the camera has not run on a real
phone yet: it needs https, which only the published site gives.

## Next

1. Publish, so Jonas can open `/shelf/scan/` on the phone and scan the shelf.
2. Jonas scans the collection; the file it hands back seeds `collection.csv`.
3. Source the artwork for those editions, about 25 at a time.
4. A real spine for Oppenheimer, or drop the sample.
5. Optional: the lookup relay, so titles appear while scanning rather than
   afterwards. A Cloudflare Worker of ten lines, no secrets, calling
   UPCitemdb's free tier (100 lookups a day).

## Log

### 2026-12-10: scanning with the phone camera

- `scan/` is a page, not a separate tool: no homepage card, no README row, and
  `noindex`, since it is data entry for one person.
- iPhone browsers cannot read a barcode on their own, so a copy of zxing-wasm
  3.1.8 sits in `scan/reader/` (MIT, 960 KB), at that exact version. Loading it
  from a CDN instead would put someone else's code on the site, changeable at
  any time. The folder is not called `vendor/`, which Jekyll treats specially.
- Tried and rejected: Apple's own barcode reader is better on blurry images but
  it is not available to a web page. The check digit is verified in the page
  instead, which throws out misreads.
- Decoding was tested with generated EAN-13 images, crisp, blurred, tilted and
  small: all read. A barcode photographed small in a wide shot is not read, so
  the guide frame tells people where to aim.
- The list is kept in the browser (`localStorage`) and handed off as a CSV with
  collection.csv's own columns, so rows paste straight in. `collection.csv`
  gained the `upc` column for that; the page and `art.mjs` ignore it.
- Title lookup stays optional and off by default. Nothing leaves the phone
  unless a relay address is filled in.

### 2026-12-10: version 1

- Dark spiiira-ui colors with the layout and behavior of the reference.
- No sorting or sections, at Jonas's request. Search only dims; "Pick for me"
  opens a random case. No homepage card because the homepage is a placeholder.
- Spines: nine are genuine retail scans (free 950px versions from dvdcover.com).
  Mad Max's is the Canadian pressing, since the US-art scan found there was
  bilingual. Oppenheimer SteelBook has no flat scan online: stand-in.
- Higher-resolution scans on cover sites sit behind paid accounts, which were
  not used.
- Fronts are blu-ray.com release numbers: Arrival 164834, Blade Runner 2049
  189833, Dune 295838, Heat 753, Interstellar 128107, John Wick 169542, Mad Max
  74537, Oppenheimer 347872, The Thing 1063, Whiplash 109880.
