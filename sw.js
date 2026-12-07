// fast start: versioned files (?v=) and CDN libraries come from cache instantly;
// pages are network-first with a short timeout, falling back to cache when slow or offline
const CACHE = 'tahaddi-v1241b17';
const IMG = 'tahaddi-img2'; /* v1235df: fresh picture cache (old one could hold broken copies on iPhone) */ /* v896: pictures live in their own cache that survives new versions, so islands don't load again one by one after an update */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
const put = (r, res) => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(CACHE).then(ch => ch.put(r, c)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const cdn = u.hostname === 'cdn.jsdelivr.net';
  if (u.origin !== location.origin && !cdn) return;
  if (u.origin === location.origin && /^\/story(\/|$)/.test(u.pathname)) return; // v1211: the story page is served straight from the network
  // v629: images and fonts show from cache at once and refresh in the background (no late icons)
  if (!cdn && (r.destination === 'image' || r.destination === 'font')) {
    e.respondWith(caches.match(r).then(m => {
      const get = () => fetch(r).then(res => { if (res && res.ok) { const cl = res.clone(); caches.open(IMG).then(ch => ch.put(r, cl)); } return res; });
      /* v1235de: a dropped connection retries once instead of leaving a blank picture */
      const net = get().catch(() => new Promise(ok => setTimeout(ok, 700)).then(get));
      if (m) { if (!u.searchParams.has('v')) e.waitUntil(net.catch(() => {})); return m; }
      return net;
    }));
    return;
  }
  if (cdn || u.searchParams.has('v')) {
    // cache-first; refresh CDN copies in the background
    e.respondWith(caches.match(r).then(m => {
      if (m && !cdn) return m;
      const net = fetch(r).then(res => put(r, res));
      if (m) { e.waitUntil(net.catch(() => {})); return m; }
      return net;
    }));
    return;
  }
  e.respondWith(new Promise(resolve => {
    let done = false;
    const fallback = () => caches.match(r).then(m => m || caches.match('index.html'));
    const t = setTimeout(() => fallback().then(m => { if (m && !done) { done = true; resolve(m); } }), 1200);
    fetch(r, { cache: 'no-cache' }).then(res => { put(r, res); clearTimeout(t); if (!done) { done = true; resolve(res); } })
      .catch(() => { clearTimeout(t); fallback().then(m => { if (!done) { done = true; resolve(m || Response.error()); } }); });
  }));
});
// v175 daily reminder (web push)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'تحدي الستين', { body: d.body || 'باقي لك جولة اليوم', icon: 'icon-192.png?i=11', badge: 'icon-192.png?i=11', tag: d.tag || 'mc-daily', data: { url: d.url || './' }, lang: 'ar', dir: 'rtl' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) { if ('focus' in c) return c.focus(); } return self.clients.openWindow(url); }));
});
