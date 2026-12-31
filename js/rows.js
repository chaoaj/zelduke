// The rules of three in a row inside a 3 x 3 x 3 cube, and how the computer picks a move. Nothing here draws anything.
// A cell is a number from 0 to 26: nine to a level from the ground up, three to a row from the back, and left to right. The middle one, 13, holds the lantern, so nobody can take it.
export const LANTERN = 13;
/** Every line of three that doesn't pass through the lantern: 36 of them. */
export const LINES = []; for (let i = 0; i < 27; i++) for (let d = 1; d < 27; d++) { const at = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)], way = [d % 3 - 1, Math.floor(d / 3) % 3 - 1, Math.floor(d / 9) - 1], q = [0, 1, 2].map(k => at.map((v, j) => v + way[j] * k)); if (!q.every(p => p.every(v => v >= 0 && v < 3))) continue; const l = q.map(p => p[0] + p[1] * 3 + p[2] * 9); if (l[0] < l[2] && !l.includes(LANTERN)) LINES.push(l); }
export const winner = b => LINES.find(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]) || null;
export const open = b => b.map((v, i) => v || i === LANTERN ? -1 : i).filter(i => i >= 0);
/** The cells where `who` can finish a line right now. */
export const wins = (b, who) => [...new Set(LINES.flatMap(l => { const mine = l.filter(i => b[i] === who).length, free = l.filter(i => !b[i]); return mine === 2 && free.length === 1 ? free : []; }))];
const value = (b, i, who) => LINES.reduce((s, l) => { if (!l.includes(i)) return s; const mine = l.filter(k => b[k] === who).length, theirs = l.filter(k => b[k] && b[k] !== who).length; return s + (theirs && mine ? 0 : theirs ? 2 + theirs * 3 : 1 + mine * 4); }, 0);
/** A move for `who`. keen: play well. If not, it often misses things. */
export function pick(b, who, keen = true, random = Math.random) {
  const them = 3 - who, free = open(b), any = list => list[Math.floor(random() * list.length)], now = wins(b, who), stop = wins(b, them); if (now.length && (keen || random() < 0.75)) return any(now); if (stop.length && (keen || random() < 0.6)) return any(stop);
  if (!keen && random() < 0.45) return any(free); let best = [], top = -1e9;
  for (const i of free) { b[i] = who; let s = value(b.map((v, k) => k === i ? 0 : v), i, who); const mine = wins(b, who).length; if (mine > 1) s += 200; if (keen && mine === 0) for (const j of open(b)) { b[j] = them; if (wins(b, them).length > 1) s -= 6; b[j] = 0; } b[i] = 0; if (s > top + 1e-9) { top = s; best = [i]; } else if (Math.abs(s - top) < 1e-9) best.push(i); } return any(best);
}
const LEVELS = ['Bottom', 'Middle', 'Top'], ROWS = ['back', 'middle', 'front'], COLS = ['left', 'center', 'right'];
/** A cell in words, such as "Top level, back left". */
export const name = i => { const r = ROWS[Math.floor(i / 3) % 3], c = COLS[i % 3]; return `${LEVELS[Math.floor(i / 9)]} level, ${r === 'middle' && c === 'center' ? 'center' : `${r} ${c}`}`; };
