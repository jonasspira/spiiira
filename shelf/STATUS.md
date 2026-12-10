---
# Keeps this file off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# shelf status

Committed on purpose so any AI tool can read it. Nothing in it is private.

## Now

Live at www.spiiira.com/shelf/, with the scanner at /shelf/scan/. The sample
titles are gone. The shelf holds the first three real discs, scanned with the
phone on 2026-12-10 and identified from their barcodes alone.

Two of the three have no spine yet, so the page draws its stand-in and says so.

## Next

1. Spines for The Royal Tenenbaums and Rudolph: no flat scan exists online for
   either, so the best source is a straight-on photo of Jonas's own case,
   cropped to the spine. Same method as a SteelBook.
2. A sharper front for Rudolph. The only flat art for this edition is 477x599,
   which is soft on a good screen. A photo of the case front would beat it.
3. Scan the rest of the collection, about 25 titles at a time.
4. Optional: the lookup relay, so titles appear while scanning rather than
   afterwards. A Cloudflare Worker of ten lines, no secrets, calling
   UPCitemdb's free tier (100 lookups a day).

## Log

### 2026-12-10: published, and the first three real discs

- Merged and live. The link check failed once on the way, on README's link to
  /shelf/, because it ran while the site was still publishing. Re-run: green.
  Expect that on any PR that adds a page and links to its published address.
- GitHub Pages serves the reader as `application/wasm`, which was the one thing
  that could only be confirmed in production.
- First real scan, three cases: the barcode alone identified the exact pressing
  every time, Criterion edition and anniversary edition included. No misreads.
  The phone recorded 13 digits where the case prints 12, which is correct.
- All three rows came back with the case, disc and status columns empty, so
  whether the tap-to-open row works on the phone is still unconfirmed.
- Spines: only Ratatouille had a retail scan on dvdcover.com. Its spine needed
  recutting by hand (x 454, width 34 of a 950px wrap; the automatic 4.5% took a
  sliver of the back cover). The other two have no scan anywhere, Criterion
  included, so they show the stand-in.
- Rudolph's front is 477x599, the largest flat art that exists for this edition.
  A 960x1200 listing photo was rejected: it is a shrink-wrapped case, not art.
- The ten sample titles and their 19 images were removed. They are in git
  history at b7253ce if they are ever wanted back.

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
