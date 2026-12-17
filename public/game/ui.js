'use strict';
/* ============================================================
   PLUSHFORT — boîte à outils d'interface (canvas) : textes avec contour, boutons "bonbon", panneaux "peluche"
   Les icônes s'écrivent dans les textes sous la forme {coin} {gem} {heart} ... (voir PFArt.icon).
   Images facultatives : ui_panel.png / ui_button.png (9-tranches) remplacent le dessin de secours.
   ============================================================ */
(function (root) {
const A = root.PFArt;
const FONT = '"Baloo 2", "Nunito", "Segoe UI", Roboto, Arial, sans-serif';
const INK = '#4a2c5a';
const PAL = {
  pink:   ['#ff9ac8', '#ff5b9f', '#c42d75'],
  green:  ['#8ee59a', '#3fc766', '#1f8f43'],
  blue:   ['#8fd8ff', '#3fa6f0', '#1f6fb5'],
  yellow: ['#ffe27a', '#ffbf2e', '#c9860b'],
  purple: ['#c9a8ff', '#8f66f0', '#5b34b5'],
  red:    ['#ff9a9a', '#f0504f', '#a82424'],
  gray:   ['#e3dcec', '#bdb2cc', '#8c80a0'],
  orange: ['#ffc08a', '#ff8f3a', '#c4540a'],
};
function make(ctx) {
  const T = /\{(\w+)\}/;
  const parts = s => String(s).split(/(\{\w+\})/).filter(p => p !== '').map(p => { const m = /^\{(\w+)\}$/.exec(p); return m ? { icon: m[1] } : { t: p }; });
  function tw(s, size, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    return parts(s).reduce((a, p) => a + (p.icon ? size * 1.15 + 3 : ctx.measureText(p.t).width), 0);
  }
  /* texte : color = remplissage ; stroke = contour (null = aucun) */
  function text(s, x, y, size, color, align, weight, stroke) {
    s = String(s); align = align || 'center'; weight = weight || 700;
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
  /* panneau peluche : fond crème, bord rose, couture pointillée */
  function panel(x, y, w, h, o) {
    o = o || {}; const r = o.r || 18, fill = o.fill || '#fff8fc', edge = o.edge || '#ff9ac8';
    ctx.save();
    ctx.globalAlpha = 0.22; rr(x + 2, y + 5, w, h, r); ctx.fillStyle = '#6b2f6b'; ctx.fill(); ctx.globalAlpha = 1;
    rr(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = edge; ctx.stroke();
    if (!o.flat) { rr(x + 6, y + 6, w - 12, h - 12, Math.max(4, r - 6)); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.6; ctx.strokeStyle = o.stitch || 'rgba(255,154,200,0.55)'; ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  }
  /* bouton bonbon. rect {x,y,w,h} ; sub = petite ligne dessous ; col = clé de PAL */
  function button(rect, label, sub, enabled, col, o) {
    o = o || {}; const p = PAL[enabled === false ? 'gray' : (col || 'pink')], { x, y, w, h } = rect, r = Math.min(h / 2, 16);
    const press = o.press ? 2 : 0;
    ctx.save();
    rr(x, y + 4, w, h, r); ctx.fillStyle = p[2]; ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, p[0]); g.addColorStop(1, p[1]);
    rr(x, y + press, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.globalAlpha = 0.5; rr(x + 8, y + press + 3, w - 16, h * 0.28, h * 0.14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1;
    const cy = y + press + h / 2;
    if (sub) { fit(label, x + w / 2, cy - h * 0.17, h * 0.36, w - 14); fit(sub, x + w / 2, cy + h * 0.24, h * 0.27, w - 14, '#fff7c2'); }
    else fit(label, x + w / 2, cy, Math.min(20, h * 0.42), w - 14);
    ctx.restore();
  }
  function fit(s, x, y, size, maxW, color) { let sz = size; const t = tw(s, sz); if (t > maxW) sz = Math.max(8, size * maxW / t); text(s, x, y, sz, color || '#fff', 'center', 700); }
  function bar(x, y, w, h, frac, col, bg) {
    frac = Math.max(0, Math.min(1, frac));
    rr(x, y, w, h, h / 2); ctx.fillStyle = bg || 'rgba(74,44,90,0.35)'; ctx.fill();
    if (frac > 0) { rr(x, y, Math.max(h, w * frac), h, h / 2); ctx.fillStyle = col || '#ff5b9f'; ctx.fill(); ctx.globalAlpha = 0.45; rr(x + 3, y + 1.5, Math.max(h, w * frac) - 6, h * 0.35, h * 0.18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1; }
    rr(x, y, w, h, h / 2); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
  }
  function wrapLines(s, maxW, size, weight) {
    ctx.font = (weight || 600) + ' ' + size + 'px ' + FONT; const words = String(s).split(' '), out = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); return out;
  }
  function wrap(s, x, y, maxW, size, lh, color, align, stroke) {
    const ls = wrapLines(s, maxW, size); ls.forEach((l, i) => text(l, x, y + i * lh, size, color || INK, align || 'center', 600, stroke === undefined ? null : stroke)); return ls.length;
  }
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  function dim(a, W, H) { ctx.fillStyle = 'rgba(60,20,70,' + a + ')'; ctx.fillRect(0, 0, W, H); }
  function stars(cx, y, n, r, gap) { for (let i = 0; i < 3; i++) { const im = A.icon(i < n ? 'star' : 'star_off'), s = r * 2.2, yy = y - (i === 1 ? 5 : 0); ctx.drawImage(im, cx + (i - 1) * gap - s / 2, yy - s / 2, s, s); } }
  function pill(x, y, w, h, fill) { rr(x, y, w, h, h / 2); ctx.fillStyle = fill || 'rgba(255,255,255,0.85)'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke(); }
  return { text, dark, tw, icon, rr, panel, button, bar, wrap, wrapLines, inRect, dim, stars, pill, fit, PAL, FONT, INK };
}
root.PFUI = { make, PAL, FONT, INK };
})(window);
