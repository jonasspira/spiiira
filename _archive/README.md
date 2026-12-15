# Archive

Tools taken off www.spiiira.com on 2026-12-15 but kept here as source. Jekyll
skips any folder that starts with an underscore, so nothing in `_archive/` is
published or checked by the site build.

| Folder | What it was | Before restoring |
| --- | --- | --- |
| `breaker-map/` | Electrical panel circuit map with PDF export | Nothing extra |
| `filters/` | Gmail filter editor | Needs its Cloudflare Worker and Google sign-in set up for the live address (see `SETUP.md`) |
| `groton-inventory/` | Home inventory synced to Notion | Needs its Cloudflare Worker (see `SETUP.md`) |
| `toronto26/` | Toronto photo gallery | Move `captions.yml` back to `_data/captions.yml` |
| `nyc26/` | Private October 2026 trip page | Needs its Cloudflare Worker; read its `AGENTS.md` first |
| `dashkit/` | Dashboard design kit | Nothing extra |

To restore one, move its folder back to the top level (`git mv _archive/<name> <name>`),
then add it to the homepage, the table in `README.md`, and the page list in
`_scripts/check-site.mjs`.

Anything that talks to a Cloudflare Worker (filters, groton-inventory, nyc26)
keeps running there. Taking the page down only removes the front end.
