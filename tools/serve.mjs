// 手元で動かすための小さなサーバー: node tools/serve.mjs → http://localhost:5178/
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };
http.createServer(async (q, s) => {
  try { const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!p.startsWith(root + path.sep)) throw 0; const b = await fs.readFile(p); s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(b); } catch { s.writeHead(404); s.end(); }
}).listen(5178, '127.0.0.1');
