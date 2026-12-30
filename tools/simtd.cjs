'use strict';
// Simulation Aventure : un bot joue chaque niveau (sans/avec améliorations) + mode infini.
const fs = require('fs'), path = require('path'), vm = require('vm');
function load(rel, ctx) { vm.runInContext(fs.readFileSync(path.join(__dirname, rel), 'utf8'), ctx); }
const ctx = { console, Math }; ctx.globalThis = ctx; ctx.window = ctx; ctx.module = { exports: {} }; vm.createContext(ctx);
['../public/game/content.js', '../public/game/logic.js', '../public/game/meta.js', '../public/game/td.js'].forEach(f => load(f, ctx));
const { TDGame, LEVELS, INFINITE, buildMap, MAPDEFS } = ctx.TD, M = ctx.MTMeta;
const maps = MAPDEFS.map(d => buildMap(d.path, { roadHalf: 17, slots: 14, clear: d.clear }));
function bot(g, skill) {
  if (g.state === 'choose') { g.choose(Math.floor(g.rng() * g.choices.length)); return; }
  if (g.state !== 'play') return;
  while (g.summon()) {}
  for (let guard = 0; guard < 20; guard++) { let done = false;
    for (let i = 0; i < g.units.length && !done; i++) for (let j = 0; j < g.units.length && !done; j++) if (i !== j && g.canMerge(g.units[i], g.units[j])) { g.move(i, j); done = true; }
    if (!done) break; }
  if (skill === 'applique') {
    const order = g.map.slots.map((s, i) => i).sort((a, b) => g.map.slots[b].q - g.map.slots[a].q);
    const have = g.units.map((u, i) => [u, i]).filter(x => x[0]).sort((a, b) => b[0].lvl - a[0].lvl);
    have.forEach(([u], rank) => { const cur = g.units.indexOf(u), tgt = order[rank]; if (cur !== tgt && tgt != null && (g.units[tgt] == null || g.units[tgt].lvl < u.lvl)) g.move(cur, tgt); });
    if (g.spellT <= 0 && g.enemies.length > 4) g.castSpell();
  }
}
function play(level, mi, seed, skill, save, tier) {
  const g = new TDGame({ seed, level, map: maps[mi] }); g.spdMul = Math.max(0.45, Math.min(1.05, g.map.total / 1600));
  if (save) M.applyMeta(g, save); if (tier) g.hpMul = [1, 1.6, 2.5, 4, 6][tier];
  let t = 0; while ((g.state === 'play' || g.state === 'choose') && t < 4000) { bot(g, skill); for (let i = 0; i < 5; i++) { g.update(0.1); g.events.length = 0; } t += 0.5; }
  return { state: g.state, wave: g.wave, stars: g.stars, kills: g.kills };
}
const N = +process.argv[2] || 30, skill = process.argv[3] || 'applique', upMode = process.argv[4] || 'none', maxUp = upMode === 'max', tierArg = +process.argv[5] || 0;
const save = M.defaultSave(); if (process.env.MAS) for (const id of ['bunny', 'kitty', 'pup', 'fox', 'penguin', 'panda', 'raccoon']) save.mas[id] = +process.env.MAS;   // MAS=900 : maîtrise maximale
if (upMode === 'max') M.UPGRADES.forEach(u => { save.ups[u.id] = u.max; }); if (upMode === 'plus') M.UPGRADES.forEach(u => { save.ups[u.id] = u.max + (u.id === 'dmg' || u.id === 'rate' ? +(process.env.PLUS || 6) : 0); }); if (upMode === 'mid') M.UPGRADES.forEach(u => { save.ups[u.id] = Math.floor(u.max / 2); });
if (process.env.DIFF) process.env.DIFF.split(',').forEach(kv => { const [i, d] = kv.split(':'); LEVELS[i - 1].diff = +d; });
console.log(`Adventure — bot ${skill}, upgrades ${upMode}, tier ${tierArg} (${N} runs/level)`);
const only = (process.env.ONLY || '').split(',').filter(Boolean).map(Number);   // ONLY=11,12 : seulement ces niveaux
for (const L of LEVELS) {
  if (only.length && !only.includes(L.id)) continue;
  const res = []; for (let s = 1; s <= N; s++) res.push(play(L, L.id - 1, s, skill, save, tierArg));
  const w = res.filter(r => r.state === 'win').length, st = [0, 0, 0, 0]; res.forEach(r => st[r.stars || 0]++);
  const med = res.map(r => r.wave).sort((a, b) => a - b)[N >> 1];
  console.log('L' + L.id + ' ' + L.name.padEnd(20) + ' wins ' + String(Math.round(100 * w / N)).padStart(3) + '%  stars 1/2/3: ' + st.slice(1).join('/') + '  median wave ' + med + '/' + L.waves);
}
if (only.length) process.exit(0);
const inf = []; for (let s = 1; s <= N; s++) inf.push(play(INFINITE, s % maps.length, s, skill, save, 0).wave); inf.sort((a, b) => a - b);
console.log('Endless: min ' + inf[0] + ' | median ' + inf[N >> 1] + ' | max ' + inf[N - 1]);
