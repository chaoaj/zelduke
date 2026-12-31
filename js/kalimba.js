// The Kalimba of History: eight metal prongs over a wooden box, played with the number keys 1 to 8. It can be played freely, or used to copy a tune.
// The prongs are laid out like a real kalimba's. The longest and lowest is in the middle, and the notes climb outwards, right and left in turn. So key 4 is the lowest note, then 5, 3, 6, 2, 7, 1 and 8. Together they make one octave.
import { paint, box, cyl } from './rooms.js';
import * as THREE from 'three';

const $ = id => document.getElementById(id), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** The note of each prong, from left to right, as MIDI numbers. To play a tune in another key, change these. */
export const PRONGS = [71, 67, 64, 60, 62, 65, 69, 72];
const NAMES = ['B', 'G', 'E', 'low C', 'D', 'F', 'A', 'high C'], RANK = [...PRONGS].sort((a, b) => a - b), rank = i => RANK.indexOf(PRONGS[i - 1]);
/** The tunes at the three practice room doors, as prong numbers. */
export const ECHOES = [[4, 3, 2], [2, 3, 5, 4], [4, 2, 7, 2, 6]];
/** A made-up tune of n notes that never repeats a note straight away, or jumps too far. */
export const madeUp = n => { const out = [4]; while (out.length < n) { const r = rank(out[out.length - 1]), near = PRONGS.map((_, i) => i + 1).filter(i => { const d = Math.abs(rank(i) - r); return d > 0 && d < 4; }); out.push(near[Math.floor(Math.random() * near.length)]); } return out; };

/** The kalimba itself, a little larger than life, with its middle at (0, 0, 0) and its face towards +z. */
export const shape = () => [box(0.40, 0.46, 0.08, 0, 0, 0, '#8a5a34'), box(0.42, 0.03, 0.09, 0, 0.23, 0, '#5a3820'), box(0.42, 0.03, 0.09, 0, -0.23, 0, '#5a3820'), cyl(0.055, 0.055, 0.012, 0, 0, 0, '#23160c', 20).rotateX(Math.PI / 2).translate(0, -0.11, 0.038), box(0.38, 0.022, 0.03, 0, 0.13, 0.055, '#c39a45'), box(0.38, 0.016, 0.022, 0, 0.17, 0.05, '#7f888f'), ...PRONGS.map((_, i) => { const l = 0.31 - rank(i + 1) * 0.02; return paint(new THREE.BoxGeometry(0.028, l, 0.008).translate((i - 3.5) * 0.046, 0.2 - l / 2, 0.066), i === 3 ? '#e0b64c' : '#d5dade'); })];

