// The Quad's halls up close: windows, porches, porticoes, steps, doors, cupolas, dormers, chimneys and planting. They follow Google Street View, aerial
// photos and the Society of Architectural Historians' photos. The walls and roofs come from QUADS in tools/massing.py, by way of data/world.json.
// Each hall has its own space: x runs along its front (to the right as you face it), y is up from its ground floor, and +z comes out of the front.
import * as THREE from 'three';
import { later } from './regions.js';
import { W, heightAt, within, kindAt, KIND } from './world.js';
import { mergeGeometries } from './merge.js';
import { HALL_LOOKS, hallFronts, hallExtras } from './halls.js';
import { stoneWork, archWall, archRing, archPane, hip, STONE, ASHLAR, GLASS, BRICK } from './shapes.js';

const CLEAR = { gallery: 3.4, arcade: 1.5, stone: 2.9, portal: 2.4, stoop: 2.2, columns: 2.0, temple: 1.5 };      // how far each side of a front door the ground floor has no windows

const WHITE = '#e6e1d4', TRIM = '#cfc9ba', PAVE = '#c3bcad', TREAD = '#b6afa0', DARK = '#26292c', TILE = '#a9573c', DOOR = '#e9e4d6', LAMP = '#fff1cc', LEAD = '#5e605f', CREAM = '#ddd5c1', TEAL = '#3f8584', SHADOW = '#4b4e50';

// How each hall's windows go. every: metres from one bay to the next.  rows: one for each floor, from the ground up.
// y: the sill, h: how tall, n: windows side by side, w: how wide each one is, arch: a round top, wall: a white panel up to the window above.
const row = (y, h, n = 2, more = {}) => ({ y, h, n, w: 1.02, ...more });
const two = (lh, n = 2, more = {}) => ({ every: 3.9, rows: [row(0.95, 1.95, n, { wall: true }), row(lh + 0.9, 1.85, n)], ...more });
const three = (lh, n = 2, wall = true, more = {}) => ({ every: 3.7, rows: [row(0.95, 1.75, n, { wall }), row(lh + 0.85, 1.75, n, { wall }), row(lh * 2 + 0.85, 1.7, n)], ...more });
const dorm = { every: 3.5, rows: [row(0.75, 1.7, 2, { arch: true, w: 0.92 }), row(4.4, 1.7, 2), row(7.95, 1.65, 2)], belt: 3.45, small: 1 };
const slits = lh => ({ every: 2.3, rows: [0, 1, 2].map(i => row(lh * i + 0.8, 2.3, 1, { w: 0.62 })) });
const LOOKS = {
  'Wilson Hall': three(3.9, 2, true, { every: 3.9, ends: 3 }), 'Gabbin Hall': two(3.9, 2, { ends: 4 }), 'Keezell Hall': two(3.9, 2, { ends: 4 }), 'Harrison Hall': { every: 4.4, rows: [row(0.95, 1.95, 2, { wall: true }), row(4.75, 1.5, 2, { arch: true, blind: true })] },
  'Harrison Hall Annex': { every: 4.3, rows: [row(0.9, 1.5, 2), row(4.4, 2.2, 2, { arch: true, blind: true, w: 0.95 }), row(9.0, 1.2, 2)], simple: q => q[1] < -31.5, clear: q => Math.abs(q[0]) > 14 }, 'Harper Allen-Lee Hall': two(3.6, 2, { every: 4.1, plain: true }), 'Alger Hall': two(3.6, 2, { every: 4.1, plain: true }), 'Darcus Johnson Hall': two(3.6, 2, { every: 4.1, plain: true }),
  'Wampler Hall': three(3.6), 'Converse Hall': dorm, 'Cleveland Hall': dorm, 'Gifford Hall': three(3.6, 2, false, { every: 3.6, small: 1 }), 'Wayland Hall': three(3.6, 2, false, { every: 3.6, small: 1 }), 'Logan Hall': three(3.6, 2, false, { every: 3.6, small: 1 }),
  'Johnston Hall': two(3.8, 2, { skip: 22.4 }), 'Sheldon Hall': two(3.8, 2, { arches: true }), 'Alumnae Hall': two(3.7), 'Moody Hall': two(3.8, 1, { every: 3.0, plain: true, w: 1.15 }), 'Varner House': { every: 3.6, rows: [row(0.8, 1.6, 2, { w: 0.9 }), row(4.05, 1.5, 1, { w: 1.05 })] },
  'Hoffman Hall': three(3.6, 2, true, { every: 3.6, framed: true }), 'Roop Hall': { every: 3.7, rows: [], strips: true }, 'Miller Hall': slits(4.2), 'Burruss Hall': { every: 3.1, rows: [0, 1, 2].map(i => row(4 * i + 1.0, 1.6, 1, { w: 0.95 })), panels: true },
  'Music Building': three(3.7, 2, false, { every: 4.1, belt: 3.5, small: 1 }), 'Carrier Library': { every: 4.1, rows: [row(0.95, 2.1, 2, { w: 1.1 }), row(5.1, 1.9, 2, { arch: true, w: 1.05 })], belt: 0 }, 'Frye Building': { every: 3.7, rows: [row(1.0, 1.4, 1, { w: 1.3 })] },
};

// The backs of the halls. The way in between Harrison Hall and its annex follows a photo: a stone gable with a tall arched window over a broad stone arch, and louvred dormers.
// No photos of the other backs were found, so they have smaller versions of the same thing where a path leads up to them, or in the middle.
// a, b: the middle of the wall. turn: which way it faces. half: half the gable's width. rise: how tall the gable is, 0 for none. dormers: how far to each side they are.
const BACKS = {
  'Harrison Hall': { a: -5.5, b: -26.65, turn: -Math.PI / 2, half: 3.6, out: 0.5, rise: 3.3, dormers: [4.75, 6.25], deep: 1.7, wide: 2.3, glass: 2.45, flat: 0.55 },
  'Harper Allen-Lee Hall': { a: -1.6, b: -21.8, dormers: [8.5, 13] }, 'Alger Hall': { a: -6.7, b: -20.2, dormers: [8.5] }, 'Gabbin Hall': { a: 0, b: -20.4, dormers: [9.5] }, 'Johnston Hall': { a: 0, b: -15.6, dormers: [9, 15] }, 'Sheldon Hall': { a: 0, b: -15.7, dormers: [8.5] },
  'Alumnae Hall': { a: 0, b: -16.3, rise: 0, dormers: [7.5] }, 'Moody Hall': { a: 0, b: -19.7, rise: 0, dormers: [8] }, 'Converse Hall': { a: 0, b: -19.6, half: 3.1, rise: 2.5, dormers: [9, 15] }, 'Cleveland Hall': { a: 0, b: -19.7, half: 3.1, rise: 2.5, dormers: [9] },
  'Gifford Hall': { a: 0, b: -21.1, half: 3.1, rise: 2.5, dormers: [10, 18] }, 'Wayland Hall': { a: 0, b: -19.2, half: 3.1, rise: 2.5, dormers: [10, 18] }, 'Logan Hall': { a: 0, b: -22.1, half: 3.1, rise: 2.5, dormers: [9, 16] },
};

// Collects flat pieces into one shape. o: where the piece starts. r: the way to its right. n: the way it faces.
export class Sheet {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  face(o, r, n) { this.o = o; this.r = r; this.f = n; return this; }
  at(x, y, z) { const { o, r, f } = this; return [o[0] + r[0] * x + f[0] * z, y, o[1] + r[1] * x + f[1] * z]; }
  poly(pts, nrm, c) { const k = this.p.length / 3, q = new THREE.Color(c), { r, f } = this, n = [r[0] * nrm[0] + f[0] * nrm[2], nrm[1], r[1] * nrm[0] + f[1] * nrm[2]]; for (const v of pts) { this.p.push(...this.at(...v)); this.n.push(...n); this.c.push(q.r, q.g, q.b); } for (let i = 2; i < pts.length; i++) this.i.push(k, k + i - 1, k + i); }
  pane(x0, x1, y0, y1, z, c) { this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], c); }
  slab(x0, x1, y0, y1, z0, z1, c) {      // a box without its back
    this.pane(x0, x1, y0, y1, z1, c); this.poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], c); this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c);
    this.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c); this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c);
  }
  fan(x, y, r0, r1, a0, a1, z, c, n = 6) { const at = (r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; this.poly(r0 ? [at(r0, a), at(r1, a), at(r1, b), at(r0, b)] : [[x, y, z], at(r1, a), at(r1, b)], [0, 0, 1], c); } }
  // A group of n sash windows in one white frame. x: its middle.
  window(x, y, n, w, h, { arch, blind, ring = true, sill = true, z = 0 } = {}) {
    const half = n * w / 2 + 0.06, up = y + h, d = z + 0.09; this.slab(x - half - 0.08, x + half + 0.08, y - 0.08, up + (arch ? 0 : 0.10), z, d, WHITE); if (sill) this.slab(x - half - 0.2, x + half + 0.2, y - 0.22, y - 0.06, z, z + 0.17, TRIM);
    for (let k = 0; k < n; k++) { const m = x + (k - (n - 1) / 2) * w, e = w / 2 - 0.055; for (const [a, b] of [[m - e, m - 0.02], [m + 0.02, m + e]]) for (const [c, g] of [[y + 0.02, y + h / 2 - 0.03], [y + h / 2 + 0.03, up - 0.05]]) this.pane(a, b, c, g, d + 0.012, GLASS); }
    if (arch) { const R = half + 0.08; this.fan(x, up, 0, R, 0, Math.PI, d, WHITE, 12); if (!blind) for (let k = 0; k < 5; k++) this.fan(x, up + 0.05, 0.16, R - 0.13, k * Math.PI / 5 + 0.05, (k + 1) * Math.PI / 5 - 0.05, d + 0.012, GLASS, 2); if (ring) { for (let k = 0; k < 9; k++) this.fan(x, up, R, R + 0.42, k * Math.PI / 9 + 0.012, (k + 1) * Math.PI / 9 - 0.012, z + 0.05, k % 2 ? '#a3a9a8' : '#969d9e', 1); } }
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(this.i); return g; }
}

