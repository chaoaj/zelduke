// Carrier Library's new wings, opened in August 2026, following JMU's own photos, floor maps and elevations: the curved south entrance with its colonnade,
// two bluestone towers, and the three-storey glass front of the Jones Wing on Grace Street. The hall of 1939 is drawn in quad.js.
// x runs back along the building, y is up from its first floor, z comes out to the south-west. The places come from LIBRARY in tools/massing.py.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W } from './world.js';
import { mergeGeometries } from './merge.js';
import { Sheet } from './quad.js';
import { plantShrubs } from './shrubs.js';
import { stoneWork, STONE, GLASS } from './shapes.js';

const CREAM = '#d9cdb0', PIER = '#d2c39d', WHITE = '#eceae4', PALE = '#cfc7b6', TREAD = '#bdb5a4', INK = '#26221f', BRICK2 = '#8d625d', GRAVEL = '#a08d6e', DARK = '#33373a';

// Letters with nothing behind them, bent along a curve when a radius is given.
function letters(text, w, h, r) {
  const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 1024; c.height = Math.round(1024 * h / w); let size = c.height * 0.86; k.font = `700 ${size}px "Marcellus", serif`; size *= Math.min(1, 1000 / k.measureText(text).width); k.font = `700 ${size}px "Marcellus", serif`; k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 512, c.height * 0.54);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const g = new THREE.PlaneGeometry(w, h, 24, 1), p = g.attributes.position; if (r) for (let i = 0; i < p.count; i++) { const a = p.getX(i) / r; p.setXYZ(i, Math.sin(a) * r, p.getY(i), Math.cos(a) * r); } g.computeVertexNormals();
  return new THREE.Mesh(g, toon({ alphaMap: t, alphaTest: 0.45, color: INK }));
}

