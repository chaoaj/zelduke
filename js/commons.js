// Warner Commons up close, following Google Street View and JMU's Union pages: the concrete fins and tall windows of
// Warren and Taylor Halls. D-Hall is in js/dhall.js. The walls and roofs come from tools/build_world.py.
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
  return group;
}
