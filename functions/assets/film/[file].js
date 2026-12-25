// Cloudflare Pages 用（GitHub Pages 不會執行）：靜態檔案不支援分段下載，Safari 和 iPhone 會播不了影片，所以由這裡分段送出。
// 也允許 GitHub Pages 上的網站載入這些影片。
export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const file = await env.ASSETS.fetch(new Request(request.url)); // 不帶 Range，拿完整檔案
  const headers = new Headers(file.headers);
  headers.set('Access-Control-Allow-Origin', '*');
  if (file.status !== 200) return new Response(file.body, { status: file.status, headers });
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', 'public, max-age=86400');
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (!m || (!m[1] && !m[2])) return new Response(request.method === 'HEAD' ? null : file.body, { headers });
  const data = await file.arrayBuffer(), size = data.byteLength;
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from > to) { headers.delete('Content-Length'); headers.set('Content-Range', `bytes */${size}`); return new Response(null, { status: 416, headers }); }
  headers.set('Content-Range', `bytes ${from}-${to}/${size}`);
  headers.set('Content-Length', String(to - from + 1));
  return new Response(request.method === 'HEAD' ? null : new Uint8Array(data, from, to - from + 1), { status: 206, headers });
}