export function makeQuad({ paint, box, cyl, bar }) {
  const group = new THREE.Group(), mat = stoneWork(), shrubs = [];
  for (const [name, F] of Object.entries(W.fronts)) if (F.fronts) later(name, F.mid[0], F.mid[1], 45, () => {
    const s = Math.sin(F.yaw), c = Math.cos(F.yaw), g = [], sh = new Sheet(), whole = LOOKS[name] || HALL_LOOKS[name], T = F.top, blocks = W.buildings.filter(b => b.n === name || b.o === name);
    const local = (x, z) => { const a = x - F.mid[0], b = z - F.mid[1]; return [c * a - s * b, s * a + c * b]; }, world = (a, b) => [F.mid[0] + c * a + s * b, F.mid[1] - s * a + c * b], land = (a, b) => heightAt(...world(a, b)) - F.y;
    F.max = Math.max(...blocks.flatMap(b => b.p.map(q => Math.abs(local(...q)[0]))));
    // ---------- FRONT DOORS AND PORCHES ----------
    const FRONT = {
      // One long white porch across the whole front, on pairs of columns, with a stone bay rising behind its middle: Harper Allen-Lee, Alger and Darcus Johnson.
      // Alger and Harper Allen-Lee follow JMU's rendering of Alger's new front: a balustrade over the way in, and iron rails. Darcus Johnson follows a photo from when it was Jackson Hall.
      gallery(f) {
        const face = f.b - f.set, back = f.b - f.deep, half = f.w / 2, out = f.b + f.d, plate = (pts, c) => { const [p, q, r] = pts, u = [0, 1, 2].map(i => q[i] - p[i]), v = [0, 1, 2].map(i => r[i] - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); sh.poly(pts, n.map(t => t / l), c); }, seams = (n, p0, p1, q0, q1) => { for (let i = 0; i <= n; i++) { const t = i / n, k = (a, b) => a.map((v, j) => v + (b[j] - v) * t); g.push(bar(k(p0, p1), k(q0, q1), 0.024, f.roof, 3)); } };
        // A beam in three steps along the top of the columns: from one point to another, both straight along x or z.
        const beam = ([x0, z0], [x1, z1]) => { const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = Math.hypot(x1 - x0, z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2, q = (t, h, y) => g.push(box(along ? l + t : t, h, along ? t : l + t, x, y, z, WHITE)); q(0.34, 0.20, 2.92); q(0.40, 0.24, 3.13); q(0.72, 0.13, 3.31); };
        sh.face([0, 0], [1, 0], [0, 1]); floor(f.a, face, f.bay * 2, f.set);
        for (const [x0, x1, e] of [[f.a0, f.a - f.bay, -1], [f.a + f.bay, f.a1, 1]]) {
          const m = (x0 + x1) / 2, w = x1 - x0, end = e < 0 ? x0 : x1, z = f.b + 0.12, l0 = e < 0 ? x0 - 0.25 : x0, l1 = e < 0 ? x1 : x1 + 0.25, up = 4.16; floor(m, back, w, f.deep); g.push(box(w, 0.06, f.deep - 0.4, m, 3.0, (f.b - 0.4 + back) / 2, '#efece2'));
          plate([[l0, 3.38, z], [l1, 3.38, z], [l1, up, back], [l0, up, back]], f.roof); plate([[l0, 3.24, z], [l1, 3.24, z], [l1, 3.38, z], [l0, 3.38, z]], WHITE); seams(Math.round(w / 0.62), [l0 + 0.02, 3.39, z], [l1 - 0.02, 3.39, z], [l0 + 0.02, up + 0.01, back], [l1 - 0.02, up + 0.01, back]); const s1 = [[end + e * 0.25, 3.24, z], [end + e * 0.25, 3.24, back], [end + e * 0.25, up, back], [end + e * 0.25, 3.38, z]]; plate(e > 0 ? s1 : s1.reverse(), WHITE);
          beam([end - e * 0.3, f.b - 0.4], [f.a + e * (half - 0.35), f.b - 0.4]); beam([end - e * 0.3, f.b - 0.4], [end - e * 0.3, back + 0.1]); g.push(box(0.42, 2.82, 0.16, end - e * 0.3, 1.41, back + 0.08, WHITE)); const px = f.a + e * (half + 0.16); g.push(cyl(0.045, 0.045, 3.2, px, 1.6, f.b + 0.06, '#4b3a33', 8), box(0.14, 0.2, 0.14, px, 3.2, f.b + 0.06, '#4b3a33'));
        }
        const c = half - 0.35, front = out - 0.4; beam([f.a - c, front], [f.a + c, front]); for (const e of [-1, 1]) beam([f.a + e * c, f.b - 0.4], [f.a + e * c, front]); g.push(box(f.w - 0.7, 0.06, out - face - 0.4, f.a, 3.02, (front + face) / 2, '#efece2'));
        if (f.over === 'rail') {      // a flat roof with a white balustrade
          const y = 3.44, d = out - face + 0.05; g.push(box(f.w + 0.5, 0.12, d, f.a, y, (out + face) / 2 + 0.05, WHITE)); const run = (p, q, n) => { const x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]), X = Math.abs(q[0] - p[0]) > 0.1; for (const [t, h, k] of [[0.24, 0.14, 0.13], [0.26, 0.11, 0.86]]) g.push(box(X ? l : t, h, X ? t : l, x, y + k, z, WHITE)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; g.push(cyl(0.035, 0.055, 0.64, p[0] + (q[0] - p[0]) * t, y + 0.5, p[1] + (q[1] - p[1]) * t, WHITE, 7)); } }, r = half - 0.15, zf = out - 0.15;
          const at = [-1, -0.36, 0.36, 1]; at.forEach((t, i) => { g.push(box(0.34, 0.98, 0.34, f.a + t * r, y + 0.49, zf, WHITE), box(0.44, 0.09, 0.44, f.a + t * r, y + 1.0, zf, WHITE)); if (i) run([f.a + at[i - 1] * r + 0.17, zf], [f.a + t * r - 0.17, zf], Math.round((t - at[i - 1]) * r / 0.23)); }); for (const e of [-1, 1]) run([f.a + e * r, face + 0.05], [f.a + e * r, zf - 0.17], 12);
        } else {      // the porch roof carries on over the way in, with a slope on each side
          const z = out + 0.12, w = half + 0.2, up = 4.36, y = 3.40, L = [f.a - w, y, z], R = [f.a + w, y, z], T1 = [f.a - f.bay + 0.4, up, face], T2 = [f.a + f.bay - 0.4, up, face], B1 = [f.a - w, y, face], B2 = [f.a + w, y, face]; plate([L, R, T2, T1], f.roof); plate([R, B2, T2], f.roof); plate([B1, L, T1], f.roof); seams(15, L, R, T1, T2); for (const [p, q] of [[L, T1], [R, T2]]) g.push(bar(p, q, 0.05, f.roof, 5)); for (const [p, q] of [[L, R], [R, B2], [B1, L]]) plate([[p[0], y - 0.14, p[2]], [q[0], y - 0.14, q[2]], q, p], WHITE);
        }
        for (const [x, z] of f.pillars) column(x, z, 0, 2.82, 0.19, 16); for (const [x0, z0, x1, z1] of f.irons) irons([x0, z0], [x1, z1]); doors(f.a, face, { wide: 1.9 }); for (const [x, z] of [[f.a - 6.8, 0], [f.a + 6.8, 0], [f.a, 1]]) g.push(cyl(0.12, 0.10, 0.26, x, 2.72, z ? (face + front) / 2 : (back + f.b) / 2, LAMP, 8));
        // The bay's arched window, over the porch.
        sh.face([f.a, face], [1, 0], [0, 1]); for (const e of [-1, 1]) sh.window(e * 2.55, 1.05, 1, 0.9, 1.75);
        if (f.over === 'rail') sh.window(0, 4.55, 3, 0.86, 1.5, { arch: true }); else { sh.slab(-1.42, 1.42, 4.3, 6.35, 0, 0.07, WHITE); sh.fan(0, 6.35, 0, 1.42, 0, Math.PI, 0.07, WHITE, 16); for (let k = 0; k < 13; k++) sh.fan(0, 6.35, 1.42, 1.98, k * Math.PI / 13 + 0.01, (k + 1) * Math.PI / 13 - 0.01, 0.05, k % 2 ? '#a3a9a8' : '#969d9e', 1); sh.window(0, 5.05, 2, 0.62, 1.05, { arch: true, ring: false, z: 0.08 }); }
        // Clipped round bushes in a bed along the front.
        sh.face([0, 0], [1, 0], [0, 1]); for (const [x0, x1] of [[f.a0, f.a - half - 0.9], [f.a + half + 0.9, f.a1]]) { const n = Math.ceil((x1 - x0) / 0.8), z = [f.b + 0.05, f.b + 1.05, f.b + 1.95], at = i => x0 + (x1 - x0) * i / n; for (let i = 0; i < n; i++) for (const j of [0, 1]) { const q = [[at(i), z[j + 1]], [at(i + 1), z[j + 1]], [at(i + 1), z[j]], [at(i), z[j]]]; if (q.some(v => [KIND.path, KIND.tar].includes(kindAt(...world(...v))))) continue; sh.poly(q.map(([x, y]) => [x, land(x, y) + 0.045, y]), [0, 1, 0], (i + j) % 3 ? '#35271d' : '#3d2e23'); } }      // mulch
        for (const [x0, x1] of [[f.a0 + 0.8, f.a - half - 1.4], [f.a + half + 1.4, f.a1 - 0.8]]) for (let i = 0, n = Math.floor((x1 - x0) / 2.35); i <= n; i++) { const [x, z] = world(x0 + (x1 - x0) * i / n, f.b + 1.05); if (kindAt(x, z) !== KIND.path) shrubs.push(['round', x, heightAt(x, z), z, 1.12 + (i * 7 % 5) * 0.05]); }
      },
      // Stone arches at the bottom, tall white columns above, and a white gable: the big dormitories.
      arcade(f) {
        const w = f.a1 - f.a0, m = (f.a0 + f.a1) / 2, step = w / f.n, lh = F.lh, open = step / 2 - 0.5, spring = Math.min(1.95, lh - 0.75 - open), z = f.b + f.d, deep = 0.9;
        for (let i = 0; i < f.n; i++) { const x = f.a0 + step * (i + 0.5); g.push(archWall(step, lh, open, spring, deep, STONE).translate(x, 0, z - deep), archRing(open, spring, 0.36, 0.08, '#a4aaa9').translate(x, 0, z - 0.01)); }
        for (const e of [-1, 1]) { const l = f.d - 0.1, o = Math.max(0.6, l / 2 - 0.85); g.push(archWall(l, lh, o, spring, 0.7, STONE).rotateY(e * Math.PI / 2).translate(e < 0 ? f.a0 + 0.7 : f.a1 - 0.7, 0, f.b + l / 2)); if (e < 0) g[g.length - 1].translate(-0.0, 0, 0); }
        g.push(box(w + 0.2, 0.34, f.d + 0.12, m, lh + 0.02, f.b + f.d / 2 + 0.05, CREAM), box(w - 1, 0.06, f.d - 0.8, m, lh - 0.18, f.b + f.d / 2, WHITE));
        const top = T - 1.15, y0 = lh + 0.18, r = f.n > 3 ? 0.38 : 0.42, cz = z - 0.58; for (let i = 0; i <= f.n; i++) { const x = f.a0 + 0.5 + (w - 1) * i / f.n; column(x, cz, y0, top, r, 22); if (i) rail([f.a0 + 0.5 + (w - 1) * (i - 1) / f.n + r, cz], [x - r, cz], y0); } for (const e of [-1, 1]) { const x = m + e * (w / 2 - 0.5); rail([x, f.b + 0.1], [x, cz - r], y0); g.push(box(0.7, top - y0, 0.18, x, (top + y0) / 2, f.b + 0.09, WHITE)); }
        g.push(box(w + 0.2, 1.1, 0.9, m, top + 0.55, cz, WHITE), box(w + 0.3, 0.1, f.d + 0.1, m, top + 0.05, f.b + f.d / 2, WHITE), box(w + 0.7, 0.22, f.d + 0.4, m, T + 0.02, f.b + f.d / 2 + 0.1, WHITE)); for (const e of [-1, 1]) g.push(box(0.8, 1.1, f.d, m + e * (w / 2 - 0.3), top + 0.55, f.b + f.d / 2, WHITE));
        const rise = w * 0.21; pediment(m, w / 2, T + 0.2, z + 0.02, f.b - 6.5, rise); if (f.n > 3) { sh.face([m, z + 0.02], [1, 0], [0, 1]); sh.window(0, T + 0.75, 3, 0.62, 0.95, { arch: true, ring: false }); } else disc(m, T + 0.2 + rise * 0.4, z + 0.02, 0.55);
        doors(f.a, f.b, { wide: 1.8 }); for (let i = 0; i < f.n; i++) if (i !== (f.n - 1) / 2) g.push(cyl(0.12, 0.12, 0.28, f.a0 + step * (i + 0.5), lh - 0.35, f.b + f.d / 2, LAMP, 10)); if (f.skylight) { const [x, d] = f.skylight; for (const e of [-1, 1]) if (e < 0) dormer(m + e * d - 0.0, f.b - 2.6, 0, T + 1.0, { w: x * 0.62, h: 1.0, gable: false, deep: 2.4, wall: TEAL, roof: TEAL, n: 5 }); }
        for (const e of [-1, 1]) dormer(m + e * (w / 2 + (F.max - w / 2) * 0.55), f.b - 1.2, 0, T + 0.45, { w: 2.2, h: 0.9, deep: 3.4, wall: STONE });
      },
      // A one-bay stone porch with an arch on each open side: Gabbin and Keezell.
      stone(f) {
        const z = f.b + f.d, H = 4.35; g.push(archWall(f.w, H, 1.45, 2.05, 0.75, STONE).translate(f.a, 0, z - 0.75), archRing(1.45, 2.05, 0.42, 0.09, '#a4aaa9').translate(f.a, 0, z - 0.01)); for (const e of [-1, 1]) g.push(archWall(f.d - 0.7, H, 0.85, 2.05, 0.7, STONE).rotateY(e * Math.PI / 2).translate(f.a + e * (f.w / 2 - 0.7), 0, f.b + (f.d - 0.7) / 2));
        g.push(box(f.w + 0.4, 0.24, f.d + 0.2, f.a, H + 0.05, f.b + f.d / 2 + 0.1, TRIM), box(f.w + 0.05, 0.7, f.d, f.a, H + 0.5, f.b + f.d / 2, STONE), box(f.w + 0.3, 0.16, f.d + 0.12, f.a, H + 0.9, f.b + f.d / 2 + 0.06, TRIM)); doors(f.a, f.b, { arch: true, side: false, lamps: false, wide: 1.8 }); sh.face([f.a, f.b], [1, 0], [0, 1]); g.push(cyl(0.16, 0.16, 0.34, f.a, 3.5, f.b + 1.6, LAMP, 10), cyl(0.02, 0.02, 0.6, f.a, 3.95, f.b + 1.6, DARK, 5));
      },
      portal(f) { const z = f.b + f.d; for (const e of [-1, 1]) g.push(box(0.75, 3.1, 0.75, f.a + e * (f.w / 2 - 0.38), 1.55, z - 0.38, STONE), box(0.6, 3.1, 0.3, f.a + e * (f.w / 2 - 0.35), 1.55, f.b + 0.15, STONE)); g.push(box(f.w + 0.2, 0.55, f.d + 0.1, f.a, 3.35, f.b + f.d / 2, '#a9aeac'), box(f.w + 0.6, 0.2, f.d + 0.3, f.a, 3.7, f.b + f.d / 2 + 0.05, TRIM)); doors(f.a, f.b, { wide: 1.8, side: false, lamps: false }); g.push(cyl(0.2, 0.2, 0.08, f.a, 3.04, f.b + 1.2, LAMP, 12)); },
      columns(f) {
        const z = f.b + f.d - 0.4, m = f.n; for (let i = 0; i < m; i++) column(f.a + (i / (m - 1) - 0.5) * (f.w - 0.7), z, 0, 2.95, 0.2, 16); for (const e of [-1, 1]) g.push(box(0.36, 2.95, 0.16, f.a + e * (f.w / 2 - 0.35), 1.48, f.b + 0.08, WHITE)); g.push(box(f.w, 0.5, f.d - 0.1, f.a, 3.2, f.b + (f.d - 0.1) / 2, WHITE), box(f.w + 0.4, 0.14, f.d + 0.15, f.a, 3.5, f.b + f.d / 2, WHITE));
        if (f.roof === 'flat') g.push(box(f.w + 0.05, 0.42, f.d - 0.2, f.a, 3.74, f.b + (f.d - 0.2) / 2, WHITE)); else g.push(hip(f.a - f.w / 2 - 0.35, f.a + f.w / 2 + 0.35, f.b - f.d - 0.2, f.b + f.d + 0.2, 3.57, 3.57 + f.d * 0.42, f.roof)); doors(f.a, f.b, { wide: f.w < 4.5 ? 1.4 : 1.8, lamps: false }); g.push(cyl(0.18, 0.18, 0.08, f.a, 2.92, f.b + 1.1, LAMP, 12));
      },
      // Four columns two floors tall, under a wide white gable: Carrier Library's old front.
      temple(f) {
        const z = f.b + f.d - 0.8, top = T - 1.25; for (let i = 0; i < 4; i++) { const x = f.a + (i / 3 - 0.5) * (f.w - 1.7); column(x, z, 0, top, 0.48, 26); if (i % 3 === 0) g.push(box(0.8, top, 0.2, x, top / 2, f.b + 0.1, WHITE)); }
        g.push(box(f.w, 1.2, f.d, f.a, top + 0.6, f.b + f.d / 2, WHITE), box(f.w + 0.7, 0.24, f.d + 0.4, f.a, T + 0.04, f.b + f.d / 2 + 0.1, WHITE)); pediment(f.a, f.w / 2, T + 0.2, f.b + f.d, f.b - 7, f.w * 0.215); disc(f.a, T + 1.35, f.b + f.d, 0.55); doors(f.a, f.b, { arch: true, side: false, wide: 1.9 });
      },
      stoop(f) {
        if (f.door === 'double') doors(f.a, f.b, { wide: 1.8 }); else if (f.door === 'arch') { doors(f.a, f.b, { arch: true, side: false, wide: 1.7 }); }
        else if (f.door === 'glass') { const w = Math.min(f.w - 1, 5.6), h = 3.0, z = f.b + 0.04, n = Math.round(w / 1.05); g.push(box(w + 0.3, h + 0.2, 0.2, f.a, h / 2 + 0.05, z, name === 'Roop Hall' ? '#3b362f' : WHITE)); for (let i = 0; i < n; i++) { const x = f.a + (i - (n - 1) / 2) * w / n; g.push(box(w / n - 0.12, 2.1, 0.26, x, 1.1, z, GLASS), box(w / n - 0.12, 0.62, 0.26, x, 2.56, z, GLASS), box(0.05, 0.4, 0.36, x + (i % 2 ? -1 : 1) * (w / n / 2 - 0.14), 1.05, z, '#b9bcbc')); } }
        else {      // 'tall': two floors of glass, set between stone piers
          const w = 3.9, h = 7.0, z = f.b + 0.04; g.push(box(w + 0.5, h + 0.3, 0.2, f.a, h / 2, z, WHITE)); for (const [y0, y1] of [[3.35, 5.0], [5.2, 6.85]]) for (let i = 0; i < 4; i++) g.push(box(w / 4 - 0.12, y1 - y0, 0.26, f.a + (i - 1.5) * w / 4, (y0 + y1) / 2, z, GLASS)); g.push(box(w + 0.6, 0.4, 0.4, f.a, 3.05, f.b + 0.12, WHITE)); doors(f.a, f.b + 0.05, { wide: 1.9, tall: 2.2, side: true, lamps: false });
          for (const e of [-1, 1]) if (f.cols) { column(f.a + e * 2.75, f.b + 0.6, 0, 6.9, 0.32, 20); } else g.push(box(0.9, 3.3, 1.2, f.a + e * 2.75, 1.6, f.b + 0.6, STONE), box(1.1, 0.18, 1.4, f.a + e * 2.75, 3.32, f.b + 0.6, TRIM)); if (f.cols) g.push(box(6.9, 0.5, 1.2, f.a, 7.15, f.b + 0.55, WHITE), box(7.2, 0.14, 1.4, f.a, 7.45, f.b + 0.6, WHITE)); else g.push(box(6.6, 0.3, 1.3, f.a, 3.5, f.b + 0.6, WHITE));
        }
        if (f.hood === 'flat') g.push(box(f.w - 0.4, 0.22, f.d - 0.2, f.a, 3.3, f.b + f.d / 2 - 0.1, WHITE)); if (f.hood === 'canopy') { g.push(box(f.w + 0.6, 0.6, f.d + 0.6, f.a, 3.6, f.b + f.d / 2 + 0.3, '#e6e2d8'), box(f.w - 1, 0.04, f.d - 0.6, f.a, 3.29, f.b + f.d / 2 + 0.2, LAMP)); }
      },
    };
    // ---------- WHAT ONLY ONE HALL HAS ----------
    const lift = d => T - 0.02 + 0.62 * d;      // how high a tiled roof is, d metres in from the wall
    const gablets = (z, xs, more = {}) => { for (const x of xs) dormer(x, z - 1.3, 0, lift(1.3) - 0.2, { w: 2.0, h: 0.8, wall: STONE, deep: 3.2, ...more }); };
    const EXTRA = {
      'Wilson Hall'() { const x = 0, z = -16.4; g.push(box(4.7, 4, 4.7, x, T + 6.6, z, '#7a675d')); cupola(x, z, T + 9.0, 1.12, { tiers: 2, base: '#7a675d' }); cupola(-0.5, -55, 15.5 + 3.9, 0.55); },
      'Gabbin Hall'() { cupola(0, -10.6, T + 5.7, 0.92, { base: '#84473b' }); sh.face([0, -1.7], [1, 0], [0, 1]); sh.window(0, 5.5, 2, 0.8, 1.3, { arch: true }); },
      'Keezell Hall'() { cupola(0, -10.6, T + 5.7, 0.92, { base: '#84473b' }); sh.face([0, -1.7], [1, 0], [0, 1]); sh.window(0, 5.5, 2, 0.8, 1.3, { arch: true }); turned([cyl(1.15, 1.15, 0.12, 0, 0, 0, WHITE, 28).rotateX(Math.PI / 2).translate(0, 8.9, 0.06), cyl(0.9, 0.9, 0.16, 0, 0, 0, GLASS, 28).rotateX(Math.PI / 2).translate(0, 8.9, 0.06), box(1.9, 0.08, 0.2, 0, 8.9, 0.06, WHITE), box(0.08, 1.9, 0.2, 0, 8.9, 0.06, WHITE)], Math.PI, -1.5, -42.4); },
      'Harrison Hall'() { for (const x of [-20, -12, 12, 18]) louvred(x, x > 8 ? -17.2 : -18.6, Math.PI, lift(1.0) - 0.2); chimney(-22, -9, 8, T + 5.6); },
      'Harrison Hall Annex'() { g.push(box(2.4, 4.6, 1.2, 10.9, T + 2.9, -37.4, BRICK), box(2.64, 0.24, 1.44, 10.9, T + 5.2, -37.4, TRIM)); for (const b of [-26.2, -16.8]) dormer(-18.6, b, -Math.PI / 2, T - 0.1, { w: 2.2, h: 0.9, wall: STONE, deep: 2.4 }); gablets(0, [-8, 6]); },
      'Harper Allen-Lee Hall'() { chimney(-21, -12, 6, T + 5.2); chimney(17.5, -12, 6, T + 5.2); },
      'Alger Hall'() { chimney(-16.5, -11, 6, T + 5.2); chimney(20.5, -11, 6, T + 5.2); },
      'Darcus Johnson Hall'() { g.push(box(5.2, 0.3, 2.8, 0, 3.2, -17.4, WHITE)); for (const x of [-2.3, 2.3]) g.push(cyl(0.1, 0.1, 4.2, x, 1.1, -18.6, WHITE, 10)); chimney(-14, -11, 6, T + 4.6); },
      'Wampler Hall'() { g.push(hip(22.6, 27.6, -12.2, -7.2, 11.7 + 2.4, 11.7 + 3.9, TILE), box(4.4, 1.6, 4.4, 25.1, 13.3, -9.7, STONE)); gablets(-0.4, [-22, 13]); },
      'Converse Hall'() { gablets(-3.2, [-24.6, 24.6]); chimney(-14, -14, 9, T + 6.4); chimney(14, -14, 9, T + 6.4); }, 'Cleveland Hall'() { gablets(-3.6, [-18.4, 18.4]); chimney(-12, -14, 9, T + 6.4); chimney(12, -14, 9, T + 6.4); },
      'Johnston Hall'() {
        for (const e of [-1, 1]) { const x = e * 24.4; for (const y of [0, 3.9]) { sh.face([x, 0], [1, 0], [0, 1]); sh.slab(-1.75, 1.75, y + 0.1, y + 1.35, 0, 0.05, '#575c5e'); sh.fan(0, y + 1.35, 0, 1.75, 0, Math.PI, 0.05, '#575c5e', 12); sh.slab(-1.75, 1.75, y + 0.1, y + 1.0, 0.05, 0.12, WHITE); sh.fan(0, y + 1.35, 1.75, 2.15, 0, Math.PI, 0.08, '#a4aaa9', 14); sh.window(0, y + 1.1, 2, 0.9, 1.0, { sill: false, z: 0.05 }); } dormer(e * 19, -2.2, 0, lift(2.2) - 0.3, { w: 3.4, h: 1.0, gable: false, wall: '#c9c4b6', roof: LEAD, n: 2 }); }
        // The covered walk over Alumnae Drive to Sheldon Hall: a tile roof on square stone posts, 3.7 metres clear.
        const x = 1.1, z0 = 0.3, z1 = 14.6, y = 3.95; for (let z = z0; z < z1; z += 0.6) g.push(box(0.1, 0.05, 0.12, x, y + 1.17, z, '#8f4a34')); g.push(box(3.0, 0.3, z1 - z0, x, y - 0.05, (z0 + z1) / 2, WHITE)); for (const e of [-1, 1]) g.push(paint(new THREE.BoxGeometry(2.15, 0.12, z1 - z0 + 0.5).translate(e * 1.02, 0, 0).rotateZ(-e * 0.5).translate(x, y + 1.05, (z0 + z1) / 2), TILE)); sh.face([x, z1 + 0.02], [1, 0], [0, 1]); sh.poly([[-1.6, y + 0.1, 0], [1.6, y + 0.1, 0], [0, y + 1.0, 0]], [0, 0, 1], WHITE);
        for (const [a, z] of F.piers) { const low = land(a, z) - 0.6; g.push(box(0.6, y - low, 0.6, a, (y + low) / 2, z, STONE), box(0.76, 0.16, 0.76, a, y - 0.2, z, TRIM)); }
      },
      'Sheldon Hall'() { chimney(-17, -11, 6, T + 5.4); chimney(17, -11, 6, T + 5.4); gablets(-0.4, [-12, 12]); }, 'Alumnae Hall'() { chimney(16.6, -9, 5, T + 4.8, 1.5, 0.9); dormer(0, -1.0, 0, T + 1.1, { w: 2.0, h: 0.9, gable: false }); },
      'Moody Hall'() { const z = 1.1; disc(0, 9.0, z, 0.42, SHADOW); g.push(box(9.2, 0.3, 0.3, 0, 7.72, z + 0.06, WHITE)); sh.face([0, z], [1, 0], [0, 1]); for (const e of [-1, 1]) dormer(e * 12.5, -1.6, 0, lift(1.6) - 0.3, { w: 1.9, h: 0.8, wall: STONE }); chimney(-15, -13, 6, T + 5); },
      'Varner House'() {
        const y = 6.6; for (const x of [-7.6, -2.7, 2.3]) dormer(x, -1.1, 0, y + 0.5, { w: 1.5, h: 1.25, deep: 2.6 }); chimney(-9.9, -5.3, 4, y + 4.5, 1.5, 0.9); chimney(4.7, -5.3, 5, y + 4.4, 1.2, 0.8); for (const e of [-1, 1]) { sh.face(e < 0 ? [-10.5, -5.3] : [5.2, -5.3], [0, e > 0 ? -1 : 1], [e, 0]); if (e < 0) sh.window(1.9, 7.4, 1, 0.8, 1.1); }
        g.push(box(2.6, 1.9, 0.5, 1.4, 1.75, 0.25, WHITE)); sh.face([1.4, 0.5], [1, 0], [0, 1]); sh.window(0, 0.95, 2, 1.0, 1.55, { sill: false }); sh.poly([[-1.45, 2.72, 0.15], [1.45, 2.72, 0.15], [1.3, 3.2, -0.5], [-1.3, 3.2, -0.5]], [0, 0.8, 0.6], '#9c4a38'); sh.face([7.8, 0], [1, 0], [0, 1]); sh.window(0, 0.8, 2, 0.8, 1.0, { arch: true });
        for (const e of [-1, 1]) g.push(box(0.5, 0.5, 0.5, F.fronts[0].a + e * 1.75, 0.05, 2.5, '#a9573c')); g.push(box(4.6, 0.2, 2.2, -3, 2.95, -12.2, '#9c4a38')); for (const x of [-5, -1]) g.push(cyl(0.09, 0.09, 3.4, x, 1.2, -13.1, WHITE, 10));
        shrubs.push(...[[-9.2, 1.4], [7.2, 1.6], [9.4, 1.5], [10.9, -2]].map(([a, b]) => { const [x, z] = world(a, b); return ['round', x, heightAt(x, z), z, 1.9]; }));
      },
      // Two bands of dark glass in a white frame over a deep white canopy, as in JMU's photos and Street View. The back door has a small canopy of its own.
      'Roop Hall'() { sh.face([0, 0], [1, 0], [0, 1]); const C2 = '#dcdad2'; sh.slab(-4.6, 4.6, 3.3, T + 0.4, 0, 0.14, C2); for (const y of [4.6, 8.4]) { sh.slab(-3.9, 3.9, y - 0.12, y + 2.62, 0.14, 0.2, '#25282a'); for (let k = 0; k < 6; k++) sh.pane(-3.8 + k * 1.267 + 0.05, -3.8 + (k + 1) * 1.267 - 0.05, y, y + 2.5, 0.215, GLASS); }
        for (const e of [-1, 1]) { sh.slab(e * 4.35 - 0.3, e * 4.35 + 0.3, 3.3, T + 0.4, 0.14, 0.62, C2); g.push(box(0.5, 3.3, 2.2, e * 4.35, 1.65, 1.5, C2)); } g.push(box(9.8, 1.35, 3.2, 0, 3.75, 1.6, C2), box(8.2, 0.05, 2.6, 0, 3.06, 1.5, '#c9c5b8')); for (const x of [-2.4, 0, 2.4]) g.push(cyl(0.16, 0.16, 0.05, x, 3.03, 1.6, LAMP, 12));
        const [bx, bz] = local(-540.6, -381.2), low = land(bx, bz - 3); g.push(box(5.6, 0.95, 2.2, bx, low + 3.5, bz - 0.9, C2), box(0.45, 3.1, 0.5, bx - 2.5, low + 1.5, bz - 1.6, C2), box(0.45, 3.1, 0.5, bx + 2.5, low + 1.5, bz - 1.6, C2), box(2.3, 2.6, 0.2, bx, low + 1.3, bz - 0.1, '#3b362f'), box(0.95, 2.1, 0.26, bx - 0.52, low + 1.15, bz - 0.12, GLASS), box(0.95, 2.1, 0.26, bx + 0.52, low + 1.15, bz - 0.12, GLASS));
        for (const [x, z] of [[-6.4, 5.4], [-8.6, 5.9]]) { const y = land(x, z); g.push(box(1.9, 0.07, 0.8, x, y + 0.75, z, '#2f6a4a')); for (const e of [-0.65, 0.65]) g.push(box(1.9, 0.06, 0.28, x, y + 0.45, z + e, '#2f6a4a')); for (const e of [-0.6, 0.6]) g.push(box(0.08, 0.75, 1.2, x + e, y + 0.36, z, '#2b3d34')); } },
      'Burruss Hall'() {
        const z = 1.3, h = T - 0.5; for (const x of [-5.9, -3.6, 3.6, 5.9]) g.push(box(0.75, h, 0.4, x, h / 2, z + 0.2, WHITE), box(1.0, 0.3, 0.55, x, h - 0.15, z + 0.25, WHITE), box(1.0, 0.3, 0.55, x, 0.2, z + 0.25, WHITE)); for (const x of [-4.75, 4.75]) g.push(box(1.5, h, 0.08, x, h / 2, z + 0.05, STONE)); sh.face([0, z], [1, 0], [0, 1]); sh.slab(-3.2, 3.2, 3.6, h, 0, 0.06, STONE); for (const y of [4.6, 8.4]) for (const x of [-2.05, 0, 2.05]) sh.window(x, y, 1, 1.15, 2.2, { z: 0.06 });
        g.push(box(13.6, 0.9, 0.7, 0, T - 0.2, z + 0.3, WHITE)); pediment(0, 6.8, T + 0.35, z + 0.6, -7, 2.9); g.push(paint(new THREE.ExtrudeGeometry(new THREE.Shape([[-3.6, 0], [3.6, 0], [0, 1.5]].map(q => new THREE.Vector2(...q))), { depth: 0.05, bevelEnabled: false }).translate(0, T + 0.75, z + 0.6), '#9a978d')); for (let i = 1; i < 6; i++) g.push(box(7.0 * (1 - i / 6), 0.05, 0.12, 0, T + 0.75 + i * 0.25, z + 0.6, WHITE));
        for (const e of [-1, 1]) g.push(box(14.2, 0.4, 0.3, e * 26.7, 9.45, -11.5, TEAL), box(0.3, 0.4, 24.6, e * 33.9, 9.45, -23.8, TEAL), box(14.2, 0.4, 0.3, e * 26.7, 9.45, -36.1, TEAL));
      },
      'Music Building'() { chimney(-19, -14, 8, T + 6); dormer(4, -1.1, 0, lift(1.1) - 0.2, { w: 3.2, h: 0.9, wall: STONE, deep: 3.6 }); const [x, z, r] = [-26.6, -10.8, 5.6]; for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; sh.face([x + Math.sin(t) * r * 0.924, z + Math.cos(t) * r * 0.924], [Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]); if (x + Math.sin(t) * 6.4 < -22) for (const e of [-0.9, 0.9]) sh.window(e, 1.2, 1, 1.1, 2.9); } },
      'Miller Hall'() { const [x, z, r, y] = F.dome; g.push(cyl(r + 0.5, r + 0.5, 1.5, x, y + 0.6, z, '#d3cdbf', 40), cyl(r + 0.25, r + 0.25, 0.3, x, y + 1.4, z, WHITE, 40), paint(new THREE.SphereGeometry(r, 44, 16, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y + 1.5, z), '#dad8d0')); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; let p = null; for (let k = 0; k <= 8; k++) { const t = k / 8 * Math.PI / 2, q = [x + Math.cos(a) * Math.cos(t) * (r + 0.01), y + 1.5 + Math.sin(t) * (r + 0.01), z + Math.sin(a) * Math.cos(t) * (r + 0.01)]; if (p) g.push(bar(p, q, 0.022, '#c9c8c0', 3)); p = q; } } },
      'Frye Building'() { for (const b of [0, -15.1]) g.push(box(32.6, 0.7, 0.3, 0, 3.45, b, '#aaa292'), box(32.6, 0.6, 0.3, 0, 7.9, b, '#aaa292')); for (const a of [-16.1, 16.1]) g.push(box(0.3, 0.7, 15.4, a, 3.45, -7.55, '#aaa292'), box(0.3, 0.6, 15.4, a, 7.9, -7.55, '#aaa292')); for (const a of [-14.8, 14.8]) g.push(box(0.5, 4.2, 0.5, a, 1.2, -0.6, '#aaa292')); },
      'Carrier Library'() { sh.face([0, -2], [1, 0], [0, 1]); for (const x of [-3.6, 3.6]) sh.window(x, 0.95, 2, 1.0, 2.1); for (const x of [-3.6, 0, 3.6]) sh.window(x, 5.3, 2, 1.0, 2.0); },
    };
    const bay = BACKS[name] && backs(BACKS[name]); for (const b of blocks) if (b.q) walls(b);
    const kit = { name, F, T, g, sh, box, cyl, bar, paint, land, world, local, shrubs, column, rail, turned, doors, chimney, pediment, disc, dormer, floor, add(m) { const o = new THREE.Group(); o.position.set(F.mid[0], F.y, F.mid[1]); o.rotation.y = F.yaw; o.add(m); group.add(o); } }, OWN = hallFronts(kit);
    for (const f of F.fronts) { steps(f); (FRONT[f.k] || OWN[f.k])(f); }
    EXTRA[name]?.(); hallExtras(kit)[name]?.();
    for (const [q, shade] of [[sh.geometry(), false], [g.length && mergeGeometries(g), true]]) if (q) { const m = new THREE.Mesh(q, mat); m.position.set(F.mid[0], F.y, F.mid[1]); m.rotation.y = F.yaw; m.castShadow = shade; m.receiveShadow = true; group.add(m); }      // windows and trim are too flat to need shadows of their own

    // ---------- WALLS: windows, belts and cornices ----------
    function walls(b) {
      const look = whole?.by ? whole.by(b, local(b.x, b.z)) : whole;
      const top = b.e - F.y, P = b.p.map(q => local(...q)), tiled = !b.f, others = blocks.filter(o => o !== b && !(o.u && !b.u)), foot = b.u ? b.b - F.y : -99;
      const hidden = (a, z, y) => { const [x, w] = world(a, z); return others.some(o => o.top - F.y > y && x > o.x0 && x < o.x1 && w > o.z0 && w < o.z1 && within(o.p, x, w)); };
      if (F.cap && tiled && b.roof) for (let i = 0; i < b.ri.length; i += 3) { const t = [0, 1, 2].map(k => b.roof[b.ri[i + k]]); if (t.every(q => q[1] > b.top - 0.05) && b.top > b.e + 1) { const v = t.map(q => local(q[0], q[2])), up = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[2][0] - v[0][0]) * (v[1][1] - v[0][1]) < 0; sh.face([0, 0], [1, 0], [0, 1]).poly((up ? v : [v[0], v[2], v[1]]).map(q => [q[0], b.top - F.y + 0.07, q[1]]), [0, 1, 0], LEAD); } }      // the flat top of a big hip roof
      for (let i = 0; i < P.length; i++) {
        const A = P[i], D = P[(i + 1) % P.length], l = Math.hypot(D[0] - A[0], D[1] - A[1]); if (l < 0.3) continue; const r = [(D[0] - A[0]) / l, (D[1] - A[1]) / l], n = [r[1], -r[0]], at = (t, z) => [A[0] + r[0] * t + n[0] * z, A[1] + r[1] * t + n[1] * z];
        // Seen from outside, the outline runs from right to left, so start at its far end.
        sh.face(D, [-r[0], -r[1]], n); const spot = (x, z) => at(l - x, z);
        const ends = b.t ? Math.abs(b.t[i] - b.t[(i + 1) % P.length]) > 0.1 : false, seen = !hidden(...at(l / 2, 0.4), top - 0.6);
        if (seen && !ends && !b.u) { if (tiled) { sh.slab(-0.42, l + 0.42, top - 0.66, top - 0.36, -0.1, 0.46, WHITE); sh.slab(-0.16, l + 0.16, top - 0.92, top - 0.64, -0.1, 0.18, WHITE); } else sh.slab(-0.14, l + 0.14, top + 0.36, top + 0.82, -0.36, 0.16, b.w === 'stone' ? CREAM : '#d3cdbf'); }
        if (ends) { const y1 = b.t[i] - F.y, y0 = b.t[(i + 1) % P.length] - F.y, m = Math.hypot(l, y1 - y0); const q = [[0, y0], [l, y1]]; sh.poly([[q[0][0], q[0][1] - 0.45, 0.12], [q[1][0], q[1][1] - 0.45, 0.12], [q[1][0], q[1][1] - 0.02, 0.12], [q[0][0], q[0][1] - 0.02, 0.12]], [0, 0, 1], WHITE); }
        if (b.q === 2 || !look) continue;
        if (seen && F.lh && b.w === 'stone' && !b.u) sh.slab(-0.07, l + 0.07, -0.24, -0.06, 0, 0.08, '#a9aeac'); if (look.belt && seen && top > 6) sh.slab(-0.08, l + 0.08, look.belt - 0.15, look.belt + 0.15, 0, 0.1, '#b9bab3');
        if (look.panels && land(...spot(l / 2, 0.5)) < 0.8) { sh.slab(-0.12, l + 0.12, -6, 0.35, 0, 0.12, STONE); sh.slab(-0.16, l + 0.16, 0.35, 0.52, 0, 0.17, CREAM); }
        // Roop Hall: panels of dark stone chips, with white strips between them that hold a slit window on every floor. Where the ground falls away, a white floor shows below.
        if (look.strips) { if (!seen) continue; const C2 = '#dcdad2', deep = Math.min(...[0.1, 0.5, 0.9].map(k => land(...spot(l * k, 0.8)))), face = n[1] > 0.9 && A[0] * D[0] < 0 && Math.abs(A[1]) < 0.5; sh.slab(-0.1, l + 0.1, top - 0.75, top + 0.36, 0, 0.1, C2); if (deep < -1.4) sh.slab(-0.1, l + 0.1, deep - 0.5, -0.12, 0, 0.1, C2); if (face) continue;
          const xs = []; if (l < 4) { if (l > 2) xs.push(l / 2); } else if (l < 9) xs.push(1.0, l - 1.0); else { const m = Math.max(1, Math.round(l / 8.8)), w = l / m; for (let k = 0; k < m; k++) for (const e of [-1, 0, 1]) xs.push(w * (k + 0.5) + e * 2.15); }
          for (const x of xs) { sh.slab(x - 0.55, x + 0.55, -0.2, top - 0.7, 0, 0.16, C2); for (let j = 0; j < 3; j++) { const y = 3.9 * j + 1.0; if (hidden(...spot(x, 0.6), y)) continue; sh.slab(x - 0.29, x + 0.29, y - 0.06, y + 1.96, 0.16, 0.2, '#a5a49c'); sh.pane(x - 0.22, x + 0.22, y, y + 1.9, 0.215, GLASS); if (j) sh.slab(x - 0.56, x + 0.56, 3.9 * j + 0.1, 3.9 * j + 0.16, 0.16, 0.17, '#a5a49c'); } if (deep < -2.6) { sh.slab(x - 0.29, x + 0.29, -3.06, -1.24, 0.1, 0.14, '#a5a49c'); sh.pane(x - 0.22, x + 0.22, -3.0, -1.3, 0.155, GLASS); } }
          for (let x = 2.15; x < l - 1; x += 2.15) if (!xs.some(q => Math.abs(q - x) < 0.8)) sh.slab(x - 0.025, x + 0.025, deep < -1.4 ? -0.1 : -0.5, top - 0.75, 0, 0.012, '#3f423f'); continue; }
        if (l < 1.7) continue;
        const wide = look.ends && l > 9 && l < 13 ? look.ends : 0, count = wide ? 1 : Math.max(1, Math.floor((l - 0.9) / look.every)), gap = l / count, outer = n[1] > 0.9;
        for (let k = 0; k < count; k++) {
          const x = (k + 0.5) * gap, q = spot(x, 0.6), floor = land(...q), clear = F.fronts.find(f => outer && Math.abs(q[1] - f.b - 0.6) < 1.7 && Math.abs(q[0] - (f.sa ?? f.a)) < (CLEAR[f.k] ?? f.sw / 2 + 0.5) + gap * 0.32);
          if (bay && n[0] * bay.n[0] + n[1] * bay.n[1] > 0.9 && Math.abs((q[0] - bay.a) * bay.n[1] - (q[1] - bay.b) * bay.n[0]) < bay.half + Math.min(1.5, gap * 0.32) && Math.abs((q[0] - bay.a) * bay.n[0] + (q[1] - bay.b) * bay.n[1]) < 1.6) continue;      // the gable with the back door
          if (look.skip && outer && Math.abs(q[0]) > look.skip) continue;
          const plain = look.simple?.(q), open = look.clear?.(q);
          look.rows.forEach((R, j) => {
            const units = plain ? 1 : wide || (gap < R.n * R.w + 0.7 ? 1 : R.n), w = look.w || R.w, half = units * w / 2 + 0.14; if (l < half * 2 + 0.5 || R.y + R.h > top - 0.45 || R.y < floor + 0.12 || R.y < foot || hidden(...q, R.y + 0.3)) return; if (clear && (j === 0 || clear.k === 'gallery' || clear.door === 'tall')) return;
            const arch = R.arch && !plain || look.arches && j === 1 && (k === 0 || k === count - 1), up = look.rows[j + 1]; if (R.wall && !look.plain && up && up.y + up.h < top - 0.4 && !up.arch) sh.slab(x - half, x + half, R.y + R.h, up.y, 0, 0.07, WHITE);
            if (look.shutters) for (const e of [-1, 1]) sh.slab(x + e * (half + 0.3) - 0.22, x + e * (half + 0.3) + 0.22, R.y - 0.04, R.y + R.h + 0.04, 0, 0.07, '#23282b');
            if (look.framed) sh.slab(x - half - 0.2, x + half + 0.2, R.y - (j ? 1.0 : 0.6), R.y + R.h + (j === 2 ? 0.5 : 0.2), 0, 0.06, WHITE);
            sh.window(x, R.y, units, w, arch && look.arches ? R.h - 0.75 : R.h, { arch, blind: R.blind && !open, sill: !(R.wall && j) });
            if (look.small && j >= (look.belt ? 0 : 0) && gap > R.n * R.w + 1.9 && k < count - 1) sh.window((k + 1) * gap, R.y + 0.5, 1, 0.62, R.h - 0.55, {});
          });
          if (clear) continue; const n0 = wide || (gap < 2.8 ? 1 : 2), w0 = 0.95; if (b.w === 'aggregate' && !look.frames || b.w === 'cream' || b.w === 'panel') { if (floor < -3) sh.window(x, -2.9, 1, 0.8, 1.5); continue; }      // the basement shows where the ground falls away
          if (floor < -2.75) { sh.window(x, -2.45, n0, w0, 1.5); if (floor < -6) sh.window(x, -5.9, n0, w0, 1.5); } else if (floor < -1.12 && l > n0 * w0 + 0.9) sh.window(x, -0.98, n0, w0, 0.56, { sill: false });
        }
        if (look.frames && seen) for (let k = 0; k <= count; k++) { const x = k * gap; sh.slab(x - 0.2, x + 0.2, -0.3, top, 0, 0.24, CREAM); if (k < count) for (const y of [3.7, 7.6]) sh.slab(x, x + gap, y - 0.2, y + 0.2, 0, 0.2, CREAM); }
        if (outer && !b.u) for (let x = 1.2; x < l - 1; x += 1.75) { const q = spot(x, 1.15), [wx, wz] = world(...q), k = kindAt(wx, wz); if ((k === KIND.lawn || k === KIND.rough || k === KIND.bed) && !hidden(...q, 0) && !F.fronts.some(f => Math.abs(q[0] - f.a) < Math.max(f.w, f.sw) / 2 + 1.1 && q[1] < f.end + 1 || f.a0 !== undefined && q[0] > f.a0 - 1 && q[0] < f.a1 + 1 && q[1] < 1.5)) shrubs.push([Math.round(x * 10) % 3 ? 'round' : 'low', wx, heightAt(wx, wz), wz, 0.8 + (Math.round(x * 7) % 5) * 0.05]); }
      }
    }

    // ---------- STEPS AND FLOORS ----------
    function floor(a, b, w, d, y = 0) { g.push(box(w, 3.2, d, a, y - 1.68, b + d / 2, name === 'the house with the star' ? BRICK : STONE), box(w + 0.12, 0.12, d + 0.08, a, y - 0.055, b + d / 2, PAVE)); }
    function steps(f) {
      if (f.w && f.d) floor(f.a, f.b, f.w, f.d); let last = null;
      for (const [z, y, n] of f.flights) {
        if (last !== null) floor(f.a, last, f.sw + 1, z - last, y); for (let i = 0; i < n; i++) g.push(box(f.sw, 1.5, 0.39, f.sa ?? f.a, y - 0.155 * (i + 1) - 0.75, z + 0.36 * (i + 0.5), i % 2 ? PAVE : TREAD)); const end = z + n * 0.36, low = y - n * 0.155;
        for (const e of [-1, 1]) if (n > 1) { const x = (f.sa ?? f.a) + e * (f.sw / 2 + 0.25); g.push(box(0.5, y - low + 1.8, end - z + 0.1, x, (y + low) / 2 - 0.72, (z + end) / 2, name === 'the house with the star' ? BRICK : STONE), box(0.62, 0.13, end - z + 0.2, x, y + 0.24, (z + end) / 2, TRIM)); }
        if (n > 4) for (const e of f.sw > 8 ? [-0.27, 0.27] : f.sw > 4.8 ? [0] : [-0.5, 0.5]) { const x = (f.sa ?? f.a) + e * (f.sw - 0.4); g.push(bar([x, y + 0.92, z], [x, low + 0.92, end], 0.028, DARK, 6)); for (const t of [0, 0.5, 1]) g.push(cyl(0.022, 0.022, 1, x, y + (low - y) * t + 0.42, z + (end - z) * t, DARK, 6)); }
        last = end;
      }
    }
    // ---------- PIECES ----------
    function turned(list, turn, x, z) { for (const q of list) g.push(q.rotateY(turn).translate(x, 0, z)); }
    function column(x, z, y0, y1, r, n = 20) { const h = y1 - y0; g.push(box(r * 2.5, r * 0.36, r * 2.5, x, y0 + r * 0.18, z, WHITE), cyl(r * 1.12, r * 1.2, r * 0.3, x, y0 + r * 0.5, z, WHITE, n), cyl(r * 0.85, r, h - r * 1.3, x, (y0 + y1) / 2 + r * 0.05, z, WHITE, n), cyl(r * 1.22, r * 0.86, r * 0.34, x, y1 - r * 0.52, z, WHITE, n), box(r * 2.5, r * 0.36, r * 2.5, x, y1 - r * 0.18, z, WHITE)); }
    function doors(a, b, { arch, wide = 1.9, tall = 2.35, side = true, lamps = true } = {}) {      // two panelled doors with glass, and a fan light or a row of panes above
      const z = b + 0.02; if (arch) { sh.face([a, b], [1, 0], [0, 1]); const R = wide / 2 + 0.25; sh.fan(0, tall, 0, R, 0, Math.PI, 0.2, WHITE, 14); for (let k = 0; k < 5; k++) sh.fan(0, tall + 0.06, 0.2, R - 0.2, k * Math.PI / 5 + 0.04, (k + 1) * Math.PI / 5 - 0.04, 0.22, GLASS, 3); g.push(archRing(R, tall, 0.42, 0.24, '#9da4a4').translate(a, 0, b)); }
      const w = wide + 0.5 + (side && !arch ? 1.1 : 0), h = arch ? tall : tall + 0.62; g.push(box(w, h, 0.2, a, h / 2, z, WHITE)); if (!arch) { g.push(box(wide, 0.36, 0.26, a, tall + 0.24, z, GLASS)); for (const e of [-0.25, 0, 0.25]) g.push(box(0.05, 0.36, 0.3, a + e * wide, tall + 0.24, z, WHITE)); }
      for (const e of [-1, 1]) { const x = a + e * wide / 4; g.push(box(wide / 2 - 0.05, tall - 0.08, 0.27, x, tall / 2, z, DOOR), box(wide / 2 - 0.42, tall * 0.42, 0.3, x, tall * 0.64, z, GLASS), box(wide / 2 - 0.42, tall * 0.22, 0.29, x, tall * 0.2, z, '#d6d0c0'), box(0.05, 0.34, 0.4, a + e * 0.1, 1.05, z, '#8d6b2f')); if (side && !arch) g.push(box(0.34, tall * 0.62, 0.26, a + e * (wide / 2 + 0.4), tall * 0.6, z, GLASS)); if (lamps) g.push(cyl(0.11, 0.08, 0.32, a + e * (w / 2 + 0.55), 2.15, b + 0.22, LAMP, 8), cyl(0.02, 0.15, 0.12, a + e * (w / 2 + 0.55), 2.37, b + 0.22, DARK, 8)); }
    }
    function pediment(a, half, y, z, back, rise = half * 0.44) {      // a white gable end, with a tiled roof running back from it to z = back
      const slope = Math.atan2(rise, half + 0.4), len = Math.hypot(half + 0.4, rise), shape = new THREE.Shape([[-half, 0], [half, 0], [0, rise * half / (half + 0.4)]].map(q => new THREE.Vector2(...q))); g.push(paint(new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false }).translate(a, y, z - 0.2), WHITE), box(half * 2 + 0.9, 0.22, 0.6, a, y + 0.02, z + 0.1, WHITE));
      for (const e of [-1, 1]) { const tilt = q => q.rotateZ(-e * slope).translate(a, y + rise + 0.06, 0); g.push(tilt(paint(new THREE.BoxGeometry(len, 0.26, 0.62).translate(e * len / 2, 0, z + 0.12), WHITE)), tilt(paint(new THREE.BoxGeometry(len + 0.15, 0.12, z - back + 0.55).translate(e * len / 2, 0.18, (z + back) / 2 + 0.25), TILE))); for (let d = 0; d < z - back; d += 0.6) g.push(tilt(paint(new THREE.BoxGeometry(len + 0.15, 0.08, 0.16).translate(e * len / 2, 0.27, z + 0.3 - d), '#8f4a34'))); }
      for (let x = -half + 0.3; x <= half - 0.2; x += 0.62) g.push(box(0.26, 0.2, 0.16, a + x, y - 0.18, z + 0.18, WHITE));
    }
    function disc(a, y, z, r, c = GLASS) { g.push(cyl(r + 0.16, r + 0.16, 0.1, 0, 0, 0, TRIM, 24).rotateX(Math.PI / 2).translate(a, y, z + 0.04), cyl(r, r, 0.14, 0, 0, 0, c, 24).rotateX(Math.PI / 2).translate(a, y, z + 0.04), box(r * 2, 0.06, 0.2, a, y, z + 0.04, WHITE), box(0.06, r * 2, 0.2, a, y, z + 0.04, WHITE)); }
    function irons(a, b, h = 1.0) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.17)); if (l < 0.3) return; for (const k of [0.1, h]) g.push(bar([a[0], k, a[1]], [b[0], k, b[1]], 0.024, DARK, 4)); for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; g.push(bar([x, 0.1, z], [x, h, z], 0.010, DARK, 3)); } }      // upright iron bars
    function rail(a, b, y, h = 0.95) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.95)); for (const k of [0.1, h]) g.push(bar([a[0], y + k, a[1]], [b[0], y + k, b[1]], 0.026, DARK, 5)); const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n); g.push(bar([p[0], y + 0.1, p[1]], [q[0], y + h, q[1]], 0.014, DARK, 4), bar([p[0], y + h, p[1]], [q[0], y + 0.1, q[1]], 0.014, DARK, 4), bar([p[0], y, p[1]], [p[0], y + h, p[1]], 0.022, DARK, 5)); } }
    // A dormer on a tiled roof. x, z: its front. turn: which way it looks. y: its sill.
    function dormer(x, z, turn, y, { w = 1.7, h = 1.35, gable = true, deep = 3, wall = WHITE, roof = TILE, n = 1 } = {}) {
      const q = [box(w, h + 0.6, deep, 0, y + h / 2 - 0.3, -deep / 2, wall), box(w - 0.34, h - 0.3, 0.1, 0, y + h / 2, 0.01, WHITE)]; for (let k = 0; k < n * 2; k++) for (const e of [0, 1]) q.push(box((w - 0.5) / n / 2 - 0.05, h / 2 - 0.24, 0.14, -(w - 0.5) / 2 + (k + 0.5) * (w - 0.5) / n / 2, y + h * (e ? 0.69 : 0.31), 0.015, GLASS));
      if (gable) { const up = w * 0.42, l = Math.hypot(w / 2 + 0.22, up), a = Math.atan2(up, w / 2 + 0.22); q.push(paint(new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, up * 0.86]].map(p => new THREE.Vector2(...p))), { depth: deep, bevelEnabled: false }).translate(0, y + h, -deep), wall)); for (const e of [-1, 1]) q.push(paint(new THREE.BoxGeometry(l, 0.12, deep + 0.3).translate(e * l / 2, 0.06, -deep / 2 + 0.15).rotateZ(-e * a).translate(0, y + h + up, 0), roof), paint(new THREE.BoxGeometry(l, 0.16, 0.1).translate(e * l / 2, -0.04, 0.26).rotateZ(-e * a).translate(0, y + h + up, 0), WHITE)); }
      else q.push(hip(-w / 2 - 0.35, w / 2 + 0.35, -deep, 0.35, y + h + 0.02, y + h + w * 0.34, roof), box(w + 0.5, 0.14, 0.4, 0, y + h, 0.05, WHITE)); turned(q, turn, x, z);
    }
    /** A dormer with slats in place of glass, under a small white gable: for the attic fans. */
    function louvred(x, z, turn, y, w = 1.35, h = 1.5) {
      const up = w * 0.34, l = Math.hypot(w / 2 + 0.16, up), t = Math.atan2(up, w / 2 + 0.16), q = [box(w, h + 0.5, 2.6, 0, y + h / 2 - 0.25, -1.3, LEAD), box(w + 0.06, h, 0.1, 0, y + h / 2, 0.02, WHITE), box(w - 0.34, h - 0.3, 0.1, 0, y + h / 2, 0.05, SHADOW)]; for (let k = 0; k < 6; k++) q.push(box(w - 0.34, 0.07, 0.14, 0, y + 0.27 + k * (h - 0.42) / 6, 0.06, '#9a9c97'));
      q.push(paint(new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, up]].map(p => new THREE.Vector2(...p))), { depth: 2.6, bevelEnabled: false }).translate(0, y + h, -2.55), WHITE)); for (const e of [-1, 1]) q.push(paint(new THREE.BoxGeometry(l, 0.1, 2.9).translate(e * l / 2, 0.05, -1.25).rotateZ(-e * t).translate(0, y + h + up, 0), TILE), paint(new THREE.BoxGeometry(l, 0.16, 0.12).translate(e * l / 2, -0.02, 0.24).rotateZ(-e * t).translate(0, y + h + up, 0), WHITE)); q.push(box(w + 0.3, 0.12, 0.4, 0, y + h, 0.06, WHITE)); turned(q, turn, x, z);
    }
    /** A back door: a stone bay with an arched porch, a tall arched window over it, and a gable. Returns where it is, so the plain windows behind it are left out. */
    function backs({ a, b, turn = Math.PI, half = 2.45, out = 0.35, rise = 2.0, dormers = [], deep = 1.3, wide = half > 2.9 ? 1.75 : 1.5, glass = half > 2.9 ? 1.45 : 1.3, flat = 0.8 }) {
      const n = [Math.round(Math.sin(turn)), Math.round(Math.cos(turn))], r = [n[1], -n[0]], spot = (x, z) => [a + r[0] * x + n[0] * z, b + r[1] * x + n[1] * z], y = Math.max(...[-1, 0, 1].map(k => land(...spot(k * wide, deep + 0.6)))) + 0.04, low = Math.min(...[-1, 0, 1].map(k => land(...spot(k * half, deep)))) - 0.5, top = T, q = [], z = out, t = Math.PI;
      q.push(box(half * 2, top - low, out + 0.3, 0, (top + low) / 2, out / 2 - 0.15, ASHLAR)); const head = Math.min(y + 3.5, top - 3.2), foot = head + 0.45, spring = top - (rise ? 0.75 : 1.0) - glass * flat;
      if (rise) {      // the gable: stone in front, tiles running back from it
        const e = half + 0.1, l = Math.hypot(e, rise), s = Math.atan2(rise, e); q.push(paint(new THREE.ExtrudeGeometry(new THREE.Shape([[-half, 0], [half, 0], [half, 0.35], [0, rise], [-half, 0.35]].map(p => new THREE.Vector2(...p))), { depth: 0.5, bevelEnabled: false }).translate(0, top - 0.01, out - 0.5), ASHLAR)); for (const k of [-1, 1]) q.push(paint(new THREE.BoxGeometry(l, 0.18, 0.66).translate(k * l / 2, 0.06, out - 0.24).rotateZ(-k * s).translate(0, top + rise + 0.12, 0), TRIM), paint(new THREE.BoxGeometry(l, 0.12, 5.4).translate(k * l / 2, -0.04, out - 3.1).rotateZ(-k * s).translate(0, top + rise + 0.05, 0), TILE), box(0.5, 0.3, 0.7, k * half, top + 0.3, out - 0.24, TRIM));
        const d = half * 0.2, dy = top + rise * 0.36; q.push(cyl(d + 0.14, d + 0.14, 0.14, 0, 0, 0, TRIM, 24).rotateX(t / 2).translate(0, dy, out), cyl(d, d, 0.2, 0, 0, 0, SHADOW, 24).rotateX(t / 2).translate(0, dy, out)); for (let k = -2; k <= 2; k++) q.push(box(2 * Math.sqrt(d * d - (k * d / 2.8) ** 2) - 0.06, 0.06, 0.08, 0, dy + k * d / 2.8, out + 0.1, '#9a9c97'));
      } else q.push(box(half * 2 + 0.3, 0.3, out + 0.5, 0, top + 0.1, out / 2, TRIM));
      // The tall window.
      if (spring > foot + 0.3) { const at = x => spring + Math.sqrt(Math.max(0, 1 - (x / glass) ** 2)) * glass * flat, m = Math.max(3, Math.round(glass * 2 / 0.98)); q.push(archPane(glass + 0.2, spring - foot, 0.1, CREAM, flat, -0.2).translate(0, foot, z), archPane(glass, spring - foot, 0.14, GLASS, flat).translate(0, foot, z)); for (let i = 1; i < m; i++) { const x = -glass + 2 * glass * i / m; q.push(box(0.08, at(x) - foot, 0.08, x, (at(x) + foot) / 2, z + 0.16, '#eceae2')); } for (let v = foot + 1; v < spring + glass * flat - 0.25; v += 1) { const w = v > spring ? glass * Math.sqrt(Math.max(0, 1 - ((v - spring) / (glass * flat)) ** 2)) : glass; q.push(box(w * 2, 0.08, 0.08, 0, v, z + 0.16, '#eceae2')); } q.push(box(glass * 2 + 0.7, 0.2, 0.34, 0, foot - 0.25, z + 0.1, TRIM)); }
      // The porch: one broad arch, and glass doors inside it.
      const h = head - y, f = Math.min(0.62, (h - 2.35) / wide), pw = wide + 0.85; q.push(archWall(pw * 2, h, wide, h - 0.45 - wide * f, 0.7, ASHLAR, f).translate(0, y, z + deep - 0.7), archRing(wide, h - 0.45 - wide * f, 0.36, 0.08, '#bcbfba', f).translate(0, y, z + deep - 0.02), box(pw * 2 + 0.24, 0.2, deep + 0.2, 0, head + 0.08, z + deep / 2, TRIM)); for (const k of [-1, 1]) q.push(box(0.6, h, deep - 0.6, k * (pw - 0.3), y + h / 2, z + (deep - 0.6) / 2, ASHLAR), box(0.85, 1.2, deep, k * (pw - 0.42), y - 0.58, z + deep / 2, ASHLAR));
      const dn = wide > 2 ? 4 : 2, dw = dn * 0.96; q.push(box(wide * 2, h - 0.1, 0.06, 0, y + h / 2, z + 0.03, '#3a3c3e'), box(dw + 0.2, 2.8, 0.1, 0, y + 1.4, z + 0.06, WHITE)); for (let i = 0; i < dn; i++) { const x = (i - (dn - 1) / 2) * 0.96; q.push(box(0.72, 1.75, 0.14, x, y + 1.2, z + 0.07, GLASS), box(0.72, 0.36, 0.14, x, y + 2.5, z + 0.07, GLASS), box(0.04, 0.5, 0.2, x + (i % 2 ? -1 : 1) * 0.36, y + 1.05, z + 0.1, '#d5d8d8')); } q.push(box(wide * 2, 0.7, deep + 0.5, 0, y - 0.33, z + deep / 2 + 0.1, '#b9b5a8'), cyl(0.16, 0.16, 0.08, 0, head - 0.3, z + deep / 2, LAMP, 10));
      turned(q, turn, a, b); for (const d of dormers) for (const k of [-1, 1]) louvred(...spot(k * d, -0.75), turn, lift(0.75) - 0.35); for (const k of [-1, 1]) { const [x, w] = world(...spot(k * (pw - 0.42), z + deep - 0.5)); W.round.push({ x, z: w, r: 0.5, h: 6 }); }
      return { a, b, n, half };
    }
    function chimney(x, z, y0, y1, w = 1.1, d = 0.8) { g.push(box(w, y1 - y0, d, x, (y0 + y1) / 2, z, STONE), box(w + 0.24, 0.2, d + 0.24, x, y1 + 0.05, z, TRIM), box(w * 0.7, 0.3, d * 0.6, x, y1 + 0.25, z, '#8f4a34')); }
    function cupola(x, z, y, k = 1, { base = TILE, tiers = 1 } = {}) {      // a white lantern with round-topped louvres
      const eight = (r0, r1, h, at, col) => paint(new THREE.CylinderGeometry(r0 * k, r1 * k, h * k, 8).rotateY(Math.PI / 8).translate(x, y + at * k, z), col); g.push(box(4.2 * k, 2.2 * k, 4.2 * k, x, y - 0.2 * k, z, base), box(4.5 * k, 0.2 * k, 4.5 * k, x, y + 0.95 * k, z, WHITE), eight(1.95, 1.95, 0.5, 1.25, WHITE), eight(1.72, 1.72, 2.9, 2.9, WHITE), eight(2.05, 1.85, 0.3, 4.45, WHITE), eight(2.2, 2.2, 0.12, 4.65, WHITE));
      for (let i = 0; i < 8; i++) { sh.face([x + Math.sin(i * Math.PI / 4) * 1.6 * k, z + Math.cos(i * Math.PI / 4) * 1.6 * k], [Math.cos(i * Math.PI / 4), -Math.sin(i * Math.PI / 4)], [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]); sh.pane(-0.4 * k, 0.4 * k, y + 1.75 * k, y + 3.4 * k, 0.03, SHADOW); sh.fan(0, y + 3.4 * k, 0, 0.4 * k, 0, Math.PI, 0.03, SHADOW, 6); for (let j = 0; j < 6; j++) sh.pane(-0.4 * k, 0.4 * k, y + (1.85 + j * 0.27) * k, y + (1.95 + j * 0.27) * k, 0.05, TRIM); sh.fan(0, y + 3.4 * k, 0.4 * k, 0.52 * k, 0, Math.PI, 0.06, WHITE, 8); }
      if (tiers > 1) { g.push(eight(1.3, 1.4, 0.4, 4.9, WHITE), eight(1.12, 1.12, 1.4, 5.7, WHITE), eight(1.4, 1.25, 0.2, 6.45, WHITE)); for (let i = 0; i < 4; i++) turned([cyl(0.32 * k, 0.32 * k, 0.1, 0, 0, 0, '#39424c', 16).rotateX(Math.PI / 2).translate(0, y + 5.7 * k, 1.05 * k)], i * Math.PI / 2, x, z); }
      const d = tiers > 1 ? 6.5 : 4.7, r = tiers > 1 ? 1.25 : 1.95; g.push(paint(new THREE.SphereGeometry(r * k, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1).translate(x, y + d * k, z), tiers > 1 ? '#5f6d66' : '#7a3a30'), cyl(0.03, 0.09 * k, 1.5 * k, x, y + (d + r * 0.85 + 0.65) * k, z, '#b08c45', 8), paint(new THREE.SphereGeometry(0.14 * k, 10, 8).translate(x, y + (d + r * 0.85 + 0.25) * k, z), '#b08c45')); if (tiers > 1) g.push(box(1.3 * k, 0.07, 0.05, x, y + (d + r * 0.85 + 1.1) * k, z, DARK), box(0.4 * k, 0.26 * k, 0.05, x + 0.6 * k, y + (d + r * 0.85 + 1.1) * k, z, DARK));
    }
  }, group, shrubs);
  return group;
}
