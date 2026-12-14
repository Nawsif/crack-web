importScripts('./parts-manifest.js');

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
const scope = new URL(self.registration.scope);
const bytes = 20000000;

function byteRange(header, size) {
  if (!header) return { start: 0, end: size - 1, partial: false };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? +match[1] : Math.max(0, size - +match[2]);
  const end = match[1] && match[2] ? Math.min(size - 1, +match[2]) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) return null;
  return { start, end, partial: true };
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const relative = url.pathname.slice(scope.pathname.length);
  const a = self.CRACK_PARTS[relative];
  if (!Object.hasOwn(self.CRACK_PARTS, relative)) return;
  const startup = relative === 'Build/WebBuild.data' || relative === 'Build/WebBuild.wasm';
  const client = startup && request.method === 'GET' && !request.headers.has('Range') && event.clientId
    ? self.clients.get(event.clientId) : null;
  event.respondWith(serve(request, a, client, relative));
});

function serve(request, a, client, relative) {
  const range = byteRange(request.headers.get('Range'), a.size);
  if (!range) return new Response(null, { status: 416, headers: {
    'Content-Range': 'bytes */' + a.size, 'Accept-Ranges': 'bytes'
  } });
  const { start, end, partial } = range;
  const headers = new Headers({ 'Content-Type': a.type, 'Content-Length': String(end - start + 1),
    'Accept-Ranges': 'bytes', 'ETag': '"' + a.sha256 + '"' });
  if (partial) headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + a.size);
  const status = partial ? 206 : 200;
  if (request.method === 'HEAD') return new Response(null, { status, headers });
  const stop = new AbortController();
  let index = Math.floor(start / bytes);
  const last = Math.floor(end / bytes);
  const total = client ? self.CRACK_PARTS['Build/WebBuild.data'].size + self.CRACK_PARTS['Build/WebBuild.wasm'].size : 0;
  let loaded = 0;
  function report() {
    if (!client) return;
    const snapshot = {type:'crack-load-bytes',asset:relative,loaded,size:a.size,total};
    client.then(c => { if (c) c.postMessage(snapshot); }).catch(() => {});
  }
  report();
  const body = new ReadableStream({
    async pull(controller) {
      try {
        const at = index * bytes;
        const result = await fetch(new URL(a.parts[index++], scope), { signal: stop.signal });
        if (!result.ok) throw new Error('Missing game part (HTTP ' + result.status + '): ' + result.url);
        const chunk = new Uint8Array(await result.arrayBuffer());
        if (chunk.byteLength !== Math.min(bytes, a.size - at)) throw new Error('Incorrect part size: ' + result.url);
        const payload = chunk.subarray(Math.max(0, start - at), Math.min(chunk.byteLength, end - at + 1));
        controller.enqueue(payload);
        loaded += payload.byteLength;
        report();
        if (index > last) controller.close();
      } catch (error) {
        console.error(error);
        controller.error(error);
      }
    },
    cancel() { stop.abort(); }
  });
  return new Response(body, { status, headers });
}
