// BinBin daily service worker: push notifications + offline copies.
// - The page itself is NOT handled here: the browser always loads it straight from the site.
//   (2026-11-26: serving the page from the worker left the iPhone home-screen app on a blank white screen.)
// - Article / quiz JSON from this site: network first, cached copy offline (so stories you already opened still work).
// - Pictures, icons and fonts: served from the cache at once and refreshed in the background.
// Nothing from Firebase or other sites is touched.
const DATA = "binbin-data", ART = "binbin-art";
const MAX = { [DATA]: 250, [ART]: 400 };
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (![DATA, ART].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

let trimAt = 0;
async function trim(name) {
  const c = await caches.open(name), keys = await c.keys(), max = MAX[name] || 200;
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}
async function put(name, req, res) {
  if (!res || !res.ok || res.type === "opaque") return;
  try {
    const c = await caches.open(name); await c.put(req, res);
    // listing every cached key after each picture was heavy on iPhone; tidy up at most once a minute
    if (Date.now() - trimAt > 60000) { trimAt = Date.now(); trim(name); }
  } catch (_) {}
}

async function netFirst(req) {
  const u = new URL(req.url), key = u.origin + u.pathname;   // ?t= cache-busters share one copy
  try { const r = await fetch(req); put(DATA, key, r.clone()); return r; }
  catch (e) { const hit = await caches.match(key, { cacheName: DATA }); if (hit) return hit; throw e; }
}
// Pictures (2026-12-01): pictures sometimes stayed blank on iPhone. Every picture used to be downloaded again in the
// background each time a page drew it, and a single failed download gave the page an error with no second try.
// Now: a cached picture is used as is (checked again at most every 12 hours), a failed download is retried once,
// and the page's own retry marker (?rt=) shares the same cached copy.
const ART_FRESH = 12 * 3600 * 1000;
function artKey(req) {
  const u = new URL(req.url); u.searchParams.delete("rt"); return u.href;
}
async function netRetry(req) {
  try { return await fetch(req); }
  catch (e) { await new Promise(r => setTimeout(r, 600)); return fetch(req); }
}
async function cacheFirst(req) {
  const key = artKey(req);
  const hit = await caches.match(key, { cacheName: ART }).catch(() => null);
  if (hit) {
    const age = Date.now() - (Date.parse(hit.headers.get("date") || "") || 0);
    if (age > ART_FRESH) fetch(key).then(r => put(ART, key, r)).catch(() => {});
    return hit;
  }
  try { const r = await netRetry(key === req.url ? req : key); put(ART, key, r.clone()); return r; }
  catch (e) { return Response.error(); }
}

self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET" || req.headers.has("range")) return;
  const u = new URL(req.url), same = u.origin === self.location.origin;
  if (req.mode === "navigate") return;   // never answer page loads from the worker
  if (same && /\.json$/.test(u.pathname) && !/\/version\.json$/.test(u.pathname)) return e.respondWith(netFirst(req));
  if ((same && /\.(png|jpe?g|webp|svg|gif|ico|woff2?)$/.test(u.pathname)) || u.host === "fonts.gstatic.com" || u.host === "fonts.googleapis.com") return e.respondWith(cacheFirst(req));
});

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "BinBin daily", {
    body: d.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.tag || "news",
    data: { url: d.url || "./" },
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.startsWith(self.registration.scope) && "focus" in w) return w.focus();
    return self.clients.openWindow(url);
  }));
});
