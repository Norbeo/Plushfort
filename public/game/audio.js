'use strict';
/* ============================================================
   PLUSHFORT — sons et musique synthétisés (version mignonne : sons doux, cloches, boings) (aucun fichier audio)
   Web Audio : fonctionne dans le navigateur et dans l'application.
   ============================================================ */
(function (root) {
let ac = null, master = null, sfxGain = null, musGain = null, musicOn = true, sfxOn = true, started = false, noiseBuf = null;
const lastT = {};

function ensure() {
  if (ac) return ac;
  const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
  try {
    ac = new AC(); master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    sfxGain = ac.createGain(); sfxGain.gain.value = sfxOn ? 0.55 : 0; sfxGain.connect(master);
    musGain = ac.createGain(); musGain.gain.value = 0; musGain.connect(master);
    const n = ac.sampleRate * 1; noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ac = null; }
  return ac;
}
function osc(type, f0, f1, dur, vol, when) {
  if (!ac) return; const t = ac.currentTime + (when || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, fType, fFreq, when) {
  if (!ac) return; const t = ac.currentTime + (when || 0);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = fType; f.frequency.value = fFreq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const SFX = {
  shot_bunny() { noise(0.07, 0.25, 'highpass', 3000); osc('triangle', 520, 220, 0.09, 0.12); },
  shot_kitty() { osc('sine', 900, 320, 0.16, 0.16); osc('sine', 1350, 480, 0.12, 0.06); },
  shot_fox() { noise(0.14, 0.3, 'lowpass', 1400); osc('sawtooth', 300, 90, 0.16, 0.1); },
  shot_penguin() { osc('sine', 1500, 900, 0.14, 0.12); noise(0.08, 0.2, 'highpass', 5000); },
  shot_pup() { noise(0.08, 0.2, 'bandpass', 1400); osc('triangle', 300, 140, 0.1, 0.16); },
  shot_raccoon() { osc('triangle', 1250, 1700, 0.07, 0.12); osc('sine', 2100, 2500, 0.09, 0.05, 0.03); },
  shot_panda() { osc('sine', 1100, 1400, 0.14, 0.12); osc('sine', 1650, 2100, 0.1, 0.06); },
  kill() { osc('sine', 500, 1100, 0.1, 0.16); osc('sine', 800, 1500, 0.08, 0.06, 0.03); },
  killboss() { [392, 523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, 0, 0.3, 0.2, i * 0.07)); },
  merge() { [0, 1, 2].forEach(i => osc('sine', [440, 554, 659][i], 0, 0.22, 0.2, i * 0.06)); },
  summon() { osc('sine', 300, 700, 0.12, 0.16); osc('sine', 700, 1000, 0.1, 0.1, 0.05); },
  leak() { osc('sine', 330, 120, 0.3, 0.25); osc('triangle', 220, 90, 0.3, 0.15); },
  spell() { noise(0.5, 0.3, 'lowpass', 1800); osc('triangle', 200, 900, 0.5, 0.2); },
  wave() { [523, 659, 784].forEach((f, i) => osc('triangle', f, 0, 0.25, 0.14, i * 0.09)); },
  click() { osc('sine', 700, 900, 0.05, 0.1); },
  coin() { osc('sine', 1200, 1800, 0.12, 0.14); osc('sine', 1800, 2400, 0.1, 0.08, 0.06); },
  spin() { osc('triangle', 600, 1200, 0.08, 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, 0, 0.35, 0.2, i * 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => osc('triangle', f, 0, 0.45, 0.2, i * 0.18)); },
  star() { osc('sine', 880, 1320, 0.25, 0.2); },
};
const MIN_GAP = { shot: 0.075, kill: 0.05, leak: 0.12 };        // tous les tirs partagent le même délai : pas de brouhaha avec 14 héros

/* Musique : deux petits airs composés (menu en do majeur, combat en la mineur), joués en boucle.
   Chaque air = 8 mesures de 8 croches ; 0 = silence, sinon numéro de note MIDI. */
const TUNES = {
  menu: { bpm: 100, drums: false,
    bass: [48, 43, 45, 41, 48, 43, 41, 43], chord: [[60, 64, 67], [59, 62, 67], [60, 64, 69], [60, 65, 69], [60, 64, 67], [59, 62, 67], [60, 65, 69], [59, 62, 67]],
    mel: [76, 0, 79, 0, 84, 0, 79, 76, 74, 0, 79, 0, 83, 0, 79, 0, 72, 0, 76, 0, 81, 0, 79, 76, 77, 0, 76, 74, 72, 0, 0, 0, 76, 0, 79, 0, 84, 0, 86, 84, 83, 0, 79, 0, 74, 0, 79, 0, 81, 0, 79, 77, 76, 0, 74, 72, 74, 0, 0, 0, 79, 0, 0, 0] },
  battle: { bpm: 132, drums: true,
    bass: [45, 41, 48, 43, 45, 41, 40, 40], chord: [[57, 60, 64], [57, 60, 65], [60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65], [56, 59, 64], [56, 59, 64]],
    mel: [69, 0, 72, 0, 76, 0, 74, 72, 69, 0, 72, 0, 77, 0, 76, 0, 76, 0, 79, 0, 76, 0, 72, 0, 74, 0, 71, 0, 67, 0, 0, 0, 69, 0, 72, 0, 76, 0, 79, 76, 77, 0, 76, 0, 72, 0, 69, 0, 71, 0, 0, 68, 71, 0, 76, 0, 71, 0, 0, 0, 0, 0, 0, 0] },
};
let musicTimer = null, step = 0, nextT = 0, moodNow = 'menu';
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function note(m, tp, v, len, t) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = tp; o.frequency.value = hz(m);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  o.connect(g); g.connect(musGain); o.start(t); o.stop(t + len + 0.05);
}
function drum(t, hi) {
  if (hi) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.05); s.connect(f); f.connect(g); g.connect(musGain); s.start(t); s.stop(t + 0.06); }
  else { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.16); o.connect(g); g.connect(musGain); o.start(t); o.stop(t + 0.18); }
}
function startMusic() {
  if (!ensure() || musicTimer) return;
  musicTimer = setInterval(() => {
    if (!musicOn || !ac || ac.state !== 'running') return;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.25) {
      const T = TUNES[moodNow], n = step % 64, bar = n >> 3, b = n & 7, d = 30 / T.bpm, t = nextT;
      if (b === 0 || b === 4) note(T.bass[bar] - (b ? 0 : 0), 'triangle', 0.17, d * 3.4, t);
      note(T.chord[bar][[0, 1, 2, 1][b & 3]], 'sine', 0.045, d * 1.6, t);
      const m = T.mel[n]; if (m) { note(m, 'triangle', 0.085, d * 2.2, t); note(m + 12, 'sine', 0.02, d * 1.4, t); }
      if (T.drums) { if (b === 0 || b === 4) drum(t, false); if (b & 1 || b === 2 || b === 6) drum(t, true); }
      nextT += d; step++;
    }
  }, 80);
  musGain.gain.setTargetAtTime(musicOn ? 0.45 : 0, ac.currentTime, 0.8);
}

