'use strict';
/* ============================================================
   PLUSHFORT — illustrations
   Toutes les illustrations sont des images Canva (public/assets). Il ne reste que quelques petites icônes dessinées par le code.
   Noms des fichiers : <classe><rang>.png, m_<monstre>.png, ic_<icône>.png, bg_<thème>.jpg, logo.png, slot.png, road.png, wheel.png.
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
  meadow: { top: '#7ec8f0', bot: '#5fae4a', road: '#d9b985', edge: '#4a2f1c' },
  forest: { top: '#8fcf9a', bot: '#2f8a4a', road: '#cfae7c', edge: '#3d2616' },
  autumn: { top: '#f2b36a', bot: '#c9692a', road: '#e0bf8c', edge: '#4a2814' },
  sky:    { top: '#5aa8f0', bot: '#b8dcff', road: '#f2ecdf', edge: '#33507a' },
  beach:  { top: '#f6cf8a', bot: '#2fb6c9', road: '#ecd29a', edge: '#5a3a1c' },
  swamp:  { top: '#7fae8c', bot: '#3f7a62', road: '#bfae7a', edge: '#33301a' },
  shroom: { top: '#a778d8', bot: '#5a3a9a', road: '#d4b2c8', edge: '#2e1a4a' },
  desert: { top: '#f0b25a', bot: '#d98a2e', road: '#e8cf9a', edge: '#5a3414' },
  snow:   { top: '#8cb8e0', bot: '#dcebf8', road: '#f4f8fc', edge: '#3d5a7a' },
  castle: { top: '#5a3a7a', bot: '#8f4a6a', road: '#cdb08a', edge: '#2a1424' },
};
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
function plain(theme) { const T = THEMES[theme] || THEMES.meadow, c = mk(360, 640), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, T.top); gr.addColorStop(1, T.bot); g.fillStyle = gr; g.fillRect(0, 0, 360, 640); return c; }
const API = {
  init, loading, THEMES, drawRoad, shade, mk, sparkle, star, poly, ell, rrect, OUT,
  defender(id, lvl) { return extImg(id + PF.rankOf(lvl)) || blank; },
  monster(id) { return extImg('m_' + id) || blank; },
  icon(name) { return extImg('ic_' + name) || get('ic_' + name, () => drawIcon(name)); },
  background(theme) { const im = extImg('bg_' + theme); if (im) return { img: im, ext: true }; return { img: get('bg_' + theme, () => plain(theme)), ext: false }; },
  ext: extImg,
};
root.PFArt = API;
})(window);
