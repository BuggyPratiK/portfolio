/**
 * Serves the films in parts. Cloudflare's static files ignore Range headers, and without
 * them Safari may refuse to play a film and other browsers can't skip forward in it.
 */

/** Reads a single byte range. Returns null to send the whole file, or false if it lies outside the file. */
export function readRange(header, size) {
  const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(header ?? '') ?? [];
  if (!first && !last) return null;
  if (!first) return Number(last) > 0 ? { start: Math.max(0, size - Number(last)), end: size - 1 } : false;
  const start = Number(first), end = last ? Math.min(Number(last), size - 1) : size - 1;
  if (last && Number(last) < start) return null;
  return start < size && { start, end };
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

  // The films are about 5 MB, so holding one in memory is well within a Worker's 128 MB
  const film = await response.arrayBuffer();
  const range = readRange(wanted, film.byteLength);
  if (range === null) return new Response(film, { headers });
  headers.delete('content-length');
  if (range === false) {
    headers.set('content-range', `bytes */${film.byteLength}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set('content-range', `bytes ${range.start}-${range.end}/${film.byteLength}`);
  return new Response(new Uint8Array(film, range.start, range.end - range.start + 1), { status: 206, headers });
}
