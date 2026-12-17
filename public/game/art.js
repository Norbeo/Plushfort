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
  im.src = 'assets/' + name;
}
function init() {            // charge la liste des images présentes (public/assets/manifest.json, générée au build)
  pending++;
  fetch('assets/manifest.json').then(r => r.ok ? r.json() : []).catch(() => []).then(list => { (list || []).forEach(tryLoad); pending--; });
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
function drawDefender(id, rank) {
  const D = PF.DEF[id], c = mk(128, 128), g = c.getContext('2d'), col = D.color, dk = D.dark;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const hy = 60 + (rank >= 4 ? -2 : 0);
  // aura / ailes selon le rang
  if (rank >= 4) { // ailes
    for (const s of [-1, 1]) { poly(g, [[64 + s * 20, 78], [64 + s * 58, 40], [64 + s * 52, 82], [64 + s * 30, 96]], '#fff8e0', OUT, 3); }
  }
  if (rank >= 3) { const gr = g.createRadialGradient(64, 76, 8, 64, 76, 60); gr.addColorStop(0, D.color + '88'); gr.addColorStop(1, D.color + '00'); g.fillStyle = gr; g.beginPath(); g.arc(64, 76, 60, 0, TAU); g.fill(); }
  // ombre
  g.globalAlpha = 0.25; ell(g, 64, 118, 30, 7, '#000', false); g.globalAlpha = 1;
  // cape (rang 2+)
  if (rank >= 2) { poly(g, [[44, 84], [84, 84], [92, 114], [36, 114]], rank >= 3 ? '#ff5b8f' : shade(dk, 0.1), OUT, 3.2); }
  // pieds
  ell(g, 50, 116, 12, 6.5, shade(col, -0.15), OUT, 3); ell(g, 78, 116, 12, 6.5, shade(col, -0.15), OUT, 3);
  // corps
  const bodyCol = id === 'penguin' ? '#3b3f66' : id === 'panda' ? '#ffffff' : col;
  ell(g, 64, 96, 24, 21, bodyCol, OUT, 3.5);
  if (id === 'penguin') ell(g, 64, 99, 15, 15, '#ffffff', false);
  else if (id === 'fox' || id === 'bunny' || id === 'kitty' || id === 'pup') ell(g, 64, 101, 14, 13, '#fff7ea', false);
  // bras
  ell(g, 40, 92, 8, 11, id === 'panda' ? '#2d2438' : bodyCol, OUT, 3); ell(g, 88, 92, 8, 11, id === 'panda' ? '#2d2438' : bodyCol, OUT, 3);
  // oreilles (derrière la tête)
  const earIn = '#ffc2d8';
  if (id === 'bunny') { for (const s of [-1, 1]) { ell(g, 64 + s * 18, hy - 44, 9, 25, col, OUT, 3.5); ell(g, 64 + s * 18, hy - 42, 4.5, 17, earIn, false); } }
  if (id === 'kitty') { for (const s of [-1, 1]) { poly(g, [[64 + s * 12, hy - 28], [64 + s * 32, hy - 48], [64 + s * 34, hy - 18]], col, OUT, 3.5); poly(g, [[64 + s * 18, hy - 28], [64 + s * 29, hy - 40], [64 + s * 30, hy - 22]], earIn, false); } }
  if (id === 'fox') { for (const s of [-1, 1]) { poly(g, [[64 + s * 10, hy - 28], [64 + s * 30, hy - 52], [64 + s * 36, hy - 16]], col, OUT, 3.5); poly(g, [[64 + s * 18, hy - 28], [64 + s * 29, hy - 44], [64 + s * 31, hy - 22]], '#3b2430', false); } }
  if (id === 'pup') { for (const s of [-1, 1]) { ell(g, 64 + s * 32, hy - 6, 11, 22, shade(col, -0.2), OUT, 3.5); } }
  if (id === 'panda') { for (const s of [-1, 1]) ell(g, 64 + s * 27, hy - 28, 12, 12, '#2d2438', OUT, 3.5); }
  // tête
  const headCol = id === 'panda' ? '#ffffff' : id === 'penguin' ? '#3b3f66' : col;
  ell(g, 64, hy, 38, 33, headCol, OUT, 4);
  // détails de tête
  if (id === 'penguin') { ell(g, 64, hy + 5, 28, 22, '#ffffff', false); }
  else if (id === 'panda') { for (const s of [-1, 1]) { g.save(); g.translate(64 + s * 15, hy - 1); g.rotate(s * 0.45); ell(g, 0, 0, 8.5, 11.5, '#2d2438', false); g.restore(); } }
  else if (id === 'fox') { poly(g, [[26, hy + 8], [64, hy - 4], [102, hy + 8], [90, hy + 28], [64, hy + 32], [38, hy + 28]], '#fff7ea', false); }
  else if (id === 'kitty') { for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(64 + s * 24, hy + 6 + k * 6); g.lineTo(64 + s * 38, hy + 4 + k * 7); g.lineWidth = 2; g.strokeStyle = OUT; g.stroke(); } }
  else if (id === 'pup') { g.save(); g.translate(64 - 20, hy - 4); ell(g, 0, 0, 10, 12, shade(col, -0.25), false); g.restore(); }
  eyes(g, 64, hy + 3, 15, 5.2, 'happy');
  cheeks(g, 64, hy + 14, 22, 6.5, '#ff8fb3');
  // museau / bouche
  if (id === 'penguin') poly(g, [[58, hy + 10], [70, hy + 10], [64, hy + 18]], '#ffb347', OUT, 2.6);
  else if (id === 'panda' || id === 'bunny' || id === 'kitty' || id === 'fox' || id === 'pup') { ell(g, 64, hy + 11, 3.8, 3, '#4a2c5a', false); smile(g, 64, hy + 16, 6, rank >= 2); }
  if (id === 'bunny') { /* dents */ }
  // accessoires de rang
  if (rank >= 2) { // écharpe
    g.beginPath(); g.moveTo(40, hy + 30); g.quadraticCurveTo(64, hy + 44, 88, hy + 30); g.lineWidth = 9; g.strokeStyle = rank >= 3 ? '#ffd84d' : '#ff7eb6'; g.stroke();
    g.beginPath(); g.moveTo(40, hy + 30); g.quadraticCurveTo(64, hy + 44, 88, hy + 30); g.lineWidth = 2.5; g.strokeStyle = OUT; g.stroke();
  }
  if (rank >= 3) { // casque / chapeau doré
    if (id === 'kitty') { poly(g, [[34, hy - 16], [94, hy - 16], [76, hy - 70], [58, hy - 44]], '#7a4fe0', OUT, 3.5); rrect(g, 28, hy - 22, 72, 11, 5, '#ffd84d', OUT, 3); star(g, 76, hy - 62, 8, '#ffe97a'); }
    else if (id !== 'panda') { g.beginPath(); g.arc(64, hy - 18, 28, Math.PI * 1.05, Math.PI * 1.95); g.lineWidth = 8; g.strokeStyle = '#ffd84d'; g.stroke(); g.lineWidth = 2; g.strokeStyle = OUT; g.stroke(); }
  }
  if (rank >= 4) { // couronne + halo
    poly(g, [[44, hy - 30], [50, hy - 52], [58, hy - 38], [64, hy - 58], [70, hy - 38], [78, hy - 52], [84, hy - 30]], '#ffd84d', OUT, 3.2);
    ell(g, 64, hy - 33, 21, 4, '#ff5b8f', false); sparkle(g, 100, 30, 8, '#fff'); sparkle(g, 26, 40, 6, '#fff3a0'); sparkle(g, 98, 70, 5, '#fff3a0');
  } else if (rank === 2 && id !== 'kitty') { star(g, 100, 40, 7, '#ffe97a'); }
  // arme / objet de classe
  if (id === 'bunny') { // arc
    g.beginPath(); g.arc(96, 92, 20, -1.2, 1.2); g.lineWidth = 5; g.strokeStyle = '#a9693a'; g.stroke(); g.beginPath(); g.moveTo(96 + 20 * Math.cos(-1.2), 92 + 20 * Math.sin(-1.2)); g.lineTo(96 + 20 * Math.cos(1.2), 92 + 20 * Math.sin(1.2)); g.lineWidth = 1.8; g.strokeStyle = '#fff'; g.stroke();
    if (rank >= 3) poly(g, [[78, 92], [94, 88], [94, 96]], '#ffd84d', OUT, 2);
  } else if (id === 'kitty') { // bâton
    g.beginPath(); g.moveTo(96, 118); g.lineTo(100, 70); g.lineWidth = 5; g.strokeStyle = '#a9693a'; g.stroke(); ell(g, 101, 64, 8 + rank, 8 + rank, '#ffe0ff', OUT, 3); sparkle(g, 101, 64, 5 + rank, '#b98cf0');
  } else if (id === 'pup') { // lance
    g.beginPath(); g.moveTo(100, 120); g.lineTo(100, 46); g.lineWidth = 5; g.strokeStyle = '#a9693a'; g.stroke(); poly(g, [[93, 50], [100, 26 - rank * 2], [107, 50]], rank >= 3 ? '#ffd84d' : '#e6f3ff', OUT, 3);
  } else if (id === 'fox') { // boule de feu
    const fy = 80; poly(g, [[88, fy], [96, fy - 22 - rank * 2], [104, fy - 6], [112, fy - 18 - rank * 2], [114, fy + 4]], '#ff9a2e', OUT, 3); ell(g, 100, fy + 4, 9, 10, '#ffd24d', false);
  } else if (id === 'penguin') { // flocon
    g.save(); g.translate(98, 80); for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-14 - rank, 0); g.lineTo(14 + rank, 0); g.lineWidth = 4; g.strokeStyle = '#bfeaff'; g.stroke(); } ell(g, 0, 0, 4, 4, '#fff', OUT, 2); g.restore();
  } else if (id === 'panda') { // halo + bouclier
    ell(g, 64, hy - 42 + (rank >= 4 ? -12 : 0), 20, 5, null, '#ffd84d', 4); rrect(g, 84, 84, 20, 26, 8, '#ffd84d', OUT, 3); star(g, 94, 97, 5.5, '#fff');
  }
  return c;
}

