---
# Keeps this file off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# spiiira

This repository is Jonas's website, www.spiiira.com. GitHub Pages builds it with Jekyll and publishes the `main` branch automatically through `.github/workflows/pages.yml`. The separate `.github/workflows/link-check.yml` checks every page and Markdown file for broken links on each push. The repository holds web tools only.

## Working with Jonas

- Jonas is not a programmer. Use plain language and give exact steps.
- No emojis.
- Ask before doing anything beyond the task.

## What goes here

- Tools that run in the browser. Each tool is a top-level folder with an `index.html`, and the folder name is its address: www.spiiira.com/<folder>/.
- When you add a tool, also:
  - add a card for it to the homepage, `index.html`, in the same format as the existing cards;
  - add a row for it to the table in `README.md`;
  - add the visit counter: copy the two GoatCounter lines (a comment and a `<script>`) from just before `</head>` in `index.html` to the same place in the new page. Every page has them, so visits show up at spiiira.goatcounter.com.
- The live site carries four tools: Sand, Shelf, Plates and Tinfoil. Other tools
  Jonas wants to keep but not publish live in `_archive/` (breaker-map, filters,
  groton-inventory, toronto26, nyc26, dashkit). Jekyll skips folders that start
  with an underscore, so nothing there is served. To take a tool down, move it
  there with `git mv`; to bring one back, move it out and follow
  `_archive/README.md`. Never delete an archived tool.
- A page that holds personal content (a trip, for example) gets no homepage card
  and no README row, because both would advertise that it exists, and
  `README.md` is served at www.spiiira.com/README.md. Its personal content never
  goes in this repository, because the page itself is public: it lives in a
  separate service that checks a PIN or token first. nyc26 was the example; read
  `_archive/nyc26/AGENTS.md` if it ever returns.
- `26/` is Jonas's 2026 Wrapped, a personal page published the same way: no
  homepage card, no README row, and its numbers come from the
  `wrapped26-api` Cloudflare Worker after a PIN. Only the built files live
  here. The source, the data and the Worker are in the private repository
  `jonasspira/2026recap` (dashboard/, wrapped-data/, worker/); rebuild with
  its `scripts/publish_site.sh`, never by editing `26/` by hand. `_config.yml`
  exists only to let `26/_next/` through Jekyll.
- A tool with a build step keeps its source apart from what's served (for
  example `plates/src/`). After changing the source, run its
  build and its tests, then commit the source and the built files together.
  GitHub Pages serves the built files as they are.
- Pages are plain static files and everything in this repository is public. Anything that needs a secret goes in a separate service, never in the page (see `_archive/groton-inventory/worker.js` and its `SETUP.md`).

## What doesn't go here

- Mac apps, and any other software that isn't a web page. Mac apps live in `jonasspira/mac-apps`, one folder per app: `Nib`, `Tally`, `Pasties` and `OpenPops`.
- If a session started on this repository is asked to build an app, stop before writing any code and say it belongs in `jonasspira/mac-apps`, where Jonas can start a new session or have that repository attached to this session.
- Planning notes and project briefs. Keep them in the conversation. Markdown files here get published as pages on the site.
- Separate repositories for web tools. The folder here is the only copy of each tool.

## Jekyll

- Markdown files are published as pages unless their front matter says `published: false`. `AGENTS.md`, `CLAUDE.md` and the `STATUS.md` files in `sand/` and `shelf/` use that to stay off the site. `README.md` has no front matter and **is** served, as raw Markdown, at www.spiiira.com/README.md — checked 2026-10-25. Treat anything written in it as public.
- `plates/index.html` has front matter and uses Liquid to list its images.
- Plates' dome source lives in `plates/src/`. After changing it, run
  `npm ci --prefix plates` and `npm run build --prefix plates`. Commit the
  generated `plates/assets/` files too; GitHub Pages serves these directly.
  Adding plate photos still needs no JavaScript build or image manifest.
- Jonas drops full-size plate photos straight into `plates/images/`. Before
  committing them, run `plates/resize-plates.sh`. It works in place: shrinks
  to 1600px, converts HEIC/PNG to JPEG, makes names URL-safe and removes GPS
  locations. Never commit full-size camera files.
- The publishing workflow generates Plates' newest-first image list from each
  photo's Git addition date, then builds and checks the entire site. Photos added
  in the same commit use filename order. Newest photos occupy the dome's center.
  Keep Pages configured for GitHub Actions, not legacy branch publishing.
  For local Jekyll previews, run `node _scripts/plate-order.mjs` first; it needs
  full Git history and committed photos. Do not commit `_data/plates_order.json`.
- The photo list filters identical file content using SHA-256, keeping the
  newest copy. Never delete source photos as part of this filtering. The built
  site check also rejects duplicate photo content. Run
  `node --test _scripts/plate-order.test.mjs` after changing this behavior.
- Plates supports a zoom slider, zoom buttons, phone/trackpad pinch, and a reset
  to the newest photos. Ordinary wheel movement still rotates the gallery.
- Don't write `{{` or `{%` in Markdown files or in pages with front matter unless you mean Liquid.

## Housekeeping

- Several AI tools work on this repository (Claude, Codex, Muse). Start from the
  latest `main`. When the work is done, commit it, and push it or open a pull
  request when Jonas asks, so the next tool starts from it.
- Cloud sessions may not be able to delete branches or push tags. Leave those to
  Jonas.
- Merged branches get deleted on github.com; the repository's "Automatically delete head branches" setting (Settings > General > Pull Requests) does it on every merge.
