from pathlib import Path
import json

root = Path(__file__).resolve().parent.parent
app = root / 'app'
files = []
for p in sorted(app.rglob('*')):
    if not p.is_file():
        continue
    rel = p.relative_to(app).as_posix()
    if rel == 'sw.js':
        continue
    files.append(rel)
files = sorted(files, key=lambda x: (x.count('/'), x))

sw = r'''/* Offline cache service worker for 激光带来的那些事儿 */
'use strict';
const CACHE_NAME = 'lzr-offline-20261228-v3';
const FILES = __FILES__;
const CONCURRENCY = 4;

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    for (const k of keys) {
      if (k !== CACHE_NAME) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

async function fetchWithTimeout(url, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {cache: 'reload', signal: ctrl.signal});
  } finally {
    clearTimeout(timer);
  }
}

async function cacheOne(cache, url) {
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const existing = await cache.match(url, {ignoreVary: true});
      if (existing) return;
      const resp = await fetchWithTimeout(url, 60000);
      if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : '?'));
      await cache.put(url, resp);
      return;
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, attempt * 1000));
    }
  }
  throw lastErr || new Error('cache failed');
}

async function cacheAll(client) {
  const cache = await caches.open(CACHE_NAME);
  let next = 0;
  let done = 0;
  async function worker() {
    for (;;) {
      const idx = next++;
      if (idx >= FILES.length) return;
      const file = FILES[idx];
      const url = new URL(file, self.registration.scope).toString();
      try {
        await cacheOne(cache, url);
      } catch (err) {
        if (client) client.postMessage({type: 'LZR_CACHE_ERROR', error: (err && err.message) ? err.message : String(err), file: file});
        throw err;
      }
      done++;
      if (client) client.postMessage({type: 'LZR_CACHE_PROGRESS', done: done, total: FILES.length});
    }
  }
  await Promise.all(Array.from({length: CONCURRENCY}, () => worker()));
  if (client) client.postMessage({type: 'LZR_CACHE_DONE', total: FILES.length});
}

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'LZR_CACHE_ALL') {
    const client = event.source;
    event.waitUntil(cacheAll(client).catch(() => {}));
  }
});

function rangeFromHeader(range, total) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m) return null;
  let start, end;
  if (m[1] === '' && m[2] !== '') {
    const suffix = parseInt(m[2], 10);
    if (!suffix) return null;
    start = Math.max(0, total - suffix);
    end = total - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] ? parseInt(m[2], 10) : total - 1;
    if (Number.isNaN(start) || Number.isNaN(end)) return null;
    if (start >= total) return null;
    end = Math.min(end, total - 1);
  }
  if (start > end) return null;
  return {start, end};
}

async function rangeResponse(cached, range) {
  const buf = await cached.arrayBuffer();
  const total = buf.byteLength;
  const r = rangeFromHeader(range, total);
  const type = cached.headers.get('Content-Type') || 'application/octet-stream';
  if (!r) {
    return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + total, 'Accept-Ranges': 'bytes'}});
  }
  const chunk = buf.slice(r.start, r.end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': type,
      'Content-Length': String(chunk.byteLength),
      'Content-Range': 'bytes ' + r.start + '-' + r.end + '/' + total,
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(reqUrl.href, {ignoreVary: true});
    if (cached) {
      const range = event.request.headers.get('range');
      if (range) return rangeResponse(cached, range);
      return cached;
    }
    try {
      return await fetch(event.request);
    } catch (e) {
      return new Response('离线内容尚未缓存完成，请联网后重新打开本页。', {
        status: 503,
        headers: {'Content-Type': 'text/plain; charset=utf-8'}
      });
    }
  })());
});
'''
sw = sw.replace('__FILES__', json.dumps(files, ensure_ascii=False, indent=2))
(app / 'sw.js').write_text(sw, encoding='utf-8')
print('generated sw.js with', len(files), 'files')
