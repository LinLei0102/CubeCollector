/* 方块收藏家 简体中文版：把 /cubeicon/... 这类同源请求映射到 /mirror/ 下的镜像文件；
   镜像没有的（前缀组合层等）在联网时回源，保证图标齐全。 */
const CACHE = 'cco-zh-v3';
const PREFIX = '/CubeCollector';
let mapPromise = null;

function loadMap() {
  if (!mapPromise) {
    mapPromise = fetch(PREFIX + '/mirror/manifest.json').then(r => r.json()).catch(() => ({}));
  }
  return mapPromise;
}

self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith(PREFIX + '/mirror/') || url.pathname === PREFIX + '/sw.js') return;
  const PREFIX = '';
  event.respondWith((async () => {
    const rel = PREFIX && url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) : url.pathname;
    const map = await loadMap();
    const rec = map['https://images.cubecollector.net' + rel];
    if (rec && rec.file) {
      const name = rec.file.split(/[\\/]/).pop();
      const hit = await caches.match(PREFIX + '/mirror/' + name);
      if (hit) return hit;
      const res = await fetch(PREFIX + '/mirror/' + name);
      if (res.ok) {
        const c = await caches.open(CACHE);
        c.put(PREFIX + '/mirror/' + name, res.clone());
        return res;
      }
    }
    if (rel === '/shorthandicondata.json') {
      const res = await fetch(PREFIX + '/mirror/shorthandicondata.json');
      if (res.ok) return res;
    }
    if (/^\/(cubeicon|prefixbackground|prefixforeground|flagbackground|seriescollage|custombackgroundimage|boxes|static|TagIcons)\//.test(rel)) {
      try {
        const up = await fetch('https://images.cubecollector.net' + rel, { mode: 'no-cors' });
        if (up && (up.type === 'opaque' || up.ok)) return up;
      } catch (e) {}
    }
    return fetch(req);
  })());
});