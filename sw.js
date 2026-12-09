/* =========================================================
   THE VELMORIC CODEX — sw.js (service worker)
   Network-first dengan batas waktu untuk file situs sendiri:
   versi terbaru saat online, dan cepat jatuh ke salinan
   tersimpan bila koneksi lambat atau mati.
   Data Firestore di-cache terpisah oleh SDK Firebase.
   NAIKKAN nomor CACHE setiap kali daftar SHELL berubah.
========================================================= */

const CACHE = "velmoric-shell-v5";
const NETWORK_TIMEOUT_MS = 4000;

const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "css/style.css",
  "css/features.css",
  "css/luxe.css",
  "js/accounts.js",
  "js/app.js",
  "js/auth.js",
  "js/community.js",
  "js/dialog.js",
  "js/editor.js",
  "js/firebase.js",
  "js/icons.js",
  "js/library.js",
  "js/map.js",
  "js/markup.js",
  "js/media-cache.js",
  "js/media.js",
  "js/moderator.js",
  "js/motion.js",
  "js/music-player.js",
  "js/owner.js",
  "js/panels.js",
  "js/relations.js",
  "js/schema.js",
  "js/sfx.js",
  "js/storage.js",
  "js/theme-core.js",
  "js/theme.js",
  "js/ui.js",
  "js/utils.js",
  "js/views/account.js",
  "js/views/article.js",
  "js/views/comments.js",
  "js/views/common.js",
  "js/views/form.js",
  "js/views/home.js",
  "js/views/moderator.js",
  "js/views/owner.js",
  "js/views/pages.js",
  "js/views/theme.js"
];

self.addEventListener("install", event => {
  // Satu file gagal tidak boleh menggagalkan seluruh instalasi.
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.allSettled(SHELL.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);

    fetch(request).then(
      response => { clearTimeout(timer); resolve(response); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);

  // Hanya GET dari situs sendiri; Firebase & CDN dibiarkan.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  event.respondWith(
    fetchWithTimeout(request, NETWORK_TIMEOUT_MS)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then(hit => hit || (request.mode === "navigate" ? caches.match("index.html") : undefined))
      )
      .then(response => response || new Response("Offline", { status: 503 }))
  );
});
