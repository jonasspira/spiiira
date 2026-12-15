---
# Keeps this file off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# dashkit

A dashboard starter kit built from the Atlassian Design System (ADS): real ADS
tokens and icons, with plain HTML and CSS that copy the look of the Atlaskit
React components. Served at www.spiiira.com/dashkit/ (until 2026-12-03 it was /adgdash/).

Jonas uses it to lay out dashboards for a knowledge-management project at work,
then hands the result to an internal page builder. It exports an HTML snapshot
(no script) and a JSON layout spec. Every element carries a `data-ads`
attribute naming the ADS component it stands for, so the builder can swap in
the real component without rebuilding the layout.

## Rules that don't change

- **Public site, sample data only.** Everything in this repository is public.
  Never put internal Atlassian data, names, project names or screenshots here.
  The page title stays generic ("Knowledge"). Real data goes in only on Jonas's
  work computer: numbers typed into "Your own data" stay in that browser's
  storage and the exports, never in this repository.
- **No homepage card and no README row, on purpose.** The page also carries a
  `noindex` tag. It keeps the GoatCounter visit counter like every other page.
- **No React, no build step.** Jonas's page builder pays for every kilobyte,
  and React with Atlaskit makes pages much heavier. The page is three hand-made
  files plus two generated ones, about 210 KB in all.
- **Atlassian-only Rovo pieces are look-alikes.** The skills tag (SkillTag in
  `@atlassian/rovo-platform-ui-components`) and the generative border aren't
  public. The kit draws them from public Rovo tokens and icons and says so in
  `data-ads`, the snapshot comment and the JSON spec. Rovo spot illustrations
  are Atlassian brand artwork: leave them out.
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
(`adgdash.theme`), in localStorage. The saved layout carries a version (`v`).
Version 2 added info text, status and skill to each panel; `load()` upgrades
older layouts once and adds the Rovo summary to the Overview. `load()` also
turns the old `filters` (sample ids) into `pick` (a position per filter).

## Your own data and the filter bar

- **Data list.** Each panel's Data is a sample set (`DATASETS`, follows the
  filters) or `custom`: "Your own data". `buildData(p)` returns either.
- **Typed data** lives in `p.custom` as the text that was typed, plus the panel
  `type`, so the dialog shows it again exactly. `OWN` lists the fields per
  panel type, `ownRead()` turns them into the same shape the samples build
  (or a problem and the field it belongs to), and `ownFrom()` prefills the
  fields from a sample. Rows are tab-separated (pasted from a spreadsheet) or
  comma-separated; double quotes keep a comma inside a cell.
- **Typed tables:** headings on the first line. The chosen status column gets
  lozenge colours from its words (`TONES`), with a count of each above the
  table. All-number columns align right and sort as numbers. Typed bars,
  lists and tables keep the typed order until someone sorts.
- **Where the real data comes from** (`p.source`) shows after "Source" under
  the panel and goes into the spec as `realDataSource`.
- **Filter bar.** Edit filters (in Edit layout) renames the two filters and
  their choices, for show (`S.filterBar`; `null` means the originals).
  `S.pick` is the chosen position in each. Sample panels map a position to a
  sample period and space, so they still react; typed panels ignore filters.
  A filter with no name is hidden.

## Components beyond the basics

- **Tooltip.** One shared ADS Tooltip. Give any element `data-tooltip="text"`
  (shows after 300 ms on hover or keyboard focus, below the element; Escape
  hides it), or `data-tooltip-overflow` to show its own text only when it's
  cut off. Don't use `title` attributes. The HTML snapshot turns
  `data-tooltip` into `data-ads-tooltip`, which tells the page builder to add
  a Tooltip there.
- **Info button.** The (i) beside a panel title shows the panel's `info` text:
  how the number is measured. Defaults live in `INFO`; each panel can edit it.
- **Lozenge.** `lozenge(text, appearance, { icon, metric })` covers all 16
  appearances (6 semantic, 10 accent), an icon before the text, and a trailing
  number (a Badge inside). Panels can show a status lozenge: a preset, custom
  text and colour, or, on progress panels, worked out from the target.
- **Skills tag.** A panel's `skill` (name, collection, icon) shows as a source
  line under the panel. The collection sets the colour: Teamwork blue,
  Software lime, Strategy orange, Service yellow, Product purple, or neutral.
- **Rovo summary panel** (type `rovo`). An AI takeaway written from the other
  sample datasets, so it follows the filters. Written in Rovo's voice: the
  answer first, no filler. Summary and Sources tabs, prompt starters, one
  Rovo button (black in light mode, white in dark), and the "Uses AI. Verify
  results." footer. Its Generating preview state shows the generative border,
  which stands still when the person has asked for reduced motion.

## Regenerating tokens and icons

Run this after using a new `--ds-*` token or a new icon name, or to move to a
newer ADS release. It reads Atlassian's published packages as text and never
runs them. Work in a scratch folder, not in this repository:

```bash
cd "$(mktemp -d)" && npm pack @atlaskit/tokens @atlaskit/icon && mkdir tokens icon && tar -xzf atlaskit-tokens-*.tgz -C tokens && tar -xzf atlaskit-icon-*.tgz -C icon && echo "$PWD"
```

Then, from the repository's top folder, with the folder that printed:

```bash
node dashkit/tools/build-assets.mjs <that folder>/tokens/package <that folder>/icon/package
```

It stops with an error listing any token that doesn't exist in the package.
Update the version numbers in `KIT` at the top of `adgdash.js` to match.

Last run: @atlaskit/tokens 20.15.0 (145 tokens) and @atlaskit/icon 38.3.0
(63 icons). The icon list is any single-quoted word in `adgdash.js` that
matches an icon name, so it includes a few icons nothing draws. That costs a
few kilobytes and is harmless.

## Running it locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$HOME/Projects/SPIIIRA Tools/spiiira"
```

Then open `localhost:8765/dashkit/` in a browser.

## Checking a change

Look at it at 1440, 1280, 768 and 375 px wide, in light and dark, and by
keyboard (tabs, menus, the panel dialog, chart arrow keys, the Rovo panel's
tabs, Tab onto an info button and Escape). Set the Rovo summary's preview
state to Generating to see the border. Add one panel of each type with Your
own data, including a pasted (tab-separated) table, and try a bad value to see
the problem message. Rename and restore the filters. Export an HTML snapshot
and open it on its own to confirm it renders without the script. Clear the
saved layout afterwards so test data doesn't linger.
