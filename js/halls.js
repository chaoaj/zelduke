// Halls away from the Quad, drawn with the same tools (see js/quad.js): Hillcrest, Wine-Price, Grafton-Stovall, Mr. Chips, the Student Success Center,
// the Forbes Center, and one brick house on Mason Street. They follow Google Street View and aerial photos. Walls and roofs come from MORE in tools/massing.py.
import * as THREE from 'three';
import { heightAt } from './world.js';
import { hip, STONE, GLASS, BRICK } from './shapes.js';
import { board } from './tunnel.js';

const WHITE = '#e6e1d4', TRIM = '#cfc9ba', DARK = '#26292c', TILE = '#a9573c', LAMP = '#fff1cc', LEAD = '#5e605f', CREAM = '#ddd5c1', SLATE = '#7d868b', TAN = '#b79f79', COPPER = '#9a5a36', WOOD = '#6b4226';
const row = (y, h, n = 2, more = {}) => ({ y, h, n, w: 1.02, ...more });
export const HALL_LOOKS = {
  'Hillcrest Hall': { every: 4.3, rows: [row(0.85, 1.7, 2), row(4.1, 1.6, 2)] },
  'Wine-Price Building': { every: 6.0, rows: [-1, 0, 1, 2].map(i => row(3.6 * i + 0.95, 1.7, 4, { w: 0.98 })) },
  'Student Success Center': { by: (b, [a]) => b.w === 'stone' ? (a > 8 ? { every: 5.4, rows: [row(0.7, 2.7, 3, { w: 1.25 }), row(4.7, 2.7, 3, { w: 1.25 })] } : { every: 3.0, rows: [row(1.0, 1.6, 1, { w: 1.0 }), row(5.0, 1.6, 1, { w: 1.0 })] })
    : b.w === 'brick' ? { every: 4.4, rows: [row(9.6, 2.2, 2, { w: 1.05 }), row(15.0, 2.0, 2), row(19.0, 2.0, 2)] } : b.w === 'blueglass' ? null : { every: 4.4, rows: [0, 1, 2, 3].map(i => row(4 * i + 1.0, 1.7, 2)) } },
  'Forbes Center for the Performing Arts': { by: b => b.w === 'stone' ? { every: 6.2, rows: [row(1.1, 1.9, 2, { w: 1.1 }), row(5.4, 2.3, 2, { w: 1.1 })] } : b.top - b.g > 14 ? null : { every: 5.6, rows: [row(1.1, 1.5, 2, { w: 0.95 }), row(5.9, 1.5, 2, { w: 0.95 })] } },
  'the house with the star': { every: 2.9, rows: [row(0.75, 1.65, 1, { w: 0.98 }), row(3.85, 1.55, 1, { w: 0.98 })], shutters: true },
};

