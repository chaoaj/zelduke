// The secret behind door 257 in King Hall: a small two-dimensional game, drawn in big pixels like the arcade machines of the early 1980s.
// Blocks slide past in rows and sink towards you. Shoot a gap in them and climb through it, into the light at the top. Three levels.
// It runs in its own window with its own clock, and this file is only fetched when you first knock.
import { clamp } from './util.js';
import { readPad } from './pad.js';

const $ = id => document.getElementById(id), W = 256, H = 224, BW = 16, BH = 9, GAP = 13, TOP = 46, FLOOR = H - 10;
const ROWS = ['#5ee0c8', '#f0c43c', '#ff8f6b', '#b58cff', '#8fd06a', '#ff9fc4', '#8cc8ff'], LEVELS = [{ rows: 4, slide: 11, sink: 1.5, bits: 2.6 }, { rows: 5, slide: 17, sink: 2.1, bits: 1.9 }, { rows: 6, slide: 23, sink: 2.7, bits: 1.35 }];
// Bowers, eleven pixels wide, from behind. r: red, d: dark red, k: skin, b: boots, w: bow
const MAN = ['....rrr....', '...rrrrr...', '...rdddr..w', '..rrrrrrr.w', '.krrrrrrrkw', '.krrdddrr.w', '..rrrrrrr.w', '..rrrrrrr.w', '...rrrrr...', '...bb.bb...', '...bb.bb...'], INK = { r: '#ff5a4a', d: '#a32b22', k: '#f3c9a0', b: '#b88757', w: '#f7f2e8' };