root.MTAudio = {
  unlock() {                        // à appeler dans un geste utilisateur
    if (!ensure()) return;
    if (ac.state === 'suspended') ac.resume();
    if (!started) { started = true; startMusic(); }
  },
  play(name) {
    if (!sfxOn || !ensure() || ac.state !== 'running') return;
    const t = ac.currentTime, k = name.indexOf('shot_') === 0 ? 'shot' : name, g = MIN_GAP[k];
    if (g) { if (lastT[k] && t - lastT[k] < g) return; lastT[k] = t; }
    try { SFX[name] && SFX[name](); } catch (e) {}
  },
  event(e) {                        // convertit un évènement du moteur en son
    switch (e.t) {
      case 'shot': this.play('shot_' + e.type); break;
      case 'kill': this.play(e.boss ? 'killboss' : 'kill'); break;
      case 'merge': this.play('merge'); break;
      case 'summon': this.play('summon'); break;
      case 'coin': this.play('coin'); break;
      case 'leak': this.play('leak'); break;
      case 'spell': this.play('spell'); break;
      case 'wave': this.play('wave'); break;
      case 'win': this.play('win'); break;
      case 'lose': this.play('lose'); break;
    }
  },
  mood(m) { if (m !== moodNow && TUNES[m]) { moodNow = m; step = 0; } },      // 'menu' ou 'battle'
  sleep(on) { if (!ac) return; try { on ? ac.suspend() : (started && ac.resume()); } catch (e) {} },   // appli en arrière-plan ou pub à l'écran
  setSfx(on) { sfxOn = !!on; if (sfxGain) sfxGain.gain.value = sfxOn ? 0.55 : 0; },
  setMusic(on) { musicOn = !!on; if (musGain && ac) musGain.gain.setTargetAtTime(musicOn ? 0.45 : 0, ac.currentTime, 0.4); },
};
})(typeof window !== 'undefined' ? window : globalThis);
