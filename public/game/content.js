'use strict';
/* ============================================================
   PLUSHFORT — contenu partagé : défenseurs (7 classes x 4 évolutions) et monstres
   Pure donnée : utilisée par logic.js (mode Merge), td.js (mode Aventure) et le rendu.
   ============================================================ */
(function (root) {

/* Défenseurs. Évolution visuelle : niveaux 1-2 = rang 1, 3-4 = rang 2, 5-6 = rang 3, 7-8 = rang 4.
   Les sprites s'appellent <id>1.png … <id>4.png dans public/assets (sinon dessin de secours). */
const DEF = {
  bunny:   { name: 'Bunny Archer',   short: 'Archer',  color: '#7bd88f', dark: '#2f8f4a', weight: 4,   dmg: 6,  cd: 0.55, range: 118, mrg: { splash: 0 },
             desc: 'Fast single-target arrows. Great vs flyers.' },
  kitty:   { name: 'Kitty Mage',     short: 'Mage',    color: '#b98cf0', dark: '#6b3fb5', weight: 3,   dmg: 5,  cd: 1.0,  range: 98,  splash: 85, tsplash: 40,
             desc: 'Magic blasts hit groups. Breaks armor.' },
  pup:     { name: 'Puppy Lancer',   short: 'Lancer',  color: '#4fd6c3', dark: '#1c8c7d', weight: 3,   dmg: 13, cd: 1.3,  range: 78,  pierce: 2,
             desc: 'Pierces a whole line of monsters.' },
  fox:     { name: 'Fox Pyro',       short: 'Pyro',    color: '#ff8a4d', dark: '#c4430f', weight: 0.5, dmg: 10, cd: 0.95, range: 104, splash: 60, tsplash: 30, burn: 3, rare: true,
             desc: 'Sets monsters on fire. Rare!' },
  penguin: { name: 'Penguin Frost',  short: 'Frost',   color: '#6fd0ff', dark: '#1f7bb5', weight: 0.5, dmg: 8,  cd: 0.9,  range: 106, chill: 2.2, rare: true,
             desc: 'Slows and freezes monsters. Rare!' },
  panda:   { name: 'Panda Paladin',  short: 'Paladin', color: '#ffd84d', dark: '#b8870b', weight: 0.5, dmg: 11, cd: 1.0,  range: 92,  splash: 45, tsplash: 24, holy: true, rare: true,
             desc: 'Holy light, strong vs ghosts. Rare!' },
  raccoon: { name: 'Raccoon Rogue',  short: 'Rogue',   color: '#5fbf5a', dark: '#2c6b2f', weight: 0.5, dmg: 8,  cd: 0.75, range: 108, steal: 0.1, rare: true,
             desc: 'Shots can steal coins. Rare!' },
};
/* Les ids de classes pilotent aussi les sons de tir : shot_<id> */
const DEF_IDS = Object.keys(DEF);
const RANKS = ['Cuddly', 'Brave', 'Heroic', 'Legendary'];            // nom du rang d'évolution
const rankOf = lvl => lvl >= 7 ? 4 : lvl >= 5 ? 3 : lvl >= 3 ? 2 : 1;

/* Monstres : hp/spd = multiplicateurs ; armor : plate | ghost ; fly ; swarm ; heals ; summons ; boss */
const MON = {
  slime:    { name: 'Gloop',            hp: 1,    spd: 1,    gold: 1,   size: 46, color: '#7be0a0' },
  nibbler:  { name: 'Nibbler',          hp: 0.42, spd: 1.55, gold: 0.6, size: 32, color: '#d9b08c', swarm: 4 },
  grumpkin: { name: 'Grumpkin',         hp: 2.6,  spd: 0.62, gold: 2,   size: 48, color: '#ffa94d' },
  flutter:  { name: 'Flutterbat',       hp: 0.55, spd: 1.9,  gold: 1,   size: 42, color: '#b58cf0', fly: true },
  acorn:    { name: 'Acorn Knight',     hp: 3.4,  spd: 0.55, gold: 2.6, size: 56, color: '#b98a5a', armor: 'plate' },
  boo:      { name: 'Boo',              hp: 1,    spd: 1.3,  gold: 1.6, size: 52, color: '#e8ecff', armor: 'ghost' },
  shroom:   { name: 'Shroom Healer',    hp: 1.5,  spd: 0.8,  gold: 2.4, size: 54, color: '#ff7a8f', heals: true },
  conjurer: { name: 'Imp Conjurer',     hp: 2.8,  spd: 0.62, gold: 3.2, size: 58, color: '#8a6cf0', summons: true },
  snail:    { name: 'Gooey Snail',      hp: 2,    spd: 0.7,  gold: 1.8, size: 52, color: '#9be07b' },
  devlet:   { name: 'Devlet',           hp: 0.6,  spd: 1.8,  gold: 1,   size: 40, color: '#ff6b6b', swarm: 3 },
  wolfie:   { name: 'Wolfie',           hp: 1,    spd: 1.7,  gold: 1.4, size: 44, color: '#8f9bb8', swarm: 2 },
  spinner:  { name: 'Spinner',          hp: 1.3,  spd: 1.15, gold: 1.8, size: 42, color: '#6b5b95' },
  rockbird: { name: 'Pebble Bird',      hp: 1.9,  spd: 1.15, gold: 2.6, size: 54, color: '#a0a8b8', fly: true },
  boar:     { name: 'Bruiser Boar',     hp: 4.2,  spd: 0.7,  gold: 3.2, size: 60, color: '#d9826b', armor: 'plate' },
  witchling:{ name: 'Witchling',        hp: 1.4,  spd: 1.05, gold: 2,   size: 52, color: '#7a5cc0', armor: 'ghost' },
  golem:    { name: 'Pebble Golem',     hp: 7,    spd: 0.42, gold: 5,   size: 66, color: '#9ea6b5', armor: 'plate' },
  dragon:   { name: 'Gumdrop Dragon',   hp: 20,   spd: 0.38, gold: 12,  size: 92, color: '#ff8fc4', boss: true },
  general:  { name: 'General Grumble',  hp: 9,    spd: 0.5,  gold: 7,   size: 80, color: '#e0674f', boss: true },
  /* Chapitre 2 — le Royaume de la Nuit */
  quill:    { name: 'Quill Bandit',     hp: 1.7,  spd: 1.15, gold: 1.8, size: 46, color: '#35507a', rage: 1.7, swarm: 2 },   // accélère sous 50 % de vie
  lumoth:   { name: 'Lantern Moth',     hp: 1.2,  spd: 0.95, gold: 2.6, size: 52, color: '#4fb8b0', fly: true, haste: 1.3 },  // sa lanterne fait courir ses voisins
  beetle:   { name: 'Beetle Knight',    hp: 4.6,  spd: 0.62, gold: 3.8, size: 58, color: '#1f8a5a', armor: 'plate', shell: 6 }, // bouclier : absorbe les 6 premiers coups
  owl:      { name: 'Owl Queen',        hp: 32,   spd: 0.34, gold: 30,  size: 96, color: '#2b3f7a', boss: true, summons: 'lumoth' },
  king:     { name: 'King Cavity',      hp: 34,   spd: 0.34, gold: 30,  size: 110, color: '#5c4a7a', boss: true },
};
/* Ordre d'apparition en mode infini (id, vague d'entrée, poids) */
const INF_POOL = [['slime', 1, 5], ['nibbler', 3, 3], ['grumpkin', 5, 3], ['flutter', 7, 2.5], ['acorn', 9, 2.5], ['boo', 11, 2.5], ['shroom', 13, 1.5], ['conjurer', 15, 1.2],
  ['snail', 6, 2], ['devlet', 8, 2], ['wolfie', 10, 2], ['spinner', 12, 2], ['rockbird', 14, 2], ['boar', 16, 2], ['witchling', 18, 1.6], ['golem', 22, 1.2], ['quill', 20, 1.6], ['lumoth', 24, 1.2], ['beetle', 26, 1.3]];

/* Conseils affichés à la première apparition d'un monstre */
const TIPS = {
  nibbler: 'Tiny and fast, they come in packs. Lancers pierce them!',
  grumpkin: 'Slow but very tough.',
  flutter: 'Flies straight to the gate. Lancers can\'t hit it, Archers can!',
  acorn: 'Armored: arrows bounce. Use Mages!',
  boo: 'A ghost! Weak to Panda light and magic.',
  shroom: 'Heals nearby monsters. Pop it first!',
  conjurer: 'Summons little Gloops. Take it out fast!',
  rockbird: 'A flying tank. Archers and Frost can hit it.',
  boar: 'Heavily armored. Mages and Pyros shine here.',
  golem: 'A walking wall of pebbles. Bring the big guns!',
  dragon: 'BOSS! Gumdrop Dragon is coming!',
  general: 'BOSS! General Grumble marches in!',
  quill: 'Sprints when wounded. Finish it quickly!',
  lumoth: 'Its lantern makes nearby monsters run. Shoot it down first!',
  beetle: 'Its shield soaks up the first 6 hits. Fast heroes break it!',
  owl: 'BOSS! The Owl Queen spreads her wings!',
  king: 'FINAL BOSS! King Cavity rises!',
};

/* Efficacité par type de dégâts selon l'armure du monstre */
const VS = {
  plate: { bunny: 0.5, kitty: 1.4, pup: 0.6, fox: 1.1, penguin: 1, panda: 1, raccoon: 0.8 },
  ghost: { bunny: 0.6, kitty: 1.4, pup: 0.6, fox: 1.2, penguin: 1.2, panda: 1.6, raccoon: 0.9 },
  fly:   { bunny: 1.4, kitty: 1, pup: 0, fox: 1, penguin: 1, panda: 0.6, raccoon: 1.2 },
};

root.PF = { DEF, DEF_IDS, RANKS, rankOf, MON, INF_POOL, TIPS, VS };
if (typeof module !== 'undefined' && module.exports) module.exports = root.PF;
})(typeof window !== 'undefined' ? window : globalThis);
