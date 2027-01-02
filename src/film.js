/**
 * Serves the films in parts. Cloudflare's static files ignore Range headers, and without
 * them Safari may refuse to play a film and other browsers can't skip forward in it.
 *
 * A film is never held in memory. All requests in a Worker share its 128 MB, and a few
 * viewers skipping around in a 25 MB film would be enough to fill that.
 */

const CHUNK = 64 * 1024;

/** Reads a single byte range. Returns null to send the whole file, or false if it lies outside the file. */
export function readRange(header, size) {
  const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(header ?? '') ?? [];
  if (!first && !last) return null;
  if (!first) return Number(last) > 0 ? { start: Math.max(0, size - Number(last)), end: size - 1 } : false;
  const start = Number(first), end = last ? Math.min(Number(last), size - 1) : size - 1;
  if (last && Number(last) < start) return null;
  return start < size && { start, end };
}

/** Reads past bytes without keeping them, in one small buffer used again and again. Returns how many there were. */
async function skip(reader, most = Infinity) {
  let spare = new ArrayBuffer(CHUNK), passed = 0;
  while (passed < most) {
    const { done, value } = await reader.read(new Uint8Array(spare, 0, Math.min(CHUNK, most - passed)));
    if (done) break;
    passed += value.byteLength;
    spare = value.buffer;
  }
  return passed;
}

const sizes = new Map();

/** The static file server doesn't always say how big a film is. Then it's counted once and remembered. */
async function sizeOf(response, request, env) {
  const told = Number(response.headers.get('content-length'));
  if (told) return told;
  const film = `${new URL(request.url).pathname} ${response.headers.get('etag')}`;
  if (!sizes.has(film)) {
    const copy = await env.ASSETS.fetch(request.url);
    sizes.set(film, await skip(copy.body.getReader({ mode: 'byob' })));
  }
  return sizes.get(film);
}

/** Copies one part of a film, a chunk at a time and only as fast as the viewer takes it. */
async function copyPart(film, { start, end }, size, out) {
  const reader = film.getReader({ mode: 'byob' });
  // Static files can only be read from the beginning
  await skip(reader, start);

  // Browsers mostly ask for everything up to the end, which the runtime can pass on by itself
  if (end === size - 1) {
    reader.releaseLock();
    return film.pipeTo(out);
  }

  const writer = out.getWriter();
  try {
    for (let left = end - start + 1; left > 0;) {
      const { done, value } = await reader.read(new Uint8Array(Math.min(CHUNK, left)));
      if (done) throw new Error('The film ended early');
      left -= value.byteLength;
      await writer.write(value);
    }
    await writer.close();
  } finally {
    await reader.cancel();
  }
}

export async function serveFilm(request, env) {
  const response = await env.ASSETS.fetch(request);
  if (response.status !== 200) return response;
  const headers = new Headers(response.headers);
  headers.set('accept-ranges', 'bytes');

  // If the file has changed since the browser got its first part, it needs the whole new one
  const known = request.headers.get('if-range');
  const wanted = known && known !== headers.get('etag') ? null : request.headers.get('range');
  if (request.method !== 'GET' || !wanted) return new Response(response.body, { headers });

  const size = await sizeOf(response, request, env);
  const range = readRange(wanted, size);
  if (range === null) return new Response(response.body, { headers });

  headers.delete('content-length');
  if (range === false) {
    await response.body.cancel();
    headers.set('content-range', `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set('content-range', `bytes ${range.start}-${range.end}/${size}`);
  // A stream of known length, so the response still says how long it is
  const { readable, writable } = new FixedLengthStream(range.end - range.start + 1);
  // It fails when the viewer leaves halfway, which is normal
  copyPart(response.body, range, size, writable).catch(reason => writable.abort(reason).catch(() => {}));
  return new Response(readable, { status: 206, headers });
}