export function hallFronts({ F, T, g, sh, box, cyl, bar, paint, land, column, doors, pediment, add }) {
  // A row of glass doors, w wide, with a white frame.
  const glassDoors = (a, b, w, h = 2.9, frame = WHITE) => { const n = Math.max(2, Math.round(w / 1.05)); g.push(box(w + 0.3, h + 0.2, 0.2, a, h / 2 + 0.05, b + 0.04, frame)); for (let i = 0; i < n; i++) { const x = a + (i - (n - 1) / 2) * w / n; g.push(box(w / n - 0.12, 2.1, 0.26, x, 1.1, b + 0.04, GLASS), box(w / n - 0.12, h - 2.35, 0.26, x, (h + 2.25) / 2, b + 0.04, GLASS), box(0.05, 0.4, 0.36, x + (i % 2 ? -1 : 1) * (w / n / 2 - 0.14), 1.05, b + 0.04, '#b9bcbc')); } };
  // A wall of glass, cols by rows, with thin white bars.
  const glassWall = (x0, x1, y0, y1, b, cols, rows, frame = WHITE) => { g.push(box(x1 - x0, y1 - y0, 0.14, (x0 + x1) / 2, (y0 + y1) / 2, b, GLASS)); for (let i = 0; i <= cols; i++) g.push(box(0.12, y1 - y0, 0.22, x0 + (x1 - x0) * i / cols, (y0 + y1) / 2, b + 0.02, frame)); for (let i = 0; i <= rows; i++) g.push(box(x1 - x0 + 0.1, 0.14, 0.24, (x0 + x1) / 2, y0 + (y1 - y0) * i / rows, b + 0.02, frame)); };
  // A roof that leans down from a wall at z = back to z = out.
  const lean = (x0, x1, back, out, y1, y0, c, fascia = WHITE) => { const d = out - back, k = Math.hypot(d, y1 - y0); sh.face([x0, back], [1, 0], [0, 1]); const w = x1 - x0; sh.poly([[0, y0, d], [w, y0, d], [w, y1, 0], [0, y1, 0]], [0, d / k, (y1 - y0) / k], c); for (const e of [0, 1]) sh.poly([[e * w, y0 - 0.1, 0], [e * w, y0 - 0.1, d], [e * w, y0, d], [e * w, y1, 0]], [e ? 1 : -1, 0, 0], fascia); g.push(box(w, 0.34, 0.12, (x0 + x1) / 2, y0 - 0.1, out - 0.04, fascia), box(w - 0.1, 0.06, d - 0.1, (x0 + x1) / 2, y0 - 0.14, (back + out) / 2, WHITE)); };
  return {
    // Hillcrest: a deep porch on square stone piers, which reaches out over the drive at its north end.
    deep(f) {
      const z = f.b + f.d; for (const [a, b] of F.cols) { const low = Math.min(-0.2, land(a, b)) - 0.4; g.push(box(0.8, 2.75 - low, 0.8, a, (2.75 + low) / 2, b, STONE), box(0.96, 0.14, 0.96, a, 2.8, b, TRIM)); }
      g.push(box(21.9, 0.42, 0.6, 0, 3.05, z - 0.35, WHITE), box(0.6, 0.42, 4.2, -10.4, 3.05, -2.1, WHITE), box(0.6, 0.42, 4.2, 10.4, 3.05, -2.1, WHITE)); lean(-11.3, 11.3, f.b - 0.02, z + 0.5, 4.35, 3.35, TILE); g.push(box(4.0, 0.3, 4.8, -8.9, 3.4, -2.1, WHITE));
      for (const [a0, b0, a1, b1, y, h] of F.walls) if (h === 1 && y > F.y - 0.1) { const l = Math.hypot(a1 - a0, b1 - b0); g.push(box(a1 - a0 || 0.4, 0.85, b1 - b0 || 0.4, (a0 + a1) / 2, 0.42, (b0 + b1) / 2, STONE), box((a1 - a0 || 0.4) + 0.12, 0.12, (b1 - b0 || 0.4) + 0.12, (a0 + a1) / 2, 0.9, (b0 + b1) / 2, TRIM)); }
      doors(f.a, f.b, { wide: 1.9 }); for (const x of [-2.6, 6.4]) g.push(cyl(0.15, 0.15, 0.1, x, 2.9, -2, LAMP, 12));
    },
    // Wine-Price: a long flat canopy held up by curved white fins.
    canopy(f) {
      glassDoors(f.a, f.b, 6.4, 2.9); g.push(box(17, 0.34, 3.5, f.a, 3.35, f.b + 1.75, '#74777a'), box(16.6, 0.06, 3.1, f.a, 3.15, f.b + 1.7, WHITE)); for (const x of [-7.6, -4.6, 4.6, 7.6]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.35, 2.2, 2.9, 3.15); s.lineTo(0, 3.15); s.lineTo(-0.0, 0); g.push(paint(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(f.a + x + 0.1, 0, f.b + 0.02), WHITE)); }
      for (const x of [-3, 0, 3]) g.push(cyl(0.18, 0.18, 0.05, f.a + x, 3.1, f.b + 1.7, LAMP, 14)); for (const [x0, x1] of [[-10.2, -5.4], [5.4, 10.2]]) { const x = f.a + (x0 + x1) / 2, w = x1 - x0; for (const y of [0.1, 1.1]) g.push(box(w, 0.12, 0.12, x, y, f.b + 3.1, WHITE)); for (let i = 0; i <= 10; i++) g.push(box(0.06, 1, 0.08, f.a + x0 + w * i / 10, 0.6, f.b + 3.1, WHITE)); for (const y of [0.35, 0.6, 0.85]) g.push(box(w, 0.05, 0.08, x, y, f.b + 3.1, WHITE)); g.push(box(w, 1.6, 0.3, x, -0.85, f.b + 3.1, BRICK)); }
    },
    // Grafton-Stovall: a low lobby behind square brick piers, which stand up through a deep band of dark ribbed metal.
    pavilion(f) {
      const z = f.b + f.d, RIB = '#5d534a'; for (const [a, b] of F.cols) g.push(box(0.9, 5.5, 0.9, a, 2.55, b, BRICK), box(1.02, 0.14, 1.02, a, 5.36, b, '#b9ae9a')); g.push(box(f.w + 0.8, 1.35, f.d + 0.2, f.a, 4.2, f.b + f.d / 2 + 0.1, RIB), box(f.w + 1.0, 0.3, f.d + 0.5, f.a, 3.4, f.b + f.d / 2 + 0.2, '#e9e4d8'), box(f.w + 1.0, 0.12, f.d + 0.4, f.a, 4.92, f.b + f.d / 2 + 0.15, LEAD)); for (let x = -f.w / 2 - 0.2; x < f.w / 2 + 0.3; x += 0.42) g.push(box(0.07, 1.34, 0.08, f.a + x, 4.2, z + 0.22, '#7a6e62')); for (const e of [-1, 1]) for (let q = 0.3; q < f.d; q += 0.42) g.push(box(0.08, 1.34, 0.07, f.a + e * (f.w / 2 + 0.42), 4.2, f.b + q, '#7a6e62'));
      glassDoors(f.a, f.b, 8.4, 3.0, DARK); g.push(box(1.5, 1.3, 0.24, f.a + 5.4, 1.75, f.b + 0.05, WHITE), box(1.2, 1.0, 0.3, f.a + 5.4, 1.75, f.b + 0.05, GLASS), box(1.6, 0.1, 0.5, f.a + 5.4, 1.05, f.b + 0.2, WHITE)); for (const x of [-4.4, 0, 4.4]) g.push(cyl(0.16, 0.16, 0.05, f.a + x, 3.23, f.b + 2.2, LAMP, 14)); add(board(['Grafton-Stovall Theatre'], 4.2, 0.62, '#ffffff', '#3b2a78'), f.a, 4.55, z + 0.3); add(board(['FREE FILMS FRIDAY'], 4.2, 0.6, '#ffcf6b', '#1d1f21'), f.a, 3.94, z + 0.3);
    },
    // Hoffman: a tall open frame of white posts and beams in front of a low glass lobby.
    pergola(f) {
      const z = f.b + f.d, H = 6.4; glassWall(f.a - 5.2, f.a + 5.2, 0.05, 3.6, f.b + 0.05, 8, 2, DARK); glassDoors(f.a, f.b + 0.12, 3.2, 2.9, DARK); g.push(box(13, 0.34, 1.6, f.a, 3.9, f.b + 0.8, '#3a3f42'));
      for (const [a, b] of F.cols) g.push(box(0.62, H, 0.62, a, H / 2 - 0.1, b, WHITE), box(0.8, 0.2, 0.8, a, H - 0.12, b, WHITE), box(0.8, 0.3, 0.8, a, 0.1, b, TRIM)); for (const b of [f.b + 0.9, z - 0.5]) g.push(box(f.w + 0.3, 0.62, 0.6, f.a, H + 0.2, b, WHITE)); for (const e of [-1, 1]) g.push(box(0.6, 0.62, f.d - 0.4, f.a + e * (f.w / 2 - 0.5), H + 0.2, f.b + f.d / 2 + 0.2, WHITE)); for (let i = 0; i < 9; i++) g.push(box(0.16, 0.42, f.d + 1.2, f.a + (i - 4) * (f.w + 0.6) / 8, H + 0.68, f.b + f.d / 2 + 0.2, WHITE)); g.push(box(f.w + 1.4, 0.12, f.d + 1.4, f.a, H + 0.95, f.b + f.d / 2 + 0.2, '#f1efe8')); for (const x of [-2, 2]) g.push(cyl(0.16, 0.16, 0.05, f.a + x, H - 0.05, f.b + 2.4, LAMP, 14));
    },
    shop(f) { glassDoors(f.a, f.b, 3.4, 2.5); g.push(box(5.6, 0.24, 1.9, f.a, 2.95, f.b + 0.95, TAN)); for (const x of [-2.6, 2.6]) g.push(box(0.14, 2.9, 0.14, f.a + x, 1.4, f.b + 1.7, WHITE)); },
    // The Student Success Center's way in from Mason Street: three floors of glass, set back between the stone wing and the tall corner.
    atrium(f) { glassWall(-1.5, 17.4, 0, 12.2, f.b + 0.06, 13, 6); g.push(box(9.4, 1.5, 0.3, f.a, 3.9, f.b + 0.2, WHITE), box(9.6, 0.24, f.d, f.a, 3.1, f.b + f.d / 2, WHITE)); glassDoors(f.a, f.b + 0.2, 7.2, 2.7); for (const x of [-4.4, 4.4]) g.push(cyl(0.12, 0.12, 3.0, f.a + x, 1.5, f.b + f.d - 0.3, WHITE, 12)); },
    portico(f) { const z = f.b + f.d; for (const e of [-3.8, -1.6, 1.6, 3.8]) column(f.a + e, z - 0.4, 0, 4.4, 0.26, 18); g.push(box(f.w + 0.4, 0.6, f.d, f.a, 4.7, f.b + f.d / 2, WHITE)); pediment(f.a, f.w / 2 + 0.2, 5.0, z, f.b - 0.3, 2.1); doors(f.a, f.b, { wide: 2.0 }); },
    sidedoor(f) { doors(f.a, f.b, { wide: 1.4, side: false, lamps: false }); g.push(box(2.8, 0.16, 1.5, f.a, 3.2, f.b + 0.75, WHITE)); },
    // Forbes: a stone arcade round the sunken court, a glass lobby above it behind pairs of white columns, and the center's name along the top.
    plaza(f) {
      const z0 = f.b, z1 = z0 + 2.4, x0 = -11.8, x1 = 14, step = 4.5, at = [-2, -1, 0, 1, 2].map(i => f.a + i * step); let from = x0; for (const x of at) { g.push(box(x - 1.45 - from, 3.6, 0.8, (from + x - 1.45) / 2, 1.8, z1 - 0.4, STONE)); from = x + 1.45; } g.push(box(x1 - from, 3.6, 0.8, (from + x1) / 2, 1.8, z1 - 0.4, STONE));
      for (const x of at) { g.push(box(3.3, 0.5, 0.95, x, 2.95, z1 - 0.4, WHITE), box(2.9, 0.75, 0.8, x, 3.4, z1 - 0.4, STONE)); if (x !== f.a) glassDoors(x, z0, 2.6, 2.7); }
      for (const x of [x0 + 0.4, x1 - 0.4]) g.push(box(0.8, 3.7, z1 - z0, x, 1.85, (z0 + z1) / 2, STONE)); g.push(box(x1 - x0 + 0.5, 0.36, 2.9, (x0 + x1) / 2, 3.86, z0 + 1.35, WHITE)); glassWall(x0 + 0.3, x1 - 0.3, 4.05, 9.6, z0 + 0.12, 18, 4, '#d9d7cf');
      for (let i = 0; i < 6; i++) { const x = x0 + 1.3 + (x1 - x0 - 2.6) * i / 5; for (const e of [-0.52, 0.52]) column(x + e, z1 - 0.55, 4.05, 9.6, 0.27, 18); } g.push(box(x1 - x0 + 0.6, 1.7, 2.9, (x0 + x1) / 2, 10.4, z0 + 1.35, WHITE), box(x1 - x0 + 1.4, 0.3, 3.7, (x0 + x1) / 2, 11.3, z0 + 1.45, WHITE), box(x1 - x0 + 1.0, 0.2, 3.3, (x0 + x1) / 2, 9.62, z0 + 1.4, WHITE)); for (const x of [-7, 0, 7]) g.push(cyl(0.3, 0.3, 0.06, f.a + x, 3.66, z0 + 1.2, LAMP, 16));
      const sign = board(['FORBES CENTER FOR THE PERFORMING ARTS'], 22, 1.0, '#26292c', '#e6e1d4'); sign.position.set((x0 + x1) / 2, 10.45, z1 + 0.47); add(sign);
      // The walk through the building, lit from above.
      const lid = [[1.2, 3.5, z0 - 0.6], [6.2, 3.5, z0 - 0.6], [11.7, 3.5, -64], [6.6, 3.5, -64]]; sh.face([0, 0], [1, 0], [0, 1]); sh.poly(lid, [0, -1, 0], '#cfc8b9'); sh.poly([...lid].reverse(), [0, -1, 0], '#cfc8b9');
      for (let t = 0.06; t < 1; t += 0.13) g.push(box(1.3, 0.06, 0.3, 3.7 + 5.4 * t, 3.47, z0 - 0.4 - 49 * t, LAMP)); for (const [x, z, turn] of [[9.0, -64.2, 0]]) g.push(box(5.2, 0.5, 0.5, x, 3.75, z, WHITE)); g.push(box(5.4, 0.5, 0.4, 3.8, 3.75, z0 + 0.1, WHITE));
    },
    mainstreet(f) { const y = f.up, z = f.b; g.push(box(6.4, 3.3, 0.3, f.a, y + 1.6, z, WHITE)); for (let i = 0; i < 5; i++) g.push(box(1.05, 2.1, 0.4, f.a + (i - 2) * 1.2, y + 1.1, z, GLASS), box(1.05, 0.7, 0.4, f.a + (i - 2) * 1.2, y + 2.6, z, GLASS)); g.push(box(7.4, 0.3, 2.2, f.a, y + 3.45, z + 1.0, WHITE)); },
    // The brick house: a front porch that carries on over the drive, white columns on brick piers, and the star over the door.
    house(f) {
      const z = f.b + f.d, roof = '#9aa3a8'; for (const [a, b] of F.cols) { const low = Math.min(0, land(a, b)) - 0.4, post = a < 4 ? 0.95 : 1.0 + land(a, b); g.push(box(0.55, post - low, 0.55, a, (post + low) / 2, b, BRICK), box(0.68, 0.1, 0.68, a, post + 0.05, b, WHITE)); column(a, b, post + 0.1, 2.72, 0.13, 14); }
      for (const [a0, b0, a1, b1] of F.walls) { const w = Math.abs(a1 - a0), d = Math.abs(b1 - b0); if (w > 3 || d > 1.9 && b1 < 0 && a0 !== f.sa - f.sw / 2 - 0.25 && a0 !== f.sa + f.sw / 2 + 0.25) g.push(box(w || 0.26, 0.72, d || 0.26, (a0 + a1) / 2, 0.36, (b0 + b1) / 2, BRICK), box((w || 0.26) + 0.1, 0.08, (d || 0.26) + 0.1, (a0 + a1) / 2, 0.75, (b0 + b1) / 2, WHITE)); }
      g.push(box(13.1, 0.3, 0.3, 0, 2.86, z - 0.3, WHITE), box(0.3, 0.3, 9.4, 6.2, 2.86, -4.7, WHITE), box(0.3, 0.3, 2.6, -6.3, 2.86, -1.35, WHITE)); lean(-6.75, 6.75, f.b, z + 0.4, 3.75, 3.05, roof); lean(3.2, 6.75, -9.6, -2.68, 3.76, 3.74, roof); for (let x = -6.6; x < 6.75; x += 0.45) g.push(bar([x, 3.77, f.b], [x, 3.07, z + 0.4], 0.02, '#aab3b7', 3)); g.push(box(3.6, 0.3, 0.12, 4.95, 3.6, -9.55, WHITE), box(0.12, 0.6, 7, 6.72, 3.5, -6.1, WHITE));
      const d = f.sa; g.push(box(1.5, 2.75, 0.2, d, 1.37, f.b + 0.02, WHITE), box(1.02, 2.08, 0.27, d, 1.06, f.b + 0.02, WOOD), box(0.62, 0.85, 0.3, d, 1.5, f.b + 0.02, GLASS), box(1.02, 0.34, 0.27, d, 2.38, f.b + 0.02, GLASS), box(0.06, 0.12, 0.38, d + 0.4, 1.02, f.b + 0.02, '#c9a24a'), cyl(0.09, 0.07, 0.26, d + 1.05, 1.95, f.b + 0.16, LAMP, 8));
      // Eight arrows pointing out from one middle, in gold on a black round board, on the edge of the porch roof right over the door.
      const R = 0.62, y = 3.62, zs = z + 0.52, GOLD = '#d8b64a'; const star = [cyl(R + 0.08, R + 0.08, 0.06, 0, 0, 0, GOLD, 40).rotateX(Math.PI / 2), cyl(R + 0.03, R + 0.03, 0.1, 0, 0, 0, '#141518', 40).rotateX(Math.PI / 2), cyl(0.09, 0.09, 0.15, 0, 0, 0, GOLD, 20).rotateX(Math.PI / 2)]; for (let i = 0; i < 8; i++) { const r = i % 2 ? R * 0.86 : R * 0.94, head = new THREE.Shape([[-0.1, r - 0.2], [0.1, r - 0.2], [0, r]].map(q => new THREE.Vector2(...q))); star.push(box(0.05, r - 0.15, 0.14, 0, (r - 0.15) / 2, 0, GOLD).rotateZ(i * Math.PI / 4), paint(new THREE.ExtrudeGeometry(head, { depth: 0.14, bevelEnabled: false }).translate(0, 0, -0.07).rotateZ(i * Math.PI / 4), GOLD)); }
      for (const q of star) g.push(q.translate(d, y, zs)); for (const e of [-0.3, 0.3]) g.push(bar([d + e, 3.3, z + 0.3], [d + e, 3.6, zs - 0.03], 0.02, DARK, 5));
    },
  };
}

