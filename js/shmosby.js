// Shmosby, a 14-pound Jack Russell and Chihuahua mix, at life size: about 30 centimetres (a foot) at the shoulder. Our own model, cast in bronze by statues.js.
// He is described as a set of rounded shapes that melt into each other. solid() says how far a point is from that surface, and skin() wraps a mesh around it.
// Everything here is in centimetres, before SIZE is applied: +z is forward, +y is up, and his paws stand at y = 0.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

const SIZE = 0.928;                                           // brings the finished body to 14 pounds by volume
const HEAD = { at: [0, 38, 14.5], turn: -0.62, tilt: 0.13, size: 1.12, low: [2.7, 0.9] };      // he looks back over his right shoulder a little, with his head tipped to one side
const cy = Math.cos(HEAD.turn), sy = Math.sin(HEAD.turn), cr = Math.cos(HEAD.tilt), sr = Math.sin(HEAD.tilt);
// From his body's space to his head's, and back.
const intoHead = (x, y, z) => { x = (x - HEAD.at[0]) / HEAD.size; y = (y + HEAD.low[0] - HEAD.at[1]) / HEAD.size; z = (z + HEAD.low[1] - HEAD.at[2]) / HEAD.size; const a = x * cy - z * sy, c = x * sy + z * cy; return [a * cr + y * sr, -a * sr + y * cr + HEAD.at[1], c + HEAD.at[2]]; };
const outOfHead = (x, y, z) => { y -= HEAD.at[1]; z -= HEAD.at[2]; const a = x * cr - y * sr, b = x * sr + y * cr; const k = HEAD.size; return [(a * cy + z * sy) * k + HEAD.at[0], b * k + HEAD.at[1] - HEAD.low[0], (-a * sy + z * cy) * k + HEAD.at[2] - HEAD.low[1]]; };

export const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, carve = (a, b, k) => -melt(-a, b, k);
export const egg = (x, y, z, cx, cy1, cz, a, b, c) => { const u = (x - cx) / a, v = (y - cy1) / b, w = (z - cz) / c, k = Math.hypot(u, v, w), g = Math.hypot(u / a, v / b, w / c); return g < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / g; };
// A limb from one point to another that gets thinner on the way.
export const limb = (x, y, z, ax, ay, az, bx, by, bz, r0, r1) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - lerp(r0, r1, t); };

function solid(x, y, z) {
  const m = Math.abs(x); let d;      // both sides match, so work out one
  // Body: a deep chest, a tucked-up waist and a round rump.
  d = egg(x, y, z, 0, 23.0, 7.0, 6.5, 8.0, 7.9); d = melt(d, egg(x, y, z, 0, 24.2, -1, 6.2, 7.2, 10.8), 4); d = melt(d, limb(x, y, z, 0, 26.0, -5, 0, 25.9, -12, 5.1, 5.1), 4); d = melt(d, egg(x, y, z, 0, 25.0, -13.0, 5.5, 6.0, 5.6), 4); d = melt(d, limb(x, y, z, 0, 26.8, 7.8, 0, 36, 13.0, 5.6, 4.2), 4.5);
  // Front legs, then back legs. Each ends in a paw with four toes.
  if (y < 30) {
    let f = limb(m, y, z, 3.7, 23, 9, 4.3, 16.2, 6.4, 3.3, 2.2); f = melt(f, limb(m, y, z, 4.3, 16.2, 6.4, 4.2, 6.4, 7.4, 2.1, 1.6), 1.6); f = melt(f, limb(m, y, z, 4.2, 6.4, 7.4, 4.2, 2.2, 8.4, 1.6, 1.5), 1); f = melt(f, egg(m, y, z, 4.2, 1.35, 9.3, 1.95, 1.45, 2.3), 1);
    let b = limb(m, y, z, 3.3, 22.6, -13.2, 4.5, 14.8, -9.2, 4.9, 2.8); b = melt(b, limb(m, y, z, 4.5, 14.8, -9.2, 4.3, 8.8, -16.6, 2.8, 1.5), 2); b = melt(b, limb(m, y, z, 4.3, 8.8, -16.6, 4.3, 2.2, -15.4, 1.55, 1.45), 1.2); b = melt(b, egg(m, y, z, 4.3, 1.3, -14.1, 1.95, 1.45, 2.4), 1);
    for (const t of [-1.35, -0.45, 0.45, 1.35]) { const back = Math.abs(t) > 1 ? 0.75 : 0; f = melt(f, egg(m, y, z, 4.2 + t, 0.95, 10.9 - back, 0.62, 0.95, 1.05), 0.35); b = melt(b, egg(m, y, z, 4.3 + t, 0.95, -12.5 - back, 0.62, 0.95, 1.05), 0.35); }
    d = melt(d, f, 2.6); d = melt(d, b, 2.6);
  }
  // Tail, held up in a happy curve.
  if (z < -12) { let t = limb(x, y, z, 0, 29.2, -17.4, 0, 33.4, -21.2, 1.75, 1.45); t = melt(t, limb(x, y, z, 0, 33.4, -21.2, 0, 38.6, -22.0, 1.45, 1.2), 1.5); t = melt(t, limb(x, y, z, 0, 38.6, -22, 0, 43, -19.6, 1.2, 0.75), 1.5); d = melt(d, t, 2.2); }
  if (y > 29) d = melt(d, face(...intoHead(x, y, z)) * HEAD.size, 2.6);
  return d;
}
// The head: a high round forehead and a slim muzzle that narrows to a point.
function face(x, y, z) {
  const m = Math.abs(x); let d = egg(x, y, z, 0, 42.4, 15.6, 4.7, 4.5, 5.1); d = melt(d, egg(m, y, z, 2.3, 40.2, 17.2, 2.5, 2.5, 3.0), 1.6); d = melt(d, limb(x, y, z, 0, 40.4, 18.4, 0, 39.8, 25.6, 2.75, 1.0), 1.9); d = melt(d, limb(x, y, z, 0, 38.5, 17.4, 0, 38.7, 24.4, 1.75, 0.65), 0.9);
  d = melt(d, egg(m, y, z, 2.2, 43.9, 18.6, 1.3, 0.6, 1.2), 1.4);                                                         // brows
  d = carve(d, egg(m, y, z, 2.75, 42.1, 20.3, 1.15, 1.0, 1.2), 0.7);                                                       // eye sockets
  d = melt(d, egg(x, y, z, 0, 40.2, 26.5, 0.8, 0.68, 0.64), 0.35); return carve(d, egg(m, y, z, 0.42, 40.12, 27.08, 0.18, 0.17, 0.3), 0.12);      // nose and nostrils
}

