'use strict';
/* ============================================================
   PLUSHFORT — illustrations
   1) Dessins chibi de secours, générés par le code (le jeu est complet sans aucune image).
   2) Si un fichier public/assets/<nom>.png existe (images Canva), il remplace automatiquement le dessin de secours.
   Noms attendus : voir ASSETS_PROMPTS.md / tools/assets.json.
   ============================================================ */
(function (root) {
const PF = root.PF;
const TAU = Math.PI * 2;
const OUT = '#4a2c5a';                       // contour prune
const cache = {}, ext = {};                  // cache de dessins ; images externes chargées
let pending = 0, total = 0;

/* ---------- Chargement des images facultatives ---------- */
function tryLoad(name) {
  pending++; total++;
  const im = new Image();
  im.onload = () => { ext[name] = im; for (const k of Object.keys(cache)) if (k.indexOf(name.replace(/\.(png|jpg)$/, '')) === 0) delete cache[k]; pending--; };
  im.onerror = () => { pending--; };
  im.src = 'assets/' + name + '?v=' + (root.__BUILD || '');
}
function init() {            // charge la liste des images présentes (public/assets/manifest.json, générée au build)
  pending++;
  fetch('assets/manifest.json?v=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => []).then(list => { (list || []).forEach(tryLoad); pending--; });
}
const loading = () => pending > 0;
function extImg(base) { return ext[base + '.png'] || ext[base + '.jpg'] || null; }

/* ---------- Outils de dessin ---------- */
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ell(g, x, y, rx, ry, fill, stroke, lw) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke !== false) { g.lineWidth = lw || 3.5; g.strokeStyle = stroke || OUT; g.stroke(); }
}
function poly(g, pts, fill, stroke, lw) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke !== false) { g.lineWidth = lw || 3.5; g.strokeStyle = stroke || OUT; g.lineJoin = 'round'; g.stroke(); }
}
function rrect(g, x, y, w, h, r, fill, stroke, lw) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke !== false) { g.lineWidth = lw || 3.5; g.strokeStyle = stroke || OUT; g.stroke(); }
}
function star(g, x, y, r, fill, stroke) {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath();
  g.fillStyle = fill; g.fill(); if (stroke !== false) { g.lineWidth = 2.5; g.strokeStyle = stroke || OUT; g.lineJoin = 'round'; g.stroke(); }
}
function eyes(g, cx, cy, gap, r, mood, col) {   // mood : 'happy' | 'angry' | 'sleepy' | 'dot'
  for (const s of [-1, 1]) {
    const x = cx + s * gap;
    if (mood === 'sleepy') { g.beginPath(); g.arc(x, cy, r, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); continue; }
    ell(g, x, cy, r, r * 1.25, col || '#3a2450', false); ell(g, x - r * 0.3, cy - r * 0.45, r * 0.4, r * 0.4, '#fff', false); ell(g, x + r * 0.35, cy + r * 0.4, r * 0.18, r * 0.18, '#fff', false);
    if (mood === 'angry') { g.beginPath(); g.moveTo(x - s * r * 1.4, cy - r * 2.1 + (s < 0 ? 0 : 0)); g.lineTo(x + s * r * 1.2, cy - r * 1.0); g.lineWidth = 3.4; g.strokeStyle = OUT; g.lineCap = 'round'; g.stroke(); }
  }
}
function cheeks(g, cx, cy, gap, r, col) { for (const s of [-1, 1]) { g.globalAlpha = 0.55; ell(g, cx + s * gap, cy, r, r * 0.65, col || '#ff8fb3', false); g.globalAlpha = 1; } }
function smile(g, cx, cy, w, open) {
  g.beginPath(); if (open) { g.arc(cx, cy, w, 0, Math.PI); g.closePath(); g.fillStyle = '#7a2d4a'; g.fill(); } else { g.arc(cx, cy - w * 0.4, w, 0.2 * Math.PI, 0.8 * Math.PI); }
  g.lineWidth = 2.6; g.strokeStyle = OUT; g.lineCap = 'round'; g.stroke();
}
function shade(hex, k) {   // k>0 éclaircit, k<0 assombrit
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = k >= 0 ? 255 : 0, a = Math.abs(k); r = Math.round(r + (f - r) * a); gg = Math.round(gg + (f - gg) * a); b = Math.round(b + (f - b) * a);
  return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1);
}
function sparkle(g, x, y, r, col) { g.fillStyle = col || '#fff'; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }

