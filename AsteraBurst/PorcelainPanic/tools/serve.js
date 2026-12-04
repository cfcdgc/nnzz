#!/usr/bin/env node
/* Static server rooted at the game's folder (qa pages, release folders, the game without an RGS):
     node tools/serve.js [--port 8681] [--kok <folder>]        http://127.0.0.1:8681/game/index.html                 */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { ROOT, AYAR, args } = require('./ortak.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webm': 'audio/webm', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
function baslat(o) {
  const kok = path.resolve((o && o.kok) || ROOT), port = (o && o.port) || AYAR.port + 1;
  const srv = http.createServer((req, res) => {
    let p; try { p = path.normalize(path.join(kok, decodeURIComponent(req.url.split('?')[0]))); } catch (e) { res.writeHead(400); res.end(); return; }
    if (!p.startsWith(kok)) { res.writeHead(403); res.end(); return; }
    fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end('not found'); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }); res.end(data); });
  });
  return new Promise((res, rej) => { srv.on('error', rej); srv.listen(port, '127.0.0.1', () => res({ port, kok, kapat: () => new Promise(r => { if (srv.closeAllConnections) srv.closeAllConnections(); srv.close(() => r()); }) })); });
}
module.exports = { baslat };
if (require.main === module) { const A = args(); baslat({ port: +(A.port || 0) || undefined, kok: A.kok }).then(s => console.log('serving ' + s.kok + ' on http://127.0.0.1:' + s.port)).catch(e => { console.error(String(e.message || e)); process.exit(1); }); }
