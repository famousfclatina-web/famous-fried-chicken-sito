/* Service worker della webapp Famous.
   - Codice e dati del menu: prima la rete (così prezzi e disponibilità sono sempre quelli di oggi), cache se offline.
   - Foto e font: prima la cache, poi la rete.
   - Qromo e gli altri siti esterni non passano di qui: gli ordini vanno sempre in diretta. */
const VERSION = 'famous-app-v33';
// I file con ?v= devono avere la stessa versione scritta in app/index.html
const SHELL = [
  './',
  './index.html',
  './app.css',
  './app.js?v=20270101',
  './app-config.js',
  './i18n.js',
  './menu-i18n.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon-red.png',
  './icons/wordmark-app.png',
  './img/card-lockup-famous.png',
  './img/card-lockup-student.png',
  './img/card-strip-famous.png',
  './img/card-strip-student.png',
  '../assets/css/brand.css',
  '../assets/css/forms.css?v=20270101',
  '../assets/js/forms.js',
  '../assets/js/menu-data.js',
  '../assets/js/allergens-data.js',
  '../assets/js/menu-logic.js?v=20261228',
  '../assets/js/hours.js?v=20261228',
  '../assets/fonts/archivo-var.woff2',
  '../assets/fonts/obviously-narrow-black.woff2',
  '../assets/fonts/obviously-narrow-bold.woff2',
  '../assets/fonts/retrofunk.woff2',
  '../assets/img/brand/wordmark.png',
  '../assets/img/brand/wordmark-white.png',
  '../assets/img/brand/mascot.png',
  '../assets/img/brand/tray-pattern.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isStatic(url) {
  return /\.(webp|png|jpg|jpeg|svg|woff2|pdf)$/i.test(url.pathname);
}

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') return cache.match('./index.html');
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Qromo, Deliveroo, Maps: sempre dalla rete
  event.respondWith(isStatic(url) ? cacheFirst(request) : networkFirst(request));
});

// Notifiche dell'app: Famous Days alle 12:00 e, con la carta collegata, le comunicazioni della carta
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  // Titolo fisso "Famous Fried Chicken": l'iPhone aggiunge da solo "from Famous App"
  event.waitUntil(self.registration.showNotification('Famous Fried Chicken', {
    body: data.body || '',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    data: { url: /^\/app\//.test(data.url || '') ? data.url : (/^\/c\//.test(data.url || '') ? '/app/#/card' : '/app/#/home') },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data && event.notification.data.url || '/app/#/home', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.url.includes('/app/'));
    if (open) { open.navigate(target).catch(() => {}); return open.focus(); }
    return self.clients.openWindow(target);
  }));
});
