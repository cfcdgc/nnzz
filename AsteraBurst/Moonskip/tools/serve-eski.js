#!/usr/bin/env node
/* Static server rooted at the AsteraBurst folder (Moonskip and Snow Shaker side by side), no cache.
   node Moonskip/tools/serve.js [--port 8846]  ->  http://127.0.0.1:8846/Moonskip/game/index.html                       */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), a = process.argv.slice(2), PORT = +(a[a.indexOf('--port') + 1] || 0) || 8846;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webm': 'audio/webm', '.woff2': 'font/woff2', '.zst': 'application/zstd', '.jsonl': 'application/json', '.csv': 'text/csv' };
http.createServer((req, res) => {
  const p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split('?')[0])));
  if (!p.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end('not found'); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }); res.end(data); });
}).listen(PORT, '127.0.0.1', () => console.log('serving ' + ROOT + ' on http://127.0.0.1:' + PORT));
