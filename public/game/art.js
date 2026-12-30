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
    case 'wheel': ell(g, 32, 32, 26, 26, '#fff', OUT, 4); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 24, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.closePath(); g.fillStyle = i % 2 ? '#ff7eb6' : '#ffd84d'; g.fill(); } ell(g, 32, 32, 26, 26, null, OUT, 4); ell(g, 32, 32, 6, 6, '#fff', OUT, 3); break;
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
  const night = realmOf(theme); theme = dayOf(theme); const T = THEMES[theme] || THEMES.meadow;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); map.path.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  path(); g.strokeStyle = 'rgba(10,4,2,0.4)'; g.lineWidth = map.roadHalf * 2 + 16; g.save(); g.translate(0, 5); g.stroke(); g.restore();
  path(); g.strokeStyle = '#1c0f08'; g.lineWidth = map.roadHalf * 2 + 10; g.stroke();
  path(); g.strokeStyle = T.edge; g.lineWidth = map.roadHalf * 2 + 5; g.stroke();
  const r0 = (!night && extImg('road_' + theme)) || extImg('road'), rt = night && r0 ? moon(r0, night) : r0; path(); g.strokeStyle = rt ? g.createPattern(rt, 'repeat') : T.road; g.lineWidth = map.roadHalf * 2 - 2; g.stroke();
  path(); g.strokeStyle = 'rgba(70,40,20,0.22)'; g.lineWidth = 4; g.setLineDash([3, 14]); g.stroke(); g.setLineDash([]);
  g.restore();
}

/* ---------- Accès publics (avec cache + remplacement par les images Canva) ---------- */
function get(key, make) { return cache[key] || (cache[key] = make()); }
const blank = mk(8, 8);
function plain(theme) { const T = THEMES[theme] || THEMES.meadow, c = mk(360, 640), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, T.top); gr.addColorStop(1, T.bot); g.fillStyle = gr; g.fillRect(0, 0, 360, 640); return c; }
/* version éclaircie d'une image (coup reçu), calculée une fois puis gardée */
const fl = new Map();
function flash(im, col) { const id = im.src || im._k || '', k = (col || '') + id; let c = id ? fl.get(k) : null; if (!c) { c = mk(im.width, im.height); const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = col ? 0.35 : 0.55; g.fillStyle = col || '#fff'; g.fillRect(0, 0, c.width, c.height); fl.set(k, c); } return c; }
/* ---------- Tenues et couleurs de château : recoloriage des images existantes, calculé une fois puis gardé ----------
   Calcul pixel par pixel (et non ctx.filter, absent de Safari/iOS). */
const HUE = { bunny: 170, kitty: 55, pup: 150, fox: 195, penguin: 140, panda: 130, raccoon: 100 };        // rotation de teinte de la 1re tenue
const RAMP = { shadow: [[14, 8, 30], [58, 32, 104], [128, 84, 206], [226, 200, 255]], gold: [[44, 20, 6], [150, 84, 14], [244, 180, 44], [255, 248, 206]] };
const CASTLE = [null, [255, 150, 185], [120, 180, 255], [125, 215, 160], [120, 90, 190], [255, 205, 85]];
const rc = new Map();
function remap(im, key, fn) {
  const k = key + im.src; let c = rc.get(k); if (c) return c;
  c = mk(im.width, im.height); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  try { const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3]) fn(a, i); g.putImageData(d, 0, 0); } catch (e) { return im; }
  c._k = k; rc.set(k, c); return c;
}
function hueFn(deg) {        // rotation de teinte à luminosité constante (matrice standard)
  const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const m = [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072];
  return (a, i) => { const x = a[i], y = a[i + 1], z = a[i + 2]; a[i] = m[0] * x + m[1] * y + m[2] * z; a[i + 1] = m[3] * x + m[4] * y + m[5] * z; a[i + 2] = m[6] * x + m[7] * y + m[8] * z; };
}
function rampFn(R, keep) {   // dégradé appliqué selon la luminosité ; keep = part de la couleur d'origine conservée
  return (a, i) => { const l = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / 255 * 2.999, n = l | 0, f = l - n; for (let q = 0; q < 3; q++) a[i + q] = (R[n][q] + (R[n + 1][q] - R[n][q]) * f) * (1 - keep) + a[i + q] * keep; };
}
function skinned(im, id, skin) { return !skin || !im.src ? im : skin === 1 ? remap(im, 'h' + id, hueFn(HUE[id] || 150)) : remap(im, 'r' + skin, rampFn(skin === 2 ? RAMP.shadow : RAMP.gold, 0.12)); }
function castle(name, n) {   // ne teinte que la pierre (pixels peu saturés) : bois et drapeau gardent leur couleur
  const im = extImg(name), T = CASTLE[n]; if (!im || !T) return im;
  return remap(im, 'c' + n, (a, i) => { const mx = Math.max(a[i], a[i + 1], a[i + 2]), mn = Math.min(a[i], a[i + 1], a[i + 2]); if (mx < 30 || (mx - mn) / mx > 0.3) return; const k = mx / 255 * 1.12; for (let q = 0; q < 3; q++) a[i + q] = Math.min(255, T[q] * k); });
}
/* Décors des chapitres 2 à 5 : « n_forest » = bg_forest passé de nuit ; e_ = braise, c_ = cristal, v_ = ombre.
   Une image bg_<thème complet>.jpg, si elle existe, remplace le recoloriage. Route et socles restent clairs pour être lisibles.
   mix : part de gris par canal ; mul/add : teinte ; road : teinte de la route ; dot : lucioles, braises, flocons... */
