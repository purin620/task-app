// Cadence 教員手帳：電波がなくても開けるようにするための仕組み（GitHub Pages 版だけで使う）
// アプリを更新したら VERSION を変える。古い保存分は自動で消える。
var VERSION = 'cadence-v11.12';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isFont) return; // ほかのサイトへの通信にはさわらない

  // ページ本体：まずネットから最新を取り、だめなら保存分（更新がすぐ届くように）
  var isApp = sameOrigin && /\/(index\.html)?$/.test(url.pathname);
  if (req.mode === 'navigate' && !isApp) return; // 同じ場所にある別のページ（主語・述語スロットなど）にはさわらない
  if (isApp) {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      if (res.ok) caches.open(VERSION).then(function (c) { c.put('./index.html', copy); });
      return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }

  // アイコン・フォントなど：保存分をすぐ返し、うらで新しくする
  e.respondWith(caches.open(VERSION).then(function (c) {
    return c.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
