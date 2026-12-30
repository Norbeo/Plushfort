'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx0 = { console, Math }; ctx0.globalThis = ctx0; ctx0.window = ctx0; ctx0.module = { exports: {} }; vm.createContext(ctx0);
['../public/game/content.js', '../public/game/logic.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), ctx0));
// Simulation : un bot joue des centaines de parties pour vérifier l'équilibrage et la logique.
const { Game, CFG } = ctx0.MT;

function botMerge(g) {
  // fusionne toute paire disponible (priorité aux plus bas niveaux)
  let did = true;
  while (did) {
    did = false;
    const cells = [];
    for (let r = 0; r < CFG.ROWS; r++) for (let c = 0; c < CFG.COLS; c++) if (g.board[r][c]) cells.push([r, c, g.board[r][c]]);
    cells.sort((a, b) => a[2].lvl - b[2].lvl);
    outer:
    for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
      if (g.canMerge(cells[i][2], cells[j][2])) { g.move(cells[i][0], cells[i][1], cells[j][0], cells[j][1]); did = true; break outer; }
    }
  }
}

function play(seed, skill, hpMul, goal, setup, level) {
  const g = new Game(seed, level); if (hpMul) g.hpMul = hpMul; if (setup) setup(g);
  const dt = 1 / 30;
  let react = 0, t = 0;
  while (g.state !== 'over' && t < 3600 && !(goal && (g.wave > goal || (g.state === 'choose' && g.wave >= goal)))) {
    t += dt;
    react -= dt;
    if (g.state === 'choose') {
      // skill 1 = choix aléatoire ; sinon préfère dmg/rate/free/gold
      const pref = ['dmg', 'rate', 'free', 'luck', 'gold', 'heal', 'slow', 'disc'];
      let idx = 0;
      if (skill > 0) {
        let bestI = 0, bestP = 99;
        g.choices.forEach((c, i) => { const p = pref.indexOf(c.id); if (p < bestP) { bestP = p; bestI = i; } });
        idx = bestI;
      } else idx = Math.floor(g.rng() * g.choices.length);
      g.choose(idx);
      continue;
    }
    if (react <= 0) {
      react = skill > 0 ? 0.4 : 1.5;
      if (g.adLeft > 0) g.adReward();
      while (g.summon()) { /* dépense tout */ }
      botMerge(g);
    }
    g.update(dt);
    // invariants
    if (!(g.gold >= 0) || !(g.wall >= 0) || Number.isNaN(g.gold)) throw new Error('invariant cassé');
  }
  return { won: !!goal && g.state !== 'over' && g.wave >= goal, wave: g.wave, kills: g.kills, merges: g.merges, time: t };
}

function stats(arr) {
  arr.sort((a, b) => a - b);
  const q = p => arr[Math.floor(p * (arr.length - 1))];
  return `min ${q(0)} | p25 ${q(.25)} | médiane ${q(.5)} | p75 ${q(.75)} | max ${q(1)}`;
}

/* Niveaux du mode Fusion : MUL="11:2.4" UP=none|mid|max|plus N=40 node tools/sim.cjs
   Sans MUL/WV, les valeurs réelles viennent de logic.js : on ne peut plus simuler autre chose que le jeu. */
if (process.argv[2] === 'niveaux') {
  const LV = ctx0.MT.MLEVELS, wv = process.env.WV ? process.env.WV.split(',').map(Number) : LV.map(l => l.waves), mul = LV.map(l => l.mul);
  if (process.env.MUL) process.env.MUL.split(',').forEach(kv => { const [i, d] = kv.split(':'); mul[i - 1] = +d; });   // MUL="11:2.4,12:2.6"
  const up = process.env.UP || 'none', skill = up === 'max' || up === 'plus' ? 1 : 0, N = +(process.env.N || 40);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/game/meta.js'), 'utf8'), ctx0);
  const M = ctx0.MTMeta, save = M.defaultSave(); if (process.env.MAS) for (const id of ['bunny', 'kitty', 'pup', 'fox', 'penguin', 'panda', 'raccoon']) save.mas[id] = +process.env.MAS; if (up !== 'none') for (const u of M.UPGRADES) save.ups[u.id] = up === 'plus' ? u.max + (u.id === 'dmg' || u.id === 'rate' ? +(process.env.PLUS || 6) : 0) : up === 'max' ? u.max : Math.floor(u.max / 2);   // plus : paliers des chapitres 3 à 5
  const only = (process.env.ONLY || '').split(',').filter(Boolean).map(Number);
  wv.forEach((w, i) => { if (only.length && !only.includes(i + 1)) return; let win = 0, tt = 0; for (let k = 1; k <= N; k++) { const r = play(k * 77 + i, skill, mul[i], w, g => M.applyMeta(g, save), LV[i]); if (r.won) win++; tt += r.time; }
    console.log(up, 'niv.' + (i + 1), w + ' vagues', 'x' + mul[i], Math.round(win / N * 100) + '%', (tt / N / 60).toFixed(1) + ' min'); });
  process.exit(0);
}
for (const [label, skill] of [['bot appliqué', 1], ['bot distrait', 0]]) {
  const res = [];
  for (let s = 1; s <= 120; s++) res.push(play(s, skill));
  console.log(label.padEnd(14), 'vague atteinte →', stats(res.map(r => r.wave)),
    '| durée moy.', Math.round(res.reduce((a, r) => a + r.time, 0) / res.length / 60 * 10) / 10, 'min');
}
