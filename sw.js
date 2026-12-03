/* AURORA COFFEE — offline service worker
   로컬 정적 자산만 캐시합니다. 외부 요청·추적 없음. */

var VERSION = 'aurora-v1';
var CACHE = 'aurora-cache-' + VERSION;

/* 앱 셸 (설치 시 반드시 캐시) */
var CORE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './scene.js',
  './manifest.webmanifest',
  './vendor/three.min.js',
  './assets/fonts/pretendard.css',
  './assets/fonts/google.css',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png'
];

/* 폰트 · 이미지 (오프라인 완전 지원용, 실패해도 설치 계속) */
var FONTS = [
  './assets/fonts/jizBRFtNs2ka5fXjeivQ4LroWlx-6zsTjmbI.woff2',
  './assets/fonts/jizBRFtNs2ka5fXjeivQ4LroWlx-6zUTjg.woff2',
  './assets/fonts/jizHRFtNs2ka5fXjeivQ4LroWlx-6zAjgn7MsNo.woff2',
  './assets/fonts/jizHRFtNs2ka5fXjeivQ4LroWlx-6zAjjH7M.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.0.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.1.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.10.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.11.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.12.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.13.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.14.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.15.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.16.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.17.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.18.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.19.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.2.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.20.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.21.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.22.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.23.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.24.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.25.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.26.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.27.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.28.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.29.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.3.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.30.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.31.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.32.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.33.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.34.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.35.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.36.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.37.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.38.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.39.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.4.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.40.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.41.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.42.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.43.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.44.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.45.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.46.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.47.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.48.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.49.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.5.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.50.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.51.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.52.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.53.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.54.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.55.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.56.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.57.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.58.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.59.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.6.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.60.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.61.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.62.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.63.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.64.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.65.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.66.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.67.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.68.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.69.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.7.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.70.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.71.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.72.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.73.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.74.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.75.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.76.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.77.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.78.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.79.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.8.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.80.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.81.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.82.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.83.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.84.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.85.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.86.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.87.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.88.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.89.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.9.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.90.woff2',
  './assets/fonts/pretendard/PretendardVariable.subset.91.woff2',
  './assets/fonts/xn7gYHE41ni1AdIRggexSg.woff2',
  './assets/fonts/xn7gYHE41ni1AdIRggixSuXd.woff2',
  './assets/fonts/xn7gYHE41ni1AdIRggmxSuXd.woff2',
  './assets/fonts/xn7gYHE41ni1AdIRggOxSuXd.woff2',
  './assets/fonts/xn7gYHE41ni1AdIRggqxSuXd.woff2',
  './assets/fonts/xn7gYHE41ni1AdIRggSxSuXd.woff2',
];

var IMAGES = [
  './assets/img/img-01.jpg',
  './assets/img/img-02.jpg',
  './assets/img/img-03.jpg',
  './assets/img/img-04.jpg',
  './assets/img/img-05.jpg',
  './assets/img/img-06.jpg',
  './assets/img/img-07.jpg',
  './assets/img/img-08.jpg',
  './assets/img/img-09.jpg',
  './assets/img/img-10.jpg',
  './assets/img/img-11.jpg',
  './assets/img/img-12.jpg',
  './assets/img/img-13.jpg',
  './assets/img/img-14.jpg',
  './assets/img/img-15.jpg',
  './assets/img/img-16.jpg',
  './assets/img/img-17.jpg',
  './assets/img/img-18.jpg',
  './assets/img/img-19.jpg',
  './assets/img/img-20.jpg',
  './assets/img/img-21.jpg',
  './assets/img/img-22.jpg',
];

function cacheUrls(cache, urls, concurrency) {
  var i = 0;
  function chain() {
    if (i >= urls.length) return Promise.resolve();
    var url = urls[i++];
    return fetch(new Request(url, { cache: 'reload' })).then(function (res) {
      if (res && res.ok) return cache.put(url, res);
    }).catch(function () {}).then(chain);
  }
  var workers = [];
  for (var k = 0; k < concurrency; k++) workers.push(chain());
  return Promise.all(workers);
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cacheUrls(cache, CORE, 6).then(function () {
        return cacheUrls(cache, FONTS.concat(IMAGES), 10);
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf('aurora-cache-') === 0 && key !== CACHE) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  // 페이지 이동: 네트워크 우선, 실패하면 캐시된 셸
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        if (!res || !res.ok) throw new Error('network error');
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html', { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match('./') || new Response(
            '<!doctype html><meta charset="utf-8"><title>AURORA</title>' +
            '<body style="margin:0;display:grid;place-items:center;height:100vh;background:#0a0806;color:#f3b269;font-family:sans-serif">' +
            '<p>오프라인 상태입니다. 한 번 이상 방문한 뒤 다시 시도해 주세요.</p></body>',
            { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        });
      })
    );
    return;
  }

  // 정적 자산: 캐시 우선 + 백그라운드 갱신
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) {
        fetch(req).then(function (res) {
          if (res && res.status === 200 && res.type === 'basic') {
            caches.open(CACHE).then(function (cache) { cache.put(req, res.clone()); });
          }
        }).catch(function () {});
        return hit;
      }
      return fetch(req).then(function (res) {
        if (!res || !res.ok) throw new Error('network error');
        if (res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});
