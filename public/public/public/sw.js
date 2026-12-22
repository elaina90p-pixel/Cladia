// Cladia service worker
// 1) Notifikasi (tidak berubah)
// 2) Menyimpan file app di HP supaya terbuka cepat, dan tetap bisa dibuka saat sinyal jelek atau mati.
//    Chat dan suara (/api/...) tidak pernah disimpan, jadi tetap butuh internet.

const VERSION = "v1";                 // naikkan (v2, v3, ...) kalau ingin memaksa semua simpanan dibersihkan
const CORE_CACHE = "cladia-core-" + VERSION;
const MEDIA_CACHE = "cladia-media-" + VERSION;
const NET_TIMEOUT = 2500;             // ms. Kalau server lebih lambat dari ini, pakai salinan tersimpan

// File inti yang disimpan saat app pertama kali dibuka
const PRECACHE = [
  "/", "/cladia-v110.css", "/cladia-v110.js", "/cladia-smooth.css", "/cladia-smooth.js",
  "/location-connect.js", "/daily-companion.js", "/notif.js", "/manifest.webmanifest", "/icon-192.png", "/icon-192.png?v=3",
];
const MEDIA_RE = /\.(png|jpe?g|webp|gif|svg|ico|woff2?|ttf|otf)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then((cache) => Promise.all(PRECACHE.map((u) => cache.add(new Request(self.location.origin + u, { cache: "reload" })).catch(() => {}))))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith("cladia-") && k !== CORE_CACHE && k !== MEDIA_CACHE)
        .map((k) => caches.delete(k))))
      .catch(() => {})
      .then(() => self.clients.claim())
  );
});

function offlineResponse(isPage) {
  if (!isPage) return new Response("", { status: 504 });
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Cladia</title><body style="font-family:system-ui;background:#0b0720;color:#f1edff;display:flex;' +
    'align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;padding:24px">' +
    "<div><h2>Kamu sedang offline</h2><p>Sambungkan internet, lalu buka Cladia lagi ya.</p></div>",
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

// Utamakan server (supaya update langsung muncul). Kalau lambat, error, atau server
// mengirim halaman galat (mis. 404 saat deploy), pakai salinan tersimpan.
function networkFirst(req, cacheName, key, isPage) {
  key = key || req;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (res) => { if (!settled && res) { settled = true; resolve(res); } };
    const timer = setTimeout(() => { caches.match(key).then(finish).catch(() => {}); }, NET_TIMEOUT);
    fetch(req).then((res) => {
      clearTimeout(timer);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(cacheName).then((c) => c.put(key, copy)).catch(() => {});
        finish(res);
      } else {
        caches.match(key).then((hit) => finish(hit || res || offlineResponse(isPage))).catch(() => finish(res));
      }
    }).catch(() => {
      clearTimeout(timer);
      caches.match(key).then((hit) => finish(hit || offlineResponse(isPage))).catch(() => finish(offlineResponse(isPage)));
    });
  });
}

// Gambar dan font: tampilkan simpanan dulu, perbarui diam-diam di belakang
function staleWhileRevalidate(event, req, cacheName) {
  const update = fetch(req).then((res) => {
    if (res && (res.ok || res.type === "opaque")) {
      const copy = res.clone();
      caches.open(cacheName).then((c) => c.put(req, copy)).catch(() => {});
    }
    return res;
  }).catch(() => null);
  event.waitUntil(update);
  // Cari yang persis sama; kalau tidak ada, cari yang sama tanpa melihat bagian ?v=...
  return caches.match(req)
    .then((hit) => hit || caches.match(req, { ignoreSearch: true }))
    .then((hit) => hit || update.then((res) => res || offlineResponse(false)));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && url.pathname.startsWith("/api/")) return;   // chat, suara, sinkron: selalu ke server

  if (!sameOrigin) {
    if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
      event.respondWith(staleWhileRevalidate(event, req, MEDIA_CACHE));
    }
    return;
  }

  if (req.mode === "navigate") {
    // Semua pintu masuk ke app (/, /?aksi=chat, dll.) memakai satu salinan halaman
    if (url.pathname === "/" || url.pathname === "/index.html") {
      event.respondWith(networkFirst(req, CORE_CACHE, new Request(url.origin + "/"), true));
    } else {
      event.respondWith(networkFirst(req, CORE_CACHE, req, true));
    }
    return;
  }

  if (MEDIA_RE.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(event, req, MEDIA_CACHE));
    return;
  }

  event.respondWith(networkFirst(req, CORE_CACHE, req, false));
});

// ===== Notifikasi (tidak berubah) =====
self.addEventListener("push", (event) => {
  let data = { title: "Cladia", body: "Ada pengingat untukmu" };
  try {
    if (event.data) data = event.data.json();
  } catch (e) {}
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: data.tag || "cladia",
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c) return c.focus();
      }
      return self.clients.openWindow("/");
    })
  );
});
