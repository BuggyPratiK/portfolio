import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRange, serveFilm } from '../src/film.js';

// Part of the Workers runtime, but not of Node
globalThis.FixedLengthStream ??= class extends TransformStream { constructor() { super(); } };

const env = { ASSETS: { fetch: async () => new Response('0123456789', { headers: { etag: '"a"', 'content-type': 'video/mp4', 'content-length': '10' } }) } };
const film = headers => serveFilm(new Request('https://portfolio.example/video/x.mp4', { headers }), env);

test('reads one byte range', () => {
  assert.deepEqual(readRange('bytes=0-1', 10), { start: 0, end: 1 });
  assert.deepEqual(readRange('bytes=4-', 10), { start: 4, end: 9 });
  assert.deepEqual(readRange('bytes=4-99', 10), { start: 4, end: 9 });
  assert.deepEqual(readRange('bytes=-3', 10), { start: 7, end: 9 });
  assert.deepEqual(readRange('bytes=-99', 10), { start: 0, end: 9 });
  assert.equal(readRange('bytes=10-', 10), false);
  assert.equal(readRange('bytes=-0', 10), false);
  for (const whole of [null, 'bytes=-', 'bytes=5-2', 'bytes=0-1,4-5', 'lines=0-1']) assert.equal(readRange(whole, 10), null);
});

test('sends the part that was asked for', async () => {
  const part = await film({ range: 'bytes=2-4' });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), 'bytes 2-4/10');
  assert.equal(part.headers.get('content-type'), 'video/mp4');
  assert.equal(await part.text(), '234');
});

test('sends the whole film without a range, or when the file has changed', async () => {
  for (const headers of [{}, { range: 'bytes=2-4', 'if-range': '"old"' }]) {
    const whole = await film(headers);
    assert.equal(whole.status, 200);
    assert.equal(whole.headers.get('accept-ranges'), 'bytes');
    assert.equal(await whole.text(), '0123456789');
  }
  assert.equal((await film({ range: 'bytes=2-4', 'if-range': '"a"' })).status, 206);
});

test('refuses a range past the end', async () => {
  const none = await film({ range: 'bytes=10-' });
  assert.equal(none.status, 416);
  assert.equal(none.headers.get('content-range'), 'bytes */10');
});

test('counts the film when the file server leaves out its size', async () => {
  let fetched = 0;
  const ASSETS = { fetch: async () => (fetched++, new Response('0123456789', { headers: { etag: '"b"' } })) };
  for (const range of ['bytes=2-4', 'bytes=-3']) {
    const part = await serveFilm(new Request('https://portfolio.example/video/y.mp4', { headers: { range } }), { ASSETS });
    assert.match(part.headers.get('content-range'), /^bytes \d-\d\/10$/);
    assert.equal((await part.text()).length, 3);
  }
  assert.equal(fetched, 3, 'two parts, and one count');
});

/** A 25 MB film that is made while it is read, and counts how much of it was. */
function bigFilm() {
  const size = 25_000_000, seen = { read: 0, cancelled: false };
  const body = new ReadableStream({
    type: 'bytes',
    pull(controller) {
      const chunk = Uint8Array.from({ length: Math.min(50_000, size - seen.read) }, (_, i) => (seen.read + i) % 251);
      seen.read += chunk.length;
      controller.enqueue(chunk);
      if (seen.read === size) controller.close();
    },
    cancel() { seen.cancelled = true; },
  });
  const ASSETS = { fetch: async () => new Response(body, { headers: { 'content-length': String(size) } }) };
  const ask = range => serveFilm(new Request('https://portfolio.example/video/x.mp4', { headers: { range } }), { ASSETS });
  return { seen, ask };
}
const settle = () => new Promise(resolve => setTimeout(resolve, 50));

test('sends the right bytes from the middle of a big film, and reads no further', async () => {
  const { seen, ask } = bigFilm();
  const part = new Uint8Array(await (await ask('bytes=1234567-1434566')).arrayBuffer());
  assert.equal(part.length, 200_000);
  assert.ok(part.every((byte, i) => byte === (1_234_567 + i) % 251));
  await settle();
  assert.ok(seen.read < 1_700_000, `read ${seen.read} bytes`);
  assert.ok(seen.cancelled);
});

test('waits for a slow viewer, and stops when they leave', async () => {
  const { seen, ask } = bigFilm();
  const viewer = (await ask('bytes=0-')).body.getReader();
  await viewer.read();
  await settle();
  assert.ok(seen.read < 1_000_000, `read ${seen.read} bytes`);
  await viewer.cancel();
  await settle();
  assert.ok(seen.cancelled);
});
