// Grafton-Stovall Theatre with its patio, the Bookstore and Mr. Chips, from Google Street View (2013, 2017, 2019 and 2026) and aerial photos.
// Walls, roofs and paving come from tools/massing.py. js/halls.js passes in the drawing tools. a runs along the front, b comes out of it.
import * as THREE from 'three';
import { GLASS, BRICK } from './shapes.js';
import { board } from './tunnel.js';

const CREAM = '#ddd5c1', CONC = '#c6c0b0', RIB = '#4b443d', RIB2 = '#675d53', DARK = '#26292c', LAMP = '#fff1cc', BEAM = '#b9a98a', GREEN = '#1f5a48', STEEL = '#8b8e90', PURPLE = '#3b2a78', GOLD = '#d8b64a';

export function cornerFronts({ F, g, box, cyl, paint, land, add, glassDoors }) {
  // A low arch of pale stone between two piers. way: 'a' along the front, 'b' along the side
  const arch = (way, p0, p1, at, y = 3.0, top = 3.66) => { const w = p1 - p0, s = new THREE.Shape(); s.moveTo(-w / 2, top - y); s.lineTo(-w / 2, 0); s.quadraticCurveTo(0, 0.72, w / 2, 0); s.lineTo(w / 2, top - y); const q = paint(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.25), CREAM); if (way === 'b') q.rotateY(Math.PI / 2); g.push(way === 'a' ? q.translate((p0 + p1) / 2, y, at) : q.translate(at, y, (p0 + p1) / 2)); };
  const pier = (a, b, h = 3.66) => { const low = Math.min(0, land(a, b)) - 0.5; g.push(box(0.78, h - low, 0.78, a, (h + low) / 2, b, BRICK), box(0.98, 0.5 - low, 0.98, a, (0.5 + low) / 2, b, BRICK), box(0.92, 0.16, 0.92, a, 3.0, b, CREAM), box(0.9, 0.5, 0.06, a, 3.34, b + 0.28, CONC)); };
  // A shop window in panes, with JMU purple and gold along the foot of it
  const shopWindow = (way, p, at, w = 2.5) => { const put = (bw, bh, d, t, y, out, c) => g.push(way === 'a' ? box(bw, bh, d, p + t, y, at + out, c) : box(d, bh, bw, at + out, y, p + t, c)); put(w + 0.2, 2.9, 0.14, 0, 1.95, 0, CREAM); for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) put(w / 2 - 0.08, 0.5, 0.2, (i - 0.5) * w / 2, 0.82 + j * 0.56, 0, j === 0 ? GOLD : j === 1 ? PURPLE : GLASS); };
  return {
    // Grafton-Stovall: a low lobby behind brick piers, under a deep band of dark ribbed metal that runs the whole way across
    pavilion(f) {
      const z = f.b + f.d, w = f.w + 1.2; for (const [a, b, , h] of F.cols) if (h === 4) g.push(box(0.95, 6.6, 0.95, a, 2.3, b, BRICK), box(1.02, 0.1, 1.02, a, 5.62, b, '#8a5a4a'));
      g.push(box(w, 1.3, f.d + 0.3, f.a, 4.35, f.b + f.d / 2 + 0.15, RIB), box(w + 0.1, 0.18, f.d + 0.5, f.a, 3.62, f.b + f.d / 2 + 0.22, '#e9e4d8'), box(w + 0.1, 0.1, f.d + 0.45, f.a, 5.05, f.b + f.d / 2 + 0.2, '#2f2b27'));
      for (let x = -w / 2; x <= w / 2; x += 0.48) g.push(box(0.07, 1.28, 0.08, f.a + x, 4.35, z + 0.32, RIB2)); for (const e of [-1, 1]) for (let q = 0.2; q < f.d + 0.2; q += 0.48) g.push(box(0.08, 1.28, 0.07, f.a + e * (w / 2 + 0.03), 4.35, f.b + q, RIB2));
      for (const a of [-2.45, 2.45]) glassDoors(f.a + a, f.b, 3.5, 2.9, DARK); g.push(box(2.0, 2.0, 0.12, f.a + 7, 1.5, f.b + 0.04, DARK), box(1.8, 1.8, 0.18, f.a + 7, 1.5, f.b + 0.04, GLASS));
      g.push(box(1.7, 1.2, 0.24, f.a - 7, 1.9, f.b + 0.1, '#8d8f90'), box(1.45, 0.95, 0.3, f.a - 7, 1.9, f.b + 0.1, '#1b2126')); for (const a of [-7, -2.4, 2.4, 7]) g.push(cyl(0.16, 0.16, 0.05, f.a + a, 3.5, f.b + 1.3, LAMP, 14));
      add(board(['Grafton-Stovall Theatre'], 5.6, 0.7, '#f4f1e8', '#4b443d'), f.a - 4, 4.35, z + 0.38); add(board(['FREE FILMS FRIDAY'], 4.2, 0.7, '#ffb35c', '#1d1f21'), f.a + 4.6, 4.35, z + 0.38);
    },
    // Mr. Chips: three low gables one behind another, with pale boards along their edges, and a dark glass door under the smallest
    shop(f) {
      const gable = (hw, y, rise, b, out, a = -0.6) => { const k = Math.atan2(rise, hw), l = Math.hypot(hw, rise) + 0.3; for (const e of [-1, 1]) { g.push(box(l, 0.16, out + 0.5, 0, 0, 0, '#5b4334').rotateZ(-e * k).translate(a + e * hw / 2, y + rise / 2 + 0.14, b + out / 2), box(l + 0.06, 0.36, 0.12, 0, 0, 0, BEAM).rotateZ(-e * k).translate(a + e * hw / 2, y + rise / 2 + 0.02, b + out + 0.28)); for (const t of [0.28, 0.82]) g.push(box(0.16, 0.34, 0.9, a + e * hw * t, y + rise * (1 - t) - 0.16, b + out - 0.1, BEAM)); } g.push(box(0.18, 0.4, 0.9, a, y + rise - 0.2, b + out - 0.1, BEAM)); };
      gable(2.9, 2.68, 0.98, f.b - 3.2, 4.2); gable(4.9, 2.78, 1.6, f.b - 3.4, 2.0, -0.3); gable(6.5, 2.86, 2.15, f.b - 3.6, 0.9, 0);
      g.push(box(3.3, 2.55, 0.16, f.a, 1.28, f.b + 0.02, DARK)); for (const [a, w, y, h] of [[-1.15, 0.9, 0.62, 1.05], [-1.15, 0.9, 1.84, 1.2], [-0.35, 0.5, 0.62, 1.05], [-0.35, 0.5, 1.84, 1.2], [0.14, 0.34, 1.28, 2.3], [0.92, 0.98, 1.28, 2.3]]) g.push(box(w, h, 0.22, f.a + a, y, f.b + 0.02, GLASS)); g.push(box(0.05, 0.5, 0.3, f.a + 0.5, 1.1, f.b + 0.02, STEEL), box(0.84, 0.8, 0.24, f.a - 1.15, 0.56, f.b + 0.02, '#a8342c'), cyl(0.14, 0.14, 0.08, f.a, 2.86, f.b + 0.2, LAMP, 12));
      for (const a of [-4.4, -3.5]) g.push(box(0.72, 1.5, 0.12, a, 1.75, f.b - 3.24, DARK), box(0.58, 1.36, 0.18, a, 1.75, f.b - 3.24, GLASS)); add(board(['Mr. Chips'], 2.4, 0.5, '#f4f1e8', '#4a2480'), f.a, 2.34, f.b + 0.2);
      // Bins, paper boxes and high round tables by the door, and the low wall between the walk and the parking spaces
      for (const a of [-4.5, -3.6]) g.push(box(0.8, 1.05, 0.7, a, 0.52, f.b - 2.7, '#55585a'), box(0.84, 0.12, 0.74, a, 1.1, f.b - 2.7, '#2c2f31')); g.push(box(0.5, 1.2, 0.5, 2.3, 0.6, f.b - 1.6, '#d9a92e'), box(0.5, 1.3, 0.5, 2.95, 0.65, f.b - 1.6, '#2f6fae'));
      for (const [a, b] of [[-0.6, 4.2], [-2.6, 5.4]]) { const y = land(a, b); g.push(cyl(0.44, 0.44, 0.05, a, y + 1.08, b, '#ece8dd', 20), cyl(0.04, 0.04, 1.05, a, y + 0.55, b, DARK, 8), cyl(0.3, 0.34, 0.05, a, y + 0.03, b, DARK, 16)); } for (let b = 3.9; b < 9.5; b += 1.2) { const y = land(0.9, b); g.push(box(0.5, 1.1, 1.22, 0.9, y - 0.05, b, BRICK), box(0.66, 0.14, 1.24, 0.9, y + 0.56, b, CONC)); }
    },
    // ---------- THE BOOKSTORE ----------
    shopdoor(f) { glassDoors(f.a, f.b, 3.4, 2.9, '#3a3f43'); add(board(['BOOKSTORE'], 4.6, 0.62, '#f4f1e8', '#4a2480'), f.a - 2.2, 4.05, -0.06); },
    arches() {
      for (const [a, b, r] of F.cols) if (r < 0.5) pier(a, b); const A = F.cols.filter(c => c[2] < 0.5 && c[0] < 17).map(c => c[0]).concat(16.6), B = F.cols.filter(c => c[2] < 0.5 && c[0] > 17).map(c => c[1]); for (let i = 1; i < A.length; i++) arch('a', A[i - 1], A[i], -0.55); B.unshift(-5.6); for (let i = 1; i < B.length; i++) arch('b', B[i], B[i - 1], 21.4);
      g.push(box(32.2, 0.18, 0.5, 0.05, 4.62, -0.2, CREAM), box(0.5, 0.18, 25.2, 21.7, 4.62, -18.4, CREAM), box(32, 0.06, 2.9, 0.05, 3.58, -1.7, '#e9e4d8'), box(2.9, 0.06, 25, 20.1, 3.58, -18.4, '#e9e4d8'));
      g.push(box(32, 1.5, 0.14, 0.05, 0.2, -3.16, CONC), box(0.14, 1.5, 32, 18.54, 0.2, -21.8, CONC)); for (const a of [-13.3, -4.25, 0.3, 4.8, 9.2]) shopWindow('a', a, -3.14); for (const b of [-13, -17.9, -27.7]) shopWindow('b', b, 18.56); for (let a = -15.6; a < 15; a += 4.53) g.push(box(0.66, 3.6, 0.3, a, 1.8, -3.1, BRICK)); for (let a = -13.3; a < 14; a += 4.53) g.push(box(0.5, 0.14, 0.3, a, 3.5, -1.7, LAMP));
      // Pale panels under the eaves, and the tower: open arches below, a pair of tall windows above
      g.push(box(33, 0.95, 0.12, 0, 7.15, -3.12, '#d5cdba'), box(0.12, 0.95, 34, 18.6, 7.15, -21.8, '#d5cdba')); for (let a = -16; a < 16.2; a += 1.5) g.push(box(0.08, 0.95, 0.18, a, 7.15, -3.12, '#bdb5a3')); for (let b = -38; b < -5.6; b += 1.5) g.push(box(0.18, 0.95, 0.08, 18.6, 7.15, b, '#bdb5a3'));
      for (const [a, b] of [[16.6, -0.6], [21.3, -0.6], [16.6, -5.3], [21.3, -5.3]]) { const low = Math.min(0, land(a, b)) - 0.5; g.push(box(1.1, 2.0 - low, 1.1, a, (2.0 + low) / 2, b, CONC), box(1.0, 2.6, 1.0, a, 3.2, b, BRICK), box(1.14, 0.16, 1.14, a, 1.5, b, '#8a5a4a')); } for (const b of [-0.35, -5.55]) arch('a', 17.1, 20.8, b, 3.3, 4.55); arch('b', -4.8, -1.1, 21.55, 3.3, 4.55); g.push(box(4.6, 0.06, 4.6, 18.95, 4.42, -2.95, '#e9e4d8'));
      g.push(box(6.0, 0.22, 0.2, 18.95, 4.75, -0.08, CREAM), box(0.2, 0.22, 6.0, 21.82, 4.75, -2.95, CREAM)); for (const side of [0, 1]) { const put = q => g.push(side ? q.rotateY(Math.PI / 2).translate(21.82, 0, -2.95) : q.translate(18.95, 0, -0.08)); const s = new THREE.Shape(); s.moveTo(-1.9, 8.2); s.quadraticCurveTo(0, 9.5, 1.9, 8.2); s.lineTo(1.9, 8.75); s.quadraticCurveTo(0, 10.05, -1.9, 8.75); put(paint(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 12 }), CREAM)); for (const e of [-0.82, 0.82]) { put(box(1.5, 3.4, 0.1, e, 6.7, 0.02, CREAM)); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) put(box(0.62, 0.74, 0.16, e + (i - 0.5) * 0.68, 5.45 + j * 0.83, 0.02, GLASS)); } }
    },
  };
}

