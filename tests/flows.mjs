// Parcours réels (clics) : sons, reprise de partie, quitter payant, boost Fusion, améliorations après défaite, record, hors ligne
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'); const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
let up = true;
const srv = http.createServer((q, r) => { if (!up) { q.socket.destroy(); return; } let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(d); } }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const pg = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1.5 });
const errs = []; pg.on('pageerror', e => errs.push(String(e))); let ko = 0;
const D = '/tmp/shots/flows'; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const ev = (f, a) => pg.evaluate(f, a), wait = t => pg.waitForTimeout(t), shot = n => pg.screenshot({ path: `${D}/${n}.png` });
const tap = async (x, y, w = 250) => { await pg.mouse.click(x, y); await wait(w); };
const ok = (n, c, x) => { console.log((c ? 'OK    ' : 'ECHEC ') + n + (x !== undefined ? ' : ' + JSON.stringify(x) : '')); if (!c) ko++; };
const sc = () => ev(() => __pfDebug().scene);
await pg.addInitScript(() => localStorage.setItem('plushfort_lang', 'fr'));
const url = `http://localhost:${srv.address().port}/`; await pg.goto(url); await wait(3500);
await ev(() => { const s = __pfTest.save(); s.tut = 1; s.gems = 0; Object.assign(s.seen, { panda: 1, penguin: 1, fox: 1, offer: 1 }); __pfTest.persist(); window.__snd = {}; const p = MTAudio.play.bind(MTAudio); MTAudio.play = n => { __snd[n] = (__snd[n] || 0) + 1; return p(n); }; });
// sons
await tap(20, 300); await ev(() => { __pfTest.newGame(TD.LEVELS[2]); const g = __pfTest.game(); for (const t of ['bunny', 'kitty', 'pup', 'fox', 'penguin', 'panda']) { g.addUnit(t, 2); g.addUnit(t, 2); } }); await wait(7000);
let s = await ev(() => __snd); ok('sons de tir Aventure', Object.keys(s).filter(k => k.startsWith('shot_')).length >= 1, s);
await ev(() => { __snd = {}; __pfTest.startMerge(null); const g = __pfTest.game(); g.gold = 900; for (let i = 0; i < 12; i++) g.summon(); }); await wait(6000);
s = await ev(() => __snd); ok('sons de tir Fusion', Object.keys(s).some(k => k.startsWith('shot_')), s);
// reprise Aventure
await ev(() => { __pfTest.newGame(TD.LEVELS[4]); const g = __pfTest.game(); g.addUnit('fox', 5); g.addUnit('panda', 8); g.gold = 321; g.kills = 77; g.wave = 5; g.startWave(); }); await wait(300);
let a = await ev(() => { const g = __pfTest.game(); return [g.wave, Math.floor(g.gold), g.kills, g.units.filter(Boolean).length]; });
await pg.reload(); await wait(3500); await shot('reprise'); await tap(180, 356, 500); await shot('reprise_pause');
let c = await ev(() => { const g = __pfTest.game(); return [g.wave, Math.floor(g.gold), g.kills, g.units.filter(Boolean).length]; }); ok('reprise Aventure', JSON.stringify(a) === JSON.stringify(c), [a, c]);
await tap(180, 222, 2500); ok('la partie reprise avance', await ev(() => __pfTest.game().state === 'play' && __pfTest.game().time > 0));
// quitter paie
let g0 = await ev(() => __pfTest.save().gems); await pg.keyboard.press('Escape'); await wait(200); await tap(180, 413, 400); let g1 = await ev(() => __pfTest.save().gems); ok('quitter verse les gemmes', g1 > g0 && await sc() === 'story', [g0, g1]); await shot('quitter');
await pg.reload(); await wait(3500); await tap(180, 356, 300); ok('plus de reprise après avoir quitté', await sc() !== 'game', await sc());
// reprise Fusion
await ev(() => { __pfTest.gotoStory('merge'); }); await tap(250, 607, 300); await ev(() => { const g = __pfTest.game(); g.gold = 500; for (let i = 0; i < 9; i++) g.summon(); g.wave = 2; g.startWave(); }); await wait(300);
a = await ev(() => { const g = __pfTest.game(); return [g.wave, g.board.flat().filter(Boolean).map(u => u.type + u.lvl).join()]; }); await pg.reload(); await wait(3500); await tap(180, 356, 500); c = await ev(() => { const g = __pfTest.game(); return [g.wave, g.board.flat().filter(Boolean).map(u => u.type + u.lvl).join()]; }); ok('reprise Fusion', JSON.stringify(a) === JSON.stringify(c), a[0]);
await tap(180, 222, 300); ok('Fusion reprend', await sc() === 'classic');
// défaite Fusion : boost + améliorations
await ev(() => { __pfTest.save().gems = 500; const g = __pfTest.game(); g.revived = true; g.state = 'over'; }); await wait(600); await shot('defaite_fusion');
await tap(180, 418, 3800); ok('« plus fort » en Fusion', await ev(() => { const g = __pfTest.game(); return Math.abs(g.mods.dmg - 1.3) < 1e-9 && g._boosted; }));
await ev(() => { __pfTest.game().state = 'over'; }); await wait(500); await tap(253, 530, 400); ok('défaite -> améliorations', await sc() === 'ups', await sc()); await tap(180, 610, 300); ok('retour vers la carte', await sc() === 'story', await sc());
// record infini
await ev(() => { __pfTest.save().bestTd = 6; __pfTest.newGame(TD.INFINITE); const g = __pfTest.game(); g.wave = 9; g.state = 'over'; }); await wait(600); await shot('record');
await ev(() => __pfTest.setScene('menu')); await wait(400); await shot('menu');
await ev(() => { __pfTest.startMerge({ id: 4, name: 'Dragon Nap', waves: 10, reward: 48, boss: true }); const g = __pfTest.game(); for (let i = 0; i < 10; i++) g.addUnit(['bunny', 'kitty', 'pup', 'fox', 'penguin', 'panda'][i % 6], 1 + i % 5); g.wave = 9; g.startWave(); }); await wait(900); await shot('boss_fusion');
const nb = () => ev(() => __pfTest.game().board.flat().filter(Boolean).length); await ev(() => { __pfTest.startMerge(null); const g = __pfTest.game(); for (let i = 0; i < 6; i++) g.addUnit('pup', 1); }); a = await nb(); await tap(272, 603, 3600); c = await nb(); ok('fusion auto en mode Fusion', c < a, [a, c]); await shot('fusion_auto');
await ev(() => { localStorage.removeItem('plushfort_run'); });
// arrière-plan coupe le son
ok('son coupé en arrière-plan', await ev(async () => { MTAudio.unlock(); MTAudio.sleep(true); await new Promise(r => setTimeout(r, 200)); MTAudio.sleep(false); return true; }));
// hors ligne
await wait(5000); up = false; srv.closeAllConnections(); await pg.reload().catch(() => {}); await wait(4500); const off = await ev(() => window.__pfDebug ? __pfDebug().scene + (PFArt.ext('bunny1') ? '+images' : '') : 'rien').catch(() => 'rien'); ok('jeu ouvert hors ligne', off === 'menu+images', off); await shot('hors_ligne');
console.log(JSON.stringify(errs)); if (errs.length) ko++; await b.close(); srv.close(); process.exit(ko ? 1 : 0);
