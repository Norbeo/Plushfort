// Coût moyen d'une image (dessin seul) en combat chargé, processeur ralenti x4 pour approcher un téléphone d'entrée de gamme
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'); const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(d); } }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
await pg.addInitScript(() => { localStorage.setItem('plushfort_lang', 'fr'); const R = window.requestAnimationFrame.bind(window); window.__ft = []; window.requestAnimationFrame = f => R(t => { const a = performance.now(); f(t); window.__ft.push([a, performance.now() - a]); }); });
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(3500);
const fill = g => { };
for (const mode of ['td', 'fusion']) {
  await pg.evaluate(mode => { const t = __pfTest; t.save().tut = 1; if (mode === 'td') { t.newGame(TD.LEVELS[9]); const g = t.game(); for (let i = 0; i < 14; i++) g.addUnit(['bunny', 'kitty', 'pup', 'fox', 'penguin', 'panda'][i % 6], 3); g.mods.dmg = 0.02; g.mods.rate = 2; g.wall = g.wallMax = 9999; } else { t.startMerge(null); const g = t.game(); g.gold = 1e6; for (let i = 0; i < 20; i++) g.summon(); g.mods.dmg = 0.02; g.mods.rate = 2; g.wall = g.wallMax = 9999; } }, mode);
  await pg.waitForTimeout(12000);
  const r = await pg.evaluate(() => new Promise(ok => { window.__ft.length = 0; setTimeout(() => { const f = window.__ft; const j = f.map(x => x[1]).sort((a, b) => a - b); ok({ images: f.length, fps: +(1000 * (f.length - 1) / (f[f.length - 1][0] - f[0][0])).toFixed(1), js_ms: +(j.reduce((a, b) => a + b, 0) / j.length).toFixed(2), p95: +j[Math.floor(j.length * 0.95)].toFixed(2), ennemis: __pfTest.game().enemies.length }); }, 5000); }));
  console.log(mode, JSON.stringify(r));
}
await b.close(); srv.close();
