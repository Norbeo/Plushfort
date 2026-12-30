'use strict';
/* ============================================================
   PLUSHFORT — rendu canvas + scènes + entrées tactiles
   Tout est dessiné en coordonnées logiques 360 x 640 (portrait).
   ============================================================ */
(function () {
const { TCFG, TDGame, LEVELS, INFINITE, buildMap, MAPDEFS, BONUSES } = window.TD;
const MTc = window.MT, PF = window.PF, M = window.MTMeta, A = window.PFArt;
const AUDIO = window.MTAudio || { unlock() {}, play() {}, event() {}, setSfx() {}, setMusic() {} };
const W = 360, H = 640, TAU = Math.PI * 2;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const UI = window.PFUI.make(ctx), { text, dark, icon, panel, button, bar, wrap, inRect, dim, rr, stars: starsRow, pill } = UI;
const INK = UI.INK;
let scale = 1, dpr = 1;
function resize() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
  cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
}
addEventListener('resize', resize); resize();
const t0 = performance.now(); let now = 0;
A.init();

/* ---------- Sauvegarde, analytics, outils ---------- */
const KEY = 'plushfort_save1';
function loadRaw() { try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch (e) {} return null; }
let save = M.sanitize(loadRaw());
function buzz(ms) { try { save.set.vib && navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
function track(name, props) {
  const ev = { t: Date.now(), name, props: props || {} };
  (window.__pfEvents = window.__pfEvents || []).push(ev);
  try { // file persistante (300 max), envoyée par lots si window.PF_ANALYTICS_URL est défini (voir README)
    const q = JSON.parse(localStorage.getItem('plushfort_ev') || '[]'); q.push(ev); while (q.length > 300) q.shift();
    const url = window.PF_ANALYTICS_URL;
    if (url && (q.length >= 15 || name === 'run_end')) {
      let id = localStorage.getItem('plushfort_uid'); if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('plushfort_uid', id); }
      const body = JSON.stringify({ app: 'plushfort', uid: id, events: q });
      if (navigator.sendBeacon && navigator.sendBeacon(url, body)) { localStorage.setItem('plushfort_ev', '[]'); return; }
    }
    localStorage.setItem('plushfort_ev', JSON.stringify(q));
  } catch (e) {}
}
function localDay() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const tr = s => (window.PFI18N && window.PFI18N.t) ? window.PFI18N.t(s) : s;

/* ---------- Données de jeu ---------- */
const MLEVELS = window.MT.MLEVELS;
const DIFFS = [
  { n: 'Normal', hp: 1, rw: 1 }, { n: 'Hard', hp: 1.6, rw: 1.5 }, { n: 'Nightmare', hp: 2.5, rw: 2.2 }, { n: 'Hell', hp: 4, rw: 3.2 }, { n: 'Apocalypse', hp: 6, rw: 4.5 },
];
const TIERNAMES = ['Normal', '+60%', '+150%', '+300%', '+500%'];
let storyMode = 'td', paused = false, selTier = 0, bonView = false, selLevel = 0;
const SL = () => storyMode === 'merge' ? MLEVELS : LEVELS;
const SP = () => storyMode === 'merge' ? save.mprog : save.prog;
const unlocked = id => id === 1 || (SP()[id - 1] || 0) > 0 || (M.CH_START.indexOf(id - 1) > 0 && M.chapOpen(save, storyMode === 'merge' ? 'm' : 't', M.chapOf(id - 1)));
const chapOf = M.chapOf, CHAPB = { x: 286, y: 142, w: 66, h: 40 }, CHAPP = { x: 8, y: 142, w: 66, h: 40 };
const CHAPN = ['', 'Chapter 2: the Night Realm', 'Chapter 3: the Ember Lands', 'Chapter 4: the Crystal Realm', 'Chapter 5: the Shadow Realm'], CHAPBG = ['meadow', 'n_meadow', 'e_autumn', 'c_snow', 'v_shroom'];
const dtKey = L => (storyMode === 'merge' ? 'm' : 't') + L.id;
const dtOf = L => Math.max(save.dt[dtKey(L)] || 0, (SP()[L.id] || 0) > 0 ? 1 : 0);
const tierOK = (L, t) => t === 0 ? unlocked(L.id) : ((SP()[L.id] || 0) > 0 && dtOf(L) >= t);

const mapCache = {};
function mapFor(i) { return mapCache[i] || (mapCache[i] = buildMap(MAPDEFS[i].path, { roadHalf: 17, slots: 14, clear: MAPDEFS[i].clear })); }

/* ---------- Rectangles d'interface ---------- */
const BTN = { summon: { x: 10, y: 576, w: 160, h: 54 }, spell: { x: 176, y: 576, w: 56, h: 54 }, ad: { x: 238, y: 576, w: 62, h: 54 }, speed: { x: 306, y: 576, w: 44, h: 54 } };
const R = {
  pause: { x: 312, y: 6, w: 40, h: 38 }, bon: { x: 312, y: 50, w: 40, h: 26 },
  gear: { x: 8, y: 8, w: 40, h: 40 }, chal: { x: 146, y: 8, w: 40, h: 40 }, quests: { x: 54, y: 8, w: 40, h: 40 }, ach: { x: 100, y: 8, w: 40, h: 40 },
  adv: { x: 40, y: 312, w: 280, h: 58 }, rush: { x: 40, y: 380, w: 280, h: 50 }, inf: { x: 40, y: 438, w: 280, h: 42 },
  heroes: { x: 8, y: 580, w: 80, h: 48 }, ups: { x: 96, y: 580, w: 80, h: 48 }, shop: { x: 184, y: 580, w: 80, h: 48 }, wheel: { x: 272, y: 580, w: 80, h: 48 }, lvl: { x: 192, y: 8, w: 70, h: 40 },
  daily: { x: 30, y: 492, w: 300, h: 56 }, back: { x: 100, y: 588, w: 160, h: 44 },
  lvBack: { x: 16, y: 584, w: 130, h: 46 }, lvPlay: { x: 156, y: 584, w: 188, h: 46 },
  payOk: { x: 56, y: 372, w: 118, h: 46 }, payNo: { x: 186, y: 372, w: 118, h: 46 },
  restore: { x: 90, y: 506, w: 180, h: 36 },
  revive: { x: 40, y: 392, w: 280, h: 52 }, dbl: { x: 40, y: 450, w: 280, h: 48 }, next: { x: 40, y: 392, w: 280, h: 52 },
  retry: { x: 40, y: 506, w: 134, h: 48 }, home: { x: 186, y: 506, w: 134, h: 48 },
  reroll: { x: 50, y: 548, w: 260, h: 48 },
  offerYes: { x: 40, y: 412, w: 280, h: 52 }, offerNo: { x: 110, y: 472, w: 140, h: 34 },
  qBonus: { x: 30, y: 400, w: 300, h: 46 }, qDbl: { x: 30, y: 454, w: 300, h: 48 },
  spin: { x: 40, y: 462, w: 280, h: 52 }, spinAd: { x: 40, y: 520, w: 280, h: 48 },
  piggy: { x: 20, y: 520, w: 320, h: 50 },
};
const PM = { cont: { x: 70, y: 200, w: 220, h: 46 }, sfx: { x: 66, y: 262, w: 70, h: 52 }, mus: { x: 145, y: 262, w: 70, h: 52 }, vib: { x: 224, y: 262, w: 70, h: 52 }, redo: { x: 70, y: 332, w: 220, h: 46 }, quit: { x: 70, y: 390, w: 220, h: 46 } };
const upRow = i => ({ x: 12, y: 78 + i * 71, w: 336, h: 66 });
const upBuy = i => ({ x: 252, y: 78 + i * 71 + 16, w: 88, h: 36 });
const prodRect = i => ({ x: 16, y: 74 + i * 82, w: 328, h: 76 });
const prodBuy = i => ({ x: 252, y: 74 + i * 82 + 18, w: 84, h: 42 });
const cardRect = i => ({ x: 20, y: 124 + i * 132, w: 320, h: 120 });
const setRow = i => ({ x: 24, y: 104 + i * 62, w: 312, h: 52 });
const nodePos = i0 => { const i = i0 - M.CH_START[M.chapOf(i0)], row = Math.floor(i / 2), a = i % 2, col = row % 2 === 0 ? a : 1 - a; return { x: col ? 250 : 110, y: 108 + row * 56 }; };
const tierRect = i => ({ x: 22 + i * 63, y: 536, w: 58, h: 28 });
const qCard = i => ({ x: 20, y: 78 + i * 96, w: 320, h: 88 });
const qBtn = i => ({ x: 244, y: 78 + i * 96 + 24, w: 84, h: 40 });
const aCard = i => ({ x: 16, y: 74 + i * 62, w: 328, h: 56 });
const aBtn = i => ({ x: 262, y: 74 + i * 62 + 9, w: 74, h: 38 });

/* ---------- État ---------- */
let game = new TDGame({ map: mapFor(0) });
let scene = 'loading';        // loading | menu | story | game | classic | ups | shop | settings | quests | ach | spin
let speed = 1, drag = null, ad = null, pay = null, settled = false, sel = null, banner = null, resetArm = false;
let offerPending = false, offer = false, shake = 0, spinAnim = null;
const toasts = [], parts = [];
function toast(s) { toasts.push({ s: tr(s), t: 2.4 }); if (toasts.length > 2) toasts.shift(); }
function noteRare(list, TY) {
  for (const u of list) { if (!u) continue; const T = TY[u.type]; if (T && T.rare && !save.seen[u.type]) { save.seen[u.type] = 1; persist(); if (scene === 'game' || scene === 'classic') banner = { s: T.name, sub: 'Rare defender discovered!', t: 3 }; else toast('Rare defender: ' + T.name + '!'); buzz(30); break; } }
}
function burst(x, y, n, cols, spd, life, size) {
  if (parts.length > 220) n = Math.min(n, 3);        // plafond : reste fluide en plein combat
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (0.4 + Math.random()) * (spd || 90); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: (life || 0.6) * (0.7 + Math.random() * 0.6), c: cols[(Math.random() * cols.length) | 0], r: (size || 3) * (0.6 + Math.random() * 0.8), s: Math.random() < 0.4 }); }
}

/* ---------- Démarrage des parties ---------- */
function startAny() { evoPop = null; slowT = 0; paused = false; settled = false; drag = null; ad = null; sel = null; banner = null; speed = save.set.fast ? 2 : 1; bonView = false; }
function useBoost(G, L) { if (!save.boost) return; save.boost = false; persist(); G.mods.dmg *= 1.3; G.gold += 40; G._boosted = true; track('boost_used', { level: L ? L.id : 0 }); }
function newGame(level, forceMap) {
  if (A.loading() && scene === 'loading') return;
  startAny();
  const L = level || INFINITE; if (L.infinite || L.daily) selTier = 0;
  const mi = forceMap != null && MAPDEFS[forceMap] ? forceMap : L.infinite ? Math.floor(Math.random() * MAPDEFS.length) : (L.mapIdx != null ? L.mapIdx : Math.min(MAPDEFS.length - 1, L.id - 1));
  game = new TDGame({ level: L, map: mapFor(mi) }); game.mapIdx = mi;
  game.spdMul = Math.max(0.45, Math.min(1.05, game.map.total / 1600)); M.applyMeta(game, save); game.tier = selTier; game.hpMul = DIFFS[selTier].hp; if (L.daily) { game.applyRule(); banner = { s: L.rname, sub: L.rdesc, t: 3.4 }; }
  useBoost(game, L);
  scene = 'game'; track('run_start', { level: L.id, runs: save.runs, vip: save.vip });
}
function afterRun(G, won) {
  const d = G._qd = G._qd || { merges: 0, kills: 0, summons: 0 };
  const add = { merges: (G.merges || 0) - d.merges, kills: (G.kills || 0) - d.kills, summons: (G.summons || 0) - d.summons };
  d.merges = G.merges || 0; d.kills = G.kills || 0; d.summons = G.summons || 0;
  M.questProgress(save, localDay(), add, G.wave || 0, !G._qRun); G._qRun = true;
  M.statsAdd(save, add.merges, add.kills);
  // expérience du joueur et maîtrise : on ne compte que ce qui est nouveau depuis le dernier versement (reprise après pub)
  const mt = {}, od = G._mtd || {}; for (const k of Object.keys(G.mt || {})) mt[k] = G.mt[k] - (od[k] || 0); G._mtd = Object.assign({}, G.mt);
  const xt = Math.floor((G.wave || 0) * 5 + (G.kills || 0) / 10 + (G.merges || 0) / 2 + (won ? 30 : 0)), dx = Math.max(0, xt - (G._xp || 0)), p0 = M.plInfo(save.xp); G._xp = Math.max(xt, G._xp || 0);
  const lv = M.xpAdd(save, dx), mu = M.masAdd(save, mt); G._prog = { p0, dx, lv, mu };
  if (lv.to > lv.from) track('player_level', { level: lv.to });
  M.piggyAdd(save, add.kills / 25 + (G.wave || 0) * 0.7);          // la tirelire se remplit à chaque partie
  if (window.MTPlatform && window.MTPlatform.scheduleReminder) window.MTPlatform.scheduleReminder();
  if (won && !save.starter && !save.seen.offer) offerPending = true;
}
/* Rejouer un niveau déjà gagné rapporte 30 % de sa récompense : le farm est lent mais jamais nul. */
const replayGems = (L, t) => Math.round(L.reward * DIFFS[t || 0].rw * 0.3);
function settle() {      clearRun(); // crédite les Gems de la partie
  let total, G;
  if (scene === 'classic') {
    G = CL.game;
    if (G.level) {
      const L = G.level, old = save.mprog[L.id] || 0, t = G.tier || 0, k = 'm' + L.id, dk = save.dt[k] || 0, cleared = t === 0 ? old > 0 : dk > t;
      if (G._cleared === undefined) { G._cleared = cleared; G._old = old; }
      if (G.won) {
        if (t === 0) { total = G._cleared ? replayGems(L, 0) + 10 * Math.max(0, G.stars - (G._old || 0)) : L.reward + 10 * G.stars; save.mprog[L.id] = Math.max(old, G.stars); save.dt[k] = Math.max(dk, 1); }
        else { total = G._cleared ? replayGems(L, t) : Math.round(L.reward * DIFFS[t].rw) + 10 * G.stars; save.dt[k] = Math.max(dk, t + 1); }
      } else total = G._cleared ? 0 : Math.floor(G.wave * 1.2 + G.kills / 40);
    } else { total = M.gemsFor(G, save); save.best = Math.max(save.best, G.wave); }
  } else {
    G = game; const L = G.level;
    if (L.infinite) { if (G._ob === undefined) G._ob = save.bestTd; total = M.gemsFor(G, save); save.best = Math.max(save.best, G.wave); save.bestTd = Math.max(save.bestTd, G.wave); }
    else if (L.daily) {
      if (G._cleared === undefined) G._cleared = save.chal.last === L.day;
      if (G.state === 'win') { total = G._cleared ? 0 : L.reward + 10 * G.stars; save.chal.last = L.day; } else total = G._cleared ? 0 : Math.floor(G.wave * 2);
    } else {
      const old = save.prog[L.id] || 0, t = G.tier || 0, k = 't' + L.id, dk = save.dt[k] || 0, cleared = t === 0 ? old > 0 : dk > t;
      if (G._cleared === undefined) { G._cleared = cleared; G._old = old; }
      if (G.state === 'win') {
        if (t === 0) { total = G._cleared ? replayGems(L, 0) + 10 * Math.max(0, G.stars - (G._old || 0)) : L.reward + 10 * G.stars; save.prog[L.id] = Math.max(old, G.stars); save.dt[k] = Math.max(dk, 1); }
        else { total = G._cleared ? replayGems(L, t) : Math.round(L.reward * DIFFS[t].rw) + 10 * G.stars; save.dt[k] = Math.max(dk, t + 1); }
        save.infOpen = true;
      } else total = G._cleared ? 0 : Math.floor(G.wave * 1.5 + G.kills / 30);
    }
  }
  if (save.vip) total = Math.round(total * 1.5);
  const add = total - (G._paid || 0);
  if (add > 0) { save.gems += add; G._paid = total; }
  if (!G._counted) { G._counted = true; save.runs++; }
  afterRun(G, scene === 'classic' ? !!G.won : G.state === 'win'); persist();
  track('run_end', { mode: scene, level: G.level ? G.level.id : 0, wave: G.wave, kills: G.kills, merges: G.merges, gems: G._paid });
}

