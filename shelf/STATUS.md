---
# Keeps this file off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# shelf status

Committed on purpose so any AI tool can read it. Nothing in it is private.

## Now

Live at www.spiiira.com/shelf/, but the live site is still the ten samples: the
real titles are committed locally and not yet published.

17 real discs are in `collection.csv`, scanned with the phone on 2026-12-10 in
two batches and identified from their barcodes alone. Only two have a real
spine. The other 15 show the stand-in.

## Next

1. Spines. Almost nothing on the shelf is a US standard Blu-ray, and dvdcover
   has no 4K retail scans at all for these titles, so the web is close to a
   dead end here. One straight-on photo of the actual shelf would yield every
   spine at once, correct edition and all. That is the plan.
2. Scan the rest of the collection, about 25 titles at a time.
   `shelf/lookup.mjs` now does the identifying, so a batch costs one command.
3. A sharper front for Rudolph (477x599 is all that exists for that edition).
4. Optional: the lookup relay, so titles appear while scanning.

## Log

### 2026-12-10: lookup.mjs

- `node shelf/lookup.mjs <scan file>` now does what took a browser and a lot of
  hand work: 9 of the 14 test barcodes came back complete and correct, with
  full-size covers, in one command.
- The trap, and the reason this took real care: blu-ray.com never reports a
  barcode it cannot place. It answers with a browse list of dozens of loosely
  related discs. The first draft trusted the first entry and labelled the SNL
  disc "The Best of Adam Sandler". The fix is structural, not a guess: genuine
  results carry `class="hoverlink"`, and a list longer than three means the
  barcode matched nothing. Checked against all 14 known answers; every short
  list was right and every long one wrong.
- Covers must come from `covers/<id>_front.jpg`, which also serves DVD release
  numbers. The page's `og:image` is a 195px thumbnail and looks fine in code.
- Shorter barcode forms (dropping the leading zero) were tried for the five
  misses and changed nothing. Those pressings are simply not in the index.
- `parseShelfCSV` takes an optional filter now. It dropped rows without a
  title, which is every row of a scan file.

### 2026-12-10: fourteen more, and a flaw in art.mjs

- Second batch of 14 scanned, all identified. UPCitemdb rate-limits hard
  (TOO_FAST after about six in a row), so blu-ray.com's barcode search does the
  work now: one in-page loop resolves a whole batch, and it covers DVDs and
  non-US pressings that UPCitemdb missed. Use `quicksearch_country=all` and try
  the `dvdmovies` section for anything the Blu-ray section does not find.
- The batch is alphabetical, S to V: Jonas is walking the shelf in order, so
  file order in collection.csv matches the real shelf. Keep appending.
- Three non-US pressings in one batch (Toy Story and Toy Story 2 are UK, That
  Thing You Do! is Canadian) and two DVDs. A title search would have got those
  wrong; the barcode did not.
- **art.mjs silently overwrote hand-cut spines** on its next run, destroying
  exactly the manual work this file tells you to do. Fixed: an existing spine
  is kept and reported, `--recut` forces it.
- Toy Story 3's spine measured 59px of a 950px wrap, which is 17mm, not the
  13mm the 4.5% default assumes. Thick multi-disc cases need `spine_mm` set.
- Spine edges are now measured with a colour profile across the wrap instead of
  by eye: it is exact, and it costs no image tokens. See the log above for the
  method; worth folding into art.mjs if it gets used again.
- dvdcover has no 4K retail scans for any of these titles, and its 4K section
  came back empty for all nine 4K releases. Fan-made "Custom" covers were
  skipped, per the rule.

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