export class Kalimba {
  // o: sound, options, open(id)
  constructor(o) {
    Object.assign(this, o); this.tune = null; this.at = 0; this.miss = 0; this.timers = []; const row = $('prongs'), box = $('kalimba');
    this.keys = PRONGS.map((_, i) => { const n = i + 1, b = document.createElement('button'); b.className = 'prong'; b.tabIndex = n === 4 ? 0 : -1; b.style.setProperty('--short', rank(n)); b.setAttribute('aria-label', `${n}, ${NAMES[i]}`); b.innerHTML = `<b>${n}</b><span>${NAMES[i].slice(-1)}</span>`; row.append(b);
      // A click with no pointer behind it comes from Enter, Space, a controller or a screen reader.
      b.addEventListener('click', e => { if (e.detail === 0) this.pluck(n); }); return b; });
    // Sound on the press, not the release. The whole column counts, down to the wood below a short prong.
    row.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); const r = row.getBoundingClientRect(), n = Math.min(8, Math.max(1, Math.ceil((e.clientX - r.left) / r.width * 8))); this.focus(n); this.pluck(n); });
    box.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const d = /^(?:Digit|Numpad)([1-8])$/.exec(e.code), here = this.keys.indexOf(document.activeElement);
      if (d) { e.preventDefault(); if (!e.repeat) this.pluck(+d[1]); } else if (here >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); this.focus((here + (e.key === 'ArrowRight' ? 1 : 7)) % 8 + 1); }
    });
    $('kalhear').onclick = () => { this.listen(); this.focus(4); }; $('kalshow').onchange = () => { this.help = $('kalshow').checked; this.mark(); if (this.tune && this.help && !this.playing) this.say(`Next is ${this.tune[this.at]}.`); };
    box.addEventListener('close', () => { this.quiet(); this.tune = null; });
  }
  focus(n) { this.keys.forEach((b, i) => { b.tabIndex = i === n - 1 ? 0 : -1; }); this.keys[n - 1].focus({ preventScroll: true }); }
  say(t) { $('kalsay').textContent = t; }
  quiet() { this.timers.forEach(clearTimeout); this.timers = []; this.playing = false; for (const b of this.keys) b.classList.remove('lit'); }
  // Sound one prong and light it for a moment.
  ring(n) { this.sound.kalimba(PRONGS[n - 1]); const b = this.keys[n - 1]; b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); clearTimeout(b.off); b.off = setTimeout(() => b.classList.remove('lit'), 420); }
  mark() { const next = this.tune && !this.playing && (this.help || this.miss > 1) ? this.tune[this.at] : 0; this.keys.forEach((b, i) => b.classList.toggle('next', i + 1 === next)); return next; }
  show(title, words, tune) {
    this.quiet(); this.tune = tune; this.at = this.miss = 0; $('kalimba').classList.toggle('calm', this.options.calm); this.help = $('kalshow').checked = !!this.options.slow; $('kaltitle').textContent = title; $('kalwords').textContent = words; $('kaltune').hidden = !tune; $('kaldone').textContent = 'Close'; this.say(''); this.mark(); this.open('kalimba'); this.focus(4);
  }
  /** Play whatever you like. first: a prong to start with. */
  free(first) { this.show('The Kalimba of History', 'Press 1 to 8, or tap a prong. 4 is the lowest note, and they climb outwards from there.', null); if (first) { this.focus(first); this.pluck(first); } }
  /** Copy a tune. won(): what happens when every note is right. */
  echo(title, tune, won) { this.show(title, 'Listen, then play the same notes. Take as long as you like. A wrong note costs nothing.', tune); this.won = won; this.listen(700); }
  listen(wait = 250) {
    if (!this.tune) return; this.quiet(); this.playing = true; this.at = this.miss = 0; this.mark(); this.say('Listen…'); const gap = this.options.slow ? 1300 : 800, later = (f, t) => this.timers.push(setTimeout(f, t));
    this.tune.forEach((n, i) => later(() => { this.ring(n); this.say(`Note ${i + 1}: ${n}`); }, wait + i * gap)); later(() => { this.playing = false; const next = this.mark(); this.say(`Your turn. Play ${many(this.tune.length, 'note')}.${next ? ` The first is ${next}.` : ''}`); }, wait + this.tune.length * gap);
  }
  pluck(n) {
    if (this.playing) this.quiet(); this.ring(n); if (!this.tune) return this.say(`${n}, ${NAMES[n - 1]}`); const T = this.tune;
    if (n !== T[this.at]) { this.miss++; const next = this.mark(); return this.say(`${n} isn’t it. ${next ? `Note ${this.at + 1} is ${next}.` : `Try note ${this.at + 1} again.`}`); }
    this.at++; this.miss = 0; if (this.at < T.length) { const next = this.mark(); return this.say(`${n} is right. ${this.at} of ${T.length}.${next ? ` Next is ${next}.` : ''}`); }
    this.tune = null; this.mark(); $('kaltune').hidden = true; this.timers.push(setTimeout(() => this.sound.found(), 450)); this.say(`${n} is right. That is the whole tune! ${this.won() || ''}`); $('kaldone').textContent = 'Carry on';
  }
}
