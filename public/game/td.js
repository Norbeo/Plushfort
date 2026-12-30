'use strict';
/* ============================================================
   PLUSHFORT — mode Aventure (tower defense + fusion)
   Logique pure : aucun accès au DOM, testable en simulation.
   Les ennemis suivent un chemin ; les défenseurs occupent des
   emplacements autour de la route et ont une portée.
   ============================================================ */
(function (root) {

const W = 360, H = 640;

const PF = root.PF;
const TCFG = {
  WALL_HP: 12, START_GOLD: 45, MAX_LVL: 8, NEIGH: 92, POWER_CD: 28,
  DMG_PER_LVL: 2.2, CD_PER_LVL: 0.96, RANGE_PER_LVL: 0.05,
  SPELL_CD: 40, SPELL_FIRST: 18,
  TYPES: {}, KINDS: {},
};
for (const id of PF.DEF_IDS) { const d = PF.DEF[id]; TCFG.TYPES[id] = { name: d.name, color: d.color, dmg: d.dmg + (id === 'bunny' ? 1 : id === 'kitty' ? 1 : id === 'pup' ? 2 : id === 'fox' ? 1 : id === 'penguin' ? 2 : 3), cd: d.cd + (id === 'bunny' ? 0.05 : id === 'kitty' ? 0.1 : id === 'pup' ? -0.05 : id === 'fox' ? -0.05 : id === 'penguin' ? -0.05 : 0), range: d.range, weight: d.weight, splash: d.tsplash, pierce: d.pierce, burn: d.burn, chill: d.chill, holy: d.holy, rare: d.rare, steal: d.steal }; }
for (const id of Object.keys(PF.MON)) { const m = PF.MON[id]; TCFG.KINDS[id] = Object.assign({ sprite: id }, m); }
const KT = TCFG.KINDS;
KT.slime.hp = 1; KT.nibbler.hp = 0.42; KT.nibbler.spd = 1.55; KT.nibbler.gold = 0.6; KT.shroom.hp = 1.5; KT.boar.hp = 4.2; KT.boar.spd = 0.7; KT.witchling.hp = 1.4; KT.witchling.spd = 1.05; KT.boo.spd = 1.3;
/* Efficacité par type de dégâts selon l'armure */
const VS = PF.VS;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Carte : chemin + emplacements ---------- */
/* zones réservées à l'interface : aperçu de vague en haut, bouton Auto en bas à droite */
const AVOID = [[115, 0, 245, 105], [312, 534, 360, 640]];
function buildMap(path, opts) {
  opts = opts || {};
  const roadHalf = opts.roadHalf || 17, nSlots = opts.slots || 14;
  const seg = [], cum = [0];
  for (let i = 1; i < path.length; i++) {
    const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(l); cum.push(cum[i - 1] + l);
  }
  const total = cum[cum.length - 1];
  const map = { path, cum, total, roadHalf, start: path[0], end: path[path.length - 1] };
  map.at = function (d) {                 // position à la distance d le long du chemin
    d = Math.max(0, Math.min(total, d));
    let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
    const t = (d - cum[i - 1]) / (seg[i - 1] || 1);
    return { x: path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, y: path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t,
      ang: Math.atan2(path[i][1] - path[i - 1][1], path[i][0] - path[i - 1][0]) };
  };
  if (opts.slotPos) { map.slots = opts.slotPos.map(p => ({ x: p[0], y: p[1] })); }
  else {
    const samples = []; for (let d = 0; d <= total; d += 10) { const p = map.at(d); samples.push(p); }
    const distPath = (x, y) => { let m = 1e9; for (const s of samples) { const q = Math.hypot(s.x - x, s.y - y); if (q < m) m = q; } return m; };
    const cand = [], b = opts.bounds || { x0: 26, x1: W - 26, y0: 110, y1: H - 92 }, clear = roadHalf + (opts.clear || 28);   // un socle ne touche jamais la route
    for (let x = b.x0; x <= b.x1; x += 6) for (let y = b.y0; y <= b.y1; y += 6) {
      if (distPath(x, y) < clear) continue;
      if ((opts.avoid || AVOID).some(r => x > r[0] - 22 && x < r[2] + 22 && y > r[1] - 22 && y < r[3] + 22)) continue;
      if (Math.abs(x - map.end[0]) < 46 && y > map.end[1] - 52 && y < map.end[1] + 62) continue;   // la porte reste toujours visible
      let q = 0, dm = 1e9; for (const s of samples) { const dd = Math.hypot(s.x - x, s.y - y); if (dd < 100) q++; if (dd < dm) dm = dd; }
      cand.push({ x, y, q: q - Math.max(0, dm - clear - 6) * 0.6 });   // près de la route, mais pas collé
    }
    cand.sort((a, c) => c.q - a.q);
    const slots = [];
    for (const c of cand) {
      if (slots.length >= nSlots) break;
      if (slots.every(s => Math.hypot(s.x - c.x, s.y - c.y) >= (opts.gap || 52))) slots.push({ x: c.x, y: c.y });
    }
    map.slots = slots;
  }
  map.slots.forEach(s => { let q = 0; for (let d = 0; d <= total; d += 10) { const p = map.at(d); if (Math.hypot(p.x - s.x, p.y - s.y) < 100) q++; } s.q = q; });
  return map;
}

/* Chemin provisoire (spirale rectangulaire) utilisé tant qu'aucune carte peinte n'est fournie */
const SPIRAL_PATH = [[-20, 92], [326, 92], [326, 500], [34, 500], [34, 176], [254, 176], [254, 420], [112, 420], [112, 256], [186, 256], [186, 304]];


/* ---------- Trente cartes dessinées en code (le décor est peint par-dessus, la route est tracée par le jeu) ---------- */
const MAPDEFS = [
  { id: 'meadow', path: SPIRAL_PATH, clear: 25 },
  { id: 'forest', path: [[-20, 96], [304, 96], [304, 196], [56, 196], [56, 296], [304, 296], [304, 396], [56, 396], [56, 492], [180, 492], [180, 534]] },
  { id: 'autumn', path: [[-20, 480], [96, 480], [96, 360], [270, 360], [270, 470], [330, 470], [330, 200], [190, 200], [190, 110], [70, 110], [70, 250], [150, 250]] },
  { id: 'sky',    path: [[380, 120], [250, 120], [250, 230], [100, 230], [100, 120], [30, 120], [30, 420], [180, 420], [180, 330], [300, 330], [300, 500], [180, 500]] },
  { id: 'beach',  path: [[-20, 150], [200, 150], [310, 200], [310, 300], [200, 340], [90, 340], [50, 420], [120, 500], [250, 500], [250, 440]] },
  { id: 'swamp',  path: [[180, 66], [180, 150], [300, 150], [300, 260], [60, 260], [60, 370], [300, 370], [300, 470], [140, 470], [140, 400]] },
  { id: 'shroom', path: [[-20, 330], [90, 330], [90, 150], [200, 150], [200, 330], [310, 330], [310, 480], [180, 480], [180, 410], [250, 410]] },
  { id: 'desert', path: [[-20, 130], [120, 130], [120, 260], [240, 260], [240, 130], [326, 130], [326, 390], [200, 390], [200, 510], [50, 510], [50, 370]] },
  { id: 'snow',   path: [[60, 66], [60, 180], [180, 180], [180, 130], [310, 130], [310, 300], [60, 300], [60, 420], [310, 420], [310, 510], [170, 510]] },
  { id: 'castle', path: [[-20, 540], [330, 540], [330, 440], [30, 440], [30, 340], [330, 340], [330, 240], [30, 240], [30, 140], [250, 140], [250, 200]] },
  // Chapitre 2 : décors du chapitre 1 passés de nuit (voir art.js), nouveaux chemins
  { id: 'n_forest', path: [[-20, 130], [70, 130], [70, 250], [180, 250], [180, 130], [300, 130], [300, 360], [70, 360], [70, 480], [300, 480]] },
  { id: 'n_swamp',  path: [[380, 480], [60, 480], [60, 360], [190, 360], [190, 250], [60, 250], [60, 140], [290, 140]] },
  { id: 'n_beach',  path: [[60, 66], [60, 300], [180, 300], [180, 140], [310, 140], [310, 420], [60, 420], [60, 520], [220, 520]] },
  { id: 'n_shroom', path: [[-20, 500], [310, 500], [310, 390], [60, 390], [60, 280], [310, 280], [310, 160], [120, 160]] },
  { id: 'n_snow',   path: [[380, 150], [50, 150], [50, 280], [310, 280], [310, 400], [50, 400], [50, 520], [290, 520]] },
  // Chapitres 3 à 5 : décors du chapitre 1 passés au feu (e_), au cristal (c_) et à l'ombre (v_)
  { id: 'e_desert', path: [[-20, 200], [170, 200], [170, 130], [310, 130], [310, 310], [50, 310], [50, 430], [200, 430], [200, 520], [80, 520]] },
  { id: 'e_autumn', path: [[380, 500], [180, 500], [180, 400], [310, 400], [310, 280], [50, 280], [50, 150], [290, 150]] },
  { id: 'e_beach',  path: [[60, 66], [60, 200], [300, 200], [300, 320], [170, 320], [170, 420], [300, 420], [300, 520], [60, 520], [60, 330]] },
  { id: 'e_forest', path: [[-20, 130], [300, 130], [300, 240], [150, 240], [150, 350], [300, 350], [300, 480], [50, 480], [50, 260]] },
  { id: 'e_castle', path: [[380, 210], [240, 210], [240, 320], [310, 320], [310, 430], [180, 430], [180, 520], [50, 520], [50, 380], [120, 380], [120, 260], [50, 260], [50, 130], [180, 130]] },
  { id: 'c_meadow', path: [[180, 66], [180, 180], [50, 180], [50, 300], [310, 300], [310, 420], [50, 420], [50, 520], [200, 520]] },
  { id: 'c_forest', path: [[-20, 480], [190, 480], [190, 380], [50, 380], [50, 250], [190, 250], [190, 140], [310, 140], [310, 400]] },
  { id: 'c_swamp',  path: [[380, 130], [60, 130], [60, 240], [310, 240], [310, 360], [180, 360], [180, 490], [50, 490], [50, 360]] },
  { id: 'c_beach',  path: [[300, 66], [300, 180], [170, 180], [170, 290], [300, 290], [300, 400], [170, 400], [170, 510], [50, 510], [50, 150]] },
  { id: 'c_snow',   path: [[-20, 520], [310, 520], [310, 130], [50, 130], [50, 410], [200, 410], [200, 240]] },
  { id: 'v_meadow', path: [[-20, 150], [130, 150], [130, 270], [50, 270], [50, 390], [130, 390], [130, 510], [250, 510], [250, 390], [310, 390], [310, 270], [220, 270], [220, 150], [310, 150]] },
  { id: 'v_swamp',  path: [[380, 420], [250, 420], [250, 520], [50, 520], [50, 410], [150, 410], [150, 300], [310, 300], [310, 180], [50, 180], [50, 290]] },
  { id: 'v_shroom', path: [[60, 66], [60, 320], [180, 320], [180, 170], [310, 170], [310, 430], [60, 430], [60, 530], [200, 530]] },
  { id: 'v_autumn', path: [[380, 140], [190, 140], [190, 250], [310, 250], [310, 370], [180, 370], [180, 500], [60, 500], [60, 150]] },
  { id: 'v_castle', path: [[-20, 300], [90, 300], [90, 140], [310, 140], [310, 260], [200, 260], [200, 380], [310, 380], [310, 500], [60, 500], [60, 400]] },
];

/* ---------- Bénédictions ---------- */
const BONUSES = [
  { id: 'dmg',  name: 'Sharp Claws',     desc: '+25% damage for the whole squad', ok: () => true, apply: g => { g.mods.dmg *= 1.25; } },
  { id: 'rate', name: 'Turbo Tummy',  desc: '+15% attack speed', ok: () => true, apply: g => { g.mods.rate *= 1.15; } },
  { id: 'range', name: 'Eagle Eyes',     desc: '+12% range for every defender', ok: g => g.mods.range < 1.4, apply: g => { g.mods.range *= 1.12; } },
  { id: 'luck', name: 'Lucky Merge',   desc: '+12% chance of a bonus level on merge', ok: g => g.mods.luck < 0.6, apply: g => { g.mods.luck += 0.12; } },
  { id: 'gold', name: 'Treasure Nose',            desc: '+25% coins from every monster', ok: () => true, apply: g => { g.mods.gold *= 1.25; } },
  { id: 'heal', name: 'Cozy Gate',    desc: 'Gate gets +4 max HP and heals 4', ok: () => true, apply: g => { g.wallMax += 4; g.wall = Math.min(g.wallMax, g.wall + 4); if (g.map && g.map.end) g.fx.push({ k: 'spr', img: 'fxs_heal.png', x: g.map.end[0], y: g.map.end[1] - 10, t: 0, life: 1.0, size: 70, rise: 10 }); } },
  { id: 'slow', name: 'Frosty Rune',      desc: 'Monsters move 10% slower', ok: g => g.mods.slow < 0.4, apply: g => { g.mods.slow += 0.1; } },
  { id: 'disc', name: 'Bargain Deal',   desc: 'Summons cost 8% less', ok: g => g.mods.disc < 0.4, apply: g => { g.mods.disc += 0.08; } },
  { id: 'spell', name: 'Starfall Boost', desc: 'Starfall spell recharges 25% faster', ok: g => g.mods.spell < 0.6, apply: g => { g.mods.spell += 0.25; g.spellT = Math.min(g.spellT, g.spellMax() * 0.5); } },
  { id: 'free', name: 'Surprise Gift',           desc: 'A level 3 champion joins your squad', ok: () => true, apply: g => { if (!g.addUnit(g.randomType(), 3)) g.gold += 40; } },
];

/* ---------- Niveaux de l'aventure : une carte par niveau ---------- */
const U1 = ['slime'], U2 = ['slime', 'nibbler'], U3 = ['slime', 'nibbler', 'grumpkin'], U4 = ['slime', 'nibbler', 'grumpkin', 'flutter'], U5 = [...U4, 'acorn'];
const U6 = [...U5, 'boo', ['snail', 3]], U7 = [...U6, 'shroom', ['devlet', 4]], U8 = [...U7, 'conjurer', ['wolfie', 5]];
const U9 = [...U8.slice(0, 11), ['spinner', 4], ['boar', 5], ['rockbird', 6]];
const U10 = [...U8.slice(0, 11), ['spinner', 3], ['boar', 4], ['rockbird', 5], ['witchling', 6], ['golem', 10]];
const N1 = ['slime', 'nibbler', 'grumpkin', ['quill', 1], ['wolfie', 4], ['acorn', 5]], N2 = [...N1, ['lumoth', 2], ['boo', 4]], N3 = [...N1, ['beetle', 2], ['lumoth', 5], ['boar', 7]];
const N4 = [...N3, ['shroom', 3], ['witchling', 5], ['golem', 12]], N5 = [...N4, ['conjurer', 6], ['rockbird', 8]];
/* Chapitres 3 à 5 : chaque niveau ajoute un monstre ou en rapproche l'arrivée */
const E1 = ['slime', 'nibbler', 'grumpkin', ['cinder', 1], ['devlet', 4], ['acorn', 6]], E2 = [...E1, ['magboar', 3], ['wolfie', 5]], E3 = [...E2, ['shroom', 4], ['quill', 6]], E4 = [...E3, ['beetle', 5], ['boar', 8]], E5 = [...E4, ['conjurer', 6], ['golem', 10]];
const C1 = ['slime', 'nibbler', 'snail', ['frostwolf', 1], ['boo', 4], ['acorn', 5]], C2 = [...C1, ['crystal', 3], ['quill', 5]], C3 = [...C2, ['lumoth', 4], ['shroom', 6]], C4 = [...C3, ['beetle', 5], ['magboar', 8]], C5 = [...C4, ['witchling', 6], ['cinder', 8]];
const V1 = ['slime', 'nibbler', 'grumpkin', ['shade', 1], ['wolfie', 4], ['spinner', 5]], V2 = [...V1, ['hexer', 3], ['quill', 5]], V3 = [...V2, ['lumoth', 4], ['cinder', 6]], V4 = [...V3, ['frostwolf', 4], ['crystal', 7]], V5 = [...V4, ['magboar', 6], ['beetle', 8]];
const LEVELS = [
  { id: 1, name: 'Sunny Meadow', waves: 8, diff: 1.0, unlock: U1, reward: 30, theme: 'meadow',
    story: 'Gloops are bouncing out of the burrows! Tuck your defenders in and protect the gate.' },
  { id: 2, name: 'Nibbler Lane', waves: 8, diff: 14, unlock: U2, reward: 36, theme: 'forest',
    story: 'Tiny Nibblers swarm down the lane. They are fast but fragile: Lancers skewer them by the dozen.' },
  { id: 3, name: 'Pumpkin Patch', waves: 10, diff: 11, unlock: U3, reward: 42, theme: 'autumn',
    story: 'Grumpkins roll out of the patch. Slow, grumpy, and really tough.' },
  { id: 4, name: 'Flutter Sky', waves: 10, diff: 10, unlock: U4, reward: 50, miniboss: true, theme: 'sky',
    story: 'Flutterbats fly straight for the gate. Archers have the best aim in the squad!' },
  { id: 5, name: 'Acorn Barracks', waves: 12, diff: 9, unlock: U5, reward: 58, theme: 'beach',
    story: 'Acorn Knights are wearing shiny armor. Arrows bounce - call in the Mages!' },
  { id: 6, name: 'Boo Boo Bog', waves: 12, diff: 11, unlock: U6, reward: 66, theme: 'swamp',
    story: 'Spooky Boos drift through the mist. Metal does nothing, but Panda light makes them giggle away.' },
  { id: 7, name: 'Mushroom Hollow', waves: 14, diff: 8.2, unlock: U7, reward: 75, theme: 'shroom',
    story: 'Shroom Healers patch up their friends. Pop them first or the wave never ends!' },
  { id: 8, name: 'Dragon Dunes', waves: 15, diff: 6.3, unlock: U8, reward: 110, boss: true, theme: 'desert',
    story: 'The Gumdrop Dragon woke up hungry. Hold the gate and keep your cool!' },
  { id: 9, name: 'Frosty Peak', waves: 16, diff: 8, unlock: U9, reward: 130, miniboss: true, theme: 'snow',
    story: 'A snowstorm hides General Grumble and his grumpy horde. Stay warm, stay merged.' },
  { id: 10, name: 'Candy Castle', waves: 20, diff: 7.5, unlock: U10, reward: 220, boss: true, bossKind: 'king', theme: 'castle',
    story: 'King Cavity rules the sugar castle. Beat him and the whole kingdom gets dessert!' },
  { id: 11, name: 'Moonlit Woods', waves: 14, diff: 14, unlock: N1, reward: 150, theme: 'n_forest',
    story: 'Night falls on the kingdom. Quill Bandits prowl the woods, and they run faster once wounded!' },
  { id: 12, name: 'Lantern Marsh', waves: 15, diff: 11, unlock: N2, reward: 165, theme: 'n_swamp',
    story: 'Lights drift over the marsh. Lantern Moths make the whole horde run: shoot them down first!' },
  { id: 13, name: 'Starlit Shore', waves: 16, diff: 9.5, unlock: N3, reward: 185, miniboss: true, theme: 'n_beach',
    story: 'Beetle Knights land on the beach behind their shields. Fast heroes will crack them open.' },
  { id: 14, name: 'Glowcap Grotto', waves: 18, diff: 9, unlock: N4, reward: 210, theme: 'n_shroom',
    story: 'The whole night army gathers among the glowing mushrooms. Keep your best merges for the end.' },
  { id: 15, name: 'Throne of the Moon', waves: 20, diff: 4.5, unlock: N5, reward: 350, boss: true, bossKind: 'owl', theme: 'n_snow',
    story: 'The Owl Queen rules the endless night. Defeat her and the sun will rise again!' },
  { id: 16, name: 'Ashen Dunes', waves: 15, diff: 19, unlock: E1, reward: 240, theme: 'e_desert',
    story: 'The sand is still warm. Cinder Gloops burst into Sparks when they fall!' },
  { id: 17, name: 'Burning Grove', waves: 16, diff: 14, unlock: E2, reward: 260, theme: 'e_autumn',
    story: 'Magma Boars charge in bursts through the glowing leaves. Do not blink!' },
  { id: 18, name: 'Lava Coast', waves: 17, diff: 11.5, unlock: E3, reward: 285, miniboss: true, theme: 'e_beach',
    story: 'Waves of lava lick the shore, and General Grumble brought sunscreen.' },
  { id: 19, name: 'Smoldering Woods', waves: 18, diff: 8.8, unlock: E4, reward: 320, theme: 'e_forest',
    story: 'Every tree glows from within. Hold the line until the ashes settle.' },
  { id: 20, name: 'Dragon\'s Furnace', waves: 20, diff: 3.9, unlock: E5, reward: 500, boss: true, bossKind: 'emdragon', theme: 'e_castle',
    story: 'The Ember Dragon sleeps on a mountain of coal. Time for a wake-up call!' },
  { id: 21, name: 'Glass Meadow', waves: 15, diff: 24, unlock: C1, reward: 340, theme: 'c_meadow',
    story: 'Every blade of grass rings like a bell. Frost Wolves laugh at the cold!' },
  { id: 22, name: 'Frozen Thicket', waves: 16, diff: 16, unlock: C2, reward: 365, theme: 'c_forest',
    story: 'Crystal Golems repair themselves when nobody hits them. Focus your fire!' },
  { id: 23, name: 'Mirror Marsh', waves: 17, diff: 11.8, unlock: C3, reward: 395, miniboss: true, theme: 'c_swamp',
    story: 'The water shows twice as many monsters. Sadly, some of them are real.' },
  { id: 24, name: 'Shard Beach', waves: 18, diff: 9.8, unlock: C4, reward: 430, theme: 'c_beach',
    story: 'Sharp shells, sharper claws. Only your best merges will hold this shore.' },
  { id: 25, name: 'Crystal Summit', waves: 20, diff: 7.2, unlock: C5, reward: 650, boss: true, bossKind: 'marshal', theme: 'c_snow',
    story: 'The Frost Marshal shields his whole army. Break the ice, then break him!' },
  { id: 26, name: 'Fading Fields', waves: 15, diff: 24, unlock: V1, reward: 460, theme: 'v_meadow',
    story: 'Colors are draining away. Shades vanish just when you take aim!' },
  { id: 27, name: 'Whisper Swamp', waves: 16, diff: 22, unlock: V2, reward: 490, theme: 'v_swamp',
    story: 'Hex Witches sing your heroes to sleep. Move or merge them to wake them up!' },
  { id: 28, name: 'Hollow Caps', waves: 17, diff: 14, unlock: V3, reward: 520, miniboss: true, theme: 'v_shroom',
    story: 'The mushrooms are watching, and they do not blink.' },
  { id: 29, name: 'Last Autumn', waves: 18, diff: 10.5, unlock: V4, reward: 560, theme: 'v_autumn',
    story: 'The final leaves fall in silence. Every realm sent its worst monsters.' },
  { id: 30, name: 'Void Citadel', waves: 20, diff: 4, unlock: V5, reward: 900, boss: true, bossKind: 'voidking', theme: 'v_castle',
    story: 'The Void King swallowed every other throne. Win this, and every plushie sleeps in peace!' },
];
const K_OK = k => !!TCFG.KINDS[k];
/* ---------- Défi quotidien : un niveau + une règle, identiques pour tous le même jour ---------- */
const DAILY_RULES = [
  { id: 'swift', name: 'Swift Swarm', desc: 'Monsters move 30% faster' },
  { id: 'bunny', name: 'Bunny Day', desc: 'Only Bunny Archers can be summoned' },
  { id: 'nospell', name: 'No Magic', desc: 'No Starfall, but +40% damage' },
  { id: 'glass', name: 'Glass Gate', desc: 'Only 5 gate HP, coins +60%' },
  { id: 'rich', name: 'Gold Rush', desc: 'Coins x2, monsters +50% HP' },
];
function dailyLevel(day) {
  let h = 7; for (const c of String(day)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const bi = h % 7, base = LEVELS[bi], rule = DAILY_RULES[(h >>> 4) % DAILY_RULES.length];
  return Object.assign({}, base, { id: 100, daily: true, day: String(day), mapIdx: bi, rule: rule.id, rname: rule.name, rdesc: rule.desc, waves: 10, boss: false, miniboss: false, bossKind: null,
    reward: 90, diff: [1.2, 1.6, 2.2, 3.6, 5, 6, 6.5][bi], name: rule.name });
}

const INFINITE = { id: 0, name: 'Endless Fluff', infinite: true, diff: 1.0, theme: 'meadow' };

/* ---------- Partie ---------- */
class TDGame {
  constructor(opts) {
    opts = opts || {};
    this.seed = opts.seed == null ? (Date.now() & 0x7fffffff) : opts.seed;
    this.rng = mulberry32(this.seed);
    this.level = opts.level || INFINITE;
    this.map = opts.map || buildMap(SPIRAL_PATH);
    this.nextId = 1;
    this.reset();
  }

  reset() {
    this.state = 'play';            // 'play' | 'choose' | 'win' | 'over'
    this.wave = 0;
    this.wallMax = TCFG.WALL_HP; this.wall = this.wallMax;
    this.gold = TCFG.START_GOLD;
    this.summons = 0; this.merges = 0; this.kills = 0; this.time = 0; this.mt = {};   // mt : points de maîtrise gagnés par héros
    this.units = Array(this.map.slots.length).fill(null);
    this.enemies = []; this.fx = []; this.events = [];
    this.spawnQ = []; this.spawnT = 0; this.spawnGap = 1;
    this.mods = { dmg: 1, rate: 1, luck: 0, gold: 1, slow: 0, disc: 0, range: 1, spell: 0 };
    this.choices = []; this.adMax = 1; this.adLeft = 1; this.leakT = 0; this.revived = false;
    this.spellT = TCFG.SPELL_FIRST; this.stars = 0; this.intro = null;
    this.startWave();
  }

  get totalWaves() { return this.level.infinite ? Infinity : this.level.waves; }
  spellMax() { return TCFG.SPELL_CD / (1 + this.mods.spell); }

  /* ---------- Vagues ---------- */
  hpOf(w) {
    const g = this.level.infinite ? 1.30 : 1.285;
    return (11 * Math.pow(g, w - 1) + 2 * w) * (this.level.infinite ? 1 : this.level.diff) * (this.hpMul || 1);
  }

  pool(w) {
    const L = this.level, out = [];
    const intro = L.infinite ? PF.INF_POOL
      : L.unlock.map((u, i) => Array.isArray(u) ? [u[0], u[1], 2] : [u, i === 0 ? 1 : (i === L.unlock.length - 1 && L.unlock.length > 1 ? 3 : 1 + Math.min(i, 3)), i === 0 ? 5 : 2.5]);
    for (const [k, from, wt] of intro) if (w >= from) out.push([k, wt]);
    return out;
  }

  pickKind(w) {
    const pool = this.pool(w), tot = pool.reduce((s, p) => s + p[1], 0);
    let r = this.rng() * tot;
    for (const [k, wt] of pool) { r -= wt; if (r <= 0) return k; }
    return 'slime';
  }

  buildQ(w) {
    const L = this.level, n = 6 + Math.floor(w * 1.35), q = [];
    for (let i = 0; i < n; i++) {
      const k = this.pickKind(w), K = TCFG.KINDS[k];
      if (K.swarm) for (let j = 0; j < K.swarm; j++) q.push({ k, gap: 0.28 });
      else q.push({ k, gap: 1 });
    }
    const last = !L.infinite && w === L.waves;
    if (L.infinite ? w % 5 === 0 : (last && L.boss)) q.splice(Math.floor(q.length / 2), 0, { k: (L.infinite && w % 10 === 5) ? 'general' : (L.infinite && w % 20 === 0) ? ['owl', 'emdragon', 'marshal', 'voidking'][(w / 20 - 1) % 4] : ((L.bossKind && K_OK(L.bossKind)) ? L.bossKind : 'dragon'), gap: 1.4 });
    if (!L.infinite && L.miniboss && last) q.splice(Math.floor(q.length / 2), 0, { k: 'general', gap: 1.2 });
    return q;
  }

  startWave() {
    this.wave++;
    const w = this.wave, L = this.level;
    this.spawnQ = (this.nextQ && this.nextQ.w === w) ? this.nextQ.q : this.buildQ(w);
    this.nextQ = (L.infinite || w < L.waves) ? { w: w + 1, q: this.buildQ(w + 1) } : null;   // aperçu : la vague suivante est tirée à l'avance
    this.spawnGapBase = Math.max(0.55, 1.2 - 0.02 * w);
    this.spawnT = 2.2;
    this.adLeft = this.adMax;
    this.state = 'play';
    this.events.push({ t: 'wave' });
  }

  /* Aperçu de la prochaine vague : [[kind, nombre], ...] triés par fréquence, boss en premier. */
  preview() {
    if (!this.nextQ) return [];
    const c = {}; for (const it of this.nextQ.q) c[it.k] = (c[it.k] || 0) + 1;
    return Object.keys(c).map(k => [k, c[k]]).sort((a, b) => (TCFG.KINDS[b[0]].boss ? 1e3 : 0) + b[1] - ((TCFG.KINDS[a[0]].boss ? 1e3 : 0) + a[1]));
  }

  spawn(item) {
    const k = item.k, K = TCFG.KINDS[k], w = this.wave;
    const hp = this.hpOf(w) * K.hp * (item.big || 1);
    const base = 22 + Math.min(w, 30) * 0.35;
    this.enemies.push({
      id: this.nextId++, kind: k, d: 0, hp, maxhp: hp, spd: base * K.spd * (this.spdMul || 1), flash: 0,
      dmg: K.boss ? 5 : (item.big ? 3 : 1), boss: !!K.boss, fly: !!K.fly, big: item.big || 1, t: 0, sh: K.shell || 0,
    });
  }

  endWave() {
    this.gold += Math.round((6 + 2.2 * this.wave) * this.mods.gold);
    this.events.push({ t: 'clear' });
    if (!this.level.infinite && this.wave >= this.level.waves) { this.win(); return; }
    if (this.wave % 2 === 1) { this.startWave(); return; }          // une bénédiction toutes les 2 vagues
    const pool = BONUSES.filter(b => b.ok(this)), picks = [];
    while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(this.rng() * pool.length), 1)[0]);
    this.choices = picks; this.rerolled = false; this.state = 'choose';
  }

  win() {
    const f = this.wall / this.wallMax;
    this.stars = f >= 0.8 ? 3 : f >= 0.4 ? 2 : 1;
    this.state = 'win'; this.events.push({ t: 'win' });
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
    (this.picked = this.picked || []).push(this.choices[i].id); this.choices[i].apply(this); this.choices = []; this.startWave(); return true;
  }

  /* ---------- Unités ---------- */
  randomType() {
    if (this.onlyType) return this.onlyType;
    const ts = Object.keys(TCFG.TYPES), tot = ts.reduce((s, t) => s + TCFG.TYPES[t].weight, 0);
    let r = this.rng() * tot;
    for (const t of ts) { r -= TCFG.TYPES[t].weight; if (r <= 0) return t; }
    return ts[0];
  }
  emptySlots() { const o = []; this.units.forEach((u, i) => { if (!u) o.push(i); }); return o; }
  addUnit(type, lvl) {
    const free = this.emptySlots(); if (!free.length) return false;
    const i = free[Math.floor(this.rng() * free.length)];
    this.units[i] = { id: this.nextId++, type, lvl, cd: 0.3, kick: 0, ang: 0 }; return i;
  }
  summonCost() { return Math.max(5, Math.round(10 * Math.pow(1.07, this.summons) * (1 - this.mods.disc))); }
  summon() {
    if (this.state !== 'play') return false;
    const cost = this.summonCost();
    if (this.gold < cost || !this.emptySlots().length) return false;
    this.gold -= cost; this.summons++;
    const i = this.addUnit(this.randomType(), 1); this.events.push({ t: 'summon' }); return i !== false;
  }
  /* Recycler un défenseur contre un peu d'or : évite le blocage quand le terrain est plein. */
  sellValue(u) { return Math.max(4, Math.round(5 * Math.pow(1.7, u.lvl - 1))); }
  sell(i) {
    const u = this.units[i]; if (!u || this.state === 'over' || this.state === 'win') return false;
    this.gold += this.sellValue(u); this.units[i] = null; this.events.push({ t: 'sell' }); return true;
  }
  adReward() {
    if (this.adLeft <= 0 || this.state === 'over') return false;
    this.adLeft--;
    if (this.addUnit(this.randomType(), 2) === false) this.gold += 30;
    return true;
  }
  revive() {
    if (this.state !== 'over' || this.revived) return false;
    this.revived = true; this.wall = Math.min(this.wallMax, 5);
    for (const e of this.enemies) this.fx.push({ k: 'pop', x: this.pos(e).x, y: this.pos(e).y, t: 0, life: 0.3 });
    this.enemies = []; this.state = 'play'; return true;
  }
  canMerge(a, b) { return !!a && !!b && a.type === b.type && a.lvl === b.lvl && a.lvl < TCFG.MAX_LVL; }

  /* Déplace / fusionne / échange entre deux emplacements. Retourne 'move' | 'merge' | 'swap' | false */
  move(i, j) {
    if (this.state === 'over' || this.state === 'win') return false;
    if (i === j) return false;
    const a = this.units[i], b = this.units[j];
    if (!a) return false;
    a.slp = 0; if (b) b.slp = 0;                       // déplacer ou fusionner réveille
    if (!b) { this.units[j] = a; this.units[i] = null; return 'move'; }
    if (this.canMerge(a, b)) {
      this.units[i] = null;
      let nl = b.lvl + 1;
      if (this.rng() < this.mods.luck && nl < TCFG.MAX_LVL) nl++;
      b.lvl = nl; b.cd = 0.3; b.kick = 0.25; this.merges++; this.mt[b.type] = (this.mt[b.type] || 0) + nl;
      this.fx.push({ k: 'merge', slot: j, t: 0, life: 0.5 });
      { const sp = this.map.slots[j]; if (sp) this.fx.push({ k: 'spr', img: 'fxs_holy.png', x: sp.x, y: sp.y - 4, t: 0, life: 0.55, size: 58, rise: 0, add: true }); }
      this.events.push({ t: 'merge', lvl: nl });
      return 'merge';
    }
    this.units[i] = b; this.units[j] = a; return 'swap';
  }

  /* ---------- Synergies entre voisins ---------- */
  neighbors(si) {
    const a = this.map.slots[si], out = [];
    this.map.slots.forEach((b, j) => { if (j !== si && this.units[j] && Math.hypot(a.x - b.x, a.y - b.y) <= TCFG.NEIGH) out.push(j); });
    return out;
  }
  synOf(si) {
    const u = this.units[si], r = { dmg: 0, rate: 0, pierce: 0, burn: 1, freeze: 0 };
    if (!u) return r;
    let pup = 0;
    for (const j of this.neighbors(si)) {
      const v = this.units[j];
      if (v.type === 'panda' && u.type !== 'panda') r.dmg = Math.min(0.2, r.dmg + 0.1);
      if ((u.type === 'bunny' && v.type === 'kitty') || (u.type === 'kitty' && v.type === 'bunny')) r.rate = 0.15;
      if (u.type === 'pup' && v.type === 'pup') pup = 1;
      if (u.type === 'fox' && v.type === 'penguin') r.burn = 1.6;
      if (u.type === 'penguin' && v.type === 'fox') r.freeze = 0.1;
    }
    r.pierce = pup; return r;
  }
  /* Liens visibles : [[i, j, couleur]] pour chaque paire qui donne un bonus. */
  synLinks() {
    const out = [];
    this.units.forEach((u, i) => { if (!u) return; for (const j of this.neighbors(i)) {
      if (j < i) continue; const v = this.units[j], t = [u.type, v.type].sort().join('+');
      const c = { 'bunny+kitty': '#ff9ad0', 'pup+pup': '#e8eef5', 'fox+penguin': '#ffb347', 'bunny+panda': '#fff2a8', 'kitty+panda': '#fff2a8', 'fox+panda': '#fff2a8', 'panda+pup': '#fff2a8', 'panda+penguin': '#fff2a8', 'panda+raccoon': '#fff2a8' }[t];
      if (c) out.push([i, j, c]);
    } });
    return out;
  }

  /* ---------- Combat ---------- */
  pos(e) {
    if (e.fly) { const s = this.map.start, t = this.map.end, L = Math.hypot(t[0] - s[0], t[1] - s[1]), f = Math.min(1, e.d / L); return { x: s[0] + (t[0] - s[0]) * f, y: s[1] + (t[1] - s[1]) * f }; }
    return this.map.at(e.d);
  }
  progress(e) { if (e.fly) { const s = this.map.start, t = this.map.end; return e.d / Math.hypot(t[0] - s[0], t[1] - s[1]); } return e.d / this.map.total; }
  unitDmg(u) { return TCFG.TYPES[u.type].dmg * Math.pow(TCFG.DMG_PER_LVL, u.lvl - 1) * this.mods.dmg * ((this.mods.mast && this.mods.mast[u.type]) || 1); }
  cooldown(u, si) { const sy = (this._syn && this._syn[si]) || null; return TCFG.TYPES[u.type].cd * Math.pow(TCFG.CD_PER_LVL, u.lvl - 1) / (this.mods.rate * (1 + (sy ? sy.rate : 0))); }
  rangeOf(u) { return TCFG.TYPES[u.type].range * (1 + TCFG.RANGE_PER_LVL * (u.lvl - 1)) * this.mods.range; }
  mult(type, e) {
    const K = TCFG.KINDS[e.kind]; let m = 1;
    if (K.armor) m *= VS[K.armor][type];
    if (e.fly) m *= VS.fly[type];
    return m;
  }

  fire(u, si) {
    const T = TCFG.TYPES[u.type], s = this.map.slots[si], R = this.rangeOf(u);
    const inR = [];
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.d < 6 || e.gone) continue;
      if (this.mult(u.type, e) <= 0) continue;
      const p = this.pos(e); if (Math.hypot(p.x - s.x, p.y - s.y) <= R) inR.push([e, p]);
    }
    if (!inR.length) return false;
    const sy = (this._syn && this._syn[si]) || { dmg: 0, pierce: 0, burn: 1, freeze: 0 };
    if (u.tgt === 'strong') inR.sort((a, b) => b[0].hp - a[0].hp); else if (u.tgt === 'last') inR.sort((a, b) => this.progress(a[0]) - this.progress(b[0])); else inR.sort((a, b) => this.progress(b[0]) - this.progress(a[0]));
    const [first, fp] = inR[0], d = this.unitDmg(u) * (1 + sy.dmg), hits = [];
    if (T.pierce) {
      const n = T.pierce + Math.floor(u.lvl / 3) + sy.pierce;
      const near = inR.slice().sort((a, b) => Math.hypot(a[1].x - s.x, a[1].y - s.y) - Math.hypot(b[1].x - s.x, b[1].y - s.y));
      for (let i = 0; i < Math.min(n, near.length); i++) hits.push([near[i][0], d]);
    } else if (T.splash) {
      const rad = T.splash + u.lvl * 3;
      for (const [e, p] of inR) { const dist = Math.hypot(p.x - fp.x, p.y - fp.y); if (dist <= rad) hits.push([e, e === first ? d : d * 0.6]); }
      for (const e of this.enemies) if (!inR.find(x => x[0] === e) && e.hp > 0 && e.d >= 6 && !e.gone) { const p = this.pos(e); if (Math.hypot(p.x - fp.x, p.y - fp.y) <= rad && Math.hypot(p.x - s.x, p.y - s.y) <= R + rad) hits.push([e, d * 0.6]); }
    } else hits.push([first, d]);
    for (const [e, dm0] of hits) {
      let dm = PF.monHit(e, dm0); if (e.broke) { { const ps = this.pos(e); this.fx.push({ k: 'pop', x: ps.x, y: ps.y, t: 0, life: 0.35 }); } }      // bouclier du scarabée
      e.hp -= dm * this.mult(u.type, e); e.flash = 0.08;
      if (e === first) { const pn = this.pos(e); this.fx.push({ k: 'num', v: Math.round(dm * this.mult(u.type, e)), x: pn.x, y: pn.y - 18, t: 0, life: 0.55 }); }
      if (T.steal && this.rng() < T.steal + 0.02 * u.lvl) { const n = 1 + Math.floor(u.lvl / 3); this.gold += n; this.stolen = (this.stolen || 0) + n; this.fx.push({ k: 'coin', v: n, x: s.x, y: s.y - 40, t: 0, life: 0.8 }); }
      if (T.burn) { e.burn = T.burn; e.burnD = d * 0.32 * (1 + 0.1 * u.lvl) * sy.burn; }
      if (T.chill && !TCFG.KINDS[e.kind].cold) { e.chill = T.chill + 0.12 * u.lvl; if (!e.boss && this.rng() < 0.08 + 0.025 * u.lvl + sy.freeze) { e.freeze = 0.7; const pe = this.pos(e); this.fx.push({ k: 'spr', img: 'fxs_ice.png', x: pe.x, y: pe.y - 4, t: 0, life: 0.5, size: 40, rise: 0 }); } }
      if (T.holy) { const pe = this.pos(e); this.fx.push({ k: 'spr', img: 'fxs_holy.png', x: pe.x, y: pe.y - 6, t: 0, life: 0.4, size: 36, rise: 0, add: true }); }
      if (u.type === 'lance' && e === first) { const pe = this.pos(e); this.fx.push({ k: 'spr', img: 'fxs_hit.png', x: pe.x, y: pe.y - 6, t: 0, life: 0.3, size: 30, rise: 0, add: true }); }
      if (u.type === 'mage' && e === first) { const pe = this.pos(e); this.fx.push({ k: 'spr', img: 'fxs_magic.png', x: pe.x, y: pe.y - 6, t: 0, life: 0.45, size: 34, rise: 0 }); }
    }
    u.kick = 0.12; u.ang = Math.atan2(fp.y - s.y, fp.x - s.x);
    this.fx.push({ k: 'shot', slot: si, tx: fp.x, ty: fp.y, t: 0, life: 0.3, type: u.type, lvl: u.lvl });
    this.events.push({ t: 'shot', type: u.type });
    return true;
  }

  /* ---------- Pouvoir actif des héros niveau max ---------- */
  powerReady(si) { const u = this.units[si]; return !!u && u.lvl >= TCFG.MAX_LVL && !(u.pw > 0) && !(u.slp > 0) && this.state === 'play'; }
  usePower(si) {
    if (!this.powerReady(si)) return false;
    const u = this.units[si], s = this.map.slots[si], d = this.unitDmg(u), list = this.enemies.filter(e => e.hp > 0);
    const hit = (e, v) => { e.hp -= v * this.mult(u.type, e) * (this.mult(u.type, e) > 0 ? 1 : 0); e.flash = 0.25; const p = this.pos(e); this.fx.push({ k: 'pop', x: p.x, y: p.y, t: 0, life: 0.35 }); };
    if (u.type === 'bunny') { const t = list.slice().sort((a, b) => b.hp - a.hp).slice(0, 8); t.forEach(e => hit(e, d * 6)); }
    else if (u.type === 'kitty') { const f = list.slice().sort((a, b) => this.progress(b) - this.progress(a))[0]; if (f) { const fp = this.pos(f); list.forEach(e => { const p = this.pos(e); if (Math.hypot(p.x - fp.x, p.y - fp.y) <= 80) hit(e, d * 9); }); this.fx.push({ k: 'meteor', x: fp.x, y: fp.y, t: 0, life: 0.6 }); } }
    else if (u.type === 'pup') { list.forEach(e => { const p = this.pos(e); if (Math.hypot(p.x - s.x, p.y - s.y) <= this.rangeOf(u) * 1.5) hit(e, d * 5); }); }
    else if (u.type === 'fox') { list.forEach(e => { e.burn = 5; e.burnD = d * 0.9; hit(e, d * 1.5); }); }
    else if (u.type === 'penguin') { list.forEach(e => { if (TCFG.KINDS[e.kind].cold) return; if (e.boss) e.chill = 3; else e.freeze = 2.2; e.flash = 0.25; }); }
    else if (u.type === 'panda') { this.wall = Math.min(this.wallMax, this.wall + 3); list.forEach(e => { const p = this.pos(e); if (Math.hypot(p.x - s.x, p.y - s.y) <= this.rangeOf(u) * 1.5) hit(e, d * 4); }); }
    else if (u.type === 'raccoon') { list.forEach(e => hit(e, d * 3)); const n = 15 + 2 * this.wave; this.gold += n; this.stolen = (this.stolen || 0) + n; this.fx.push({ k: 'coin', v: n, x: s.x, y: s.y - 40, t: 0, life: 1.2 }); }
    u.pw = TCFG.POWER_CD; u.kick = 0.3; this.fx.push({ k: 'merge', slot: si, t: 0, life: 0.7 });
    this.events.push({ t: 'power', type: u.type }); return true;
  }
  setTarget(si, mode) { const u = this.units[si]; if (u) u.tgt = mode; }

  /* Fusion automatique : fusionne toutes les paires disponibles (plus bas niveaux d'abord). */
  autoMerge() {
    if (this.state !== 'play') return 0;
    let n = 0, did = true;
    while (did) {
      did = false;
      const idx = []; this.units.forEach((u, i) => { if (u) idx.push(i); });
      idx.sort((a, b) => this.units[a].lvl - this.units[b].lvl);
      outer: for (let x = 0; x < idx.length; x++) for (let y = x + 1; y < idx.length; y++) {
        if (this.canMerge(this.units[idx[x]], this.units[idx[y]])) { this.move(idx[x], idx[y]); n++; did = true; break outer; }
      }
    }
    return n;
  }

  applyRule() {
    const r = this.level.rule; if (!r) return;
    if (r === 'swift') this.spdMul = (this.spdMul || 1) * 1.3;
    else if (r === 'bunny') this.onlyType = 'bunny';
    else if (r === 'nospell') { this.noSpell = true; this.mods.dmg *= 1.4; }
    else if (r === 'glass') { this.wallMax = 5; this.wall = 5; this.mods.gold *= 1.6; }
    else if (r === 'rich') { this.mods.gold *= 2; this.hpMul = (this.hpMul || 1) * 1.5; }
  }

  castSpell() {
    if (this.noSpell) return false;
    if (this.state !== 'play' || this.spellT > 0) return false;
    this.spellT = this.spellMax();
    const dmg = this.hpOf(this.wave) * 0.4;
    for (const e of this.enemies) {
      const p = this.pos(e); e.hp -= e.boss ? dmg * 0.4 : dmg; e.flash = 0.3;
      this.fx.push({ k: 'meteor', x: p.x, y: p.y, t: -Math.random() * 0.35, life: 0.6 });
    }
    this.events.push({ t: 'spell' });
    return true;
  }

  killReward(e) { const K = TCFG.KINDS[e.kind]; return Math.max(1, Math.round((1.5 + 0.38 * this.wave) * K.gold * this.mods.gold * (e.big || 1) / (e.spawned ? 2 : 1))); }

  update(dt) {
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter(f => f.t < f.life);
    if (this.leakT > 0) this.leakT -= dt;
    if (this.state !== 'play') return;
    this.time += dt;
    if (this.spellT > 0) this.spellT = Math.max(0, this.spellT - dt);

    if (this.spawnQ.length) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { const it = this.spawnQ.shift(); this.spawn(it); this.spawnT += it.gap * this.spawnGapBase; }
    }
    this._syn = this.units.map((u, i) => u ? this.synOf(i) : null);
    this.units.forEach((u, i) => {
      if (!u) return;
      u.kick = Math.max(0, u.kick - dt); if (u.slp > 0) { u.slp -= dt; return; } u.cd -= dt;
      if (u.cd <= 0) u.cd = this.fire(u, i) ? this.cooldown(u, i) : 0.08;
      if (u.pw > 0) u.pw = Math.max(0, u.pw - dt);
    });

    const k = 1 - this.mods.slow, born = [];
    const lamps = this.enemies.filter(e => TCFG.KINDS[e.kind].haste && e.hp > 0).map(e => [e, this.pos(e), TCFG.KINDS[e.kind].haste]);
    for (const e of this.enemies) {
      e.flash = Math.max(0, e.flash - dt); e.t += dt;
      let sm = 1;
      if (e.burn > 0) { e.burn -= dt; e.hp -= (e.burnD || 0) * dt; }
      if (e.freeze > 0) { e.freeze -= dt; sm = 0; } else if (e.chill > 0) { e.chill -= dt; sm = 0.55; }
      const K = TCFG.KINDS[e.kind];
      sm *= PF.monTick(e, K, dt);
      e.lit = 0; if (lamps.length && !K.haste && !e.boss) { const p = this.pos(e); for (const [, q, h] of lamps) if (Math.hypot(p.x - q.x, p.y - q.y) < 58) { sm *= h; e.lit = 1; break; } }
      e.d += e.spd * k * sm * dt;
      if (K.hex && e.d > 30 && PF.monEvery(e, 'xT', K.hex, dt)) {       // endort le héros éveillé le plus proche
        const p = this.pos(e); let bi = -1, bd = 170; this.units.forEach((u, i) => { if (!u || u.slp > 0) return; const s = this.map.slots[i], q = Math.hypot(s.x - p.x, s.y - p.y); if (q < bd) { bd = q; bi = i; } });
        if (bi >= 0) { this.units[bi].slp = PF.HEX_T; this.fx.push({ k: 'hex', x: p.x, y: p.y, tx: this.map.slots[bi].x, ty: this.map.slots[bi].y, t: 0, life: 0.5 }); }
      }
      if (K.ward && e.d > 30 && PF.monEvery(e, 'wT', 5, dt)) { const p = this.pos(e); for (const o of this.enemies) if (o !== e && !o.boss && o.hp > 0) { const q = this.pos(o); if (Math.hypot(q.x - p.x, q.y - p.y) < 110) o.sh = Math.max(o.sh || 0, K.ward); } this.fx.push({ k: 'ward', x: p.x, y: p.y, t: 0, life: 0.6 }); }
      if (K.heals) {
        e.hT = (e.hT || 0) + dt;
        if (e.hT >= 2.2) {
          e.hT = 0; const p = this.pos(e);
          for (const o of this.enemies) if (o !== e && o.hp > 0 && o.hp < o.maxhp) {
            const q = this.pos(o);
            if (Math.hypot(q.x - p.x, q.y - p.y) < 62) { o.hp = Math.min(o.maxhp, o.hp + o.maxhp * 0.1); this.fx.push({ k: 'heal', x: q.x, y: q.y, t: 0, life: 0.5 }); this.fx.push({ k: 'spr', img: 'fxs_heal.png', x: q.x, y: q.y - 8, t: 0, life: 0.6, size: 26, rise: 8 }); }
          }
        }
      }
      if (K.summons && e.d > 30) {
        e.sT = (e.sT || 0) + dt;
        if (e.sT >= 5) {
          e.sT = 0; const sk = typeof K.summons === 'string' ? K.summons : 'slime', hp = this.hpOf(this.wave) * 0.5;
          born.push({ id: this.nextId++, kind: sk, d: TCFG.KINDS[sk].fly ? 0 : Math.max(0, e.d - 24), hp, maxhp: hp, spd: e.spd * (sk === 'slime' ? 1.3 : 2.4), flash: 0, dmg: 1, boss: false, fly: !!TCFG.KINDS[sk].fly, big: 1, t: 0, spawned: true });
          this.fx.push({ k: 'heal', x: this.pos(e).x, y: this.pos(e).y, t: 0, life: 0.5 });
        }
      }
    }
    for (const b of born) this.enemies.push(b);

    const alive = [], bits = []; const end = this.map.total;
    for (const e of this.enemies) {
      const p = this.pos(e), limit = e.fly ? Math.hypot(this.map.end[0] - this.map.start[0], this.map.end[1] - this.map.start[1]) : end;
      if (e.hp <= 0) {
        this.gold += this.killReward(e); this.kills++;
        this.fx.push({ k: 'pop', x: p.x, y: p.y, t: 0, life: 0.35 });
        this.fx.push({ k: 'spr', img: 'fxs_gold.png', x: p.x, y: p.y - 6, t: 0, life: 0.7, size: e.boss ? 54 : 30, rise: 16 });
        this.events.push({ t: 'kill', boss: e.boss });
        const sp = TCFG.KINDS[e.kind].split; if (sp) for (const back of [0, 16]) { const hp = this.hpOf(this.wave) * TCFG.KINDS[sp].hp; bits.push({ id: this.nextId++, kind: sp, d: Math.max(6, e.d - back), hp, maxhp: hp, spd: e.spd * TCFG.KINDS[sp].spd, flash: 0, dmg: 1, boss: false, fly: false, big: 1, t: 0, spawned: true }); }
      } else if (e.d >= limit) {
        this.wall -= e.dmg; this.leakT = 0.35; this.events.push({ t: 'leak' });
      } else alive.push(e);
    }
    this.enemies = alive.concat(bits);

    if (this.wall <= 0) { this.wall = 0; this.state = 'over'; this.events.push({ t: 'lose' }); return; }
    if (!this.spawnQ.length && !this.enemies.length) this.endWave();
  }
}

root.TD = { dailyLevel, DAILY_RULES, TCFG, TDGame, BONUSES, LEVELS, INFINITE, buildMap, SPIRAL_PATH, MAPDEFS, mulberry32 };
if (typeof module !== 'undefined' && module.exports) module.exports = root.TD;
})(typeof window !== 'undefined' ? window : globalThis);
