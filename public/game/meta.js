'use strict';
/* ============================================================
   PLUSHFORT — méta-progression et économie (logique pure)
   Gems = monnaie permanente gagnée à la fin de chaque partie.
   Testable sans navigateur (voir sim.js).
   ============================================================ */
(function (root) {

/* Améliorations permanentes achetées avec des Gems */
const UPGRADES = [
  { id: 'wall',  name: 'Fluffy Wall',     icon: '🏰', max: 5,  base: 30,  grow: 1.8,
    desc: l => '+' + 2 * l + ' wall HP at the start',
    apply: (g, l) => { g.wallMax += 2 * l; g.wall = g.wallMax; } },
  { id: 'purse', name: 'Coin Pouch',      icon: '🪙', max: 5, base: 25, grow: 1.7,
    desc: l => '+' + 10 * l + ' coins at the start',
    apply: (g, l) => { g.gold += 10 * l; } },
  { id: 'dmg',   name: 'Power Paws',      icon: '💪', max: 10, base: 40,  grow: 1.55,
    desc: l => '+' + 6 * l + '% damage',
    apply: (g, l) => { g.mods.dmg *= 1 + 0.06 * l; } },
  { id: 'rate',  name: 'Zoomies',         icon: '⚡', max: 8,  base: 45,  grow: 1.6,
    desc: l => '+' + 4 * l + '% attack speed',
    apply: (g, l) => { g.mods.rate *= 1 + 0.04 * l; } },
  { id: 'disc',  name: 'Haggle Hat',      icon: '🎩', max: 6,  base: 35,  grow: 1.6,
    desc: l => '-' + 3 * l + '% summon price',
    apply: (g, l) => { g.mods.disc += 0.03 * l; } },
  { id: 'luck',  name: 'Lucky Clover',    icon: '🍀', max: 5, base: 60, grow: 1.7,
    desc: l => '+' + 3 * l + '% bonus merge chance',
    apply: (g, l) => { g.mods.luck += 0.03 * l; } },
  { id: 'champ', name: 'Head Start Hero', icon: '🛡️', max: 3, base: 150, grow: 2.6,
    desc: l => 'Start with a level ' + (l + 1) + ' champion',
    apply: (g, l) => { g.addUnit(g.randomType(), l + 1); } },
];
/* coût pour passer de lvl à lvl+1 ; au-delà du plafond d'origine (paliers des chapitres 3 à 5) le prix monte doucement */
const upCost = (u, lvl) => lvl < u.max ? Math.round(u.base * Math.pow(u.grow, lvl)) : Math.round(u.base * Math.pow(u.grow, u.max - 1) * 0.6 * (1 + 0.12 * (lvl - u.max)));
/* ---------- Chapitres : 10 niveaux puis 5 par chapitre. Un chapitre s'ouvre en battant le niveau précédent OU avec assez d'étoiles ---------- */
const CH_START = [0, 10, 15, 20, 25], CH_STARS = [0, 20, 33, 46, 59];
const chapOf = i => { let c = 0; while (c < CH_START.length - 1 && i >= CH_START[c + 1]) c++; return c; };
const chapOpen = (save, m, c) => c === 0 || ((m === 'm' ? save.mprog : save.prog)[CH_START[c]] || 0) > 0 || starSum(save, m) >= CH_STARS[c];
const chapMax = save => { let c = CH_START.length - 1; while (c > 0 && !chapOpen(save, 't', c) && !chapOpen(save, 'm', c)) c--; return c; };
/* Chaque chapitre ouvert à partir du 3e ajoute 2 niveaux à Power Paws et Zoomies */
const upMax = (save, u) => u.max + (u.id === 'dmg' || u.id === 'rate' ? 2 * Math.max(0, chapMax(save) - 1) : 0);

/* Boutique (achats SIMULÉS sur le web ; sur mobile, RevenueCat) */
const PRODUCTS = [
  { id: 'starter', name: 'Starter Squad', price: '$1.99', icon: '🎁', gems: 500, once: true,
    desc: '500 Gems + a level 2 champion at the start of every run (one-time)' },
  { id: 'gems_s', name: 'Gem Pouch', price: '$0.99', icon: '💎', gems: 150, desc: '150 Gems' },
  { id: 'gems_l', name: 'Gem Chest', price: '$2.99', icon: '🧰', gems: 600, desc: '600 Gems - best value' },
  { id: 'vip',    name: 'Plush Pass', price: '$4.99', icon: '👑', vip: true,
    desc: '+50% Gems, no ad waiting, 2 free champions per wave' },
];
const PIGGY_CAP = 600, PIGGY_MIN = 60, PIGGY_PRICE = '$1.99';

const DAILY = [20, 30, 40, 50, 60, 80, 150];   // récompense par jour de série (7 jours)
const WHEEL = [{ g: 15, w: 20 }, { g: 25, w: 16 }, { g: 15, w: 20 }, { g: 40, w: 10 }, { g: 20, w: 16 }, { g: 60, w: 6 }, { g: 25, w: 10 }, { g: 120, w: 2 }];
const SPIN_ADS = 3;       // tours supplémentaires par jour via pub

function defaultSave() {
  return { v: 2, gems: 0, ups: {}, best: 0, vip: false, runs: 0, daily: { last: '', streak: 0 }, chal: { last: '' },
    prog: {}, mprog: {}, dt: {}, set: { sfx: true, mus: true, vib: true }, tut: false, spellUsed: false, seen: {}, infOpen: false, starter: false, q: null, st: { merges: 0, kills: 0 }, ach: {}, spin: { day: '', used: 0 }, piggy: 0, bestTd: 0,
    xp: 0, mas: {}, evo: {}, skin: {}, own: {}, castle: 0, chest: { t: 0, m: 0 } };
}
function sanitize(raw) {
  const s = defaultSave();
  if (!raw || typeof raw !== 'object') return s;
  s.gems = Math.max(0, Math.floor(+raw.gems || 0));
  s.best = Math.max(0, Math.floor(+raw.best || 0));
  s.runs = Math.max(0, Math.floor(+raw.runs || 0));
  s.vip = !!raw.vip;
  if (raw.ups && typeof raw.ups === 'object') for (const u of UPGRADES) {
    s.ups[u.id] = Math.min(u.max + (u.id === 'dmg' || u.id === 'rate' ? 6 : 0), Math.max(0, Math.floor(+raw.ups[u.id] || 0)));
  }
  if (raw.prog && typeof raw.prog === 'object') for (let i = 1; i <= 40; i++) { const v = Math.min(3, Math.max(0, Math.floor(+raw.prog[i] || 0))); if (v) s.prog[i] = v; }
  if (raw.mprog && typeof raw.mprog === 'object') for (let i = 1; i <= 40; i++) { const v = Math.min(3, Math.max(0, Math.floor(+raw.mprog[i] || 0))); if (v) s.mprog[i] = v; }
  if (raw.dt && typeof raw.dt === 'object') for (const k of Object.keys(raw.dt)) if (/^[mt]\d{1,2}$/.test(k)) { const v = Math.min(5, Math.max(0, Math.floor(+raw.dt[k] || 0))); if (v) s.dt[k] = v; }
  if (raw.chal && typeof raw.chal.last === 'string') s.chal.last = raw.chal.last.slice(0, 10);
  if (raw.set && typeof raw.set === 'object') for (const k of ['sfx', 'mus', 'vib']) if (raw.set[k] === false) s.set[k] = false;
  if (raw.set && raw.set.fast === true) s.set.fast = true;
  const HID = ['bunny', 'kitty', 'pup', 'fox', 'penguin', 'panda', 'raccoon'], int = (v, mx) => Math.min(mx, Math.max(0, Math.floor(+v || 0))), ob = v => (v && typeof v === 'object') ? v : {};
  s.xp = int(raw.xp, 1e7); s.bestTd = int(raw.bestTd, 9999); s.chest.t = int(ob(raw.chest).t, CHESTS.length); s.chest.m = int(ob(raw.chest).m, CHESTS.length);
  for (const id of HID) { const m = int(ob(raw.mas)[id], 1e6), e = int(ob(raw.evo)[id], 4), o = int(ob(raw.own)[id], 15); if (m) s.mas[id] = m; if (e) s.evo[id] = e; if (o) s.own[id] = o; }
  for (const id of HID) { const k = int(ob(raw.skin)[id], 3); if (k && skinOwned(s, id, k)) s.skin[id] = k; }
  { const k = int(raw.castle, 5); if (castleOwned(s, k)) s.castle = k; }
  s.tut = !!raw.tut; s.spellUsed = !!raw.spellUsed; s.infOpen = !!raw.infOpen; s.starter = !!raw.starter;
  s.q = sanitizeQuests(raw.q);
  if (raw.spin && typeof raw.spin === 'object') { s.spin.day = typeof raw.spin.day === 'string' ? raw.spin.day.slice(0, 10) : ''; s.spin.used = Math.min(9, Math.max(0, Math.floor(+raw.spin.used || 0))); }
  s.piggy = Math.min(PIGGY_CAP, Math.max(0, Math.floor(+raw.piggy || 0)));
  if (raw.st && typeof raw.st === 'object') { s.st.merges = Math.max(0, Math.floor(+raw.st.merges || 0)); s.st.kills = Math.max(0, Math.floor(+raw.st.kills || 0)); }
  if (raw.ach && typeof raw.ach === 'object') for (const a of ACHS) if (raw.ach[a.id]) s.ach[a.id] = 1;
  if (raw.seen && typeof raw.seen === 'object') for (const k of Object.keys(raw.seen)) if (/^[a-z]{2,12}$/.test(k)) s.seen[k] = 1;
  if (raw.daily && typeof raw.daily === 'object') {
    s.daily.last = typeof raw.daily.last === 'string' ? raw.daily.last : '';
    s.daily.streak = Math.min(7, Math.max(0, Math.floor(+raw.daily.streak || 0)));
  }
  return s;
}

/* ---------- Maîtrise des héros : chaque fusion rapporte des points au héros fusionné ----------
   +1 % de dégâts par niveau (10 max). Les tenues se débloquent par la maîtrise OU avec des gemmes. */
const MAS_MAX = 10, masNeed = l => 10 * l * (l - 1);                 // total de points pour atteindre le niveau l : 20, 60, 120 ... 900
const RARES = { fox: 3, penguin: 3, panda: 3, raccoon: 3 };                       // héros rares : points x3
const SKINS = [null, { n: 'Variant', mas: 3, cost: 150 }, { n: 'Shadow', mas: 6, cost: 350 }, { n: 'Golden', mas: 10, cost: 800 }];
function masInfo(save, id) { const p = save.mas[id] || 0; let l = 1; while (l < MAS_MAX && p >= masNeed(l + 1)) l++; const a = masNeed(l), b = masNeed(l + 1); return { lvl: l, frac: l >= MAS_MAX ? 1 : (p - a) / (b - a), cur: p - a, need: b - a }; }
function masAdd(save, mt) { const ups = []; for (const id of Object.keys(mt)) { if (!(mt[id] > 0)) continue; const a = masInfo(save, id).lvl; save.mas[id] = (save.mas[id] || 0) + mt[id] * (RARES[id] || 1); const b = masInfo(save, id).lvl; if (b > a) ups.push({ id, lvl: b }); } return ups; }
const skinOwned = (save, id, k) => !k || masInfo(save, id).lvl >= SKINS[k].mas || !!((save.own[id] || 0) & (1 << k));
function skinBuy(save, id, k) { if (!SKINS[k] || skinOwned(save, id, k) || save.gems < SKINS[k].cost) return false; save.gems -= SKINS[k].cost; save.own[id] = (save.own[id] || 0) | (1 << k); return true; }
/* ---------- Niveau du joueur : monte à chaque partie, victoire ou défaite ---------- */
const xpNeed = l => 80 + 40 * (l - 1), CASTLES = [0, 3, 6, 10, 15, 20];   // CASTLES : niveau requis par couleur de château
function plInfo(xp) { let l = 1, r = Math.max(0, xp | 0); while (r >= xpNeed(l) && l < 999) { r -= xpNeed(l); l++; } return { lvl: l, cur: r, need: xpNeed(l), frac: r / xpNeed(l) }; }
const lvlGems = l => 10 + 2 * Math.min(20, l);
function xpAdd(save, n) { const a = plInfo(save.xp).lvl; save.xp += Math.max(0, Math.floor(n)); const b = plInfo(save.xp).lvl; let g = 0; for (let l = a + 1; l <= b; l++) g += lvlGems(l); save.gems += g; return { from: a, to: b, gems: g }; }
const castleOwned = (save, k) => k >= 0 && k < CASTLES.length && plInfo(save.xp).lvl >= CASTLES[k];
/* ---------- Coffres d'étoiles : un palier après l'autre, par mode ---------- */
const CHESTS = [[6, 40], [14, 80], [22, 140], [30, 250], [38, 320], [45, 500], [52, 380], [60, 650], [68, 480], [75, 800], [83, 600], [90, 1200]];   // 30 niveaux, 90 étoiles par mode
const starSum = (save, m) => { const p = m === 'm' ? save.mprog : save.prog; return Object.keys(p).reduce((a, k) => a + p[k], 0); };
function chestInfo(save, m) { const i = save.chest[m], n = starSum(save, m), C = CHESTS; return i >= C.length ? { done: true, stars: n } : { stars: n, need: C[i][0], gems: Math.round(C[i][1] * (save.vip ? 1.5 : 1)), ready: n >= C[i][0] }; }
function chestClaim(save, m) { const c = chestInfo(save, m); if (!c.ready) return 0; save.chest[m]++; save.gems += c.gems; return c.gems; }

/* Applique les améliorations achetées à une partie neuve (avant le premier tir). */
function applyMeta(g, save) {
  for (const u of UPGRADES) { const l = save.ups[u.id] || 0; if (l > 0) u.apply(g, l); }
  g.mods.mast = {}; for (const id of Object.keys(save.mas)) g.mods.mast[id] = 1 + 0.01 * (masInfo(save, id).lvl - 1);
  if (save.starter) g.addUnit(g.randomType(), 2);
  if (save.vip) g.adMax = 2, g.adLeft = 2;
}

/* Gems gagnées à la fin d'une partie. */
function gemsFor(g, save) {
  const base = Math.floor(Math.pow(g.wave, 1.5) * 1.2 + g.kills / 25);
  return Math.round(base * (save.vip ? 1.5 : 1));
}

function buyUpgrade(save, id) {
  const u = UPGRADES.find(x => x.id === id); if (!u) return false;
  const lvl = save.ups[id] || 0;
  if (lvl >= upMax(save, u)) return false;
  const c = upCost(u, lvl);
  if (save.gems < c) return false;
  save.gems -= c; save.ups[id] = lvl + 1;
  return true;
}

function breakPiggy(save) { if (save.piggy < PIGGY_MIN) return 0; const n = save.piggy; save.gems += n; save.piggy = 0; return n; }
function piggyAdd(save, n) { save.piggy = Math.min(PIGGY_CAP, save.piggy + Math.max(0, Math.floor(n))); }

/* Roue de la chance : 1 tour gratuit par jour + 3 tours par pub */
function spinStatus(save, today) {
  const used = save.spin.day === today ? save.spin.used : 0;
  return { free: used === 0, adLeft: used === 0 ? SPIN_ADS : Math.max(0, SPIN_ADS + 1 - used), used };
}
function spinPick(rng) { const tot = WHEEL.reduce((a, w) => a + w.w, 0); let r = rng() * tot; for (let i = 0; i < WHEEL.length; i++) { r -= WHEEL[i].w; if (r <= 0) return i; } return 0; }
function spinApply(save, today, idx) {   // crédite le résultat et compte le tour
  const st = spinStatus(save, today);
  save.spin = { day: today, used: st.used + 1 };
  const r = Math.round(WHEEL[idx].g * (save.vip ? 1.5 : 1)); save.gems += r; return r;
}

function buyProduct(save, id) {            // achat simulé : en vrai, appelé après validation du store
  const p = PRODUCTS.find(x => x.id === id); if (!p) return false;
  if (p.once) { if (save[p.id]) return false; save[p.id] = true; save.gems += p.gems; return true; }
  if (p.vip) { if (save.vip) return false; save.vip = true; return true; }
  save.gems += p.gems; return true;
}

/* Récompense quotidienne : série de 7 jours, remise à 1 si un jour est manqué. */
function dayAdd(str, n) { const d = new Date(str + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function dailyStatus(save, today) {
  if (save.daily.last === today) return { can: false };
  const streak = save.daily.last === dayAdd(today, -1) ? (save.daily.streak % 7) + 1 : 1;
  return { can: true, streak, reward: DAILY[streak - 1] };
}
function claimDaily(save, today) {
  const st = dailyStatus(save, today); if (!st.can) return 0;
  save.daily.last = today; save.daily.streak = st.streak; save.gems += st.reward;
  return st.reward;
}


/* ---------- Missions quotidiennes : 3 par jour, mêmes pour tout le monde ce jour-là ---------- */
const QPOOL = [
  { k: 'merges',  txt: n => 'Merge ' + n + ' defenders',           n: [12, 20, 30] },
  { k: 'kills',   txt: n => 'Defeat ' + n + ' monsters',                n: [60, 110, 180] },
  { k: 'runs',    txt: n => 'Finish ' + n + ' runs',               n: [2, 3, 4] },
  { k: 'summons', txt: n => 'Summon ' + n + ' defenders',            n: [18, 30, 45] },
  { k: 'wave',    txt: n => 'Reach wave ' + n + ' in one run', n: [5, 8, 11] },
];
const QREWARD = 25, QBONUS = 40;
function sanitizeQuests(q) {
  if (!q || typeof q !== 'object' || typeof q.day !== 'string' || !Array.isArray(q.list)) return null;
  const list = [];
  for (const it of q.list.slice(0, 3)) {
    if (!it || !QPOOL.some(x => x.k === it.k)) return null;
    list.push({ k: it.k, n: Math.max(1, Math.min(999, Math.floor(+it.n || 1))), p: Math.max(0, Math.min(9999, Math.floor(+it.p || 0))), c: !!it.c });
  }
  if (list.length !== 3) return null;
  return { day: q.day.slice(0, 10), list, bonus: !!q.bonus, dbl: !!q.dbl };
}
function qHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function questsFor(save, today) {                 // crée les missions du jour si besoin
  if (save.q && save.q.day === today) return save.q;
  let h = qHash(today); const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; h ^= h >>> 16; return h >>> 0; };
  const pool = QPOOL.slice(), list = [];
  while (list.length < 3) { const d = pool.splice(next() % pool.length, 1)[0]; list.push({ k: d.k, n: d.n[next() % 3], p: 0, c: false }); }
  save.q = { day: today, list, bonus: false, dbl: false };
  return save.q;
}
const questText = it => QPOOL.find(x => x.k === it.k).txt(it.n);
/* add = { merges, kills, summons } gagnés depuis le dernier envoi ; wave = vague atteinte ; runDone = une partie de plus */
function questProgress(save, today, add, wave, runDone) {
  const q = questsFor(save, today);
  for (const it of q.list) {
    if (it.c) continue;
    if (it.k === 'wave') it.p = Math.max(it.p, wave | 0);
    else if (it.k === 'runs') it.p += runDone ? 1 : 0;
    else it.p += Math.max(0, add[it.k] | 0);
  }
}
const questReady = it => !it.c && it.p >= it.n;
function claimQuest(save, today, i) {
  const q = questsFor(save, today), it = q.list[i];
  if (!it || !questReady(it)) return 0;
  it.c = true; const r = Math.round(QREWARD * (save.vip ? 1.5 : 1)); save.gems += r; return r;
}
function claimQuestBonus(save, today) {
  const q = questsFor(save, today);
  if (q.bonus || !q.list.every(x => x.c)) return 0;
  q.bonus = true; const r = Math.round(QBONUS * (save.vip ? 1.5 : 1)); save.gems += r; return r;
}
function questDouble(save, today) {               // appelé après une pub récompensée : rejoue les gains du jour
  const q = questsFor(save, today);
  if (q.dbl || !q.bonus) return 0;
  q.dbl = true; const r = Math.round((3 * QREWARD + QBONUS) * (save.vip ? 1.5 : 1)); save.gems += r; return r;
}
function questBadge(save, today) {
  const q = (save.q && save.q.day === today) ? save.q : null;
  if (!q) return true;                            // nouvelles missions à découvrir
  return q.list.some(questReady) || (!q.bonus && q.list.every(x => x.c));
}


/* ---------- Succès : objectifs à long terme, récompensés en Gems ---------- */
const levelsDone = save => { let n = 0; for (let i = 1; i <= 40; i++) { if ((save.prog[i] || 0) > 0) n++; if ((save.mprog[i] || 0) > 0) n++; } return n; };
const ACHS = [
  { id: 'fus50',   name: 'Merge Rookie',  desc: 'Merge 50 defenders',          goal: 50,   reward: 30,  val: s => s.st.merges },
  { id: 'fus500',  name: 'Merge Master',   desc: 'Merge 500 defenders',         goal: 500,  reward: 120, val: s => s.st.merges },
  { id: 'kill300', name: 'Monster Masher',    desc: 'Defeat 300 monsters',              goal: 300,  reward: 30,  val: s => s.st.kills },
  { id: 'kill3k',  name: 'Fluff Hero',   desc: 'Defeat 3,000 monsters',            goal: 3000, reward: 120, val: s => s.st.kills },
  { id: 'lvl3',    name: 'Kingdom Keeper', desc: 'Clear 3 levels',               goal: 3,    reward: 40,  val: levelsDone },
  { id: 'lvl10',   name: 'Castle Champion',     desc: 'Clear 10 levels',              goal: 10,   reward: 100, val: levelsDone },
  { id: 'runs25',  name: 'Unstoppable',           desc: 'Play 25 runs',                 goal: 25,   reward: 50,  val: s => s.runs },
  { id: 'wave20',  name: 'Beyond the Fluff',   desc: 'Reach wave 20 in Endless', goal: 20, reward: 80,  val: s => s.best },
];
const achVal = (save, a) => Math.min(a.goal, a.val(save) || 0);
const achReady = (save, a) => !save.ach[a.id] && (a.val(save) || 0) >= a.goal;
function claimAch(save, id) {
  const a = ACHS.find(x => x.id === id); if (!a || !achReady(save, a)) return 0;
  save.ach[id] = 1; const r = Math.round(a.reward * (save.vip ? 1.5 : 1)); save.gems += r; return r;
}
const achBadge = save => ACHS.some(a => achReady(save, a));
function statsAdd(save, merges, kills) { save.st.merges += Math.max(0, merges | 0); save.st.kills += Math.max(0, kills | 0); }

root.MTMeta = { chapOf, chapOpen, chapMax, upMax, CH_START, CH_STARS, UPGRADES, PRODUCTS, DAILY, upCost, defaultSave, sanitize, applyMeta, gemsFor,
  buyUpgrade, buyProduct, WHEEL, SPIN_ADS, PIGGY_CAP, PIGGY_MIN, PIGGY_PRICE, breakPiggy, piggyAdd, spinStatus, spinPick, spinApply, dailyStatus, claimDaily, dayAdd,
  QREWARD, QBONUS, questsFor, questText, questProgress, questReady, claimQuest, claimQuestBonus, questDouble, questBadge,
  MAS_MAX, SKINS, masInfo, masAdd, skinOwned, skinBuy, plInfo, xpAdd, lvlGems, CASTLES, castleOwned, CHESTS, chestInfo, chestClaim, starSum,
  ACHS, achVal, achReady, claimAch, achBadge, statsAdd };
if (typeof module !== 'undefined' && module.exports) module.exports = root.MTMeta;
})(typeof window !== 'undefined' ? window : globalThis);
