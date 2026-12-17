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
  shot_archer() { noise(0.07, 0.25, 'highpass', 3000); osc('triangle', 520, 220, 0.09, 0.12); },
  shot_mage() { osc('sine', 900, 320, 0.16, 0.16); osc('sine', 1350, 480, 0.12, 0.06); },
  shot_pyro() { noise(0.14, 0.3, 'lowpass', 1400); osc('sawtooth', 300, 90, 0.16, 0.1); },
  shot_cryo() { osc('sine', 1500, 900, 0.14, 0.12); noise(0.08, 0.2, 'highpass', 5000); },
  shot_lance() { noise(0.08, 0.2, 'bandpass', 1400); osc('triangle', 300, 140, 0.1, 0.16); },
  shot_paladin() { osc('sine', 1100, 1400, 0.14, 0.12); osc('sine', 1650, 2100, 0.1, 0.06); },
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
const MIN_GAP = { shot_archer: 0.07, shot_mage: 0.09, shot_lance: 0.09, kill: 0.04 };

/* Musique : petite boîte à musique en pentatonique majeure + basse douce */
let musicTimer = null, step = 0;
function startMusic() {
  if (!ensure() || musicTimer) return;
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5], bass = [130.8, 146.8, 196, 164.8];
  musicTimer = setInterval(() => {
    if (!musicOn || !ac || ac.state !== 'running') return;
    const t = ac.currentTime; step++;
    const note = (fr, tp, v, len, when) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = tp; o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, t + when); g.gain.exponentialRampToValueAtTime(v, t + when + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + when + len);
      o.connect(g); g.connect(musGain); o.start(t + when); o.stop(t + when + len + 0.05); };
    if (step % 4 === 1) note(bass[Math.floor(step / 4) % 4], 'triangle', 0.16, 1.6, 0);
    if (Math.random() < 0.8) note(scale[Math.floor(Math.random() * scale.length)], 'sine', 0.09, 0.9, 0);
    if (Math.random() < 0.4) note(scale[Math.floor(Math.random() * scale.length)] * 2, 'sine', 0.045, 0.7, 0.25);
  }, 520);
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
    const t = ac.currentTime, g = MIN_GAP[name];
    if (g) { if (lastT[name] && t - lastT[name] < g) return; lastT[name] = t; }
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
  setSfx(on) { sfxOn = !!on; if (sfxGain) sfxGain.gain.value = sfxOn ? 0.55 : 0; },
  setMusic(on) { musicOn = !!on; if (musGain && ac) musGain.gain.setTargetAtTime(musicOn ? 0.45 : 0, ac.currentTime, 0.4); },
};
})(typeof window !== 'undefined' ? window : globalThis);