/* ---------- Pubs récompensées ---------- */
function startAd(kind) {
  track('ad_start', { kind });
  const P = window.MTPlatform;
  if (P && P.isNative) {
    if (save.vip) { grantAd(kind); return; }
    ad = { kind, t: 0, pending: true }; if (AUDIO.sleep) AUDIO.sleep(true);      // pas de musique du jeu sous la pub
    P.showRewarded().finally(() => { if (AUDIO.sleep) AUDIO.sleep(false); }).then(ok => { ad = null; if (ok) grantAd(kind); else toast('Ad unavailable, try again later'); }).catch(() => { ad = null; toast('Ad unavailable, try again later'); });
    return;
  }
  ad = { kind, t: save.vip ? 0.4 : 3, max: save.vip ? 0.4 : 3 };       // version web : pub simulée
}
function curG() { return scene === 'classic' ? CL.game : game; }
function grantAd(k) {
  track('ad_reward', { kind: k });
  const G = curG();
  if (k === 'champion') G.adReward();
  else if (k === 'revive') { if (G.revive()) settled = false; }
  else if (k === 'reroll') G.reroll();
  else if (k === 'questx2') { const r = M.questDouble(save, localDay()); if (r) { persist(); toast('+' + r + ' {gem} Gems!'); } }
  else if (k === 'double') { if (!G._doubled) { G._doubled = true; save.gems += G._paid; G._paid *= 2; persist(); } }
  else if (k === 'boost') { save.boost = true; persist(); const lv = curG().level; if (lv && scene === 'game') newGame(lv); else if (scene === 'classic') CL.start(lv); }
  else if (k === 'automerge') { const n = G.autoMerge(); if (n) AUDIO.play('merge'); if (n) toast('Merged ' + n + ' pairs!'); }
  else if (k === 'spin') doSpin(false);
  buzz(20);
}
function finishAd() { const k = ad.kind; ad = null; grantAd(k); }

/* ---------- Roue de la chance ---------- */
function doSpin(free) {
  if (spinAnim) return;
  const st = M.spinStatus(save, localDay()); if (!free && st.adLeft <= 0) return;
  const idx = M.spinPick(Math.random);
  spinAnim = { t: 0, dur: 3.2, idx, from: (spinAnim ? 0 : 0), done: false };
  AUDIO.play('spin');
}
function spinFinish() {
  const r = M.spinApply(save, localDay(), spinAnim.idx); persist(); spinAnim.done = true; spinAnim.reward = r; AUDIO.play('win'); buzz(30);
  burst(W / 2, 250, 36, ['#ffd84d', '#ff7eb6', '#8fd8ff', '#fff'], 150, 1, 4); track('spin', { reward: r });
}

/* ============================================================
   DESSIN DES SCÈNES DE JEU
   ============================================================ */
/* Décor fixe (fond, ombre des bords, route) dessiné une seule fois puis recopié : beaucoup moins de travail par image sur téléphone. */
let still = null;
function bgFor(theme, map, key, road) {
  const k = key + '|' + cv.width + 'x' + cv.height;
  if (!still || still.k !== k) { const c = still ? still.c : document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); paintBg(g, theme, map, key); if (road) A.drawRoad(g, map, theme); still = { k, c }; }
  ctx.drawImage(still.c, 0, 0, W, H);
}
function paintBg(ctx, theme, map, key) { const b = A.background(theme, map, key); ctx.drawImage(b.img, 0, 0, W, H); const v = ctx.createRadialGradient(W / 2, H / 2, 150, W / 2, H / 2, 420); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(14,6,20,0.38)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }
function drawShot(type, x0, y0, x, y, lvl, alpha) {
  const im = type === 'raccoon' ? A.ext('ic_coin') : A.ext('pj_' + ({ bunny: 'arrow', kitty: 'magic', pup: 'lance', fox: 'fire', penguin: 'ice', panda: 'holy' }[type] || 'arrow')); if (!im) return;
  const w = (type === 'raccoon' ? 15 : 26) + lvl * (type === 'raccoon' ? 0.8 : 1.6), h = w * im.height / im.width, a = Math.atan2(y - y0, x - x0) || 0;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(im, -w * 0.75, -h / 2, w, h); ctx.restore();
}
function sprite(im, cx, cy, h, flash) {
  const w = im.width * h / im.height;
  ctx.drawImage(flash ? A.flash(im) : im, cx - w / 2, cy - h / 2, w, h);
}
function shadow(x, y, rx) { ctx.globalAlpha = 0.2; ctx.fillStyle = '#5a2d6a'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.32, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
const RANKC = ['', '#ffffff', '#cfe9ff', '#ffe27a', '#ff9ad0'];
/* défenseur : cx,cy = centre des pieds ; sz = taille du sprite */
function drawDefender(u, cx, cy, lift, sz) {
  const T = PF.DEF[u.type], rank = PF.rankOf(u.lvl), t = now, id = u.id || 0;
  const bob = Math.sin(t * 3.2 + id) * 1.6, k = u.kick > 0 ? 1 + u.kick * 0.9 : 1;
  sz = (sz || 58) * (1 + (rank - 1) * 0.04);
  shadow(cx, cy + 3, sz * 0.32);
  const im = A.defender(u.type, u.lvl, u.skin != null ? u.skin : save.skin[u.type]);
  const br = 1 + Math.sin(t * 2.6 + id * 1.7) * 0.028, sway = Math.sin(t * 1.9 + id * 0.9) * 0.04;   // respiration + léger roulis, ancrés aux pieds
  ctx.save(); ctx.translate(cx, cy - lift + bob * 0.5); ctx.rotate(sway); ctx.scale(1 / (br * Math.sqrt(k)), br * k);
  sprite(im, 0, -sz * 0.42, sz); ctx.restore();
  if (u.slp > 0) {                                                            // endormi par un sort : bulle violette et Z qui montent
    ctx.save(); ctx.globalAlpha = 0.34; ctx.fillStyle = '#7a2fc0'; ctx.beginPath(); ctx.ellipse(cx, cy - sz * 0.42, sz * 0.46, sz * 0.52, 0, 0, TAU); ctx.fill(); ctx.restore();
    for (let i = 0; i < 2; i++) { const q = (t * 0.8 + i * 0.5) % 1; ctx.save(); ctx.globalAlpha = 1 - q; text('Z', cx + sz * 0.2 + q * 10, cy - sz * 0.75 - q * 18, 13 + i * 3, '#f0d4ff', 'center', 800); ctx.restore(); }
  }
  if (u.nobadge) return;
  const bx = cx + sz * 0.3, by = cy - 6;                                       // pastille de niveau
  ctx.beginPath(); ctx.arc(bx, by, 9.5, 0, TAU); ctx.fillStyle = T.color; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke();
  text(String(u.lvl), bx, by + 0.5, 11.5, '#fff', 'center', 800);
  if (u.lvl >= 8) text('MAX', cx, cy - sz - 4, 9, '#ffe27a', 'center', 800);
}
function mergePairTD() {
  const us = game.units; for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) if (game.canMerge(us[i], us[j])) return [i, j]; return null;
}

