// Tour complet en français : chaque écran + parties en cours, une image par écran dans /tmp/shots/tour
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'); const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(d); } }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1.5 });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
const D = '/tmp/shots/tour'; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
let n = 0; const shot = async (name, w = 350) => { await pg.waitForTimeout(w); await pg.screenshot({ path: `${D}/${String(n++).padStart(2, '0')}_${name}.png` }); };
const ev = (f, a) => pg.evaluate(f, a);
await pg.goto(`http://localhost:${srv.address().port}/`); await shot('loading', 250);
await pg.waitForTimeout(3000); await shot('lang');
await ev(() => { localStorage.setItem('plushfort_lang', 'fr'); }); await pg.reload(); await pg.waitForTimeout(3000); await shot('menu_neuf');
await ev(() => { __pfTest.gotoStory('td'); }); await shot('carte_neuve');
await ev(() => { __pfTest.newGame(TD.LEVELS[0]); }); await shot('l1_debut', 700); await shot('l1_debut2', 4500);
// sauvegarde avancée
await ev(() => { const s = __pfTest.save(); s.gems = 2340; s.tut = 1; Object.assign(s.seen, { panda: 1, penguin: 1, fox: 1, offer: 1 }); for (let i = 1; i <= 7; i++) { s.prog[i] = 1 + i % 3; s.mprog[i] = 1 + i % 3; } __pfTest.persist(); __pfTest.setScene('menu'); }); await shot('menu_avance');
for (const s of ['ups', 'shop', 'settings', 'quests', 'ach', 'spin']) { await ev(s => __pfTest.setScene(s), s); await shot(s); }
await ev(() => __pfTest.gotoStory('td')); await shot('carte_td'); await ev(() => __pfTest.gotoStory('merge')); await shot('carte_merge');
// TD en cours
const step = () => { const g = __pfTest.game(); g.gold = 4000; for (let k = 0; k < 30; k++) { g.summon(); g.autoMerge && g.autoMerge(); } g.gold = 60; };
for (const l of [3, 6, 9]) { await ev(l => __pfTest.newGame(TD.LEVELS[l]), l); await ev(step); await pg.waitForTimeout(6500); await shot('td_l' + (l + 1)); await shot('td_l' + (l + 1) + 'b', 1500); }
await ev(() => { const g = __pfTest.game(); g.wave = 7; g.wall = 0; }); await shot('defaite', 2500);
const tap = async (x, y, w) => { await pg.mouse.click(x, y); await pg.waitForTimeout(w || 200); };
await ev(l => __pfTest.newGame(TD.LEVELS[l]), 7); await ev(step); await shot('td_l8', 3500);
await ev(() => { __pfTest.newGame(TD.LEVELS[2]); }); await ev(step);
await ev(() => { const g = __pfTest.game(); g.gold = 500; for (let k = 0; k < 40 && !g.__p; k++) { g.summon(); const u = g.units.filter(Boolean); g.__p = u.some((a, i) => u.some((b, j) => j > i && g.canMerge(a, b))); } });
const cnt = () => ev(() => __pfTest.game().units.filter(Boolean).length);
const n0 = await cnt(); await tap(328, 548, 3600); const n1 = await cnt(); console.log('fusion auto (pub) :', n0, '->', n1, n1 < n0 ? 'OK' : 'ECHEC');
await tap(328, 600, 100); console.log('vitesse mémorisée :', await ev(() => JSON.parse(localStorage.getItem('plushfort_save1')).set.fast));
await pg.keyboard.press('Escape'); await shot('pause'); await pg.keyboard.press('Escape');
for (let k = 0; k < 90; k++) { const st = await ev(() => { const g = __pfTest.game(); g.wall = g.wallMax; g.mods.dmg = 400; g.gold = 999; g.summon(); return g.state; }); if (st !== 'play') break; await pg.waitForTimeout(500); }
console.log('état', await ev(() => __pfTest.game().state)); await shot('benediction', 500);
await ev(() => { const g = __pfTest.game(); g.picked = ['dmg', 'dmg', 'heal']; }); await tap(180, 180, 300); await tap(332, 63); await shot('bonus'); await tap(180, 440);
const win = async () => { for (let k = 0; k < 400; k++) { const st = await ev(() => { const g = __pfTest.game(); g.wall = g.wallMax; g.mods.dmg = 900; for (let q = 0; q < 400 && g.state === 'play'; q++) { g.gold = 999; g.summon(); g.update(0.05); g.events.length = 0; } if (g.state === 'choose') g.choose(0); return g.state; }); if (st === 'win' || st === 'over') return st; } };
const gems = () => ev(() => __pfTest.save().gems);
let a = await gems(); console.log(await win()); await shot('victoire_rejouee', 700); console.log('gemmes en rejouant le niveau 3 :', await gems() - a);
await ev(() => { __pfTest.save().prog[8] = 0; __pfTest.newGame(TD.LEVELS[7]); }); a = await gems(); await win(); await shot('victoire_neuve', 700); console.log('gemmes 1re victoire niveau 8 :', await gems() - a);
await ev(() => { __pfTest.save().seen.offer = 0; __pfTest.setScene('menu'); });
await ev(() => { __pfTest.startMerge(null); const g = __pfTest.game(); g.gold = 900; for (let k = 0; k < 14; k++) g.summon(); }); await shot('fusion', 6000);
await ev(() => { const s = __pfTest.save(); s.gems = 9000; s.ups = { wall: 5, purse: 2, dmg: 4, rate: 1, champ: 1 }; __pfTest.setScene('ups'); }); await shot('ups_achetees');
await tap(296, 324, 100); await shot('toast_achat', 200);
await ev(() => __pfTest.setScene('shop')); await tap(294, 113); await shot('achat');
await pg.keyboard.press('Escape'); await ev(() => { __pfTest.setScene('spin'); }); await tap(180, 488, 4200); await shot('roue_gagnee');
await ev(() => { __pfTest.newGame(TD.dailyLevel('2026-12-21')); }); await shot('defi', 900);
await ev(() => { __pfTest.newGame(TD.INFINITE); }); await ev(step); await shot('infini', 5000);
console.log(n, JSON.stringify(errs)); await b.close(); srv.close();
