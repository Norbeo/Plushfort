'use strict';
// Réglage automatique : cherche, pour chaque niveau des chapitres 2 à 5, la difficulté qui donne le taux de réussite voulu
// à un joueur au maximum des améliorations disponibles à ce chapitre. Usage : node tools/tune.cjs td|merge [N]
const { execFileSync } = require('child_process'), path = require('path'), vm = require('vm'), fs = require('fs');
const mode = process.argv[2], N = process.argv[3] || '40', GOAL = [88, 80, 72, 60, 45];
const c = { console, Math }; c.globalThis = c.window = c; c.module = { exports: {} }; vm.createContext(c);
['content', 'logic', 'meta', 'td'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/game/' + f + '.js'), 'utf8'), c));
const L = mode === 'td' ? c.TD.LEVELS.map(l => l.diff) : c.MT.MLEVELS.map(l => l.mul), first = +(process.env.FROM || 2), out = {};
for (let ch = first; ch <= 5; ch++) {
  const ids = [0, 1, 2, 3, 4].map(k => 10 + (ch - 2) * 5 + k + 1), d = ids.map(i => L[i - 1]), PLUS = String(Math.max(0, ch - 2) * 2), up = ch > 2 ? 'plus' : 'max', best = ids.map(() => [999, 0, 0]);
  for (const step of [0, 0.3, 0.25, 0.16, 0.1, 0.07, 0.05]) {
    const kv = ids.map((i, k) => i + ':' + d[k].toFixed(3)).join(','), env = Object.assign({}, process.env, { MAS: '900', PLUS, ONLY: ids.join(',') });
    const txt = mode === 'td' ? execFileSync('node', [path.join(__dirname, 'simtd.cjs'), N, 'applique', up], { env: Object.assign(env, { DIFF: kv }) }) : execFileSync('node', [path.join(__dirname, 'sim.cjs'), 'niveaux'], { env: Object.assign(env, { MUL: kv, UP: up, N }) });
    const w = [...String(txt).matchAll(/(\d+)%/g)].map(m => +m[1]);
    const nx = { 0: 0.3, 0.3: 0.25, 0.25: 0.16, 0.16: 0.1, 0.1: 0.07, 0.07: 0.05, 0.05: 0 }[step];
    ids.forEach((i, k) => { const e = Math.abs(w[k] - GOAL[k]); if (e < best[k][0]) best[k] = [e, d[k], w[k]]; d[k] *= Math.exp((w[k] > GOAL[k] ? 1 : -1) * nx * (e < 4 ? 0.3 : 1)); });
  }
  console.log('ch' + ch, ids.map((i, k) => i + ':' + best[k][1].toFixed(2) + ' (' + best[k][2] + '%)').join('  '));
}
