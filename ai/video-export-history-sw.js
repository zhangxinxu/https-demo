/* 只服务于同目录下的 video-export-history-demo.html 这个演示页
 *
 * 职责单一：拦截同目录下 video-export-history/ 前缀的请求，
 * 把 CacheStorage 里存好的视频当成一个真实文件吐回去 ——
 * 页面里那个「磁盘上并不存在」的 URL 因此也能取到视频，
 * 由页面交给浏览器下载，记录也就留在了浏览器自己的下载历史里。
 *
 * 脚本必须和演示页放同一目录（或更上层）：SW 的 scope 不能超出脚本所在目录，
 * 只有这样页面才会被它接管，页面里那次 fetch 才会进到下面的 fetch 事件。
 * （下载请求本身不进 SW，所以页面是用 fetch 取数据、再走 Blob 下载的）
 */

const CACHE_NAME = 'video-export-cache-v1';
const PREFIX = new URL('video-export-history/', self.location.href).href;

self.addEventListener('install', (event) => {
  /* 装好就激活，不用等旧 worker 退场 */
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  /* 立刻接管已经打开的页面，页面那边就不用刷新才能拿到 controller */
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  /* 只管自己这一亩三分地，其他请求完全放行 */
  if (!url.startsWith(PREFIX)) return;
  if (event.request.method !== 'GET') return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    /* 用 URL 字符串匹配：下载请求的 mode、headers 跟存进去时不一定一致 */
    const cached = await cache.match(url);
    if (cached) return cached;

    return new Response('这个视频不在缓存里，或者已经被清掉了。', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  })());
});
