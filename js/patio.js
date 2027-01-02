// The Union's level patio, from JMU's own photos and Google Street View: one wide terrace round Warren Hall, past Grafton-Stovall Theatre and round Taylor Hall.
// On its downhill sides it has a white parapet, a strip of windows under that, and the brick lower floor with its tall narrow windows. The floor itself and its brick
// sides are a low block from tools/build_world.py (union_patio), and the numbers are in tools/massing.py (PATIO). js/commons.js passes in the drawing tools.
import { W, heightAt } from './world.js';
import { plantShrubs } from './shrubs.js';

const WHITE = '#e0dac9', CAP = '#eeeadd', GLASS = '#2c4350', FRAME = '#cfc8b8', DARK = '#2b2d2f', RAIL = '#c9cccb', BRICK = '#8f4a39', WOOD = '#a5673a', PINK = '#c9a294';

export function unionPatio({ F, g, box, cyl, bar, paint }) {
  const [mx, mz] = F.mid, Y = F.y, H = W.fronts['Warren Hall'], s = Math.sin(H.yaw), c = Math.cos(H.yaw);
  const put = (q, x, z, yaw = 0, y = 0) => g.push((yaw ? q.rotateY(yaw) : q).translate(x - mx, y, z - mz)), hall = (a, b) => [H.mid[0] + c * a + s * b, H.mid[1] - s * a + c * b];
  // ---------- THE EDGE ----------
  for (const [side, rim] of Object.entries(F.rim)) {
    const sign = Math.sign(rim.reduce((t, p, i) => { const q = rim[(i + 1) % rim.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) || 1; let run = 0;
    for (let i = 1; i < rim.length; i++) {
      const [ax, az] = rim[i - 1], [bx, bz] = rim[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, ox = uz * sign, oz = -ux * sign, yaw = Math.atan2(-uz, ux), at = (t, d = 0) => [ax + ux * t + ox * d, az + uz * t + oz * d];
      const low = t => heightAt(...at(t, 0.9)) - Y, door = side === 'south' && Math.abs(uz + 0.764) < 0.03 && ux > 0;      // the run beside Warren Hall has the way in under it
      const slab = (w, h, d, t, y, out, k) => put(box(w, h, d, 0, 0, 0, k), ...at(t, out), yaw, y);
      slab(l + 0.26, 1.34, 0.26, l / 2, 0.33, 0.02, WHITE); slab(l + 0.3, 0.08, 0.36, l / 2, 1.03, 0.02, CAP); slab(l + 0.05, 0.05, 0.05, l / 2, 1.2, 0, RAIL); for (let t = 0.6; t < l; t += 1.8) slab(0.04, 0.18, 0.04, t, 1.12, 0, RAIL);
      // The strip of windows, in groups with a white pier between them, wherever the lower floor stands clear of the ground
      const n = Math.max(1, Math.round(l / 1.15)), w = l / n; for (let k = 0; k < n; k++, run++) { const t = (k + 0.5) * w; if (low(t) > -1.5) continue; slab(w + 0.02, 0.86, 0.1, t, -0.77, 0.02, GLASS); slab(run % 5 ? 0.07 : 0.42, 0.86, 0.2, t - w / 2, -0.77, 0.04, run % 5 ? FRAME : WHITE); slab(w + 0.04, 0.12, 0.22, t, -1.26, 0.04, CAP); }
      // Tall narrow windows in the brick, where there is room for a whole floor below
      for (let t = 1.7; t < l - 0.9; t += 2.9) { const y = low(t); if (y > -5.1 || door) continue; slab(0.84, 2.3, 0.1, t, y + 2.05, 0.02, FRAME); slab(0.66, 2.12, 0.16, t, y + 2.05, 0.02, GLASS); slab(0.66, 0.06, 0.2, t, y + 1.5, 0.02, FRAME); slab(1.0, 0.14, 0.26, t, y + 0.84, 0.04, CAP); }
    }
  }
  { // The way in under the patio, between brick piers, on the side by Bluestone Drive
    const [a0, a1] = F.door, b = 17.6, y = heightAt(...hall((a0 + a1) / 2, b + 1)) - Y, h = -0.36 - y, slab = (w, hh, d, a, yy, out, k) => put(box(w, hh, d, 0, 0, 0, k), ...hall(a, b + out), H.yaw, yy), m = (a0 + a1) / 2;
    slab(a1 - a0, h, 0.24, m, y + h / 2, 0, '#3b2a26'); slab(a1 - a0 + 1.6, 0.34, 1.3, m, -0.42, 0.5, WHITE); for (const a of [a0 - 0.3, a1 + 0.3]) slab(0.85, h + 0.4, 1.2, a, y + h / 2 - 0.2, 0.5, BRICK);
    for (let i = 0; i < 4; i++) { const a = m + (i - 1.5) * 1.15; slab(1.05, 2.5, 0.12, a, y + 1.25, 0.14, DARK); slab(0.87, 2.3, 0.14, a, y + 1.25, 0.16, GLASS); slab(0.05, 0.7, 0.1, a + (i % 2 ? -0.36 : 0.36), y + 1.15, 0.26, RAIL); } slab(a1 - a0 - 0.4, 0.5, 0.1, m, y + 2.85, 0.14, GLASS);
  }
  // ---------- THE CAMPUS SIDE: PLANTING BEDS BEHIND LOW WHITE WALLS, AND ROUND TABLES ----------
  const shrubs = []; for (const [a0, a1] of F.beds) { const l = a1 - a0, m = (a0 + a1) / 2; put(box(l, 0.72, 0.3, 0, 0, 0, WHITE), ...hall(m, -17.35), H.yaw, 0.3); put(box(l + 0.06, 0.07, 0.38, 0, 0, 0, CAP), ...hall(m, -17.35), H.yaw, 0.69); let k = 0; for (let a = a0 + 0.9; a < a1 - 0.5; a += 1.35, k++) for (const [b, kind] of [[-18.6, 'round'], [-20.1, k % 3 ? 'low' : 'plum']]) shrubs.push([kind, ...hall(a, b).flatMap((v, i) => i ? [v] : [v, heightAt(...hall(a, b))]), 1.05 + (k % 3) * 0.08]); }
  for (let i = 0; i < 6; i++) { const z = -412.9 - i * 1.3; for (const [x, kind] of [[-203.0, i % 2 ? 'plum' : 'round'], [-204.5, 'plum']]) shrubs.push([kind, x, heightAt(x, z), z, 0.95 + (i % 3) * 0.1]); }      // red barberry between the walk and the patio
  { const R = F.rim.south; for (let i = 4; i < R.length - 1; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i], l = Math.hypot(bx - ax, bz - az), sign = Math.sign((bx - ax) * 1); if (l < 4 || sign < 0) continue; for (let t = 1.6; t < l; t += 3.6) { const x = ax + (bx - ax) * t / l - (bz - az) / l * 1.1, z = az + (bz - az) * t / l + (bx - ax) / l * 1.1; shrubs.push([(i + Math.round(t)) % 3 ? 'low' : 'round', x, heightAt(x, z), z, 0.8]); } } }      // small shrubs along the foot of the wall
  plantShrubs(shrubs);
  for (const a of F.tables) { const [x, z] = hall(a, -23.1), q = [cyl(0.62, 0.62, 0.09, 0, 0.76, 0, PINK, 24), cyl(0.2, 0.28, 0.72, 0, 0.36, 0, '#b9b2a4', 14)]; for (let i = 0; i < 3; i++) { const t = i * 2.094 + a; q.push(...[-0.34, 0, 0.34].map(d => box(0.42, 0.08, 0.34, 0, 0, 0, PINK).rotateY(-(t + d) + Math.PI / 2).translate(Math.cos(t + d) * 1.12, 0.45, Math.sin(t + d) * 1.12)), box(0.14, 0.4, 0.5, 0, 0, 0, '#b9b2a4').rotateY(-t).translate(Math.cos(t) * 1.05, 0.2, Math.sin(t) * 1.05)); } for (const o of q) put(o, x, z, 0, heightAt(x, z) - Y); }
  // ---------- WOODEN CHAIRS, AND THE PERGOLA BESIDE TAYLOR HALL ----------
  const chair = (x, z, yaw, high = 0) => { for (const q of [box(0.56, 0.05, 0.52, 0, 0.42 + high, 0, WOOD), paint(box(0.56, 0.72, 0.05, 0, 0.36, 0, WOOD).rotateX(-0.3).translate(0, 0.42 + high, -0.26), WOOD), ...[-1, 1].flatMap(e => [box(0.1, 0.04, 0.62, e * 0.33, 0.64 + high, 0.02, WOOD), box(0.06, 0.64 + high, 0.06, e * 0.33, (0.64 + high) / 2, 0.26, DARK), box(0.06, 0.5 + high, 0.06, e * 0.3, (0.5 + high) / 2, -0.22, DARK)])]) put(q, x, z, yaw); };
  for (const [a, e] of F.chairs) chair(...hall(a, e * 11.5), H.yaw + (e > 0 ? 0 : Math.PI)); for (const [a, b] of F.rounds) { const [x, z] = hall(a, b); put(cyl(0.55, 0.55, 0.06, 0, 0.94, 0, WOOD, 20), x, z); put(cyl(0.06, 0.24, 0.92, 0, 0.46, 0, DARK, 10), x, z); for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.6; chair(x + Math.cos(t) * 1.05, z + Math.sin(t) * 1.05, Math.atan2(-Math.cos(t), -Math.sin(t)), 0.22); } }
  { const [x, z, w] = F.pergola, yaw = W.fronts['Taylor Hall'].yaw, h = w / 2 - 0.3; for (const i of [-1, 1]) { for (const j of [-1, 1]) g.push(box(0.2, 2.7, 0.2, i * h, 1.35, j * h, WHITE).rotateY(yaw).translate(x - mx, 0, z - mz)); g.push(box(w + 0.5, 0.24, 0.12, 0, 2.72, i * h, WHITE).rotateY(yaw).translate(x - mx, 0, z - mz)); } for (let k = 0; k <= 9; k++) g.push(box(0.07, 0.18, w + 0.5, (k / 9 - 0.5) * (w - 0.2), 2.93, 0, CAP).rotateY(yaw).translate(x - mx, 0, z - mz)); }
}