export class Arcade {
  // o: sound, options, open(dialog id), won(): a sentence about the reward
  constructor(o) {
    Object.assign(this, o, { keys: new Set(), on: false, auto: false }); this.c = $('arcadeview'); this.x = this.c.getContext('2d'); const d = $('arcade');
    const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'f', KeyE: 'f', Enter: 'f', KeyG: 'f' };
    d.addEventListener('keydown', e => { const k = KEY[e.code]; if (!k || (k === 'f' && e.target.closest('button,input,summary'))) return; e.preventDefault(); this.keys.add(k); this.hand(); }); d.addEventListener('keyup', e => this.keys.delete(KEY[e.code])); addEventListener('blur', () => this.keys.clear());
    // Touch or mouse: he follows your finger, and shoots while you hold it down.
    const at = e => { const r = this.c.getBoundingClientRect(); this.drag = [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H - (e.pointerType === 'mouse' ? 0 : 16)]; };
    this.c.addEventListener('pointerdown', e => { e.preventDefault(); this.c.setPointerCapture(e.pointerId); this.c.focus(); at(e); this.hand(); }); this.c.addEventListener('pointermove', e => { if (this.drag) at(e); }); for (const n of ['pointerup', 'pointercancel']) this.c.addEventListener(n, () => { this.drag = null; });
    $('arcadeauto').addEventListener('change', e => { this.auto = e.target.checked; this.c.focus(); }); $('arcadego').onclick = () => { if (this.state === 'won') return d.close(); this.begin(this.state === 'next' ? this.level + 1 : this.level); this.c.focus(); };
    d.addEventListener('close', () => { this.on = false; this.keys.clear(); this.drag = null; });
  }
  hand() { if (!this.auto) return; this.auto = false; $('arcadeauto').checked = false; }      // you take over as soon as you touch the controls
  say(t) { $('arcadesay').textContent = t; }
  start() { this.auto = false; $('arcadeauto').checked = false; this.open('arcade'); this.on = true; this.begin(0); this.c.focus(); this.last = performance.now(); const go = now => { if (!this.on) return; requestAnimationFrame(go); this.frame(Math.min(0.05, (now - this.last) / 1000)); this.last = now; }; requestAnimationFrame(go); }
  begin(level) {
    const L = this.L = LEVELS[level]; this.level = level; this.state = 'play'; this.hearts = 3; this.p = { x: W / 2, y: H - 22 }; this.shots = []; this.bits = []; this.cool = this.safe = this.t = 0; this.bitT = 2; this.sunk = 0; this.told = 0; this.burst = [];
    this.rows = [...Array(L.rows)].map((_, i) => ({ c: ROWS[(i + level) % ROWS.length], off: i * 5, v: (i % 2 ? -1 : 1) * L.slide * (1 - i * 0.06), b: Array(W / BW).fill(1) })); $('arcadego').hidden = true;
    this.say(`Level ${level + 1} of 3. Shoot a gap in the blocks, then climb through it to the light. 3 hearts.`);
  }
  y(i) { return TOP + this.sunk + i * GAP; }
  // Which block of a row is at x? The rows wrap round at the edges.
  cell(r, x) { return Math.floor((((x - r.off) % W) + W) % W / BW); }
  solid(x, y, hw = 5, hh = 5) { for (let i = 0; i < this.rows.length; i++) { const r = this.rows[i], top = this.y(i); if (y + hh <= top || y - hh >= top + BH) continue; for (const e of [-hw, 0, hw]) if (r.b[this.cell(r, x + e)]) return i + 1; } return 0; }
  clearAbove(x) { return this.rows.every((r, i) => this.y(i) > this.p.y || ![-6, 0, 6].some(e => r.b[this.cell(r, x + e)])); }

  frame(dt) { if (this.state === 'play') for (let left = dt; left > 0; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); else this.t += dt; this.draw(); }
  step(dt) {
    const k = this.options.slow ? 0.6 : 1, h = dt * k, p = this.p, L = this.L; this.t += dt; this.cool -= dt; this.safe -= dt;
    let dx = (this.keys.has('r') ? 1 : 0) - (this.keys.has('l') ? 1 : 0), dy = (this.keys.has('d') ? 1 : 0) - (this.keys.has('u') ? 1 : 0), fire = this.keys.has('f');
    const g = [...(navigator.getGamepads?.() || [])].find(q => q?.connected); if (g) { const r = readPad(g); if (Math.hypot(r.lx, r.ly) > 0.3) { dx = r.lx; dy = r.ly; this.hand(); } if (r.buttons[2] > 0.5 || r.buttons[7] > 0.3) { fire = true; this.hand(); } }
    if (this.drag) { const [a, b] = [this.drag[0] - p.x, this.drag[1] - p.y], d = Math.hypot(a, b); if (d > 2) { dx = a / Math.max(d, 8); dy = b / Math.max(d, 8); } fire = true; } if (this.auto) [dx, dy, fire] = this.think();
    const n = Math.hypot(dx, dy); if (n > 1) { dx /= n; dy /= n; }
    // The rows slide and sink. Blocks push him along, and the floor stops him.
    this.sunk += L.sink * h; for (const r of this.rows) r.off = (r.off + r.v * h + W) % W; const nx = clamp(p.x + dx * 88 * dt, 7, W - 7), ny = clamp(p.y + dy * 88 * dt, 8, FLOOR - 5); if (!this.solid(nx, p.y)) p.x = nx; if (!this.solid(p.x, ny)) p.y = ny;
    const inside = this.solid(p.x, p.y); if (inside) { const r = this.rows[inside - 1], s = Math.sign(r.v), x = clamp(p.x + r.v * h + s * 0.4, 7, W - 7); if (!this.solid(x, p.y)) p.x = x; else if (!this.solid(p.x, p.y + 2)) p.y += 1.5; else if (!this.solid(p.x, p.y - 2)) p.y -= 1.5; else p.y += 40 * dt; if (p.y > FLOOR - 5) { p.y = FLOOR - 5; this.sunk -= 34; this.hit('The blocks reach you. They jump back up.'); } }
    if (fire && this.cool <= 0 && this.shots.length < 3) { this.cool = 0.19; this.shots.push([p.x + 4, p.y - 7]); this.sound.tone(880, 300, 0.07, 0.03, 'square'); }
    for (const s of this.shots) { s[1] -= 230 * dt; this.rows.forEach((r, i) => { const y = this.y(i); if (!s.gone && s[1] > y && s[1] < y + BH + 4) { const c = this.cell(r, s[0]); if (r.b[c]) { r.b[c] = 0; s.gone = true; this.pop(s[0], y + 4, r.c); this.sound.tone(300 + i * 60, 90, 0.08, 0.05, 'square'); } } }); for (const b of this.bits) if (!b.gone && Math.abs(b.x - s[0]) < 6 && Math.abs(b.y - s[1]) < 7) { b.gone = s.gone = true; this.pop(b.x, b.y, '#ffffff'); this.sound.tone(520, 160, 0.06, 0.04, 'square'); } }
    this.shots = this.shots.filter(s => !s.gone && s[1] > 30);
    // Loose bits, a 0 or a 1, drop from the top.
    if ((this.bitT -= h) < 0) { this.bitT = L.bits * (0.7 + Math.random() * 0.6); this.bits.push({ x: clamp(p.x + (Math.random() - 0.5) * 130, 10, W - 10), y: this.y(this.rows.length) + 2, v: 34 + this.level * 9, n: Math.random() < 0.5 ? '0' : '1' }); } for (const b of this.bits) { b.y += b.v * h; if (!b.gone && this.safe <= 0 && Math.abs(b.x - p.x) < 7 && Math.abs(b.y - p.y) < 8) { b.gone = true; this.hit('A loose bit hits you.'); } } this.bits = this.bits.filter(b => !b.gone && b.y < H);
    for (const q of this.burst) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; } this.burst = this.burst.filter(q => q.t > 0);
    if (this.state !== 'play') return; if (p.y < TOP + this.sunk - 7 && p.y < this.y(0)) return this.through();
    // Say when there is a way up, and on which side.
    if ((this.told -= dt) < 0) { let best = null; for (let x = 8; x < W - 7; x += 4) if (this.clearAbove(x) && (best === null || Math.abs(x - p.x) < Math.abs(best - p.x))) best = x; if (best !== null && !this.auto) { this.told = 5; this.say(`There is a way through${Math.abs(best - p.x) < 8 ? ' right above you' : best < p.x ? ' to your left' : ' to your right'}. Climb!`); } else this.told = 0.3; }
  }
  pop(x, y, c) { if (!this.options.calm) for (let i = 0; i < 6; i++) this.burst.push({ x, y, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90, t: 0.3, c }); }
  hit(t) { this.safe = 1.6; this.sound.hurt(); if (--this.hearts > 0) return this.say(`${t} ${this.hearts} ${this.hearts === 1 ? 'heart' : 'hearts'} left.`); this.state = 'lost'; this.say(`${t} Out of hearts. The machine is in no hurry. Try again.`); this.button('Try again'); }
  through() { this.sound.found(); if (this.level < 2) { this.state = 'next'; this.say(`You climb into the light. Level ${this.level + 1} is done.`); return this.button('Next level'); } this.state = 'won'; this.sound.triumph(); this.say(`You reach the middle of the machine. It thinks for a while, then prints one line: “Visitor is not a bug.” ${this.won()}`); this.button('Step back into the hall'); }
  button(t) { const b = $('arcadego'); b.textContent = t; b.hidden = false; b.focus(); }
  // "Let Bowers play": go under the thinnest place, shoot, and climb when the way is open.
  think() {
    const p = this.p, near = this.bits.find(b => Math.abs(b.x - p.x) < 11 && b.y < p.y && p.y - b.y < 34); let best = null; for (let x = 10; x < W - 9; x += 3) { const n = this.rows.reduce((t, r, i) => t + (this.y(i) > p.y ? 0 : [-7, 7].filter(e => r.b[this.cell(r, x + e)]).length), 0) * 30 + Math.abs(x - p.x); if (!best || n < best.n) best = { n, x }; }
    const open = this.clearAbove(p.x), dx = clamp((best.x - p.x) / 4, -1, 1); if (near && !open) return [near.x > p.x ? -1 : 1, 0, true]; return [open ? 0 : dx, open ? -1 : p.y < H - 40 && !this.clearAbove(p.x) ? 0.6 : 0, true];
  }

  // ---------- THE PICTURE ----------
  draw() {
    const x = this.x, p = this.p, calm = this.options.calm, s = calm ? 0 : this.t * 9 % 16, R = Math.round; x.fillStyle = '#0b0616'; x.fillRect(0, 0, W, H); x.fillStyle = '#23184a'; for (let i = 0; i <= W; i += 16) x.fillRect(i, 30, 1, H); for (let j = 30 + s; j < H; j += 16) x.fillRect(0, R(j), W, 1);
    // The light at the top, and the eye of the machine in it, which watches you.
    x.fillStyle = '#3a2c7a'; x.fillRect(0, 0, W, 30); x.fillStyle = '#f7f2e8'; x.fillRect(0, 28, W, 2); const ex = W / 2; for (const [w, h, c] of [[64, 16, '#1a0a2e'], [54, 20, '#1a0a2e'], [40, 24, '#1a0a2e'], [56, 12, '#f7f2e8'], [46, 16, '#f7f2e8'], [32, 20, '#f7f2e8']]) { x.fillStyle = c; x.fillRect(ex - w / 2, 14 - h / 2, w, h); } const look = R(clamp((p.x - ex) / 9, -12, 12)); x.fillStyle = '#4a2380'; x.fillRect(ex + look - 7, 6, 14, 16); x.fillStyle = '#f0c43c'; x.fillRect(ex + look - 4, 9, 8, 10); x.fillStyle = '#0b0616'; x.fillRect(ex + look - 2, 11, 4, 6);
    for (let i = 0; i < 3; i++) { x.fillStyle = i < this.hearts ? '#ff8f9c' : '#5d4f8a'; for (const [a, b, w, h] of [[0, 1, 3, 3], [4, 1, 3, 3], [0, 3, 7, 2], [1, 5, 5, 1], [2, 6, 3, 1]]) x.fillRect(8 + i * 10 + a, 8 + b, w, h); } x.fillStyle = '#f7f2e8'; x.font = '700 10px "Atkinson Hyperlegible", sans-serif'; x.textAlign = 'right'; x.fillText(`Level ${this.level + 1}`, W - 8, 16);
    this.rows.forEach((r, i) => { const y = R(this.y(i)); if (y > H) return; r.b.forEach((on, k) => { if (!on) return; for (const wrap of [0, -W]) { const a = R(r.off + k * BW + wrap); if (a > W || a < -BW) continue; x.fillStyle = r.c; x.fillRect(a + 1, y, BW - 2, BH); x.fillStyle = '#0b0616'; x.fillRect(a + 3 + (i % 3) * 3, y + 3, 4, 3); x.fillStyle = '#ffffff66'; x.fillRect(a + 1, y, BW - 2, 1); } }); });
    x.fillStyle = '#ffffff'; for (const q of this.shots) x.fillRect(R(q[0]), R(q[1]), 2, 6); x.textAlign = 'center'; for (const b of this.bits) { x.fillStyle = '#0b0616'; x.fillRect(R(b.x) - 5, R(b.y) - 6, 10, 12); x.strokeStyle = '#ffe08a'; x.strokeRect(R(b.x) - 4.5, R(b.y) - 5.5, 9, 11); x.fillStyle = '#ffe08a'; x.fillText(b.n, R(b.x), R(b.y) + 4); } for (const q of this.burst) { x.fillStyle = q.c; x.fillRect(R(q.x), R(q.y), 2, 2); }
    // After a hit he is see-through for a moment, instead of flashing.
    x.globalAlpha = this.safe > 0 ? 0.5 : 1; MAN.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') { x.fillStyle = INK[c]; x.fillRect(R(p.x) - 5 + i, R(p.y) - 6 + j, 1, 1); } })); x.globalAlpha = 1; x.fillStyle = '#5ee0c8'; x.fillRect(0, FLOOR + 1, W, 1);
  }
}
