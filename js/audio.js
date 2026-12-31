// All sound is made on the spot with the Web Audio API. There are no audio files.
const hz = n => 440 * 2 ** ((n - 69) / 12);
export class Sound {
  constructor() { this.volume = 0.7; this.music = true; this.ctx = null; this.next = 0; this.bird = 3; this.k = 0; }
  // Browsers only allow sound after a click or key press, so this is called from the Start button.
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.out = c.createGain(); this.out.gain.value = this.volume; const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
    const len = c.sampleRate * 2, d = (this.noise = c.createBuffer(1, len, c.sampleRate)).getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 3, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; }
    this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = 0.5; this.verb.connect(vg); vg.connect(this.out); this.wind = this.loop('bandpass', 420, 0.6, 0.02); this.next = 2.5;
  }
  loop(type, f, q, g) { const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain(); s.buffer = this.noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; gn.gain.value = g; s.connect(fl); fl.connect(gn); gn.connect(this.out); s.start(); return { f: fl.frequency, g: gn.gain }; }
  setVolume(v) { this.volume = v; if (this.out) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  tone(f0, f1, len, vol, type = 'sine', wet = 0, at = 0) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.verb); } o.start(t); o.stop(t + len + 0.05); }
  hiss(f, len, vol, type = 'bandpass', f1 = f, wet = 0) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; fl.type = type; fl.Q.value = 1.2; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(fl); fl.connect(g); g.connect(this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.verb); } s.start(t, Math.random()); s.stop(t + len + 0.05); }
  piano(n, vol, at = 0) { const f = hz(n); [[1, 1, 2.8], [2, 0.32, 1.7], [3.01, 0.12, 1], [4.02, 0.05, 0.6]].forEach(([m, v, l]) => this.tone(f * m, f * m * 0.999, l, vol * v, 'sine', 0.9, at)); }
  // One prong of the kalimba: a clear note, a short metal ping above it, and a tap of the wooden box.
  kalimba(n) { const f = hz(n); this.tone(f, f * 0.998, 1.9, 0.2, 'sine', 0.35); this.tone(f * 2, f * 1.998, 0.5, 0.03, 'triangle', 0.2); this.tone(f * 5.4, f * 5.38, 0.16, 0.035, 'sine', 0.3); this.tone(190, 120, 0.05, 0.09, 'triangle'); }
  // What he walks on changes the sound: soft on grass, crisp on stone, a splash in water.
  step(run, on) { if (on === 'water') this.hiss(1100, 0.2, 0.09, 'bandpass', 2400, 0.2); else if (on === 'grass') this.hiss(850, 0.09, 0.045 + run * 0.035, 'bandpass', 380); else { this.hiss(1700, 0.07, 0.05 + run * 0.04, 'bandpass', 700, on === 'tunnel' ? 1.2 : 0.1); this.tone(150, 80, 0.05, 0.03 + run * 0.02, 'triangle', on === 'tunnel' ? 0.8 : 0); } }
  // The bow, the arrows and the sword.
  draw() { this.hiss(500, 0.5, 0.035, 'bandpass', 1300); this.tone(130, 210, 0.45, 0.02, 'triangle'); }
  shoot(p) { this.tone(260, 90, 0.16, 0.2 * p, 'triangle'); this.hiss(3200, 0.28, 0.13 * p, 'bandpass', 900); }
  thunk() { this.tone(180, 70, 0.12, 0.25, 'triangle'); this.hiss(1800, 0.05, 0.12); }
  lock() { this.tone(660, 990, 0.09, 0.06, 'triangle'); }
  pick() { this.tone(784, 784, 0.14, 0.08, 'triangle', 0.4); this.tone(1175, 1175, 0.2, 0.08, 'triangle', 0.4, 0.08); }
  unsheathe() { this.hiss(2600, 0.26, 0.09, 'bandpass', 6200, 0.3); this.tone(2100, 2900, 0.3, 0.018, 'sine', 0.5); }
  sheathe() { this.hiss(4200, 0.2, 0.06, 'bandpass', 1500); this.tone(420, 260, 0.06, 0.06, 'triangle', 0, 0.18); }
  swing(k) { this.hiss([900, 1100, 700][k], 0.2, 0.17, 'bandpass', [2600, 2900, 2000][k]); }
  whack() { this.tone(150, 60, 0.12, 0.28, 'triangle'); this.hiss(1100, 0.12, 0.16, 'bandpass', 500); }
  clink() { for (const [f, l] of [[2350, 0.35], [3520, 0.25], [5230, 0.14]]) this.tone(f, f * 0.99, l, 0.035, 'triangle', 0.6); this.hiss(5000, 0.04, 0.1); }
  bell() { for (const [f, v] of [[1047, 0.09], [1568, 0.06], [2093, 0.04]]) this.tone(f, f, 0.7, v, 'sine', 0.8); }
  land(v) { this.tone(110, 45, 0.18, Math.min(0.3, v * 0.03)); this.hiss(500, 0.12, 0.08, 'lowpass'); }
  jump() { this.hiss(700, 0.13, 0.05); }
  sail(on) { this.hiss(on ? 500 : 1000, 0.3, 0.12, 'bandpass', on ? 1400 : 300); }
  // The story: blows, food, coins, finished jobs, and the creatures.
  hurt() { this.tone(320, 120, 0.22, 0.16, 'sawtooth', 0.1); this.hiss(700, 0.14, 0.12, 'bandpass', 260); }
  heal() { [60, 64, 67, 72].forEach((n, i) => this.piano(n, 0.07, i * 0.08)); }
  coin() { this.tone(1319, 1319, 0.09, 0.07, 'triangle', 0.3); this.tone(1760, 1760, 0.24, 0.07, 'triangle', 0.4, 0.07); }
  found() { [72, 76, 79, 84, 88].forEach((n, i) => this.piano(n, 0.06, i * 0.07)); }
  triumph() { [[60, 0], [64, 0.16], [67, 0.32], [72, 0.5], [76, 0.5], [79, 0.5], [84, 0.95]].forEach(([n, t]) => this.piano(n, 0.11, t)); }
  faint() { [64, 60, 57, 52].forEach((n, i) => this.piano(n, 0.08, i * 0.22)); }
  pop() { this.tone(420, 60, 0.2, 0.2, 'triangle', 0.2); this.hiss(2400, 0.22, 0.14, 'bandpass', 500); }
  honk() { for (const k of [0, 0.19]) { this.tone(330, 250, 0.15, 0.10, 'sawtooth', 0.15, k); this.tone(498, 390, 0.13, 0.04, 'square', 0.1, k); } }
  click() { this.tone(2100, 1500, 0.03, 0.04, 'square'); this.tone(1700, 1200, 0.03, 0.04, 'square', 0, 0.07); }
  roar(k = 1) { this.tone(95 * k, 42 * k, 1.3, 0.34, 'sawtooth', 0.6); this.hiss(240, 1.2, 0.3, 'lowpass', 90, 0.5); }
  stomp() { this.tone(78, 32, 0.4, 0.4, 'sine', 0.4); this.hiss(300, 0.25, 0.2, 'lowpass', 90); }
  splash(k = 1) { this.hiss(900, 0.5, 0.14 * k, 'bandpass', 2600, 0.4); this.tone(260, 90, 0.18, 0.08 * k); }
  bite() { this.tone(880, 1320, 0.1, 0.12, 'square', 0.2); this.tone(880, 1320, 0.1, 0.12, 'square', 0.2, 0.16); this.splash(0.6); }
  steam() { this.hiss(3800, 0.9, 0.09, 'highpass', 2600, 0.5); }
  valve() { for (let i = 0; i < 5; i++) this.tone(300 + i * 24, 240 + i * 24, 0.12, 0.07, 'sawtooth', 0.4, i * 0.13); }
  door() { this.tone(170, 90, 0.14, 0.18, 'triangle', 0.4); this.hiss(700, 0.35, 0.05, 'bandpass', 1500, 0.3); }
  tower(n) { for (let i = 0; i < n; i++) for (const [m, v] of [[1, 0.11], [2.01, 0.06], [2.98, 0.03]]) this.tone(262 * m, 261 * m, 2.6, v, 'sine', 0.9, i * 1.4); }
  // Something to listen for, to one side. pan: -1 left, 1 right.
  cue(kind, pan, near) { if (!this.ctx) return; const c = this.ctx, q = c.createStereoPanner?.(), was = this.out; if (q) { q.pan.value = pan; q.connect(was); this.out = q; } const v = 0.02 + 0.10 * near; if (kind === 'giggle') for (let i = 0; i < 5; i++) this.tone(720 + (i % 2) * 160, 640 + (i % 2) * 140, 0.09, v, 'triangle', 0.3, i * 0.11); else this.tone(1568, 1568, 0.3, v * 0.7, 'sine', 0.7); this.out = was; }
  arrive() { [67, 74, 79, 83].forEach((n, i) => this.piano(n, 0.09, i * 0.14)); }
  open() { this.tone(660, 880, 0.09, 0.05, 'triangle', 0.2); }
  // A few loose piano notes with long rests, and birds by day or crickets by night.
  update(dt, speed, gliding, night, below) {
    if (!this.ctx) return; const t = this.ctx.currentTime; this.wind.g.setTargetAtTime(below ? 0.008 : gliding ? 0.10 : 0.014 + speed * 0.0022, t, 0.4); this.wind.f.setTargetAtTime(gliding ? 700 : 380 + speed * 14, t, 0.4);
    if ((this.next -= dt) < 0) { this.next = 5 + Math.random() * 9; if (this.music) { const S = [55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79], i = Math.floor(Math.random() * 5), n = 2 + Math.floor(Math.random() * 4); for (let k = 0; k < n; k++) this.piano(S[Math.min(S.length - 1, Math.max(0, i + Math.floor(Math.random() * 5) + (k > 1 ? 1 : 0)))], 0.045 + Math.random() * 0.03, k * (0.32 + Math.random() * 0.3)); if (Math.random() < 0.5) this.piano([43, 40, 45, 38][this.k++ % 4], 0.05); } }
    if ((this.bird -= dt) < 0) { this.bird = night > 0.5 ? 0.9 + Math.random() : 2.5 + Math.random() * 6; if (below) return; if (night > 0.5) for (let k = 0; k < 4; k++) this.tone(4300, 4250, 0.035, 0.008, 'sine', 0.1, k * 0.06); else { const f = 2300 + Math.random() * 1700; for (let k = 0; k < 2 + Math.random() * 4; k++) this.tone(f * (1 + Math.random() * 0.2), f * (0.8 + Math.random() * 0.4), 0.09, 0.012, 'sine', 0.6, k * 0.13); } }
  }
}
