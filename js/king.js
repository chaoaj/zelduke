// King Hall's own quest: three machines to restart, and the Glitch. The floors are in js/kingplans.js, js/dungeon.js runs them, and the puzzles are in js/labs.js.
import { box, cyl, ball } from './rooms.js';
import { FLOORS, NAMES } from './kingplans.js';
import { U, V } from './dungeon.js';
import { makeBeetle, makeGlitch } from './foes.js';
import { Labs } from './labs.js';

const PURPLE = '#4a2480', BLACK = '#23262b', STEEL = '#8b9096', TOP = '#2d3035';
export class King {
  constructor(story, dungeon) {
    this.g = story; this.labs = new Labs(story); this.site = dungeon.open({ key: 'king', name: 'King Hall', hall: 'King Hall', type: 'king', ids: Object.keys(FLOORS), plans: FLOORS, names: NAMES, furnish: id => this.furnish(id), leave: key => story.leaveBy(key), note: (id, n, to) => to.includes('kh0') && /northeast/.test(n) ? 'The basement under King does not join EnGeo’s ground floor.' : /middle/.test(n) ? 'These stairs stop at the second floor.' : id === 'kh3' || id === 'kh4' || to.includes('kh3') || to.includes('kh4') ? `The third floor ${to.includes('kh4') || id === 'kh4' ? 'here is the EnGeo side. It does not join King’s.' : 'here is King’s side. It does not join EnGeo’s.'}` : '' }); const S = story;
    const rm = (id, n) => { const q = FLOORS[id].rooms.find(r => r[4] === n), front = q[6] || 'n', cx = U((q[0] + q[1]) / 2), cz = V((q[2] + q[3]) / 2); return { room: id, x: front === 'w' ? U(q[0]) + 1.9 : front === 'e' ? U(q[1]) - 1.9 : cx, z: front === 'n' ? V(q[2]) + 1.9 : front === 's' ? V(q[3]) - 1.9 : cz, front }; };
    this.spots = { robot: rm('kh2', '248'), binary: rm('kh4', '3010'), light: rm('kh1', '1262'), boss: rm('kh2', '2301') };
    for (const [k, n] of [['robot', 'the robot'], ['binary', 'the switchboard'], ['light', 'the laser table']]) S.things.push({ ...this.spots[k], r: 2.2, verb: 'use', n, short: 'Use', act: () => { if (!S.step('king')) return S.say('It is switched off. Someone at the front doors may know why.', 5); this.labs.start(k, S.s.f['fix' + k], () => this.fixed(k)); } });
  }
  /** Where an outside door leads: which floor, and where you stand. */
  static way(key) { for (const id in FLOORS) for (const [x, y, k] of FLOORS[id].outs) if (k === key) return { id, at: [U(x), V(y), { main: Math.PI / 2, court: Math.PI, lane: -Math.PI / 2, north: 0, link: 0, south: Math.PI, dock: Math.PI / 2, dockk: 0 }[key]] }; }
  fixed(k) { const S = this.g, f = S.s.f; if (f['fix' + k]) return ''; f['fix' + k] = 1; const n = ['robot', 'binary', 'light'].filter(q => f['fix' + q]).length; S.pay(10); if (n === 3) S.next('king', true); S.save(); if (n === 3 && S.room.plan.id === 'kh2') { this.block.off = true; S.furnishAgain(); } else this.machine(k, true); return n === 3 ? 'All three machines are running. Something heavy unlocks in the big auditorium, room 2301, on the second floor.' : `${3 - n} ${n === 2 ? 'machine' : 'machines'} to go. You find 10 coins.`; }
  /** One of the three machines, switched off or on. */
  machine(k, again) {
    const S = this.g, R = S.room, p = this.spots[k];
      const on = S.s.f['fix' + k], lamp = on ? '#4fd07a' : '#e0503a', glow = on ? '#5ee0c8' : '#4a4f57', face = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[p.front], [dx, dz] = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[p.front], x = p.x + dx * 1.0, z = p.z + dz * 1.0;
      const g = k === 'robot' ? [cyl(0.55, 0.6, 0.5, 0, 0.25, 0, '#5a4632', 24), cyl(0.56, 0.56, 0.05, 0, 0.52, 0, TOP, 24), box(0.5, 0.42, 0.42, 0, 0.86, 0, '#d5dade'), box(0.36, 0.28, 0.3, 0, 1.24, 0, '#d5dade'), box(0.28, 0.12, 0.05, 0, 1.26, 0.15, glow), cyl(0.012, 0.012, 0.2, 0, 1.47, 0, STEEL, 6), ball(0.045, 0, 1.6, 0, lamp), box(0.22, 0.14, 0.04, 0, 0.88, 0.22, PURPLE), ...[-1, 1].flatMap(s => [cyl(0.13, 0.13, 0.1, 0, 0, 0, BLACK, 16).rotateZ(Math.PI / 2).translate(s * 0.3, 0.68, 0.05), box(0.08, 0.3, 0.08, s * 0.32, 0.92, 0.05, STEEL)])]
        : k === 'binary' ? [box(2.4, 1.7, 0.4, 0, 0.95, -0.2, '#3d434b'), box(2.5, 0.12, 0.5, 0, 0.06, -0.2, BLACK), box(2.2, 0.35, 0.05, 0, 1.5, 0.01, BLACK), ...[...Array(6)].flatMap((_, i) => [box(0.24, 0.42, 0.05, -0.9 + i * 0.36, 0.95, 0.01, '#d5dade'), box(0.07, 0.18, 0.1, -0.9 + i * 0.36, on && [1, 0, 1, 0, 1, 0][i] ? 1.03 : 0.87, 0.06, BLACK), ball(0.05, -0.9 + i * 0.36, 1.5, 0.05, on && [1, 0, 1, 0, 1, 0][i] ? '#4fd07a' : lamp)])]
        : [box(2.0, 0.8, 1.1, 0, 0.42, -0.1, '#4a4f57'), box(2.1, 0.08, 1.2, 0, 0.86, -0.1, TOP), box(0.4, 0.14, 0.16, -0.75, 0.99, 0.2, PURPLE), ...[[-0.35, 0.2], [-0.35, -0.3], [0.3, -0.3], [0.3, -0.5]].map(([a, b]) => box(0.22, 0.2, 0.03, 0, 0, 0, '#bfe6f2').rotateY(0.785).translate(a, 1.0, b)), cyl(0.07, 0.07, 0.24, 0.8, 1.0, -0.5, lamp, 14), ...(on ? [box(0.3, 0.02, 0.02, -0.5, 1.0, 0.2, '#ff7a68'), box(0.02, 0.02, 0.5, -0.35, 1.0, -0.05, '#ff7a68'), box(0.65, 0.02, 0.02, -0.02, 1.0, -0.3, '#ff7a68'), box(0.02, 0.02, 0.2, 0.3, 1.0, -0.4, '#ff7a68'), box(0.5, 0.02, 0.02, 0.55, 1.0, -0.5, '#ff7a68')] : [])];
      if (again) { const o = this.made?.[k]; o?.removeFromParent(); S.props = S.props.filter(q => q !== o); o?.geometry.dispose(); } const m = S.prop(g, x, z); m.rotation.y = face; (this.made ||= {})[k] = m; if (again) return; R.post(x, z, k === 'robot' ? 0.55 : 0.6, 1.4); if (k !== 'robot') for (const e of [-0.7, 0.7]) R.post(x + (dz ? e : 0), z + (dx ? e : 0), 0.5, 1.4);
  }
  /** What belongs in a floor besides its furniture. */
  furnish(id) {
    const S = this.g, R = S.room, st = S.step('king');
    const bug = (x, y, more = {}) => { const b = (more.big ? makeGlitch : makeBeetle)(S, { x: U(x), z: V(y), room: id, name: 'A bug', tint: '#3f9d8c', ...more, onDown: () => { more.big ? this.beaten() : (S.pay(2), S.say('The bug bursts into loose bits. You find 2 coins.', 3)); } }); S.foes.push(b); S.targets.push(b); return b; };
    if (st >= 1 && st < 3) for (const [x, y] of { kh1: [[323, 340], [323, 620], [689, 380], [886, 380], [1080, 330], [1412, 600]], kh2: [[330, 340], [700, 380], [893, 370], [1090, 360], [480, 500]], kh3: [[330, 330], [260, 220], [190, 500]], kh4: [[787, 275], [886, 380], [1000, 472]], kh0: [[700, 515], [691, 330], [590, 500], [290, 240], [1000, 500]] }[id]) bug(x, y);
    for (const [k, p] of Object.entries(this.spots)) if (p.room === id && k !== 'boss') this.machine(k);
    if (id === 'kh2') { const q = FLOORS.kh2.rooms.find(r => r[4] === '2301'); const [x, y] = FLOORS.kh2.doors.find(d => d[2] === 'z' && Math.abs(d[1] - q[2]) < 9 && d[0] > q[0] && d[0] < q[1]), w = 1.15, g = [box(2.3, 2.34, 0.12, 0, 1.17, 0, '#5a3c8c'), box(0.06, 2.3, 0.14, 0, 1.15, 0, BLACK), box(0.3, 0.3, 0.16, -0.4, 1.2, 0, '#e0b64c')]; const door = S.prop(g, U(x), V(y)), o = R.solid(U(x) - w, U(x) + w, V(y) - 0.12, V(y) + 0.12, 2.4); this.block = o; if (st >= 2) { door.visible = false; o.off = true; } if (st === 2) { const cx = (q[0] + q[1]) / 2 + 20, cz = q[2] + 78; bug(cx, cz, { name: 'The Glitch', tint: '#7a3fd0', big: 2.6, hp: 14, speed: 2.5, sight: 16, bite: 2, reach: 1.9, wind: 0.7, size: 1.0 }); for (const e of [-52, 52]) bug(cx + e, cz + 8); } }
  }
  beaten() { const S = this.g; if (S.step('king') !== 2) return; S.next('king', true); S.sound.triumph(); S.say('The Glitch stops, flickers and falls apart. The lights along the hall come back. Tell Dr. Quill.', 7); }
}
