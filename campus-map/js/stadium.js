// Bridgeforth Stadium up close: stairs, railings, aisles, gates and signs. The decks and buildings themselves come from data/world.json (see massing.py).
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';

const STEEL = '#c3c7cc', BLACK = '#23262b', WHITE = '#eef0ee', PURPLE = '#4a2480', GOLD = '#e0b93a', BRICK = '#8a4a38', STONE = '#c9c3b5', CREAM = '#fff1cc';

// Solid pieces, all in one colour each. The helpers come from props.js, which also draws them.
export function stadiumParts({ paint, box, cyl, bar }) {
  const S = W.stadium, g = [], [ux, uz] = S.axis, turn = Math.atan2(ux, uz), put = (list, x, y, z, yaw) => { for (const p of list) g.push(p.rotateY(yaw).translate(x, y, z)); };
  // Stairs: solid flights with handrails. Local z runs down the flight.
  for (const o of W.porches) if (o.n === 'stairs') {
    const t = o.run / o.risers, low = -o.risers * 0.155 - 0.5, list = [box(o.w, -low, o.d + 0.3, 0, low / 2, o.d / 2 - 0.15, '#aaa69c')];
    for (let i = 0; i < o.risers; i++) { const y = -(i + 1) * 0.155; list.push(box(o.w, y - low, t + 0.01, 0, (y + low) / 2, o.d + (i + 0.5) * t, '#aaa69c'), box(o.w - 0.1, 0.03, t - 0.04, 0, y + 0.005, o.d + (i + 0.5) * t, i % 2 ? '#c6c1b5' : '#b9b4a8')); }
    const top = [o.d, 0], end = [o.d + o.run, -o.risers * 0.155];
    for (const x of o.w > 5 ? [-o.w / 2 + 0.1, 0, o.w / 2 - 0.1] : [-o.w / 2 + 0.08, o.w / 2 - 0.08]) { for (const h of [0.55, 1.0]) list.push(bar([x, h, 0], [x, top[1] + h, top[0]], 0.032, STEEL), bar([x, top[1] + h, top[0]], [x, end[1] + h, end[0]], 0.032, STEEL)); for (let k = 0; k <= 7; k++) { const y = end[1] * k / 7, z = o.d + o.run * k / 7; list.push(bar([x, y - 0.05, z], [x, y + 1, z], 0.028, STEEL)); } }
    put(list, o.x, o.y, o.z, Math.atan2(o.nx, o.nz));
  }
  // Railings along the rows.
  const rail = (a, b, y) => { for (const h of [0.5, 1.0]) g.push(bar([a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.03, STEEL, 4)); const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; g.push(bar([x, y, z], [x, y + 1, z], 0.025, STEEL, 4)); } };
  for (const [q, y] of S.rails) for (let i = 2; i < q.length; i += 2) rail([q[i - 2], q[i - 1]], [q[i], q[i + 1]], y);
  for (const [ax, az, bx, bz, y] of S.landing) rail([ax, az], [bx, bz], y);
  // Aisles: pale strips that climb between the seats.
  for (const [ax, ay, az, bx, by, bz] of S.aisles.map(([a, b, c, d, e, f]) => [a, c, b, d, f, e])) { const l = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az), tilt = Math.atan2(by - ay, l), n = Math.round(l / 1.1); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; g.push(box(1.15, 0.16, l / n * 0.98, 0, 0, 0, k % 2 ? '#cfccc6' : '#bdbab4').rotateY(yaw).translate(ax + (bx - ax) * t, ay + (by - ay) * t + 0.10 + 0 * tilt, az + (bz - az) * t)); } }
  // Gates: brick posts, a beam to carry the sign, and iron leaves standing open.
  for (const [, posts] of S.gates) {
    const y = Math.max(...posts.map(p => heightAt(...p))), first = posts[0], last = posts[posts.length - 1], len = Math.hypot(last[0] - first[0], last[1] - first[1]), yaw = Math.atan2(last[1] - first[1], first[0] - last[0]);      // local +z faces the visitor
    for (const [x, z] of posts) put([box(0.85, 4.4, 0.85, 0, 1.2, 0, BRICK), box(1.05, 0.25, 1.05, 0, 3.5, 0, STONE), box(1.0, 0.5, 1.0, 0, 0.1, 0, STONE), cyl(0.05, 0.05, 0.4, 0, 3.8, 0, BLACK), cyl(0.22, 0.16, 0.34, 0, 4.1, 0, CREAM, 8)], x, y, z, yaw);
    put([box(len + 0.5, 0.16, 0.2, 0, 3.0, 0, BLACK), box(len + 0.5, 0.12, 0.16, 0, 2.62, 0, BLACK), ...(posts.length > 3 ? [-1.7, 1.7] : [-1.1, 1.1]).map(x => box(0.12, 2.4, 0.12, x, 4.2, -0.04, BLACK))], (first[0] + last[0]) / 2, y, (first[1] + last[1]) / 2, yaw);
    for (let i = 1; i < posts.length; i++) for (const [p, s] of [[posts[i - 1], -1], [posts[i], 1]]) { const leaf = []; for (const h of [0.2, 1.2, 2.2]) leaf.push(box(1.05, 0.05, 0.05, s * 0.53, h, 0, BLACK)); for (let k = 0; k < 8; k++) leaf.push(box(0.03, 2.1, 0.03, s * (0.05 + k * 0.14), 1.2, 0, BLACK)); put(leaf.map(q => q.rotateY(-s * 1.35).translate(s * 0.46, 0, 0.1)), p[0], y, p[1], yaw); }
  }
  // Ticket booth, and food counters along the concourse.
  { const [x, z] = S.booth, y = heightAt(x, z); put([box(4.4, 3, 2.8, 0, 1.3, 0, BRICK), box(5.2, 0.22, 3.8, 0, 2.95, 0.2, PURPLE), ...[-1.2, 0, 1.2].map(a => box(0.85, 1.0, 0.1, a, 1.75, 1.4, '#2f4450')), box(3.8, 0.1, 0.5, 0, 1.18, 1.55, STONE)], x, y, z, turn); }
  for (const [x, z, yaw, y] of S.kiosks) put([box(5, 1.05, 0.7, 0, 0.52, 0.35, '#8d8a84'), box(5.2, 0.07, 0.95, 0, 1.08, 0.4, STONE), box(4.7, 1.35, 0.06, 0, 1.85, 0.05, '#2b2f36'), ...[...Array(8).keys()].map(k => box(0.66, 0.06, 1.3, -2.31 + k * 0.66, 2.72, 0.62, k % 2 ? GOLD : PURPLE).rotateX(0)), box(5, 0.1, 0.16, 0, 2.62, 0.12, CREAM)], x, y, z, yaw);
  // Plecker's curved front: white piers and a band above them, with a canopy over the doors.
  const c = S.columns; c.forEach(([x, z, yaw], i) => { put([box(0.55, 5.6, 0.5, 0, 2.6, 0, WHITE)], x, S.base, z, yaw); const n = c[i + 1]; if (n) { const l = Math.hypot(n[0] - x, n[1] - z); if (l < 6) put([box(l + 0.3, 0.7, 0.42, 0, 5.15, 0, WHITE)], (x + n[0]) / 2, S.base, (z + n[1]) / 2, Math.atan2(-(n[1] - z), n[0] - x)); } });
  put([box(9, 0.35, 3.6, 0, 3.5, 1.5, WHITE), ...[-3.9, 3.9].map(x => cyl(0.24, 0.24, 3.8, x, 1.6, 2.9, STEEL, 14)), ...[-1.6, 0, 1.6].map(x => box(1.5, 2.6, 0.18, x, 1.2, -0.1, '#2c3f4b')), ...[-2.4, -0.8, 0.8, 2.4].map(x => box(0.1, 2.7, 0.26, x, 1.25, -0.1, WHITE)), ...[-0.12, 0.12].map(x => box(0.05, 0.7, 0.3, x, 1.1, 0, GOLD))], S.door[0], S.base, S.door[1], turn);
  // The press box: a long band of windows looking down on the field, and purple below it.
  { const [ax, az, bx, bz, y] = S.press, l = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2; put([box(0.3, 2.3, l - 5, 0, 9.0, 0, '#2c3f4b'), box(0.36, 0.3, l - 4.4, 0, 10.3, 0, WHITE), box(0.36, 0.3, l - 4.4, 0, 7.7, 0, WHITE), box(0.34, 1.3, l - 1, 0, 6.3, 0, PURPLE), box(1.6, 0.35, l + 1, 0, 12.7, 0, STONE), ...[...Array(24).keys()].map(k => box(0.4, 2.4, 0.14, 0, 9.0, (k / 23 - 0.5) * (l - 5), WHITE))], mx, y, mz, yaw); }
  // Field lights on the roof of the press box.
  for (const [x, z, y] of S.lights) { const list = []; for (const r of [0, 1]) { list.push(box(0.1, 0.1, 18, 0, 1.6 + r * 1.1, 0, STEEL)); for (let k = 0; k < 14; k++) list.push(box(0.3, 0.62, 0.72, 0.18, 1.6 + r * 1.1, -8.45 + k * 1.3, CREAM)); } for (const k of [-7, -2.3, 2.3, 7]) list.push(bar([-0.1, 0, k], [-0.1, 3.0, k], 0.07, STEEL)); put(list, x, y, z, turn); }
  return g;
}

