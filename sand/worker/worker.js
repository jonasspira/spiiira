// Visit relay for the sand pages.
//
// Some browsers (Dia, Brave, anything with uBlock Origin or a similar list)
// block GoatCounter's own address, gc.zgo.at, so visits from them never arrive.
// The sand pages send their visits and clicks here instead, and this Worker
// passes them on to GoatCounter's API. The stats still show up at
// spiiira.goatcounter.com, exactly as before.
//
// Nothing is stored here. The visitor's network address and browser type are
// passed through only so GoatCounter can tell one visitor from another, as its
// own script would; GoatCounter does not keep the address.
//
// GOATCOUNTER_TOKEN is a secret, set once with `wrangler secret put`. It never
// appears in this repository. See SETUP.md next to this file.

const GOATCOUNTER = 'https://spiiira.goatcounter.com/api/v0/count';
const ALLOWED_ORIGINS = ['https://www.spiiira.com', 'https://spiiira.com'];

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

// Turns what the page sent into one GoatCounter hit, or null if it doesn't look right.
export function toHit(body, request) {
  if (!body || typeof body !== 'object') return null;
  const event = body.event === true;
  const path = text(body.path, 200);
  // Page views are real addresses on the site; events are short names like "sand-random".
  if (event ? !/^[a-z0-9-]{1,60}$/.test(path) : !path.startsWith('/')) return null;
  const hit = {
    path,
    title: text(body.title, 200),
    event,
    ref: text(body.ref, 500),
    query: text(body.query, 200),
    user_agent: request.headers.get('User-Agent') || '',
    ip: request.headers.get('CF-Connecting-IP') || '',
  };
  if (Array.isArray(body.size) && body.size.length === 3 && body.size.every((n) => typeof n === 'number' && isFinite(n))) {
    hit.size = body.size;
  }
  return hit;
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    if (!ALLOWED_ORIGINS.includes(origin)) return new Response(null, { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: cors(origin) });

    let body;
    try {
      body = JSON.parse((await request.text()).slice(0, 4000));
    } catch {
      return new Response(null, { status: 400, headers: cors(origin) });
    }
    const hit = toHit(body, request);
    if (!hit) return new Response(null, { status: 400, headers: cors(origin) });

    // Answer the page straight away; the hand-off to GoatCounter finishes in the background.
    ctx.waitUntil(
      fetch(GOATCOUNTER, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + String(env.GOATCOUNTER_TOKEN || '').trim() },
        body: JSON.stringify({ no_sessions: false, hits: [hit] }),
      }).then(async (r) => {
        if (!r.ok) console.log('GoatCounter said', r.status, (await r.text()).slice(0, 300));
      }).catch((e) => console.log('GoatCounter unreachable', String(e)))
    );
    return new Response(null, { status: 204, headers: cors(origin) });
  },
};
