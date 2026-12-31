// Holland Yates Hall, following Google Street View, a JMU news photo and an aerial photo. Its south side, along East Grace Street, has a covered walk of
// white columns between a bluestone bell tower and a round stone pavilion, with a small lawn in front and a garden behind.
// The glass wings and the brick spine come from tools/build_world.py. The columns' places are worked out in world.js, so you can't walk through them.
import * as THREE from 'three';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { plantShrubs } from './shrubs.js';
import { stoneWork, archWall, archRing, archPane, hip, STONE } from './shapes.js';

const CREAM = '#ece5d4', TRIM = '#d9d0bb', RED = '#8f3a33', RIB = '#7a2f2a', BRICK = '#96583f', QUOIN = '#a4684c', GLASS = '#2f4a68', TILE = '#a9543b', PAVE = '#c3bcad', DARK = '#2b2d2f';

export function makeHolland({ paint, box, cyl, bar }) {
  const F = W.fronts['Holland Yates Hall'], C = F.colonnade, group = new THREE.Group(), mat = stoneWork(), put = (g, x, z, yaw) => { const m = new THREE.Mesh(mergeGeometries(g), mat); m.position.set(x, F.y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; group.add(m); };
  // ---------- the brick front: x along the hall, z out towards the street ----------
  { const g = [], s = F.spine, top = F.top + 0.8, stair = [[s, 1.5], [6.95, 2.7], [5.3, 3.9], [3.65, 5.0], [1.9, 6.0]];
    for (const [z, dir] of [[1.08, 1], [-F.deep - 1.08, -1]]) { stair.forEach(([w, h], i) => { const y0 = i ? stair[i - 1][1] : 0; g.push(box(w * 2, h - y0, 1.0, 0, top + (h + y0) / 2, z, BRICK), box(w * 2 + 0.16, 0.18, 1.2, 0, top + h + 0.05, z, TRIM)); }); for (const x of [-s + 0.45, s - 0.45]) g.push(box(0.9, top, 0.1, x, top / 2, z - dir * 0.15, QUOIN)); }
    const z = 0.94; g.push(archPane(3.2, 17.4, 0.10, GLASS, 1, 17.0).translate(0, 0, z - 0.02), archRing(3.2, 17.4, 0.42, 0.18, QUOIN).translate(0, 0, z - 0.02), box(7.2, 0.4, 0.3, 0, 16.85, z, QUOIN)); for (const a of [0.52, 1.05, 1.57, 2.09, 2.62]) g.push(paint(new THREE.BoxGeometry(0.09, 3.2, 0.08).translate(0, 1.6, 0).rotateZ(a - 1.571).translate(0, 17.4, z + 0.1), '#6d86a4')); g.push(archRing(1.6, 17.4, 0.09, 0.1, '#6d86a4').translate(0, 0, z + 0.05));
    for (const x of [-6.2, 6.2]) for (const y of [7.6, 11.8]) g.push(box(1.6, 1.6, 0.12, x, y, z, '#c8c0ac'), box(1.36, 1.36, 0.16, x, y, z, '#7f97a6'), box(0.08, 1.36, 0.2, x, y, z, CREAM)); for (const x of [-10.4, 10.4]) g.push(box(1.6, 1.6, 0.12, x, 7.2, z, '#c8c0ac'), box(1.36, 1.36, 0.16, x, 7.2, z, '#7f97a6'), box(0.08, 1.36, 0.2, x, 7.2, z, CREAM)); g.push(box(0.6, 0.6, 0.12, 0, top + 3.6, 1.6, CREAM));
    // Pale bands of window along every floor of the glass wings.
    for (let k = 0; k < 5; k++) { const y = (k + 0.52) * F.top / 5 + 0.2, H = 1.25, C2 = '#8fa9b3', R = '#5d7590'; for (const x of [-1, 1]) { const w = F.half - s - 0.5, m = x * (F.half + s) / 2; g.push(box(F.half - s, H, 0.1, m, y, 0.03, C2), box(F.half - s, H, 0.1, m, y, -F.deep - 0.03, C2), box(0.1, H, F.deep, x * (F.half + 0.02), y, -F.deep / 2, C2)); for (let i = 0; i <= 10; i++) g.push(box(0.09, H, 0.18, m - w / 2 + w * i / 10, y, 0.03, R)); for (let i = 1; i < 19; i++) g.push(box(0.18, H, 0.09, x * (F.half + 0.02), y, -F.deep * i / 19, R)); } }
    for (const x of [-1, 1]) g.push(box(F.half - s, 0.3, 0.2, x * (F.half + s) / 2, F.top + 0.72, 0.06, '#3f62b4'), box(0.2, 0.3, F.deep, x * (F.half + 0.02), F.top + 0.72, -F.deep / 2, '#3f62b4')); put(g, ...F.mid, F.yaw); }
  // ---------- the covered walk: x from the bell tower to the pavilion, z out towards the street ----------
  const yaw = Math.atan2(-C.axis[1], C.axis[0]), at = (t, n) => [C.from[0] + C.axis[0] * t - C.axis[1] * n, C.from[1] + C.axis[1] * t + C.axis[0] * n];
  { const g = [], a = 3.4, b = C.l - 5.0, m = (a + b) / 2, l = b - a, p = C.portico;
    for (const [x, z] of C.posts) g.push(box(0.62, 0.14, 0.62, x, 0.09, z, CREAM), cyl(0.25, 0.29, 0.12, x, 0.21, z, CREAM, 16), cyl(0.19, 0.24, 3.3, x, 1.9, z, CREAM, 18), cyl(0.27, 0.19, 0.13, x, 3.6, z, CREAM, 16), box(0.6, 0.13, 0.6, x, 3.73, z, CREAM));
    g.push(box(l, 1.2, 5.0, m, -0.57, 0, STONE), box(l + 0.1, 0.08, 5.1, m, 0.0, 0, PAVE), box(10.6, 1.2, 3.4, p, -0.57, 3.4, STONE), box(10.7, 0.08, 3.5, p, 0.0, 3.4, PAVE), box(9.6, 0.08, 5.2, p, 0.005, -4.7, PAVE));
    for (const z of [-1.8, 1.8]) g.push(box(l, 0.52, 0.5, m, 4.05, z, CREAM)); g.push(box(l, 0.1, 4.3, m, 4.28, 0, '#e2dac7'), box(9.4, 0.5, 0.5, p, 4.05, 3.8, CREAM), box(9.8, 0.1, 11.4, p, 4.31, -1.6, '#e2dac7')); for (const s of [-1, 1]) g.push(box(0.5, 0.5, 5.6, p + s * 4.35, 4.05, 1.2, CREAM));
    g.push(hip(a - 0.5, b + 0.6, -2.65, 2.65, 4.34, 5.55, RED), hip(p - 5.3, p + 5.3, -7.3, 4.7, 4.36, 6.5, RED), hip(38.6, 43.4, -2.9, 3.3, 4.36, 5.7, RED));
    for (let x = a; x < b; x += 0.62) if (Math.abs(x - p) > 5.4) for (const s of [-1, 1]) g.push(bar([x, 5.57, 0], [x, 4.38, s * 2.62], 0.022, RIB, 3));      // the seams of the metal roof
    for (const x of [p - 1.7, p + 1.7]) { g.push(box(2.0, 2.9, 0.2, x, 1.5, -C.wall + 0.08, CREAM)); for (const d of [-0.43, 0.43]) g.push(box(0.8, 2.4, 0.26, x + d, 1.26, -C.wall + 0.1, '#7f97a6'), box(0.05, 0.6, 0.34, x + d * 0.22, 1.15, -C.wall + 0.12, DARK)); }
    for (const x of [p - 3.6, p + 3.6]) g.push(cyl(0.16, 0.12, 0.3, x, 3.5, -C.wall + 0.35, '#fff1cc', 10)); for (let x = a + 5; x < b; x += 9.45) g.push(cyl(0.17, 0.17, 0.06, x, 4.2, 0, '#fff1cc', 14));
    put(g, ...C.from, yaw); }
  // ---------- the bell tower ----------
  { const g = [], h = 6.7, w = 6.7, turn = (q, i) => q.rotateY(i * Math.PI / 2), H = 14.6;
    for (let i = 0; i < 4; i++) g.push(turn(archWall(w, h, 1.6, 3.35, 1.5, STONE).translate(0, 0, w / 2 - 1.5), i), turn(archRing(1.6, 3.35, 0.5, 0.12, CREAM).translate(0, 0, w / 2), i), ...[-1, 1].flatMap(s => [turn(box(1.8, 0.34, 1.62, s * 2.5, 3.2, w / 2 - 0.72, CREAM), i), turn(box(1.86, 0.3, 1.7, s * 2.5, 0.95, w / 2 - 0.72, CREAM), i)]));
    g.push(box(w - 0.4, 0.1, w - 0.4, 0, 0.0, 0, PAVE), box(w - 1, 0.12, w - 1, 0, 5.6, 0, '#e2dac7'), box(w + 0.3, 0.45, w + 0.3, 0, h + 0.05, 0, CREAM), box(w + 1.0, 0.3, w + 1.0, 0, h + 0.4, 0, CREAM), hip(-w / 2 - 0.65, w / 2 + 0.65, -w / 2 - 0.65, w / 2 + 0.65, h + 0.55, h + 2.35, '#6b4238'));
    const eight = (r0, r1, tall, y, c) => paint(new THREE.CylinderGeometry(r0, r1, tall, 8).rotateY(Math.PI / 8).translate(0, y, 0), c); g.push(eight(3.0, 3.0, 1.6, 8.1, CREAM), eight(3.15, 3.15, 0.2, 8.95, TRIM));
    for (let i = 0; i < 8; i++) g.push(archWall(2.06, 4.7, 0.58, 3.1, 0.42, CREAM).translate(0, 9.0, 2.06).rotateY(i * Math.PI / 4), archRing(0.58, 3.1, 0.16, 0.06, TRIM).translate(0, 9.0, 2.48).rotateY(i * Math.PI / 4));
    g.push(eight(2.85, 2.85, 0.35, 13.8, CREAM), eight(3.15, 3.0, 0.22, 14.05, TRIM), eight(0.02, 3.35, 1.55, H + 0.3, '#6b4238'), eight(2.3, 2.3, 0.1, 9.02, TRIM)); g.push(cyl(0.18, 0.5, 0.75, 0, 11.9, 0, '#7c6a3a', 18), cyl(0.5, 0.62, 0.2, 0, 11.45, 0, '#7c6a3a', 18), cyl(0.04, 0.04, 1.6, 0, 13, 0, DARK, 6), bar([-2.1, 12.45, 0], [2.1, 12.45, 0], 0.07, DARK, 6)); put(g, ...C.from, yaw); }
  // ---------- the round pavilion ----------
  { const g = [], r = 4.95, w = 2 * r * Math.tan(Math.PI / 8), eight = (r0, r1, tall, y, c) => paint(new THREE.CylinderGeometry(r0 / Math.cos(Math.PI / 8), r1 / Math.cos(Math.PI / 8), tall, 8).rotateY(Math.PI / 8).translate(0, y, 0), c);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.push(archWall(w, 4.35, 1.2, 2.35, 0.95, STONE).translate(0, 0, r - 0.95).rotateY(a), archRing(1.2, 2.35, 0.36, 0.1, CREAM).translate(0, 0, r).rotateY(a), ...[-1, 1].flatMap(s => [box(w / 2 - 1.16, 0.3, 1.1, s * (w / 4 + 0.6), 2.2, r - 0.44, CREAM).rotateY(a), box(w / 2 - 1.12, 0.26, 1.16, s * (w / 4 + 0.6), 0.85, r - 0.42, CREAM).rotateY(a)])); }
    g.push(eight(r - 0.2, r - 0.2, 0.1, 0, PAVE), eight(r + 0.1, r + 0.1, 0.85, 4.75, CREAM), eight(r + 0.55, r + 0.2, 0.2, 5.25, TRIM), eight(0.02, r + 0.75, 2.2, 6.4, TILE), eight(r - 1, r - 1, 0.1, 4.4, '#e2dac7'), cyl(0.1, 0.16, 0.4, 0, 7.6, 0, TILE, 8), cyl(0.2, 0.16, 0.4, 0, 4.1, 0, '#fff1cc', 10)); put(g, ...at(C.l, 0), yaw); }
  // ---------- the garden behind the columns, and shrubs round the towers ----------
  const list = [], add = (kind, t, n, s) => { const [x, z] = at(t, n); list.push([kind, x, heightAt(x, z), z, s]); };
  for (let t = 6; t < C.l - 6; t += 1.55) if (Math.abs(t - C.portico) > 6) { add(Math.floor(t / 4.65) % 3 ? 'low' : 'plum', t, -5.6, 1.0); if (Math.floor(t / 1.55) % 3 === 0) add('plum', t, -4.4, 1.35); } for (const [t, n, k] of [[-4.6, 2.6, 'low'], [-4.6, 1.2, 'low'], [4.4, 4.6, 'round'], [C.l + 5.8, -3, 'low'], [C.l + 6, -1.6, 'low'], [C.l - 5.6, 4.4, 'round']]) add(k, t, n, 0.95);
  group.add(plantShrubs(list)); return group;
}