// Wrap a mesh around a shape, inside a box that starts at lo: one corner in every small cube the surface passes through, pulled exactly onto it.
export function skin(step, solid, lo, size) {
  const n = size.map(v => Math.ceil(v / step) + 1), [A, B, C] = n, at = (i, j, k) => (k * B + j) * A + i, D = new Float32Array(A * B * C), P = [], N = [], I = [], id = new Int32Array(A * B * C).fill(-1);
  // Skip ahead through empty space: a point that is 5 cm away can't have the surface 1 cm from it.
  for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A;) { const d = solid(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step), jump = Math.max(1, Math.floor(Math.abs(d) * 0.45 / step)); for (let q = 0; q < jump && i < A; q++, i++) D[at(i, j, k)] = d; }
  const e = 0.12, slope = (x, y, z) => { const g = [solid(x + e, y, z) - solid(x - e, y, z), solid(x, y + e, z) - solid(x, y - e, z), solid(x, y, z + e) - solid(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map(v => v / l); };
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let sx = 0, sy1 = 0, sz = 0, c = 0; const v = q => D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2 & 1))];
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const a = v(q), d = v(q | b); if (a < 0 !== d < 0) { const t = a / (a - d); sx += (q & 1) + (b === 1 ? t : 0); sy1 += (q >> 1 & 1) + (b === 2 ? t : 0); sz += (q >> 2 & 1) + (b === 4 ? t : 0); c++; } }
    if (!c) continue; let p = [lo[0] + (i + sx / c) * step, lo[1] + (j + sy1 / c) * step, lo[2] + (k + sz / c) * step], g = slope(...p); const off = clamp(solid(...p), -step * 0.5, step * 0.5); p = p.map((q, w) => q - g[w] * off); id[at(i, j, k)] = P.length / 3; P.push(...p); N.push(...g);
  }
  const quad = (a, b, c, d, flip) => flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d);
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) {
    const s = D[at(i, j, k)] < 0; if (s !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s); if (s !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

// Big ears that stand up and fold over at the tips. s: 1 for his left, -1 for his right.
function ear(s) {
  const rows = 22, sides = 24, P = [], I = []; for (let j = 0; j <= rows; j++) {
    const v = j / rows, bend = smooth(0.50, 0.95, v) * 2.15, wide = 2.7 * Math.max(0, 1 - v ** 1.5) ** 0.72 + 0.12, thick = lerp(0.62, 0.24, smooth(0, 0.5, v)) * (j === rows ? 0.2 : 1);
    if (!j) { ear.y = 0; ear.z = 0; ear.a = -0.12; } else { const a = -0.12 + bend, h = 8.8 / rows; ear.y += Math.cos((a + ear.a) / 2) * h; ear.z += Math.sin((a + ear.a) / 2) * h; ear.a = a; }
    for (let k = 0; k < sides; k++) {
      const t = k / sides * 6.2832, u = Math.cos(t) * wide, w = Math.sin(t) * thick - 0.17 * (wide * wide - u * u) * (1 - 0.55 * smooth(0.45, 0.9, v)) * lerp(1, 0.75, v), ny = -Math.sin(ear.a), nz = Math.cos(ear.a);      // cupped, open to the front
      const x = u, y = ear.y + ny * w, z = ear.z + nz * w, out = 0.36, x1 = x * Math.cos(out) + y * Math.sin(out), y1 = -x * Math.sin(out) + y * Math.cos(out), tw = 0.42; P.push(...outOfHead(s * (3.05 + x1 * Math.cos(tw) + z * Math.sin(tw)), 44.6 + y1, 14.6 - x1 * Math.sin(tw) + z * Math.cos(tw)));
      if (j < rows) { const a = j * sides + k, b = j * sides + (k + 1) % sides; s > 0 ? I.push(a, a + sides, b, b, a + sides, b + sides) : I.push(a, b, a + sides, b, b + sides, a + sides); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const ball = (p, r) => { const g = new THREE.SphereGeometry(r, 16, 12).translate(...p); g.deleteAttribute('uv'); return g; };
// A small dark nose, sitting just proud of the bronze, with two nostrils pressed into it.
function nose() {
  const g = new THREE.SphereGeometry(1, 28, 20), p = g.attributes.position; g.deleteAttribute('uv'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), dent = z > 0 ? 0.30 * Math.exp(-(((Math.abs(x) - 0.48) / 0.20) ** 2) - ((y + 0.12) / 0.24) ** 2) : 0; p.setXYZ(i, ...outOfHead(x * 0.90, 40.24 + y * 0.74, 26.5 + z * 0.74 * (1 - dent))); }
  g.computeVertexNormals(); return g;
}
// A collar that lies on his neck all the way round, with a round tag.
function collar() {
  const mid = new THREE.Vector3(0, 32.0, 10.7), up = new THREE.Vector3(0, 9.2, 5.2).normalize(), side = new THREE.Vector3(1, 0, 0), fore = new THREE.Vector3().crossVectors(side, up).normalize(), pts = [], p = new THREE.Vector3();
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832; let r = 1; for (; r < 9; r += 0.1) { p.copy(mid).addScaledVector(side, Math.sin(a) * r).addScaledVector(fore, Math.cos(a) * r); if (solid(p.x, p.y, p.z) > 0.12) break; } pts.push(p.clone()); }
  const band = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 72, 0.42, 8, true), front = pts.reduce((a, b) => b.z > a.z ? b : a), tag = new THREE.CylinderGeometry(1.15, 1.15, 0.22, 20).rotateX(Math.PI / 2 - 0.25).translate(front.x, front.y - 1.5, front.z + 0.55); band.deleteAttribute('uv'); tag.deleteAttribute('uv'); return [band, tag];
}

// A dark line for his mouth, laid on the surface and turned up at the corners.
function smile() {
  const pts = []; for (let i = -14; i <= 14; i++) { const t = i / 14, a = t * 1.72, y = 38.95 + 1.15 * Math.abs(t) ** 3; let r = 1; while (r < 9 && face(Math.sin(a) * r, y, 20 + Math.cos(a) * r) < 0) r += 0.04; pts.push(new THREE.Vector3(...outOfHead(Math.sin(a) * r, y, 20 + Math.cos(a) * r))); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.15, 6, false); g.deleteAttribute('uv'); return g;
}

// Returns the pieces, in metres: [shape, colour]. step: how fine the mesh is, in centimetres.
export function shmosby(step = 0.5) {
  const eyes = [-1, 1].flatMap(s => [[ball(outOfHead(s * 2.5, 42.1, 19.55), 1.16), '#22170f'], [ball(outOfHead(s * 2.5 - 0.42, 42.62, 20.52), 0.17), '#cdbb92']]);
  return [[skin(step, solid, [-9.5, -0.6, -25], [19, 48.5, 59]), '#84603a'], [ear(1), '#84603a'], [ear(-1), '#84603a'], ...eyes, [nose(), '#22170f'], [smile(), '#22170f'], ...collar().map(g => [g, '#c79a48'])].map(([g, c]) => [g.scale(SIZE / 100, SIZE / 100, SIZE / 100), c]);
}
