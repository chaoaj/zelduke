// Everything that stands on the grounds: lamps, benches, bike racks, goals, nets, fences, steps, floodlights, solar panels and so on.
// Where they go is worked out by tools/build_world.py. Most of each kind is one shape, drawn many times.
import * as THREE from 'three';
import { later } from './regions.js';
import { toon } from './materials.js';
import { W, X0, X1, Z0, Z1, heightAt, porchAt } from './world.js';
import { L } from './land.js';
import { spray } from './marks.js';
import { mergeGeometries } from './merge.js';
import { stadiumParts, stadiumSigns } from './stadium.js';
import { makeUrec } from './urec.js';
import { makeOverpass } from './overpass.js';
import { makeCommons } from './commons.js';
import { makeDhall } from './dhall.js';
import { makeHolland } from './holland.js';
import { makeVillage } from './village.js';
import { makeSand } from './sand.js';
import { makeDecks } from './decks.js';
import { makeUnderpass } from './underpass.js';
import { makeLandBridge } from './landbridge.js';
import { makeKingSteps } from './kingsteps.js';
import { makeCarrier } from './carrier.js';
import { makeCastle } from './castle.js';
import { makeGrounds } from './grounds.js';
import { makeLakeHalls } from './lakehalls.js';
import { makeFacades } from './facades.js';
import { makeCubes } from './cubes.js';
import { makeWestside } from './westside.js';
import { keepNear } from './far.js';
import { makeHoods } from './hoods.js';
import { makeCourtyard } from './courtyard.js';
import { makeLakeside } from './lake.js';
import { makeArbor } from './arbor.js';
import { makeCourse, solids } from './course.js';
import { makeQuad } from './quad.js';

const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), cyl = (r0, r1, h, x, y, z, c, n = 6) => paint(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z), c);
// A straight bar between two points.
const bar = (a, b, r, c, n = 5) => { const v = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)), l = v.length(), g = new THREE.CylinderGeometry(r, r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); return paint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c); };
const STEEL = '#8b9096', BLACK = '#23262b', WHITE = '#eef0ee', WOOD = '#8a6440', PURPLE = '#4a2480', GOLD = '#e0b93a';

