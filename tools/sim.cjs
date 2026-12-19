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

function play(seed, skill, hpMul, goal) {
  const g = new Game(seed); if (hpMul) g.hpMul = hpMul;
  const dt = 1 / 30;
  let react = 0, t = 0;
  while (g.state !== 'over' && t < 3600 && !(goal && g.wave > goal)) {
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
  return { wave: g.wave, kills: g.kills, merges: g.merges, time: t };
}

function stats(arr) {
  arr.sort((a, b) => a - b);
  const q = p => arr[Math.floor(p * (arr.length - 1))];
  return `min ${q(0)} | p25 ${q(.25)} | médiane ${q(.5)} | p75 ${q(.75)} | max ${q(1)}`;
}

if (process.env.LV) { const W = [8,8,10,10,12,12,14,15,16,20], M = process.env.LV.split(',').map(Number); M.forEach((m, i) => { let win = 0; for (let s = 1; s <= 30; s++) { const r = play(s, 1, m, W[i]); if (r.wave > W[i]) win++; } console.log('L' + (i + 1), 'x' + m, 'waves', W[i], 'wins', Math.round(win / 30 * 100) + '%'); }); process.exit(0); }
for (const [label, skill] of [['bot appliqué', 1], ['bot distrait', 0]]) {
  const res = [];
  for (let s = 1; s <= 120; s++) res.push(play(s, skill));
  console.log(label.padEnd(14), 'vague atteinte →', stats(res.map(r => r.wave)),
    '| durée moy.', Math.round(res.reduce((a, r) => a + r.time, 0) / res.length / 60 * 10) / 10, 'min');
}
