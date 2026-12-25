// 인터넷이 없어도 열리게 화면 파일을 보관한다. 연결되면 항상 새 파일을 먼저 쓴다. 기록은 Firestore가 따로 보관한다.
const CACHE = 'campus-1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'vendor/firebase-app-compat.js', 'vendor/firebase-auth-compat.js', 'vendor/firebase-firestore-compat.js',
  ...['config', 'holidays', 'calc', 'data', 'life', 'kinds', 'core', 'home', 'calendar', 'school', 'plan', 'army', 'career', 'hiring', 'notes', 'guide', 'cloud', 'main'].map(f => f + '.js')];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('campus-') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  const own = u.origin === location.origin, font = u.hostname === 'cdn.jsdelivr.net'; if (!own && !font) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request, {ignoreSearch: own});
    if (hit && (font || u.pathname.includes('/vendor/'))) return hit;
    const net = fetch(e.request, own ? {cache: 'no-cache'} : {}).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    net.catch(() => {}); return Promise.race([net, new Promise(r => setTimeout(r, 3000, hit))]).catch(() => hit);
  })());
});
