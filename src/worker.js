/**
 * Counts visits, shows them on a private page, and serves the films.
 *
 * Only totals per page and day are stored. No cookies, IP addresses or browser
 * details are saved, so the numbers are visits, not unique people.
 */
import { serveFilm } from './film.js';
import { statsPage } from './stats.js';

const PAGES = new Set(['home', 'syncro', 'boomstack', 'cloud-build', 'proof', 'decisions']);
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python|axios/i;
const MAX_BODY = 200;

// The site's owner is in India, so a day runs from midnight to midnight there
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});
export const dayOf = date => dayFormat.format(date);

const reply = (status, headers) => new Response(null, { status, headers });
// Only used as a short-lived rate limit key, never stored
const visitor = request => request.headers.get('cf-connecting-ip') ?? 'unknown';

async function countVisit(request, env) {
  if (request.method !== 'POST') return reply(405, { allow: 'POST' });
  if (request.headers.get('origin') !== new URL(request.url).origin) return reply(403);
  if (BOTS.test(request.headers.get('user-agent') ?? 'bot')) return reply(204);
  if (!(await env.VISIT_LIMIT.limit({ key: visitor(request) })).success) return reply(429);

  if (Number(request.headers.get('content-length')) > MAX_BODY) return reply(413);
  let body;
  try { body = JSON.parse(await request.text()); } catch { return reply(400); }
  if (!PAGES.has(body?.page) || typeof body.visit !== 'boolean') return reply(400);

  await env.DB.prepare(
    `INSERT INTO page_days (day, page, views, visits) VALUES (?, ?, 1, ?)
     ON CONFLICT (day, page) DO UPDATE SET views = views + 1, visits = visits + excluded.visits`,
  ).bind(dayOf(new Date()), body.page, body.visit ? 1 : 0).run();
  return reply(204);
}

// Comparing digests takes the same time wherever the passwords differ
async function samePassword(given, expected) {
  const digest = async text => new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)),
  );
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  return a.reduce((difference, byte, i) => difference | (byte ^ b[i]), 0) === 0;
}

function givenPassword(request) {
  const [scheme, encoded] = (request.headers.get('authorization') ?? '').split(' ');
  if (scheme.toLowerCase() !== 'basic' || !encoded) return null;
  try {
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const pair = new TextDecoder().decode(bytes);
    return pair.includes(':') ? pair.slice(pair.indexOf(':') + 1) : null;
  } catch { return null; }
}

async function showStats(request, env) {
  // Basic auth sends the password readable, so it is never asked for without encryption
  const url = new URL(request.url);
  if (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
    url.protocol = 'https:';
    return reply(308, { location: url.href, 'cache-control': 'no-store' });
  }
  if (request.method !== 'GET') return reply(405, { allow: 'GET' });
  const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  // Without a password set, the page stays closed instead of open
  if (!env.STATS_PASSWORD) return reply(503, headers);

  const given = givenPassword(request);
  if (given !== null && !(await env.STATS_LIMIT.limit({ key: visitor(request) })).success) return reply(429, headers);
  if (given === null || !(await samePassword(given, env.STATS_PASSWORD))) {
    return reply(401, { ...headers, 'www-authenticate': 'Basic realm="Stats", charset="UTF-8"' });
  }

  const today = dayOf(new Date());
  // Date-only strings are read as UTC, which has no clock changes to trip over
  const daysAgo = n => new Date(Date.parse(today) - n * 864e5).toISOString().slice(0, 10);
  const [totals, pages, days] = await env.DB.batch([
    env.DB.prepare(
      `SELECT COALESCE(SUM(visits), 0) AS ever,
              COALESCE(SUM(visits) FILTER (WHERE day >= ?1), 0) AS month,
              COALESCE(SUM(visits) FILTER (WHERE day >= ?2), 0) AS week,
              COALESCE(SUM(visits) FILTER (WHERE day = ?3), 0) AS today
       FROM page_days`,
    ).bind(daysAgo(29), daysAgo(6), today),
    env.DB.prepare(
      'SELECT page, SUM(views) AS views FROM page_days WHERE day >= ? GROUP BY page ORDER BY views DESC',
    ).bind(daysAgo(29)),
    env.DB.prepare(
      'SELECT day, SUM(visits) AS visits FROM page_days WHERE day >= ? GROUP BY day ORDER BY day DESC',
    ).bind(daysAgo(29)),
  ]);
  return new Response(statsPage(totals.results[0], pages.results, days.results), {
    headers: { ...headers, 'content-type': 'text/html; charset=utf-8' },
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/visit') return countVisit(request, env);
    if (pathname === '/stats') return showStats(request, env);
    if (pathname.startsWith('/video/')) return serveFilm(request, env);
    return reply(404);
  },
};