export function cornerExtras({ F, g, box, cyl, bar, land, bush }) {
  return {
    'Grafton-Stovall Theatre'() {
      // Brick bays along both sides. Each leans, so its near end stands out from the one before it. Pale metal runs along the top.
      const top = [8.0, 9.6, 11.2, 13.4]; for (const e of [-1, 1]) top.forEach((h, i) => { const l = i === 3 ? 8.2 : 7.4, b = -6 - 7.4 * i - l / 2, low = Math.min(land(e * 11.4, b), 0) - 1, t = e * 0.15, q = [box(1.3, h - low + 0.3, l, 0, (h + 0.3 + low) / 2, 0, BRICK), box(1.42, 0.14, l + 0.1, 0, h + 0.36, 0, '#a9a59c')]; for (const o of q) g.push(o.rotateY(t).translate(e * 10.3, 0, b)); });
      for (const [h, b] of [[6.4, -0.1], ...top.map((h, i) => [h, -6 - 7.4 * i])]) g.push(box(20.6, 0.14, 0.5, 0, h + 0.36, b - 0.2, '#a9a59c')); for (const e of [-1, 1]) g.push(box(0.16, 0.9, 1.9, e * 10.22, 4.3, -3.2, '#4a4038'), ...[0, 1, 2, 3, 4, 5].map(i => box(0.24, 0.8, 0.08, e * 10.22, 4.3, -3.95 + i * 0.3, '#2c2824')));
      // The patio: a low wall round a planting bed with green benches on it, a railing where the ground drops away, and a wall above the service road
      const wall = (a0, b0, a1, b1, h = 0.95) => { const l = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.round(l / 2.4)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n, b = b0 + (b1 - b0) * (i + 0.5) / n, y = land(a, b), t = Math.atan2(-(b1 - b0), a1 - a0); g.push(box(l / n + 0.04, h + 2, 0.34, 0, y + h / 2 - 1, 0, CREAM).rotateY(t).translate(a, 0, b), box(l / n + 0.06, 0.1, 0.44, 0, y + h + 0.04, 0, '#cfc7b4').rotateY(t).translate(a, 0, b)); } };
      const bench = (a, b, way, l = 2.9) => { const y = land(a, b), [w, d] = way ? [l, 0.5] : [0.5, l]; g.push(box(w, 0.07, d, a, y + 0.5, b, GREEN)); for (const e of [-0.35, 0.35]) g.push(box(0.1, 0.4, 0.1, a + (way ? e * l : 0), y + 0.28, b + (way ? 0 : e * l), DARK)); };
      wall(-10.3, -0.4, -14.8, -0.4); wall(-14.8, -0.4, -14.8, -10.2); bench(-12.6, 0.15, 1, 3.2); bench(-15.35, -3, 0); bench(-15.35, -7, 0); for (let i = 0; i < 5; i++) { bush(i % 2 ? 'low' : 'round', -12.8 + (i % 2) * 0.9, -1.9 - i * 1.9, 1.05); }
      for (let t = 0; t <= 1.001; t += 0.05) { const a = -14.8 - 5.8 * t, b = -10.2 - 1.4 * t, y = land(a, b); g.push(box(t * 20 % 5 < 0.1 ? 0.1 : 0.03, 1.02, 0.05, a, y + 0.55, b, '#5b4a3a')); } { const y0 = land(-14.8, -10.2) + 1.08, y1 = land(-20.6, -11.6) + 1.08; g.push(bar([-14.8, y0, -10.2], [-20.6, y1, -11.6], 0.06, '#6b5644')); } for (const a of [-16.6, -19]) bench(a, -9.5 - (a + 14.8) * -0.24, 1, 1.9);
      const arc = [[10.4, -13.2], [14.5, -11.2], [19.5, -11.4], [23.6, -14.4]]; for (let i = 1; i < arc.length; i++) { wall(...arc[i - 1], ...arc[i], 0.85); const [a0, b0] = arc[i - 1], [a1, b1] = arc[i]; g.push(bar([a0, land(a0, b0) + 1.25, b0], [a1, land(a1, b1) + 1.25, b1], 0.035, STEEL)); }
      // Dogwoods and red barberry between the theatre and Warren Hall
      for (const [a, b, k, s] of [[-8.6, 7.2, 'plum', 1], [-7, 7.6, 'plum', 1.05], [-5.4, 7.2, 'plum', 1], [-3.8, 7.6, 'plum', 0.95], [-7.8, 8.6, 'round', 1.1], [-5, 8.8, 'round', 1.15], [-2.4, 8.4, 'low', 1.1]]) bush(k, a, b, s);
    },
    'Mr. Chips'() {
      // The walk beside the stream: pale panels with a strip of windows over them, and a railing
      const n = 8, l = 25.4 / n; for (let i = 0; i < n; i++) { const b = -4.3 - l * (i + 0.5); g.push(box(0.14, 1.3, l - 0.5, -5.44, 1.5, b, '#d9d0ba'), box(0.14, 0.66, l - 0.3, -5.44, 2.6, b, DARK), ...[-1, 0, 1].map(k => box(0.2, 0.54, (l - 0.5) / 3 - 0.06, -5.44, 2.6, b + k * (l - 0.5) / 3, GLASS)), box(0.2, 0.3, 0.3, -5.5, 2.95, b - l / 2, BEAM)); for (let k = 0; k < 9; k++) g.push(box(0.2, 1.3, 0.05, -5.44, 1.5, b - l / 2 + 0.35 + k * (l - 0.6) / 8.4, '#c6bda6')); g.push(box(0.14, 2.3, 1.4, 5.44, 1.3, b, i % 3 ? BRICK : '#5b4334')); }
      for (const e of [-1, 1]) g.push(box(1.2, 0.14, 28.6, 0, 0, 0, '#5b4334').rotateZ(-e * 0.34).translate(e * 6.0, 2.86, -17.6), box(0.14, 0.3, 28.8, e * 6.55, 2.72, -17.6, BEAM)); g.push(box(0.9, 0.8, 0.9, 1.2, 5.0, -21, '#3a3532'));
      for (let b = -6; b > -28; b -= 2) { const y = land(-8.2, b); g.push(box(0.06, 1, 0.06, -8.2, y + 0.5, b, DARK)); if (b > -26) for (const h of [0.55, 1.0]) g.push(bar([-8.2, y + h, b], [-8.2, land(-8.2, b - 2) + h, b - 2], 0.03, DARK)); } { const y = land(-10.6, -8); g.push(box(1.8, 0.07, 0.8, -10.6, y + 0.74, -8, '#7a5a3c'), ...[-0.75, 0.75].map(d => box(1.8, 0.06, 0.3, -10.6, y + 0.44, -8 + d, '#7a5a3c')), ...[-0.6, 0.6].map(x => box(0.08, 0.72, 1.4, -10.6 + x, y + 0.36, -8, '#5b4334'))); }
      for (let b = -4; b > -30; b -= 2.1) bush('juniper', 12.6, b, 1.7);
    },
    Bookstore() {
      // The yard at the west end: brick piers with pale slats between them, behind a hedge
      for (let i = 0; i < 7; i++) { const b = -20.4 - i * 2.6, low = land(-22, b) - 0.4; g.push(box(0.62, 3.5 - low, 0.62, -21.9, (3.5 + low) / 2, b, BRICK), box(0.76, 0.14, 0.76, -21.9, 3.56, b, CREAM)); if (i < 6) { g.push(box(0.34, 1.1 - low, 2.1, -21.9, (1.1 + low) / 2, b - 1.3, BRICK), box(0.1, 2.2, 2.1, -21.94, 2.25, b - 1.3, '#8c8f90')); for (let j = 0; j < 9; j++) g.push(box(0.18, 0.13, 2.1, -22.0, 1.3 + j * 0.25, b - 1.3, '#eceae4')); bush('low', -23.4, b - 1.3, 1.25); } } for (const b of [-17.6, -15.4, -13.2]) bush('juniper', -20.6, b, 1.9);
      for (const a of [-10, -5.5, -1, 3.5, 8]) g.push(cyl(0.07, 0.07, 1.1, a, land(a, 1.4) + 0.5, 1.4, '#d9b23f', 10));
    },
  };
}
