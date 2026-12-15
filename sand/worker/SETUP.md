---
# Keeps these instructions off www.spiiira.com. Jekyll skips pages marked unpublished.
published: false
---

# Sand visit relay — setup

Many browsers (Dia, Brave, anything with uBlock Origin) block GoatCounter's
address, `gc.zgo.at`, so their visits never reached the stats. The sand pages
therefore send visits and clicks to this small Cloudflare Worker, which passes
them on to GoatCounter's API. The stats stay at spiiira.goatcounter.com.

| What | Where |
|---|---|
| The Worker | `spiiira-relay.jonas-spira.workers.dev` |
| Its code | `sand/worker/worker.js` (tests: `sand/tests/worker.test.mjs`) |
| The pages that use it | `sand/index.html` and `sand/rarity/index.html`, a block in each page's `<head>` |
| The secret | `GOATCOUNTER_TOKEN`, stored in Cloudflare only |

## One-time setup

1. In GoatCounter (spiiira.goatcounter.com), open **Settings**, then **API**.
   Create a new token with only the **Record pageviews** permission. Copy it.
2. In Terminal:

   ```
   cd ~/Projects/"SPIIIRA Tools"/spiiira/sand/worker
   npx wrangler secret put GOATCOUNTER_TOKEN
   ```

   Paste the token when asked and press Return. Nothing shows as you paste.

## Changing the Worker

```
cd ~/Projects/"SPIIIRA Tools"/spiiira/sand/worker
npx wrangler deploy
```

The token stays in place across deploys.

## Checking it works

`npx wrangler tail` (in the same folder) shows each request live, plus a line
if GoatCounter ever refuses one. Visits from local previews and from automated
browsers are never sent. Your own visits are skipped on any browser where you
have set GoatCounter's `skipgc` switch, the same as before.