const SHAPES = {                                              // each one stands at (0, 0, 0) and faces +z
  lamp: () => [cyl(0.05, 0.08, 3.7, 0, 1.85, 0, BLACK, 7), cyl(0.12, 0.16, 0.35, 0, 0.17, 0, BLACK, 7), cyl(0.19, 0.12, 0.42, 0, 3.92, 0, '#fff1cc', 7), cyl(0.03, 0.24, 0.2, 0, 4.23, 0, BLACK, 7)],
  tall: () => [cyl(0.3, 0.32, 0.5, 0, 0.2, 0, '#b5afa2', 14), box(0.14, 5.7, 0.14, 0, 3.2, 0, '#3a322c'), box(0.09, 0.09, 0.6, 0, 5.95, 0.3, '#3a322c'), box(0.42, 0.2, 0.62, 0, 5.98, 0.72, '#3a322c'), box(0.34, 0.03, 0.52, 0, 5.87, 0.72, '#fff1cc')],
  callbox: () => [box(0.42, 0.12, 0.42, 0, 0.05, 0, '#b5afa2'), box(0.3, 2.5, 0.26, 0, 1.3, 0, '#2c2a2b'), box(0.24, 0.62, 0.03, 0, 1.4, 0.135, '#e9ece8'), box(0.16, 0.16, 0.04, 0, 1.28, 0.15, '#b3261e'), cyl(0.1, 0.13, 0.24, 0, 2.67, 0, '#3f8cff', 12), cyl(0.03, 0.13, 0.06, 0, 2.82, 0, '#2c2a2b', 12)],
  bin: () => [cyl(0.3, 0.27, 0.86, 0, 0.44, 0, '#4a2480', 14), cyl(0.33, 0.33, 0.08, 0, 0.9, 0, BLACK, 14), cyl(0.13, 0.13, 0.02, 0, 0.95, 0, '#0c0d0f', 12)],
  bench: () => [...[-0.18, -0.02, 0.14].map(z => box(1.8, 0.05, 0.13, 0, 0.46, z, WOOD)), ...[0.62, 0.8].map(y => box(1.8, 0.13, 0.04, 0, y, -0.26, WOOD)), ...[-0.75, 0.75].flatMap(x => [box(0.06, 0.46, 0.42, x, 0.23, -0.02, BLACK), box(0.06, 0.46, 0.05, x, 0.68, -0.29, BLACK)])],
  rack: () => [-0.9, -0.3, 0.3, 0.9].flatMap(x => [bar([x, 0, -0.35], [x, 0.78, -0.35], 0.03, STEEL), bar([x, 0, 0.35], [x, 0.78, 0.35], 0.03, STEEL), bar([x, 0.78, -0.37], [x, 0.78, 0.37], 0.03, STEEL)]),
  shelter: () => [box(4.4, 0.12, 1.9, 0, 2.55, 0, '#4a6076'), ...[-2, 2].flatMap(x => [-0.8, 0.8].map(z => box(0.09, 2.5, 0.09, x, 1.25, z, WHITE))), box(4, 1.9, 0.05, 0, 1.3, -0.82, '#a9c3cf'), box(0.05, 1.9, 1.3, -2, 1.3, -0.1, '#a9c3cf'), box(3, 0.06, 0.4, 0, 0.5, -0.5, STEEL), box(0.08, 2.4, 0.08, 3, 1.2, 0.8, STEEL), box(0.06, 0.55, 0.45, 3, 2.5, 0.8, PURPLE)],
  pole: () => [cyl(0.12, 0.18, 10.5, 0, 5.25, 0, '#6a5442', 7), box(2.4, 0.13, 0.13, 0, 9.7, 0.1, '#6a5442'), ...[-1, 0, 1].map(x => cyl(0.05, 0.07, 0.2, x, 9.87, 0.1, '#5d6b70'))],
  flood: () => [cyl(0.14, 0.32, 18, 0, 9, 0, STEEL, 8), ...[0, 1].flatMap(j => [box(3.6, 0.1, 0.1, 0, 17.2 + j, 0.15, STEEL), ...[-1.4, -0.7, 0, 0.7, 1.4].map(x => box(0.5, 0.42, 0.25, x, 17.2 + j, 0.32, '#fff6dd'))])],
  uprights: () => [cyl(0.13, 0.15, 3.05, 0, 1.52, -1.8, GOLD, 8), bar([0, 3.05, -1.8], [0, 3.05, 0], 0.1, GOLD), bar([-2.82, 3.05, 0], [2.82, 3.05, 0], 0.08, GOLD), ...[-2.82, 2.82].map(x => bar([x, 3.05, 0], [x, 12, 0], 0.06, GOLD)), cyl(0.3, 0.3, 1.8, 0, 0.9, -1.8, PURPLE, 10)],
  goal: () => frame(7.32, 2.44, 2, 0.06), hockey: () => frame(3.66, 2.14, 1.2, 0.04),
  hoop: () => [cyl(0.07, 0.09, 3.1, 0, 1.55, -0.6, STEEL), bar([0, 3, -0.6], [0, 3.25, 0.5], 0.05, STEEL), box(1.8, 1.05, 0.04, 0, 3.45, 0.55, WHITE), box(0.6, 0.45, 0.05, 0, 3.27, 0.56, '#c9502d'), paint(new THREE.TorusGeometry(0.23, 0.018, 6, 16).rotateX(Math.PI / 2).translate(0, 3.05, 0.82), '#c9502d')],
  flag: () => [cyl(0.05, 0.09, 11, 0, 5.5, 0, '#c9ccd0', 8), paint(new THREE.SphereGeometry(0.13, 8, 6).translate(0, 11.05, 0), GOLD), cyl(0.7, 0.8, 0.3, 0, 0.1, 0, '#a9a498', 12)],
};
function frame(w, h, d, r) { const a = w / 2; return [bar([-a, 0, 0], [-a, h, 0], r, WHITE), bar([a, 0, 0], [a, h, 0], r, WHITE), bar([-a, h, 0], [a, h, 0], r, WHITE), ...[-a, a].flatMap(x => [bar([x, h, 0], [x, 0, -d], r * 0.6, STEEL), bar([x, 0, 0], [x, 0, -d], r * 0.6, STEEL)]), bar([-a, 0, -d], [a, 0, -d], r * 0.6, STEEL)]; }

