// Three in a row inside the cube outside Duke Hall: the window with its three boards, and taking turns with the sculptor. The rules are in js/rows.js, and the pieces in the sculpture itself are in js/cubes.js.
import { LANTERN, winner, open, wins, pick, name } from './rows.js';

const $ = id => document.getElementById(id), HUES = ['', 'you', 'her'], LEVELS = ['Bottom level', 'Middle level', 'Top level'];
export class ThreeInRow {
  // o: sound, options, open(id), show(cells, won), ended(result)
  constructor(o) {
    Object.assign(this, o); this.b = Array(27).fill(0); this.timer = 0; const box = $('cubeboards');
    this.cells = []; LEVELS.forEach((t, l) => { const g = document.createElement('div'), h = document.createElement('h3'), grid = document.createElement('div'); g.setAttribute('role', 'group'); h.id = `cube-l${l}`; h.textContent = t; g.setAttribute('aria-labelledby', h.id); grid.className = 'nine'; g.append(h, grid); box.append(g); for (let i = l * 9; i < l * 9 + 9; i++) { const b = document.createElement('button'); b.className = 'cell'; b.onclick = () => this.take(i); grid.append(b); this.cells.push(b); } });
    box.addEventListener('keydown', e => { const at = this.cells.indexOf(document.activeElement); if (at < 0 || e.ctrlKey || e.altKey || e.metaKey) return; const c = at % 3, r = Math.floor(at / 3) % 3, l = Math.floor(at / 9); let to = -1; if (e.key === 'ArrowUp') to = r ? at - 3 : -1; else if (e.key === 'ArrowDown') to = r < 2 ? at + 3 : -1; else if (e.key === 'ArrowLeft') to = c ? at - 1 : l ? at - 7 : -1; else if (e.key === 'ArrowRight') to = c < 2 ? at + 1 : l < 2 ? at + 7 : -1; else if (e.key === 'PageUp') to = l < 2 ? at + 9 : at; else if (e.key === 'PageDown') to = l ? at - 9 : at; else return; e.preventDefault(); if (to >= 0) this.focus(to); });
    $('cubehint').onclick = () => this.hint(); $('cubeagain').onclick = () => this.start(this.keen); $('cube').addEventListener('close', () => { clearTimeout(this.timer); this.show([], []); });
  }
  focus(i) { this.cells.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; }); this.cells[i].focus({ preventScroll: true }); this.here = i; }
  say(t) { $('cubesay').textContent = t; }
  start(keen) { clearTimeout(this.timer); this.keen = keen; this.b.fill(0); this.over = false; this.mine = true; this.last = -1; this.draw(); $('cubeagain').hidden = true; $('cubehint').hidden = false; this.say('You are gold, and you go first.'); this.open('cube'); this.focus(22); }
  draw(won = []) {
    this.cells.forEach((b, i) => { const v = this.b[i], lamp = i === LANTERN; b.className = `cell ${lamp ? 'lamp' : HUES[v]}${i === this.last ? ' last' : ''}${won.includes(i) ? ' won' : ''}`; b.textContent = lamp ? '✦' : v === 1 ? '●' : v === 2 ? '■' : ''; b.setAttribute('aria-label', `${name(i)}: ${lamp ? 'the lantern, which nobody can take' : v === 1 ? 'yours, gold' : v === 2 ? 'Vera’s, violet' : 'empty'}${won.includes(i) ? ', part of the winning line' : ''}`); lamp || v || this.over ? b.setAttribute('aria-disabled', 'true') : b.removeAttribute('aria-disabled'); });
    this.show(this.b, won); $('cubepic').innerHTML = this.picture(won);
  }
  // The whole cube at a slant, to show which chambers sit above each other.
  picture(won) {
    const at = i => { const c = i % 3, r = Math.floor(i / 3) % 3, l = Math.floor(i / 9); return [40 + c * 44 + (2 - r) * 23, 196 - l * 62 - (2 - r) * 15]; }, out = [], line = (a, b) => { const [x, y] = at(a), [u, v] = at(b); out.push(`<path d="M${x} ${y}L${u} ${v}"/>`); };
    for (let i = 0; i < 27; i++) { if (i % 3 < 2) line(i, i + 1); if (Math.floor(i / 3) % 3 < 2) line(i, i + 3); if (i < 18) line(i, i + 9); } const lines = `<g stroke="#8f7cab" stroke-width="1.3">${out.join('')}</g>`, w = won.length ? (() => { const [x, y] = at(won[0]), [u, v] = at(won[2]); return `<path d="M${x} ${y}L${u} ${v}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`; })() : '';
    const order = [...Array(27).keys()].sort((a, b) => Math.floor(a / 3) % 3 - Math.floor(b / 3) % 3 || a - b); return `<svg viewBox="0 0 220 220" aria-hidden="true">${lines}${w}${order.map(i => { const [x, y] = at(i), v = this.b[i]; return i === LANTERN ? `<path d="M${x} ${y - 9}l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#fff"/>` : v === 1 ? `<circle cx="${x}" cy="${y}" r="9.5" fill="#f0c43c" stroke="#1a0a2e" stroke-width="1.5"/>` : v === 2 ? `<rect x="${x - 8.5}" y="${y - 8.5}" width="17" height="17" fill="#c3a2ff" stroke="#1a0a2e" stroke-width="1.5"/>` : `<circle cx="${x}" cy="${y}" r="3" fill="#a68cc9"/>`; }).join('')}</svg>`;
  }
  take(i) {
    this.focus(i); if (this.over) return this.say('This game is over. Choose Play again.'); if (!this.mine) return; if (i === LANTERN) return this.say('The lantern hangs there. Nobody can take the middle.'); if (this.b[i]) return this.say(`${name(i)} is taken.`);
    this.b[i] = 1; this.last = i; this.sound.kalimba(72); if (this.check()) return; this.mine = false; this.draw(); this.say(`You take ${name(i).toLowerCase()}.`); this.timer = setTimeout(() => this.reply(i), this.options.slow ? 1100 : 550);
  }
  reply(was) { const i = pick(this.b, 2, this.keen); this.b[i] = 2; this.last = i; this.sound.kalimba(60); this.mine = true; if (this.check()) return; this.draw(); const soon = wins(this.b, 2).length; this.say(`You took ${name(was).toLowerCase()}. Vera takes ${name(i).toLowerCase()}. ${soon ? 'She has two in a line. ' : ''}Your turn.`); }
  hint() { if (this.over || !this.mine) return; const mine = wins(this.b, 1), hers = wins(this.b, 2), i = mine[0] ?? hers[0] ?? pick(this.b, 1, true); this.say(`${mine.length ? 'You can win at' : hers.length ? 'Block Vera at' : 'A good place is'} ${name(i).toLowerCase()}.`); this.focus(i); }
  check() {
    const w = winner(this.b), full = !open(this.b).length; if (!w && !full) return false; this.over = true; this.draw(w || []); $('cubeagain').hidden = false; $('cubehint').hidden = true; const you = w && this.b[w[0]] === 1, more = this.ended(you ? 'won' : w ? 'lost' : 'draw');
    this.say(w ? `${you ? 'You win' : 'Vera wins'}, with ${w.map(i => name(i).toLowerCase()).join('; ')}. ${more || ''}` : 'Every chamber is full, and nobody has a line.'); setTimeout(() => $('cubeagain').focus({ preventScroll: true }), 40); return true;
  }
}
