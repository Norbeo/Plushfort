'use strict';
/* ============================================================
   PLUSHFORT — mode Merge : logique pure (aucun accès au DOM)
   Séparée du rendu pour pouvoir la tester en simulation et la
   réutiliser telle quelle (JS/Capacitor) ou la porter (Godot, Unity).
   ============================================================ */
(function (root) {

const PF = root.PF;
const CFG = {
  COLS: 5, ROWS: 3, CELL_W: 72, LANE_H: 312, MAX_LVL: 8,
  WALL_HP: 10, START_GOLD: 22,
  DMG_PER_LVL: 2.2, CD_PER_LVL: 0.96,
  TYPES: {}, KINDS: {},
};
for (const id of PF.DEF_IDS) { const d = PF.DEF[id]; CFG.TYPES[id] = { name: d.name, color: d.color, dmg: d.dmg, cd: d.cd, weight: d.weight, splash: d.splash, pierce: d.pierce, burn: d.burn, chill: d.chill, holy: d.holy, rare: d.rare, steal: d.steal }; }
/* Mode Merge : pas d'armure ni de vol (voies verticales) */
for (const id of Object.keys(PF.MON)) { const m = PF.MON[id]; CFG.KINDS[id] = { name: m.name, hp: m.hp, spd: m.spd, gold: m.gold, boss: m.boss, size: m.size, color: m.color, shell: m.shell, rage: m.rage, haste: m.haste, split: m.split, charge: m.charge, cold: m.cold, regen: m.regen, ward: m.ward, phase: m.phase, hex: m.hex, summons: m.boss ? m.summons : null }; }
CFG.KINDS.dragon.hp = 16; CFG.KINDS.dragon.spd = 0.5; CFG.KINDS.general.hp = 8; CFG.KINDS.general.spd = 0.5; CFG.KINDS.king.hp = 26; CFG.KINDS.king.spd = 0.4;
CFG.KINDS.nibbler.hp = 0.45; CFG.KINDS.nibbler.spd = 1.5; CFG.KINDS.nibbler.gold = 0.7; CFG.KINDS.boar.hp = 4; CFG.KINDS.boar.spd = 0.65; CFG.KINDS.boar.gold = 3.2;
for (const id of ['owl', 'emdragon', 'marshal']) { CFG.KINDS[id].hp = 24; CFG.KINDS[id].spd = 0.4; } CFG.KINDS.voidking.hp = 27; CFG.KINDS.voidking.spd = 0.4;
CFG.KINDS.acorn.hp = 3.2; CFG.KINDS.golem.hp = 7;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Monstres des chapitres 2 à 5 : [monstre, première vague, poids] */
const P2a = [['slime', 1, 3], ['nibbler', 1, 2], ['quill', 1, 3], ['grumpkin', 3, 2], ['boo', 4, 1.5], ['wolfie', 6, 1.5], ['boar', 9, 1.3]], P2b = [...P2a, ['lumoth', 2, 2]], P2c = [...P2b, ['beetle', 2, 1.8]], P2d = [...P2c, ['witchling', 6, 1.3], ['golem', 13, 1]];
const P3a = [['slime', 1, 2], ['nibbler', 1, 2], ['cinder', 1, 3], ['grumpkin', 3, 2], ['devlet', 5, 1.5], ['acorn', 7, 1.4]], P3b = [...P3a, ['magboar', 3, 1.8], ['wolfie', 6, 1.5]], P3c = [...P3b, ['quill', 5, 1.5], ['beetle', 7, 1.4], ['golem', 13, 1]];
const P4a = [['slime', 1, 2], ['snail', 1, 2], ['frostwolf', 1, 3], ['nibbler', 2, 2], ['boo', 4, 1.5], ['acorn', 7, 1.4]], P4b = [...P4a, ['crystal', 3, 1.6], ['quill', 5, 1.5]], P4c = [...P4b, ['lumoth', 4, 1.4], ['beetle', 6, 1.4], ['magboar', 9, 1.2]];
const P5a = [['slime', 1, 2], ['grumpkin', 1, 2], ['shade', 1, 3], ['nibbler', 2, 2], ['wolfie', 5, 1.5], ['spinner', 7, 1.5]], P5b = [...P5a, ['hexer', 3, 1.4], ['quill', 5, 1.5]], P5c = [...P5b, ['cinder', 4, 1.4], ['frostwolf', 6, 1.4], ['crystal', 9, 1.1]];
/* mul : difficulté du niveau, mesurée avec « node tools/sim.cjs niveaux » */
const MLEVELS = [
  { id: 1, name: 'First Hop', waves: 5, mul: 1, theme: 'meadow', reward: 24, story: 'The first Gloops bounce in. Merge your friends and guard the wall!' },
  { id: 2, name: 'Nibbler Rush', waves: 7, mul: 1.8, theme: 'forest', reward: 30, story: 'Tiny Nibblers come in squeaky packs. Every merge counts.' },
  { id: 3, name: 'Moonlit Boo', waves: 9, mul: 2.1, theme: 'swamp', reward: 38, story: 'Boos float through the lanes. Keep a Mage or two in reserve.' },
  { id: 4, name: 'Dragon Nap', waves: 10, boss: true, mul: 2.15, theme: 'desert', reward: 48, story: 'The Gumdrop Dragon sneezes sparkles. Bring it down before it reaches the wall!' },
  { id: 5, name: 'Grumpkin Parade', waves: 12, mul: 2.4, theme: 'autumn', reward: 56, story: 'Grumpkins roll in by the dozen. Do not leave a lane undefended.' },
  { id: 6, name: 'Foggy Fields', waves: 13, mul: 2.5, theme: 'swamp', reward: 66, story: 'A thick fog hides the horde. Merge fast, your heroes must rank up!' },
  { id: 7, name: 'Sprinkle Storm', waves: 14, mul: 2.45, theme: 'castle', reward: 78, story: 'Sprinkles fall from the sky. The last wall will not hold forever.' },
  { id: 8, name: 'General Grumble', waves: 16, boss: true, mul: 3, theme: 'desert', reward: 120, story: 'General Grumble leads the big charge. Hold until sunrise!' },
  { id: 9, name: 'Strawberry Moon', waves: 18, mul: 2.4, theme: 'castle', reward: 140, story: 'The sky turns pink and the horde never stops. Merge without rest.' },
  { id: 10, name: 'King Cavity', waves: 20, boss: true, bossKind: 'king', mul: 3, theme: 'castle', reward: 240, story: 'King Cavity himself marches on your wall. This is the final battle!' },
  { id: 11, name: 'Night Watch', waves: 15, mul: 3.2, theme: 'n_forest', pool: P2a, reward: 150, story: 'The torches go out one by one. Quill Bandits sprint as soon as they are hurt!' },
  { id: 12, name: 'Firefly Parade', waves: 16, mul: 3.6, theme: 'n_swamp', pool: P2b, reward: 165, story: 'Pretty lights, bad news: Lantern Moths make their neighbours run.' },
  { id: 13, name: 'Shield March', waves: 17, mul: 3.4, theme: 'n_beach', pool: P2c, reward: 185, story: 'Beetle Knights raise their shields together. Quick shots will crack them!' },
  { id: 14, name: 'Moonless Hour', waves: 18, mul: 3.4, theme: 'n_shroom', pool: P2d, reward: 210, story: 'Not a single star tonight. Keep your board tidy and your merges ready.' },
  { id: 15, name: 'The Queen\'s Flight', waves: 20, mul: 2.2, theme: 'n_snow', pool: P2d, boss: true, bossKind: 'owl', reward: 350, story: 'The Owl Queen glides toward your wall with her moths. Clip her wings!' },
  { id: 16, name: 'First Sparks', waves: 15, mul: 5, theme: 'e_desert', pool: P3a, reward: 240, story: 'Cinder Gloops burst into two Sparks. Never leave the wall unguarded!' },
  { id: 17, name: 'Magma Stampede', waves: 16, mul: 5.2, theme: 'e_autumn', pool: P3b, reward: 260, story: 'Magma Boars charge every few seconds. Chill them before they reach you!' },
  { id: 18, name: 'Rain of Ash', waves: 17, mul: 4.6, theme: 'e_beach', pool: P3b, reward: 285, story: 'The sky turns grey and hot. Merge between two gusts of wind.' },
  { id: 19, name: 'Red Horizon', waves: 18, mul: 3.9, theme: 'e_forest', pool: P3c, reward: 320, story: 'Something huge breathes behind the hills. Prepare your strongest heroes.' },
  { id: 20, name: 'The Ember Dragon', waves: 20, mul: 2.35, theme: 'e_castle', pool: P3c, boss: true, bossKind: 'emdragon', reward: 500, story: 'The Ember Dragon lands in front of the wall. Bring marshmallows!' },
  { id: 21, name: 'Cold Snap', waves: 15, mul: 5.2, theme: 'c_meadow', pool: P4a, reward: 340, story: 'Frost Wolves do not care about your Penguin. Find another plan!' },
  { id: 22, name: 'Wolf Winter', waves: 16, mul: 6, theme: 'c_forest', pool: P4b, reward: 365, story: 'The pack is hungry and the snow is deep. Hold every lane.' },
  { id: 23, name: 'Unbreakable', waves: 17, mul: 5.5, theme: 'c_swamp', pool: P4b, reward: 395, story: 'Crystal Golems repair themselves between two shots. Hit hard, hit often!' },
  { id: 24, name: 'White Silence', waves: 18, mul: 4.8, theme: 'c_beach', pool: P4c, reward: 430, story: 'No wind, no birds, only footsteps. Many, many footsteps.' },
  { id: 25, name: 'The Frost Marshal', waves: 20, mul: 2.9, theme: 'c_snow', pool: P4c, boss: true, bossKind: 'marshal', reward: 650, story: 'The Frost Marshal hands out shields like candy. Break his lines!' },
  { id: 26, name: 'Lights Out', waves: 15, mul: 6, theme: 'v_meadow', pool: P5a, reward: 460, story: 'Shades slip between your shots. Patience, they always come back.' },
  { id: 27, name: 'Sleepless Night', waves: 16, mul: 6.4, theme: 'v_swamp', pool: P5b, reward: 490, story: 'Hex Witches put heroes to sleep. Move them or merge them, quick!' },
  { id: 28, name: 'The Hexing Hour', waves: 17, mul: 6.4, theme: 'v_shroom', pool: P5b, reward: 520, story: 'The whole coven is out tonight. Keep your fingers moving!' },
  { id: 29, name: 'Edge of the World', waves: 18, mul: 5.6, theme: 'v_autumn', pool: P5c, reward: 560, story: 'Behind this wall, nothing. In front of it, everything that bites.' },
  { id: 30, name: 'The Void King', waves: 20, mul: 3.1, theme: 'v_castle', pool: P5c, boss: true, bossKind: 'voidking', reward: 900, story: 'The Void King wants the last light in the world: yours. Merge like never before!' },
];

/* Bénédictions roguelite proposées entre deux vagues */
const BONUSES = [
  { id: 'dmg',  name: 'Sharp Claws',     desc: '+25% damage for the whole squad',
    ok: () => true, apply: g => { g.mods.dmg *= 1.25; } },
  { id: 'rate', name: 'Turbo Tummy',  desc: '+15% attack speed',
    ok: () => true, apply: g => { g.mods.rate *= 1.15; } },
  { id: 'luck', name: 'Lucky Merge',   desc: '+12% chance of a bonus level on merge',
    ok: g => g.mods.luck < 0.6, apply: g => { g.mods.luck += 0.12; } },
  { id: 'gold', name: 'Treasure Nose',            desc: '+25% coins from every monster',
    ok: () => true, apply: g => { g.mods.gold *= 1.25; } },
  { id: 'heal', name: 'Cozy Wall',       desc: 'Wall gets +4 max HP and heals 4',
    ok: () => true, apply: g => { g.wallMax += 4; g.wall = Math.min(g.wallMax, g.wall + 4); } },
  { id: 'slow', name: 'Frosty Rune',      desc: 'Monsters move 10% slower',
    ok: g => g.mods.slow < 0.4, apply: g => { g.mods.slow += 0.1; } },
  { id: 'disc', name: 'Bargain Deal',   desc: 'Summons cost 8% less',
    ok: g => g.mods.disc < 0.4, apply: g => { g.mods.disc += 0.08; } },
  { id: 'free', name: 'Surprise Gift',           desc: 'A level 3 champion joins your squad',
    ok: () => true, apply: g => { if (!g.addUnit(g.randomType(), 3)) g.gold += 40; } },
];

class Game {
  constructor(seed, level) {
    this.level = level || null;
    this.seed = seed == null ? (Date.now() & 0x7fffffff) : seed;
    this.rng = mulberry32(this.seed);
    this.nextId = 1;
    this.reset();
  }

  reset() {
    this.state = 'play';            // 'play' | 'choose' | 'over'
    this.wave = 0;
    this.wallMax = CFG.WALL_HP; this.wall = this.wallMax;
    this.gold = CFG.START_GOLD;
    this.summons = 0; this.merges = 0; this.kills = 0; this.time = 0; this.mt = {};
    this.combo = 0; this.lastMerge = -99;
    this.board = Array.from({ length: CFG.ROWS }, () => Array(CFG.COLS).fill(null));
    this.enemies = []; this.fx = [];
    this.spawnQ = []; this.spawnT = 0; this.spawnGap = 1;
    this.mods = { dmg: 1, rate: 1, luck: 0, gold: 1, slow: 0, disc: 0 };
    this.choices = []; this.adMax = 1; this.adLeft = 1; this.leakT = 0; this.revived = false;
    this.startWave();
  }

  /* ---------- Vagues ---------- */
  hpOf(w) { return (10 * Math.pow(1.46, w - 1) + 2 * w) * (1 + 6 * Math.max(0, (12 - w) / 11)) * (this.hpMul || 1); }

  pickKind(w) {
    if (this.level && this.level.pool) {
      const P = this.level.pool.filter(p => w >= p[1]); let r = this.rng() * P.reduce((s, p) => s + p[2], 0);
      for (const p of P) { r -= p[2]; if (r <= 0) return p[0]; }
      return P[0][0];
    }
    const pool = [['slime', 5]];
    if (w >= 3) pool.push(['grumpkin', 2 + Math.min(w, 10) * 0.2]);
    if (w >= 5) pool.push(['boo', 1.5]);
    for (const [k, from, wt] of [['nibbler', 2, 2], ['flutter', 4, 1.5], ['snail', 4, 1.5], ['devlet', 6, 1.5], ['wolfie', 7, 1.5], ['spinner', 8, 1.5], ['acorn', 9, 1.5], ['boar', 10, 1.4], ['rockbird', 11, 1.4], ['witchling', 12, 1.3], ['golem', 18, 1.1]]) if (w >= from) pool.push([k, wt]);
    const tot = pool.reduce((s, p) => s + p[1], 0);
    let r = this.rng() * tot;
    for (const [k, wgt] of pool) { r -= wgt; if (r <= 0) return k; }
    return 'slime';
  }

  startWave() {
    this.wave++;
    const w = this.wave;
    const n = 6 + Math.floor(w * 1.5);
    const q = [];
    for (let i = 0; i < n; i++) q.push(this.pickKind(w));
    if (w % 5 === 0) q.splice(Math.floor(n / 2), 0, (this.level && this.level.bossKind && w === this.level.waves) ? this.level.bossKind : (w % 10 === 5 ? 'general' : 'dragon'));
    this.spawnQ = q;
    this.spawnGap = Math.max(0.5, 1.15 - 0.025 * w);
    this.spawnT = 1.0;
    this.adLeft = this.adMax;
    this.state = 'play';
  }

  spawn(kind) {
    const K = CFG.KINDS[kind], w = this.wave;
    const hp = this.hpOf(w) * K.hp;
    this.enemies.push({
      id: this.nextId++, kind, col: Math.floor(this.rng() * CFG.COLS),
      y: -10, hp, maxhp: hp, spd: (20 + Math.min(w, 30) * 0.4) * K.spd * (1 + 0.3 * Math.max(0, (8 - w) / 7)),
      dmg: K.boss ? 5 : 1, boss: !!K.boss, flash: 0, sh: K.shell || 0,
    });
  }
  /* Monstre né d'un autre (étincelle, renfort de boss) : moitié moins d'or */
  born(kind, e, dc, dy, k) {
    const K = CFG.KINDS[kind], hp = this.hpOf(this.wave) * K.hp * (k || 1);
    return { id: this.nextId++, kind, col: Math.max(0, Math.min(CFG.COLS - 1, e.col + dc)), y: Math.max(0, e.y + dy), hp, maxhp: hp, spd: (20 + Math.min(this.wave, 30) * 0.4) * K.spd, dmg: 1, boss: false, flash: 0, sh: K.shell || 0, spawned: true };
  }

  endWave() {
    this.gold += Math.round((4 + 2 * this.wave) * this.mods.gold);
    const pool = BONUSES.filter(b => b.ok(this));
    const picks = [];
    while (picks.length < 3 && pool.length) {
      picks.push(pool.splice(Math.floor(this.rng() * pool.length), 1)[0]);
    }
    this.choices = picks; this.rerolled = false;
    this.state = 'choose';
  }

  /* Relance des 3 bénédictions (récompense d'une pub) : une seule fois par écran de choix. */
  reroll() {
    if (this.state !== 'choose' || this.rerolled) return false;
    const cur = new Set(this.choices.map(b => b.id));
    let pool = BONUSES.filter(b => b.ok(this) && !cur.has(b.id));
    if (pool.length < 3) pool = BONUSES.filter(b => b.ok(this));
    const picks = [];
    while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(this.rng() * pool.length), 1)[0]);
    this.choices = picks; this.rerolled = false; this.rerolled = true; return true;
  }

  choose(i) {
    if (this.state !== 'choose' || !this.choices[i]) return false;
    (this.picked = this.picked || []).push(this.choices[i].id);
    this.choices[i].apply(this);
    this.choices = [];
    this.startWave();
    return true;
  }

  /* ---------- Unités ---------- */
  randomType() {
    const ts = Object.keys(CFG.TYPES);
    const tot = ts.reduce((s, t) => s + CFG.TYPES[t].weight, 0);
    let r = this.rng() * tot;
    for (const t of ts) { r -= CFG.TYPES[t].weight; if (r <= 0) return t; }
    return ts[0];
  }

  emptyCells() {
    const out = [];
    for (let r = 0; r < CFG.ROWS; r++) for (let c = 0; c < CFG.COLS; c++) if (!this.board[r][c]) out.push([r, c]);
    return out;
  }

  addUnit(type, lvl) {
    const free = this.emptyCells();
    if (!free.length) return false;
    const [r, c] = free[Math.floor(this.rng() * free.length)];
    this.board[r][c] = { id: this.nextId++, type, lvl, cd: 0.3, kick: 0 };
    return true;
  }

  summonCost() { return Math.max(5, Math.round(10 * Math.pow(1.07, this.summons) * (1 - this.mods.disc))); }

  summon() {
    if (this.state !== 'play') return false;
    const cost = this.summonCost();
    if (this.gold < cost || !this.emptyCells().length) return false;
    this.gold -= cost; this.summons++;
    return this.addUnit(this.randomType(), 1);
  }

  /* Recycler un défenseur contre un peu d'or : évite le blocage quand le terrain est plein. */
  sellValue(u) { return Math.max(4, Math.round(5 * Math.pow(1.7, u.lvl - 1))); }
  sell(r, c) {
    const u = this.board[r][c]; if (!u || this.state === 'over') return false;
    this.gold += this.sellValue(u); this.board[r][c] = null; return true;
  }

  /* Récompense « pub » (simulée dans le prototype, AdMob rewarded en vrai) */
  adReward() {
    if (this.adLeft <= 0 || this.state === 'over') return false;
    this.adLeft--;
    if (!this.addUnit(this.randomType(), 2)) this.gold += 30;
    return true;
  }

  /* Seconde chance (pub récompensée) : le mur se répare et le terrain est nettoyé, une fois par partie. */
  revive() {
    if (this.state !== 'over' || this.revived) return false;
    this.revived = true;
    this.wall = Math.min(this.wallMax, 5);
    for (const e of this.enemies) this.fx.push({ k: 'pop', c: e.col, y: e.y, t: 0, life: 0.3 });
    this.enemies = [];
    this.state = 'play';
    return true;
  }

  canMerge(a, b) { return !!a && !!b && a.type === b.type && a.lvl === b.lvl && a.lvl < CFG.MAX_LVL; }

  /* Déplace / fusionne / échange. Retourne 'move' | 'merge' | 'swap' | false */
  move(r1, c1, r2, c2) {
    if (this.state === 'over') return false;
    if (r1 === r2 && c1 === c2) return false;
    const a = this.board[r1][c1], b = this.board[r2][c2];
    if (!a) return false;
    a.slp = 0; if (b) b.slp = 0;                       // déplacer ou fusionner réveille un héros endormi
    if (!b) { this.board[r2][c2] = a; this.board[r1][c1] = null; return 'move'; }
    if (this.canMerge(a, b)) {
      this.board[r1][c1] = null;
      let nl = b.lvl + 1;
      if (this.rng() < this.mods.luck && nl < CFG.MAX_LVL) nl++;
      b.lvl = nl; b.cd = 0.3; b.kick = 0.25;
      this.merges++; { const m = this.board[r2][c2]; if (m) this.mt[m.type] = (this.mt[m.type] || 0) + m.lvl; }
      this.fx.push({ k: 'merge', r: r2, c: c2, t: 0, life: 0.45 });
      /* Combo : enchaîner les fusions (moins de 2,5 s entre chacune) rapporte de l'or à partir de la 3e */
      this.combo = (this.time - this.lastMerge < 2.5) ? this.combo + 1 : 1; this.lastMerge = this.time;
      if (this.combo >= 3) { const bonus = Math.min(6, this.combo - 2); this.gold += bonus; this.fx.push({ k: 'combo', r: r2, c: c2, t: 0, life: 0.95, n: this.combo, b: bonus }); }
      return 'merge';
    }
    this.board[r1][c1] = b; this.board[r2][c2] = a;
    return 'swap';
  }

  /* Fusionne toutes les paires possibles, des plus petits niveaux aux plus grands. Retourne le nombre de fusions. */
  autoMerge() {
    if (this.state !== 'play') return 0; let n = 0;
    for (let found = true; found && n < 60;) {
      found = false; const l = []; this.board.forEach((row, r) => row.forEach((u, c) => u && l.push([r, c, u]))); l.sort((a, b) => a[2].lvl - b[2].lvl);
      search: for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (this.canMerge(l[i][2], l[j][2])) { this.move(l[i][0], l[i][1], l[j][0], l[j][1]); n++; found = true; break search; }
    }
    return n;
  }

  /* ---------- Combat ---------- */
  unitDmg(u) { return CFG.TYPES[u.type].dmg * Math.pow(CFG.DMG_PER_LVL, u.lvl - 1) * this.mods.dmg * ((this.mods.mast && this.mods.mast[u.type]) || 1); }
  cooldown(u) { return CFG.TYPES[u.type].cd * Math.pow(CFG.CD_PER_LVL, u.lvl - 1) / this.mods.rate; }

  /* Chaque unité vise l'ennemi le plus proche du mur, dans n'importe quelle colonne. */
  fire(u, c, r) {
    const T = CFG.TYPES[u.type];
    const field = this.enemies.filter(e => e.y >= 0 && e.hp > 0 && !e.gone).sort((a, b) => b.y - a.y);
    if (!field.length) return false;
    const d = this.unitDmg(u), first = field[0], hits = [];
    if (T.pierce) {
      const n = T.pierce + Math.floor(u.lvl / 3);
      const line = field.filter(e => e.col === first.col);
      for (let i = 0; i < Math.min(n, line.length); i++) hits.push([line[i], d]);
    } else if (T.splash) {
      const rad = T.splash + u.lvl * 3;
      for (const e of field) {
        const dist = Math.hypot((e.col - first.col) * CFG.CELL_W, e.y - first.y);
        if (dist <= rad) hits.push([e, e === first ? d : d * 0.6]);
      }
    } else hits.push([first, d]);
    for (const [e, dm] of hits) {
      e.hp -= PF.monHit(e, dm); e.flash = 0.08; if (e.broke) this.fx.push({ k: 'pop', c: e.col, y: e.y, t: 0, life: 0.3 });
      if (T.steal && this.rng() < T.steal + 0.02 * u.lvl) { const n = 1 + Math.floor(u.lvl / 3); this.gold += n; this.stolen = (this.stolen || 0) + n; this.fx.push({ k: 'coin', v: n, c, r, t: 0, life: 0.8 }); }
      if (T.burn) { e.burn = T.burn; e.burnD = d * 0.32 * (1 + 0.1 * u.lvl); }
      if (T.chill && !CFG.KINDS[e.kind].cold) { e.chill = T.chill + 0.12 * u.lvl; if (!e.boss && this.rng() < 0.08 + 0.025 * u.lvl) e.freeze = 0.7; }
    }
    u.kick = 0.12;
    this.fx.push({ k: 'shot', c, r, tc: first.col, y: first.y, t: 0, life: 0.3, type: u.type, lvl: u.lvl });
    return true;
  }

  killReward(e) {
    const K = CFG.KINDS[e.kind];
    return Math.max(1, Math.round((1.5 + 0.35 * this.wave) * K.gold * this.mods.gold / (e.spawned ? 2 : 1)));
  }

  update(dt) {
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter(f => f.t < f.life);
    if (this.leakT > 0) this.leakT -= dt;
    if (this.state !== 'play') return;
    this.time += dt;

    if (this.spawnQ.length) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawn(this.spawnQ.shift()); this.spawnT += this.spawnGap; }
    }

    for (let r = 0; r < CFG.ROWS; r++) for (let c = 0; c < CFG.COLS; c++) {
      const u = this.board[r][c]; if (!u) continue;
      u.kick = Math.max(0, u.kick - dt);
      if (u.slp > 0) { u.slp -= dt; continue; }
      u.cd -= dt;
      if (u.cd <= 0) u.cd = this.fire(u, c, r) ? this.cooldown(u) : 0;
    }

    const k = 1 - this.mods.slow, bits = [], dist = (a, b) => Math.hypot((a.col - b.col) * CFG.CELL_W, a.y - b.y);
    const lamps = this.enemies.filter(e => CFG.KINDS[e.kind].haste && e.hp > 0);
    for (const e of this.enemies) {
      e.flash = Math.max(0, e.flash - dt);
      let sm = 1;
      if (e.burn > 0) { e.burn -= dt; e.hp -= (e.burnD || 0) * dt; }
      if (e.freeze > 0) { e.freeze -= dt; sm = 0; } else if (e.chill > 0) { e.chill -= dt; sm = 0.55; }
      const K = CFG.KINDS[e.kind]; sm *= PF.monTick(e, K, dt);
      e.lit = !K.haste && !e.boss && lamps.some(l => dist(l, e) < 80); if (e.lit) sm *= 1.3;
      if (e.y > 10) {
        if (K.hex && PF.monEvery(e, 'xT', K.hex, dt)) { const up = []; this.board.forEach((row, r) => row.forEach((u, c) => { if (u && !(u.slp > 0)) up.push([u, r, c]); })); if (up.length) { const [u, r, c] = up[Math.floor(this.rng() * up.length)]; u.slp = PF.HEX_T; this.fx.push({ k: 'hex', c: e.col, y: e.y, tr: r, tc: c, t: 0, life: 0.5 }); } }
        if (K.ward && PF.monEvery(e, 'wT', 5, dt)) { for (const o of this.enemies) if (o !== e && !o.boss && dist(o, e) < 160) o.sh = Math.max(o.sh || 0, K.ward); this.fx.push({ k: 'ward', c: e.col, y: e.y, t: 0, life: 0.6 }); }
        if (K.summons && PF.monEvery(e, 'sT', 5, dt)) bits.push(this.born(K.summons, e, this.rng() < 0.5 ? -1 : 1, 0, 0.6));
      }
      e.y += e.spd * k * sm * dt;
    }

    const alive = [];
    for (const e of this.enemies) {
      if (e.hp <= 0) {
        this.gold += this.killReward(e); this.kills++;
        this.fx.push({ k: 'pop', c: e.col, y: e.y, t: 0, life: 0.3 });
        const sp = CFG.KINDS[e.kind].split; if (sp) bits.push(this.born(sp, e, -1, -6), this.born(sp, e, 1, -6));
      } else if (e.y >= CFG.LANE_H) {
        this.wall -= e.dmg; this.leakT = 0.3;
      } else alive.push(e);
    }
    this.enemies = alive.concat(bits);

    if (this.wall <= 0) { this.wall = 0; this.state = 'over'; return; }
    if (!this.spawnQ.length && !this.enemies.length) this.endWave();
  }
}

root.MT = { MLEVELS, CFG, Game, BONUSES, mulberry32 };
if (typeof module !== 'undefined' && module.exports) module.exports = root.MT;
})(typeof window !== 'undefined' ? window : globalThis);