const REALM = {
  n: { mix: [.55, .5, .5], mul: [.34, .46, .74], add: [6, 12, 36], road: [.82, 14, .92, 20, 1.1, 40], dot: '#fff6c8' },
  e: { mix: [.55, .6, .7], mul: [.8, .36, .26], add: [34, 8, 8], road: [1.02, 26, .8, 14, .62, 6], dot: '#ffb347' },
  c: { mix: [.7, .5, .45], mul: [.46, .74, .86], add: [20, 40, 58], road: [.86, 30, 1, 34, 1.08, 44], dot: '#ffffff' },
  v: { mix: [.6, .7, .55], mul: [.5, .3, .62], add: [20, 6, 34], road: [.88, 24, .76, 14, 1.02, 40], dot: '#e59bff' },
};
const realmOf = th => { const s = String(th); return s[1] === '_' && REALM[s[0]] ? s[0] : ''; }, dayOf = th => realmOf(th) ? th.slice(2) : th;
function realmBg(im, R) {
  const c = mk(im.width >> 1, im.height >> 1), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
  try { const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; for (let q = 0; q < 3; q++) a[i + q] = (a[i + q] * (1 - R.mix[q]) + l * R.mix[q]) * R.mul[q] + R.add[q]; } g.putImageData(d, 0, 0); } catch (e) { return im; }
  g.fillStyle = R.dot; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;      // lucioles
  for (let i = 0; i < 46; i++) { const x = rnd() * c.width, y = rnd() * c.height, r = 1 + rnd() * 2.2; g.globalAlpha = 0.12; g.beginPath(); g.arc(x, y, r * 4, 0, TAU); g.fill(); g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.globalAlpha = 1; return c;
}
const moon = (im, rk) => { const T = REALM[rk].road; return remap(im, 'road' + rk, (a, i) => { const l = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; for (let q = 0; q < 3; q++) a[i + q] = Math.min(255, l * T[q * 2] + T[q * 2 + 1]); }); };
/* Monstres des chapitres 3 à 5 : l'image m_<id>.png si elle existe, sinon le monstre de base recoloré */
const TINT = { ember: [[30, 6, 6], [150, 30, 14], [246, 120, 32], [255, 238, 176]], frost: [[10, 22, 56], [36, 104, 184], [126, 214, 250], [246, 255, 255]], void: [[12, 4, 24], [74, 22, 118], [186, 72, 206], [255, 214, 255]] };
function monster(id) {
  const im = extImg('m_' + id); if (im) return im; const L = PF.MON[id] && PF.MON[id].look, b = L && extImg('m_' + L[0]);
  return b && !L[1] ? b : b ? remap(b, 't' + L[1], rampFn(TINT[L[1]], 0.22)) : blank;
}
function silhouette(im) { return im.src ? remap(im, 'sil', (a, i) => { a[i] = 42; a[i + 1] = 28; a[i + 2] = 48; }) : im; }
const API = {
  flash, castle, silhouette, CASTLE,
  init, loading, THEMES, drawRoad, shade, mk, sparkle, star, poly, ell, rrect, OUT,
  defender(id, lvl, skin) { return skinned(extImg(id + PF.rankOf(lvl)) || blank, id, skin); },
  monster,
  icon(name) { return extImg('ic_' + name) || get('ic_' + name, () => drawIcon(name)); },
  slot(theme) { const rk = realmOf(theme); if (rk) { const s = extImg('slot'); return s && moon(s, rk); } return extImg('slot_' + theme) || extImg('slot'); },
  background(theme) { const rk = realmOf(theme); if (rk && !extImg('bg_' + theme)) { const b = extImg('bg_' + dayOf(theme)); if (b) return { img: realmBg(b, REALM[rk]), ext: true }; theme = dayOf(theme); } const im = extImg('bg_' + theme); if (im) return { img: im, ext: true }; return { img: get('bg_' + theme, () => plain(theme)), ext: false }; },
  ext: extImg,
};
root.PFArt = API;
})(window);