/* --------- Mode Aventure --------- */
function drawTDScene() {
  const m = game.map, th = (game.level && game.level.theme) || MAPDEFS[game.mapIdx || 0].id;
  bgFor(th, m, 'td:' + th + ':' + (game.mapIdx || 0), true);
  // portail d'entrée + porte
  const s0 = (() => { let d0 = 0; for (; d0 < m.total; d0 += 6) { const q = m.at(d0); if (q.x > 14 && q.x < W - 14 && q.y > 68 && q.y < H - 60) break; } return m.at(d0); })();
  const pl = 0.5 + 0.5 * Math.sin(now * 4);
  ctx.save(); ctx.translate(s0.x, s0.y); const gr = ctx.createRadialGradient(0, 0, 3, 0, 0, 26 + pl * 5); gr.addColorStop(0, 'rgba(255,90,140,0.75)'); gr.addColorStop(1, 'rgba(255,90,140,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 26 + pl * 5, 0, TAU); ctx.fill(); ctx.restore();
  const e = m.end, gf = game.wall / game.wallMax, gimg = A.castle('gate' + (gf > 0.6 ? 1 : gf > 0.25 ? 2 : 3), save.castle);
  if (gimg) sprite(gimg, e[0], e[1] - 12, 78 + (game.leakT > 0 ? 3 : 0));
  // emplacements
  const hint = (!save.tut && game.level.id === 1) ? mergePairTD() : null;
  game.map.slots.forEach((s, i) => {
    const free = !game.units[i], hot = drag && drag.over === i;
    ctx.save(); ctx.translate(s.x, s.y);
    const simg = A.slot(th);
    if (simg) { if (hot) { ctx.beginPath(); ctx.ellipse(0, 2, 26, 21, 0, 0, TAU); ctx.fillStyle = 'rgba(255,216,74,0.85)'; ctx.fill(); } ctx.globalAlpha = free ? 0.88 : 1; { const sh = 48 * simg.height / simg.width; ctx.drawImage(simg, -24, -sh / 2 + 4, 48, sh); } ctx.globalAlpha = 1; } else {
    ctx.beginPath(); ctx.ellipse(0, 2, 25, 21, 0, 0, TAU); ctx.fillStyle = hot ? '#ffd84a' : (free ? 'rgba(247,233,200,0.55)' : 'rgba(247,233,200,0.9)'); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = hot ? '#f0a30f' : '#2a1810'; ctx.stroke(); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(0, 2, 20, 16, 0, 0, TAU); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(42,24,16,0.55)'; ctx.stroke(); ctx.setLineDash([]); }
    if (hint && (hint[0] === i || hint[1] === i)) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(now * 6); ctx.beginPath(); ctx.ellipse(0, 2, 29, 25, 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd84d'; ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.restore();
  });
  // portée de l'unité touchée
  const rs = drag ? drag.i : (sel ? sel.i : -1);
  if (rs >= 0 && game.units[rs]) { const s = game.map.slots[rs]; ctx.beginPath(); ctx.arc(s.x, s.y, game.rangeOf(game.units[rs]), 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke(); ctx.setLineDash([]); }
  drawSynLinks();
  // ennemis et unités triés par y
  const items = [];
  game.units.forEach((u, i) => { if (u && !(drag && drag.i === i)) items.push({ y: game.map.slots[i].y, f: () => { drawDefender(u, game.map.slots[i].x, game.map.slots[i].y + 10, 0); drawPowerMark(u, i); } }); });
  for (const en of game.enemies) { if (en.d < 4 && !en.fly) continue; const p = game.pos(en); items.push({ y: p.y, f: () => drawMon(en, p) }); }
  items.sort((a, b) => a.y - b.y).forEach(it => it.f());
  drawFxTD(); drawPreview(); drawSelUI(); drawAutoBtn();
  if (drag && game.units[drag.i]) drawDefender(game.units[drag.i], drag.x, drag.y + 14, 14, 66);
  // flèche d'aide
  if (hint && !drag) { const a = game.map.slots[hint[0]], b = game.map.slots[hint[1]], k = (now * 0.9) % 1; ctx.font = '26px sans-serif'; icon('paw', a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - 20, 22); }
}
/* Halo clair derrière les monstres : les plus sombres restent lisibles sur les décors de nuit, de braise et d'ombre */
const glows = {};
function glow(rgb, r) {
  let c = glows[rgb]; if (!c) { c = glows[rgb] = A.mk(96, 96); const g = c.getContext('2d'), q = g.createRadialGradient(48, 48, 6, 48, 48, 48); q.addColorStop(0, 'rgba(' + rgb + ',0.75)'); q.addColorStop(0.6, 'rgba(' + rgb + ',0.4)'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 96); }
  ctx.drawImage(c, -r, -r, r * 2, r * 2);
}
/* Corps d'un monstre et signes de ses pouvoirs, communs aux deux modes (repère déjà centré sur lui) */
function monBody(e, sz) {
  if (e.lit) { ctx.globalAlpha = 0.3; ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(0, 0, sz * 0.55, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  if (e.rush) { ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.globalAlpha = 0.8; for (let i = -1; i < 2; i++) { ctx.beginPath(); ctx.moveTo(i * sz * 0.22, -sz * 0.5); ctx.lineTo(i * sz * 0.22, -sz * 0.78); ctx.stroke(); } ctx.globalAlpha = 1; }
  if (e.gone) ctx.globalAlpha = 0.4;
  sprite(A.monster(e.kind), 0, 0, sz, e.flash > 0); ctx.globalAlpha = 1;
  if (e.sh > 0) { ctx.strokeStyle = 'rgba(190,240,255,0.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 2, sz * 0.52, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, e.sh / 6)); ctx.stroke(); }
  if (e.mend) { const y = -sz * 0.35 - (now * 18) % 12; ctx.fillStyle = '#8dff9a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(sz * 0.3, y, 10, 4); ctx.rect(sz * 0.3 + 3, y - 3, 4, 10); ctx.fill(); }
}
/* Rayon du sort (monstre -> héros) et onde de boucliers */
function powFx(k, x, y, tx, ty, wave) {
  ctx.save(); ctx.globalAlpha = 1 - k; ctx.lineWidth = 4; ctx.strokeStyle = wave ? '#bff0ff' : '#d68bff'; ctx.beginPath();
  if (wave) ctx.arc(x, y, 14 + k * 90, 0, TAU); else { ctx.moveTo(x, y); ctx.quadraticCurveTo((x + tx) / 2 + 26, (y + ty) / 2, tx, ty); } ctx.stroke(); ctx.restore();
}
function drawMon(en, p) {
  const K = TCFG.KINDS[en.kind], t = en.t || 0, sz = K.size * 1.18;
  const hop = K.fly ? Math.sin(t * 5) * 4 - 10 : Math.abs(Math.sin(t * 6 + en.id)) * 5, tilt = Math.sin(t * 6 + en.id) * 0.07;
  shadow(p.x, p.y + sz * 0.22, sz * 0.3);
  ctx.save(); ctx.translate(p.x, p.y - sz * 0.35 - hop); ctx.rotate(tilt);
  const frozen = en.freeze > 0, chill = en.chill > 0;
  if (en.burn > 0) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#ff7a2e'; ctx.beginPath(); ctx.arc(0, 0, sz * 0.5, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  monBody(en, sz * (en.big > 1 ? 1.15 : 1));
  if (chill || frozen) { ctx.globalAlpha = frozen ? 0.5 : 0.28; ctx.fillStyle = '#9fe4ff'; ctx.beginPath(); ctx.ellipse(0, 4, sz * 0.4, sz * 0.42, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.restore();
  if (en.hp < en.maxhp || en.boss) { const bw = en.boss ? 60 : 30, y = p.y - sz * 0.9 - hop; bar(p.x - bw / 2, y, bw, en.boss ? 8 : 5, en.hp / en.maxhp, en.boss ? '#e8336f' : '#37a935'); }
}
const HITC = { bunny: ['#9be37a', '#fff'], kitty: ['#ff7eb6', '#ffd1e8'], pup: ['#dfe6ee', '#fff'], fox: ['#ffb347', '#ff6a2e'], penguin: ['#9fe3ff', '#fff'], panda: ['#fff2a8', '#fff'], raccoon: ['#ffd84d', '#fff2a8'] };
function hitFx(type, x, y) { const c = HITC[type] || ['#fff', '#ffd84d']; burst(x, y, 9, c, 95, 0.4, 3); }
/* ---------- Aperçu de vague, synergies, pouvoirs, ciblage ---------- */
const TGT = ['first', 'strong', 'last'], TGTN = { first: 'Target: first', strong: 'Target: strongest', last: 'Target: last' };
const AM = { x: 306, y: 528, w: 44, h: 40 };
let selUI = null;
function drawPreview() {
  if (tutoOn() || game.state !== 'play') return;
  const pv = game.nextQ ? game.preview().slice(0, 4) : []; if (!pv.length) return;
  const w = 58 + pv.length * 44, x = 180 - w / 2, y = 63;
  ctx.save(); ctx.globalAlpha = 0.95; pill(x, y, w, 24, '#f7e9c8'); ctx.restore();
  dark('Next', x + 30, y + 12, 11, 'center', 800, '#8a2410');
  pv.forEach(([k, n], i) => { const im = A.monster(k), cx = x + 66 + i * 44, sc = Math.min(22 / im.height, 24 / im.width), hh = im.height * sc, ww = im.width * sc;
    if (PF.MON[k] && PF.MON[k].boss) { ctx.beginPath(); ctx.arc(cx, y + 12, 13, 0, TAU); ctx.fillStyle = '#ffb3c4'; ctx.fill(); ctx.strokeStyle = '#e8336f'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.drawImage(im, cx - ww / 2, y + 12 - hh / 2, ww, hh); dark('x' + n, cx + 13, y + 14, 10.5, 'left', 800); });
}
const tutoOn = () => !save.tut && scene === 'game' && game.level.id === 1;
function drawSynLinks() {
  ctx.save(); ctx.lineCap = 'round';
  for (const [i, j, c] of game.synLinks()) { const a = game.map.slots[i], b = game.map.slots[j]; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now * 4); ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.setLineDash([2, 8]); ctx.beginPath(); ctx.moveTo(a.x, a.y + 4); ctx.lineTo(b.x, b.y + 4); ctx.stroke(); }
  ctx.restore();
}
function drawPowerMark(u, i) {
  if (u.lvl < 8) return; const s = game.map.slots[i];
  if (game.powerReady(i)) { ctx.save(); ctx.globalAlpha = 0.55 + 0.35 * Math.sin(now * 6); ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.x, s.y + 12, 30, 12, 0, 0, TAU); ctx.stroke(); ctx.restore(); icon('bolt', s.x - 22, s.y - 40, 16); }
  else if (u.pw > 0) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x - 22, s.y - 40, 8, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - u.pw / TCFG.POWER_CD)); ctx.stroke(); ctx.restore(); }
}
function drawSelUI() {
  selUI = null; if (!sel || drag || !game.units[sel.i] || game.state !== 'play') return;
  const u = game.units[sel.i], s = game.map.slots[sel.i];
  const bx = Math.max(60, Math.min(300, s.x)), by = Math.max(96, s.y - (u.lvl >= 8 ? 104 : 70));
  const tg = { x: bx - 56, y: by, w: 112, h: 26 }; selUI = { tgt: tg };
  button(tg, TGTN[u.tgt || 'first'], null, true, 'purple');
  if (u.lvl >= 8) { const pw = { x: bx - 56, y: by + 30, w: 112, h: 30 }; selUI.pw = pw; button(pw, game.powerReady(sel.i) ? 'Power!' : Math.ceil(u.pw || 0) + 's', null, game.powerReady(sel.i), 'yellow'); }
}
function hintPill(s, y) { const w = Math.min(340, UI.tw(s, 14, 800) + 32); pill(W / 2 - w / 2, y - 14, w, 28, '#fff3cf'); fit2(s, W / 2, y + 0.5, 14, w - 16); }
function fit2(s, x, y, size, maxW) { const t = UI.tw(s, size, 800); dark(s, x, y, t > maxW ? size * maxW / t : size, 'center', 800, '#8a2410'); }
function drawAutoBtn() {
  if (game.state !== 'play' || tutoOn()) return; const can = !!mergePairTD();
  button(AM, 'Auto', null, can, save.vip ? 'green' : 'pink');
  if (!save.vip) { ctx.save(); ctx.globalAlpha = can ? 1 : 0.5; icon('tv', AM.x + AM.w - 4, AM.y + 4, 14); ctx.restore(); }
}
function drawFxTD() {
  for (const f of game.fx) {
    const k = Math.max(0, f.t / f.life);
    if (f.k === 'shot') {
      const s = game.map.slots[f.slot]; if (!s) continue; const T = PF.DEF[f.type]; const x = s.x + (f.tx - s.x) * Math.min(1, k * 2.2), y = s.y - 14 + (f.ty - 14 - s.y + 14) * Math.min(1, k * 2.2);
      drawShot(f.type, s.x, s.y - 14, x, y, f.lvl, 1 - k * 0.6);
      if (k >= 0.45 && !f._hit) { f._hit = 1; hitFx(f.type, f.tx, f.ty - 14); }
    } else if (f.k === 'hex' || f.k === 'ward') { powFx(k, f.x, f.y - 14, f.tx, (f.ty || 0) - 14, f.k === 'ward');
    } else if (f.k === 'coin') { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * k); text('+' + f.v + ' {coin}', f.x, f.y - k * 26, 15, '#ffd84d', 'center', 800); ctx.restore();
    } else if (f.k === 'num') {
      ctx.save(); ctx.globalAlpha = 1 - k * k; text(String(f.v), f.x, f.y - 16 * k, 11, '#fff', 'center', 800); ctx.restore();
    } else if (f.k === 'merge') {
      const s = game.map.slots[f.slot]; if (!s) continue; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 5 * (1 - k); ctx.beginPath(); ctx.arc(s.x, s.y - 10, 18 + k * 36, 0, TAU); ctx.stroke(); ctx.restore();
      if (f.t < 0.03) burst(s.x, s.y - 14, 14, ['#ffd84d', '#ff7eb6', '#8fd8ff', '#fff'], 110, 0.7, 3.4);
    } else if (f.k === 'pop') { ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y - 12, 8 + k * 22, 0, TAU); ctx.stroke(); ctx.restore(); if (f.t < 0.03) burst(f.x, f.y - 12, 7, ['#fff', '#ffe27a', '#ff9ac8'], 80, 0.5, 3); }
    else if (f.k === 'heal') { ctx.save(); ctx.globalAlpha = 1 - k; icon('heart', f.x, f.y - 14 - k * 16, 16); ctx.restore(); }
    else if (f.k === 'meteor') { if (f.t < 0) continue; const x = f.x - (1 - k) * 90, y = f.y - (1 - k) * 220 - 10; ctx.save(); ctx.globalAlpha = 1; icon('star', x, y, 26); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y - 90); ctx.stroke(); ctx.restore(); if (k > 0.9) burst(f.x, f.y - 8, 3, ['#ffe27a', '#ff9ac8'], 90, 0.4, 3); }
    else if (f.k === 'spr') {
      const nm = f.img || ''; const y = f.y - (f.rise || 0) * k; ctx.save(); ctx.globalAlpha = 1 - k * k;
      const sz = Math.max(18, f.size * 0.6);
      if (nm.indexOf('gold') >= 0) icon('coin', f.x, y, sz * 0.7); else if (nm.indexOf('heal') >= 0) icon('heart', f.x, y, sz * 0.7);
      else { ctx.fillStyle = nm.indexOf('ice') >= 0 ? '#bfeaff' : nm.indexOf('holy') >= 0 ? '#fff3a0' : nm.indexOf('magic') >= 0 ? '#e0b8ff' : '#fff'; A.sparkle(ctx, f.x, y, sz * 0.5 * (1 - k * 0.4), ctx.fillStyle); }
      ctx.restore();
    }
  }
}

/* --------- Interface commune des parties --------- */
function topBar(G, title, wallLabel) {
  panel(-6, -10, W + 12, 70, { r: 18, flat: true });
  icon('heart', 22, 22, 22);
  const frac = Math.max(0, G.wall / G.wallMax);
  bar(38, 15, 128, 14, frac, frac > 0.4 ? '#d93a26' : '#a82424'); text(G.wall + '/' + G.wallMax, 102, 22.5, 10.5, '#fff', 'center', 800);
  dark(title, 38, 44, 12, 'left', 700);
  pill(178, 10, 124, 26, '#f7e9c8'); text('{coin} ' + Math.floor(G.gold), 240, 23.5, 16, '#9a5d06', 'center', 800, null);
  const spent = G.level && G.level.waves ? ' / ' + G.level.waves : '';
  dark('Wave ' + G.wave + spent, 240, 48, 12, 'center', 800, '#8a2410');
  // bouton pause
  button(R.pause, '', null, true, 'purple'); ctx.fillStyle = '#fff'; rr(324, 16, 6, 18, 2); ctx.fill(); rr(334, 16, 6, 18, 2); ctx.fill();
}
function bonusChip(G) {
  const n = (G.picked || []).length; if (!n) return;
  button(R.bon, '', null, true, 'yellow'); text('★' + n, 332, 63.5, 12, '#fff', 'center', 800);
}
function drawBonusPanel(G) {
  dim(0.5, W, H); panel(30, 120, 300, 340); text('Blessings so far', W / 2, 150, 20, '#fff', 'center', 800);
  const cnt = {}; (G.picked || []).forEach(id => { cnt[id] = (cnt[id] || 0) + 1; });
  const BL = (scene === 'classic' ? MTc.BONUSES : BONUSES);
  Object.keys(cnt).slice(0, 8).forEach((id, i) => { const b = BL.find(x => x.id === id); if (b) { dark(b.name + (cnt[id] > 1 ? '  x' + cnt[id] : ''), 50, 186 + i * 34, 14, 'left', 800, '#8a2410'); dark(b.desc, 50, 203 + i * 34, 10.5, 'left', 600); } });
  dark('Tap anywhere to close', W / 2, 440, 11, 'center', 600);
}
function summonBtn(G, gold, cost, full) {
  if (drag) { const u = scene === 'classic' ? G.board[drag.r][drag.c] : G.units[drag.i]; if (u) { const hot = inRect(drag, BTN.summon); button(BTN.summon, 'Recycle', '+' + G.sellValue(u) + ' {coin}', true, hot ? 'orange' : 'red'); return; } }
  const ok = G.state === 'play' && gold >= cost && !full;
  button(BTN.summon, full ? 'Board full' : 'Summon', full ? 'Merge some!' : '{coin} ' + cost, ok, 'pink');
}
function drawButtonsTD() {
  const cost = game.summonCost(), full = game.emptySlots().length === 0;
  summonBtn(game, game.gold, cost, full);
  const rdy = game.spellT <= 0 && game.state === 'play';
  button(BTN.spell, '', null, rdy, 'orange'); icon('star', BTN.spell.x + 28, BTN.spell.y + 22, 28);
  if (!rdy) { ctx.save(); rr(BTN.spell.x, BTN.spell.y, BTN.spell.w, BTN.spell.h, 16); ctx.clip(); ctx.fillStyle = 'rgba(74,44,90,0.45)'; const f = Math.max(0, game.spellT / game.spellMax()); ctx.fillRect(BTN.spell.x, BTN.spell.y, BTN.spell.w, BTN.spell.h * f); ctx.restore(); text(Math.ceil(game.spellT) + 's', BTN.spell.x + 28, BTN.spell.y + 43, 11, '#fff'); } else text('Starfall', BTN.spell.x + 28, BTN.spell.y + 43, 10.5, '#fff', 'center', 800);
  const adok = game.adLeft > 0 && game.state === 'play';
  button(BTN.ad, '', null, adok, 'green'); icon('tv', BTN.ad.x + 31, BTN.ad.y + 22, 28); text(adok ? 'Free hero' : 'Used', BTN.ad.x + 31, BTN.ad.y + 43, 10.5, '#fff', 'center', 800);
  button(BTN.speed, 'x' + speed, null, true, 'blue');
}

/* --------- Mode Merge (voies verticales) --------- */
const CL = (function () {
  const COLS = MTc.CFG.COLS, ROWS = MTc.CFG.ROWS, CW = MTc.CFG.CELL_W, LANE_Y = 64, WALL_Y = 372, BOARD_Y = 408, CH = 54, LH = MTc.CFG.LANE_H;
  const BTNm = { summon: BTN.summon, ad: { x: 176, y: 576, w: 62, h: 54 }, auto: { x: 244, y: 576, w: 56, h: 54 }, speed: BTN.speed };
  let G = new MTc.Game(1), tipW = 0;
  const cellCenter = (r, c) => ({ x: c * CW + CW / 2, y: BOARD_Y + r * CH + CH / 2 });
  function cellAt(p) { if (p.y < BOARD_Y || p.y > BOARD_Y + ROWS * CH) return null; const c = Math.floor(p.x / CW), r = Math.floor((p.y - BOARD_Y) / CH); return c >= 0 && c < COLS && r >= 0 && r < ROWS ? { r, c } : null; }
  function start(L) { G = new MTc.Game(null, L); tipW = 0; M.applyMeta(G, save); G.tier = L ? selTier : 0; G.hpMul = DIFFS[G.tier].hp * (L ? L.mul : 1); useBoost(G, L); G.won = false; G.stars = 0; G.picked = []; startAny(); }
  function mergePair() { const cells = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (G.board[r][c]) cells.push([r, c, G.board[r][c]]); for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) if (G.canMerge(cells[i][2], cells[j][2])) return [cells[i], cells[j]]; return null; }
  function drawScene() {
    const th = G.level ? G.level.theme : 'meadow', rk = th[1] === '_' ? th[0] : '', dim2 = { n: 0.55, e: 0.9, c: 0.45, v: 0.9 }[rk] || 1, halo = { n: '190,215,255', e: '255,214,150', v: '236,205,255' }[rk];
    bgFor(th, null, 'merge:' + th);
    // voies
    for (let c = 0; c < COLS; c++) { ctx.fillStyle = c % 2 ? 'rgba(255,255,255,' + 0.28 * dim2 + ')' : 'rgba(255,255,255,' + 0.14 * dim2 + ')'; ctx.fillRect(c * CW, LANE_Y, CW, WALL_Y - LANE_Y); }
    ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; for (let c = 1; c < COLS; c++) { ctx.beginPath(); ctx.moveTo(c * CW, LANE_Y); ctx.lineTo(c * CW, WALL_Y); ctx.stroke(); } ctx.setLineDash([]);
    // ennemis
    const es = G.enemies.slice().sort((a, b) => a.y - b.y);
    for (const e of es) { if (e.y < -2) continue; const K = MTc.CFG.KINDS[e.kind], x = e.col * CW + CW / 2, y = LANE_Y + e.y, sz = Math.min(e.boss ? 92 : 66, K.size * 1.05), hop = Math.abs(Math.sin((now * 6) + e.id)) * 4;
      shadow(x, y + sz * 0.2, sz * 0.3); ctx.save(); ctx.translate(x, y - sz * 0.3 - hop); if (halo) glow(halo, sz * 0.72); ctx.rotate(Math.sin(now * 6 + e.id) * 0.07); monBody(e, sz); ctx.restore();
      if (e.hp < e.maxhp || e.boss) { const bw = e.boss ? 56 : 30; bar(x - bw / 2, y - sz * 0.85 - hop, bw, e.boss ? 8 : 5, e.hp / e.maxhp, e.boss ? '#e8336f' : '#37a935'); } }
    // mur
    { const wi = A.castle('wallseg', save.castle); if (wi) { const ww = CW - 2, wh = ww * wi.height / wi.width; for (let c = 0; c < COLS; c++) { ctx.save(); ctx.drawImage(G.leakT > 0 ? A.flash(wi, '#ff4a3a') : wi, c * CW + 1, WALL_Y + 22 - wh, ww, wh); ctx.restore(); } } }
    fxMerge();
    // plateau
    ctx.fillStyle = 'rgba(30,14,8,0.4)'; ctx.fillRect(0, BOARD_Y - 6, W, ROWS * CH + 8);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const p = cellCenter(r, c), ho = drag && drag.over && drag.over.r === r && drag.over.c === c;
      { const ci = A.ext('cell'); if (ho) { rr(p.x - 34, p.y - 27, 68, 54, 16); ctx.fillStyle = '#ffd84a'; ctx.fill(); } if (ci) ctx.drawImage(ci, p.x - 31, p.y - 23, 62, 62 * ci.height / ci.width); }
    }
    const hint = (!save.tut) ? mergePair() : null;
    if (hint) for (const h of hint) { const p = cellCenter(h[0], h[1]); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(now * 6); rr(p.x - 33, p.y - 26, 66, 53, 15); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd84d'; ctx.stroke(); ctx.globalAlpha = 1; }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const u = G.board[r][c]; if (!u || (drag && drag.r === r && drag.c === c)) continue; const p = cellCenter(r, c); drawDefender(u, p.x, p.y + 17, 0, 52); }
    if (drag && G.board[drag.r][drag.c]) drawDefender(G.board[drag.r][drag.c], drag.x, drag.y + 14, 14, 62);
    // HUD
    panel(-6, -10, W + 12, 70, { r: 18, flat: true });
    icon('heart', 22, 22, 22); const fr = Math.max(0, G.wall / G.wallMax); bar(38, 15, 128, 14, fr, fr > 0.4 ? '#d93a26' : '#a82424'); text(G.wall + '/' + G.wallMax, 102, 22.5, 10.5, '#fff', 'center', 800);
    dark(G.level ? G.level.name : 'Merge Rush', 38, 44, 12, 'left', 700);
    pill(178, 10, 124, 26, '#f7e9c8'); text('{coin} ' + Math.floor(G.gold), 240, 23.5, 16, '#9a5d06', 'center', 800, null);
    dark('Wave ' + G.wave + (G.level ? ' / ' + G.level.waves : '') , 240, 48, 12, 'center', 800, '#8a2410');
    button(R.pause, '', null, true, 'purple'); ctx.fillStyle = '#fff'; rr(324, 16, 6, 18, 2); ctx.fill(); rr(334, 16, 6, 18, 2); ctx.fill();
    bonusChip(G);
    // boutons
    const cost = G.summonCost(), full = G.emptyCells().length === 0; summonBtn(G, G.gold, cost, full);
    const adok = G.adLeft > 0 && G.state === 'play'; button(BTNm.ad, '', null, adok, 'green'); icon('tv', BTNm.ad.x + 31, BTNm.ad.y + 22, 28); text(adok ? 'Free hero' : 'Used', BTNm.ad.x + 31, BTNm.ad.y + 43, 10.5, '#fff', 'center', 800);
    { const can = G.state === 'play' && !!mergePair(), a = BTNm.auto; if (save.tut) { button(a, 'Auto', null, can, save.vip ? 'green' : 'orange'); if (!save.vip) icon('tv', a.x + a.w - 6, a.y + 5, 16); } }
    button(BTNm.speed, 'x' + speed, null, true, 'blue');
    if (G.combo >= 3 && G.time - G.lastMerge < 2.5) text('COMBO x' + G.combo, W / 2, 392, 22 + Math.min(8, G.combo), '#ffd84d', 'center', 800);
    if (!save.tut && G.state === 'play') { hintPill(hint ? 'Drag two matching friends together!' : (G.emptyCells().length === ROWS * COLS ? 'Tap Summon to call a friend!' : 'Summon one more friend!'), 84); }
    if (G.state === 'choose') drawChoose(G);
    if (G.state === 'over') drawOver(G, true);
  }
  function fxMerge() {
    for (const f of G.fx) { const k = f.t / f.life; if (f.k === 'shot' && !f._snd) { f._snd = 1; AUDIO.play('shot_' + f.type); }
      if (f.k === 'shot') { const T = PF.DEF[f.type], p = cellCenter(f.r, f.c), tx = f.tc * CW + CW / 2, ty = LANE_Y + f.y, e = Math.min(1, k * 2); const x = p.x + (tx - p.x) * e, y = p.y + (ty - p.y) * e; drawShot(f.type, p.x, p.y, x, y, f.lvl, 1 - k * 0.5);  if (e >= 1 && !f._hit) { f._hit = 1; hitFx(f.type, tx, ty); } }
      else if (f.k === 'merge') { const p = cellCenter(f.r, f.c); ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 5 * (1 - k); ctx.beginPath(); ctx.arc(p.x, p.y, 16 + k * 34, 0, TAU); ctx.stroke(); ctx.restore(); if (f.t < 0.03) burst(p.x, p.y, 14, ['#ffd84d', '#ff7eb6', '#8fd8ff', '#fff'], 110, 0.7, 3.4); }
      else if (f.k === 'pop') { const x = f.c * CW + CW / 2, y = LANE_Y + f.y; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 10, 8 + k * 20, 0, TAU); ctx.stroke(); ctx.restore(); if (f.t < 0.03) { burst(x, y - 10, 6, ['#fff', '#ffe27a', '#ff9ac8'], 80, 0.5, 3); AUDIO.play('kill'); } }
      else if (f.k === 'coin') { const p = cellCenter(f.r, f.c); ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * k); text('+' + f.v + ' {coin}', p.x, p.y - 24 - k * 24, 14, '#ffd84d', 'center', 800); ctx.restore(); }
      else if (f.k === 'hex') { const p = cellCenter(f.tr, f.tc); powFx(k, f.c * CW + CW / 2, LANE_Y + f.y - 14, p.x, p.y); }
      else if (f.k === 'ward') powFx(k, f.c * CW + CW / 2, LANE_Y + f.y - 14, 0, 0, true);
      else if (f.k === 'combo') { const p = cellCenter(f.r, f.c); ctx.save(); ctx.globalAlpha = 1 - k; text('+' + f.b + ' {coin}', p.x, p.y - 26 - k * 30, 15, '#ffd84d', 'center', 800); ctx.restore(); }
    }
  }
  function update(dt) {
    if (ad) return;
    if (tipW !== G.wave && G.state === 'play') {                               // première rencontre d'un monstre des chapitres 2 à 5 : son conseil
      tipW = G.wave; const k = G.level && G.level.pool && G.spawnQ.find(q => !save.seen[q] && PF.TIPS[q] && NEWM.has(q)); if (k) { save.seen[k] = 1; persist(); banner = { s: PF.MON[k].name, sub: PF.TIPS[k], t: 3.6 }; }
    }
    for (let i = 0; i < speed; i++) {
      const before = G.fx.length; G.update(dt);
      const L = G.level;
      if (L && !G.won && G.state !== 'over' && (G.wave > L.waves || (G.state === 'choose' && G.wave >= L.waves))) { const r = G.wall / G.wallMax; G.won = true; G.stars = r >= 0.8 ? 3 : r >= 0.4 ? 2 : 1; G.state = 'over'; AUDIO.play('win'); break; }
      if (G.state === 'over' && !G.won) AUDIO.play('lose');
    }
  }
  function down(p, e) {
    if (G.state === 'over') { overTap(p, G, true); return; }
    if (G.state === 'choose') { chooseTap(p, G); return; }
    if (inRect(p, R.pause)) { paused = true; return; }
    if (inRect(p, R.bon) && (G.picked || []).length) { bonView = true; paused = true; return; }
    if (inRect(p, BTNm.summon)) { if (G.summon()) { buzz(10); AUDIO.play('summon'); } else if (!G.emptyCells().length && G.gold >= G.summonCost()) toast('Board full! Drag a hero onto the button to recycle it'); else if (G.gold < G.summonCost()) toast('Not enough coins'); return; }
    if (inRect(p, BTNm.ad)) { if (G.adLeft > 0) startAd('champion'); return; }
    if (save.tut && inRect(p, BTNm.auto)) { if (!mergePair()) toast('No pair to merge'); else if (save.vip) grantAd('automerge'); else startAd('automerge'); return; }
    if (inRect(p, BTNm.speed)) { speed = speed === 1 ? 2 : 1; save.set.fast = speed === 2; persist(); return; }
    const cell = cellAt(p);
    if (cell && G.board[cell.r][cell.c]) { drag = { r: cell.r, c: cell.c, x: p.x, y: p.y, over: null }; try { cv.setPointerCapture(e.pointerId); } catch (err) {} }
  }
  function move(p) { if (drag) { drag.x = p.x; drag.y = p.y; drag.over = cellAt(p); } }
  function up() {
    if (!drag) return; if (inRect(drag, BTNm.summon) && G.sell(drag.r, drag.c)) { buzz(15); AUDIO.play('coin'); drag = null; return; } const t = cellAt(drag);
    if (t) { const res = G.move(drag.r, drag.c, t.r, t.c); if (res === 'merge') { buzz(25); AUDIO.play('merge'); if (!save.tut) { save.tut = true; persist(); } } }
    drag = null;
  }
  return { start, drawScene, update, down, move, up, get game() { return G; } };
})();

