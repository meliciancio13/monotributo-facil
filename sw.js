// Monotributo fácil: service worker simple. Siempre intenta la red primero (así ves la última versión)
// y si no hay conexión usa lo último guardado.
const C = "mono-v2";
const CORE = ["/valores.js", "/contacto.js", "/config.js", "/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/apple-touch-icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.hostname.endsWith("supabase.co") || u.pathname.startsWith("/api/")) return; // cuentas y pagos: siempre en vivo
  const cacheable = u.origin === self.location.origin || u.hostname === "cdn.jsdelivr.net" || u.hostname.startsWith("fonts.");
  if (!cacheable) return;
  e.respondWith(
    fetch(r).then((res) => {
      if (res.ok) { const cl = res.clone(); caches.open(C).then((c) => c.put(r, cl)); }
      return res;
    }).catch(() => caches.match(r).then((m) => m || (r.mode === "navigate" ? caches.match("/index.html") : undefined)))
  );
});