export function hallExtras({ F, T, g, sh, box, cyl, bar, paint, land, world, shrubs, chimney, dormer }) {
  const bush = (kind, a, b, s) => { const [x, z] = world(a, b); shrubs.push([kind, x, heightAt(x, z) - 0.05, z, s]); };
  return {
    'Hillcrest Hall'() { chimney(7.4, -10, 5, T + 4.6); chimney(-3.6, -13, 5, T + 4); for (const a of [-1.8, 5.4, 7.2, 9]) bush('round', a, 1.4, 1.5); bush('juniper', 12.4, -3, 1.1); },
    'Wine-Price Building'() { for (const [x, y] of [[-35.9, T], [4.4, T]]) g.push(box(0.9, y + 6, 0.5, x + 0.4, (y - 6) / 2 + 0.4, 0.1, CREAM)); for (let i = -6; i < 6; i++) if (Math.abs(i * 5.4 + 14.7) > 7.5) bush('low', i * 5.4 + 2.7, 1.6, 1.1); },
    'Grafton-Stovall Theatre'() {      // tall brick walls that fold in and out like a fan, with a pale band along the top
      const h = T; for (let i = 0; i < 4; i++) { const x = -1.2 + i * 5.0, w = 5.3; g.push(box(w, h + 1.5, 0.7, 0, (h - 1.5) / 2, 0, BRICK).rotateY(0.2).translate(x + 0.4, 0, 0.35), box(w + 0.06, 0.5, 0.78, 0, h + 0.1, 0, CREAM).rotateY(0.2).translate(x + 0.4, 0, 0.35)); } g.push(box(20.4, 0.5, 0.3, 3, 13.4, -4.9, CREAM)); for (const a of [2, 7, 12, 17]) bush('round', a, 2.4, 1.3);
    },
    'Mr. Chips'() { for (const [x0, x1] of [[-14.2, -3], [3, 14.2]]) { const w = x1 - x0, x = (x0 + x1) / 2, n = Math.round(w / 1.4); g.push(box(w, 1.0, 0.16, x, 3.35, 0.06, WHITE)); for (let i = 0; i < n; i++) g.push(box(w / n - 0.1, 0.84, 0.22, x0 + w * (i + 0.5) / n, 3.35, 0.06, GLASS)); g.push(box(w, 1.5, 0.12, x, 2.08, 0.05, CREAM)); for (let i = 0; i < w / 0.3; i++) g.push(box(0.06, 1.5, 0.18, x0 + 0.15 + i * 0.3, 2.08, 0.05, TRIM)); } g.push(box(29.6, 0.45, 0.5, 0, 4.2, 0.1, TAN)); for (const e of [-1, 1]) g.push(box(0.16, 3.9, 9.6, e * 14.5, 1.95, -5.4, WHITE)); },
    'Student Success Center'() {      // the curved white canopy over the drive, bands of trim, and hedges
      const c = [-50.7, -3.7]; g.push(cyl(0.42, 0.48, 7.8, c[0], 3.6, c[1], WHITE, 24)); const s = new THREE.Shape(); s.absarc(0, 0, 8.6, -0.35, Math.PI * 0.72); s.absarc(0, 0, 3.0, Math.PI * 0.72, -0.35, true); g.push(paint(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 28 }).rotateX(-Math.PI / 2).translate(c[0] - 3, 7.3, c[1] + 4.7), WHITE));
      g.push(box(48.6, 0.8, 0.34, 41.2, 9.2, -5.9, WHITE), box(0.34, 0.8, 40, 66, 9.2, -26, WHITE)); for (const [a, b, w, d, y] of [[38, -41, 36.6, 58.6, 18.6], [37, -43, 26.6, 42.6, 22.4]]) for (const [x, z, lx, lz] of [[a, b + d / 2, w, 0.3], [a, b - d / 2, w, 0.3], [a - w / 2, b, 0.3, d], [a + w / 2, b, 0.3, d]]) g.push(box(lx, 0.55, lz, x, y + 0.1, z, WHITE));
      for (let a = -42; a < -4; a += 3.2) if (Math.abs(a + 34) > 3) bush('low', a, 1.7, 1.15); for (let a = 38; a < 62; a += 3) bush('low', a, -4.2, 1.15);
    },
    'Forbes Center for the Performing Arts'() {      // white coping, a covered walk behind, and the round stair drum
      const [x, z] = [(-692.9 - F.mid[0]) * 0.604 + (-652 - F.mid[1]) * -0.797, (-692.9 - F.mid[0]) * 0.797 + (-652 - F.mid[1]) * 0.604]; g.push(cyl(9.4, 9.4, 3.2, x, 12.2, z, '#c9ccc9', 40), cyl(9.7, 9.7, 0.4, x, 13.9, z, WHITE, 40)); const s = [(-683.6 - F.mid[0]) * 0.604 + (-637.5 - F.mid[1]) * -0.797, (-683.6 - F.mid[0]) * 0.797 + (-637.5 - F.mid[1]) * 0.604]; g.push(box(1.6, 7, 0.3, s[0], 16.4, s[1], GLASS));
      const A = [(-709.4 - F.mid[0]) * 0.604 + (-673 - F.mid[1]) * -0.797, (-709.4 - F.mid[0]) * 0.797 + (-673 - F.mid[1]) * 0.604], B = [(-735.8 - F.mid[0]) * 0.604 + (-692.9 - F.mid[1]) * -0.797, (-735.8 - F.mid[0]) * 0.797 + (-692.9 - F.mid[1]) * 0.604], l = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], turn = Math.atan2(u[0], u[1]), roof = Math.max(land(...A), land(...B)) + 3.0; g.push(box(2.8, 0.22, l, 0, roof, 0, WHITE).rotateY(turn).translate((A[0] + B[0]) / 2, 0, (A[1] + B[1]) / 2));
      for (let t = 1.5; t < l; t += 4.2) for (const e of [-1.1, 1.1]) { const a = A[0] + u[0] * t - u[1] * e, b = A[1] + u[1] * t + u[0] * e, y = land(a, b); g.push(cyl(0.07, 0.07, roof - y + 0.3, a, (roof + y) / 2 - 0.15, b, WHITE, 10)); }
      for (let a = 22; a < 52; a += 3.4) if (Math.abs(a - 36) > 5) bush('round', a, 1.2, 1.1); for (let a = -56; a < -16; a += 3.6) bush('round', a, -1.6, 1.1);
    },
    'the house with the star'() {
      const pot = [[-1.6, -9.5], [2.6, -13]]; for (const [a, b] of pot) g.push(box(0.8, 5.6, 0.6, a, T + 0.7, b, BRICK), box(0.96, 0.16, 0.76, a, T + 3.55, b, TRIM)); sh.face([-3.5, -2.5], [1, 0], [0, 1]); sh.window(0, T + 0.35, 1, 0.8, 1.0); sh.face([3.45, -7.4], [0, -1], [1, 0]); sh.window(0, T + 0.3, 1, 0.8, 0.9);
      // The yard: stone-edged beds, a lamp post, and the concrete drive under the carport.
      for (const [a, b, r] of [[-3.0, 2.2, 0.9], [0.6, 2.0, 1.2]]) { const y = land(a, b); for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2; g.push(box(0.34, 0.24, 0.26, 0, 0.08, 0, STONE).rotateY(-t).translate(a + Math.cos(t) * r * 1.3, y, b + Math.sin(t) * r)); } bush('gold', a - 0.4, b, 0.8); bush('low', a + 0.5, b + 0.1, 0.8); } const y = land(-2.2, 4.2); g.push(cyl(0.05, 0.07, 2.1, -2.2, y + 1.05, 4.2, DARK, 10), box(0.26, 0.36, 0.26, -2.2, y + 2.25, 4.2, LAMP), box(0.36, 0.08, 0.36, -2.2, y + 2.47, 4.2, DARK));
    },
  };
}
