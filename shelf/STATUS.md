---
# Keeps this file off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# shelf status

Committed on purpose so any AI tool can read it. Nothing in it is private.

## Now

93 titles in `collection.csv`: 52 4K UHD, 27 Blu-ray, 14 DVD, 16 of them
SteelBooks. Every row is confirmed against the cases. All of it is live at
www.spiiira.com/shelf/, published from `main` on 2026-12-15 by pull request 6.
Two titles have a real spine; the other 91 show the stand-in.

Every title has a front, so every stand-in is drawn from its own cover.

Three barcodes are still unidentified and not in `collection.csv`:
0145313000061 and 0145413000060 from batch three, 0142660000072 from batch
four. blu-ray.com has never heard of any of them, in any section. Jonas has
the cases, so reading the titles off them is quicker than any search.

## Next

0. A second front end is being tried. Jonas is having another model (OpenAI
   Astra 6.3) build the page from the same data, to compare. It goes in a new
   `shelf2/` folder reading `../shelf/collection.csv` and `../shelf/images/`,
   so nothing here is at risk and both can run side by side. The brief leans
   on the missing-spine problem, because that, not the rectangles, is what
   separates a usable shelf from a demo. If the result wins, promoting it is a
   rename; if not, delete the folder. Do not let anything in `shelf2/` change
   the CSV shape: `scan/`, `lookup.mjs` and `art.mjs` all depend on it.

1. Spines, the one real gap. The web is a dead end: no 4K retail scans exist
   for these titles and SteelBooks never have them. Photograph the shelves
   instead, straight on, 15-25 cases a frame. Case edges can be found with the
   colour-profile trick (see the 2026-12-10 entry), so the cutting is cheap and
   needs no eyeballing. Scanning order follows the shelf, so spine N is row N.
2. The Legend of Ochi is the one row with packaging nobody has confirmed. It
   says SteelBook because Jonas grouped it with them, but blu-ray.com lists
   no SteelBook for it at all and the cover used is the A24 digipak. Worth a
   look at the case.
3. Editions are never filled in by the lookup: Criterion, anniversary and
   limited editions all need a human pass. Five rows now say Criterion
   Collection; five more carry Criterion's 715515 barcode prefix with the
   cell still blank (Pee-wee's Big Adventure, PlayTime, All That Jazz, Barry
   Lyndon, Ghost World) and want a glance at the spines to settle.
4. A sharper front for Rudolph (477x599 is all that exists for that edition).
5. Optional: the lookup relay, so titles appear while scanning.

## Log

### 2026-12-15: the full collection goes live

- Pull request 6 merged the ten commits that had been sitting on
  `shelf-prep-astra`, and the live page now serves all 93 titles with cover
  art for every case. Checked against the published site, not just the local
  one: the CSV returns 93 rows, the header reads 93 titles, all 93 cases draw
  and no image is broken.
- The 404s in the browser console are the page probing for spine files that
  do not exist yet. 93 probes, 2 hits. Harmless, but the page could read
  which titles have a real spine from the data instead of guessing, and
  should, once the spine photographs exist.
- This was the gate on the second front end. Astra reads the published CSV and
  the published thumbnails, so it had to be live before the hand-off; it is.

### 2026-12-14: covers for all 17, and the shelf is complete on fronts

- Every title now has a front. 93 fronts, 91 stand-in thumbnails, still only
  two real spines.
- Getting there needed a trick worth keeping, now written into AGENTS.md: the
  `listlayout_7=full` cookie turns blu-ray.com's search into a list that names
  each pressing's edition, which is the only way to pick a SteelBook out of a
  film's twenty-odd world releases. Corpse Bride alone has fifteen.
- Six covers were put to Jonas and all six matched. Three of those had two
  plausible US 4K SteelBooks and the first was taken, now confirmed right:
  Frozen (Best Buy over Disney100), Labyrinth (Shout 2024 over Best Buy 30th
  Anniversary), Wicked (Limited Edition over Wal-Mart Exclusive).
