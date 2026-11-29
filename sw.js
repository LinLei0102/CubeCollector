/* 方块收藏家 简体中文版 · GitHub Pages 子路径部署
   PREFIX 与 index.html 里的路径前缀保持一致。
   只拦截图标与图标索引；脚本/样式/字体/页面一律放行 ——
   经 SW 转发的模块 worker 响应会让 import.meta 失效，导致内部 ajv 抛 Invalid URL。 */
const PREFIX = '/CubeCollector';
const CACHE = 'cco-zh-v4';
let mapPromise = null;

function loadMap() {
  if (!mapPromise) {
    mapPromise = fetch(PREFIX + '/mirror/manifest.json').then(r => r.json()).catch(() => ({}));
  }
  return mapPromise;
}

const ICON_RE = /^\/(cubeicon|prefixbackground|prefixforeground|flagbackground|seriescollage|custombackgroundimage|boxes|static|TagIcons)(\/|$)/;

self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith(PREFIX + '/mirror/') || url.pathname === PREFIX + '/sw.js') return;
  const rel = url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) : url.pathname;
  const isIndex = rel === '/shorthandicondata.json';
  if (!isIndex && !ICON_RE.test(rel)) return;
  event.respondWith((async () => {
    if (isIndex) {
      const res = await fetch(PREFIX + '/mirror/shorthandicondata.json').catch(() => null);
      if (res && res.ok) return res;
      return fetch(req);
    }
    const map = await loadMap();
    const rec = map['https://images.cubecollector.net' + rel];
    if (rec && rec.file) {
      const name = rec.file.split(/[\\/]/).pop();
      const hit = await caches.match(PREFIX + '/mirror/' + name);
      if (hit) return hit;
      const res = await fetch(PREFIX + '/mirror/' + name).catch(() => null);
      if (res && res.ok) {
        const c = await caches.open(CACHE);
        c.put(PREFIX + '/mirror/' + name, res.clone());
        return res;
      }
    }
    try {
      const up = await fetch('https://images.cubecollector.net' + rel, { mode: 'no-cors' });
      if (up && (up.type === 'opaque' || up.ok)) return up;
    } catch (e) {}
    return fetch(req);
  })());
});