export function makeCarrier({ paint, box, cyl, bar }) {
  const F = W.fronts['the new library'], R = F.r, [p0, p1] = F.arc, LOW = F.low, TOP = F.tops, g = [], sh = new Sheet(), all = new THREE.Group(), shrubs = []; all.position.set(F.mid[0], F.y, F.mid[1]); all.rotation.y = F.yaw;
  const side = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; sh.face(a, r, [-r[1], r[0]]); return l; };      // a wall from its left end to its right end, as you look at it
  // Glass in a frame, cut into panes. rows: the heights where the bars run.
  const glass = (x0, x1, n, rows, { z = 0.06, frame = WHITE, edge = 0.12, thin = 0.07 } = {}) => { const y0 = rows[0], y1 = rows[rows.length - 1]; sh.slab(x0 - edge, x1 + edge, y0 - edge, y1 + edge, 0, z, frame); const w = (x1 - x0) / n; for (let i = 0; i < n; i++) for (let j = 1; j < rows.length; j++) sh.pane(x0 + i * w + thin / 2, x0 + (i + 1) * w - thin / 2, rows[j - 1] + thin / 2, rows[j] - thin / 2, z + 0.012, GLASS); };
  const band = (l, y0, y1, c = CREAM, z = 0.09) => sh.slab(-z, l + z, y0, y1, 0, z, c);

  // ---------- the curved front ----------
  const n = 14, step = (p1 - p0) / n, spin = a => [[Math.sin(a) * R, Math.cos(a) * R], [Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]], half = R * step / 2;
  for (let i = 0; i < n; i++) { sh.face(...spin(p0 + (i + 0.5) * step)); const door = i === 6; if (!door) glass(-half + 0.28, half - 0.28, 3, [0.2, 2.75, 5.5, 8.2]); else glass(-half + 0.28, half - 0.28, 3, [3.3, 5.5, 8.2]); glass(-half + 0.42, half - 0.42, 2, [9.9, 12.5], { edge: 0.08, frame: '#c9bd9f' }); sh.slab(-half - 0.02, half + 0.02, 12.95, 13.25, 0, 0.14, PIER); sh.slab(-half - 0.02, half + 0.02, 14.4, 15.5, -0.3, 0.2, CREAM); }
  for (let i = 0; i <= n; i += 2) { sh.face(...spin(p0 + Math.min(n - 0.1, Math.max(0.1, i)) * step)); sh.slab(-0.26, 0.26, 0, 8.6, 0, 0.3, PIER); }
  { const a = p0 + 6.5 * step, put = (q, z) => g.push(q.rotateY(a).translate(Math.sin(a) * (R + z), 0, Math.cos(a) * (R + z))); put(box(3.0, 3.1, 0.5, 0, 1.55, 0, WHITE), 0.1); for (const e of [-1, 1]) for (const o of [0.33, 1.0]) put(box(0.58, 2.1, 0.1, e * o, 1.15, 0, GLASS), 0.36); for (const e of [-1, 1]) put(box(1.28, 0.5, 0.1, e * 0.66, 2.55, 0, GLASS), 0.36); for (const e of [-1, 1]) put(box(0.05, 0.5, 0.08, e * 0.1, 1.1, 0, DARK), 0.44); }
  const ring = (r0, r1, a0, a1, y0, y1, c, k = 40) => { const q = [], at = (r, a) => new THREE.Vector2(Math.sin(a) * r, -Math.cos(a) * r); for (let i = 0; i <= k; i++) q.push(at(r1, a0 + (a1 - a0) * i / k)); for (let i = k; i >= 0; i--) q.push(at(r0, a0 + (a1 - a0) * i / k)); g.push(paint(new THREE.ExtrudeGeometry(new THREE.Shape(q), { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), c)); };
  ring(R - 0.2, 33.5, p0, p1 + 0.03, 8.55, 9.1, WHITE); ring(R, 33.2, p0, p1, 9.1, 9.13, GRAVEL); ring(R, 33.3, p0, p1, 8.5, 8.56, '#dcd8cc');
  for (const [x, z] of F.cols) g.push(cyl(0.3, 0.34, 8.5, x, 4.25, z, PIER, 22), cyl(0.42, 0.42, 0.3, x, 0.12, z, PIER, 22), cyl(0.4, 0.32, 0.25, x, 8.4, z, PIER, 22)); for (let i = 1; i < 9; i++) for (const r of [31.4]) { const a = p0 + (p1 - p0) * (i - 0.5) / 8; g.push(cyl(0.12, 0.12, 0.05, Math.sin(a) * r, 8.49, Math.cos(a) * r, '#fff1cc', 10)); }
  // The step up to the doors, in rings.
  ring(R - 0.5, 33.75, p0 - 0.03, p1 + 0.03, -1.4, 0.015, PALE); for (let i = 1; i <= 5; i++) ring(33.6, 33.75 + i * 0.4, 0.3, 1.02, -1.6, -0.155 * i + 0.015, i % 2 ? TREAD : PALE, 24); for (const [a0, a1] of [[p0, 0.28], [1.04, p1]]) ring(33.75, 34.1, a0, a1, -1.4, 0.45, STONE, 16), ring(33.68, 34.17, a0, a1, 0.45, 0.56, PALE, 16);
  for (const a of [0.42, 0.66, 0.9]) { const at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; g.push(bar(at(33.7, 0.92), at(35.7, 0.14), 0.028, DARK, 6), bar(at(33.7, 0), at(33.7, 0.92), 0.024, DARK, 5), bar(at(35.7, -0.8), at(35.7, 0.14), 0.024, DARK, 5)); }
  { const s = letters('CARRIER LIBRARY', 11.4, 1.15, 33.45); s.rotation.y = 0.80; s.position.y = 9.72; all.add(s); }

  // ---------- the two bluestone towers ----------
  const pair = x => { sh.slab(x - 3.1, x + 3.1, 0, 14.3, 0, 0.1, PIER); for (const e of [-1, 1]) { glass(x + e * 1.42 - 1.15, x + e * 1.42 + 1.15, 2, [0.3, 2.9, 5.6, 8.2], { z: 0.16 }); glass(x + e * 1.42 - 1.15, x + e * 1.42 + 1.15, 2, [9.9, 13.6], { z: 0.16 }); } }, single = x => { sh.slab(x - 1.3, x + 1.3, 0, 13.3, 0, 0.1, PIER); glass(x - 0.95, x + 0.95, 2, [0.3, 2.9, 5.6, 8.2], { z: 0.16 }); glass(x - 0.95, x + 0.95, 2, [9.9, 12.8], { z: 0.16 }); };
  const tower = (a, b, set) => { const l = side(a, b); if (set) set(l); band(l, 8.6, 9.15); band(l, 15.6, 17.4, CREAM, 0.14); band(l, LOW, 0.05, PALE, 0.12); };
  tower([-14.9, 35.2], [0, 35.2], () => { single(3.9); pair(10.2); }); tower([0, 35.2], [0, 30.7]); tower([-14.9, 23], [-14.9, 35.2], () => single(8.2));
  tower([33.9, 5.7], [33.9, -10.6], () => { pair(5.0); single(12.4); }); tower([29.7, 5.7], [33.9, 5.7]); tower([33.9, -10.6], [25.4, -10.6]);
  // ---------- the walls between ----------
  { let l = side([17, -17.9], [17, -37.7]); for (const x of [3.6, 9.9, 16.2]) { glass(x - 1.5, x + 1.5, 3, [0.3, 2.9, 5.6, 8.2]); glass(x - 1.5, x + 1.5, 3, [9.9, 12.6]); glass(x - 1.5, x + 1.5, 3, [-3.4, -1.0]); } band(l, 8.6, 9.15); band(l, 14.4, 15.5); l = side([23.4, -12.9], [20.9, -17.9]); glass(1.4, 4.2, 2, [0.3, 2.9, 5.6, 8.2]); glass(1.4, 4.2, 2, [9.9, 12.6]); band(l, 14.4, 15.5);
    l = side([-18.7, -24.9], [-18.7, -3]); for (let x = 2.4; x < l; x += 4.3) for (const y of [0.8, 5.3, 9.9]) glass(x - 0.7, x + 0.7, 1, [y, y + 2.3], { frame: PIER }); band(l, 14.4, 15.5); l = side([-24.6, -37.7], [-24.6, -24.9]); for (const x of [3.2, 9.4]) for (const y of [0.8, 5.3, 9.9]) glass(x - 0.7, x + 0.7, 1, [y, y + 2.3], { frame: PIER }); band(l, 14.4, 15.5);
    l = side([-22.6, 27], [-14.9, 27]); glass(0.5, l - 0.4, 5, [0.3, 3.2]); glass(0.5, l - 0.4, 5, [4.7, 7.8]); }

  // ---------- the Jones Wing ----------
  { const y = h => LOW + h, L = side([19.4, -55.3], [-27.1, -55.3]), e = 8.2; band(L, y(-2), y(0.35), PALE, 0.14);
    for (const x of [e / 2, L - e / 2]) { sh.slab(x - 1.15, x + 1.15, y(3.7), y(13.6), 0, 0.1, PIER); glass(x - 0.55, x + 0.55, 1, [y(4.2), y(7.7)], { z: 0.16, frame: DARK, edge: 0.06 }); glass(x - 0.55, x + 0.55, 1, [y(8.9), y(12.4)], { z: 0.16, frame: DARK, edge: 0.06 }); glass(x - 0.4, x + 0.4, 1, [y(0.9), y(2.8)], { frame: DARK, edge: 0.06 }); for (const [a, b] of [[3.3, 3.8], [13.4, 13.9]]) sh.slab(x - e / 2 - 0.05, x + e / 2, y(a), y(b), 0, 0.13, CREAM); }
    sh.slab(e, L - e, y(0), y(17.0), 0, 0.1, PIER); const a = e + 1.15, w = (L - 2 * a) / 5; for (const x of [e + 0.5, L - e - 0.5]) glass(x - 0.4, x + 0.4, 1, [y(0.4), y(3.2), y(8.6), y(13.6), y(16.7)], { z: 0.14, frame: DARK, edge: 0.05 });
    for (let i = 0; i < 5; i++) { const x0 = a + i * w + 0.35, x1 = a + (i + 1) * w - 0.35; glass(x0, x1, 5, [y(14.1), y(16.7)], { z: 0.16, edge: 0.06 }); glass(x0 - 0.05, x1 + 0.05, 5, [y(4.1), y(8.6), y(13.3)], { z: 0.55 }); if (i !== 2) glass(x0, x1, 5, [y(0.3), y(3.0)], { z: 0.16, edge: 0.06 }); }
    // The white frame that stands out from the wall, and a white surround for the doors.
    for (const [x0, x1, h0, h1] of [[a - 0.3, L - a + 0.3, 3.35, 4.0], [a - 0.3, L - a + 0.3, 13.35, 13.9], ...[0, 1, 2, 3, 4, 5].map(i => [a + i * w - 0.22, a + i * w + 0.22, 4.0, 13.35])]) sh.slab(x0, x1, y(h0), y(h1), 0, 1.0, WHITE); sh.slab(a - 0.8, L - a + 0.8, y(3.2), y(3.4), 0, 1.5, WHITE);
    const m = L / 2; for (const [x0, x1, h0, h1] of [[m - 2.5, m - 1.9, 0, 2.9], [m + 1.9, m + 2.5, 0, 2.9], [m - 2.5, m + 2.5, 2.7, 3.2]]) sh.slab(x0, x1, y(h0), y(h1), 0, 1.3, WHITE); for (let i = 0; i < 4; i++) { const x = m - 1.9 + i * 0.95; sh.slab(x, x + 0.95, y(0), y(2.7), 0, 0.3, WHITE); sh.pane(x + 0.14, x + 0.81, y(0.3), y(2.5), 0.315, GLASS); sh.slab(x + (i % 2 ? 0.1 : 0.78), x + (i % 2 ? 0.16 : 0.84), y(0.9), y(1.5), 0.3, 0.38, DARK); }
    const s = letters('CARRIER LIBRARY', 7.6, 0.62); s.rotation.y = Math.PI; s.position.set((19.4 - 27.1) / 2, y(3.68), -55.3 - 1.03); all.add(s);
    for (const [p, q] of [[[19.4, -37.7], [19.4, -55.3]], [[-27.1, -55.3], [-27.1, -37.7]]]) { const l = side(p, q), c = l / 2; band(l, y(-2), y(0.35), PALE, 0.14); for (const [h0, h1] of [[3.3, 3.8], [13.4, 13.9]]) band(l, y(h0), y(h1), CREAM, 0.13); sh.slab(c - 3.5, c + 3.5, y(0), y(17.0), 0, 0.15, PIER); glass(c - 2.1, c + 2.1, 3, [y(0.5), y(3.0)], { z: 0.2 }); glass(c - 2.1, c + 2.1, 3, [y(4.2), y(8.6), y(13.0)], { z: 0.34, edge: 0.3 }); glass(c - 2.1, c + 2.1, 3, [y(14.1), y(16.6)], { z: 0.2 }); for (const x of [-1, 1]) glass(c + x * 2.95 - 0.3, c + x * 2.95 + 0.3, 1, [y(0.5), y(8.6), y(16.6)], { z: 0.2, frame: DARK, edge: 0.05 }); }
    // Brick panels in the plaza, and round tables near the doors.
    const flat = (x0, x1, z0, z1) => g.push(box(x1 - x0, 0.04, z1 - z0, (x0 + x1) / 2, y(0.0), (z0 + z1) / 2, BRICK2)); for (let i = 0; i < 5; i++) for (const [z0, z1] of [[-57.2, -55.9], [-62.4, -57.6], [-68.2, -62.8]]) flat(19.4 - a - (i + 1) * w + 0.35, 19.4 - a - i * w - 0.35, z0, z1);
    for (const x of [17.4, 13.6, -21.4, -25]) { const z = -57.6; g.push(cyl(0.5, 0.5, 0.05, x, y(0.76), z, DARK, 18), cyl(0.05, 0.05, 0.76, x, y(0.38), z, DARK, 8), cyl(0.3, 0.3, 0.03, x, y(0.03), z, DARK, 14)); for (const k of [0, 1, 2]) { const t = k * 2.09; g.push(box(0.4, 0.05, 0.4, x + Math.cos(t) * 0.85, y(0.45), z + Math.sin(t) * 0.85, DARK), cyl(0.03, 0.03, 0.45, x + Math.cos(t) * 0.85, y(0.22), z + Math.sin(t) * 0.85, DARK, 6)); } } }
  const mat = stoneWork(); for (const [q, cast] of [[sh.geometry(), false], [mergeGeometries(g), true]]) { const m = new THREE.Mesh(q, mat); m.castShadow = cast; m.receiveShadow = true; all.add(m); }
  return all;
}