/* ============================================================
   FENÊTRES : choix de bénédiction, fin de partie, pause, pub
   ============================================================ */
function drawChoose(G) {
  dim(0.55, W, H); text('Wave ' + G.wave + ' cleared!', W / 2, 62, 26, '#fff', 'center', 800); text('Pick a blessing', W / 2, 94, 15, '#ffe27a', 'center', 700);
  G.choices.forEach((b, i) => { const r = cardRect(i); panel(r.x, r.y, r.w, r.h); dark(b.name, r.x + r.w / 2, r.y + 34, 22, 'center', 800, '#8a2410'); wrap(b.desc, r.x + r.w / 2, r.y + 70, r.w - 56, 14, 17, INK); });
  if (!G.rerolled) button(R.reroll, 'Show other blessings', null, true, 'green');
}
function chooseTap(p, G) {
  if (!G.rerolled && inRect(p, R.reroll)) { startAd('reroll'); return; }
  G.choices.forEach((b, i) => { if (inRect(p, cardRect(i))) { G.choose(i); buzz(15); AUDIO.play('click'); } });
}
/* Compteur de gemmes qui défile au lieu de sauter */
let shownG = null;
const gemsV = () => Math.round(shownG == null ? save.gems : shownG);
const popK = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);        // apparition avec léger rebond
let overT = 0, starSnd = 0;
function starsPop(n) { for (let i = 0; i < 3; i++) { const k = i < n ? popK((overT - 0.35 - i * 0.32) / 0.3) : 1, x = W / 2 + (i - 1) * 50, y = 156 - (i === 1 ? 5 : 0); icon('star_off', x, y, 40); if (i < n && k > 0) { icon('star', x, y, 40 * k); if (starSnd <= i) { starSnd = i + 1; AUDIO.play('coin'); buzz(12); burst(x, y, 10, ['#ffd84d', '#fff'], 100, 0.5, 3); } } } }
/* Bandeau de progression en fin de partie : niveau du joueur puis héros qui montent */
function drawProg(G) {
  const P = G._prog; if (!P) return; const now2 = M.plInfo(save.xp), k = Math.min(1, Math.max(0, (overT - 0.6) / 0.9)), up = P.lv.to > P.lv.from, half = up && k < 0.5;
  const lvl = half ? P.lv.from : P.lv.to, fr = !up ? P.p0.frac + (now2.frac - P.p0.frac) * k : half ? P.p0.frac + (1 - P.p0.frac) * k * 2 : now2.frac * (k - 0.5) * 2;
  dark('Level ' + lvl, 58, 354, 12, 'left', 800, '#8a2410'); bar(116, 347, 130, 12, fr, '#7a4ce0'); dark('+' + P.dx + ' XP', 302, 354, 12, 'right', 800);
  const m = P.mu[0], msg = up && k >= 0.5 ? 'Level up! +' + P.lv.gems + ' {gem}' : m ? tr(PF.DEF[m.id].name) + ' : ' + tr('Mastery ' + m.lvl) : ''; if (msg) dark(msg, W / 2, 375, 12.5, 'center', 800, '#2f7d22');
}
function drawOver(G, merge) {
  const won = merge ? G.won : G.state === 'win'; dim(0.6, W, H); panel(24, 56, 312, 506);
  const lvl = G.level;
  if (won) { text('Victory!', W / 2, 98, 36, '#ffd84d', 'center', 800); starsPop(G.stars); dark((lvl ? lvl.name : '') + (G.tier ? ' - ' + DIFFS[G.tier].n : ''), W / 2, 204, 14, 'center', 700); }
  else { icon('heart', W / 2, 102, 56); text(merge ? 'The wall fell!' : 'The gate fell!', W / 2, 160, 26, '#fff', 'center', 800); const ob = G._ob || 0; dark(lvl && lvl.waves ? 'Wave ' + G.wave + ' of ' + lvl.waves : (ob && G.wave > ob) ? 'New record: wave ' + G.wave + '!' : ob ? 'Wave ' + G.wave + ' (record: ' + ob + ')' : 'Wave ' + G.wave + ' reached', W / 2, 200, 17, 'center', 800, '#8a2410'); }
  dark(G.kills + ' monsters defeated - ' + G.merges + ' merges', W / 2, 232, 12, 'center', 600);
  const gain = G._paid || 0, gv = Math.round(gain * Math.min(1, Math.max(0, (overT - 0.2) / 0.8))); drawProg(G);
  panel(56, 252, 248, 86, { fill: '#f2d98f', edge: '#2a1810' });
  if (gain > 0 || !G._cleared) text('+' + gv + ' {gem} Gems', W / 2, 284, 26, '#fff', 'center', 800); else dark('Level already cleared', W / 2, 284, 16, 'center', 800);
  dark(G._doubled ? 'Doubled thanks to the ad!' : (gain === 0 && G._cleared ? 'No reward - try a harder tier!' : (save.vip ? 'Plush Pass +50% included' : 'Total: ' + Math.floor(save.gems) + ' Gems')), W / 2, 318, 11.5, 'center', 600);
  const nextOK = won && lvl && SL().find(l => l.id === lvl.id + 1);
  if (nextOK) button(R.next, 'Next level', null, true, 'green');
  else if (!won && !G.revived && !G._doubled) button(R.revive, 'Keep going', 'Gate healed - monsters cleared', true, 'green');
  else if (!won && lvl && (G.revived || G._doubled)) button(R.revive, 'Retry stronger', 'Ad: +30% damage, +40 coins', true, 'green');
  if (!G._doubled && gain > 0) button(R.dbl, 'Double the Gems', '+' + gain + ' {gem}', true, 'yellow');
  button(R.retry, 'Retry', null, true, 'pink'); const up = !won && canUp(); button(R.home, up ? 'Upgrades' : (lvl && !lvl.daily && !lvl.infinite) ? 'Map' : 'Menu', null, true, up ? 'orange' : 'purple'); if (up) redDot(R.home.x + R.home.w - 4, R.home.y + 4);
}
const NEWM = new Set(['quill', 'lumoth', 'beetle', 'owl', 'cinder', 'magboar', 'emdragon', 'frostwolf', 'crystal', 'marshal', 'shade', 'hexer', 'voidking']);
const canUp = () => M.UPGRADES.some(u => { const l = save.ups[u.id] || 0; return l < M.upMax(save, u) && save.gems >= M.upCost(u, l); });
function redDot(x, y) { ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
let upsBack = 'menu';
function overTap(p, G, merge) {
  const won = merge ? G.won : G.state === 'win', lvl = G.level;
  const starter = (lvl && !lvl.daily && !lvl.infinite) ? () => { storyMode = merge ? 'merge' : 'td'; selLevel = lvl.id - 1; scene = 'story'; } : () => { scene = 'menu'; };
  if (!won && !G.revived && !G._doubled && inRect(p, R.revive)) { startAd('revive'); return; }
  if (!won && lvl && (G.revived || G._doubled) && inRect(p, R.revive)) { startAd('boost'); return; }
  if (!G._doubled && (G._paid || 0) > 0 && inRect(p, R.dbl)) { startAd('double'); return; }
  const nx = won && lvl && SL().find(l => l.id === lvl.id + 1);
  if (nx && inRect(p, R.next)) { selLevel = nx.id - 1; selTier = 0; merge ? (CL.start(nx), scene = 'classic') : newGame(nx); return; }
  if (inRect(p, R.retry)) { merge ? (CL.start(lvl), scene = 'classic') : newGame(lvl); return; }
  if (inRect(p, R.home)) { const up = !won && canUp(); starter(); if (up) { upsBack = scene; scene = 'ups'; } }
}
function drawPause() {
  dim(0.55, W, H); panel(40, 130, 280, 330); text('Paused', W / 2, 166, 28, '#fff', 'center', 800);
  button(PM.cont, 'Resume', null, true, 'green');
  [['sfx', 'sound'], ['mus', 'note'], ['vib', 'vib']].forEach(([k, ic]) => { const r = PM[k], on = save.set[k]; button(r, '', null, on, 'blue'); ctx.globalAlpha = on ? 1 : 0.45; icon(ic, r.x + r.w / 2, r.y + r.h / 2, 30); ctx.globalAlpha = 1; if (!on) { ctx.strokeStyle = '#f0504f'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(r.x + 18, r.y + r.h - 12); ctx.lineTo(r.x + r.w - 18, r.y + 12); ctx.stroke(); } });
  button(PM.redo, 'Restart', null, true, 'orange'); button(PM.quit, 'Quit', null, true, 'red');
}
/* Quitter ou recommencer verse les gemmes déjà gagnées, comme une défaite (à partir de la vague 3). */
function leaveRun() {
  const G = curG(), g0 = save.gems; if ((G.state === 'play' || G.state === 'choose') && !settled && G.wave >= 3) { settled = true; settle(); const d = save.gems - g0; if (d > 0) toast('+' + d + ' {gem} Gems!'); }
  clearRun();
}
/* ---------- Reprise d'une partie interrompue (appel, appli fermée par le téléphone...) ----------
   Une photo de la partie est gardée au début de chaque vague ; on repart du début de cette vague. */
const RUNKEY = 'plushfort_run';
function clearRun() { try { localStorage.removeItem(RUNKEY); } catch (e) {} }
function snapRun() {
  const G = curG(), cl = scene === 'classic', L = G.level; if (G.wave < 2 || G.state !== 'play') return;
  const units = []; if (cl) G.board.forEach((row, r) => row.forEach((u, c) => u && units.push([r, c, u.type, u.lvl]))); else G.units.forEach((u, i) => u && units.push([i, 0, u.type, u.lvl, u.tgt]));
  const o = { cl, id: L ? L.id : 0, day: L && L.daily ? L.day : null, tier: G.tier || 0, mapIdx: G.mapIdx, units, picked: G.picked || [], mods: G.mods };
  for (const k of ['wave', 'gold', 'wall', 'wallMax', 'summons', 'merges', 'kills', 'adMax', 'revived', '_boosted', '_paid', '_doubled', '_counted', '_cleared', '_old', '_ob', '_qd', '_qRun', 'mt', '_mtd', '_xp']) if (G[k] !== undefined) o[k] = G[k];
  try { localStorage.setItem(RUNKEY, JSON.stringify(o)); } catch (e) {}
}
let resume = null;
function loadRun() {
  try {
    const o = JSON.parse(localStorage.getItem(RUNKEY)); if (!o || !(o.wave >= 2) || !Array.isArray(o.units) || !o.mods) return null;
    if (o.day && o.day !== localDay()) return null;
    o.L = o.day ? TD.dailyLevel(o.day) : o.cl ? MLEVELS.find(l => l.id === o.id) : o.id ? LEVELS.find(l => l.id === o.id) : INFINITE;
    return o.L ? o : null;
  } catch (e) { return null; }
}
function resumeRun(o) {
  resume = null; selTier = o.tier; const b = save.boost; save.boost = false;
  if (o.cl) { storyMode = 'merge'; CL.start(o.L); scene = 'classic'; } else { storyMode = 'td'; newGame(o.L, o.mapIdx); }
  save.boost = b; const G = curG();
  for (const k of Object.keys(o)) if (!['cl', 'id', 'day', 'tier', 'mapIdx', 'units', 'L', 'wave'].includes(k)) G[k] = o[k];
  const ok = u => PF.DEF[u[2]] && u[3] >= 1 && u[3] <= 8, mk = u => ({ id: G.nextId++, type: u[2], lvl: u[3], cd: 0.3, kick: 0, ang: 0, tgt: u[4] });
  if (o.cl) { G.board.forEach(r => r.fill(null)); o.units.filter(ok).forEach(u => { if (G.board[u[0]]) G.board[u[0]][u[1]] = mk(u); }); } else { G.units.fill(null); o.units.filter(ok).forEach(u => { if (u[0] < G.units.length) G.units[u[0]] = mk(u); }); G.nextQ = null; G.events.length = 0; }
  G.wave = o.wave - 1; G.startWave(); paused = true;
}
const RS = { yes: { x: 60, y: 330, w: 240, h: 52 }, no: { x: 100, y: 394, w: 160, h: 38 } };
function drawResume() {
  dim(0.65, W, H); panel(34, 190, 292, 262); text('Game in progress', W / 2, 226, 24, '#fff', 'center', 800);
  dark(resume.L.name, W / 2, 264, 16, 'center', 800, '#8a2410'); dark('Wave ' + resume.wave + (resume.L.waves ? ' of ' + resume.L.waves : ' reached'), W / 2, 292, 14, 'center', 700);
  button(RS.yes, 'Resume', null, true, 'green'); button(RS.no, 'Give up', null, true, 'gray');
}
function tapPause(p) {
  if (bonView) { bonView = false; paused = false; return; }
  const G = curG();
  if (inRect(p, PM.cont)) paused = false;
  else if (inRect(p, PM.sfx)) { save.set.sfx = !save.set.sfx; AUDIO.setSfx(save.set.sfx); persist(); }
  else if (inRect(p, PM.mus)) { save.set.mus = !save.set.mus; AUDIO.setMusic(save.set.mus); persist(); }
  else if (inRect(p, PM.vib)) { save.set.vib = !save.set.vib; persist(); }
  else if (inRect(p, PM.redo)) { leaveRun(); paused = false; if (scene === 'classic') { CL.start(G.level); } else newGame(G.level); }
  else if (inRect(p, PM.quit)) { leaveRun(); paused = false; const wasMerge = scene === 'classic'; if (G.level && !G.level.daily && !G.level.infinite) { storyMode = wasMerge ? 'merge' : 'td'; selLevel = G.level.id - 1; scene = 'story'; } else scene = 'menu'; }
}
let curGameWasMerge = false;
function drawAd() {
  dim(0.75, W, H); panel(40, 220, 280, 190);
  if (ad.pending) { dark('Loading your ad...', W / 2, 300, 20, 'center', 800); return; }
  dark('Ad playing...', W / 2, 262, 22, 'center', 800, '#8a2410'); dark('Your reward is coming up!', W / 2, 292, 14, 'center', 600);
  bar(70, 322, 220, 18, 1 - ad.t / ad.max, '#37a935'); dark(Math.max(0, Math.ceil(ad.t)) + 's', W / 2, 366, 18, 'center', 800);
}
function drawBanner() {
  if (!banner || curG().state !== 'play') return; const a = Math.min(1, banner.t * 2, 1); ctx.save(); ctx.globalAlpha = a;
  panel(30, 90, 300, banner.sub ? 70 : 48, { r: 16 }); dark(banner.s, W / 2, banner.sub ? 112 : 114, 17, 'center', 800, '#8a2410'); if (banner.sub) wrap(banner.sub, W / 2, 138, 270, 12, 14, INK); ctx.restore();
}
function drawToasts(dt) {
  toasts.forEach((t, i) => { t.t -= dt; const a = Math.min(1, t.t * 2); ctx.save(); ctx.globalAlpha = a; const w = Math.max(160, UI.tw(t.s, 14) + 40); panel(W / 2 - w / 2, 560 - i * 44 - 36, w, 38, { r: 18, flat: true }); dark(t.s, W / 2, 560 - i * 44 - 17, 14, 'center', 800); ctx.restore(); });
  while (toasts.length && toasts[0].t <= 0) toasts.shift();
}

/* ============================================================
   MENUS
   ============================================================ */
function bgKey(shift, name) {
  const im = A.ext(name || 'bg_menu'); if (!im) return false;
  ctx.drawImage(im, 0, -shift, W, H);
  if (shift > 0) { const sh = im.height * 0.04; ctx.drawImage(im, 0, im.height - sh, im.width, sh, 0, H - shift - 1, W, shift + 1); }
  return true;
}
function bgMenu(variant) {
  const th = variant || 'meadow'; bgFor(th, null, 'menu:' + th); ctx.fillStyle = 'rgba(20,10,30,0.22)'; ctx.fillRect(0, 0, W, H);
  // petits bonhommes qui sautillent en bas
}
function drawLogo(cx, cy, s) {
  const im = A.ext('logo'); if (!im) return; const w = 300 * s, h = im.height * w / im.width; ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h);
}
let walkers = null, walkT = 0;
function drawMenu() {
  const key = bgKey(0); if (!key) bgMenu('meadow');
  // personnages décoratifs
  const crew = ['bunny', 'kitty', 'pup', 'fox', 'penguin', 'panda', 'raccoon'];
  if (key) { // héros aléatoires qui se promènent dans le décor
    const ids = Object.keys(PF.DEF), lvls = [1, 3, 5, 7];
    // jamais deux fois la même classe à l'écran, ni deux fois le même niveau côte à côte
    const pick = (x0, list, last) => { const used = new Set(list.map(u => u.type)); if (last) used.add(last.type); const free = ids.filter(t => !used.has(t)); const type = free[(Math.random() * free.length) | 0]; const near = list.reduce((a, u) => (!a || u.x < a.x) ? u : a, null); const ok = lvls.filter(l => !near || l !== near.lvl); return { type, lvl: ok[(Math.random() * ok.length) | 0], x: x0, y: 297 + Math.random() * 5, sp: 22, id: (Math.random() * 90) | 0, nobadge: true, kick: 0 }; };
    if (!walkers) { walkers = []; for (let k = 0; k < 5; k++) walkers.push(pick(-30 + k * 78, walkers, null)); }
    const dtw = Math.min(0.1, Math.max(0, now - walkT)); walkT = now;
    walkers.forEach((u, k) => { u.x += u.sp * dtw; if (u.x > W + 45) { const old = walkers.splice(k, 1)[0]; walkers.splice(k, 0, pick(-45, walkers, old)); } });
    walkers.slice().sort((a, b) => a.y - b.y).forEach(u => drawDefender(u, u.x, u.y - Math.abs(Math.sin(now * 5 + u.id)) * 4, 0, 44));
  } else crew.forEach((id, i) => { const x = 36 + i * 58, y = 296 - Math.abs(Math.sin(now * 2.2 + i)) * 8; drawDefender({ type: id, lvl: 1 + (i % 4) * 2, id: i, kick: 0 }, x, y + (i % 2) * 4, 0, 52); });
  if (key) { drawLogo(W / 2, 96, 1.0); pill(76, 150, 208, 26, '#f7e9c8'); dark('Merge · Defend · Conquer', W / 2, 163.5, 14, 'center', 800); } else { drawLogo(W / 2, 128, 1.05); text('Merge · Defend · Conquer', W / 2, 218, 16, '#f7e9c8', 'center', 800); }
  // gems
  { const pi = M.plInfo(save.xp); pill(192, 12, 68, 30, '#f7e9c8'); dark('Lv. ' + pi.lvl, 226, 22.5, 12, 'center', 800, '#5a2fb0'); bar(202, 30, 48, 7, pi.frac, '#7a4ce0'); if (newCastle()) redDot(256, 14); }
  pill(266, 12, 88, 30, '#f7e9c8'); text('{gem} ' + gemsV(), 310, 27.5, 15, '#1456a0', 'center', 800, null);
  button(R.gear, '', null, true, 'purple'); icon('gear', 28, 28, 30);
  button(R.quests, '', null, true, 'green'); icon('check', 74, 28, 26); if (M.questBadge(save, localDay())) { ctx.beginPath(); ctx.arc(90, 14, 6, 0, TAU); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  button(R.ach, '', null, true, 'yellow'); icon('trophy', 120, 28, 28); if (M.achBadge(save)) { ctx.beginPath(); ctx.arc(136, 14, 6, 0, TAU); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  button(R.chal, '', null, true, 'orange'); icon('bolt', 166, 28, 26); if (save.chal.last !== localDay()) { ctx.beginPath(); ctx.arc(182, 14, 6, 0, TAU); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
  button(R.adv, 'Adventure', 'Tower defense + merge', true, 'pink');
  const rushOK = (save.mprog[1] || 0) > 0 || true;
  button(R.rush, 'Merge Rush', 'Lanes, levels & story', rushOK, 'green');
  const infOK = save.infOpen || (save.prog[1] || 0) > 0;
  button(R.inf, infOK ? 'Endless Fluff' : 'Endless Fluff - locked', infOK ? (save.bestTd ? 'Best wave ' + save.bestTd : 'How far can you go?') : 'Clear Adventure level 1', infOK, 'purple');
  // cadeau quotidien
  const d = M.dailyStatus(save, localDay());
  panel(R.daily.x, R.daily.y, R.daily.w, R.daily.h, { r: 16, fill: d.can ? '#f2d98f' : '#d9cdb4', edge: d.can ? '#ffbf2e' : '#cbb8e6' });
  icon('gift', 58, R.daily.y + 28, 34);
  if (d.can) { dark('Daily gift - day ' + d.streak, 82, R.daily.y + 20, 14, 'left', 800, '#8a2410'); dark('Tap to claim +' + d.reward + ' Gems!', 82, R.daily.y + 40, 13, 'left', 700); const sc = 1 + Math.sin(now * 5) * 0.04; ctx.save(); ctx.translate(300, R.daily.y + 28); ctx.scale(sc, sc); icon('gem', 0, 0, 30); ctx.restore(); }
  else { dark('Daily gift claimed', 82, R.daily.y + 22, 14, 'left', 800); dark('Come back tomorrow! Streak: ' + save.daily.streak + '/7', 82, R.daily.y + 42, 12, 'left', 600); }
  button(R.heroes, 'Heroes', null, true, 'blue'); if (newSkin()) redDot(R.heroes.x + R.heroes.w - 6, R.heroes.y + 4);
  button(R.ups, 'Power-ups', null, true, 'orange'); if (canUp()) redDot(R.ups.x + R.ups.w - 6, R.ups.y + 4); button(R.shop, 'Shop', null, true, 'yellow');
  button(R.wheel, 'Wheel', null, true, 'pink'); const sp = M.spinStatus(save, localDay()); if (sp.free) { ctx.beginPath(); ctx.arc(346, 584, 7, 0, TAU); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  if (resume) drawResume(); else if (offer) drawOffer();
}
function drawOffer() {
  dim(0.7, W, H); panel(26, 130, 308, 400); icon('gift', W / 2, 180, 60); text('Starter Squad', W / 2, 236, 28, '#fff', 'center', 800);
  dark('One-time welcome offer!', W / 2, 270, 14, 'center', 800, '#8a2410');
  ['500 Gems', 'A level 2 champion at the start of every run', 'Extra cuddles'].slice(0, 2).forEach((l, i) => dark(l, W / 2, 308 + i * 30, 15, 'center', 700));
  const price = (window.MTPlatform && window.MTPlatform.price('starter')) || '$1.99';
  button(R.offerYes, 'Get it for ' + price, null, true, 'green'); button(R.offerNo, 'Maybe later', null, true, 'gray');
}
function tapOffer(p) {
  if (inRect(p, R.offerYes)) { offer = false; buyProduct(M.PRODUCTS[0]); } else if (inRect(p, R.offerNo)) offer = false;
}
function drawStory() {
  const chap = chapOf(selLevel); bgMenu(storyMode === 'merge' && !chap ? 'forest' : CHAPBG[chap]); panel(8, 8, 190, 40, { r: 16, flat: true }); text(storyMode === 'merge' ? 'Merge Rush' : 'Adventure', 103, 29, 20, '#fff', 'center', 800);
  pill(244, 14, 108, 28, '#f7e9c8'); text('{gem} ' + gemsV(), 298, 28.5, 15, '#1456a0', 'center', 800, null);
  const list = SL(), inCh = (l, i) => chapOf(i) === chap;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); list.forEach((l, i) => { if (!inCh(l, i)) return; const n = nodePos(i); i !== M.CH_START[chap] ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y); }); ctx.lineWidth = 14; ctx.strokeStyle = '#2a1810'; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = '#d9b985'; ctx.stroke(); ctx.restore();
  if (chap) hintPill(unlocked(M.CH_START[chap] + 1) ? CHAPN[chap] : 'Opens with ' + M.CH_STARS[chap] + ' stars or level ' + M.CH_START[chap], 300);
  if (chap) button(CHAPP, 'Chapter ' + chap, null, true, 'green');
  if (chap < M.CH_START.length - 1) button(CHAPB, 'Chapter ' + (chap + 2), null, true, 'purple');
  list.forEach((l, i) => {
    if (!inCh(l, i)) return;
    const n = nodePos(i), ok = unlocked(l.id), st = SP()[l.id] || 0, on = selLevel === i; const r = on ? 24 : 20;
    if (on) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 5, 0, TAU); ctx.fillStyle = '#ff3b6b'; ctx.fill(); } { const nim = A.ext(!ok ? 'node_locked' : st ? 'node_done' : (l.boss || l.miniboss) ? 'node_boss' : 'node_open'); if (nim) ctx.drawImage(nim, n.x - r - 3, n.y - r - 3, 2 * r + 6, 2 * r + 6); }
    if (ok) text(String(l.id), n.x, n.y + 1, 19, '#fff', 'center', 800); else icon('lock', n.x, n.y, 22);
    if (l.boss || l.miniboss) icon('crown', n.x + 19, n.y - 17, 18);
    if (st) for (let k = 0; k < 3; k++) icon(k < st ? 'star' : 'star_off', n.x - 12 + k * 12, n.y + 28, 13);
  });
  { const ck = storyMode === 'merge' ? 'm' : 't', c = M.chestInfo(save, ck); if (!c.done) { const s = c.ready ? 44 + Math.sin(now * 6) * 4 : 38; if (c.ready) { ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(CHR.x + 30, CHR.y + 24, 29 + Math.sin(now * 6) * 3, 0, TAU); ctx.fill(); ctx.restore(); } icon('chest', CHR.x + 30, CHR.y + 24, s); pill(CHR.x - 1, CHR.y + 48, 62, 20, c.ready ? '#ffd84d' : '#f7e9c8'); dark(c.ready ? 'Open!' : '{star} ' + c.stars + '/' + c.need, CHR.x + 30, CHR.y + 58.5, 11, 'center', 800); } }
  const L = list[selLevel], ok = unlocked(L.id);
  panel(10, 392, 340, 184, { r: 18 });
  dark(L.id + '. ' + L.name, W / 2, 414, 18, 'center', 800, '#8a2410'); wrap(L.story, W / 2, 440, 300, 12.5, 15, INK);
  dark(L.waves ? L.waves + ' waves' : '', 22, 504, 11, 'left', 700);
  { const t = selTier, clr = t === 0 ? (SP()[L.id] || 0) > 0 : dtOf(L) > t; dark((clr ? 'Replay' : 'Reward') + ' +' + Math.round((clr ? replayGems(L, t) : Math.round(L.reward * DIFFS[t].rw)) * (save.vip ? 1.5 : 1)) + ' {gem}', 338, 504, 12, 'right', 800, '#8a2410'); }
  text('Difficulty', 22, 522, 11, INK, 'left', 800, null);
  DIFFS.forEach((d, i) => { const r = tierRect(i), okT = tierOK(L, i), on = selTier === i; button(r, TIERNAMES[i], null, okT, on ? 'pink' : 'blue', { press: on }); if (!okT) { ctx.globalAlpha = 0.9; icon('lock', r.x + 46, r.y + 6, 13); ctx.globalAlpha = 1; } });
  button(R.lvBack, 'Back', null, true, 'purple'); button(R.lvPlay, ok ? 'Play!' : 'Locked', null, ok, 'green');
}
function drawUps() {
  bgMenu('autumn'); panel(8, 8, 190, 40, { r: 16, flat: true }); text('Upgrades', 103, 29, 20, '#fff', 'center', 800); pill(244, 14, 108, 28, '#f7e9c8'); text('{gem} ' + gemsV(), 298, 28.5, 15, '#1456a0', 'center', 800, null);
  text('New chapters unlock more Power Paws and Zoomies levels', W / 2, 64, 11.5, '#fff', 'center', 700);
  M.UPGRADES.forEach((u, i) => {
    const r = upRow(i), lvl = save.ups[u.id] || 0, top = M.upMax(save, u), maxed = lvl >= top, cost = M.upCost(u, lvl), can = !maxed && save.gems >= cost;
    panel(r.x, r.y, r.w, r.h, { r: 14, flat: true }); const ik = { wall: 'wall', purse: 'coin', dmg: 'paw', rate: 'bolt', disc: 'hat', luck: 'clover', champ: 'crown' }[u.id]; icon(ik, r.x + 30, r.y + 33, 38);
    dark(u.name, r.x + 58, r.y + 19, 14.5, 'left', 800, '#8a2410'); dark(lvl ? u.desc(lvl) : u.desc(1) + ' / lvl', r.x + 58, r.y + 38, 11, 'left', 600);
    for (let k = 0; k < top; k++) { ctx.beginPath(); ctx.arc(r.x + 62 + k * 11, r.y + 54, 3.6, 0, TAU); ctx.fillStyle = k < lvl ? (k < u.max ? '#e8336f' : '#7a4ce0') : '#bba98a'; ctx.fill(); }
    const b = upBuy(i); if (maxed) button(b, 'MAX', null, false, 'gray'); else button(b, '{gem} ' + cost, null, can, 'green');
  });
  button(R.back, 'Back', null, true, 'purple');
}
/* ---------- Héros : album, maîtrise, tenues ; Château : couleurs débloquées par le niveau du joueur ---------- */
const CHR = { x: 288, y: 62, w: 62, h: 70 };
let castSel = 0, heroTab = 0, heroSel = 'bunny', skinSel = 0, evoPop = null, slowT = 0;
const HT = [{ x: 12, y: 58, w: 164, h: 36 }, { x: 184, y: 58, w: 164, h: 36 }];
const heroCard = i => ({ x: 10 + (i % 3) * 115, y: 104 + Math.floor(i / 3) * 158, w: 110, h: 150 });
const skinCard = i => ({ x: 14 + i * 84, y: 412, w: 80, h: 104 });
const castCard = i => ({ x: 14 + (i % 3) * 113, y: 330 + Math.floor(i / 3) * 122, w: 106, h: 114 });
const HACT = { x: 60, y: 528, w: 240, h: 46 }, CASTN = ['Stone', 'Rose', 'Azure', 'Jade', 'Midnight', 'Gold'];
const known = id => !PF.DEF[id].rare || !!save.seen[id] || !!save.evo[id];
const isNew = (k, f) => f && !save.seen[k];                                   // pastille « nouveau » tant que l'écran n'a pas été ouvert
const SKEY = ['', 'a', 'b', 'c'], newSkinOf = id => [1, 2, 3].some(k => isNew('sk' + id + SKEY[k], M.masInfo(save, id).lvl >= M.SKINS[k].mas));
const newSkin = () => PF.DEF_IDS.some(newSkinOf), newCastle = () => M.CASTLES.some((l, k) => k > 0 && isNew('cast' + 'abcdef'[k], M.castleOwned(save, k)));
function sheetHead(title) { panel(8, 8, 190, 40, { r: 16, flat: true }); text(title, 103, 29, 20, '#fff', 'center', 800); pill(244, 14, 108, 28, '#f7e9c8'); text('{gem} ' + gemsV(), 298, 28.5, 15, '#1456a0', 'center', 800, null); }
function drawHeroes() {
  bgMenu('beach'); sheetHead('Collection'); ['Heroes', 'Castle'].forEach((n, i) => button(HT[i], n, null, true, heroTab === i ? 'pink' : 'blue', { press: heroTab === i }));
  if (heroTab === 0) PF.DEF_IDS.forEach((id, i) => {
    const r = heroCard(i), kn = known(id), mi = M.masInfo(save, id), rk = Math.max(1, save.evo[id] || 1), im = A.defender(id, rk * 2 - 1, save.skin[id]);
    panel(r.x, r.y, r.w, r.h, { r: 16, flat: true }); shadow(r.x + r.w / 2, r.y + 92, 30); sprite(kn ? im : A.silhouette(A.defender(id, 1, 0)), r.x + r.w / 2, r.y + 52 + Math.sin(now * 2.4 + i) * 1.5, 88);
    fit2(kn ? PF.DEF[id].name : '???', r.x + r.w / 2, r.y + 107, 12.5, r.w - 14);
    if (kn) { dark('Lv. ' + mi.lvl, r.x + 11, r.y + 125, 10.5, 'left', 800); bar(r.x + 11, r.y + 133, r.w - 22, 9, mi.frac, PF.DEF[id].color); for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(r.x + r.w - 46 + k * 11, r.y + 126, 3.6, 0, TAU); ctx.fillStyle = k < rk ? '#e8336f' : '#bba98a'; ctx.fill(); } } else dark('Rare', r.x + r.w / 2, r.y + 127, 11, 'center', 700);
    if (newSkinOf(id)) redDot(r.x + r.w - 10, r.y + 10);
  });
  else {
    const pi = M.plInfo(save.xp); panel(12, 104, 336, 216, { r: 16, flat: true });
    dark('Level ' + pi.lvl, 28, 124, 17, 'left', 800, '#8a2410'); bar(110, 117, 150, 14, pi.frac, '#7a4ce0'); dark(pi.cur + '/' + pi.need, 334, 124.5, 11.5, 'right', 700); dark('Next level: +' + M.lvlGems(pi.lvl + 1) + ' {gem}', W / 2, 146, 12, 'center', 700);
    const wi = A.castle('wallseg', castSel), gi = A.castle('gate1', castSel); if (wi) for (let k = 0; k < 4; k++) ctx.drawImage(wi, 26 + k * 77, 254, 77, 77 * wi.height / wi.width); if (gi) sprite(gi, W / 2, 226, 138);
    M.CASTLES.forEach((l, k) => { const r = castCard(k), ow = M.castleOwned(save, k), g = A.castle('gate1', k); panel(r.x, r.y, r.w, r.h, { r: 14, flat: true, fill: save.castle === k ? '#d6ecc0' : castSel === k ? '#ffe9a8' : '#f7e9c8' }); if (g) { ctx.globalAlpha = ow ? 1 : 0.45; sprite(g, r.x + r.w / 2, r.y + 42, 68); ctx.globalAlpha = 1; } dark(CASTN[k], r.x + r.w / 2, r.y + 86, 12, 'center', 800); dark(save.castle === k ? 'Equipped' : ow ? 'Tap to equip' : 'Level ' + l, r.x + r.w / 2, r.y + 101, 10, 'center', 700, ow ? '#2f7d22' : '#8a2410'); if (!ow) icon('lock', r.x + r.w - 16, r.y + 16, 18); });
  }
  button(R.back, 'Back', null, true, 'purple');
}
function tapHeroes(p) {
  if (inRect(p, R.back)) { scene = 'menu'; if (heroTab === 1) seeCastle(); return; }
  HT.forEach((r, i) => { if (inRect(p, r)) { if (heroTab === 1) seeCastle(); heroTab = i; castSel = save.castle; AUDIO.play('click'); } });
  if (heroTab === 0) PF.DEF_IDS.forEach((id, i) => { if (!inRect(p, heroCard(i)) || scene !== 'heroes') return; if (!known(id)) { toast('Rare hero: summon or merge to find it'); return; } heroSel = id; skinSel = save.skin[id] || 0; scene = 'hero'; AUDIO.play('click'); });
  else M.CASTLES.forEach((l, k) => { if (!inRect(p, castCard(k))) return; castSel = k; if (M.castleOwned(save, k)) { if (save.castle !== k) { save.castle = k; persist(); AUDIO.play('merge'); burst(W / 2, 220, 22, ['#ffd84d', '#fff', '#8fd8ff'], 130, 0.8, 4); track('castle_equip', { k }); } } else toast('Reach level ' + l + ' to unlock it'); });
}
function seeCastle() { M.CASTLES.forEach((l, k) => { if (k && M.castleOwned(save, k)) save.seen['cast' + 'abcdef'[k]] = 1; }); persist(); }
function drawHero() {
  const id = heroSel, T = PF.DEF[id], mi = M.masInfo(save, id), rk = Math.max(1, save.evo[id] || 1);
  bgMenu('beach'); sheetHead(T.short); panel(12, 58, 336, 344, { r: 18, flat: true });
  ctx.save(); ctx.beginPath(); rr(16, 62, 328, 150, 14); ctx.clip(); ctx.translate(W / 2, 140); for (let k = 0; k < 14; k++) { ctx.rotate(TAU / 14); ctx.fillStyle = T.color; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 240, now * 0.12, now * 0.12 + TAU / 28); ctx.fill(); } ctx.restore();
  drawDefender({ type: id, lvl: rk * 2 - 1, id: 1, kick: 0, nobadge: true, skin: skinSel }, W / 2, 204, 0, 136);
  dark(T.name, W / 2, 226, 17, 'center', 800, '#8a2410'); dark(T.desc, W / 2, 246, 11.5, 'center', 600);
  for (let k = 1; k <= 4; k++) { const x = 60 + (k - 1) * 80, im = A.defender(id, k * 2 - 1, skinSel), ok = k <= rk; sprite(ok ? im : A.silhouette(A.defender(id, k * 2 - 1, 0)), x, 290, 58); dark(ok ? PF.RANKS[k - 1] : '???', x, 328, 10.5, 'center', 700, ok ? INK : '#8a7a68'); if (k < 4) dark('›', x + 40, 290, 20, 'center', 800); }
  dark('Mastery ' + mi.lvl + (mi.lvl >= M.MAS_MAX ? ' MAX' : ''), 28, 350, 13, 'left', 800, '#8a2410'); dark('+' + (mi.lvl - 1) + '% damage', 332, 350, 12, 'right', 800, '#2f7d22'); bar(28, 361, 304, 13, mi.frac, T.color); dark(mi.lvl >= M.MAS_MAX ? 'Fully mastered!' : mi.cur + '/' + mi.need + ' - merge this hero to progress', W / 2, 388, 10.5, 'center', 600);
  for (let k = 0; k < 4; k++) { const r = skinCard(k), ow = M.skinOwned(save, id, k), eq = (save.skin[id] || 0) === k; panel(r.x, r.y, r.w, r.h, { r: 13, flat: true, fill: eq ? '#d6ecc0' : skinSel === k ? '#ffe9a8' : '#f7e9c8', edge: skinSel === k ? '#e8336f' : INK }); sprite(A.defender(id, rk * 2 - 1, k), r.x + r.w / 2, r.y + 40, 62); dark(k ? M.SKINS[k].n : 'Classic', r.x + r.w / 2, r.y + 80, 11.5, 'center', 800); dark(eq ? 'Equipped' : ow ? 'Unlocked' : 'Mastery ' + M.SKINS[k].mas, r.x + r.w / 2, r.y + 94, 9.5, 'center', 700, ow ? '#2f7d22' : '#8a2410'); if (!ow) icon('lock', r.x + r.w - 14, r.y + 14, 16); }
  const ow = M.skinOwned(save, id, skinSel), eq = (save.skin[id] || 0) === skinSel; if (ow) button(HACT, eq ? 'Equipped' : 'Equip', null, !eq, 'green'); else button(HACT, 'Unlock now', '{gem} ' + M.SKINS[skinSel].cost, save.gems >= M.SKINS[skinSel].cost, 'yellow');
  button(R.back, 'Back', null, true, 'purple');
}
function tapHero(p) {
  const id = heroSel; if (inRect(p, R.back)) { for (let k = 1; k < 4; k++) if (M.masInfo(save, id).lvl >= M.SKINS[k].mas) save.seen['sk' + id + SKEY[k]] = 1; persist(); scene = 'heroes'; return; }
  for (let k = 0; k < 4; k++) if (inRect(p, skinCard(k))) { skinSel = k; AUDIO.play('click'); return; }
  if (!inRect(p, HACT)) return;
  if (!M.skinOwned(save, id, skinSel)) { if (!M.skinBuy(save, id, skinSel)) { toast('Not enough Gems'); return; } track('skin_buy', { id, k: skinSel }); } else if ((save.skin[id] || 0) === skinSel) return;
  save.skin[id] = skinSel; persist(); AUDIO.play('merge'); buzz(25); burst(W / 2, 140, 30, ['#ffd84d', '#fff', PF.DEF[id].color], 150, 0.9, 4);
}
/* ---------- Première évolution d'un héros : la partie se fige un instant pour la montrer ---------- */
function checkEvo(list) { if (evoPop || !list) return; for (const u of list) { if (!u) continue; const r = PF.rankOf(u.lvl); if (r > (save.evo[u.type] || (PF.DEF[u.type].rare ? 0 : 1))) { save.evo[u.type] = r; persist(); if (r > 1) { evoPop = { type: u.type, lvl: u.lvl, r, t: 0 }; drag = null; AUDIO.play('win'); buzz(40); burst(W / 2, 290, 40, ['#ffd84d', '#fff', PF.DEF[u.type].color], 190, 1.1, 5); } return; } } }
function drawEvo() {
  const e = evoPop, k = popK(e.t / 0.35), a = Math.min(1, e.t * 5, (2.2 - e.t) * 4); ctx.save(); ctx.globalAlpha = Math.max(0, a); dim(0.72, W, H);
  ctx.save(); ctx.translate(W / 2, 290); ctx.rotate(now * 0.35); for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.fillStyle = PF.DEF[e.type].color; ctx.globalAlpha = 0.35 * Math.max(0, a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 210, 0, TAU / 24); ctx.fill(); } ctx.restore();
  const white = e.t < 0.45, im = A.defender(e.type, e.lvl - (white ? 2 : 0), save.skin[e.type]); sprite(im, W / 2, 285, 190 * Math.max(0.2, white ? 0.8 + e.t * 0.4 : k), white);
  text('Evolution!', W / 2, 150, 34, '#ffd84d', 'center', 800); text(PF.DEF[e.type].name, W / 2, 420, 24, '#fff', 'center', 800); text(PF.RANKS[e.r - 1], W / 2, 450, 17, '#ffe27a', 'center', 800); ctx.restore();
}
function drawShop() {
  bgMenu('castle'); panel(8, 8, 190, 40, { r: 16, flat: true }); text('Shop', 103, 29, 20, '#fff', 'center', 800); pill(244, 14, 108, 28, '#f7e9c8'); text('{gem} ' + gemsV(), 298, 28.5, 15, '#1456a0', 'center', 800, null);
  const P = window.MTPlatform;
  M.PRODUCTS.forEach((pr, i) => {
    const r = prodRect(i), done = (pr.vip && save.vip) || (pr.once && save[pr.id]);
    panel(r.x, r.y, r.w, r.h, { r: 16, fill: pr.vip ? '#f2d98f' : '#f7e9c8', edge: '#2a1810' });
    icon({ starter: 'gift', gems_s: 'gem', gems_l: 'chest', vip: 'crown' }[pr.id], r.x + 34, r.y + 38, 44);
    dark(pr.name, r.x + 66, r.y + 22, 16, 'left', 800, '#8a2410'); wrap(pr.desc, r.x + 66, r.y + 42, 162, 10.5, 12, INK, 'left');
    const price = (P && P.price(pr.id)) || pr.price; button(prodBuy(i), done ? 'Owned' : price, null, !done, 'green');
  });
  // tirelire
  const pg = save.piggy, can = pg >= M.PIGGY_MIN, r = R.piggy; r.y = 74 + M.PRODUCTS.length * 82;
  panel(16, r.y, 328, 76, { r: 16, fill: '#f2d6c0' }); icon('piggy', 50, r.y + 38, 46);
  dark('Piggy Bank', 82, r.y + 20, 16, 'left', 800, '#8a2410'); bar(82, r.y + 34, 160, 12, pg / M.PIGGY_CAP, '#ff7eb6'); dark(pg + ' / ' + M.PIGGY_CAP + ' Gems inside', 82, r.y + 58, 11, 'left', 700);
  button({ x: 252, y: r.y + 18, w: 84, h: 42 }, can ? ((P && P.price('piggy')) || M.PIGGY_PRICE) : 'Min ' + M.PIGGY_MIN, null, can, 'green');
  button(R.restore, 'Restore purchases', null, true, 'blue'); button(R.back, 'Back', null, true, 'purple');
  if (pay) { dim(0.7, W, H); panel(40, 250, 280, 190); dark(pay.name, W / 2, 290, 20, 'center', 800, '#8a2410'); dark('Simulated purchase (web version)', W / 2, 322, 12, 'center', 600); dark(pay.price, W / 2, 346, 17, 'center', 800); button(R.payOk, 'Buy', null, true, 'green'); button(R.payNo, 'Cancel', null, true, 'red'); }
}
const LANGB = [{ x: 50, y: 300, w: 260, h: 64, code: 'en', label: 'English' }, { x: 50, y: 384, w: 260, h: 64, code: 'fr', label: 'Français' }];
function drawLang() {
  if (!bgKey(0)) { ctx.fillStyle = '#8fd0ff'; ctx.fillRect(0, 0, W, H); } drawLogo(W / 2, 110, 1);
  panel(40, 196, 280, 80, { r: 18 }); dark('Choose your language', W / 2, 224, 19, 'center', 800); dark('Choisis ta langue', W / 2, 252, 16, 'center', 700, '#8a2410');
  LANGB.forEach(b => button(b, b.label, null, true, b.code === PFI18N.guess ? 'green' : 'blue'));
}
function tapLang(p) {
  for (const b of LANGB) if (inRect(p, b)) { PFI18N.set(b.code); AUDIO.play('click'); scene = langBack || 'menu'; langBack = null; return; }
}
let langBack = null;
function drawSettings() {
  bgMenu('shroom'); panel(8, 8, 190, 40, { r: 16, flat: true }); text('Settings', 103, 29, 20, '#fff', 'center', 800);
  const rows = [['Sound effects', 'sfx', 'sound'], ['Music', 'mus', 'note'], ['Vibration', 'vib', 'vib']];
  rows.forEach(([l, k, ic], i) => { const r = setRow(i); panel(r.x, r.y, r.w, r.h, { r: 14, flat: true }); icon(ic, r.x + 30, r.y + 26, 28); dark(l, r.x + 56, r.y + 26, 16, 'left', 800); const on = save.set[k]; button({ x: r.x + r.w - 76, y: r.y + 10, w: 64, h: 32 }, on ? 'ON' : 'OFF', null, on, on ? 'green' : 'gray'); });
  let r = setRow(3); panel(r.x, r.y, r.w, r.h, { r: 14, flat: true }); icon('book', r.x + 30, r.y + 26, 28); dark('Replay the tutorial', r.x + 56, r.y + 26, 16, 'left', 800);
  r = setRow(4); panel(r.x, r.y, r.w, r.h, { r: 14, flat: true, fill: resetArm ? '#f0b4a8' : '#f7e9c8' }); icon('trash', r.x + 30, r.y + 26, 28); dark(resetArm ? 'Tap again to ERASE everything' : 'Erase my save', r.x + 56, r.y + 26, 16, 'left', 800, resetArm ? '#c42424' : INK);
  r = setRow(5); panel(r.x, r.y, r.w, r.h, { r: 14, flat: true }); icon('book', r.x + 30, r.y + 26, 28); dark('Language', r.x + 56, r.y + 26, 16, 'left', 800); button({ x: r.x + r.w - 116, y: r.y + 8, w: 104, h: 36 }, PFI18N.lang === 'fr' ? 'Français' : 'English', null, true, 'blue');
  text('Plushfort v0.1', W / 2, 500, 12, '#f7e9c8', 'center', 700); button(R.back, 'Back', null, true, 'purple');
}
function drawQuests() {
  bgMenu('forest'); panel(8, 8, 220, 40, { r: 16, flat: true }); text('Daily Missions', 118, 29, 20, '#fff', 'center', 800);
  const q = M.questsFor(save, localDay());
  q.list.forEach((it, i) => {
    const c = qCard(i), ready = M.questReady(it); panel(c.x, c.y, c.w, c.h, { r: 16, flat: true, fill: it.c ? '#d6ecc0' : '#f7e9c8' });
    dark(M.questText(it), c.x + 14, c.y + 24, 14.5, 'left', 800); bar(c.x + 14, c.y + 44, 200, 14, Math.min(1, it.p / it.n), '#37a935'); dark(Math.min(it.p, it.n) + '/' + it.n, c.x + 14, c.y + 72, 11, 'left', 700);
    const b = qBtn(i); if (it.c) button(b, 'Done', null, false, 'gray'); else button(b, ready ? 'Claim' : '+' + Math.round(M.QREWARD * (save.vip ? 1.5 : 1)) + ' {gem}', null, ready, 'green');
  });
  const all = q.list.every(x => x.c);
  panel(R.qBonus.x, R.qBonus.y - 4, R.qBonus.w, 52, { r: 14, flat: true, fill: '#f2d98f', edge: '#2a1810' });
  if (all && !q.bonus) button(R.qBonus, 'Claim the bonus +' + Math.round(M.QBONUS * (save.vip ? 1.5 : 1)) + ' {gem}', null, true, 'yellow'); else dark(q.bonus ? 'Bonus claimed!' : 'Finish all 3 for a bonus +' + Math.round(M.QBONUS * (save.vip ? 1.5 : 1)) + ' Gems', W / 2, R.qBonus.y + 22, 13.5, 'center', 800);
  if (q.bonus && !q.dbl) button(R.qDbl, 'Watch an ad: double today\'s gems', null, true, 'green');
  else if (q.dbl) dark('Doubled! Nice!', W / 2, R.qDbl.y + 24, 14, 'center', 800);
  button(R.back, 'Back', null, true, 'purple');
}
function drawAch() {
  bgMenu('beach'); panel(8, 8, 220, 40, { r: 16, flat: true }); text('Achievements', 118, 29, 20, '#fff', 'center', 800);
  M.ACHS.forEach((a, i) => {
    const c = aCard(i), done = save.ach[a.id], rdy = M.achReady(save, a); panel(c.x, c.y, c.w, c.h, { r: 14, flat: true, fill: done ? '#d6ecc0' : '#f7e9c8' });
    icon('trophy', c.x + 26, c.y + 28, 30); dark(a.name, c.x + 50, c.y + 17, 13.5, 'left', 800, '#8a2410'); dark(a.desc, c.x + 50, c.y + 32, 10.5, 'left', 600); bar(c.x + 50, c.y + 40, 150, 9, M.achVal(save, a) / a.goal, '#37a935');
    const b = aBtn(i); if (done) button(b, 'Done', null, false, 'gray'); else button(b, rdy ? 'Claim' : '+' + a.reward + ' {gem}', null, rdy, 'green');
  });
  button(R.back, 'Back', null, true, 'purple');
}
function drawSpin() {
  bgMenu('castle'); panel(8, 8, 190, 40, { r: 16, flat: true }); text('Lucky Spin', 103, 29, 20, '#fff', 'center', 800); pill(244, 14, 108, 28, '#f7e9c8'); text('{gem} ' + gemsV(), 298, 28.5, 15, '#1456a0', 'center', 800, null);
  const cx = W / 2, cy = 250, rad = 128, N = M.WHEEL.length;
  let rot = 0; if (spinAnim) { const k = Math.min(1, spinAnim.t / spinAnim.dur), ease = 1 - Math.pow(1 - k, 3); const target = -(spinAnim.idx + 0.5) * TAU / N - Math.PI / 2 + TAU * 5; rot = target * ease; }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  const cols = ['#e8336f', '#f0a30f', '#2b7fe0', '#37a935', '#7a4ce0', '#e8741a', '#d93a26', '#ffd84a'];
  const wimg = A.ext('wheel'); if (wimg) { const d = rad * 2 + 22; ctx.drawImage(wimg, -d / 2, -d / 2, d, d); }
  for (let i = 0; i < N; i++) { if (!wimg) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, rad, i * TAU / N, (i + 1) * TAU / N); ctx.closePath(); ctx.fillStyle = cols[i]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
    ctx.save(); ctx.rotate((i + 0.5) * TAU / N); text(String(M.WHEEL[i].g), rad * 0.66, 0, M.WHEEL[i].g >= 100 ? 21 : 18, '#fff', 'center', 800); icon('gem', rad * 0.88, 0, 15); ctx.restore(); }
  if (!wimg) { ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); } icon('paw', 0, 0, 26); ctx.restore();
  poly(); function poly() { ctx.beginPath(); ctx.moveTo(cx - 14, cy - rad - 22); ctx.lineTo(cx + 14, cy - rad - 22); ctx.lineTo(cx, cy - rad + 8); ctx.closePath(); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); }
  const st = M.spinStatus(save, localDay()), busy = !!spinAnim && !spinAnim.done;
  if (spinAnim && spinAnim.done) text('+' + spinAnim.reward + ' {gem}', cx, 420, 30, '#ffd84d', 'center', 800);
  else if (!busy) dark(st.free ? 'Your free spin is ready!' : st.adLeft > 0 ? 'Watch an ad for another spin (' + st.adLeft + ' left today)' : 'Come back tomorrow for a free spin!', cx, 430, 14, 'center', 800, '#f7e9c8');
  button(R.spin, st.free ? 'Free Spin!' : 'Free spin used', null, st.free && !busy, 'pink'); button(R.spinAd, 'Spin with an ad', st.adLeft > 0 ? st.adLeft + ' left today' : 'No more today', !st.free && st.adLeft > 0 && !busy, 'green');
  button(R.back, 'Back', null, true, 'purple');
}

