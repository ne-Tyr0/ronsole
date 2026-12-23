// Paints the game's backgrounds once and saves them as pictures.
// Run: node docs/earth-is-full/paint/serve.mjs   then open http://localhost:8124 and press a button.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../../public/games/earth-is-full/art');
http.createServer((q, s) => {
  const name = path.basename(q.url.split('?')[0]) || 'index.html';
  if (q.method === 'PUT') { if (!/^[a-z]+(-wide)?\.webp$/.test(name)) { s.writeHead(400).end(); return; } const b = []; q.on('data', (d) => b.push(d)).on('end', () => { fs.writeFileSync(path.join(out, name), Buffer.concat(b)); s.end('ok'); }); return; }
  const f = path.join(here, name); if (!fs.existsSync(f)) { s.writeHead(404).end(); return; } s.writeHead(200, { 'content-type': name.endsWith('.js') ? 'text/javascript' : 'text/html', 'cache-control': 'no-store' }); s.end(fs.readFileSync(f));
}).listen(8124, 'localhost', () => console.log('http://localhost:8124'));
