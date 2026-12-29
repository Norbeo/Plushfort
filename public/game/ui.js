'use strict';
/* ============================================================
   PLUSHFORT — boîte à outils d'interface (canvas) : textes avec contour, boutons "bonbon", panneaux "peluche"
   Les icônes s'écrivent dans les textes sous la forme {coin} {gem} {heart} ... (voir PFArt.icon).
   Images facultatives : ui_panel.png / ui_button.png (9-tranches) remplacent le dessin de secours.
   ============================================================ */
(function (root) {
const A = root.PFArt;
const FONT = '"Lilita One", "Baloo 2", "Segoe UI", Roboto, Arial, sans-serif';
const INK = '#2a1810';
const PAL = {   // [clair, principal, ombre] — couleurs franches, aucun pastel
  pink:   ['#ff6f9c', '#e8336f', '#8f1a45'],
  green:  ['#7fdc6a', '#37a935', '#1c6a22'],
  blue:   ['#5fb8ff', '#2b7fe0', '#174c96'],
  yellow: ['#ffd84a', '#f0a30f', '#9a5d06'],
  purple: ['#b58cff', '#7a4ce0', '#43268f'],
  red:    ['#ff7a62', '#d93a26', '#85180d'],
  gray:   ['#bfb6a6', '#9a917f', '#5f5849'],
  orange: ['#ffa24a', '#e8741a', '#8f3f06'],
};
function make(ctx) {
  const API = {};
  const tr = x => (root.PFI18N ? root.PFI18N.t(String(x)) : String(x));
  const parts = s => String(s).split(/(\{\w+\})/).filter(p => p !== '').map(p => { const m = /^\{(\w+)\}$/.exec(p); return m ? { icon: m[1] } : { t: p }; });
  function tw(s, size, weight) {
    s = tr(s);
    ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    return parts(s).reduce((a, p) => a + (p.icon ? size * 1.15 + 3 : ctx.measureText(p.t).width), 0);
  }
  /* texte : color = remplissage ; stroke = contour (null = aucun) */
  function text(s, x, y, size, color, align, weight, stroke) {
    s = tr(s); align = align || 'center'; weight = weight || 700;
    const outline = stroke === undefined ? INK : stroke;
    ctx.font = weight + ' ' + size + 'px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    const ps = parts(s), ws = ps.map(p => p.icon ? size * 1.15 + 3 : ctx.measureText(p.t).width), tot = ws.reduce((a, b) => a + b, 0);
    let cx = align === 'right' ? x - tot : align === 'left' ? x : x - tot / 2;
    ps.forEach((p, i) => {
      if (p.icon) { const im = A.icon(p.icon), h = size * 1.15; ctx.drawImage(im, cx, y - h / 2, h, h); }
      else {
        if (outline) { ctx.lineWidth = Math.max(2.4, size * 0.2); ctx.strokeStyle = outline; ctx.strokeText(p.t, cx, y + 1); }
        ctx.fillStyle = color || '#fff'; ctx.fillText(p.t, cx, y + 1);
      }
      cx += ws[i];
    });
  }
  const dark = (s, x, y, size, align, weight, color) => text(s, x, y, size, color || INK, align, weight || 700, null);
  function icon(name, x, y, size) { const im = A.icon(name); ctx.drawImage(im, x - size / 2, y - size / 2, size, size); }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  /* panneau parchemin : fond crème chaud, cadre brun épais, filet doré */
  function panel(x, y, w, h, o) {
    o = o || {}; const r = o.r || 14, fill = o.fill || '#f7e9c8', edge = o.edge || INK;
    ctx.save();
    rr(x, y + 5, w, h, r); ctx.fillStyle = 'rgba(20,8,4,0.45)'; ctx.fill();
    rr(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = edge; ctx.stroke();
    if (!o.flat) { rr(x + 5, y + 5, w - 10, h - 10, Math.max(4, r - 5)); ctx.lineWidth = 2; ctx.strokeStyle = o.stitch || '#c9962e'; ctx.stroke(); }
    ctx.restore();
  }
  /* bouton franc : aplat dégradé léger, contour noir épais, ombre dure */
  function button(rect, label, sub, enabled, col, o) {
    o = o || {}; const p = PAL[enabled === false ? 'gray' : (col || 'pink')], { x, y, w, h } = rect, r = Math.min(h / 2.4, 13);
    const T = API.touch, press = o.press || (enabled !== false && T.t > performance.now() && inRect(T, rect)) ? 3 : 0;
    ctx.save();
    rr(x, y + 5, w, h, r); ctx.fillStyle = INK; ctx.fill();
    rr(x, y + 3, w, h, r); ctx.fillStyle = p[2]; ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, p[0]); g.addColorStop(0.55, p[1]); g.addColorStop(1, p[1]);
    rr(x, y + press, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.globalAlpha = 0.28; rr(x + 5, y + press + 4, w - 10, h * 0.22, r * 0.6); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1;
    const cy = y + press + h / 2;
    if (sub) { fit(label, x + w / 2, cy - h * 0.17, h * 0.36, w - 14); fit(sub, x + w / 2, cy + h * 0.24, h * 0.27, w - 14, '#ffe9a0'); }
    else fit(label, x + w / 2, cy, Math.min(20, h * 0.42), w - 14);
    ctx.restore();
  }
  function fit(s, x, y, size, maxW, color) { let sz = size; const t = tw(s, sz); if (t > maxW) sz = Math.max(8, size * maxW / t); text(s, x, y, sz, color || '#fff', 'center', 700); }
  function bar(x, y, w, h, frac, col, bg) {
    frac = Math.max(0, Math.min(1, frac));
    rr(x, y, w, h, h / 2); ctx.fillStyle = bg || 'rgba(30,14,8,0.55)'; ctx.fill();
    if (frac > 0) { rr(x, y, Math.max(h, w * frac), h, h / 2); ctx.fillStyle = col || '#ff5b9f'; ctx.fill(); ctx.globalAlpha = 0.45; rr(x + 3, y + 1.5, Math.max(h, w * frac) - 6, h * 0.35, h * 0.18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1; }
    rr(x, y, w, h, h / 2); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  }
  function wrapLines(s, maxW, size, weight) {
    ctx.font = (weight || 600) + ' ' + size + 'px ' + FONT; const words = String(s).split(' '), out = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); return out;
  }
  function wrap(s, x, y, maxW, size, lh, color, align, stroke) {
    s = tr(s);
    const ls = wrapLines(s, maxW, size); ls.forEach((l, i) => text(l, x, y + i * lh, size, color || INK, align || 'center', 600, stroke === undefined ? null : stroke)); return ls.length;
  }
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  function dim(a, W, H) { ctx.fillStyle = 'rgba(14,6,20,' + a + ')'; ctx.fillRect(0, 0, W, H); }
  function stars(cx, y, n, r, gap) { for (let i = 0; i < 3; i++) { const im = A.icon(i < n ? 'star' : 'star_off'), s = r * 2.2, yy = y - (i === 1 ? 5 : 0); ctx.drawImage(im, cx + (i - 1) * gap - s / 2, yy - s / 2, s, s); } }
  function pill(x, y, w, h, fill) { rr(x, y, w, h, h / 2); ctx.fillStyle = fill || '#f7e9c8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
  API.touch = { x: -1, y: -1, t: 0 };
  return Object.assign(API, { text, dark, tw, icon, rr, panel, button, bar, wrap, wrapLines, inRect, dim, stars, pill, fit, PAL, FONT, INK });
}
root.PFUI = { make, PAL, FONT, INK };
})(window);
