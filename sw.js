/* 方块收藏家 简体中文版：只拦截图片与图标索引请求，其余（脚本/样式/字体/页面）原样放行。
   注意：不要拦截 /assets/ 下的 worker 脚本 —— 经 SW 转发的响应会让模块 worker 的 base URL 失效，
   进而导致内部 ajv 的 new URL() 抛 Invalid URL，整个本地服务 worker 起不来。 */
const CACHE = 'cco-zh-v3';
const PREFIX = '/CubeCollector';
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
  event.respondWith((async () => {
    const rel = url.pathname;
    if (rel !== '/shorthandicondata.json' && !ICON_RE.test(rel)) {
      return fetch(req);
    }
    if (rel === '/shorthandicondata.json') {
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