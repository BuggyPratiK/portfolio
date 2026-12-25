import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRange, serveFilm } from '../src/film.js';

const env = { ASSETS: { fetch: async () => new Response('0123456789', { headers: { etag: '"a"', 'content-type': 'video/mp4' } }) } };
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