- The other three settled a contradiction. Jonas had said all 17 held a 4K
  disc, but blu-ray.com lists no 4K SteelBook for Kiki's Delivery Service or
  Popstar, and no SteelBook at all for The Legend of Ochi. Since the covers he
  confirmed are those Blu-ray editions' covers, the discs are Blu-ray, and he
  agreed: all three are now `Blu-ray`, which is why the header reads 52 4K UHD
  and 27 Blu-ray rather than 55 and 24. Worth remembering that matching art
  does not prove the disc, but here it was the only evidence either way.
- The Princess Bride is a Criterion DigiBook, so its packaging is Digipak, not
  the Standard guessed when the row went in.

### 2026-12-14: the SteelBooks and Criterions, and the collection is complete

- The 16 barcode-less SteelBooks and one Criterion went in from Jonas's own
  list, appended as a block at the end rather than slotted in, because nothing
  scanned them and so nothing fixes their shelf positions. He confirmed all 17
  hold a 4K disc, recorded as `4K UHD` with a Blu-ray alongside.
- Year, director and runtime for all 17 were checked against Wikipedia and
  IMDb. Worth keeping: the 2000 Grinch runs 105 minutes, not the 104 that gets
  quoted; Corpse Bride is Burton and Mike Johnson; Toy Story 5 is Stanton and
  McKenna Harris; Popstar is Schaffer and Taccone. Kiki's is 102 on Wikipedia
  and 103 on IMDb, and 102 was used.
- Two of the three titles Jonas called Criterions were already in the file
  under their barcodes, so only The Princess Bride was new; WALL-E and Blow-Up
  just needed the `edition` cell. That turned up the wider finding now in
  Next 3: Criterion's barcode prefix marks nine rows, and only four said so.
- The page needed no change. It already sizes a blank `spine_mm` SteelBook at
  15mm (34px against 30px on screen) and already counts SteelBooks in the
  header, which now reads 93 titles, 55 4K UHD, 24 Blu-ray, 14 DVD,
  16 SteelBook.

### 2026-12-14: batch four, and the collection is nearly all in

- 37 more barcodes scanned, 32 identified by `lookup.mjs`. That is the best
  rate yet (86%), and the warm-up cookie fix is why: batch two managed 9 of 14.
  The collection is now 72 titles, 38 4K UHD, 24 Blu-ray, 10 DVD.
- Five barcodes returned nothing at all, in any section. Jonas read four of
  them off the cases and they are now in, at their scanned shelf positions
  rather than appended, because file order is shelf order: Andre (1994),
  Chitty Chitty Bang Bang (1968), GoldenEye (1995), Hocus Pocus (1993), all
  DVDs. Director and runtime for those four were checked against Wikipedia and
  IMDb, not blu-ray.com, so they are the only rows in the file from another
  source. One barcode is still unidentified: 0142660000072.
- All four now have covers. Jonas supplied wrap scans for Andre, GoldenEye and
  Hocus Pocus, all three the right editions; the front panel is the rightmost
  47.45 per cent of a DVD wrap. They are 280 to 403 pixels wide against about
  900 for the rest, which the shelf does not show and an opened case does, a
  little. He chose to leave them rather than reshoot.
- Chitty has no cover of its own edition to find, so it carries the Blu-ray
  insert and says so: a `Generic cover` tag and a note on the card. That tag is
  the general mechanism now, documented in `AGENTS.md`. Do not quietly swap in
  the nearest artwork without it.
- dvdcover.com's high-resolution scans are behind their membership, and the
  house rule is to leave those alone. Upscaling is not a way around it: nothing
  here does super-resolution, and enlarging a 700px scan only makes it bigger.
- `Harry Potter: 8-Film Collection` came back as Standard packaging with 16
  discs listed. A 16-disc set is not a 13 mm case, so its packaging was
  corrected to `Box set`, which makes the page draw it at 32 mm. Worth
  measuring the real one. No edition was filled in for any row, as ever.