/* ============================================================
   MONSTRES : toile 128x128. Chaque monstre a une forme + des détails.
   ============================================================ */
function drawMonster(id) {
  const M = PF.MON[id], c = mk(128, 128), g = c.getContext('2d'), col = M.color, dk = shade(col, -0.25), lt = shade(col, 0.45);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.globalAlpha = 0.22; ell(g, 64, 116, 34, 7, '#000', false); g.globalAlpha = 1;
  const face = (cy, gap, r, mood) => { eyes(g, 64, cy, gap, r, mood || 'angry'); cheeks(g, 64, cy + 12, gap + 8, 6, '#ff8fb3'); };
  const body = (cx, cy, rx, ry, fill) => { ell(g, cx, cy, rx, ry, fill || col, OUT, 4); g.globalAlpha = 0.5; ell(g, cx - rx * 0.35, cy - ry * 0.45, rx * 0.28, ry * 0.18, '#fff', false); g.globalAlpha = 1; };
  switch (id) {
    case 'slime': body(64, 84, 42, 32); poly(g, [[22, 100], [30, 112], [38, 100]], col, false); face(82, 14, 5.5, 'happy'); smile(g, 64, 98, 6, true); break;
    case 'nibbler': ell(g, 34, 90, 12, 5, dk, false); for (const s of [-1, 1]) ell(g, 64 + s * 24, 52, 15, 15, '#ffc2d8', OUT, 3.5); body(64, 82, 36, 30); face(78, 12, 5, 'angry'); poly(g, [[60, 92], [68, 92], [64, 100]], '#fff', OUT, 2); break;
    case 'grumpkin': ell(g, 64, 88, 46, 34, col, OUT, 4); for (const x of [-22, 0, 22]) { g.beginPath(); g.moveTo(64 + x * 0.9, 56); g.quadraticCurveTo(64 + x * 1.2, 88, 64 + x * 1.1, 120); g.lineWidth = 2.5; g.strokeStyle = dk; g.stroke(); } rrect(g, 58, 44, 12, 16, 4, '#5aa14a', OUT, 3); face(86, 16, 6.5, 'angry'); poly(g, [[48, 102], [56, 96], [64, 104], [72, 96], [80, 102], [72, 110], [56, 110]], '#ffe27a', OUT, 2.5); break;
    case 'flutter': for (const s of [-1, 1]) poly(g, [[64 + s * 14, 66], [64 + s * 58, 36], [64 + s * 50, 78], [64 + s * 36, 70], [64 + s * 26, 84]], dk, OUT, 3.5); body(64, 74, 28, 28); for (const s of [-1, 1]) poly(g, [[64 + s * 12, 52], [64 + s * 22, 30], [64 + s * 26, 54]], col, OUT, 3); face(72, 11, 5, 'angry'); poly(g, [[58, 86], [62, 94], [66, 86]], '#fff', OUT, 2); break;
    case 'acorn': ell(g, 64, 98, 30, 20, '#b98a5a', OUT, 4); ell(g, 64, 76, 34, 32, '#e8c28a', OUT, 4); ell(g, 64, 50, 40, 22, '#8a5a34', OUT, 4); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(64 + i * 14, 36); g.lineTo(64 + i * 17, 66); g.lineWidth = 2; g.strokeStyle = shade('#8a5a34', -0.3); g.stroke(); } rrect(g, 60, 22, 8, 12, 3, '#5a3a1e', OUT, 3); face(78, 14, 5.5, 'angry'); rrect(g, 94, 74, 14, 28, 6, '#cfd8e6', OUT, 3); break;
    case 'boo': g.globalAlpha = 0.95; g.beginPath(); g.moveTo(26, 112); g.quadraticCurveTo(14, 40, 64, 30); g.quadraticCurveTo(114, 40, 102, 112); for (let i = 0; i < 4; i++) g.quadraticCurveTo(96 - i * 18, 124, 84 - i * 17, 108); g.closePath(); g.fillStyle = '#f2f4ff'; g.fill(); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); g.globalAlpha = 1; face(70, 14, 6, 'happy'); ell(g, 64, 90, 6, 7, '#7a2d4a', OUT, 2.5); break;
    case 'shroom': rrect(g, 46, 70, 36, 44, 14, '#fff3e0', OUT, 4); ell(g, 64, 56, 48, 34, col, OUT, 4); for (const [x, y, r] of [[40, 48, 8], [66, 36, 9], [88, 52, 8], [58, 62, 6]]) ell(g, x, y, r, r, '#fff', false); eyes(g, 64, 88, 11, 4.6, 'happy'); cheeks(g, 64, 96, 17, 5); smile(g, 64, 100, 5); g.beginPath(); g.moveTo(104, 74); g.lineTo(104, 54); g.moveTo(94, 64); g.lineTo(114, 64); g.lineWidth = 6; g.strokeStyle = '#6fe08f'; g.stroke(); break;
    case 'conjurer': poly(g, [[34, 112], [94, 112], [78, 54], [50, 54]], dk, OUT, 4); body(64, 62, 34, 30); for (const s of [-1, 1]) poly(g, [[64 + s * 22, 40], [64 + s * 36, 16], [64 + s * 36, 44]], '#ff6b6b', OUT, 3); face(62, 13, 5.5, 'angry'); ell(g, 102, 74, 9, 9, '#c9a4ff', OUT, 3); sparkle(g, 102, 74, 6, '#fff'); break;
    case 'snail': ell(g, 60, 98, 46, 16, '#bfe8a0', OUT, 4); ell(g, 74, 62, 32, 32, '#ffb36b', OUT, 4); g.beginPath(); g.arc(74, 62, 20, 0, 4.7); g.arc(74, 62, 9, 3, 7.4); g.lineWidth = 3; g.strokeStyle = shade('#ffb36b', -0.35); g.stroke(); for (const s of [0, 1]) { g.beginPath(); g.moveTo(26 + s * 12, 86); g.lineTo(22 + s * 14, 62); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); ell(g, 22 + s * 14, 60, 6, 6, '#fff', OUT, 3); ell(g, 22 + s * 14, 61, 2.6, 2.6, OUT, false); } smile(g, 34, 100, 5); break;
    case 'devlet': body(64, 78, 34, 32, col); for (const s of [-1, 1]) poly(g, [[64 + s * 12, 52], [64 + s * 28, 20], [64 + s * 32, 54]], '#7a2d4a', OUT, 3.5); face(76, 12, 5.5, 'angry'); poly(g, [[56, 94], [64, 88], [72, 94], [64, 100]], '#fff', OUT, 2); g.beginPath(); g.moveTo(96, 96); g.quadraticCurveTo(120, 100, 110, 76); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); poly(g, [[104, 70], [114, 70], [110, 82]], col, OUT, 2.5); break;
    case 'wolfie': for (const s of [-1, 1]) poly(g, [[64 + s * 14, 50], [64 + s * 32, 24], [64 + s * 36, 56]], dk, OUT, 3.5); body(64, 78, 40, 34); ell(g, 64, 92, 18, 14, '#e6ebf5', false); ell(g, 64, 86, 5, 4, OUT, false); face(70, 14, 5.5, 'angry'); poly(g, [[56, 98], [60, 106], [64, 98], [68, 106], [72, 98]], '#fff', OUT, 2); break;
    case 'spinner': for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(64 + s * 22, 76 + k * 6); g.quadraticCurveTo(64 + s * 50, 56 + k * 12, 64 + s * 54, 96 + k * 8); g.lineWidth = 4.5; g.strokeStyle = OUT; g.stroke(); } body(64, 78, 36, 30); ell(g, 64, 98, 22, 16, dk, OUT, 3.5); for (const s of [-1, 1]) for (const r of [0, 1]) { ell(g, 64 + s * (9 + r * 11), 70 + r * 2, 4.6, 5.5, '#fff', OUT, 2.4); ell(g, 64 + s * (9 + r * 11), 71 + r * 2, 2, 2.4, OUT, false); } break;
    case 'rockbird': for (const s of [-1, 1]) poly(g, [[64 + s * 20, 64], [64 + s * 58, 44], [64 + s * 54, 86], [64 + s * 30, 80]], dk, OUT, 3.5); body(64, 78, 32, 32, '#c4cad8'); for (const [x, y] of [[44, 84], [82, 70]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 6); g.lineTo(x + 3, y + 12); g.lineWidth = 2; g.strokeStyle = '#7d8498'; g.stroke(); } face(72, 12, 5.5, 'angry'); poly(g, [[56, 84], [72, 84], [64, 98]], '#ffb347', OUT, 3); break;
    case 'boar': for (const s of [-1, 1]) poly(g, [[64 + s * 22, 40], [64 + s * 34, 24], [64 + s * 40, 48]], dk, OUT, 3.5); body(64, 76, 46, 38); ell(g, 64, 88, 22, 15, '#ffb09a', OUT, 3.5); ell(g, 56, 88, 3.4, 4.6, OUT, false); ell(g, 72, 88, 3.4, 4.6, OUT, false); for (const s of [-1, 1]) poly(g, [[64 + s * 18, 98], [64 + s * 32, 104], [64 + s * 22, 110]], '#fff', OUT, 2.6); face(62, 17, 5.5, 'angry'); rrect(g, 40, 38, 48, 12, 5, '#9aa4ba', OUT, 3.5); break;
    case 'witchling': poly(g, [[32, 112], [96, 112], [80, 60], [48, 60]], '#5a3d9a', OUT, 4); body(64, 66, 32, 28, '#e8dcff'); poly(g, [[28, 44], [100, 44], [76, 8], [60, 28]], '#4b2d8a', OUT, 4); rrect(g, 22, 40, 84, 10, 5, '#ffd84d', OUT, 3.5); face(68, 12, 5, 'angry'); star(g, 66, 26, 7, '#ffe97a'); break;
    case 'golem': rrect(g, 20, 54, 88, 62, 22, col, OUT, 4); rrect(g, 34, 26, 60, 44, 16, shade(col, 0.15), OUT, 4); for (const s of [-1, 1]) ell(g, 64 + s * 52, 82, 13, 18, dk, OUT, 4); face(48, 15, 6, 'angry'); for (const [x, y] of [[40, 84], [84, 96], [60, 78]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 7); g.lineTo(x + 4, y + 16); g.lineWidth = 2.4; g.strokeStyle = '#6b7280'; g.stroke(); } ell(g, 64, 100, 8, 8, '#8be0ff', OUT, 2.5); break;
    case 'dragon': for (const s of [-1, 1]) poly(g, [[64 + s * 24, 60], [64 + s * 60, 20], [64 + s * 58, 74], [64 + s * 38, 80]], '#ffd0e8', OUT, 4); body(64, 82, 46, 38); ell(g, 64, 96, 26, 22, '#fff0f6', false); for (const [x, y] of [[48, 96], [64, 102], [80, 96]]) { g.beginPath(); g.moveTo(x - 8, y); g.quadraticCurveTo(x, y + 8, x + 8, y); g.lineWidth = 2; g.strokeStyle = '#ffb0d0'; g.stroke(); } for (const s of [-1, 1]) poly(g, [[64 + s * 14, 50], [64 + s * 24, 20], [64 + s * 30, 52]], '#ffe97a', OUT, 3.5); for (let i = 0; i < 4; i++) poly(g, [[44 + i * 14, 48], [50 + i * 14, 38], [56 + i * 14, 48]], '#ff5b8f', OUT, 2.4); face(70, 17, 6.5, 'angry'); ell(g, 64, 84, 5, 3.5, OUT, false); break;
    case 'general': body(64, 86, 42, 34, col); poly(g, [[28, 50], [100, 50], [92, 22], [64, 36], [36, 22]], '#ffd84d', OUT, 4); rrect(g, 26, 50, 76, 12, 5, '#c0392b', OUT, 3.5); face(76, 15, 6, 'angry'); poly(g, [[52, 98], [76, 98], [70, 108], [58, 108]], '#fff', OUT, 2.5); rrect(g, 96, 56, 8, 56, 3, '#cfd8e6', OUT, 3); poly(g, [[92, 56], [108, 56], [100, 40]], '#cfd8e6', OUT, 3); break;
    case 'king': poly(g, [[14, 118], [114, 118], [100, 50], [28, 50]], '#7a3d6a', OUT, 4.5); body(64, 64, 40, 36, col); poly(g, [[26, 38], [34, 6], [48, 26], [64, 0], [80, 26], [94, 6], [102, 38]], '#ffd84d', OUT, 4); for (const [x, y, cc] of [[34, 10, '#ff5b8f'], [64, 6, '#6fd0ff'], [94, 10, '#7bd88f']]) ell(g, x, y + 6, 4, 4, cc, OUT, 2); face(66, 16, 6.5, 'angry'); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 8, 84); g.lineTo(64 + s * 22, 80); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); } ell(g, 64, 90, 10, 6, '#fff', OUT, 3); for (const x of [58, 64, 70]) { g.beginPath(); g.moveTo(x, 86); g.lineTo(x, 94); g.lineWidth = 1.5; g.strokeStyle = OUT; g.stroke(); } break;
    default: body(64, 80, 40, 34); face(78, 14, 5.5);
  }
  return c;
}

