import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'); const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(d); } }); }).listen(0);
const port = srv.address().port; fs.mkdirSync('/tmp/shots', { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 360, height: 640 } });
const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://localhost:${port}/`); await pg.waitForTimeout(2500);
const shot = async n => { await pg.waitForTimeout(250); await pg.screenshot({ path: `/tmp/shots/${n}.png` }); };
await shot('01_menu');
for (const s of ['story', 'ups', 'shop', 'settings', 'quests', 'ach', 'spin']) { await pg.evaluate(s => window.__pfTest.setScene(s), s); await shot('02_' + s); }
await pg.evaluate(() => window.__pfTest.gotoStory('merge')); await shot('03_story_merge');
await pg.evaluate(() => window.__pfTest.newGame(null)); await pg.waitForTimeout(300);
// td level 1 : invoquer, jouer quelques secondes
await pg.evaluate(() => { window.__pfTest.setScene('menu'); });
await pg.evaluate(async () => { const T = window.__pfTest; const L = window.TD.LEVELS[0]; T.newGame(L); const g = T.game(); g.gold = 500; for (let i = 0; i < 6; i++) g.summon(); });
await pg.waitForTimeout(6000); await shot('04_td');
await pg.evaluate(() => { const T = window.__pfTest; T.startMerge(null); const g = T.game(); g.gold = 500; for (let i = 0; i < 8; i++) g.summon(); });
await pg.waitForTimeout(6000); await shot('05_merge');
console.log('errors:', JSON.stringify(errs.slice(0, 8)));
await b.close(); srv.close();