// Signs over the gates and on the stair tower. White on JMU purple: a contrast of 13 to 1.
export function stadiumSigns() {
  const S = W.stadium, group = new THREE.Group(), [ux, uz] = S.axis, turn = Math.atan2(ux, uz);
  const sign = (lines, w, h, x, y, z, face = turn) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const k = c.getContext('2d'); k.fillStyle = '#450084'; k.fillRect(0, 0, c.width, c.height); k.strokeStyle = '#e0b93a'; k.lineWidth = 14; k.strokeRect(14, 14, c.width - 28, c.height - 28); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle';
    let size = c.height / lines.length * 0.72; const set = () => { k.font = `700 ${size}px "Atkinson Hyperlegible", system-ui, sans-serif`; }; set(); while (Math.max(...lines.map(t => k.measureText(t).width)) > c.width - 90) { size *= 0.94; set(); } lines.forEach((t, i) => k.fillText(t, c.width / 2, c.height * (0.5 + (i - (lines.length - 1) / 2) * 0.86 / lines.length) + size * 0.04));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: t }, { fLight: 'outgoingLight+=diffuseColor.rgb*(.12+.5*uNight);' })); m.position.set(x, y, z); m.rotation.y = face; group.add(m);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.1), toon({ color: '#2b0a52' })); back.position.set(x - Math.sin(face) * 0.07, y, z - Math.cos(face) * 0.07); back.rotation.y = face; back.castShadow = true; group.add(back);
  };
  for (const [name, posts] of S.gates) { const n = posts.length, y = Math.max(...posts.map(p => heightAt(...p))), x = posts.reduce((s, p) => s + p[0], 0) / n, z = posts.reduce((s, p) => s + p[1], 0) / n; const face = Math.atan2(posts[n - 1][1] - posts[0][1], posts[0][0] - posts[n - 1][0]); sign([name], n > 3 ? 4.6 : 2.9, n > 3 ? 1.15 : 0.8, x + Math.sin(face) * 0.12, y + (n > 3 ? 5.0 : 4.75), z + Math.cos(face) * 0.12, face); }
  sign(['BRIDGEFORTH', 'STADIUM'], 5.8, 2.6, S.tower[0] + ux * 0.14, S.tower[2] - 2.6, S.tower[1] + uz * 0.14); return group;
}
