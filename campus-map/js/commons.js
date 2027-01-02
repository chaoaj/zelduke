// Warner Commons up close, following Google Street View and JMU's Union pages: the concrete fins and tall windows of
// Warren and Taylor Halls. D-Hall is in js/dhall.js. The walls and roofs come from tools/build_world.py.
// Each hall has its own space: x runs along its front, y is up from its ground floor, and +z comes out of the front.
import * as THREE from 'three';
import { later } from './regions.js';
import { W, heightAt } from './world.js';
import { unionPatio } from './patio.js';
import { mergeGeometries } from './merge.js';
import { stoneWork, archPane, archRing, STONE } from './shapes.js';

const CONCRETE = '#d8d0bc', SHADE = '#b9b09b', GLASS = '#2c4350', FRAME = '#c9c2b2', DARK = '#2b2d2f';

export function makeCommons({ paint, box, cyl, bar }) {
  const group = new THREE.Group(), mat = stoneWork(), hall = (n, draw) => { const F = W.fronts[n]; if (F) later(n, F.mid[0], F.mid[1], 50, () => { const g = [], s = Math.sin(F.yaw), c = Math.cos(F.yaw); draw(F, g, (x, z) => heightAt(F.mid[0] + c * x + s * z, F.mid[1] - s * x + c * z) - F.y); const m = new THREE.Mesh(mergeGeometries(g), mat); m.position.set(F.mid[0], F.y, F.mid[1]); m.rotation.y = F.yaw; m.castShadow = m.receiveShadow = true; group.add(m); }, group); };
  // ---------- WARREN HALL ----------
  // A glass floor level with the patio, five bays a side between concrete posts, and a concrete floor hanging out over it with narrow windows between fins.
  hall('Warren Hall', (F, g) => {
    const [a, b] = F.half, [c, d] = F.core, top = F.glass, bay = (c * 2 - 0.6) / 5;
    for (const s of [-1, 1]) {
      for (let x = -a + 3.4; x < a - 3; x += 1.34) g.push(box(0.62, 1.55, 0.14, x, 8.75, s * b, GLASS), box(0.14, 2.1, 0.5, x + 0.67, 8.6, s * (b + 0.2), CONCRETE), box(0.7, 0.1, 0.2, x, 7.92, s * (b + 0.05), SHADE)); g.push(box(0.14, 2.1, 0.5, -a + 2.73, 8.6, s * (b + 0.2), CONCRETE));
      g.push(box(a * 2 + 0.1, 0.5, 0.3, 0, top + 0.2, s * (b + 0.02), CONCRETE)); for (let i = 0; i <= 5; i++) g.push(box(0.6, top, 0.8, -c + 0.3 + i * bay, top / 2, s * (d + 0.2), CONCRETE));
      for (let i = 0; i < 5; i++) { const x = -c + 0.3 + (i + 0.5) * bay; g.push(box(bay - 0.6, 0.12, 0.16, x, 2.5, s * (d + 0.04), FRAME), box(bay - 0.6, 0.16, 0.2, x, 0.08, s * (d + 0.04), FRAME), ...[-0.34, 0, 0.34].map(t => box(0.1, top, 0.16, x + t * (bay - 0.6), top / 2, s * (d + 0.04), FRAME))); g.push(cyl(0.09, 0.09, 0.3, x, top - 0.16, s * (d + 2.1), '#fff1cc', 10)); }
      for (let z = -b + 2.6; z < b - 2; z += 1.34) if (Math.abs(z) > 5.4) g.push(box(0.14, 1.55, 0.62, s * a, 8.75, z, GLASS), box(0.5, 2.1, 0.14, s * (a + 0.2), 8.6, z + 0.67, CONCRETE)); g.push(box(0.3, 0.5, b * 2, s * (a + 0.02), top + 0.2, 0, CONCRETE));
    }
    g.push(box(a * 2 - 0.1, 0.16, b * 2 - 0.1, 0, top - 0.06, 0, '#cfc8b6'));
  });
  // ---------- THE PATIO ----------
  hall('Union Patio', (F, g) => unionPatio({ F, g, box, cyl, bar, paint }));
  // ---------- TAYLOR HALL ----------
  hall('Taylor Hall', (F, g) => {
    const [a, b] = F.half, tall = F.crown;
    // The east front: five tall windows in a concrete frame, with doors below.
    const x = a + 0.12, w = 1.86; g.push(box(0.2, tall, w * 5 + 0.4, x, tall / 2, 0, GLASS)); for (let i = 0; i <= 5; i++) g.push(box(0.75, tall, 0.5, x + 0.12, tall / 2, (i - 2.5) * w, CONCRETE)); for (const y of [2.75, 5.1, 7.4, 9.7]) g.push(box(0.3, 0.12, w * 5, x + 0.02, y, 0, FRAME)); g.push(box(0.62, 0.55, w * 5 + 0.5, x + 0.1, 3.05, 0, CONCRETE));
    for (const z of [-w, 0]) for (const d of [-0.36, 0.36]) g.push(box(0.12, 2.35, 0.66, x + 0.12, 1.2, z + d, '#3f5561'), box(0.1, 0.1, 0.05, x + 0.2, 1.1, z + d * 0.25, '#d9dcdb')); g.push(box(2.4, 0.16, 11.4, x + 1.2, -0.06, 0, '#b8b1a3'));
    for (const s of [-1, 1]) {      // the long sides
      const z = s * (b + 0.06); for (let i = 0; i < 6; i++) g.push(box(1.15, 4.2, 0.14, -7 + i * 1.75, 9.9, z, GLASS), box(1.15, 0.1, 0.2, -7 + i * 1.75, 9.6, z, FRAME)); for (let i = 0; i <= 6; i++) g.push(box(0.6, 4.6, 0.45, -7.87 + i * 1.75, 10, z, CONCRETE)); g.push(box(11.2, 0.45, 0.5, -2.6, 7.65, z, CONCRETE)); for (const q of [9.4, 13]) g.push(box(1.1, 4.2, 0.14, q, 9.9, z, GLASS), box(0.35, 4.6, 0.3, q - 0.72, 10, z, CONCRETE), box(0.35, 4.6, 0.3, q + 0.72, 10, z, CONCRETE));
      
    }
  });
  return group;
}
