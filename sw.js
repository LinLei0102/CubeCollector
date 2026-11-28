/* 方块收藏家 简体中文版：把 /cubeicon/... 这类同源请求映射到 /mirror/ 下的镜像文件 */
const CACHE = 'cco-zh-v2';
const PREFIX = '/CubeCollector.github.io';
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
  event.respondWith((async () => {
    const map = await loadMap();
    const rel = url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) : url.pathname;
    const key = 'https://images.cubecollector.net' + rel;
    const rec = map[key];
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
    return fetch(req);
  })());
});