/* Offline cache service worker for 激光带来的那些事儿 */
'use strict';
const CACHE_NAME = 'lzr-offline-20261227-v1';
const FILES = [
  "activation.js",
  "index.html",
  "license_hashes.js",
  "manifest.webmanifest",
  "sha256.js",
  "book/index.html",
  "book/manifest.webmanifest",
  "book/narration_manifest.json",
  "book/手机版说明.md",
  "book/打开阅读.html",
  "book/旁白版说明.md",
  "book/旁白稿.md",
  "book/试听_V01_一束光找工作_旁白版.mp4",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "book/assets/cavity.png",
  "book/assets/coherence.png",
  "book/assets/cornea.png",
  "book/assets/cutting.png",
  "book/assets/disc.png",
  "book/assets/euv.png",
  "book/assets/eye.png",
  "book/assets/fiber.png",
  "book/assets/fusion.png",
  "book/assets/lidar.png",
  "book/assets/ligo.png",
  "book/assets/power.png",
  "book/assets/spectrum.png",
  "book/assets/stimulated.png",
  "book/assets/timeline.png",
  "book/icons/apple-touch-icon.png",
  "book/icons/icon-192.png",
  "book/icons/icon-512.png",
  "book/images/P00.jpg",
  "book/images/P01.jpg",
  "book/images/P02.jpg",
  "book/images/P03.jpg",
  "book/images/P04.jpg",
  "book/images/P05.jpg",
  "book/images/P06.jpg",
  "book/images/P07.jpg",
  "book/images/P08.jpg",
  "book/images/P09.jpg",
  "book/images/P10.jpg",
  "book/images/P11.jpg",
  "book/images/P12.jpg",
  "book/images/P13.jpg",
  "book/images/P14.jpg",
  "book/images/P15.jpg",
  "book/images/P16.jpg",
  "book/images/P17.jpg",
  "book/images/P18.jpg",
  "book/images/P19.jpg",
  "book/images/P20.jpg",
  "book/images/P21.jpg",
  "book/images/P22.jpg",
  "book/images/P23.jpg",
  "book/images/P24.jpg",
  "book/images/P25.jpg",
  "book/images/P26.jpg",
  "book/images/P27.jpg",
  "book/images/P28.jpg",
  "book/images/P29.jpg",
  "book/images/P30.jpg",
  "book/images/P31.jpg",
  "book/images/P32.jpg",
  "book/images/P33.jpg",
  "book/images/P34.jpg",
  "book/images/P35.jpg",
  "book/images/P36.jpg",
  "book/images/P37.jpg",
  "book/images/P38.jpg",
  "book/images/P39.jpg",
  "book/images/P40.jpg",
  "book/videos/P03.mp4",
  "book/videos/P05.mp4",
  "book/videos/P06.mp4",
  "book/videos/P08.mp4",
  "book/videos/P10.mp4",
  "book/videos/P11.mp4",
  "book/videos/P12.mp4",
  "book/videos/P14.mp4",
  "book/videos/P15.mp4",
  "book/videos/P16.mp4",
  "book/videos/P18.mp4",
  "book/videos/P19.mp4",
  "book/videos/P20.mp4",
  "book/videos/P22.mp4",
  "book/videos/P23.mp4",
  "book/videos/P25.mp4",
  "book/videos/P26.mp4",
  "book/videos/P28.mp4",
  "book/videos/P29.mp4",
  "book/videos/P31.mp4",
  "book/videos/P32.mp4",
  "book/videos/P34.mp4",
  "book/videos/P35.mp4",
  "book/videos/P36.mp4",
  "book/videos/P38.mp4",
  "book/videos/P40.mp4",
  "book/videos/V01-1.mp4",
  "book/videos/V01-2.mp4",
  "book/videos/V01-3.mp4",
  "book/videos/V02-1.mp4",
  "book/videos/V02-2.mp4",
  "book/videos/V02-3.mp4",
  "book/videos/V03-1.mp4",
  "book/videos/V03-2.mp4",
  "book/videos/V03-3.mp4",
  "book/videos/V04-1.mp4",
  "book/videos/V04-2.mp4",
  "book/videos/V04-3.mp4",
  "book/videos/V05-1.mp4",
  "book/videos/V05-2.mp4",
  "book/videos/V05-3.mp4",
  "book/videos/V06-1.mp4",
  "book/videos/V06-2.mp4",
  "book/videos/V06-3.mp4",
  "book/videos/V07-1.mp4",
  "book/videos/V07-2.mp4",
  "book/videos/V07-3.mp4",
  "book/videos/V08-1.mp4",
  "book/videos/V08-2.mp4",
  "book/videos/V08-3.mp4",
  "book/videos/V09-1.mp4",
  "book/videos/V09-2.mp4",
  "book/videos/V09-3.mp4",
  "book/videos/V10-1.mp4",
  "book/videos/V10-2.mp4",
  "book/videos/V10-3.mp4",
  "book/videos/V11-1.mp4",
  "book/videos/V11-2.mp4",
  "book/videos/V11-3.mp4",
  "book/videos/V12-1.mp4",
  "book/videos/V12-2.mp4",
  "book/videos/V12-3.mp4",
  "book/videos/V13-1.mp4",
  "book/videos/V13-2.mp4",
  "book/videos/V13-3.mp4",
  "book/videos/V14-1.mp4",
  "book/videos/V14-2.mp4",
  "book/videos/V14-3.mp4"
];

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

async function cacheAll(client) {
  const cache = await caches.open(CACHE_NAME);
  let done = 0;
  for (const file of FILES) {
    const url = new URL(file, self.registration.scope).toString();
    try {
      let existing = await cache.match(url, {ignoreVary: true});
      if (!existing) {
        const resp = await fetch(url, {cache: 'reload'});
        if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : '?') + ' — ' + file);
        await cache.put(url, resp);
      }
      done++;
      if (client && (done === 1 || done % 2 === 0 || done === FILES.length)) {
        client.postMessage({type:'LZR_CACHE_PROGRESS', done:done, total:FILES.length});
      }
    } catch (err) {
      if (client) client.postMessage({type:'LZR_CACHE_ERROR', error: (err && err.message) ? err.message : String(err)});
      throw err;
    }
  }
  if (client) client.postMessage({type:'LZR_CACHE_DONE', total:FILES.length});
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
