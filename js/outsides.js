// The outsides of more halls, drawn from Google Street View and aerial photos: the Village, The Hub, Cardinal House, Anthony-Seeger Hall and the Memorial Hall Arts Complex.
// js/facades.js lends its tools (see `hall` there): s draws on one wall at a time, M is the block with the front door, and g takes loose shapes.
import * as THREE from 'three';
import { W, heightAt, within } from './world.js';
import { GLASS, STONE, WARM } from './shapes.js';
import { board } from './tunnel.js';

const WHITE = '#e4e2da', DARK = '#2f3236', PALE = '#c9cccb', LAMP = '#fff1cc', TRIM = '#e6e4dc', IRON = '#33363a', WOOD = '#8a5a3a', CONCRETE = '#a8a59b';

export function makeOutsides({ hall, soft, cap, glazed, entry, leaves, door, facing, units, bush, paint, box, cyl, bar, group }) {
  const brick = WARM;
  /** A plain window: a frame, a sash line across, and glass. */
  const sash = (s, x, y, w, h, { frame = WHITE, z = 0, across = 1, up = 2 } = {}) => { s.slab(x - w / 2 - 0.07, x + w / 2 + 0.07, y - 0.07, y + h + 0.07, z, z + 0.08, frame); for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) s.pane(x - w / 2 + w * i / across + 0.035, x - w / 2 + w * (i + 1) / across - 0.035, y + h * j / up + 0.03, y + h * (j + 1) / up - 0.03, z + 0.1, GLASS); };
  /** A plain metal or wooden door with a small lamp over it. */
  const plainDoor = (s, x, y, { w = 1.0, h = 2.15, c = '#6b6f70', lamp = true } = {}) => { s.slab(x - w / 2 - 0.09, x + w / 2 + 0.09, y, y + h + 0.09, 0, 0.07, TRIM); s.pane(x - w / 2, x + w / 2, y + 0.02, y + h, 0.09, c); s.slab(x + w / 2 - 0.2, x + w / 2 - 0.08, y + 0.95, y + 1.05, 0.09, 0.16, '#c5c8c8'); if (lamp) { s.slab(x - 0.16, x + 0.16, y + h + 0.3, y + h + 0.5, 0, 0.28, '#4a4038'); s.pane(x - 0.12, x + 0.12, y + h + 0.32, y + h + 0.48, 0.285, LAMP); } };
  const pipe = (s, x, y0, y1, c = TRIM) => { s.slab(x - 0.06, x + 0.06, y0, y1, 0.03, 0.16, c); s.slab(x - 0.14, x + 0.14, y1 - 0.3, y1, 0.02, 0.26, c); };
  /** Cooling units that stand against a wall. */
  const splits = (s, g, x, n = 2) => { for (let i = 0; i < n; i++) { const [px, pz] = s.spot(x + i * 1.25, 0.75), y = heightAt(px, pz), a = Math.atan2(s.f[0], s.f[1]), q = box(0.95, 0.8, 0.36, 0, 0.5, 0, '#dcdcd6'), f = cyl(0.3, 0.3, 0.02, 0, 0, 0, '#4b4f52', 16).rotateX(Math.PI / 2).translate(-0.12, 0.5, 0.19); for (const o of [q, f]) g.push(o.rotateY(a).translate(px, y, pz)); } };

  // ---------- THE VILLAGE ----------
  // Every hall has three brick wings with shallow roofs and deep white eaves round a court, and a low lounge of tan fieldstone with a glass gable.
  // The suites' living rooms show as tall strips of paired windows with grey panels. One wing has a brick chimney at a corner, which photos from above give away.
  const STACK = { 'Frederikson Hall': [0, 1], 'Chappelear Hall': [0, 1], 'White Hall': [0, 1], 'Hanson Hall': [1, 0], 'Garber Hall': [1, 0], 'Dingledine Hall': [1, 0], 'Huffman Hall': [0, -1], 'Weaver Hall': null }, PANEL = '#8f9391';
  const strip = (s, x, e, lh, w = 2.1) => { s.slab(x - w / 2 - 0.1, x + w / 2 + 0.1, -0.4, e, 0, 0.05, '#6d3f33'); s.pane(x - w / 2, x + w / 2, 0, e, 0.06, PANEL); for (let f = 0; f < 3; f++) { const y = f * lh + 0.95; s.slab(x - w / 2, x + w / 2, y, y + 1.6, 0.06, 0.11, WHITE); for (const c of [0, 1]) { const a = x - w / 2 + 0.05 + c * w / 2, b = a + w / 2 - 0.1; s.pane(a, b, y + 0.06, y + 0.52, 0.125, GLASS); s.pane(a, b, y + 0.58, y + 1.54, 0.125, GLASS); } } };
  for (const name in STACK) hall(name, (s, b, { l, hid, M, g }) => {
    const e = b.e - M.g, i = b.p.findIndex(p => Math.hypot(p[0] - s.o[0], p[1] - s.o[1]) < 0.01), t0 = (b.t?.[i] ?? b.e) - M.g, t1 = (b.t?.[(i + b.p.length - 1) % b.p.length] ?? b.e) - M.g, low = e < 5, deep = low ? 0.34 : 0.56;
    if (Math.abs(t0 - t1) < 0.05) {      // under the eaves
      s.slab(-0.5, l + 0.5, e - deep, e + 0.02, 0, 0.55, TRIM); s.slab(-0.5, l + 0.5, e - 0.16, e + 0.05, 0.55, 0.64, '#d3d0c6'); if (!hid(l / 2, 0.5)) s.slab(0, l, -2, 0.25, 0, 0.1, '#a39c8e');
      if (low) { if (hid(l / 2, 1)) return; for (let x = 1.6; x < l - 1; x += 2.9) if (!hid(x, 1.5)) sash(s, x, 1.15, 0.95, 1.0, { frame: '#d9d5c8' }); if (!hid(l - 1.6, 0.6)) { pipe(s, l - 0.3, 0, e - 0.3); splits(s, g, l - 3.4, 2); } return; }
      const a = !hid(1, 2), c = !hid(l - 1, 2); if (l < 15) return; if (a && !hid(11.6, 4)) strip(s, 11.6, e - deep, b.lh); else if (c && !hid(l - 11.6, 4)) strip(s, l - 11.6, e - deep, b.lh); return;
    }
    const y = x => t0 + (t1 - t0) * x / l; for (const [z, d, c] of [[0.55, deep, TRIM], [0.64, 0.2, '#d3d0c6']]) s.poly([[0, y(0) - d, z], [l, y(l) - d, z], [l, y(l) + 0.05, z], [0, y(0) + 0.05, z]], [0, 0, 1], c); s.poly([[0, y(0) - deep, 0], [l, y(l) - deep, 0], [l, y(l) - deep, 0.55], [0, y(0) - deep, 0.55]], [0, -1, 0], '#cfccc2');
    if (!low) { s.poly([[0, e - 0.02, 0.04], [l, e - 0.02, 0.04], [l, y(l) - deep, 0.04], [0, y(0) - deep, 0.04]], [0, 0, 1], brick); if (t1 > t0 && !hid(l - 1.7, 3)) strip(s, l - 1.9, y(l - 1.9) - deep - 0.1, b.lh, 1.7); return; } if (hid(l / 2, 1.5)) return;
    const n = Math.max(2, Math.round(l / 1.5)); for (let k = 0; k < n; k++) { const a = l * k / n + 0.07, c = l * (k + 1) / n - 0.07; s.poly([[a, 0.75, 0.1], [c, 0.75, 0.1], [c, y(c) - 0.5, 0.1], [a, y(a) - 0.5, 0.1]], [0, 0, 1], GLASS); } s.poly([[0, 0.5, 0.05], [l, 0.5, 0.05], [l, y(l) - deep, 0.05], [0, y(0) - deep, 0.05]], [0, 0, 1], '#3b332c');
  }, (s, M, g, all) => {
    entry(M, g, { w: 2.4, h: 2.4, deep: 2.0, over: 0.9, frame: WHITE, roof: TRIM, thick: 0.24, plants: false });
    const way = STACK[name]; if (way) {      // the chimney stands on the long wall, beside the gable
      let best = -1e9, at = null; for (const b of all) if (b.e - b.g > 5) b.p.forEach((_, i) => { s.wall(b.p, i); if (s.l < 15) return; for (const k of [0, 1]) { const q = s.spot(k ? s.l : 0, 0), v = q[0] * way[0] + q[1] * way[1]; if (v > best + 0.01) { best = v; at = [b, i, k]; } } });
      const [b, i, k] = at; s.wall(b.p, i); const x = k ? s.l - 1.35 : 1.35, top = b.e - M.g + 2.5; const [px, pz] = s.spot(x, 0.36), a = Math.atan2(s.f[0], s.f[1]); for (const q of [box(1.9, top + 2, 1.15, 0, top / 2 - 1, 0, brick), box(2.0, 0.16, 1.25, 0, top + 0.06, 0, CONCRETE), box(1.3, 0.1, 0.6, 0, top + 0.16, 0, '#3b3836')]) g.push(q.rotateY(a).translate(px, M.g, pz));
    }
    const L = all.find(b => b.e - b.g < 5); if (L) L.p.forEach((_, i) => { s.wall(L.p, i); for (let q = 1; q < s.l - 0.6; q += 1.9) { const [bx, bz] = s.spot(q, 1.5); if (!all.some(b => within(b.p, bx, bz)) && Math.hypot(bx - M.d[0], bz - M.d[1]) > 3.4 && q < s.l - 4.2) bush(['low', 'round', 'low', 'juniper'][(i + Math.round(q)) % 4], bx, bz, 0.8); } });
  });

  // ---------- THE HUB ----------
  // A great white fabric hall, held up by arches that come to a soft point, with a flat face at each end. White kitchen boxes stand along its north side.
  // Photos: Google Street View from Duke Drive and from lot R1.
  hall('The Hub', (s, b, { l, top, M }) => {
    if (b === M || l < 2) return; s.slab(0, l, -2, 0.35, 0, 0.06, '#8d8f8e'); s.slab(0, l, 0.35, 1.25, 0, 0.05, '#dfe0de'); cap(s, top + 0.72, 0.12, 0.1, '#b9bcbb'); for (let x = 2.4; x < l - 1; x += 2.4) s.slab(x - 0.02, x + 0.02, 1.25, top + 0.6, 0, 0.03, '#b3b7b7');
    if (l > 20) { const D = facing(s, M.d); for (const x of [l * 0.16, l * 0.42]) plainDoor(s, x, 0, { w: 1.7, c: '#dcdedd' }); for (let x = 1; x < l; x += 2.2) s.slab(x - 0.03, x + 0.03, top + 0.7, top + 1.8, 0, 0.06, '#c9a93a'); s.slab(0.5, l - 0.5, top + 1.72, top + 1.8, 0, 0.06, '#c9a93a'); s.slab(0.5, l - 0.5, top + 1.22, top + 1.28, 0, 0.06, '#c9a93a'); }
    for (const x of l > 20 ? [l * 0.28, l * 0.3] : [l * 0.5]) s.slab(x - 0.4, x + 0.4, 1.5, 2.9, 0, 0.35, '#a3a7a6');
  }, (s, M, g, all) => {
    const [A, B] = [M.p[0], M.p[1]], south = M.p.reduce((a, q) => q[1] > a[1] ? q : a), L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], v = [-u[1], u[0]], w = (south[0] - A[0]) * v[0] + (south[1] - A[1]) * v[1], m = [A[0] + v[0] * w / 2, A[1] + v[1] * w / 2], turn = Math.atan2(-u[1], u[0]), H = 12.4, half = w / 2;
    const put = (...q) => { for (const o of q) g.push(o.rotateY(turn).translate(m[0], M.g, m[1])); }, at = (x, z) => [m[0] + u[0] * x + v[0] * z, m[1] + u[1] * x + v[1] * z], land = (x, z) => heightAt(...at(x, z)) - M.g;
    // The arch, from the north foot over the top to the south foot: z across, y up.
    const arch = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI, c = Math.cos(a), q = 1 - Math.abs(c); arch.push([-half * Math.sign(c) * Math.pow(Math.abs(c), 0.72), H * (Math.pow(Math.sin(a), 0.92) * 0.8 + q * 0.2)]); }
    const n = 12, skin = (x0, x1, c0) => { const p = [], k = [], c = [], col = new THREE.Color(); for (let i = 0; i < 20; i++) for (const [x, j] of [[x0, i], [x1, i + 1], [x1, i], [x0, i], [x0, i + 1], [x1, i + 1]]) { const [z, y] = arch[j], [z0, y0] = arch[Math.max(0, j - 1)], [z1, y1] = arch[Math.min(20, j + 1)], d = Math.hypot(z1 - z0, y1 - y0); p.push(x, y, z); k.push(0, (z1 - z0) / d, -(y1 - y0) / d); col.set(c0).toArray(c, c.length); } const q = new THREE.BufferGeometry(); for (const [a, b] of [['position', p], ['normal', k], ['color', c]]) q.setAttribute(a, new THREE.Float32BufferAttribute(b, 3)); return q; };
    for (let i = 0; i < n; i++) put(skin(L * i / n, L * (i + 1) / n, '#c9cdcb')); for (let i = 0; i <= n; i++) for (let j = 0; j < 20; j++) { const x = L * i / n; put(bar([x, arch[j][1], arch[j][0]], [x, arch[j + 1][1], arch[j + 1][0]], i % n ? 0.09 : 0.2, i % n ? '#c6c9c8' : '#eceeed', 5)); }
    // Two clear panels high in the roof let light in.
    for (const a of [2, 6]) for (const [j0, j1] of [[8, 10], [10, 12]]) { const q = new THREE.BufferGeometry(), P = [], x0 = L * a / n + 0.2, x1 = L * (a + 3) / n - 0.2; for (const [x, j] of [[x0, j0], [x1, j1], [x1, j0], [x0, j0], [x0, j1], [x1, j1]]) P.push(x, arch[j][1] + 0.09, arch[j][0]); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.computeVertexNormals(); const N = q.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); put(paint(q, '#e9eceb')); }
    // The two flat ends.
    for (const [x, d] of [[0, -1], [L, 1]]) { const sh = new THREE.Shape(arch.map(([z, y]) => new THREE.Vector2(z, y))), q = new THREE.ShapeGeometry(sh); q.rotateY(d * Math.PI / 2); if (d > 0) q.scale(1, 1, -1); const N = q.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, d, 0, 0); if (q.index) { const ix = q.index; for (let t = 0; t < ix.count; t += 3) { const [a, b, c] = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)], P = q.attributes.position, nx = (P.getY(b) - P.getY(a)) * (P.getZ(c) - P.getZ(a)) - (P.getZ(b) - P.getZ(a)) * (P.getY(c) - P.getY(a)); if (nx * d < 0) { ix.setX(t + 1, c); ix.setX(t + 2, b); } } } put(paint(q.translate(x + d * 0.02, 0, 0), '#c6cac8')); for (const z of [-10.5, -5.2, 0, 5.2, 10.5]) { const j = arch.findIndex(q => q[0] > z), h = arch[Math.max(1, j)][1] - 0.3; put(box(0.08, h, 0.1, x + d * 0.05, h / 2, z, '#bcc0bf')); } }
    put(box(L + 0.3, 0.9, 0.16, L / 2, -0.1, half + 0.03, '#a9aaa6'), box(L + 0.3, 0.9, 0.16, L / 2, -0.1, -half - 0.03, '#a9aaa6'));
    // The glass corner by the lot, which is the way in.
    const D = door(M.d, g); leaves(D.put, 4.4, 3.2, 0.1, DARK); D.put(box(6.2, 0.3, 2.6, 0, 3.55, 1.2, '#e8eae9'), box(7, 0.4, 4.4, 0, -0.2, 2.1, CONCRETE)); D.add(board(['THE HUB'], 3.4, 0.62, '#450084', '#e8eae9'), 0, 4.15, 0.35); put(box(5.4, 3.0, 0.2, 2.9, 1.55, half + 0.02, DARK)); for (let i = 0; i < 4; i++) put(box(1.2, 2.7, 0.1, 0.95 + i * 1.3, 1.55, half + 0.12, GLASS));
    // Cooling machines in a fenced yard on the south side.
    const Z = half + 3.6; for (const x of [21, 36]) { const y = land(x, Z); put(box(6.4, 2.6, 2.2, x, y + 1.5, Z, '#8f9496'), box(2.2, 1.5, 1.7, x - 4.1, y + 2.1, Z, '#a7acad'), box(6.0, 0.1, 1.8, x, y + 2.85, Z, '#6d7274')); for (let i = 0; i < 9; i++) put(box(0.5, 1.7, 0.06, x - 2.6 + i * 0.65, y + 1.5, Z + 1.12, '#63686a')); }
    for (const [x0, z0, x1, z1] of [[15, Z + 2.4, 44, Z + 2.4], [15, half + 0.4, 15, Z + 2.4], [44, half + 0.4, 44, Z + 2.4]]) { const k = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.6)); for (let i = 0; i < k; i++) { const a = [x0 + (x1 - x0) * i / k, z0 + (z1 - z0) * i / k], c = [x0 + (x1 - x0) * (i + 1) / k, z0 + (z1 - z0) * (i + 1) / k], y = land((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); put(box(Math.abs(c[0] - a[0]) || 0.05, 1.7, Math.abs(c[1] - a[1]) || 0.05, (a[0] + c[0]) / 2, y + 0.9, (a[1] + c[1]) / 2, '#2b2e31'), box(0.08, 2.0, 0.08, a[0], y + 1, a[1], '#55595c')); } }
    // The side door at the north-west: a little gabled hood on a landing, steps, and the picnic terrace below it.
    const z = -half + 4.4, y0 = 1.25; put(box(3.2, y0 + 1.4, 4.6, -1.6, y0 / 2 - 0.7, z, '#b1aaa0'), box(1.9, 2.9, 3.2, -0.95, y0 + 1.45, z, '#d9dcda')); for (const e of [-1, 1]) { const q = box(2.1, 0.14, 2.0, 0, 0, 0, '#eceeed').rotateX(e * 0.52).translate(-0.95, y0 + 3.2, z + e * 0.78); put(q); } put(box(0.12, 2.3, 1.9, -1.94, y0 + 1.15, z, WHITE), box(0.14, 1.9, 0.78, -1.97, y0 + 1.15, z - 0.43, GLASS), box(0.14, 1.9, 0.78, -1.97, y0 + 1.15, z + 0.43, GLASS));
    for (let i = 0; i < 7; i++) put(box(2.6, 0.18 + 1, 0.34, -1.9, y0 - (i + 1) * y0 / 7 - 0.5 + 0.09, z - 2.5 - i * 0.34, '#bcb6aa')); for (const x of [-3.15, -0.65]) { put(bar([x, y0 + 0.95, z - 2.3], [x, 0.95, z - 4.8], 0.035, IRON), bar([x, y0 + 0.5, z - 2.3], [x, 0.5, z - 4.8], 0.02, IRON)); for (let i = 0; i < 3; i++) put(box(0.05, 1, 0.05, x, y0 * (1 - i / 2) + 0.45, z - 2.3 - i * 1.25, IRON)); }
    for (const q of [[-3.15, z - 2.3, -3.15, z + 2.3], [-3.15, z + 2.3, 0, z + 2.3]]) for (const h of [0.5, 1.0]) put(bar([q[0], y0 + h, q[1]], [q[2], y0 + h, q[3]], h > 0.9 ? 0.04 : 0.02, IRON));
    const ok = (x, z) => { const q = at(x, z); return !all.some(b => within(b.p, ...q)); };
    for (const [x, zz] of [[3.5, -half - 2.6], [8.5, -half - 2.4], [13.5, -half - 2.6], [6, -half - 5.4], [11, -half - 5.4], [16, -half - 5.2]]) if (ok(x, zz)) { const y = land(x, zz); put(cyl(0.62, 0.62, 0.09, x, y + 0.76, zz, '#cbc4b4', 16), cyl(0.16, 0.22, 0.75, x, y + 0.38, zz, '#b9b2a2', 10)); for (const e of [-1, 1]) put(box(1.3, 0.1, 0.34, x, y + 0.46, zz + e * 1.0, '#cbc4b4'), box(0.9, 0.42, 0.2, x, y + 0.22, zz + e * 1.0, '#b9b2a2')); W.round.push({ x: at(x, zz)[0], z: at(x, zz)[1], r: 0.9, h: 1 }); }
    // The pergola on its west side: steel posts, and screens of wooden slats.
    for (let i = 0; i < 6; i++) { const x = -6.4, zz = -8 + i * 3.2, y = land(x, zz); put(box(0.3, 4.4, 0.3, x, y + 2.2, zz, '#3c4650'), box(0.16, 0.24, 2.0, x + 0.9, y + 4.3, zz, '#3c4650').rotateY(0)); if (i < 5 && i !== 2) for (let k = 0; k < 13; k++) put(box(0.09, 0.14, 3.0, x, y + 0.7 + k * 0.27, zz + 1.6, WOOD)); W.round.push({ x: at(x, zz)[0], z: at(x, zz)[1], r: 0.3, h: 4 }); }
  });

  // ---------- CARDINAL HOUSE ----------
  // A brick ranch house beside the arboretum lot, with white shutters, a shallow porch, and a deck at the back where the ground falls away.
  hall('Cardinal House', (s, b, { l, top, M }) => {
    const i = b.p.findIndex(p => Math.hypot(p[0] - s.o[0], p[1] - s.o[1]) < 0.01), front = facing(s, M.d) > 0.9, rear = facing(s, M.d) < -0.9; if (l < 2) return; if (Math.abs((b.t?.[i] ?? 0) - (b.t?.[(i + b.p.length - 1) % b.p.length] ?? 0)) > 0.05) { sash(s, l * 0.5, 1.1, 0.9, 1.2); return; } cap(s, top + 0.02, 0.3, 0.4, WHITE, 0.3);
    if (front) { const m = (M.d[0] - s.o[0]) * s.r[0] + (M.d[1] - s.o[1]) * s.r[1]; for (const [x, w, bow] of [[m - 2.9, 1.7, 1], [m + 2.4, 1.0], [m + 4.7, 1.0], [m - 5.3, 1.0]]) { if (x < 1 || x > l - 1) continue; sash(s, x, 1.0, w, 1.35, { across: bow ? 3 : 2, z: bow ? 0.25 : 0 }); if (bow) s.slab(x - w / 2 - 0.1, x + w / 2 + 0.1, 0.9, 2.45, 0, 0.25, WHITE); else for (const e of [-1, 1]) s.slab(x + e * (w / 2 + 0.28) - 0.18, x + e * (w / 2 + 0.28) + 0.18, 0.95, 2.4, 0, 0.06, '#d9d8d2'); } }
    else if (rear) { for (const x of [l * 0.14, l * 0.38, l * 0.88]) sash(s, x, 1.1, 1.0, 1.2); plainDoor(s, l * 0.66, 0, { c: '#8b4a3c' }); } else { sash(s, l * 0.5, 1.1, 0.9, 1.2); pipe(s, 0.3, 0, top - 0.3); }
  }, (s, M, g) => {
    const D = door(M.d, g); D.put(box(1.2, 2.2, 0.16, 0, 1.1, 0.02, WHITE), box(0.95, 2.05, 0.2, 0, 1.03, 0.03, '#3f2c26'), box(3.0, 0.14, 1.7, 0, 2.66, 0.85, WHITE), box(3.2, 0.3, 1.8, 0, -0.16, 0.9, CONCRETE), box(1.9, 0.3, 0.4, 0, -0.32, 2.0, CONCRETE)); for (const x of [-1.35, 1.35]) D.put(box(0.12, 2.65, 0.12, x, 1.32, 1.6, WHITE)); for (const e of [-1, 1]) { D.put(box(0.05, 0.05, 1.5, e * 1.35, 0.9, 0.85, IRON)); for (let i = 0; i < 6; i++) D.put(box(0.03, 0.85, 0.03, e * 1.35, 0.45, 0.25 + i * 0.25, IRON)); }
    for (const [x, k] of [[-3.4, 'round'], [-4.8, 'low'], [2.5, 'round'], [4.2, 'gold'], [5.6, 'round']]) bush(k, ...D.at(x, 1.1), 0.9);
    // The deck behind, over the slope.
    { const x = 1.5, z = -8.9; const [wx, wz] = D.at(x, z), y = heightAt(wx, wz) - M.d[4]; D.put(box(4.2, 0.16, 2.2, x, -0.05, z + 0.4, '#6e4a35')); for (const e of [-2, 2]) D.put(box(0.14, Math.max(0.3, -y), 0.14, x + e, y / 2, z - 0.55, '#6e4a35')); for (const h of [0.5, 1.0]) D.put(box(4.2, 0.07, 0.07, x, h, z - 0.65, '#6e4a35')); for (let i = 0; i < 9; i++) D.put(box(0.06, 1.0, 0.06, x - 2 + i * 0.5, 0.5, z - 0.65, '#6e4a35')); }
  });

  // ---------- ANTHONY-SEEGER HALL ----------
  // Once a school for children. A long low wing with a thin flat roof, white panes along South Main Street, and two taller plain brick blocks.
  hall('Anthony Seeger Hall', (s, b, { l, top, hid, M, g }) => {
    if (l < 0.6) return; const tall = top > 5.5, f = facing(s, M.d), tan = '#a98a6c'; if (tall) { s.slab(-0.02, l + 0.02, top + 0.5, top + 0.82, 0, 0.1, '#d9d6cc'); if (hid(l / 2, 1)) return; s.slab(0, l, -2, 0.25, 0, 0.05, '#8f8a7e'); } else { s.slab(-0.35, l + 0.35, top + 0.45, top + 0.86, 0, 0.75, '#dcd9cf'); if (hid(l / 2, 1)) return; }
    if (!tall && f > 0.9 && l > 12) {      // the front on South Main Street
      const X = d => d, n = 7, w = 11.6 / n; const flip = ((M.d[0] - s.o[0]) * s.r[0] + (M.d[1] - s.o[1]) * s.r[1]) < l / 2, at = (a, c) => flip ? [l - c, l - a] : [a, c]; let [x0, x1] = at(0.3, 11.9); s.slab(x0, x1, 0.45, top + 0.4, 0, 0.1, '#8f9391'); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n + 0.06, c = x0 + (x1 - x0) * (i + 1) / n - 0.06; s.pane(a, c, 0.55, 2.75, 0.12, i === 2 ? GLASS : '#dfe2dd'); s.pane(a, c, 2.85, top + 0.3, 0.12, GLASS); } s.slab(x0 - 0.1, x1 + 0.1, 0.3, 0.45, 0, 0.2, '#cfcabd');
      [x0, x1] = at(12.2, 21.2); s.slab(x0, x1, -1, 2.75, 0, 0.08, tan); s.slab(x0, x1, 2.75, 2.85, 0, 0.14, WHITE); for (let i = 0; i < 7; i++) s.pane(x0 + (x1 - x0) * i / 7 + 0.05, x0 + (x1 - x0) * (i + 1) / 7 - 0.05, 2.88, top + 0.4, 0.06, GLASS);
    } else if (!tall && l > 14) {      // the wings: a row of white windows in groups of three, between panels
      const k = Math.round(l / 6.2), w = l / k; for (let i = 0; i < k; i++) { const m = (i + 0.5) * w; if (hid(m - 2, 1) || hid(m + 2, 1)) continue; for (const e of [-1, 0, 1]) sash(s, m + e * 1.45, 1.15, 1.25, 1.75, { across: 2, up: 3 }); s.slab(m - 2.3, m + 2.3, 0.95, 1.08, 0, 0.14, '#cfcabd'); }
    } else if (!tall && l > 4) sash(s, l / 2, 1.15, 1.6, 1.6, { across: 2 });
    if (tall && l > 10 && b.x < M.x) { const north = s.f[1] < -0.3; if (north) { sash(s, l * 0.22, 3.9, 1.2, 1.1, { across: 2 }); plainDoor(s, l * 0.36, 0, { w: 1.9, c: WHITE }); s.slab(l * 0.36 - 1.5, l * 0.36 + 1.5, 2.55, 2.75, 0, 1.1, '#cfcabd'); const [x, z] = s.spot(l * 0.55, 0.5), a = Math.atan2(s.f[0], s.f[1]); g.push(box(1.9, top + 3, 1.1, 0, (top + 3) / 2 - 1, 0, WARM).rotateY(a).translate(x, M.g, z)); } else { for (let x = 3; x < l - 2; x += 5) sash(s, x, 1.2, 1.5, 1.6, { across: 2 }); plainDoor(s, l - 1.6, 0, { c: '#59473f' }); } }
    if (tall && b.x > M.x - 5 && l > 8 && s.f[1] < -0.3 && s.f[0] > -0.2) { plainDoor(s, l * 0.3, 0, { w: 1.6, c: WHITE, lamp: false }); s.slab(l * 0.72 - 1.4, l * 0.72 + 1.4, 1.9, 3.0, 0, 0.08, '#d5d1c6'); }
  }, (s, M, g) => {
    const D = entry(M, g, { w: 4.6, h: 2.7, deep: 1.6, over: 0.4, frame: WHITE, roof: '#dcd9cf', thick: 0.3, plants: false }); D.add(board(['ANTHONY-SEEGER HALL'], 5.6, 0.62, '#ffffff', '#450084'), 7.6, 2.6, 0.32); for (let i = 0; i < 9; i++) bush(i % 3 ? 'low' : 'round', ...D.at(-12 - i * 1.25, 1.6), 0.95);
  });

  // ---------- MEMORIAL HALL ARTS COMPLEX ----------
  // A long cream building of ribbed metal with a shallow roof, a few small windows and doors, and a walled yard of machines behind it.
  hall('Memorial Hall Arts Complex', (s, b, { l, M, g }) => {
    const top = b.e - M.g, i = b.p.findIndex(p => Math.hypot(p[0] - s.o[0], p[1] - s.o[1]) < 0.01), t0 = (b.t?.[i] ?? b.e) - M.g, t1 = (b.t?.[(i + b.p.length - 1) % b.p.length] ?? b.e) - M.g, c = '#b9ae95', f = facing(s, M.d); s.slab(0, l, -2, 0.12, 0, 0.08, '#a29d92');
    if (Math.abs(t0 - t1) > 0.05) { const y = x => t0 + (t1 - t0) * x / l; s.poly([[0, y(0) - 0.34, 0.12], [l, y(l) - 0.34, 0.12], [l, y(l) + 0.05, 0.12], [0, y(0) + 0.05, 0.12]], [0, 0, 1], c); for (const x of [t1 > t0 ? 0.08 : l - 0.08]) s.slab(x - 0.09, x + 0.09, 0, top - 0.1, 0, 0.1, c); if (t1 > t0) { sash(s, l * 0.55, 1.1, 1.0, 1.25, { up: 1 }); } else if (s.f[1] < -0.3) for (const x of [l * 0.3, l * 0.5, l * 0.7]) sash(s, x, 1.1, 0.95, 1.25, { up: 1 }); return; }
    s.slab(-0.1, l + 0.1, top - 0.3, top + 0.06, 0, 0.3, c); for (let x = 0.3; x < l; x += 7.6) s.slab(x - 0.07, x + 0.07, 0.1, top - 0.3, 0.02, 0.15, '#cfc7b2');
    if (f < -0.5) { for (const x of [l * 0.1, l * 0.9]) plainDoor(s, x, 0, { c: '#e2ddcf' }); sash(s, l * 0.84, 1.1, 0.9, 1.1, { up: 1 }); for (let i = 0; i < 5; i++) { const [px, pz] = s.spot(l * 0.3 + i * 4.2, 2.6), a = Math.atan2(s.f[0], s.f[1]); g.push(box(3.2, 1.9, 2.2, 0, 1.1, 0, '#a9adac').rotateY(a).translate(px, heightAt(px, pz), pz), box(2.8, 0.1, 1.8, 0, 2.1, 0, '#6f7475').rotateY(a).translate(px, heightAt(px, pz), pz)); } for (let x = l * 0.2; x < l * 0.86; x += 2.4) { const [px, pz] = s.spot(x + 1.2, 5), a = Math.atan2(s.f[0], s.f[1]); g.push(box(2.36, 2, 0.1, 0, 1, 0, '#8e9294').rotateY(a).translate(px, heightAt(px, pz), pz)); } }
    else for (const x of [l * 0.5, l * 0.78]) plainDoor(s, x, 0, { c: '#e2ddcf' });
  }, (s, M, g) => { const D = door(M.d, g); D.put(box(1.9, 2.3, 0.14, 0, 1.15, 0.04, WHITE), box(0.8, 2.05, 0.18, -0.43, 1.05, 0.05, GLASS), box(0.8, 2.05, 0.18, 0.43, 1.05, 0.05, GLASS), box(4.2, 0.22, 1.7, 0, 2.95, 0.85, '#e2ddcf'), box(5, 0.3, 3, 0, -0.14, 1.5, CONCRETE)); for (const x of [-1.9, 1.9]) D.put(box(0.12, 2.9, 0.12, x, 1.45, 1.55, '#e2ddcf')); D.add(board(['Memorial Hall Arts Complex'], 4.0, 0.42, '#ffffff', '#450084'), 0, 3.35, 0.12); });

  const slope = (b, s) => { const i = b.p.findIndex(p => Math.hypot(p[0] - s.o[0], p[1] - s.o[1]) < 0.01); return [b.t?.[i] ?? b.e, b.t?.[(i + b.p.length - 1) % b.p.length] ?? b.e]; };
  /** A window or door with a round top in a stone wall. */
  const arched = (s, x, y, w, h, c = TRIM) => { s.slab(x - w / 2 - 0.16, x + w / 2 + 0.16, y, y + h, 0, 0.12, c); s.fan(x, y + h, 0, w / 2 + 0.16, 0, Math.PI, 0.12, c, 10); s.pane(x - w / 2, x + w / 2, y + 0.1, y + h, 0.14, GLASS); s.fan(x, y + h, 0, w / 2, 0, Math.PI, 0.14, GLASS, 10); s.slab(x - 0.04, x + 0.04, y, y + h + w / 2, 0.14, 0.17, c); s.slab(x - w / 2, x + w / 2, y + h - 0.04, y + h + 0.04, 0.14, 0.17, c); };

  // ---------- POTOMAC HALL ----------
  // Warm brick round a lawn. Each wing ends in a tower of glass and grey panels at its corner by the lawn. Photos: the architects, JMU and VHB.
  hall('Potomac Hall', (s, b, { l, top, M }) => {
    const lh = b.lh, F = Math.round((b.e - b.g) / lh), mid = M.p.reduce((a, q) => [a[0] + q[0] / M.p.length, a[1] + q[1] / M.p.length], [0, 0]), yard = [135, -283]; cap(s, top + 0.05, 0.6, 0.6, WHITE); s.slab(0, l, -2, 0.5, 0, 0.14, '#b9b1a0'); s.slab(0, l, lh * (F - 1) - 0.1, lh * (F - 1) + 0.12, 0, 0.1, '#cfc6b2');
    const white = (x0, x1, nx = Math.max(2, Math.round((x1 - x0) / 1.5))) => { s.slab(x0, x1, 0.4, top - 0.5, 0, 0.22, '#dcdcda'); const w = (x1 - x0) / nx; for (let f = 0; f < F; f++) { s.pane(x0 + 0.08, x1 - 0.08, f * lh + 0.05, f * lh + 0.72, 0.23, '#a9aeb6'); for (let i = 0; i < nx; i++) s.pane(x0 + i * w + 0.08, x0 + (i + 1) * w - 0.08, f * lh + 0.8, f * lh + lh - 0.08, 0.24, GLASS); } };
    const near = x => { const q = s.spot(x, 0); return Math.hypot(q[0] - yard[0], q[1] - yard[1]); }, left = near(0) < near(l), court = [0.5, l / 2, l - 0.5].every(x => { const q = s.spot(x, 3); return near(x) < 25; });
    if (l < 21 && !s.inL && !s.inR) { const w = l * 0.52; left ? white(-0.2, w, 5) : white(l - w, l + 0.2, 5); }
    else if (s.inL && s.inR) { white(l / 2 - 1.6, l / 2 + 1.6, 2); for (const t of [0.24, 0.76]) { const x = l * t; s.slab(x - 0.07, x + 0.07, 0.5, top - 0.5, 0, 0.12, TRIM); } }
    else if (s.inL || s.inR) { s.inL ? white(-0.2, 3.3, 2) : white(l - 3.3, l + 0.2, 2); s.slab(s.inL ? l * 0.55 : l * 0.45, (s.inL ? l * 0.55 : l * 0.45) + 0.14, 0.5, top - 0.5, 0, 0.12, TRIM); }
    else { white(l / 2 - 1.7, l / 2 + 1.7, 2); if (l > 45) for (const t of [0.18, 0.82]) white(l * t - 1.1, l * t + 1.1, 2); plainDoor(s, l * 0.5 + 3.2, 0, { c: '#4b4f52' }); }
  }, (s, M, g) => {
    let k = 0, best = 0; M.p.forEach((_, i) => { s.wall(M.p, i); if (s.inL && s.inR && s.l > best) { best = s.l; k = i; } }); s.wall(M.p, k); const [x, z] = s.spot(s.l / 2, 0), court = [x, z, s.f[0], s.f[1], Math.max(M.g, heightAt(x + s.f[0] * 3, z + s.f[1] * 3))]; entry(M, g, { w: 4.4, deep: 3.2, posts: 1, post: 0.22, name: 'POTOMAC HALL', size: 0.55 });
    // The long white porch on the lawn: a tall middle, and open beams on posts to each side.
    const D = entry(M, g, { d: court, w: 5, deep: 3.4, over: 1.6, posts: 1, post: 0.24, thick: 0.7, plants: false }); for (const e of [-1, 1]) { D.put(box(7.2, 0.3, 0.2, e * 7.9, 3.2, 3.1, WHITE), box(7.2, 0.3, 0.2, e * 7.9, 3.2, 0.3, WHITE), box(7.2, 0.4, 3.4, e * 7.9, -0.18, 1.7, '#8f8a80')); for (let i = 0; i < 9; i++) D.put(box(0.12, 0.2, 3.3, e * (4.5 + i * 0.86), 3.42, 1.7, WHITE)); for (let i = 0; i < 3; i++) D.put(box(0.3, 3.1, 0.3, e * (4.8 + i * 3.1), 1.55, 3.05, WHITE)); for (let i = 0; i < 4; i++) bush(['gold', 'round', 'gold', 'low'][i], ...D.at(e * (5.4 + i * 1.8), 4.6), 0.85); }
    units(g, M, [[-12, -32], [-4, -34], [20, 24], [22, 16]], M.e + 2.2);
  });

  // ---------- THE POWER PLANT ----------
  // Two halls of dark bluestone under red tile. The newer one shows white panels and a long band of windows to the parking lot, with stone at both corners. Photos: JMU Energy and Utilities, and its builder.
  const LEDGE = '#dad8d0', ROCK = '#6f7477';
  hall('Power Plant', (s, b, { l, hid, M }) => {
    const top = b.e - M.g, [a, c] = slope(b, s), t0 = a - M.g, t1 = c - M.g, west = !!b.n, out = s.f[0] < -0.9 && west;
    if (Math.abs(t0 - t1) > 0.05) {      // half of a gable: louvers in a white frame over a stone wall
      const y = x => t0 + (t1 - t0) * x / l; if (hid(l / 2, 2)) return; if (west) { s.slab(0, l, -2.5, top - 0.1, 0, 0.1, STONE); if (!hid(l / 2, 1)) { arched(s, l * 0.5, 0.7, 1.6, 1.5); } } else if (!hid(l / 2, 1)) { for (const k of [0.3, 0.72]) arched(s, l * k, 0.9, 1.5, 1.9); }
      s.poly([[0, top - 0.1, 0.06], [l, top - 0.1, 0.06], [l, y(l) - 0.05, 0.06], [0, y(0) - 0.05, 0.06]], [0, 0, 1], '#c8c9c6'); s.slab(0, l, top - 0.2, top + 0.02, 0, 0.16, LEDGE); for (let q = top + 0.3; q < Math.max(t0, t1) - 0.3; q += 0.3) { const k = (q - Math.min(t0, t1)) / Math.abs(t1 - t0) * l; t1 > t0 ? s.slab(k + 0.2, l, q, q + 0.1, 0.06, 0.11, '#9ea19f') : s.slab(0, l - k - 0.2, q, q + 0.1, 0.06, 0.11, '#9ea19f'); } for (const [d, z] of [[0.32, 0.4]]) s.poly([[0, y(0) - d, z], [l, y(l) - d, z], [l, y(l) + 0.06, z], [0, y(0) + 0.06, z]], [0, 0, 1], LEDGE); return;
    }
    s.slab(-0.4, l + 0.4, top - 0.28, top + 0.06, 0, 0.45, LEDGE); s.slab(-0.4, l + 0.4, top - 0.34, top - 0.2, 0.45, 0.58, '#a8654d'); if (hid(l / 2, 2)) return;
    if (west && out) {
      for (const [x0, x1] of [[0, 1.5], [l - 1.5, l]]) s.slab(x0, x1, -2.5, top - 0.3, 0, 0.14, STONE); s.slab(1.5, l - 1.5, top - 1.1, top - 0.28, 0, 0.08, LEDGE); const n = 10, x0 = 1.9, x1 = l - 1.9, y0 = 2.5, y1 = top - 1.15, w = (x1 - x0) / n; s.slab(x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.05, 0, 0.12, '#c9cac7'); for (let i = 0; i < n; i++) { s.pane(x0 + i * w + 0.07, x0 + (i + 1) * w - 0.07, y0 + 0.05, y0 + (y1 - y0) * 0.62, 0.14, GLASS); s.pane(x0 + i * w + 0.07, x0 + (i + 1) * w - 0.07, y0 + (y1 - y0) * 0.66, y1 - 0.03, 0.14, GLASS); } s.slab(1.5, l - 1.5, y0 - 0.28, y0 - 0.1, 0, 0.2, LEDGE); for (let x = 1.5; x < l - 1.5; x += 1.75) s.slab(x - 0.02, x + 0.02, 0, y0 - 0.3, 0, 0.03, '#aaaba6'); for (const x of [1.5, l - 1.5]) pipe(s, x, 0, top - 0.3, '#a8654d');
    } else if (l > 8) { const k = Math.max(2, Math.round(l / 4.4)); s.slab(0, l, -2.5, top - 0.3, 0, 0.05, b.n ? STONE : STONE); for (let i = 0; i < k; i++) { const x = (i + 0.5) * l / k; if (!hid(x, 1.5)) arched(s, x, 1.0, 1.5, 2.0); } }
  }, (s, M, g) => {
    const D = door(M.d, g); D.put(box(2.6, 2.7, 0.2, 0, 1.3, 0.08, WHITE), ...[-0.55, 0.55].map(x => box(0.95, 2.1, 0.26, x, 1.1, 0.08, GLASS)), box(3.6, 0.5, 1.6, 0, 3.0, 0.85, '#d5d6d2'), box(3.4, 0.3, 2, 0, -0.14, 1, CONCRETE)); for (const e of [-3.2, 3.4]) D.put(cyl(0.09, 0.09, 1.1, e, 0.5, 2.6, '#e0b92e', 10)), D.post(e, 2.6, 0.15, 1.1);
    for (let i = 0; i < 2; i++) { D.put(box(2.1, 1.5, 1.5, -12.5 + i * 2.6, 0.75, 1.9, '#2f5d48'), box(2.2, 0.1, 1.6, -12.5 + i * 2.6, 1.55, 1.9, '#26463a')); D.post(-12.5 + i * 2.6, 1.9, 1.1, 1.5); }
    // Steel flues, a tank and pipes on the far side, and the walled yard of transformers next door.
    const F = (x, z) => heightAt(x, z); for (const [x, z, r, h] of [[-440, -258.6, 0.35, 5], [-438.6, -258.6, 0.35, 5]]) g.push(cyl(r, r, h, x, F(x, z) + h / 2, z, '#a9adab', 14)); { const y = F(-437, -261); g.push(cyl(0.9, 0.9, 3, 0, 0, 0, '#b9bdbb', 18).rotateZ(Math.PI / 2).translate(-437, y + 1.5, -261), box(0.3, 0.9, 1.4, -438, y + 0.4, -261, CONCRETE), box(0.3, 0.9, 1.4, -436, y + 0.4, -261, CONCRETE)); W.round.push({ x: -437, z: -261, r: 1.5, h: 2.5 }); }
    const A = [-410, -264], B = [-386, -269], C = [-383.5, -249]; for (const [p, q] of [[A, B], [B, C]]) { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.4), a = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), w = Math.hypot(q[0] - p[0], q[1] - p[1]) / n; for (let i = 0; i < n; i++) { const x = p[0] + (q[0] - p[0]) * (i + 0.5) / n, z = p[1] + (q[1] - p[1]) * (i + 0.5) / n, y = F(x, z); g.push(box(w + 0.02, 3.4, 0.3, 0, 0, 0, '#c4bda9').rotateY(a).translate(x, y + 0.9, z), box(w + 0.06, 0.16, 0.42, 0, 0, 0, '#ddd7c6').rotateY(a).translate(x, y + 2.66, z)); W.round.push({ x, z, r: 1.0, h: 3 }); } }
    for (const [x, z] of [[-404, -259.5], [-397, -260.5], [-390, -261.5]]) { const y = F(x, z); g.push(box(2.6, 2.2, 1.9, x, y + 1.3, z, '#7d8a80'), box(3.2, 0.4, 2.5, x, y + 0.1, z, CONCRETE), ...[-0.8, 0, 0.8].map(k => cyl(0.1, 0.16, 0.8, x + k, y + 2.8, z, '#8a5a44', 10)), ...[-1, -0.5, 0, 0.5, 1].map(k => box(0.1, 1.6, 0.5, x + k, y + 1.2, z + 1.15, '#6c786e'))); W.round.push({ x, z, r: 1.6, h: 3 }); }
  });

  // ---------- EAST CAMPUS POWER PLANT ----------
  // Grey concrete blocks of different heights beside Driver Drive, a tall pale stack with silos at its foot, and a row of cooling towers. Photos: The Breeze, and from above.
  hall('East Campus Power Plant', (s, b, { l, top, hid }) => {
    if (l < 1) return; cap(s, top + 0.8, 0.5, 0.16, top > 11 ? '#a98e72' : '#dfe0dc'); if (hid(l / 2, top - 1)) return; const tall = top > 11, towers = top > 3 && top < 3.8 && b.w === 'metal';
    for (let y = 3.1; y < top; y += 3.1) s.slab(0, l, y - 0.03, y + 0.03, 0, 0.03, '#8f9291'); for (let x = 4.5; x < l - 1; x += 4.5) s.slab(x - 0.03, x + 0.03, 0, top, 0, 0.03, '#8f9291');
    if (towers) { for (let x = 0.5; x < l - 0.4; x += 0.75) s.slab(x, x + 0.5, 0.4, top - 0.2, 0, 0.08, '#7f8688'); return; } s.slab(0, l, -2, 0.5, 0, 0.1, '#8c8d89');
    if (l > 12 && !hid(l * 0.3, 2)) { const w = 4.2, x = l * 0.3; s.slab(x - w / 2 - 0.15, x + w / 2 + 0.15, 0, 4.35, 0, 0.1, '#6d7274'); for (let y = 0.1; y < 4.1; y += 0.45) s.slab(x - w / 2, x + w / 2, y, y + 0.38, 0.1, 0.15, '#a7acab'); plainDoor(s, x + w / 2 + 1.5, 0); }
    if (l > 9) for (let x = l * 0.58; x < l - 2.4; x += 4.6) { const y = Math.max(1.2, top - 3.2); if (hid(x, y)) continue; s.slab(x - 1.3, x + 1.3, y, y + 1.7, 0, 0.1, '#6d7274'); if (tall) for (let q = y + 0.1; q < y + 1.6; q += 0.28) s.slab(x - 1.2, x + 1.2, q, q + 0.14, 0.1, 0.18, '#989da0'); else for (const c of [-1, 1]) s.pane(x + c * 0.6 - 0.54, x + c * 0.6 + 0.54, y + 0.1, y + 1.6, 0.12, GLASS); }
    if (tall && l > 20) { pipe(s, 1.2, 0, top - 0.4, '#9fa3a1'); s.slab(l - 2.6, l - 0.6, 0, top + 2.4, 0.02, 1.6, '#a7aaa7'); }
  }, (s, M, g, all) => {
    entry(M, g, { w: 2.2, deep: 1.8, over: 0.8, roof: '#7f8486', plants: false }); const at = (a, b) => [411.7 + a * 0.642 - b * 0.767, 242 + a * 0.767 + b * 0.642], ring = (x, z, y, r, h, c) => cyl(r, r, h, x, y + h / 2, z, c, 22);
    { const [x, z] = at(41, 56.5), y = M.g - 0.5; g.push(ring(x, z, y, 1.25, 31, '#c9c4b4'), ring(x, z, y + 27.5, 1.45, 1.4, '#8d8a80'), ring(x, z, y + 15, 1.4, 0.35, '#8d8a80'), ring(x, z, y, 1.9, 1.2, CONCRETE)); for (const [a, b, r, h] of [[44.5, 57, 1.3, 11], [47.8, 57, 1.3, 11], [51, 56.6, 1.0, 8.5]]) { const [p, q] = at(a, b); g.push(ring(p, q, y, r, h, '#d5d2c6'), cyl(0.3, r, 0.9, p, y + h + 0.45, q, '#bdb9ab', 22), ring(p, q, y + h * 0.5, r + 0.05, 0.14, '#9a978b')); W.round.push({ x: p, z: q, r: r + 0.3, h: 9 }); } W.round.push({ x, z, r: 2, h: 20 }); }
    const T = all.find(b => b.e - b.g > 3 && b.e - b.g < 3.8 && b.w === 'metal'); if (T) for (let i = 0; i < 6; i++) { const [x, z] = at(41.2 + i * 5, 4.7); g.push(cyl(1.9, 1.75, 1.3, x, T.e + 1.2, z, '#c4c9ca', 22), cyl(1.62, 1.62, 0.06, x, T.e + 1.83, z, '#33383a', 22), ...[0, 1, 2].map(k => box(3.1, 0.06, 0.24, 0, 0, 0, '#8e9496').rotateY(k * Math.PI / 3).translate(x, T.e + 1.9, z))); }
    for (const b of all) if (b.e - b.g > 8 && b.e - b.g < 11) units(g, b, [[0, 0], [5, 6], [-6, -5]], b.e);
  });

  // ---------- THE ARBORETUM'S VISITOR CENTER ----------
  // The Frances Plecker Education Center: dark wood and big dark windows between piers of fieldstone, under low wide roofs. Brick paving, a timber pergola and iron rails in front of it.
  const EAVE = '#3b2a22';
  hall('Edith J. Carrier Arboretum Visitor Center', (s, b, { l, top, hid }) => {
    if (l < 0.8) return; s.slab(-0.7, l + 0.7, top - 0.34, top + 0.04, 0, 0.95, EAVE); if (hid(l / 2, 1)) return; s.slab(0, l, -2, 0.95, 0, 0.18, STONE); s.slab(0, l, 0.95, 1.05, 0, 0.26, '#a8a295');
    for (const x of l > 5 ? [0.45, l - 0.45] : [0.4]) { s.slab(x - 0.5, x + 0.5, -2, top - 0.3, 0, 0.36, STONE); } if (l > 5) { const n = Math.max(2, Math.round((l - 2.4) / 1.5)), w = (l - 2.4) / n; for (let i = 0; i < n; i++) { if (l > 12 && i % 3 === 2) continue; s.slab(1.2 + i * w + 0.04, 1.2 + (i + 1) * w - 0.04, 1.05, top - 0.42, 0, 0.09, EAVE); s.pane(1.2 + i * w + 0.13, 1.2 + (i + 1) * w - 0.13, 1.14, top - 0.52, 0.11, GLASS); } } else if (l > 2.4) { s.slab(1.1, l - 0.3, 1.05, top - 0.42, 0, 0.09, EAVE); s.pane(1.2, l - 0.4, 1.14, top - 0.52, 0.11, GLASS); }
  }, (s, M, g) => {
    const D = door(M.d, g), low = heightAt(...D.at(0, 8)) - M.d[4]; D.put(box(2.5, 2.6, 0.34, 0, 1.3, 0.12, EAVE), ...[-0.55, 0.55].map(x => box(0.92, 2.2, 0.38, x, 1.15, 0.13, GLASS)), box(6.4, 0.24, 2.6, 0, top1(M) - 0.3, 1.2, EAVE), box(11, 0.5, 5.2, 0, -0.24, 2.5, '#a9714f')); for (const x of [-2.9, 2.9]) D.put(box(0.7, top1(M) - 0.3, 0.7, x, (top1(M) - 0.3) / 2, 2.1, STONE)), D.post(x, 2.1, 0.5, 3);
    D.add(board(['Frances Plecker Education Center'], 5.2, 0.5, '#f2ead6', EAVE), 0, top1(M) - 0.02, 2.56);
    // pergola
    for (const x of [-9.6, -6.4]) for (const z of [0.6, 4.4]) { D.put(box(0.26, 2.9, 0.26, x, 1.3, z, '#9b6a3f')); D.post(x, z, 0.25, 3); } for (const z of [0.6, 4.4]) D.put(box(4.4, 0.26, 0.14, -8, 2.72, z, '#9b6a3f')); for (let i = 0; i < 7; i++) D.put(box(0.1, 0.2, 5.0, -9.8 + i * 0.6, 2.94, 2.5, '#9b6a3f'));
    for (const e of [-1, 1]) { D.put(box(0.05, 0.05, 4.8, e * 5.4, 1.0, 2.6, IRON)); for (let i = 0; i < 12; i++) D.put(box(0.03, 0.95, 0.03, e * 5.4, 0.5, 0.3 + i * 0.42, IRON)); } for (const [x, z, k] of [[4.4, 1, 'round'], [-4.4, 1, 'low'], [6.6, 3, 'gold'], [6.9, 5, 'juniper']]) bush(k, ...D.at(x, z), 0.9);
  });
  function top1(M) { return M.e - M.d[4]; }

  // ---------- LEEOLOU ALUMNI CENTER ----------
  // White metal panels and dark strip windows, a round room with the welcome banner, and a deep canopy on a tall white fin.
  hall('Leeolou Alumni Center', (s, b, { l, top, hid, M }) => {
    if (l < 1) return; cap(s, top + 0.8, 0.7, 0.3, '#dcdedb'); if (hid(l / 2, 2)) return; s.slab(0, l, -2, 0.4, 0, 0.12, '#a9aaa5'); for (const y of [1.5, 3.1, 4.7, 6.3, 7.9]) s.slab(0, l, y - 0.02, y + 0.02, 0, 0.025, '#a6aaa9'); const front = facing(s, M.d) > 0.9, east = s.f[0] > 0.9;
    if (l > 40) { for (const t of [0.2, 0.8]) glazed(s, l * t - 2.9, l * t + 2.9, 0.5, top - 1, 4, 4, DARK, 0.14); const x = l * 0.5; glazed(s, x - 2.2, x + 2.2, 0.3, 3.1, 4, 1, DARK, 0.2); s.slab(x - 4, x + 4, 3.3, 3.7, 0, 2.6, '#e2e3df'); for (const e of [-3.6, 3.6]) s.slab(x + e - 0.14, x + e + 0.14, 0, 3.3, 2.2, 2.5, '#e2e3df'); }
  }, (s, M, g) => {
    entry(M, g, { w: 4.4, h: 3.1, deep: 4.4, over: 1.6, posts: 1, post: 0.24, roof: '#e2e3df', thick: 0.8, name: null }); const D = door(M.d, g), H = 7.2; D.add(board(['LEEOLOU ALUMNI CENTER'], 6.6, 0.55, '#2b2d30', '#e2e3df'), 0, 3.76, 4.57); D.put(box(1.1, 6.6, 4.8, 4.6, 3.3, 2.4, '#dfe1de')); D.post(4.6, 1, 0.8, 6); D.post(4.6, 3, 0.8, 6);
    D.put(cyl(3.5, 3.5, H, -7.2, H / 2 - 0.1, 1.2, '#dfe1de', 32), cyl(3.62, 3.62, 0.3, -7.2, H, 1.2, '#c9ccca', 32)); for (const y of [1.5, 3.1, 4.7]) D.put(cyl(3.52, 3.52, 0.04, -7.2, y, 1.2, '#a6aaa9', 32)); for (const z of [0, 1.5, 3]) D.post(-7.2, z * 0.6, 3.5, 7);
    { const c = new THREE.CylinderGeometry(3.56, 3.56, 1.5, 24, 1, true, -0.62, 1.24), m = board(['WELCOME TO THE', 'ALUMNI CENTER'], 4.4, 1.5, '#ffffff', '#450084'); m.geometry.dispose(); m.geometry = c; D.add(m, -7.2, 5.7, 1.2); }
  });

  // ---------- BALLARD DECK'S STAIR TOWER ----------
  // It stands at the corner of East Campus Drive, a floor taller than the deck: white bands, tan panels and square blue windows. The name is on the wall beside it.
  hall('Ballard Parking Deck', null, (s, M, g) => {
    const K = M.k, top = K.y + (K.n - 1) * K.h - M.g, c = M.p.reduce((a, q) => q[0] + q[1] > a[0] + a[1] ? q : a), W1 = 7.4, TAN = '#b09a80'; M.p.forEach((_, i) => {
      s.wall(M.p, i); const at0 = Math.hypot(s.o[0] - c[0], s.o[1] - c[1]) < 0.1, end = s.spot(s.l, 0), at1 = Math.hypot(end[0] - c[0], end[1] - c[1]) < 0.1; if (!at0 && !at1) return; const [x0, x1] = at0 ? [-0.5, W1] : [s.l - W1, s.l + 0.5], H = top + 4.2;
      s.slab(x0, x1, -4, H, 0, 0.5, '#dcdad3'); const w = (x1 - x0) / 4; for (let f = 0; f * K.h < H - 1.5; f++) { const y = f * K.h + 0.7; for (let j = 0; j < 4; j++) { const a = x0 + j * w; s.pane(a + 0.16, a + w - 0.16, y, y + 1.9, 0.52, (j + f) % 2 ? TAN : '#c9c7bf'); if (j === 1 || j === 2) { s.slab(a + 0.3, a + w - 0.3, y + 0.16, y + 1.74, 0.52, 0.56, PALE); s.pane(a + 0.38, a + w - 0.38, y + 0.24, y + 1.66, 0.575, GLASS); } } } s.slab(x0 - 0.1, x1 + 0.1, H, H + 0.3, -0.4, 0.66, '#eceae4');
      const [bx, bz] = s.spot((x0 + x1) / 2, -0.15), a = Math.atan2(s.f[0], s.f[1]); g.push(box(x1 - x0, 4.2, 0.3, 0, top + 2.1, 0, '#cfcdc6').rotateY(a).translate(bx, M.g, bz));
      if (s.f[1] > 0.7) { const o = board(['BALLARD DECK'], 9, 1.0, '#3a1f6b', '#c6c5bf'), [px, pz] = s.spot(at0 ? W1 + 7 : s.l - W1 - 7, 0.42); o.rotation.y = a; o.position.set(px, M.g + top + 0.52, pz); group.add(o); }
    });
  });

  // ---------- THE BALLPARKS ----------
  // Eagle Field (baseball) and Bank of the James Field (softball): brick below, and a pale press box with a ribbon of windows under a wide flat roof.
  for (const [name, sign] of [['Eagle Field', 'EAGLE FIELD'], ['Bank of the James Field', 'BANK OF THE JAMES FIELD']]) hall(name, (s, b, { l, top, M }) => {
    const play = s.f[0] > 0.6; s.slab(-0.02, l + 0.02, top - 3.3, top + 0.1, 0, 0.18, '#d8d2c2'); s.slab(-0.9, l + 0.9, top + 0.1, top + 0.82, 0, play ? 2.0 : 0.9, '#e9e6dc'); s.slab(0, l, top - 3.55, top - 3.3, 0, 0.3, '#b8ae99');
    if (l > 12) { s.slab(1, l - 1, top - 2.5, top - 0.6, 0.18, 0.24, DARK); const n = Math.round((l - 2) / 1.6), w = (l - 2) / n; for (let i = 0; i < n; i++) s.pane(1 + i * w + 0.06, 1 + (i + 1) * w - 0.06, top - 2.42, top - 0.68, 0.26, GLASS); for (const x of [0.5, l / 2, l - 0.5]) s.slab(x - 0.5, x + 0.5, -1.5, top + 0.1, 0, 0.42, WARM); if (!play) { for (const x of [l * 0.2, l * 0.72]) plainDoor(s, x, 0, { w: 1.7, c: '#3d3358' }); for (const x of [l * 0.36, l * 0.58]) { s.slab(x - 1.5, x + 1.5, 1.0, 2.5, 0, 0.1, DARK); s.slab(x - 1.7, x + 1.7, 0.85, 1.0, 0, 0.45, '#c9c3b2'); } } }
  }, (s, M, g) => { M.p.forEach((_, i) => { s.wall(M.p, i); if (s.l < 12) return; const o = board([sign], Math.min(s.l * 0.55, 11), 0.66, '#ffffff', '#450084'), out = s.f[0] > 0.6 ? 2.04 : 0.94, [x, z] = s.spot(s.l / 2, out); o.rotation.y = Math.atan2(s.f[0], s.f[1]); o.position.set(x, M.e + 0.46, z); group.add(o); }); });
  // Sentara Park, for soccer, lacrosse and track: tan block, green metal roofs, a gate of dark timber, and a little lookout on top of the stand.
  const GREEN = '#2f4f43', BEAM = '#3a332c', BLOCK = '#b59d78';
  hall('Sentara Park', (s, b, { l, top, M }) => {
    if (b !== M) { if (Math.abs(slope(b, s)[0] - slope(b, s)[1]) < 0.05) s.slab(-0.6, l + 0.6, top - 0.16, top + 0.05, 0, 0.6, GREEN); s.slab(0, l, -8, 1.0, 0, 0.12, '#8f8268'); s.slab(0, l, 1.0, 1.1, 0, 0.18, '#d2c6ab'); const down = heightAt(...s.spot(l / 2, 1)) < M.g - 0.8; if (l > 12) { for (let x = 2.4; x < l - 1.5; x += 4.2) sash(s, x, 1.35, 1.5, 1.35, { frame: GREEN, across: 2 }); } else if (l > 3) down ? sash(s, l / 2, 1.35, 1.2, 1.2, { frame: GREEN }) : plainDoor(s, l / 2, 0, { w: 1.2, c: GREEN }); return; }
    s.slab(-0.05, l + 0.05, top + 0.55, top + 0.82, 0, 0.2, '#d9d2bf'); s.slab(0, l, 3.3, 3.5, 0, 0.1, '#d2c6ab'); s.slab(0, l, -1.5, 0.9, 0, 0.14, '#8f8268'); if (l < 20) return; const n = Math.round(l / 7.6); for (let i = 0; i <= n; i++) s.slab(i * l / n - 0.45, i * l / n + 0.45, -1.5, top + 0.3, 0, 0.3, BLOCK);
    if (s.f[0] < 0) for (let i = 0; i < n; i++) { const x = (i + 0.5) * l / n; if (i % 3 === 1) { s.slab(x - 1.8, x + 1.8, 1.0, 2.7, 0, 0.08, GREEN); for (let y = 1.1; y < 2.6; y += 0.22) s.slab(x - 1.7, x + 1.7, y, y + 0.16, 0.08, 0.13, '#47705d'); s.slab(x - 2, x + 2, 0.85, 1.0, 0, 0.5, '#d2c6ab'); } else plainDoor(s, x, 0, { c: GREEN }); s.slab(x - 0.5, x + 0.5, 3.9, 6.0, 0.02, 0.06, i % 2 ? '#450084' : '#cbb677'); }
  }, (s, M, g, all) => {
    const long = M.p.map((_, i) => { s.wall(M.p, i); return [i, s.l, s.f[0]]; }).filter(q => q[1] > 20 && q[2] < 0)[0]; s.wall(M.p, long[0]); const a = Math.atan2(s.f[0], s.f[1]), put = (x, z, ...q) => { const [px, pz] = s.spot(x, z); for (const o of q) g.push(o.rotateY(a).translate(px, M.g, pz)); }, T = M.e - M.g;
    { const x = s.l / 2, z = -5.5; for (const [i, j] of [[-3, -1.8], [3, -1.8], [-3, 1.8], [3, 1.8], [0, -1.8], [0, 1.8]]) put(x, z, box(0.26, 3.6, 0.26, i, T + 1.8, j, BEAM)); for (const j of [-1.8, 1.8]) put(x, z, box(6.4, 0.9, 0.1, 0, T + 0.5, j, BLOCK), box(6.4, 0.24, 0.24, 0, T + 3.5, j, BEAM)); put(x, z, paint(new THREE.ConeGeometry(5.4, 1.9, 4, 1).rotateY(Math.PI / 4).scale(1.05, 1, 0.66).translate(0, T + 4.5, 0), GREEN)); }
    { const x0 = s.l + 2.4; const at = [x0, 2.2], [px, pz] = s.spot(...at), y = heightAt(px, pz) - M.g; for (const e of [-3.6, 3.6]) { put(...at, box(1.3, 1.4, 1.3, e, y + 0.6, 0, BLOCK), box(0.34, 4.4, 0.34, e, y + 2.6, 0, BEAM)); const q = s.spot(at[0] + e, at[1]); W.round.push({ x: q[0], z: q[1], r: 0.8, h: 4 }); } for (const e of [-1, 1]) { put(...at, box(4.9, 0.2, 3.6, 0, 0, 0, GREEN).rotateZ(-e * 0.42).translate(e * 2.15, y + 5.45, 0), box(4.6, 0.26, 0.26, 0, 0, 0, BEAM).rotateZ(-e * 0.42).translate(e * 2.05, y + 5.2, 1.2)); } put(...at, box(7.6, 0.3, 0.3, 0, y + 4.5, 1.2, BEAM), box(0.24, 1.6, 0.24, 0, y + 5.3, 1.2, BEAM)); const o = board(['SENTARA PARK'], 4.6, 0.8, '#ffffff', '#450084'), q = s.spot(at[0], at[1] + 1.4); o.rotation.y = a; o.position.set(q[0], M.g + y + 3.9, q[1]); group.add(o); }
  });
}