/* ============================================================
   ICÔNES d'interface (toile 64x64)
   ============================================================ */
function drawIcon(name) {
  const c = mk(64, 64), g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  switch (name) {
    case 'coin': ell(g, 32, 32, 24, 24, '#ffd84d', OUT, 4); ell(g, 32, 32, 15, 15, '#ffeb8a', '#d9a417', 2.5); star(g, 32, 32, 9, '#ffc125', '#d9a417'); sparkle(g, 20, 20, 5); break;
    case 'gem': poly(g, [[32, 56], [8, 24], [20, 8], [44, 8], [56, 24]], '#5ee0ff', OUT, 4); poly(g, [[8, 24], [56, 24], [32, 56]], '#27b5e8', false); g.beginPath(); g.moveTo(8, 24); g.lineTo(56, 24); g.moveTo(20, 8); g.lineTo(26, 24); g.lineTo(32, 56); g.moveTo(44, 8); g.lineTo(38, 24); g.lineTo(32, 56); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); poly(g, [[32, 56], [8, 24], [20, 8], [44, 8], [56, 24]], null, OUT, 4); break;
    case 'heart': g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(-6, 30, 12, 2, 32, 20); g.bezierCurveTo(52, 2, 70, 30, 32, 56); g.fillStyle = '#ff5b8f'; g.fill(); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); sparkle(g, 20, 22, 5); break;
    case 'star': star(g, 32, 34, 27, '#ffd84d'); break;
    case 'star_off': star(g, 32, 34, 27, '#d9cfe0', '#a595b5'); break;
    case 'gear': g.save(); g.translate(32, 32); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); rrect(g, -6, -28, 12, 14, 3, '#b9a8e8', OUT, 3); } ell(g, 0, 0, 20, 20, '#d9ccff', OUT, 4); ell(g, 0, 0, 8, 8, '#fff', OUT, 3.5); g.restore(); break;
    case 'sound': poly(g, [[8, 24], [20, 24], [34, 10], [34, 54], [20, 40], [8, 40]], '#ffb347', OUT, 4); g.beginPath(); g.arc(34, 32, 11, -0.9, 0.9); g.moveTo(34 + 20 * Math.cos(-0.9), 32 + 20 * Math.sin(-0.9)); g.arc(34, 32, 20, -0.9, 0.9); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); break;
    case 'note': ell(g, 20, 48, 10, 8, '#ff7eb6', OUT, 3.5); ell(g, 46, 42, 10, 8, '#ff7eb6', OUT, 3.5); g.beginPath(); g.moveTo(28, 46); g.lineTo(28, 12); g.lineTo(54, 6); g.lineTo(54, 40); g.lineWidth = 5; g.strokeStyle = OUT; g.stroke(); break;
    case 'vib': rrect(g, 20, 8, 24, 48, 7, '#9be7ff', OUT, 4); ell(g, 32, 48, 3, 3, OUT, false); g.beginPath(); g.moveTo(10, 22); g.lineTo(5, 32); g.lineTo(10, 42); g.moveTo(54, 22); g.lineTo(59, 32); g.lineTo(54, 42); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); break;
    case 'book': poly(g, [[6, 14], [30, 18], [30, 56], [6, 52]], '#ff9ac8', OUT, 4); poly(g, [[58, 14], [34, 18], [34, 56], [58, 52]], '#ffc2dd', OUT, 4); break;
    case 'trash': rrect(g, 14, 20, 36, 38, 6, '#ff8f8f', OUT, 4); rrect(g, 8, 10, 48, 10, 4, '#ffb5b5', OUT, 4); g.beginPath(); g.moveTo(24, 28); g.lineTo(24, 50); g.moveTo(32, 28); g.lineTo(32, 50); g.moveTo(40, 28); g.lineTo(40, 50); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); break;
    case 'tv': rrect(g, 6, 12, 52, 36, 7, '#9be7ff', OUT, 4); poly(g, [[26, 22], [26, 38], [40, 30]], '#fff', OUT, 3); g.beginPath(); g.moveTo(22, 54); g.lineTo(42, 54); g.lineWidth = 5; g.strokeStyle = OUT; g.stroke(); break;
    case 'gift': rrect(g, 8, 26, 48, 32, 5, '#ff7eb6', OUT, 4); rrect(g, 5, 18, 54, 12, 4, '#ff9ac8', OUT, 4); rrect(g, 28, 18, 8, 40, 0, '#ffe97a', false); poly(g, [[32, 18], [16, 6], [14, 18]], '#ffe97a', OUT, 3); poly(g, [[32, 18], [48, 6], [50, 18]], '#ffe97a', OUT, 3); break;
    case 'crown': poly(g, [[8, 50], [8, 18], [20, 32], [32, 10], [44, 32], [56, 18], [56, 50]], '#ffd84d', OUT, 4); ell(g, 32, 44, 20, 4, '#ff5b8f', false); break;
    case 'chest': rrect(g, 6, 24, 52, 32, 6, '#c98a4b', OUT, 4); rrect(g, 6, 12, 52, 20, 10, '#e0a55f', OUT, 4); rrect(g, 26, 30, 12, 12, 3, '#ffd84d', OUT, 3); break;
    case 'bolt': poly(g, [[36, 4], [14, 36], [28, 36], [22, 60], [50, 26], [34, 26]], '#ffe97a', OUT, 4); break;
    case 'clover': for (const [x, y] of [[22, 22], [42, 22], [22, 42], [42, 42]]) ell(g, x, y, 12, 12, '#7bd88f', OUT, 3.5); g.beginPath(); g.moveTo(32, 32); g.lineTo(46, 58); g.lineWidth = 5; g.strokeStyle = OUT; g.stroke(); break;
    case 'wall': rrect(g, 8, 20, 48, 38, 4, '#ffc2d8', OUT, 4); for (const [x, y] of [[8, 10], [24, 10], [40, 10]]) rrect(g, x, y, 14, 14, 3, '#ffc2d8', OUT, 4); rrect(g, 24, 38, 16, 20, 8, '#a07cf0', OUT, 3.5); break;
    case 'paw': ell(g, 32, 42, 17, 14, '#ff7eb6', OUT, 4); for (const [x, y] of [[13, 26], [26, 16], [38, 16], [51, 26]]) ell(g, x, y, 7, 9, '#ff7eb6', OUT, 3.5); break;
    case 'hat': poly(g, [[16, 44], [48, 44], [42, 10], [22, 10]], '#7a5af8', OUT, 4); rrect(g, 6, 44, 52, 11, 5, '#a98cff', OUT, 4); rrect(g, 18, 32, 28, 7, 2, '#ffd84d', false); break;
    case 'piggy': ell(g, 30, 36, 24, 20, '#ffa8cf', OUT, 4); ell(g, 52, 38, 8, 7, '#ff8fbd', OUT, 3.5); poly(g, [[16, 20], [22, 6], [30, 18]], '#ffa8cf', OUT, 3.5); ell(g, 22, 32, 3, 3.5, OUT, false); rrect(g, 24, 18, 14, 4, 2, '#7a2d4a', false); for (const x of [16, 38]) rrect(g, x, 50, 8, 10, 3, '#ff8fbd', OUT, 3); break;
    case 'wheel': ell(g, 32, 32, 26, 26, '#fff', OUT, 4); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 24, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.closePath(); g.fillStyle = i % 2 ? '#ff7eb6' : '#ffd84d'; g.fill(); } ell(g, 32, 32, 26, 26, null, OUT, 4); ell(g, 32, 32, 6, 6, '#fff', OUT, 3); break;
    case 'trophy': poly(g, [[14, 8], [50, 8], [46, 30], [32, 40], [18, 30]], '#ffd84d', OUT, 4); rrect(g, 28, 38, 8, 12, 2, '#e0a82b', OUT, 3); rrect(g, 16, 50, 32, 9, 3, '#e0a82b', OUT, 3.5); break;
    case 'check': g.beginPath(); g.moveTo(12, 34); g.lineTo(26, 48); g.lineTo(52, 16); g.lineWidth = 9; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#7bd88f'; g.stroke(); break;
    case 'lock': rrect(g, 12, 28, 40, 30, 7, '#c8b8e8', OUT, 4); g.beginPath(); g.arc(32, 28, 12, Math.PI, 0); g.lineWidth = 6; g.strokeStyle = OUT; g.stroke(); ell(g, 32, 42, 4, 4, OUT, false); break;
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
const API = {
  init, loading, THEMES, drawRoad, shade, mk, sparkle, star, poly, ell, rrect, OUT,
  defender(id, lvl) { const rk = PF.rankOf(lvl), n = id + rk; return extImg(n) || get(n, () => drawDefender(id, rk)); },
  monster(id) { return extImg('m_' + id) || get('m_' + id, () => drawMonster(id)); },
  icon(name) { return extImg('ic_' + name) || get('ic_' + name, () => drawIcon(name)); },
  background(theme, map, key) { return extImg('bg_' + theme) ? { img: extImg('bg_' + theme), ext: true } : { img: get('bg_' + key, () => drawBackground(theme, map, key.length * 31 + 5)), ext: false }; },
  ext: extImg,
};
root.PFArt = API;
})(window);
