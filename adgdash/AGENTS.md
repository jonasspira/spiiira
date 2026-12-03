---
# Keeps this file off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# adgdash

A dashboard starter kit built from the Atlassian Design System (ADS): real ADS
tokens and icons, with plain HTML and CSS that copy the look of the Atlaskit
React components. Served at www.spiiira.com/adgdash/.

Jonas uses it to lay out dashboards for a knowledge-management project at work,
then hands the result to an internal page builder. It exports an HTML snapshot
(no script) and a JSON layout spec. Every element carries a `data-ads`
attribute naming the ADS component it stands for, so the builder can swap in
the real component without rebuilding the layout.

## Rules that don't change

- **Public site, sample data only.** Everything in this repository is public.
  Never put internal Atlassian data, names, project names or screenshots here.
  The page title stays generic ("Knowledge"). Real data goes in only on Jonas's
  work computer, after export.
- **No homepage card and no README row, on purpose.** The page also carries a
  `noindex` tag. It keeps the GoatCounter visit counter like every other page.
- **No React, no build step.** Jonas's page builder pays for every kilobyte,
  and React with Atlaskit makes pages much heavier. The page is three hand-made
  files plus two generated ones, about 120 KB in all.
- **Use ADS tokens for every colour, space, radius and font.** No raw hex
  values in `adgdash.css` or `adgdash.js`. Charts use the official
  `--ds-chart-*` tokens; they don't pass every contrast check, so each chart
  has direct labels and a Table view. Keep both.

## Where things are

| File | What it is |
|---|---|
| `index.html` | The page shell. Sets light or dark before the page paints. |
| `adgdash.css` | All component styles, in sections named after the ADS component they copy. |
| `adgdash.js` | Sample data, the three starter dashboards, rendering, editing, and export. |
| `tokens.css` | Generated. ADS tokens, only the ones the page uses. Don't edit by hand. |
| `icons.js` | Generated. ADS core icons (16 px), only the ones used. Don't edit by hand. |
| `tools/build-assets.mjs` | Regenerates the two generated files. |

Saved in the browser only: the layout (`adgdash.v1`) and theme choice
(`adgdash.theme`), in localStorage.

## Regenerating tokens and icons

Run this after using a new `--ds-*` token or a new icon name, or to move to a
newer ADS release. It reads Atlassian's published packages as text and never
runs them. Work in a scratch folder, not in this repository:

```bash
cd "$(mktemp -d)" && npm pack @atlaskit/tokens @atlaskit/icon && mkdir tokens icon && tar -xzf atlaskit-tokens-*.tgz -C tokens && tar -xzf atlaskit-icon-*.tgz -C icon && echo "$PWD"
```

Then, from the repository's top folder, with the folder that printed:

```bash
node adgdash/tools/build-assets.mjs <that folder>/tokens/package <that folder>/icon/package
```

It stops with an error listing any token that doesn't exist in the package.
Update the version numbers in `KIT` at the top of `adgdash.js` to match.

Last run: @atlaskit/tokens 20.15.0 (112 tokens) and @atlaskit/icon 38.3.0
(45 icons).

## Running it locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$HOME/Projects/SPIIIRA Tools/spiiira"
```

Then open `localhost:8765/adgdash/` in a browser.

## Checking a change

Look at it at 1440, 1280, 768 and 375 px wide, in light and dark, and by
keyboard (tabs, menus, the panel dialog, chart arrow keys). Export an HTML
snapshot and open it on its own to confirm it renders without the script.