/* ============================================================
   DÉFENSEURS : 6 classes x 4 rangs. Toile 128x128, pieds vers y=118.
   ============================================================ */
function drawIcon(name) {
  const c = mk(64, 64), g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  switch (name) {
    case 'star_off': star(g, 32, 34, 27, '#d9cfe0', '#a595b5'); break;
    case 'sound': poly(g, [[8, 24], [20, 24], [34, 10], [34, 54], [20, 40], [8, 40]], '#ffb347', OUT, 4); g.beginPath(); g.arc(34, 32, 11, -0.9, 0.9); g.moveTo(34 + 20 * Math.cos(-0.9), 32 + 20 * Math.sin(-0.9)); g.arc(34, 32, 20, -0.9, 0.9); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); break;
    case 'note': ell(g, 20, 48, 10, 8, '#ff7eb6', OUT, 3.5); ell(g, 46, 42, 10, 8, '#ff7eb6', OUT, 3.5); g.beginPath(); g.moveTo(28, 46); g.lineTo(28, 12); g.lineTo(54, 6); g.lineTo(54, 40); g.lineWidth = 5; g.strokeStyle = OUT; g.stroke(); break;
    case 'vib': rrect(g, 20, 8, 24, 48, 7, '#9be7ff', OUT, 4); ell(g, 32, 48, 3, 3, OUT, false); g.beginPath(); g.moveTo(10, 22); g.lineTo(5, 32); g.lineTo(10, 42); g.moveTo(54, 22); g.lineTo(59, 32); g.lineTo(54, 42); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); break;
    case 'trash': rrect(g, 14, 20, 36, 38, 6, '#ff8f8f', OUT, 4); rrect(g, 8, 10, 48, 10, 4, '#ffb5b5', OUT, 4); g.beginPath(); g.moveTo(24, 28); g.lineTo(24, 50); g.moveTo(32, 28); g.lineTo(32, 50); g.moveTo(40, 28); g.lineTo(40, 50); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); break;
    case 'wheel': ell(g, 32, 32, 26, 26, '#fff', OUT, 4); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 24, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.closePath(); g.fillStyle = i % 2 ? '#ff7eb6' : '#ffd84d'; g.fill(); } ell(g, 32, 32, 26, 26, null, OUT, 4); ell(g, 32, 32, 6, 6, '#fff', OUT, 3); break;
    case 'check': g.beginPath(); g.moveTo(12, 34); g.lineTo(26, 48); g.lineTo(52, 16); g.lineWidth = 9; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#7bd88f'; g.stroke(); break;
    case 'skull': ell(g, 32, 28, 22, 20, '#fff', OUT, 4); rrect(g, 22, 40, 20, 14, 4, '#fff', OUT, 3.5); ell(g, 24, 28, 5, 6, OUT, false); ell(g, 40, 28, 5, 6, OUT, false); break;
    case 'fire': poly(g, [[32, 6], [48, 28], [52, 44], [32, 58], [12, 44], [16, 28], [24, 36]], '#ff9a2e', OUT, 4); ell(g, 32, 46, 9, 10, '#ffe27a', false); break;
    default: ell(g, 32, 32, 20, 20, '#ddd', OUT, 4);
  }
  return c;
}

/* ============================================================
   DÉCORS : 10 thèmes. Le décor est dessiné sans route ; la route est tracée par le jeu par-dessus.
   ============================================================ */