/* ============================================================
   Achats
   ============================================================ */
function buyProduct(pr) {
  const P = window.MTPlatform, native = !!(P && P.isNative);
  const done = () => { M.buyProduct(save, pr.id); persist(); track('purchase', { id: pr.id }); toast(pr.name + ': received!'); buzz(30); AUDIO.play('coin'); };
  if (!native) { pay = pr; return; }
  track('purchase_start', { id: pr.id });
  P.purchase(pr.id).then(r => { if (r.ok) done(); else if (!r.cancelled) toast('Purchase not possible right now'); });
}

/* ============================================================
   Boucle principale
   ============================================================ */
function drawLoading() {
  const key = bgKey(0, 'bg_loading'); if (!key) { ctx.fillStyle = '#8fd0ff'; ctx.fillRect(0, 0, W, H); } else drawLogo(W / 2, 100, 1); const k = Math.min(1, loadT / 1.2), by = 590;
  bar(80, by, 200, 16, k, '#e8336f'); dark('Fluffing the cushions...', W / 2, by + 36, 14, 'center', 700, key ? '#fff' : '#2a1810');
}
let loadT = 0, fontsDone = false;
try { Promise.all(['400'].map(w => document.fonts.load(w + ' 20px "Lilita One"'))).catch(() => {}).then(() => { fontsDone = true; }); } catch (e) { fontsDone = true; }
function drawParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts.splice(i, 1); continue; } p.vy += 200 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.t / p.life; ctx.globalAlpha = a; if (p.s) A.sparkle(ctx, p.x, p.y, p.r * 1.8, p.c); else { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
}
function handleEvents() {
  for (const e of game.events) {
    if (save.set.sfx) AUDIO.event(e);
    if (e.t === 'leak') { buzz(40); shake = 0.3; }
    if (e.t === 'wave') {
      const L = game.level, boss = game.spawnQ.some(q => PF.MON[q.k] && PF.MON[q.k].boss);
      banner = { s: (boss ? 'BOSS! ' : '') + (L.infinite ? 'Wave ' + game.wave : 'Wave ' + game.wave + '/' + L.waves), sub: boss ? 'A boss is coming!' : null, t: 2.2 };
      if (L.daily && game.wave === 1) { banner = { s: L.rname, sub: L.rdesc, t: 3.6 }; continue; }
      const fresh = [...new Set(game.spawnQ.map(q => q.k))].filter(k => !save.seen[k] && PF.TIPS[k]);
      if (fresh.length) { const k = fresh[0]; save.seen[k] = 1; persist(); banner = { s: TCFG.KINDS[k].name, sub: PF.TIPS[k], t: 3.6 }; }
    }
  }
  game.events.length = 0;
}
/* Boss vaincu : bref ralenti, pluie d'étincelles */
const slowK = () => slowT > 0 ? 0.3 : 1;
function bossWatch(G) {
  const b = G.enemies.filter(e => e.boss), w = G._bossW; G._bossW = { n: b.length, wall: G.wall, x: W / 2, y: 260 };
  if (b.length) { const e = b[0]; if (scene === 'classic') { G._bossW.x = e.col * MTc.CFG.CELL_W + MTc.CFG.CELL_W / 2; G._bossW.y = 64 + e.y; } else { const p = G.pos(e); G._bossW.x = p.x; G._bossW.y = p.y; } }
  if (w && w.n > b.length && G.wall >= w.wall && G.state !== 'over') { slowT = 0.7; shake = 0.35; buzz(60); AUDIO.play('win'); burst(w.x, w.y - 16, 46, ['#ffd84d', '#fff', '#ff7eb6', '#8fd8ff'], 230, 1.2, 5); toast('Boss defeated!'); }
}
let lastScene = '', fadeT = 0;
let last = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)); last = ts; now = (ts - t0) / 1000;
  if (!paused) bonView = false;
  if (ad && !ad.pending && !paused) { ad.t -= dt; if (ad.t <= 0) finishAd(); }
  if (scene === 'menu' && offerPending) { offerPending = false; offer = true; save.seen.offer = 1; persist(); }
  if (scene === 'loading') { loadT += dt; if ((!A.loading() && fontsDone && loadT > 0.7) || loadT > 12) { scene = (window.PFI18N && !PFI18N.chosen) ? 'lang' : 'menu'; resume = loadRun(); } }
  if (spinAnim && !spinAnim.done) { spinAnim.t += dt; if (spinAnim.t >= spinAnim.dur) spinFinish(); }
  if (scene === 'classic') {
    if (!paused && !ad && !evoPop) CL.update(dt * slowK());
    const G = CL.game; for (const e of G.fx) if (e.k === 'merge' && e.t === 0) { /* son géré à l'action */ }
    if (G.state === 'play' && G._bw !== G.wave) { G._bw = G.wave; snapRun(); const boss = G.spawnQ.some(k => PF.MON[k] && PF.MON[k].boss);
      if (save.tut || G.wave > 1) { banner = { s: (boss ? 'BOSS! ' : '') + 'Wave ' + G.wave + (G.level ? '/' + G.level.waves : ''), sub: boss ? 'A boss is coming!' : null, t: boss ? 2.2 : 1.3 }; AUDIO.play('wave'); } }
    noteRare(G.board.flat(), MTc.CFG.TYPES); if (G.state === 'play') checkEvo(G.board.flat()); bossWatch(G);
    if (G.state === 'over' && !settled) { settled = true; settle(); buzz(60); }
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
  }
  if (scene === 'game') {
    if (!ad && !paused && !evoPop) for (let i = 0; i < speed; i++) game.update(dt * slowK());
    handleEvents(); noteRare(game.units, TCFG.TYPES); if (game.state === 'play') checkEvo(game.units); bossWatch(game); if (game.state === 'play' && game._bw !== game.wave) { game._bw = game.wave; snapRun(); }
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
    if (sel) { sel.t -= dt; if (sel.t <= 0) sel = null; }
    if ((game.state === 'over' || game.state === 'win') && !settled) { settled = true; settle(); buzz(60); }
    if (!save.tut && game.level.id === 1 && game.merges >= 1 && (save.spellUsed || game.wave >= 4)) { save.tut = true; persist(); }
  }
  slowT = Math.max(0, slowT - dt); if (evoPop && !ad) { evoPop.t += dt; if (evoPop.t >= 2.2) evoPop = null; }
  if (scene !== lastScene) { if (lastScene && lastScene !== 'loading') fadeT = 0.2; lastScene = scene; evoPop = null; castSel = save.castle; }
  fadeT = Math.max(0, fadeT - dt);
  { const g = save.gems; if (shownG == null || Math.abs(g - shownG) < 1) shownG = g; else shownG += (g - shownG) * Math.min(1, dt * 7); }
  if ((scene === 'game' || scene === 'classic') && ['over', 'win'].includes(curG().state)) { if (!ad) overT += dt; } else { overT = 0; starSnd = 0; }
  if (AUDIO.mood) AUDIO.mood(scene === 'game' || scene === 'classic' ? 'battle' : 'menu');
  shake = Math.max(0, shake - dt);
  draw(dt);
  requestAnimationFrame(frame);
}
function draw(dt) {
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.save(); if (shake > 0) ctx.translate((Math.random() - 0.5) * 7 * shake * 3, (Math.random() - 0.5) * 7 * shake * 3);
  switch (scene) {
    case 'loading': drawLoading(); break;
    case 'menu': drawMenu(); break;
    case 'story': drawStory(); break;
    case 'ups': drawUps(); break;
    case 'heroes': drawHeroes(); break;
    case 'hero': drawHero(); break;
    case 'shop': drawShop(); break;
    case 'settings': drawSettings(); break;
    case 'lang': drawLang(); break;
    case 'quests': drawQuests(); break;
    case 'ach': drawAch(); break;
    case 'spin': drawSpin(); break;
    case 'classic': CL.drawScene(); break;
    case 'game': drawTDScene(); topBar(game, game.level.name, ''); bonusChip(game); drawButtonsTD();
      if (game.state === 'play' && tutoOn()) { const n = game.units.filter(Boolean).length; hintPill(n === 0 ? 'Tap Summon to call a friend!' : mergePairTD() ? 'Drag two matching friends together!' : n < 2 ? 'Summon one more friend!' : 'Great! Keep summoning & merging!', 552); if (n < 2 && game.gold >= game.summonCost()) { ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(now * 6); rr(BTN.summon.x - 3, BTN.summon.y - 3, BTN.summon.w + 6, BTN.summon.h + 10, 16); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd84d'; ctx.stroke(); ctx.restore(); } }
      if (game.state === 'choose') drawChoose(game); if (game.state === 'win' || game.state === 'over') drawOver(game, false); break;
  }
  drawParts(dt); ctx.restore();
  if (scene === 'game' || scene === 'classic') { drawBanner(); if (paused && !ad) { if (bonView) drawBonusPanel(curG()); else drawPause(); } }
  if (evoPop) { drawEvo(); drawParts(0); }
  if (ad) drawAd();
  if (fadeT > 0) { ctx.fillStyle = 'rgba(24,12,30,' + (fadeT / 0.2 * 0.75) + ')'; ctx.fillRect(0, 0, W, H); }
  drawToasts(dt);
}
requestAnimationFrame(frame);
window.__pfDebug = () => ({ game: curG(), save, scene, ad, spinAnim, loadT, loading: A.loading() });   // poignée de test uniquement
window.__pfTest = { setScene(s) { scene = s; }, newGame, startMerge: L => { CL.start(L); scene = 'classic'; }, save: () => save, persist, M, game: () => curG(), gotoStory(m) { storyMode = m; selLevel = 0; scene = 'story'; }, drawMenuNow() {} };
AUDIO.setSfx(save.set.sfx); AUDIO.setMusic(save.set.mus);

/* ============================================================
   Entrées tactiles / souris
   ============================================================ */
function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
function slotAt(p, rad) { let best = -1, bd = rad || 30; game.map.slots.forEach((s, i) => { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = i; } }); return best; }
function tapMenu(p) {
  if (resume) { if (inRect(p, RS.yes)) { AUDIO.play('click'); resumeRun(resume); } else if (inRect(p, RS.no)) { resume = null; clearRun(); AUDIO.play('click'); } return; }
  if (offer) { tapOffer(p); return; }
  AUDIO.play('click');
  if (inRect(p, R.quests)) { scene = 'quests'; return; }
  if (inRect(p, R.chal)) { const d = localDay(); const L = TD.dailyLevel(d); if (save.chal.last === d) toast('Daily challenge already done: come back tomorrow'); else { toast(L.rname + ': ' + L.rdesc); newGame(L); track('daily_start', { rule: L.rule }); } return; }
  if (inRect(p, R.ach)) { scene = 'ach'; return; }
  if (inRect(p, R.gear)) { scene = 'settings'; resetArm = false; return; }
  if (inRect(p, R.daily)) { const d = M.dailyStatus(save, localDay()); if (d.can) { const g = M.claimDaily(save, localDay()); persist(); track('daily_claim', { reward: g }); toast('+' + g + ' {gem} Gems received!'); AUDIO.play('coin'); burst(180, 520, 24, ['#ffd84d', '#8fd8ff', '#ff7eb6'], 140, 0.9, 4); buzz(20); } return; }
  if (inRect(p, R.adv)) { storyMode = 'td'; selLevel = Math.max(0, LEVELS.findIndex(l => unlocked(l.id) && !(save.prog[l.id] > 0))); if (selLevel < 0) selLevel = LEVELS.length - 1; selTier = 0; scene = 'story'; return; }
  if (inRect(p, R.rush)) { storyMode = 'merge'; selLevel = Math.max(0, MLEVELS.findIndex(l => unlocked(l.id) && !(save.mprog[l.id] > 0))); if (selLevel < 0) selLevel = MLEVELS.length - 1; selTier = 0; scene = 'story'; return; }
  if (inRect(p, R.inf)) { if (save.infOpen || (save.prog[1] || 0) > 0) newGame(INFINITE); else toast('Clear Adventure level 1 to unlock Endless'); return; }
  if (inRect(p, R.heroes)) { heroTab = 0; scene = 'heroes'; return; }
  if (inRect(p, R.lvl)) { heroTab = 1; castSel = save.castle; scene = 'heroes'; return; }
  if (inRect(p, R.ups)) { upsBack = 'menu'; scene = 'ups'; } else if (inRect(p, R.shop)) scene = 'shop'; else if (inRect(p, R.wheel)) { scene = 'spin'; spinAnim = null; }
}
function tapStory(p) {
  if (inRect(p, CHR)) { const ck = storyMode === 'merge' ? 'm' : 't', c = M.chestInfo(save, ck); if (c.ready) { const g = M.chestClaim(save, ck); persist(); track('star_chest', { mode: ck, reward: g }); toast('+' + g + ' {gem} Gems!'); AUDIO.play('win'); buzz(30); burst(CHR.x + 30, CHR.y + 24, 34, ['#ffd84d', '#8fd8ff', '#ff7eb6', '#fff'], 160, 1, 4); } else if (!c.done) toast('Chest at ' + c.need + ' stars: +' + c.gems + ' {gem}'); return; }
  if (inRect(p, R.lvBack)) { scene = 'menu'; return; }
  const L = SL()[selLevel], go = LV => { if (storyMode === 'merge') { CL.start(LV); scene = 'classic'; track('run_start', { mode: 'merge', level: LV.id }); } else newGame(LV); curGameWasMerge = storyMode === 'merge'; };
  for (let i = 0; i < DIFFS.length; i++) if (inRect(p, tierRect(i))) { if (tierOK(L, i)) selTier = i; else toast(i && (SP()[L.id] || 0) > 0 ? 'Clear this level on ' + DIFFS[i - 1].n + ' first' : 'Clear this level on Normal first'); return; }
  if (inRect(p, R.lvPlay)) { if (unlocked(L.id)) go(L); else toast('Clear the previous level first'); return; }
  { const c = chapOf(selLevel), to = c > 0 && inRect(p, CHAPP) ? c - 1 : c < M.CH_START.length - 1 && inRect(p, CHAPB) ? c + 1 : -1; if (to >= 0) { selLevel = M.CH_START[to]; selTier = 0; AUDIO.play('click'); return; } }
  SL().forEach((l, i) => { if (chapOf(i) !== chapOf(selLevel)) return; const n = nodePos(i); if (Math.hypot(p.x - n.x, p.y - n.y) < 26) { if (selLevel === i && unlocked(l.id)) go(l); else { selLevel = i; selTier = 0; } } });
}
function tapSettings(p) {
  if (inRect(p, R.back)) { scene = 'menu'; resetArm = false; return; }
  const keys = ['sfx', 'mus', 'vib'];
  for (let i = 0; i < 3; i++) if (inRect(p, setRow(i))) { save.set[keys[i]] = !save.set[keys[i]]; persist(); AUDIO.setSfx(save.set.sfx); AUDIO.setMusic(save.set.mus); if (save.set.sfx) AUDIO.play('click'); return; }
  if (inRect(p, setRow(5))) { PFI18N.set(PFI18N.lang === 'fr' ? 'en' : 'fr'); persist(); AUDIO.play('click'); return; }
  if (inRect(p, setRow(3))) { save.tut = false; save.spellUsed = false; persist(); toast('The tutorial will return'); return; }
  if (inRect(p, setRow(4))) { if (!resetArm) { resetArm = true; return; } save = M.sanitize(null); persist(); resetArm = false; AUDIO.setSfx(true); AUDIO.setMusic(true); toast('Save erased'); }
}
function tapUps(p) {
  if (inRect(p, R.back)) { scene = upsBack; upsBack = 'menu'; return; }
  M.UPGRADES.forEach((u, i) => { if (!inRect(p, upBuy(i))) return; if (M.buyUpgrade(save, u.id)) { persist(); track('upgrade_buy', { id: u.id, lvl: save.ups[u.id] }); toast(u.name + ' - level ' + save.ups[u.id]); buzz(15); AUDIO.play('coin'); } else if ((save.ups[u.id] || 0) < M.upMax(save, u)) toast('Not enough Gems'); });
}
function tapShop(p) {
  const P = window.MTPlatform, native = !!(P && P.isNative);
  if (pay) {
    if (inRect(p, R.payOk)) { if (pay.id === 'piggy') { const n = M.breakPiggy(save); toast('+' + n + ' {gem} from the piggy bank!'); } else { M.buyProduct(save, pay.id); toast(pay.name + ': received!'); } persist(); track('purchase_sim', { id: pay.id }); buzz(30); AUDIO.play('coin'); pay = null; }
    else if (inRect(p, R.payNo)) pay = null; return;
  }
  if (inRect(p, R.back)) { scene = 'menu'; return; }
  if (inRect(p, R.restore)) {
    if (!native) { toast('Nothing to restore in the web version'); return; }
    P.restore().then(r => { let n = 0; if (r.vip && !save.vip) { save.vip = true; n++; } if (r.starter && !save.starter) { save.starter = true; n++; } if (n) { persist(); toast('Purchases restored!'); } else toast((r.vip || r.starter) ? 'Already up to date' : 'No purchase to restore'); }).catch(() => toast('Restore failed'));
    return;
  }
  M.PRODUCTS.forEach((pr, i) => { if (!inRect(p, prodBuy(i)) || (pr.vip && save.vip) || (pr.once && save[pr.id])) return; buyProduct(pr); });
  const py = 74 + M.PRODUCTS.length * 82;
  if (inRect(p, { x: 252, y: py + 18, w: 84, h: 42 })) {
    if (save.piggy < M.PIGGY_MIN) { toast('Keep playing: the piggy needs ' + M.PIGGY_MIN + ' Gems'); return; }
    if (!native) { pay = { id: 'piggy', name: 'Piggy Bank (' + save.piggy + ' Gems)', price: M.PIGGY_PRICE }; return; }
    P.purchase('piggy').then(r => { if (r.ok) { const n = M.breakPiggy(save); persist(); toast('+' + n + ' {gem} from the piggy bank!'); AUDIO.play('coin'); } else if (!r.cancelled) toast('Purchase not possible right now'); });
  }
}
function tapQuests(p) {
  if (inRect(p, R.back)) { scene = 'menu'; return; }
  const day = localDay(), q = M.questsFor(save, day);
  q.list.forEach((it, i) => { if (inRect(p, qBtn(i))) { const r = M.claimQuest(save, day, i); if (r) { persist(); toast('+' + r + ' {gem} Gems!'); AUDIO.play('coin'); buzz(15); } } });
  if (inRect(p, R.qBonus)) { const r = M.claimQuestBonus(save, day); if (r) { persist(); toast('Bonus +' + r + ' {gem}!'); AUDIO.play('coin'); } }
  if (q.bonus && !q.dbl && inRect(p, R.qDbl)) startAd('questx2');
}
function tapAch(p) {
  if (inRect(p, R.back)) { scene = 'menu'; return; }
  M.ACHS.forEach((a, i) => { if (inRect(p, aBtn(i))) { const r = M.claimAch(save, a.id); if (r) { persist(); toast(a.name + ' +' + r + ' {gem}'); AUDIO.play('coin'); buzz(20); } } });
}
function tapSpin(p) {
  if (inRect(p, R.back)) { scene = 'menu'; return; }
  const st = M.spinStatus(save, localDay()), busy = !!spinAnim && !spinAnim.done;
  if (busy) return;
  if (inRect(p, R.spin) && st.free) { spinAnim = null; doSpin(true); }
  else if (inRect(p, R.spinAd) && !st.free && st.adLeft > 0) { spinAnim = null; startAd('spin'); }
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); AUDIO.unlock(); const p = pos(e); UI.touch.x = p.x; UI.touch.y = p.y; UI.touch.t = performance.now() + 130;
  if (ad) return;
  if (evoPop) { if (evoPop.t > 0.6) evoPop = null; return; }
  if (paused) { tapPause(p); return; }
  if (scene === 'menu') return tapMenu(p);
  if (scene === 'story') return tapStory(p);
  if (scene === 'lang') return tapLang(p);
  if (scene === 'settings') return tapSettings(p);
  if (scene === 'ups') return tapUps(p);
  if (scene === 'heroes') return tapHeroes(p);
  if (scene === 'hero') return tapHero(p);
  if (scene === 'shop') return tapShop(p);
  if (scene === 'quests') return tapQuests(p);
  if (scene === 'ach') return tapAch(p);
  if (scene === 'spin') return tapSpin(p);
  if (scene === 'classic') return CL.down(p, e);
  if (scene === 'game') {
    const G = game;
    if (G.state === 'over' || G.state === 'win') { overTap(p, G, false); return; }
    if (G.state === 'choose') { chooseTap(p, G); return; }
    if (inRect(p, R.pause)) { paused = true; curGameWasMerge = false; return; }
    if (inRect(p, R.bon) && (G.picked || []).length) { bonView = true; paused = true; return; }
    if (inRect(p, BTN.summon)) { if (G.summon()) buzz(10); else if (!G.emptySlots().length && G.gold >= G.summonCost()) toast('Board full! Drag a hero onto the button to recycle it'); else if (G.gold < G.summonCost()) toast('Not enough coins'); return; }
    if (inRect(p, BTN.spell)) { if (G.castSpell()) { save.spellUsed = true; persist(); buzz(30); shake = 0.25; } else if (G.spellT > 0) toast('Starfall is recharging'); return; }
    if (inRect(p, BTN.ad)) { if (G.adLeft > 0) startAd('champion'); return; }
    if (inRect(p, BTN.speed)) { speed = speed === 1 ? 2 : 1; save.set.fast = speed === 2; persist(); return; }
    if (sel && selUI) {
      if (inRect(p, selUI.tgt)) { const u = G.units[sel.i]; if (u) { G.setTarget(sel.i, TGT[(TGT.indexOf(u.tgt || 'first') + 1) % 3]); sel.t = 3.5; AUDIO.play('click'); } return; }
      if (selUI.pw && inRect(p, selUI.pw)) { if (G.usePower(sel.i)) { buzz(40); shake = 0.3; AUDIO.play('spell'); sel = null; } return; }
    }
    if (!tutoOn() && inRect(p, AM)) { if (!mergePairTD()) { toast('No pair to merge'); return; } if (save.vip) { const n = G.autoMerge(); if (n) { buzz(25); AUDIO.play('merge'); toast('Merged § pairs!'.replace('§', n)); } } else startAd('automerge'); return; }
    const i = slotAt(p, 32);
    if (i >= 0 && G.units[i]) { drag = { i, x: p.x, y: p.y, over: null, sx: p.x, sy: p.y }; sel = { i, t: 3.5 }; try { cv.setPointerCapture(e.pointerId); } catch (err) {} }
  }
});
cv.addEventListener('pointermove', e => { const p = pos(e); if (scene === 'classic') CL.move(p); else if (drag) { drag.x = p.x; drag.y = p.y; drag.over = slotAt(p, 32); } });
function endDrag() {
  if (scene === 'classic') { CL.up(); return; }
  if (!drag) return; if (inRect(drag, BTN.summon) && game.sell(drag.i)) { buzz(15); AUDIO.play('coin'); burst(drag.x, drag.y, 10, ['#ffd84d', '#fff'], 90, 0.5, 3); drag = null; sel = null; return; } const t = slotAt(drag, 36);
  if (t >= 0 && t !== drag.i) { const res = game.move(drag.i, t); if (res === 'merge') { buzz(25); AUDIO.play('merge'); if (!save.tut) { save.tut = true; persist(); } } else if (res) AUDIO.play('click'); sel = null; }
  drag = null;
}
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', () => { drag = null; });
window.PFBack = function () {      // vrai = géré par le jeu ; faux = on peut quitter l'application
  if (ad || scene === 'loading') return true;
  if (pay) { pay = null; return true; } if (offer) { offer = false; return true; } if (resume) return false;
  if (scene === 'game' || scene === 'classic') { const G = curG(); if (G.state === 'play' || G.state === 'choose') { if (bonView) { bonView = false; paused = false; } else paused = !paused; } else { paused = false; if (G.level && !G.level.daily && !G.level.infinite) { storyMode = scene === 'classic' ? 'merge' : 'td'; selLevel = Math.max(0, G.level.id - 1); scene = G.level.infinite ? 'menu' : 'story'; } else scene = 'menu'; } return true; }
  if (scene === 'menu' || scene === 'lang') return false;
  if (spinAnim && !spinAnim.done) return true;
  resetArm = false; if (scene === 'ups') { scene = upsBack; upsBack = 'menu'; } else if (scene === 'hero') scene = 'heroes'; else scene = 'menu'; return true;
};
document.addEventListener('keydown', e => { if (e.key === 'Escape') window.PFBack(); });
document.addEventListener('visibilitychange', () => { if (AUDIO.sleep) AUDIO.sleep(document.hidden); if (document.hidden && (scene === 'game' || scene === 'classic') && !ad && (curG().state === 'play' || curG().state === 'choose')) { paused = true; drag = null; } });
})();
