import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'); const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(d); } }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 360, height: 640 } });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
fs.mkdirSync('/tmp/shots', { recursive: true });
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(3500);
const shot = async n => { await pg.waitForTimeout(300); await pg.screenshot({ path: `/tmp/shots/fr_${n}.png` }); };
await shot('lang'); // premier lancement
await pg.mouse.click(180, 400); // Français ?
await shot('afterlang');
for (const s of ['ups', 'shop', 'settings', 'quests', 'ach']) { await pg.evaluate(s => window.__pfTest.setScene(s), s); await shot(s); }
await pg.evaluate(() => window.__pfTest.gotoStory('td')); await shot('story');
console.log('lang', await pg.evaluate(() => PFI18N.lang), JSON.stringify(errs));
await b.close(); srv.close();
