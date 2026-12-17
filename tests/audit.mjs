import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'); const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(d); } }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1 });
const miss = []; pg.on('response', r => { if (r.status() === 404) miss.push(r.url().split('/').slice(-2).join('/')); });
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(300); await pg.screenshot({ path: '/tmp/shots/a_loading.png' }); await pg.waitForTimeout(2500);
for (let i = 0; i < 10; i++) { await pg.evaluate(n => { const T = window.__pfTest; T.newGame(window.TD.LEVELS[n]); T.game().gold = 300; for (let k = 0; k < 4; k++) T.game().summon(); }, i); await pg.waitForTimeout(1500); await pg.screenshot({ path: `/tmp/shots/a_lv${i + 1}.png` }); }
console.log('404:', [...new Set(miss)]); await b.close(); srv.close();
