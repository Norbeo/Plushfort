import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'); const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(d); } }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 360, height: 640 } });
await pg.addInitScript(() => { localStorage.setItem('plushfort_lang', 'fr'); });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(2500);
await pg.evaluate(() => { window.__miss = new Set(); const o = PFI18N.t; PFI18N.t = s => { const r = o(s); if (r === s && /[A-Za-z]{3}/.test(s)) window.__miss.add(s); return r; }; });
const T = 'window.__pfTest';
for (const s of ['menu', 'story', 'ups', 'shop', 'settings', 'quests', 'ach', 'spin', 'lang']) { await pg.evaluate(s => window.__pfTest.setScene(s), s); await pg.waitForTimeout(200); }
for (const m of ['td', 'merge']) { await pg.evaluate(m => window.__pfTest.gotoStory(m), m); await pg.waitForTimeout(200); }
// toutes les cartes de niveau + difficultés + parties
for (let i = 0; i < 10; i++) { await pg.evaluate(i => { const t = window.__pfTest; t.save().prog = Object.fromEntries(Array.from({ length: 10 }, (_, k) => [k + 1, 3])); t.newGame(window.TD.LEVELS[i]); const g = t.game(); g.gold = 900; for (let k = 0; k < 10; k++) g.summon(); }, i); await pg.waitForTimeout(2500); }
await pg.evaluate(() => { const t = window.__pfTest; t.startMerge(null); const g = t.game(); g.gold = 900; for (let k = 0; k < 10; k++) g.summon(); }); await pg.waitForTimeout(3000);
// défaite / victoire
for (const mode of ['lose', 'win']) { await pg.evaluate(mode => { const t = window.__pfTest; t.newGame(window.TD.LEVELS[2]); const g = t.game(); if (mode === 'lose') { g.hp = 0; } else { g.wave = g.level.waves + 1; g.spawnQ = []; g.mons = []; g.won = true; } }, mode); await pg.waitForTimeout(3500); }
const miss = await pg.evaluate(() => [...window.__miss]);
fs.writeFileSync('/tmp/miss.json', JSON.stringify(miss, null, 1)); console.log(miss.length, 'untranslated;', 'errors', JSON.stringify(errs.slice(0, 4)));
await b.close(); srv.close();
