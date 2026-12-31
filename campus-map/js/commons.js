// Warner Commons up close, following Google Street View, JMU's Union pages and Studio Broad's photo of D-Hall: the concrete fins and tall windows of
// Warren and Taylor Halls, and D-Hall's stone arches, terrace and clock. The walls and roofs come from tools/build_world.py.
// Each hall has its own space: x runs along its front, y is up from its ground floor, and +z comes out of the front.
import * as THREE from 'three';
import { later } from './regions.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { stoneWork, archPane, archRing, STONE } from './shapes.js';

const CONCRETE = '#d8d0bc', SHADE = '#b9b09b', GLASS = '#2c4350', FRAME = '#c9c2b2', DARK = '#2b2d2f';

export function makeCommons({ paint, box, cyl, bar }) {
  const group = new THREE.Group(), mat = stoneWork(), hall = (n, draw) => { const F = W.fronts[n]; if (F) later(n, F.mid[0], F.mid[1], 50, () => { const g = [], s = Math.sin(F.yaw), c = Math.cos(F.yaw); draw(F, g, (x, z) => heightAt(F.mid[0] + c * x + s * z, F.mid[1] - s * x + c * z) - F.y); const m = new THREE.Mesh(mergeGeometries(g), mat); m.position.set(F.mid[0], F.y, F.mid[1]); m.rotation.y = F.yaw; m.castShadow = m.receiveShadow = true; group.add(m); }, group); };
  // ---------- WARREN HALL ----------
  hall('Warren Hall', (F, g, land) => {
    const [a, b] = F.half, e = a - F.ends, face = b + 1.1;
    for (const s of [-1, 1]) {
      for (let x = -e + 1; x < (s > 0 ? e - 0.5 : 10.4); x += 1.34) g.push(box(0.62, 1.55, 0.14, x, 8.75, s * face, GLASS), box(0.14, 2.1, 0.5, x + 0.67, 8.6, s * (face + 0.2), CONCRETE), box(0.7, 0.1, 0.2, x, 7.92, s * (face + 0.05), SHADE)); g.push(box(0.14, 2.1, 0.5, -e + 0.33, 8.6, s * (face + 0.2), CONCRETE));      // narrow windows between concrete fins
      g.push(box(e * 2, 0.22, 4.3, 0, F.glass - 0.08, s * (b - 1.05), SHADE), box(e * 2 + 0.1, 0.5, 0.3, 0, F.glass + 0.2, s * (face + 0.02), CONCRETE)); for (let x = -e + 0.4; x <= e; x += (e * 2 - 0.8) / 5) g.push(box(0.6, F.glass, 0.8, x, F.glass / 2, s * (b - 2.6), CONCRETE));
      g.push(box(a * 2 + 0.2, 0.9, 0.3, 0, 0.05, s * (b + 0.02), CONCRETE));
    }
    // The brick base shows on the downhill side: a ribbon of windows, and a way in under it.
    const y = land(1.5, b + 1), z = b + 0.28; g.push(box(a * 2 - 5, 0.95, 0.12, 0, -1.25, z, GLASS)); for (let x = -a + 2.6; x < a - 2; x += 1.75) g.push(box(0.09, 0.95, 0.18, x, -1.25, z, FRAME)); if (y < -3) { g.push(box(8.6, 3.2, 0.2, 1.5, y + 1.6, z, DARK), box(9.4, 0.4, 0.9, 1.5, y + 3.3, z + 0.3, CONCRETE)); for (const x of [-2.9, 5.9]) g.push(box(0.5, 3.3, 0.9, x, y + 1.6, z + 0.3, CONCRETE)); for (const x of [-1.2, 0.9, 3.0]) g.push(box(1.7, 2.5, 0.16, x + 0.3, y + 1.25, z + 0.08, GLASS), box(0.07, 0.6, 0.12, x + 1.0, y + 1.15, z + 0.2, FRAME)); }
  });
  // ---------- TAYLOR HALL ----------
  hall('Taylor Hall', (F, g) => {
    const [a, b] = F.half, tall = F.crown;
    // The east front: five tall windows in a concrete frame, with doors below.
    const x = a + 0.12, w = 1.86; g.push(box(0.2, tall, w * 5 + 0.4, x, tall / 2, 0, GLASS)); for (let i = 0; i <= 5; i++) g.push(box(0.75, tall, 0.5, x + 0.12, tall / 2, (i - 2.5) * w, CONCRETE)); for (const y of [2.75, 5.1, 7.4, 9.7]) g.push(box(0.3, 0.12, w * 5, x + 0.02, y, 0, FRAME)); g.push(box(0.62, 0.55, w * 5 + 0.5, x + 0.1, 3.05, 0, CONCRETE));
    for (const z of [-w, 0]) for (const d of [-0.36, 0.36]) g.push(box(0.12, 2.35, 0.66, x + 0.12, 1.2, z + d, '#3f5561'), box(0.1, 0.1, 0.05, x + 0.2, 1.1, z + d * 0.25, '#d9dcdb')); g.push(box(2.4, 0.16, 11.4, x + 1.2, -0.06, 0, '#b8b1a3'));
    for (const s of [-1, 1]) {      // the long sides
      const z = s * (b + 0.06); for (let i = 0; i < 6; i++) g.push(box(1.15, 6.4, 0.14, -7 + i * 1.75, 8.5, z, GLASS), box(1.15, 0.1, 0.2, -7 + i * 1.75, 8.3, z, FRAME)); for (let i = 0; i <= 6; i++) g.push(box(0.6, 7, 0.45, -7.87 + i * 1.75, 8.7, z, CONCRETE)); g.push(box(11.2, 0.55, 0.5, -2.6, 5.1, z, CONCRETE)); for (const q of [9.4, 13]) g.push(box(1.1, 6.4, 0.14, q, 8.5, z, GLASS), box(0.35, 6.9, 0.3, q - 0.72, 8.6, z, CONCRETE), box(0.35, 6.9, 0.3, q + 0.72, 8.6, z, CONCRETE));
      for (let q = -14.5; q < 15; q += 3.6) g.push(box(0.8, 1.9, 0.14, q, 1.9, z, GLASS), box(1.05, 0.14, 0.24, q, 0.88, z, CONCRETE)); g.push(box(a * 2 + 0.1, 0.5, 0.2, 0, 3.9, z, CONCRETE));
    }
  });
  // ---------- D-HALL ----------
  hall('D-Hall', (F, g, land) => {
    const a = F.half, top = F.floor, T = F.terrace; for (let i = 0; i < 6; i++) {      // six wide arches, with dining rooms behind the glass
      const x = -20.6 + i * 6.35, f = 0.5; g.push(archPane(2.35, 2.55, 0.10, GLASS, f, -1).translate(x, 0, 0.0), archRing(2.35, 2.55, 0.5, 0.26, '#cfc7b4', f).translate(x, 0, 0)); for (const s of [-1, 1]) g.push(box(0.5, 3.6, 0.26, x + s * 2.6, 0.78, 0.13, '#cfc7b4')); for (const k of [-0.8, 0.8]) g.push(box(0.09, 4.4, 0.16, x + k, 1.4, 0.08, FRAME)); g.push(box(4.7, 0.09, 0.16, x, 2.4, 0.08, FRAME));
      g.push(box(1.0, top + 1, 0.75, x - 3.175, top / 2 - 0.5, 0.3, STONE), box(1.14, 0.16, 0.9, x - 3.175, 3.2, 0.32, '#cfc7b4'));
    }
    g.push(box(1.0, top + 1, 0.75, 17.05, top / 2 - 0.5, 0.3, STONE), box(a * 2 - 7.2, 1.15, 0.9, -3.75, top + 0.1, 0.2, '#ddd6c6'), box(a * 2 - 7.2, 0.12, 1.1, -3.75, top + 0.72, 0.2, '#cfc7b4'));
    for (let x = -a + 0.4; x < 17; x += 2.05) g.push(box(0.05, 0.75, 0.05, x, top + 1.1, 0.3, DARK)); for (const h of [0.95, 1.2, 1.46]) g.push(bar([-a + 0.4, top + h, 0.3], [17, top + h, 0.3], 0.022, DARK, 4));
    for (let x = -21; x < 15; x += 5.2) g.push(cyl(0.035, 0.035, 2.5, x, top + 1.3, -3.6, '#8b9096', 8), cyl(0.05, 1.55, 0.62, x, top + 2.45, -3.6, '#e4dcc8', 8), cyl(0.5, 0.5, 0.05, x, top + 0.78, -3.6, '#8b9096', 14));      // umbrellas on the terrace
    g.push(box(a * 2 - 8, 1.5, 0.5, -3.6, F.eave - 0.72, -T + 0.1, '#ddd6c6'), box(a * 2 - 8, 0.35, 0.5, -3.6, top + 2.9, -T + 0.05, FRAME)); for (let x = -a + 0.6; x < 17; x += 6.35) g.push(box(0.5, F.eave - top, 0.5, x, (F.eave + top) / 2, -T + 0.15, '#ddd6c6'));
    // The clock tower.
    const cx = a - 3.7, y = F.clock; g.push(box(8, 0.5, 8.1, cx, y + 0.95, -3.63, '#cfc7b4'), box(7.7, 0.28, 7.8, cx, y - 4.15, -3.63, '#cfc7b4')); const front = (q, turn, x, z) => q.forEach(m => g.push(m.rotateY(turn).translate(x, 0, z)));
    for (const [turn, x, z] of [[0, cx, 0.15], [Math.PI / 2, a, -3.63]]) {
      const dial = [paint(new THREE.CylinderGeometry(1.5, 1.5, 0.16, 36).rotateX(Math.PI / 2).translate(0, y - 1.75, 0.06), '#b9ae98'), paint(new THREE.CylinderGeometry(1.34, 1.34, 0.2, 36).rotateX(Math.PI / 2).translate(0, y - 1.75, 0.07), '#f4f1e6')]; for (let i = 0; i < 12; i++) dial.push(paint(new THREE.BoxGeometry(i % 3 ? 0.07 : 0.12, 0.26, 0.05).translate(0, 1.12, 0).rotateZ(-i * Math.PI / 6).translate(0, y - 1.75, 0.18), DARK)); for (const [l, w, r] of [[0.72, 0.12, -1.0], [1.02, 0.08, 1.05]]) dial.push(paint(new THREE.BoxGeometry(w, l, 0.05).translate(0, l / 2 - 0.1, 0).rotateZ(r).translate(0, y - 1.75, 0.22), DARK)); front(dial, turn, x, z);
      front([-1.25, 1.25].flatMap(k => [box(1.25, 7.2, 0.16, k, 9.2, 0.04, GLASS), ...[-0.68, 0.68].map(j => box(0.18, 7.5, 0.24, k + j, 9.2, 0.05, '#cfc7b4')), ...[6.9, 8.4, 9.9, 11.4].map(h => box(1.25, 0.09, 0.2, k, h, 0.05, FRAME))]), turn, x, z); front([archPane(1.7, 2.6, 0.12, GLASS, 1, -1), archRing(1.7, 2.6, 0.42, 0.26, '#cfc7b4'), box(0.09, 5, 0.2, 0, 1.7, 0.05, FRAME)], turn, x, z);
    }
  });
  return group;
}
