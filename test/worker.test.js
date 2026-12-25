import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getPlatformProxy } from 'wrangler';
import worker, { dayOf } from '../src/worker.js';

const SITE = 'https://portfolio.example';
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36';
let platform, env, allowed;

before(async () => {
  platform = await getPlatformProxy({ persist: false, remoteBindings: false });
  const sql = await readFile(new URL('../migrations/0001_visits.sql', import.meta.url), 'utf8');
  await platform.env.DB.prepare(sql.replace(/^--.*$/gm, '')).run();
});
after(() => platform?.dispose());
beforeEach(async () => {
  allowed = true;
  const limiter = { limit: async () => ({ success: allowed }) };
  env = { DB: platform.env.DB, STATS_PASSWORD: 'correct:horse', VISIT_LIMIT: limiter, STATS_LIMIT: limiter };
  await env.DB.prepare('DELETE FROM page_days').run();
});

const visit = (body, headers = {}, method = 'POST') => worker.fetch(new Request(`${SITE}/api/visit`, {
  method,
  headers: { origin: SITE, 'user-agent': BROWSER, ...headers },
  body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
}), env);
const stats = password => worker.fetch(new Request(`${SITE}/stats`, {
  headers: password === undefined ? {} : { authorization: `Basic ${btoa(`me:${password}`)}` },
}), env);
const rows = async () => (await env.DB.prepare('SELECT * FROM page_days ORDER BY page').all()).results;

test('adds up views and visits per page and day', async () => {
  assert.equal((await visit({ page: 'home', visit: true })).status, 204);
  await visit({ page: 'home', visit: true });
  await visit({ page: 'syncro', visit: false });
  const day = dayOf(new Date());
  assert.deepEqual(await rows(), [
    { day, page: 'home', views: 2, visits: 2 },
    { day, page: 'syncro', views: 1, visits: 0 },
  ]);
});

test('a day starts at midnight in India', () => {
  assert.equal(dayOf(new Date('2026-12-25T18:29:59Z')), '2026-12-25');
  assert.equal(dayOf(new Date('2026-12-25T18:30:00Z')), '2026-12-26');
});

test('counts nothing for bots, other sites, bad input or too many requests', async () => {
  const good = { page: 'home', visit: true };
  assert.equal((await visit(good, { 'user-agent': 'Googlebot/2.1' })).status, 204);
  assert.equal((await visit(good, { origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await visit({ page: 'nowhere', visit: true })).status, 400);
  assert.equal((await visit({ page: 'home', visit: 5 })).status, 400);
  assert.equal((await visit('not json')).status, 400);
  assert.equal((await visit('null')).status, 400);
  assert.equal((await visit(null, {}, 'GET')).status, 405);
  allowed = false;
  assert.equal((await visit(good)).status, 429);
  assert.deepEqual(await rows(), []);
});

test('stats need the right password', async () => {
  const closed = await stats();
  assert.equal(closed.status, 401);
  assert.match(closed.headers.get('www-authenticate'), /^Basic/);
  assert.equal((await stats('wrong')).status, 401);
  assert.equal((await stats('correct:horse')).status, 200);
  allowed = false;
  assert.equal((await stats('correct:horse')).status, 429);
});

test('stats never ask for the password without encryption', async () => {
  const response = await worker.fetch(new Request(`${SITE.replace('https', 'http')}/stats`), env);
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('location'), `${SITE}/stats`);
});

test('stats stay closed when no password is set', async () => {
  delete env.STATS_PASSWORD;
  assert.equal((await stats('')).status, 503);
  assert.equal((await stats('undefined')).status, 503);
});

test('stats add up the right days', async () => {
  const ago = n => new Date(Date.parse(dayOf(new Date())) - n * 864e5).toISOString().slice(0, 10);
  const add = env.DB.prepare('INSERT INTO page_days VALUES (?, ?, ?, ?)');
  await env.DB.batch([[0, 1], [6, 10], [7, 100], [29, 1000], [30, 10000]].map(([n, visits]) => add.bind(ago(n), 'home', visits, visits)));
  const response = await stats('correct:horse'), html = await response.text();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  for (const [name, count] of [['Today', 1], ['Last 7 days', 11], ['Last 30 days', 1111], ['All time', 11111], ['Home', 1111]]) {
    assert.ok(html.includes(`<th scope="row">${name}</th><td>${count}</td>`), `${name} should be ${count}`);
  }
});