const THEMES = {   // palettes plus profondes, route de terre cerclée de brun foncé
  meadow: { top: '#7ec8f0', bot: '#5fae4a', road: '#d9b985', edge: '#4a2f1c', deco: ['flower', 'bush', 'cloud'], dot: '#e8ffd0' },
  forest: { top: '#8fcf9a', bot: '#2f8a4a', road: '#cfae7c', edge: '#3d2616', deco: ['tree', 'bush', 'flower'], dot: '#c9f2b0' },
  autumn: { top: '#f2b36a', bot: '#c9692a', road: '#e0bf8c', edge: '#4a2814', deco: ['tree_o', 'pumpkin', 'bush_o'], dot: '#ffe0a8' },
  sky:    { top: '#5aa8f0', bot: '#b8dcff', road: '#f2ecdf', edge: '#33507a', deco: ['cloud', 'cloud', 'star_d'], dot: '#ffffff' },
  beach:  { top: '#f6cf8a', bot: '#2fb6c9', road: '#ecd29a', edge: '#5a3a1c', deco: ['shell', 'palm', 'wave'], dot: '#fff7dc' },
  swamp:  { top: '#7fae8c', bot: '#3f7a62', road: '#bfae7a', edge: '#33301a', deco: ['reed', 'bush', 'pond'], dot: '#cfe8b8' },
  shroom: { top: '#a778d8', bot: '#5a3a9a', road: '#d4b2c8', edge: '#2e1a4a', deco: ['mushroom', 'flower_p', 'sparkle'], dot: '#e8c8ff' },
  desert: { top: '#f0b25a', bot: '#d98a2e', road: '#e8cf9a', edge: '#5a3414', deco: ['cactus', 'rock', 'bone'], dot: '#ffe8b0' },
  snow:   { top: '#8cb8e0', bot: '#dcebf8', road: '#f4f8fc', edge: '#3d5a7a', deco: ['pine', 'snowman', 'flake'], dot: '#ffffff' },
  castle: { top: '#5a3a7a', bot: '#8f4a6a', road: '#cdb08a', edge: '#2a1424', deco: ['candy', 'lolly', 'sparkle'], dot: '#ffd8f0' },
};
function rng32(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function drawDeco(g, kind, x, y, s, r) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
  switch (kind) {
    case 'flower': case 'flower_p': { const pc = kind === 'flower' ? ['#ff9ac8', '#fff', '#ffd84d'][(r() * 3) | 0] : '#fff'; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); ell(g, 0, -7, 4.5, 6, pc, OUT, 2); } ell(g, 0, 0, 4, 4, '#ffd84d', OUT, 2); break; }
    case 'bush': case 'bush_o': { const bc = kind === 'bush' ? '#6cc46a' : '#e8923b'; ell(g, -9, 2, 11, 9, bc, OUT, 2.5); ell(g, 9, 2, 11, 9, bc, OUT, 2.5); ell(g, 0, -5, 12, 10, shade(bc, 0.15), OUT, 2.5); break; }
    case 'tree': case 'tree_o': { const tc = kind === 'tree' ? '#58b85c' : '#f08a3a'; rrect(g, -4, 2, 8, 16, 3, '#a9693a', OUT, 2.5); ell(g, 0, -8, 17, 16, tc, OUT, 3); ell(g, -6, -12, 5, 3, '#fff', false); break; }
    case 'pumpkin': ell(g, 0, 0, 12, 9, '#ff9a3d', OUT, 2.5); ell(g, -5, 0, 5, 8, '#ffb35c', false); rrect(g, -2, -11, 4, 6, 2, '#5aa14a', OUT, 2); break;
    case 'cloud': g.globalAlpha = 0.95; ell(g, -12, 4, 12, 9, '#fff', false); ell(g, 6, 0, 15, 12, '#fff', false); ell(g, 20, 5, 10, 8, '#fff', false); g.globalAlpha = 1; break;
    case 'star_d': star(g, 0, 0, 8, '#fff6a8'); break;
    case 'shell': ell(g, 0, 0, 9, 8, '#ffc2d8', OUT, 2.2); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(0, 7); g.lineTo(i * 6, -6); g.lineWidth = 1.6; g.strokeStyle = OUT; g.stroke(); } break;
    case 'palm': g.beginPath(); g.moveTo(0, 18); g.quadraticCurveTo(6, 0, 0, -14); g.lineWidth = 6; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#c98a4b'; g.stroke(); for (const a of [-2.6, -1.9, -1.2, -0.5]) { g.save(); g.translate(0, -14); g.rotate(a + 1.4); ell(g, 10, 0, 12, 4.4, '#5fcf7a', OUT, 2.2); g.restore(); } break;
    case 'wave': g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-7, -7, 0, 0); g.quadraticCurveTo(7, 7, 14, 0); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); break;
    case 'reed': for (const x of [-5, 0, 5]) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x * 1.4, -12); g.lineWidth = 3; g.strokeStyle = '#6a8a4a'; g.stroke(); ell(g, x * 1.4, -14, 3, 6, '#a9693a', OUT, 2); } break;
    case 'pond': ell(g, 0, 0, 18, 9, '#8fe0ff', OUT, 2.5); ell(g, -5, -2, 5, 2, '#fff', false); break;
    case 'mushroom': rrect(g, -4, 0, 8, 12, 3, '#fff3e0', OUT, 2.2); ell(g, 0, 0, 13, 10, '#ff7a8f', OUT, 2.6); ell(g, -5, -2, 2.6, 2.6, '#fff', false); ell(g, 4, -3, 2.2, 2.2, '#fff', false); break;
    case 'sparkle': sparkle(g, 0, 0, 7, '#fff'); break;
    case 'cactus': rrect(g, -5, -14, 10, 28, 5, '#6fd08a', OUT, 2.6); rrect(g, -14, -6, 7, 12, 3, '#6fd08a', OUT, 2.4); rrect(g, 7, -10, 7, 12, 3, '#6fd08a', OUT, 2.4); ell(g, 0, -14, 2, 2, '#ff9ac8', false); break;
    case 'rock': ell(g, 0, 2, 13, 9, '#b8b0c8', OUT, 2.6); ell(g, -4, -1, 4, 2.4, '#fff', false); break;
    case 'bone': g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.lineWidth = 5; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 2.6; g.strokeStyle = '#fff'; g.stroke(); for (const sx of [-9, 9]) for (const sy of [-3, 3]) ell(g, sx, sy, 3, 3, '#fff', OUT, 1.8); break;
    case 'pine': poly(g, [[0, -22], [12, -4], [-12, -4]], '#4aa96a', OUT, 2.5); poly(g, [[0, -12], [16, 8], [-16, 8]], '#58bf7a', OUT, 2.5); rrect(g, -3, 8, 6, 8, 2, '#a9693a', OUT, 2); poly(g, [[0, -22], [5, -14], [-5, -14]], '#fff', false); break;
    case 'snowman': ell(g, 0, 6, 11, 10, '#fff', OUT, 2.6); ell(g, 0, -8, 8, 8, '#fff', OUT, 2.6); ell(g, -3, -9, 1.2, 1.2, OUT, false); ell(g, 3, -9, 1.2, 1.2, OUT, false); poly(g, [[0, -7], [7, -6], [0, -5]], '#ff9a3d', false); rrect(g, -7, -17, 14, 5, 2, '#7a5af8', OUT, 2); break;
    case 'flake': g.globalAlpha = 0.9; for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.lineWidth = 2.2; g.strokeStyle = '#8ec5f0'; g.stroke(); } g.globalAlpha = 1; break;
    case 'candy': ell(g, 0, 0, 9, 9, '#ff9ac8', OUT, 2.4); poly(g, [[-9, 0], [-18, -6], [-18, 6]], '#ffd84d', OUT, 2.2); poly(g, [[9, 0], [18, -6], [18, 6]], '#ffd84d', OUT, 2.2); g.beginPath(); g.moveTo(-5, -6); g.lineTo(5, 6); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); break;
    case 'lolly': rrect(g, -1.5, 0, 3, 18, 1.5, '#fff', OUT, 2); ell(g, 0, -4, 10, 10, '#7a5af8', OUT, 2.6); g.beginPath(); g.arc(0, -4, 5, 0, 5); g.lineWidth = 2.4; g.strokeStyle = '#fff'; g.stroke(); break;
  }
  g.restore();
}
/* Décor complet 360x640 (x2 pour la netteté). path = points de la route pour ne rien poser dessus. */
function drawBackground(theme, map, seed) {
  const T = THEMES[theme] || THEMES.meadow, K = 2, c = mk(360 * K, 640 * K), g = c.getContext('2d'); g.scale(K, K);
  const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, T.top); gr.addColorStop(1, T.bot); g.fillStyle = gr; g.fillRect(0, 0, 360, 640);
  const r = rng32(seed || 7);
  g.globalAlpha = 0.35; for (let i = 0; i < 70; i++) { const x = r() * 360, y = 40 + r() * 580; g.fillStyle = T.dot; g.beginPath(); g.arc(x, y, 1.5 + r() * 3.5, 0, TAU); g.fill(); } g.globalAlpha = 1;
  const near = (x, y) => { if (!map) return false; for (let d = 0; d <= map.total; d += 12) { const p = map.at(d); if (Math.hypot(p.x - x, p.y - y) < map.roadHalf + 20) return true; } return false; };
  const slots = map ? map.slots : [];
  const items = [];
  for (let i = 0; i < 90 && items.length < 46; i++) {
    const x = 14 + r() * 332, y = 58 + r() * 500, k = T.deco[(r() * T.deco.length) | 0];
    if (near(x, y) || slots.some(s => Math.hypot(s.x - x, s.y - y) < 30)) continue;
    items.push({ x, y, k, s: 0.85 + r() * 0.55 });
  }
  items.sort((a, b) => a.y - b.y); items.forEach(it => drawDeco(g, it.k, it.x, it.y, it.s, r));
  return c;
}
/* Route tracée par le jeu : bord, bande claire, pointillés */
function drawRoad(g, map, theme) {
  const T = THEMES[theme] || THEMES.meadow;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); map.path.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  path(); g.strokeStyle = 'rgba(10,4,2,0.4)'; g.lineWidth = map.roadHalf * 2 + 16; g.save(); g.translate(0, 5); g.stroke(); g.restore();
  path(); g.strokeStyle = '#1c0f08'; g.lineWidth = map.roadHalf * 2 + 10; g.stroke();
  path(); g.strokeStyle = T.edge; g.lineWidth = map.roadHalf * 2 + 5; g.stroke();
  const rt = extImg('road'); path(); g.strokeStyle = rt ? g.createPattern(rt, 'repeat') : T.road; g.lineWidth = map.roadHalf * 2 - 2; g.stroke();
  path(); g.strokeStyle = 'rgba(70,40,20,0.22)'; g.lineWidth = 4; g.setLineDash([3, 14]); g.stroke(); g.setLineDash([]);
  g.restore();
}

/* ---------- Accès publics (avec cache + remplacement par les images Canva) ---------- */
function get(key, make) { return cache[key] || (cache[key] = make()); }
const blank = mk(8, 8);
const API = {
  init, loading, THEMES, drawRoad, shade, mk, sparkle, star, poly, ell, rrect, OUT,
  defender(id, lvl) { return extImg(id + PF.rankOf(lvl)) || blank; },
  monster(id) { return extImg('m_' + id) || blank; },
  icon(name) { return extImg('ic_' + name) || get('ic_' + name, () => drawIcon(name)); },
  background(theme, map, key) { return extImg('bg_' + theme) ? { img: extImg('bg_' + theme), ext: true } : { img: get('bg_' + key, () => drawBackground(theme, map, key.length * 31 + 5)), ext: false }; },
  ext: extImg,
};
root.PFArt = API;
})(window);
