// Chapitre 2 : ouverture à 20 étoiles, carte, 5 niveaux de nuit, monstres, boss
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
const sv = spawn('python3', ['-m', 'http.server', '8125', '-d', 'dist'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), pg = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1.5 });
const errs = []; pg.on('pageerror', e => errs.push(String(e))); let ko = 0; const D = '/tmp/shots/ch2'; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const ev = (f, a) => pg.evaluate(f, a), wait = t => pg.waitForTimeout(t), shot = n => pg.screenshot({ path: `${D}/${n}.png` }), tap = async (x, y, w = 350) => { await pg.mouse.click(x, y); await wait(w); }, sc = () => ev(() => __pfDebug().scene);
const ok = (n, c, x) => { console.log((c ? 'OK    ' : 'ECHEC ') + n + (x !== undefined ? ' : ' + JSON.stringify(x) : '')); if (!c) ko++; };
await pg.addInitScript(() => localStorage.setItem('plushfort_lang', 'fr')); await pg.goto('http://localhost:8125/'); await wait(3500);
await ev(() => { const s = __pfTest.save(); s.tut = 1; Object.assign(s.seen, { offer: 1, fox: 1, penguin: 1, panda: 1 }); for (const k of PF.DEF_IDS) s.evo[k] = 4; for (let i = 1; i <= 6; i++) s.prog[i] = 3; __pfTest.gotoStory('td'); }); await wait(400);
await tap(319, 162); await shot('1_verrouille'); await tap(250, 607); ok('fermé à 18 étoiles', await sc() === 'story');
await ev(() => { __pfTest.save().prog[7] = 2; }); await wait(200); await shot('2_ouvert'); await tap(250, 607, 800); ok('ouvert à 20 étoiles, niveau 11 lancé', await ev(() => __pfTest.game().level.id === 11), await sc());
for (const l of [10, 11, 12, 13, 14]) { await ev(l => { __pfTest.newGame(TD.LEVELS[l]); const G = __pfTest.game(); for (let i = 0; i < 14; i++) G.addUnit(PF.DEF_IDS[i % 6], 1 + i % 5); G.mods.dmg = 0.05; G.wall = G.wallMax = 999; G.wave = l === 14 ? 19 : 7; G.startWave(); G.spawnQ.unshift({ k: 'quill', gap: .5 }, { k: 'beetle', gap: .5 }, { k: 'lumoth', gap: .4 }, { k: 'slime', gap: .4 }, ...(l === 14 ? [{ k: 'owl', gap: 1 }] : [])); }, l); await wait(9000); await shot('n' + (l + 1)); }
ok('la Reine Hibou est en jeu', await ev(() => __pfTest.game().enemies.some(e => e.kind === 'owl')));
ok('bouclier : 6 premiers coups amortis', await ev(() => { const g = new TD.TDGame({ level: TD.LEVELS[12], map: TD.buildMap(TD.MAPDEFS[12].path, { roadHalf: 17, slots: 14 }), seed: 3 }); g.spawn({ k: 'beetle' }); return g.enemies[0].sh === 6; }));
await ev(() => { const s = __pfTest.save(); s.prog[15] = 0; const G = __pfTest.game(); G.stars = 2; G.state = 'win'; }); await wait(2500); await shot('victoire15'); ok('niveau 15 enregistré', await ev(() => __pfTest.save().prog[15] === 2));
await ev(() => { __pfTest.newGame(TD.LEVELS[10]); const G = __pfTest.game(); G.wave = 3; G.startWave(); }); await wait(400); await pg.reload(); await wait(3500); await tap(180, 356, 500); ok('reprise d’une partie du chapitre 2', await ev(() => __pfTest.game().level.id === 11 && __pfTest.game().wave === 4));
console.log(JSON.stringify(errs)); if (errs.length) ko++; await b.close(); sv.kill(); process.exit(ko ? 1 : 0);