/** Paint the pools of light under the lamps, one spot every two metres. The ground and the grass read this. */
export function makeGlow() {
  const w = (X1 - X0) / 2, h = (Z1 - Z0) / 2, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
  const pool = (px, pz, r, k) => { const a = (px - X0) / 2, b = (pz - Z0) / 2, g = x.createRadialGradient(a, b, 0, a, b, r / 2); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(0.35, `rgba(255,255,255,${k * 0.42})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
  for (const [px, pz, yaw] of W.props.tall) pool(px + Math.sin(yaw) * 0.8, pz + Math.cos(yaw) * 0.8, 22, 0.8); for (const [px, pz] of W.props.lamp) pool(px, pz, 15, 0.75); for (const [px, pz] of W.props.shelter) pool(px, pz, 9, 0.6); for (const [px, pz, yaw] of W.props.flood) pool(px + Math.sin(yaw) * 26, pz + Math.cos(yaw) * 26, 62, 0.8); for (const b of W.halls) if (b.d) pool(b.d[0] + b.d[2] * 2, b.d[1] + b.d[3] * 2, 12, 0.7);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; L.uLamps.value = t; L.uLampBox.value.set(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0));
}

export function makeProps() {
  const group = new THREE.Group(), P = W.props, o = new THREE.Object3D(), solid = toon({ vertexColors: true }, { fLight: 'if(diffuseColor.r>.96&&diffuseColor.b>.45&&diffuseColor.b<.86) outgoingLight=mix(outgoingLight,vec3(2.4,1.75,.95),smoothstep(.2,.8,uNight));' });      // cream-coloured parts are lamps, and glow at night
  const add = (geo, mat = solid, shade = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shade; m.receiveShadow = true; group.add(m); return m; };
  // The same shape many times. Only the ones near you are drawn: bigger things reach farther.
  for (const [k, make] of Object.entries(SHAPES)) {
    const g = mergeGeometries(make()), list = P[k]; if (!list.length) continue; const m = new THREE.InstancedMesh(g, solid, list.length); list.forEach(([x, z, yaw = 0], i) => { o.position.set(x, Math.max(heightAt(x, z), porchAt(x, z)) - 0.03, z); o.rotation.set(0, yaw, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = m.receiveShadow = true; g.computeBoundingSphere(); m.name = k; group.add(keepNear(m, Math.min(900, Math.max(110, g.boundingSphere.radius * 130))));
  }
  // Fences and nets are see-through: a picture of wires, repeated.
  const mesh = (step, w, col) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = col; x.lineWidth = w; x.beginPath(); if (step) { x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); } else x.rect(0, 0, 64, 64); x.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return toon({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false }); };
  const sheet = (list, size, mat, y0 = 0) => { const p = [], n = [], u = [], ix = []; for (const [ax, az, bx, bz, h] of list) { const l = Math.hypot(bx - ax, bz - az), s = Math.max(1, Math.ceil(l / 4)); for (let i = 0; i < s; i++) { const k = p.length / 3, e = [i / s, (i + 1) / s].map(t => [ax + (bx - ax) * t, az + (bz - az) * t, t * l / size]); for (const [x, z, a] of e) for (const y of [y0, h]) { p.push(x, heightAt(x, z) + y, z); n.push(-(bz - az) / l, 0, (bx - ax) / l); u.push(a, y / size); } ix.push(k, k + 2, k + 3, k, k + 3, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = add(g, mat, false); m.renderOrder = 1; m.frustumCulled = false; };
  sheet(P.fence, 0.16, mesh(true, 6, '#9aa19f')); sheet(P.net.filter(q => q[4] < 2), 0.12, mesh(false, 7, '#e9ece8'));
  // Everything else is sorted into big squares, and each square is only made when you come near it.
  const squares = new Map(), put = (x, z, make) => { const k = `${Math.floor(x / 160)},${Math.floor(z / 160)}`; squares.has(k) ? squares.get(k).push(make) : squares.set(k, [make]); }, rail = (ax, az, bx, bz, y, r, c) => put(ax, az, () => bar([ax, heightAt(ax, az) + y, az], [bx, heightAt(bx, bz) + y, bz], r, c, 4)), post = (x, z, h, r, c) => put(x, z, () => cyl(r, r, h + 0.3, x, heightAt(x, z) + h / 2 - 0.15, z, c, 5));
  for (const [ax, az, bx, bz, h] of P.fence) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 3)); for (let i = 0; i <= n; i++) post(ax + (bx - ax) * i / n, az + (bz - az) * i / n, h, 0.035, '#767d80'); for (let i = 0; i < n; i++) rail(ax + (bx - ax) * i / n, az + (bz - az) * i / n, ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n, h, 0.028, '#767d80'); }
  for (const [ax, az, bx, bz, h] of P.net) { post(ax, az, h + 0.05, 0.05, BLACK); post(bx, bz, h + 0.05, 0.05, BLACK); rail(ax, az, bx, bz, h, 0.03, WHITE); }
  const tall = [];      // chimneys, masts and boards can be seen from far away, so they are always there
  // Solar panels tilt to the south.
  for (const [ax, az, bx, bz] of P.solar) { const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 6); for (let i = 0; i < n; i++) { const x = ax + (bx - ax) * (i + 0.5) / n, z = az + (bz - az) * (i + 0.5) / n, y = heightAt(x, z); put(x, z, () => [paint(new THREE.BoxGeometry(l / n - 0.15, 0.07, 3.3).rotateX(0.5).translate(x, y + 1.35, z), '#1f2b55'), paint(new THREE.BoxGeometry(l / n - 0.05, 0.05, 3.4).rotateX(0.5).translate(x, y + 1.31, z), '#b7bcc2')]); post(x - 1.8, z, 1.3, 0.06, STEEL); post(x + 1.8, z, 1.3, 0.06, STEEL); } }
  for (const [x, z, r, h] of P.chimney) { const y = heightAt(x, z); tall.push(cyl(r * 0.72, r, h, x, y + h / 2 - 0.5, z, '#93573f', 16), cyl(r * 0.86, r * 0.78, 1, x, y + h - 0.7, z, '#7c4836', 16), box(r * 3, 1.4, r * 3, x, y + 0.4, z, '#8b8378')); }
  for (const [x, z, r, h] of P.tank) { const y = Math.min(...[0, 1, 2, 3].map(i => heightAt(x + Math.cos(i * 1.57) * r, z + Math.sin(i * 1.57) * r))); tall.push(cyl(r, r, h, x, y + h / 2 - 0.5, z, '#8fa3b0', 32), cyl(0.3, r * 1.02, 1.3, x, y + h + 0.15, z, '#a9bac4', 32)); }
  for (const [x, z, h] of P.mast) {                           // a lattice tower: three legs, drawn in to a point, with rungs between them
    const y = heightAt(x, z) - 0.3, leg = (i, t) => { const a = i * 2.094, r = 1.5 * (1 - t) + 0.12; return [x + Math.cos(a) * r, y + h * t, z + Math.sin(a) * r]; }, n = Math.round(h / 3); for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const c = k % 4 < 2 ? '#c8553a' : WHITE; tall.push(bar(leg(i, k / n), leg(i, (k + 1) / n), 0.07, c, 4), bar(leg(i, k / n), leg((i + 1) % 3, (k + 1) / n), 0.035, c, 3)); }
  }
  for (const [ax, az, bx, bz, lo, hi] of P.board) { const l = Math.hypot(bx - ax, bz - az), y = Math.min(heightAt(ax, az), heightAt(bx, bz)), yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2; tall.push(paint(new THREE.BoxGeometry(l, hi - lo, 0.8).rotateY(yaw).translate(mx, y + (lo + hi) / 2, mz), '#2b1550'), paint(new THREE.BoxGeometry(l * 0.94, (hi - lo) * 0.86, 0.9).rotateY(yaw).translate(mx, y + (lo + hi) / 2, mz), '#14161c')); for (const t of [0.15, 0.85]) post(ax + (bx - ax) * t, az + (bz - az) * t, lo + 0.5, 0.22, STEEL); }
  // Steps: a slab for every tread. Handrails follow the outside edge of each flight and landing (see tools/build_world.py).
  for (const r of W.roads) if (r.k === 'steps') {
    for (let i = 1; i < r.p.length; i++) { const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 0.42)), yaw = Math.atan2(bx - ax, bz - az); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (x < X0 + 5 || x > X1 - 5 || z < Z0 + 5 || z > Z1 - 5) continue; put(x, z, () => paint(new THREE.BoxGeometry(r.w, 0.5, l / n).rotateY(yaw).translate(x, heightAt(x, z) - 0.19, z), k % 2 ? '#bab3a5' : '#b0a99b')); } }
  }
  for (const line of W.handrails) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.8)), at = k => [ax + (bx - ax) * k / n, az + (bz - az) * k / n]; if (Math.max(Math.abs(ax), Math.abs(bx)) > X1 - 6 || Math.max(az, bz) > Z1 - 6) continue;
    for (let k = i === 1 ? 0 : 1; k <= n; k++) post(...at(k), 0.92, 0.025, BLACK); for (let k = 0; k < n; k++) for (const h of [0.92, 0.5]) rail(...at(k), ...at(k + 1), h, h > 0.6 ? 0.03 : 0.018, BLACK);
  }
  const tools = { paint, box, cyl, bar }, spot = (n, f = W.fronts[n]) => f.mid, one = (name, [x, z], r, make) => later(name, x, z, r, () => { const g = make(tools); g.name = make.name; return g; });
  const field = W.areas.find(a => a.k === 'football'), mid = field ? [field.p.reduce((t, q) => t + q[0], 0) / field.p.length, field.p.reduce((t, q) => t + q[1], 0) / field.p.length] : [-388, -110], O = W.overpass, C = W.castle;
  one('the stadium', mid, 130, t => { const g = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(stadiumParts(t)), solid); m.castShadow = m.receiveShadow = true; g.add(stadiumSigns(), m); return g; });
  one('UREC', W.urec.mid, 60, makeUrec); one('the overpass', [O.start[0] + O.axis[0] * 50, O.start[1] + O.axis[1] * 50], 130, makeOverpass); one('Holland Yates Hall', W.buildings.find(b => b.n === 'Holland Yates Hall').d, 60, makeHolland); one('the Village walk', [30, -200], 210, makeVillage); one('the underpass', W.underpass.mid, 60, makeUnderpass); one('the land bridge', [396, 440], 60, makeLandBridge); one('the stairs to King Hall', [397, 14], 40, makeKingSteps); one('Carrier Library', W.fronts['the new library'].mid, 75, makeCarrier);
  one('Kids Castle', C.at, 40, makeCastle); one('the lake bridges', [-535, -20], 170, makeLakeside); one('the Arboretum', W.arbor.mid, 130, makeArbor); solids(); one('the disc golf course', [385, 980], 190, makeCourse); one('the courtyard', W.fronts['the courtyard'].mid, 60, makeCourtyard); { const m = W.marks.find(q => q.k === 'cubes'); if (m) one('the cube', [m.x, m.z], 14, makeCubes); }
  group.add(...[makeCommons, makeDhall, makeSand, makeQuad, makeDecks, makeLakeHalls, makeFacades, makeWestside, makeGrounds].map(make => { const g = make(tools); g.name = make.name; return g; }));
  makeHoods(tools);
  for (const [k, list] of squares) { const [a, b] = k.split(',').map(Number); later('steps and railings', a * 160 + 80, b * 160 + 80, 113, () => { const m = new THREE.Mesh(mergeGeometries(list.flatMap(f => f())), solid); m.castShadow = m.receiveShadow = true; return new THREE.Group().add(m); }); }
  if (tall.length) add(mergeGeometries(tall));
  // Flags that ripple: purple and gold, with Virginia's blue and the United States flag beside Big Jimmy, as in photos.
  const CLOTH = { 3: 'float n=floor((vF.y+.75)*8.6667); vec3 c=mod(n,2.)<.5?vec3(.46,.012,.03):vec3(.86); if(vF.x<1.12&&vF.y>-.058){vec2 q=fract(vec2(vF.x-.05,vF.y+.058)/vec2(.178,.161))-.5; c=mix(vec3(.80),vec3(.010,.022,.14),smoothstep(.20,.28,length(q)));} diffuseColor.rgb=c;', 2: 'float d=length(vF-vec2(1.35,0.)); diffuseColor.rgb=mix(vec3(.78),vec3(.008,.035,.19),smoothstep(.40,.43,d)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.22,.16),smoothstep(.30,.26,d)*.55);' };
  for (const [k, [x, z]] of P.flag.entries()) { const g = new THREE.PlaneGeometry(2.6, 1.5, 12, 1).translate(1.35, 0, 0), m = add(g, toon({ side: THREE.DoubleSide }, { vPars: 'varying vec2 vF;', vPos: 'vF=position.xy; transformed.z+=sin(position.x*2.6-uTime*5.)*.16*position.x*uWind; transformed.y+=sin(position.x*1.7-uTime*4.)*.05*position.x;', fPars: 'varying vec2 vF;', fColor: CLOTH[k] || 'diffuseColor.rgb=mix(vec3(.060,.0,.23),vec3(.66,.47,.10),smoothstep(.24,.26,abs(vF.y)));' })); m.position.set(x, heightAt(x, z) + 10, z); m.frustumCulled = false; }
  for (const [x, z, y] of P.jet) group.add(spray(x, y, z, 3.4));
  return group;
}
