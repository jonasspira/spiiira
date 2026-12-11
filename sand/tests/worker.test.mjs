// Checks the visit relay in ../worker/worker.js without sending anything to GoatCounter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import relay from '../worker/worker.js';

function call(body, { origin = 'https://www.spiiira.com', method = 'POST' } = {}) {
  const sent = [];
  const waits = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { sent.push({ url, init }); return new Response('', { status: 202 }); };
  const request = new Request('https://spiiira-relay.example/', {
    method,
    headers: { Origin: origin, 'User-Agent': 'TestBrowser/1', 'CF-Connecting-IP': '203.0.113.9' },
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  return relay.fetch(request, { GOATCOUNTER_TOKEN: 'test-token' }, { waitUntil: (p) => waits.push(p) })
    .then(async (res) => { await Promise.all(waits); globalThis.fetch = realFetch; return { res, sent }; });
}

test('a page view is passed on with the visitor details GoatCounter needs', async () => {
  const { res, sent } = await call({ path: '/sand/', title: 'Sand', ref: 'https://example.com/', size: [390, 844, 3] });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://www.spiiira.com');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, 'https://spiiira.goatcounter.com/api/v0/count');
  assert.equal(sent[0].init.headers.Authorization, 'Bearer test-token');
  const hit = JSON.parse(sent[0].init.body).hits[0];
  assert.deepEqual(hit, { path: '/sand/', title: 'Sand', event: false, ref: 'https://example.com/', query: '', user_agent: 'TestBrowser/1', ip: '203.0.113.9', size: [390, 844, 3] });
});

test('a click event is passed on', async () => {
  const { res, sent } = await call({ path: 'sand-random', title: 'Random jar', event: true });
  assert.equal(res.status, 204);
  assert.equal(JSON.parse(sent[0].init.body).hits[0].event, true);
});

test('other websites are refused', async () => {
  const { res, sent } = await call({ path: '/sand/' }, { origin: 'https://evil.example' });
  assert.equal(res.status, 403);
  assert.equal(sent.length, 0);
});

test('junk is refused and nothing is sent', async () => {
  for (const body of ['not json', { path: 'no-leading-slash' }, { path: 'Bad Event!', event: true }, null]) {
    const { res, sent } = await call(body);
    assert.equal(res.status, 400);
    assert.equal(sent.length, 0);
  }
});