- Three covers are smaller than we would like and should be replaced if better
  art turns up: a-bugs-life-1998 (400px), ed-wood-1994 (573px),
  harriet-the-spy-1996 (500px).
- The thumbnail change earns more at this size than it did at 40: the shelf
  loads 318 KB in total, where drawing the stand-ins from the full covers would
  now mean 20 MB.
- Still to come: a handful of SteelBooks with no barcode on the case, which
  Jonas will describe by hand.

### 2026-12-14: a better stand-in spine, and 11 MB that did not need downloading

- The second front end came back (see the entry below). It was one 10.6 MB HTML
  file with the data and all 80 images baked in, so it could not be used: a new
  disc would have meant regenerating the whole thing. But its answer to the
  missing spines was better than ours, so that idea was rebuilt here properly.
- The stand-in now draws a strip of the cover, unblurred, along the foot of the
  spine, under the title. That strip is what makes 38 stand-ins tell themselves
  apart; before, they were near enough interchangeable dark rectangles.
- Checking that turned up something worse than a looks problem. The wash behind
  the title was drawn from `<id>-front.jpg`, the full-size cover, so opening the
  shelf downloaded about 11 MB of artwork purely to blur it. `art.mjs` now
  writes a 56px `<id>-thumb.jpg` for every spineless title and the stand-in uses
  that: 152 KB for all 38, and no full cover is fetched until a case is hovered
  or opened. Measured in the browser: 0 cover requests on load, 1 after opening
  one case.
- The wash was also too dark to tell colours apart, so it is lighter and more
  saturated now.
- Not adopted from the other attempt: nothing. The file is a snapshot, and the
  thing worth having from it was this idea, not its code.

### 2026-12-13: handing the front end to another model, and two stray images

- Jonas wants to see what a different model makes of this page, so the repo was
  checked over as if a stranger were picking it up cold. That found two images
  in `shelf/images/` that no row refers to, committed with batch three before
  the fix that gave The Martian and The Mitchells their years. Both were
  byte-identical to the correct files beside them. Removed: 40 rows, 40 fronts.
  42 images for 40 rows is exactly the sort of thing that invites a confident
  wrong guess from someone, or something, reading the project for the first
  time.
- Everything an outside tool needs is reachable over plain HTTPS and was
  verified: `collection.csv`, every image, and `tokens.css` all return 200. The
  attempt therefore does not depend on whether that tool can read the GitHub
  repository, which removes the most likely way for it to fail early.
- The brief deliberately does not describe how the current page works, and says
  not to copy it. Two independent attempts are worth more than one attempt and
  one imitation.
- The commit is local and unpushed by Jonas's decision, until the comparison
  has happened.

### 2026-12-11: cookies, and a 44% hit rate became 92%

- Batch three, 25 discs. The first run identified only 11. Fixing one thing
  took it to 23.
- **The site answers differently depending on whether you look like a
  browser.** With no cookies, a barcode search returns a browse list of dozens
  of loosely related discs. After one plain visit to the front page, which
  hands out `pw_bottom_filter` and `firstview`, the very same search redirects
  straight to the one release the barcode belongs to. That redirect is the
  site confirming the match, so it beats any reading of the results page.
  `warmUp()` now does that visit once per run. The hoverlink rule stays as a
  fallback for when there is no redirect.
- **blu-ray.com serves ISO-8859-1 and says so only deep inside the page**, with
  no charset header. Read as UTF-8, which is what `fetch` assumes, WALL-E's
  dot and every accented letter become a question mark. Sniffing the first 2KB
  for the meta tag was not enough. The fix is to let the bytes decide: decode
  as UTF-8 strictly and fall back to Windows-1252 when that throws. No
  declaration needed, and it is right for both kinds of page.
- Year and runtime sit on one line with the studio, but some releases slip an
  extra fact between them ("| 1 Movie, 2 Cuts |"), which silently cost The
  Martian its year and runtime. The pattern now allows a few segments.
- Both bugs were invisible in the summary line and only showed up reading the
  rows one by one. Worth doing that on the next batch too.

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
