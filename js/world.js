// The shape of the world: how high the ground is, what is solid, and where everything is.
// No drawing happens here. Everything is in metres: x runs east, z runs south, y is up.
import { clamp } from './util.js';

export const W = { round: [] };                                          // filled in by loadWorld(): roads, buildings, marks and so on
export let X0, X1, Z0, Z1, CELL, NX, NZ, land;                // land: ground heights on a grid, one every CELL metres
export let edges;                                             // edges: how far each square metre is from anything hard. See makeMaps in land.js
export let ground;                                            // ground: what covers each square metre
export const KIND = { rough: 0, lawn: 1, wood: 2, turf: 3, path: 4, tar: 5, house: 6, water: 7, court: 8, bed: 9 };
const EDGE = 26;                                              // how close to the end of the map you may walk
export const SWIM = 1.18;                                     // how low Bowers floats: water deeper than this holds him up

// Where a data file is. index.html may list it with a tag that changes when the file does (see tools/stamp.py), so an old copy is never mixed with new code.
let tags = {}; try { tags = JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports; } catch { /* no list: plain addresses */ }
export function dataFile(name) { const u = new URL(`../data/${name}`, import.meta.url); u.search = tags[`./data/${name}`]?.split('?')[1] || ''; return u; }
async function unzip(name) {
  const r = await fetch(dataFile(name)); if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
// Points are stored in tenths of a metre, each as the step from the one before.
export function points(a) { const out = []; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; out.push([x / 10, z / 10]); } return out; }

export async function loadWorld() {
  const [w, hs, gr, tr, st] = await Promise.all([fetch(dataFile('world.json')).then(r => { if (!r.ok) throw new Error(`world.json: ${r.status}`); return r.json(); }), unzip('terrain.dat'), unzip('ground.dat'), unzip('trees.dat'), unzip('statues.dat')]); W.casts = st;
  Object.assign(W, w); [X0, X1, Z0, Z1, CELL] = w.size; NX = (X1 - X0) / CELL + 1; NZ = (Z1 - Z0) / CELL + 1;
  const d = new Int16Array(hs); land = new Float32Array(NX * NZ); { const n = gr.byteLength / 2; ground = new Uint8Array(gr, 0, n); edges = new Uint8Array(gr, n); }
  for (let j = 0, first = 0; j < NZ; j++) { let v = first = first + d[j * NX]; land[j * NX] = v / 50; for (let i = 1; i < NX; i++) { v += d[j * NX + i]; land[j * NX + i] = v / 50; } }
  const t = new DataView(tr); W.trees = []; for (let o = 0; o < tr.byteLength; o += 6) W.trees.push({ x: t.getInt16(o, true) / 10, z: t.getInt16(o + 2, true) / 10, k: t.getUint8(o + 4), s: t.getUint8(o + 5) / 100 });
  for (const k of ['roads', 'areas', 'lakes']) for (const o of W[k]) o.p = points(o.p);
  W.crossings = W.crossings.map(points); W.campus = W.campus.map(points);
  W.buildings.forEach((b, i) => {
    b.i = i; b.p = points(b.p); const xs = b.p.map(q => q[0]), zs = b.p.map(q => q[1]); b.x0 = Math.min(...xs); b.x1 = Math.max(...xs); b.z0 = Math.min(...zs); b.z1 = Math.max(...zs); b.x = (b.x0 + b.x1) / 2; b.z = (b.z0 + b.z1) / 2;
    if (b.rv) { const v = b.rv; b.roof = []; for (let k = 0; k < v.length; k += 3) b.roof.push([v[k] / 10, b.e + v[k + 1] / 100, v[k + 2] / 10]); delete b.rv; }
    b.top = b.roof ? Math.max(b.e, ...b.roof.map(q => q[1])) : b.e; index(b);
  });
  for (const o of [...W.bridges, ...W.tunnels]) { o.l = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]); o.ux = (o.b[0] - o.a[0]) / o.l; o.uz = (o.b[1] - o.a[1]) / o.l; }
  // Wings and roof parts belong to a hall. The hall's box covers all of them.
  const halls = new Map(W.buildings.filter(b => b.s).map(b => [b.n, b])); for (const b of halls.values()) b.box = { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 };
  for (const b of W.buildings) { const h = b.o && halls.get(b.o); if (h) { h.box.x0 = Math.min(h.box.x0, b.x0); h.box.x1 = Math.max(h.box.x1, b.x1); h.box.z0 = Math.min(h.box.z0, b.z0); h.box.z1 = Math.max(h.box.z1, b.z1); } }
  for (const [k, r, h] of [['lamp', 0.16, 4], ['bench', 0.5, 0.6], ['pole', 0.2, 9], ['flood', 0.4, 15], ['uprights', 0.22, 3], ['hoop', 0.16, 3], ['flag', 0.16, 9], ['tall', 0.3, 6], ['callbox', 0.2, 2.6], ['bin', 0.35, 1.1], ['rack', 0.7, 0.8]]) for (const q of W.props[k]) put(trunks, 8, q[0], q[1], { x: q[0], z: q[1], r, h });
  // Porches with steps. x, z: the middle of the wall behind. nx, nz: outwards. d: how deep. y: the porch floor. run: how far the steps reach.
  W.porches = W.porches.map(([n, x, z, nx, nz, w, d, y, run, risers, top]) => ({ n, x, z, nx, nz, w, d, y, run, risers, top }));
  for (const o of W.porches) if (o.top) { const at = (s, t) => [o.x + o.nx * s + o.nz * t, o.z + o.nz * s - o.nx * t]; for (const t of o.cols = [-1, -1 / 3, 1 / 3, 1].map(k => k * (o.w / 2 - 0.85))) { const [x, z] = at(o.d - 0.75, t); W.round.push({ x, z, r: 0.6, h: 14 }); } for (const k of [-1, 1]) wall(...at(o.d - 0.1, k * (o.w / 2 - 0.35)), ...at(o.d + o.run, k * (o.w / 2 - 0.35)), 2.1); }
  const S = W.stadium; for (const [q, y] of S.rails) for (let i = 2; i < q.length; i += 2) wall(q[i - 2], q[i - 1], q[i], q[i + 1], 1, y); for (const [ax, az, bx, bz, y] of S.landing) wall(ax, az, bx, bz, 1.1, y); W.round.push({ x: S.booth[0], z: S.booth[1], r: 2.3, h: 3 }); for (const [, posts] of S.gates) for (const [x, z] of posts) W.round.push({ x, z, r: 0.5, h: 5 });
  for (const t of W.tunnels) if (t.wing) for (const m of mouths(t)) {      // the front walls at each end of a tunnel
    const at = d => { const [f, h] = wallLine(t, d); return [m.x + m.ox * f + m.oz * d, m.z + m.oz * f - m.ox * d, h]; }, e = t.w / 2 + t.wing[0], n = 5;
    for (const s of [-1, 1]) { const stops = [t.w / 2 + 0.1, ...[...Array(n + 1).keys()].map(k => e + t.wing[1] * k / n)]; for (let k = 1; k < stops.length; k++) { const p = at(s * stops[k - 1]), q = at(s * stops[k]); wall(p[0], p[1], q[0], q[1], (p[2] + q[2]) / 2 - 0.1, m.y); } }
  }
  for (const t of W.tunnels) if (t.face) {      // the land bridge over Driver Drive: its front wall, and the rim of the arch at the other end
    const at = (a, d) => [t.a[0] + t.ux * a - t.uz * d, t.a[1] + t.uz * a + t.ux * d]; for (let i = 1; i < t.face.length; i++) { const [d0, f0, y0] = t.face[i - 1], [d1, f1, y1] = t.face[i], over = Math.abs(d0 + d1) / 2 < 7.9, top = (y0 + y1) / 2, low = over ? top : t.ya - 1; wall(...at(f0, d0), ...at(f1, d1), top + 1.05 - low, low); }
    const R = rimOf(t, 16); for (let i = 1; i < R.length; i++) wall(...at(R[i - 1][1], R[i - 1][0]), ...at(R[i][1], R[i][0]), 1.2, (R[i - 1][2] + R[i][2]) / 2);
  }
  for (const f of W.fronts['the stairs to King Hall'].flights) { const [x, z] = f.top, [nx, nz] = f.way, e = f.w / 2 + 0.16, at = (s, k) => [x + nx * s - nz * k, z + nz * s + nx * k]; f.f.forEach(([s0, , y0], i) => { for (const k of [-e, e]) wall(...at(i ? f.f[i - 1][1] : -0.5, k), ...at(s0, k), 1.2, y0); }); for (const [s0, s1, y0, y1] of f.f) for (const k of [-e, e]) for (let i = 0; i < 2; i++) { const a = s0 + (s1 - s0) * i / 2, b = s0 + (s1 - s0) * (i + 1) / 2, lo = y0 + (y1 - y0) * (i + 1) / 2, hi = y0 + (y1 - y0) * i / 2; wall(...at(a, k), ...at(b, k), hi - lo + 1.0, lo); } }
  { const U = W.urec, s = Math.sin(U.yaw), c = Math.cos(U.yaw), at = (x, z) => [U.mid[0] + c * x + s * z, U.mid[1] - s * x + c * z], low = (x0, z0, x1, z1, h = 0.95, y = 0) => wall(...at(x0, z0), ...at(x1, z1), h, U.y + y);      // low walls round the terrace at UREC
    for (const y of [0, -1.1]) { low(-4.5, 6.4, 4.5, 6.4, 1.1, y); low(-8.9, -4, -8.9, 6.4, 1.1, y); low(8.9, -1.8, 8.9, 6.4, 1.1, y); for (const x of [-4.5, 4.5, -8.95, 8.95]) low(x, 6.4, x, 9.1, 1.1, y); } low(9, -1.75, 22.4, -1.75, 2.1, -1.1); for (const x of [-5.75, -1.95, 1.95, 5.75]) W.round.push({ x: at(x, -0.4)[0], z: at(x, -0.4)[1], r: 0.5, h: 6 }); }
  for (const [x, z, r, h] of [...W.props.chimney, ...W.props.tank]) W.round.push({ x, z, r, h }); for (const [x, z] of W.props.mast) W.round.push({ x, z, r: 1.7, h: 30 });
  for (const [k, h] of [['net', 0], ['fence', 0], ['solar', 1.7]]) for (const [ax, az, bx, bz, tall] of W.props[k]) wall(ax, az, bx, bz, h || tall);
  W.kerbs = W.kerbs.map(points); W.handrails = W.handrails.map(points);
  { const O = W.overpass, [ux, uz] = O.axis, at = (s, d) => [O.start[0] + ux * s - uz * d, O.start[1] + uz * s + ux * d], y = s => O.y[0] + (O.y[1] - O.y[0]) * (s - O.deck[0]) / (O.deck[1] - O.deck[0]);      // lamp posts on the Carrier Drive bridge
    // The black guard rail outside the sidewalk, and the grey pipe rails: beside the road, and round the landing at White Hall.
    const by = (p, d) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; }), edge = by(O.west, 5.55);
    O.guard = by(O.west.slice(1, 7), 9.9); O.pipes = [[[153.2, edge[3][1] + (edge[4][1] - edge[3][1]) * (153.2 - edge[3][0]) / (edge[4][0] - edge[3][0])], ...edge.slice(4), at(O.deck[0] + 0.3, O.walk[0] + 0.3)], [[143.4, -130.6], [148.9, -131.1]], [[153.4, -131.3], [156.6, -131.1], [156.8, -134.2]]];
    for (const [p, h] of [[O.guard, 0.85], ...O.pipes.map(q => [q, 1.05])]) for (let i = 1; i < p.length; i++) wall(...p[i - 1], ...p[i], h); wall(...at(O.deck[0] + 0.3, O.walk[0] + 0.3), ...at(-4, O.walk[0] + 0.3), 1.2, y(-9));
    for (const [line, d, h] of [[O.west.slice(6), 10.1, 2.6], [O.west.slice(4), -6.1, 0.85], [O.east, -6.1, 0.85]]) line.forEach((q, i) => { if (!i) return; const p = line[i - 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * d, nz = (q[0] - p[0]) / l * d; wall(p[0] + nx, p[1] + nz, q[0] + nx, q[1] + nz, h); });      // the rails and the fence on the ways up to it
    O.lamps = [5, 27, 49, 71, 93].map(s => [s, O.walk[0] + 0.45]); for (const [s, d] of O.lamps) wall(...at(s - 0.12, d), ...at(s + 0.12, d), 4, y(s)); W.round.push({ x: O.signal[0], z: O.signal[1], r: 0.25, h: 6 }); }
  // Parking decks: walls beside the ramps, columns, and a few parked cars.
  for (const b of W.buildings) if (b.k) {
    const K = b.k, at = (a, q) => deckAt(K, a, q), roof = (K.n - 1) * K.h, fence = (a0, s0, a1, s1, low, h) => wall(...at(a0, s0), ...at(a1, s1), h, low); K.posts = []; K.cars = [];
    for (const k of [-1, 1]) fence(-K.r, k * K.w, K.r, k * K.w, K.y, roof + 1.1); fence(K.r, -K.w, K.r, K.w, K.y, 1.7); fence(-K.r, -K.w, -K.r, K.w, K.y + roof, 1.1);
    for (const k of [-1, 1]) { for (let a = -K.r; a <= K.r + 0.1; a += K.r / Math.round(K.r / 5)) K.posts.push([a, k * (K.w + 0.3)]); } for (const [a, q] of K.posts) { const [x, z] = at(a, q); W.round.push({ x, z, r: 0.28, h: roof + 3 }); }
    for (let lv = 0, i = 0; lv < K.n; lv++) for (let j = 0; j < (lv === K.n - 1 ? 2 : 4); j++, i++) { const side = i % 2 ? 1 : -1, a = -K.hx + 9 + ((i * 7919) % 97) / 97 * (2 * K.hx - 18), q = side * (K.hz - 3.3), slot = Math.round(a / 2.75) * 2.75 + 1.375, [x, z] = at(slot, q); if (!within(b.p, ...at(slot, side * (K.hz - 0.7))) || K.in.some(([e, t]) => { const p = b.p[e], n = b.p[(e + 1) % b.p.length], l = Math.hypot(n[0] - p[0], n[1] - p[1]); return Math.hypot(p[0] + (n[0] - p[0]) * t / l - x, p[1] + (n[1] - p[1]) * t / l - z) < 9; }) || K.cars.some(c => c[2] === lv && c[1] === q && Math.abs(c[0] - slot) < 2)) continue; K.cars.push([slot, q, lv, i % 6]); const y = K.y + lv * K.h, l = 2.2; for (const e of [-0.85, 0.85]) fence(slot + e, q - l, slot + e, q + l, y, 1.5); for (const e of [-l, l]) fence(slot - 0.85, q + e, slot + 0.85, q + e, y, 1.5); }
  }
  // Porches on the Quad: columns to walk round, and low walls beside the steps. Their places are in each hall's own directions.
  { const F = W.fronts['Johnston Hall']; F.piers = [2.2, 13.4].flatMap(z => [-0.1, 2.3].map(a => [a, z])); F.cols.push(...F.piers.map(q => [...q, 0.4, 4.5])); }
  for (const F of Object.values(W.fronts)) if (F.cols) { const s = Math.sin(F.yaw), c = Math.cos(F.yaw), at = (a, b) => [F.mid[0] + c * a + s * b, F.mid[1] - s * a + c * b]; for (const [a, b, r, h] of F.cols) { const [x, z] = at(a, b); W.round.push({ x, z, r, h }); } for (const [a, b, a1, b1, y, h] of F.walls) wall(...at(a, b), ...at(a1, b1), h, y); }
  { const C = W.fronts['Holland Yates Hall'].colonnade, [ax, az] = C.from, l = C.l = Math.hypot(C.to[0] - ax, C.to[1] - az), ux = (C.to[0] - ax) / l, uz = (C.to[1] - az) / l, at = (t, n) => [ax + ux * t - uz * n, az + uz * t + ux * n]; C.axis = [ux, uz]; C.posts = [];      // the colonnade, its bell tower and its pavilion
    for (let t = 4.7; t < l - 5.2; t += 3.15) for (const n of [-1.8, 1.8]) if (!(n > 0 && Math.abs(t - C.portico) < 4.6)) C.posts.push([t, n]); for (const d of [-4.2, -3.4, -1.3, 1.3, 3.4, 4.2]) C.posts.push([C.portico + d, 3.8]);
    for (const [t, n] of C.posts) W.round.push(((p) => ({ x: p[0], z: p[1], r: 0.27, h: 4 }))(at(t, n))); for (const a of [-2.55, 2.55]) for (const b of [-2.55, 2.55]) { const p = at(a, b); W.round.push({ x: p[0], z: p[1], r: 1.0, h: 6 }); } for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, p = at(l + Math.cos(a) * 4.95, Math.sin(a) * 4.95); W.round.push({ x: p[0], z: p[1], r: 0.85, h: 5 }); } }
  W.sand = W.fields.filter(f => f.k === 'sand').map(({ a: [x, z, ux, uz, L, B] }) => { const w = Math.min(8, B - 1.2), l = Math.min(16, L - 1.6), p = Math.max(w / 2 + 0.55, B / 2 + 0.3 < w / 2 + 1 ? B / 2 + 0.3 : w / 2 + 1); wall(x + uz * p, z - ux * p, x - uz * p, z + ux * p, 2.45); return { x, z, ux, uz, L, B, w, l, p }; });
  for (const t of W.trees) put(trunks, 8, t.x, t.z, t);
  // The round court with the seal: low curved walls between the paths. W.arcs: the angles where each one starts and stops.
  { const [x, z, r] = W.court; W.arcs = [[0.98, 2.04], [2.62, 3.56], [4.18, 5.14], [5.78, 6.62]]; for (const [a, b] of W.arcs) for (let i = 0; i < 6; i++) { const p = a + (b - a) * i / 6, q = a + (b - a) * (i + 1) / 6, R = r + 0.3; wall(x + Math.cos(p) * R, z + Math.sin(p) * R, x + Math.cos(q) * R, z + Math.sin(q) * R, 0.62); } }
  { const { wall: [p, q], top } = W.lakeside; wall(...p, ...q, 3.4, top - 2.4); }      // the wall where the road's fill meets Newman Lake
  // Kissing Rock: a long outcrop, low at its north end and tallest at the south. js/marks.js draws it.
  for (const m of W.marks) if (m.k === 'rock') for (const [a, r, h] of [[-3.0, 0.7, 0.5], [-1.9, 1.05, 1.0], [-0.6, 1.4, 1.3], [0.9, 1.6, 1.7], [2.3, 1.5, 1.9]]) W.round.push({ x: m.x - 0.06 * a, z: m.z + 0.998 * a, r, h });
  for (const m of W.marks) if (m.k === 'letters') { const s = Math.sin(m.turn), c = Math.cos(m.turn), at = (a, b) => [m.x + c * a + s * b, m.z - s * a + c * b], r = [[-3.15, -0.35], [3.15, -0.35], [3.15, 0.35], [-3.15, 0.35]]; r.forEach((p, i) => wall(...at(...p), ...at(...r[(i + 1) % 4]), 2.3)); }      // the JMU Letters
  for (const m of W.marks) if (!['marker', 'tunnel', 'castle', 'rock', 'seal', 'cubes', 'bulldog', 'letters'].includes(m.k)) put(trunks, 8, m.x, m.z, { x: m.x, z: m.z, r: m.k === 'fountain' ? 4.2 : m.k === 'spirit' ? 1.7 : m.k === 'jimmy' ? 0.8 : m.k === 'dog' ? 1.05 : 1.2, ...(m.bed ? { x: m.bed[0], z: m.bed[1], r: m.bed[2] } : {}) });
}

// The room you are in, when you are inside a building (see js/rooms.js). While there is one, it decides what is floor and what is wall, and campus is ignored.
export const here = { room: null };

// ---------- LOOKING THINGS UP ----------
const cells = new Map(), trunks = new Map(), fences = new Map(), BOX = 32, key = (a, b) => a * 4096 + b, none = [];
const put = (map, size, x, z, o) => { const k = key(Math.floor(x / size) + 1000, Math.floor(z / size) + 1000); map.has(k) ? map.get(k).push(o) : map.set(k, [o]); };
function index(b) { for (let i = Math.floor((b.x0 - 1) / BOX); i <= Math.floor((b.x1 + 1) / BOX); i++) for (let j = Math.floor((b.z0 - 1) / BOX); j <= Math.floor((b.z1 + 1) / BOX); j++) { const k = key(i + 1000, j + 1000); cells.has(k) ? cells.get(k).push(b) : cells.set(k, [b]); } }
// Thin walls: fences, nets and the like. h is how tall they are, so a low one can be jumped.
// low: for a railing up on a deck, the height of the floor it stands on.
export const hush = { on: false };                             // set while a place is built again, so its walls are not noted twice
export function wall(ax, az, bx, bz, h, low) { if (hush.on) return; const o = { ax, az, bx, bz, h, low }; for (let i = Math.floor((Math.min(ax, bx) - 1) / BOX); i <= Math.floor((Math.max(ax, bx) + 1) / BOX); i++) for (let j = Math.floor((Math.min(az, bz) - 1) / BOX); j <= Math.floor((Math.max(az, bz) + 1) / BOX); j++) { const k = key(i + 1000, j + 1000); fences.has(k) ? fences.get(k).push(o) : fences.set(k, [o]); } }
export const buildingsNear = (x, z) => cells.get(key(Math.floor(x / BOX) + 1000, Math.floor(z / BOX) + 1000)) || none;
export const trunkOf = t => (t.k === 3 ? 0.42 : t.k === 0 ? 0.36 : 0.26) * t.s;      // how thick a trunk is
export function treesNear(x, z, visit) { const a = Math.floor(x / 8) + 1000, b = Math.floor(z / 8) + 1000; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const t of trunks.get(key(i, j)) || none) visit(t); }
export function kindAt(x, z) { if (here.room) return KIND.path; const i = Math.floor(x - X0), j = Math.floor(z - Z0); return i < 0 || j < 0 || i >= X1 - X0 || j >= Z1 - Z0 ? 0 : ground[j * (X1 - X0) + i]; }

export function heightAt(x, z) {
  if (here.room) return 0;
  const a = clamp((x - X0) / CELL, 0, NX - 1.001), b = clamp((z - Z0) / CELL, 0, NZ - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * NX + i;
  return (land[k] * (1 - u) + land[k + 1] * u) * (1 - v) + (land[k + NX] * (1 - u) + land[k + NX + 1] * u) * v;
}
export function normalAt(x, z) { if (here.room || deckIn(x, z)) return [0, 1, 0]; const e = 1.6, a = heightAt(x - e, z) - heightAt(x + e, z), b = heightAt(x, z - e) - heightAt(x, z + e), l = Math.hypot(a, 2 * e, b); return [a / l, 2 * e / l, b / l]; }
export function lakeAt(x, z) { if (here.room) return null; for (const l of W.lakes) if (heightAt(x, z) < l.y - 0.02 && within(l.p, x, z)) return l; return null; }

// Is a point inside an outline? Count how many edges lie to its right: an odd number means inside.
export function within(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
export const inBuilding = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && within(b.p, x, z);

// ---------- PARKING DECKS ----------
// b.k holds a deck's floors. a: metres along it from the middle. s: metres across. The ramp bay runs up the middle, from a = -r to a = r, and climbs one floor.
const deckSpot = (K, x, z) => { const dx = x - K.c[0], dz = z - K.c[1]; return [dx * K.u[0] + dz * K.u[1], -dx * K.u[1] + dz * K.u[0]]; };
export const deckAt = (K, a, s) => [K.c[0] + K.u[0] * a - K.u[1] * s, K.c[1] + K.u[1] * a + K.u[0] * s];
export function deckFloor(b, x, y, z) {      // the floor or ramp under someone at height y
  const K = b.k, [a, s] = deckSpot(K, x, z), up = (y + 0.9 - K.y) / K.h; if (Math.abs(s) >= K.w || Math.abs(a) >= K.r) return K.y + K.h * clamp(Math.floor(up), 0, K.n - 1);
  const t = (a + K.r) / (2 * K.r), i = Math.min(Math.floor(up - t), K.n - 2); return i < 0 ? K.y : K.y + K.h * (i + t);
}
function edgeOf(p, x, z) { let e = 0, d = 1e9, along = 0, qx = 0, qz = 0; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], q = p[(i + 1) % p.length], ex = q[0] - ax, ez = q[1] - az, l = Math.hypot(ex, ez), u = clamp(((x - ax) * ex + (z - az) * ez) / (l * l)), k = Math.hypot(x - ax - ex * u, z - az - ez * u); if (k < d) { d = k; e = i; along = u * l; qx = ax + ex * u; qz = az + ez * u; } } return { e, d, along, x: qx, z: qz }; }
const wayIn = (K, e, y, slack) => K.in.some(([i, t, w, lv]) => i === e.e && Math.abs(e.along - t) < w / 2 - slack && Math.abs(y - K.y - lv * K.h) < 1.7);
function deckSolid(b, x, y, z) {      // is this point inside a slab, a ramp or an outside wall?
  const K = b.k, [a, s] = deckSpot(K, x, z), up = (y - K.y) / K.h, bay = Math.abs(s) < K.w && Math.abs(a) < K.r, d = bay ? up - (a + K.r) / (2 * K.r) : up, c = Math.ceil(d); if (up < 0) return true;
  if (c >= 0 && c <= K.n - (bay ? 2 : 1) && (c - d) * K.h < 0.42) return true; const e = edgeOf(b.p, x, z); return e.d < 0.3 && (up - Math.floor(up)) * K.h < 1.1 && up < K.n && !wayIn(K, e, y, 0);
}

// The parking deck around a spot, if there is one. Inside, its floors take the place of the ground.
export const deckIn = (x, z) => { if (here.room) return null; for (const b of buildingsNear(x, z)) if (b.k && inBuilding(b, x, z)) return b; return null; };

// How high the roof is at a point inside a building's outline.
export function roofAt(b, x, z) {
  if (!b.roof) return b.e;
  let best = -1e9; const R = b.roof, I = b.ri;
  for (let k = 0; k < I.length; k += 3) {
    const A = R[I[k]], B = R[I[k + 1]], C = R[I[k + 2]], d = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(d) < 1e-6) continue;
    const u = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / d, v = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / d;
    if (u > -0.001 && v > -0.001 && u + v < 1.001) best = Math.max(best, u * A[1] + v * B[1] + (1 - u - v) * C[1]);
  }
  return best > -1e8 ? best : b.e;
}

// ---------- BRIDGES AND TUNNELS ----------
// t: how far along (metres). d: how far to the side. y: the walking surface there.
const span = { t: 0, d: 0, y: 0 };
export function onSpan(o, x, z) { const dx = x - o.a[0], dz = z - o.a[1]; span.t = dx * o.ux + dz * o.uz; span.d = dx * -o.uz + dz * o.ux; const u = clamp(span.t / o.l); span.y = o.ya + (o.yb - o.ya) * u + (o.up || 0) * 4 * u * (1 - u); return span; }
export function tunnelAt(x, y, z) { if (here.room) return null; for (const t of W.tunnels) { const s = onSpan(t, x, z); if (s.t > 0 && s.t < t.l && Math.abs(s.d) < t.w / 2 + 0.3 && y < s.y + 1.6) return t; } return null; }

// The arch over Driver Drive: how high its roof is, d metres from the middle. Its south end is cut on a slope: rimOf gives points [d, t, y] along that edge.
export const archAt = (t, d) => t.h * Math.sqrt(Math.max(0, 1 - (2 * d / t.w) ** 2));
export const slopeAt = (t, a) => t.rim - (a - t.crown) * (t.rim - t.yb) / (t.l - t.crown);
export function rimOf(t, n) { const k = (t.rim - t.yb) / (t.l - t.crown), m = (t.yb - t.ya) / t.l; return [...Array(n + 1).keys()].map(i => { const d = -Math.cos(i / n * Math.PI) * t.w / 2, a = (t.rim + k * t.crown - t.ya - archAt(t, d)) / (m + k); return [d, a, slopeAt(t, a)]; }); }
export function faceAt(t, d) { const F = t.face; for (let i = 1; i < F.length; i++) if (d >= F[i - 1][0] && d <= F[i][0]) { const k = (d - F[i - 1][0]) / (F[i][0] - F[i - 1][0]); return [F[i - 1][1] + (F[i][1] - F[i - 1][1]) * k, F[i - 1][2] + (F[i][2] - F[i - 1][2]) * k]; } return null; }
// Is this spot in the open cut south of the arch, where the bank has a hole in it?
const inCut = (t, s) => t.crown && s.t > t.crown && s.t < t.l && s.y + archAt(t, s.d) > slopeAt(t, s.t) && Math.abs(s.d) < t.w / 2;
// The planted bank behind the front walls of a tunnel. js/tunnel.js draws it. d: metres to the side. q: metres behind the wall.
// Returns the height there, or a very low number away from the bank.
export function mouths(t) { return t.mouths ||= [[t.a, -1, t.ya], [t.b, 1, t.yb]].map(([c, s, y]) => ({ x: c[0], z: c[1], ox: t.ux * s, oz: t.uz * s, y })); }
export const wallLine = (t, d) => { const [start, out, lean, top, end] = t.wing, k = clamp((Math.abs(d) - t.w / 2 - start) / out); return [k * out * lean, top + (end - top) * k]; };      // how far forward the wall is there, and how tall
export function bankAt(x, z) {
  for (const t of W.tunnels) if (t.face) { const s = onSpan(t, x, z); if (s.t > 7 || s.t < -9 || Math.abs(s.d) > 24) continue; const f = faceAt(t, s.d); if (f && s.t > f[0] && s.t < f[0] + 6.6) return f[1] + 0.06 * (s.t - f[0]); }
  for (const t of W.tunnels) if (t.wing) for (const m of mouths(t)) {
    const dx = x - m.x, dz = z - m.z, p = dx * m.ox + dz * m.oz, d = dx * m.oz - dz * m.ox; if (Math.abs(d) > t.w / 2 + t.wing[0] + t.wing[1] || p > 6 || p < -10) continue;
    const [f, tall] = wallLine(t, d), q = f - p, deep = t.wing[5]; if (q < 0 || q > deep) continue;
    const e = q / deep; return (m.y + tall - 0.14) * (1 - e) + heightAt(m.x + m.ox * (f - deep) + m.oz * d, m.z + m.oz * (f - deep) - m.ox * d) * e;
  }
  return -1e9;
}
// How high a porch or its steps are at a spot, or a very low number if there are none here.
export function porchAt(x, z) {
  for (const o of W.porches) { const a = x - o.x, b = z - o.z; if (a * a + b * b > 900) continue; const s = a * o.nx + b * o.nz, t = Math.abs(a * o.nz - b * o.nx); if (s > -0.5 && s < o.d + o.run && t < o.w / 2) return o.y - Math.max(0, s - o.d) / o.run * o.risers * 0.155; }
  return -1e9;
}
// A bridge can have a raised sidewalk. How much higher is it here? It slopes down to the road at both ends.
export const kerb = (b, s) => b.walk && s.d > b.walk[0] && s.d < b.walk[1] ? b.walk[2] * clamp(Math.min(s.t, b.l - s.t) / 3) : 0;
// The highest surface that someone at height y could be standing on.
export function floorAt(x, y, z) {
  if (here.room) return here.room.floorAt(x, y, z);
  const t = tunnelAt(x, y, z); if (t) return onSpan(t, x, z).y;
  for (const u of W.tunnels) if (u.crown) { const s = onSpan(u, x, z); if (inCut(u, s)) return s.y; }
  const D = deckIn(x, z); let f = D ? deckFloor(D, x, y, z) : heightAt(x, z);
  for (const b of W.bridges) { const s = onSpan(b, x, z); if (s.t > -0.5 && s.t < b.l + 0.5 && Math.abs(s.d) < b.w / 2 && y > s.y - 0.9) f = Math.max(f, s.y + kerb(b, s)); }
  const [sx, sz] = W.arbor.stage; if (Math.abs(x - sx) < 3 && Math.hypot(x - sx, z - sz) < 3) f = Math.max(f, heightAt(sx, sz) + 0.36);      // the low stage in the Arboretum
  const l = lakeAt(x, z); if (l && f < l.y - SWIM) f = l.y - SWIM;
  const p = porchAt(x, z); if (y > p - 0.9) f = Math.max(f, p); const k = bankAt(x, z); if (y > k - 0.9) f = Math.max(f, k);
  for (const b of buildingsNear(x, z)) if (!b.k && y > b.g && inBuilding(b, x, z)) { const r = roofAt(b, x, z); if (y > r - 0.75) f = Math.max(f, r); }
  return f;
}

// Where two raised walkways meet, there is no rail between them.
const joined = (b, x, y, z, r) => { const { t, d, y: h } = span; const yes = W.bridges.some(o => { if (o === b || o.k !== b.k) return false; const s = onSpan(o, x, z); return s.t > -0.3 && s.t < o.l + 0.3 && Math.abs(s.d) < o.w / 2 - r * 0.5 && Math.abs(s.y - y) < 0.9; }); span.t = t; span.d = d; span.y = h; return yes; };

const push = { x: 0, z: 0, hit: null };
// Slide a circle of radius r out of walls, trunks and railings. Changes and returns {x, z, hit}.
// from: where it was before. Only rooms need it.
export function slide(x, y, z, r, from) {
  if (here.room) return here.room.slide(x, y, z, r, from);
  push.x = x; push.z = z; push.hit = null;
  const t = tunnelAt(x, y, z);
  if (t) { const s = onSpan(t, x, z), m = t.w / 2 - r - (t.face ? 0.4 : 0); if (Math.abs(s.d) > m && s.t > 0.2 && s.t < t.l - 0.2) { const k = Math.sign(s.d) * m - s.d; push.x += -t.uz * k; push.z += t.ux * k; push.hit = t; } return push; }
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const b of buildingsNear(push.x, push.z)) {
      if (push.x < b.x0 - r || push.x > b.x1 + r || push.z < b.z0 - r || push.z > b.z1 + r || y > b.top - 0.2 || b.u && y + 1.9 < b.b) continue;
      if (b.k) {      // a parking deck: its outside walls, except at the ways in
        const K = b.k, e = edgeOf(b.p, push.x, push.z), inn = within(b.p, push.x, push.z); if (e.d >= r || wayIn(K, e, y, r * 0.7) || y > K.y + K.h * (K.n - 1) + (inn ? 1.12 : 0.95)) continue;
        const q = b.p[(e.e + 1) % b.p.length], p = b.p[e.e], l = Math.hypot(q[0] - p[0], q[1] - p[1]), side = inn ? -1 : 1, nx = (q[1] - p[1]) / l * side, nz = -(q[0] - p[0]) / l * side; push.x = e.x + nx * (r + 0.001); push.z = e.z + nz * (r + 0.001); push.hit = b; moved = true; continue;
      }
      const inn = within(b.p, push.x, push.z); if (inn && y > roofAt(b, push.x, push.z) - 0.75) continue;
      if (b.w === 'stand' && !inn) { let k = 0, d = 1e9; b.p.forEach((q, i) => { const e = Math.hypot(q[0] - push.x, q[1] - push.z); if (e < d) { d = e; k = i; } }); if (y > b.t[k] - 1.2) continue; }      // low front rows: step up
      let bx = 0, bz = 0, bd = 1e9; const p = b.p;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ax = p[j][0], az = p[j][1], ex = p[i][0] - ax, ez = p[i][1] - az, u = clamp(((push.x - ax) * ex + (push.z - az) * ez) / (ex * ex + ez * ez || 1)), qx = ax + ex * u, qz = az + ez * u, d = (push.x - qx) ** 2 + (push.z - qz) ** 2; if (d < bd) { bd = d; bx = qx; bz = qz; } }
      const d = Math.sqrt(bd); if (!inn && d >= r) continue;
      const nx = d > 1e-4 ? (push.x - bx) / d : 1, nz = d > 1e-4 ? (push.z - bz) / d : 0, s = inn ? -1 : 1; push.x = bx + nx * s * (r + 0.001); push.z = bz + nz * s * (r + 0.001); push.hit = b; moved = true;
    }
    treesNear(push.x, push.z, t => { const m = r + (t.r || trunkOf(t)), dx = push.x - t.x, dz = push.z - t.z, d = Math.hypot(dx, dz); if (d < m && y < heightAt(t.x, t.z) + (t.h || (t.r ? 1.3 : 6)) - (t.h ? 0.15 : 0)) { push.x = t.x + dx / (d || 1) * m; push.z = t.z + dz / (d || 1) * m; push.hit = t; moved = true; } });
    for (const o of W.round) { const m = r + o.r, dx = push.x - o.x, dz = push.z - o.z, d = Math.hypot(dx, dz); if (d < m && y < heightAt(o.x, o.z) + o.h) { push.x = o.x + dx / (d || 1) * m; push.z = o.z + dz / (d || 1) * m; push.hit = o; moved = true; } }
    for (const o of fences.get(key(Math.floor(push.x / BOX) + 1000, Math.floor(push.z / BOX) + 1000)) || none) { const ex = o.bx - o.ax, ez = o.bz - o.az, u = clamp(((push.x - o.ax) * ex + (push.z - o.az) * ez) / (ex * ex + ez * ez || 1)), qx = o.ax + ex * u, qz = o.az + ez * u, dx = push.x - qx, dz = push.z - qz, d = Math.hypot(dx, dz), m = r * 0.8; if (d < m && (o.low === undefined ? y < heightAt(qx, qz) + o.h - 0.12 : y > o.low - 0.6 && y < o.low + o.h - 0.12)) { push.x = qx + (d > 1e-4 ? dx / d : 1) * m; push.z = qz + (d > 1e-4 ? dz / d : 0) * m; push.hit = o; moved = true; } }
    if (!moved) break;
  }
  for (const b of W.bridges) { const s = onSpan(b, push.x, push.z), m = b.w / 2 - r; if (s.t > 1.5 && s.t < b.l - 1.5 && Math.abs(s.d) > m && Math.abs(s.d) < b.w / 2 + r && y > s.y - 0.9 && y < s.y + (b.walk ? 2.9 : 0.95) && y - heightAt(push.x, push.z) > 0.8 && !(b.k === 'castle' && joined(b, push.x, y, push.z, r))) { const k = Math.sign(s.d) * (Math.abs(s.d) < b.w / 2 ? m : b.w / 2 + r) - s.d; push.x += -b.uz * k; push.z += b.ux * k; } }
  // Too low to step up onto a porch or its stairs: back out by the nearest side.
  if (y < porchAt(push.x, push.z) - 0.75) for (const o of W.porches) {
    const t = (push.x - o.x) * o.nz - (push.z - o.z) * o.nx, s = (push.x - o.x) * o.nx + (push.z - o.z) * o.nz, tall = o.risers * 0.155; if (Math.abs(t) >= o.w / 2 || s <= -0.5 || s >= o.d + o.run || y >= o.y - Math.max(0, s - o.d) / o.run * tall - 0.75 || o.n === 'walk1' || o.n === 'bank1') continue;      // walls already guard the sidewalks over the tunnel's mouths
    const side = o.w / 2 + r - Math.abs(t), out = o.d + (tall ? o.run * clamp((o.y - y - 0.74) / tall) : 0) + r - s, k = Math.min(side, out); if (k > 1.5) continue;
    if (k === side) { push.x += o.nz * Math.sign(t) * k; push.z -= o.nx * Math.sign(t) * k; } else { push.x += o.nx * k; push.z += o.nz * k; } push.hit = o; break;
  }
  push.x = clamp(push.x, X0 + EDGE, X1 - EDGE); push.z = clamp(push.z, Z0 + EDGE, Z1 - EDGE); if (push.x !== x && (push.x === X0 + EDGE || push.x === X1 - EDGE) || push.z !== z && (push.z === Z0 + EDGE || push.z === Z1 - EDGE)) push.hit = 'edge';
  return push;
}
// What is solid at a point? Arrows and the sword use this. Returns 'ground', 'water', 'wall', 'tree' or null.
export function hitAt(x, y, z) {
  if (here.room) return here.room.hitAt(x, y, z);
  for (const t of W.tunnels) { const s = onSpan(t, x, z); if (s.t > -1 && s.t < t.l + 1 && Math.abs(s.d) < t.w / 2 && y < s.y + (t.face ? archAt(t, s.d) : t.h)) return y < s.y ? 'wall' : null; }
  const D = deckIn(x, z), g = D ? D.k.y : heightAt(x, z); if (y < g) return lakeAt(x, z) ? 'water' : 'ground'; const l = lakeAt(x, z); if (l && y < l.y) return 'water';
  if (y < porchAt(x, z)) return 'wall'; if (y < bankAt(x, z)) return 'ground';
  for (const b of buildingsNear(x, z)) if (b.k) { if (y < b.top && inBuilding(b, x, z) && deckSolid(b, x, y, z)) return 'wall'; } else if (y < b.top && !(b.u && y < b.b) && inBuilding(b, x, z) && y < roofAt(b, x, z)) return 'wall';
  for (const b of W.bridges) { const s = onSpan(b, x, z); if (s.t > 0 && s.t < b.l && Math.abs(s.d) < b.w / 2 && y < s.y && y > s.y - 0.9) return 'wall'; }
  let hit = null; treesNear(x, z, t => { if (!hit && Math.hypot(x - t.x, z - t.z) < (t.r || trunkOf(t)) && y < (t.r ? heightAt(t.x, t.z) + (t.h || 1.3) : t.h + 6 * t.s)) hit = t.r ? 'wall' : 'tree'; }); if (hit) return hit;
  for (const o of W.round) if (!o.soft && Math.abs(x - o.x) < o.r && Math.abs(z - o.z) < o.r && Math.hypot(x - o.x, z - o.z) < o.r && y < heightAt(o.x, o.z) + o.h) return 'wall';
  return null;
}
// Is this spot open air? The camera uses it to stay out of walls and hills.
export function openAt(x, y, z, below = null) {
  if (here.room) return here.room.openAt(x, y, z);
  if (below) { const s = onSpan(below, x, z); if (s.t > 0 && s.t < below.l) return Math.abs(s.d) < below.w / 2 - 0.12 && y > s.y + 0.15 && (y < s.y + (below.face ? archAt(below, s.d) : below.h) - 0.12 || inCut(below, s)); }
  if (y < Math.max(deckIn(x, z)?.k.y ?? heightAt(x, z), porchAt(x, z), bankAt(x, z)) + 0.25) return false;
  for (const b of buildingsNear(x, z)) if (b.k) { if (y < b.top + 0.1 && inBuilding(b, x, z) && (deckSolid(b, x, y, z) || deckSolid(b, x, y - 0.2, z) || deckSolid(b, x, y + 0.2, z))) return false; } else if (y < b.top + 0.15 && !(b.u && y < b.b - 0.2) && inBuilding(b, x, z) && y < roofAt(b, x, z) + 0.2) return false;
  return true;
}

// ---------- WHERE AM I? ----------
// Is there a path, a road, steps or a way up to a door here? r: how wide the thing is that would stand there.
let ways = null; const WIDE = 24;
export function onWay(x, z, r = 0) {
  if (!ways) {
    ways = new Map(); const add = (ax, az, bx, bz, half) => { const o = [ax, az, bx, bz, half]; for (let i = Math.floor((Math.min(ax, bx) - half - 2) / WIDE); i <= Math.floor((Math.max(ax, bx) + half + 2) / WIDE); i++) for (let j = Math.floor((Math.min(az, bz) - half - 2) / WIDE); j <= Math.floor((Math.max(az, bz) + half + 2) / WIDE); j++) { const k = key(i + 1000, j + 1000); ways.has(k) ? ways.get(k).push(o) : ways.set(k, [o]); } };
    for (const w of W.roads) if (!['stream', 'rail', 'pad'].includes(w.k)) for (let i = 1; i < w.p.length; i++) add(...w.p[i - 1], ...w.p[i], w.w / 2);
    for (const b of W.buildings) if (b.d && b.s) add(b.d[0], b.d[1], b.d[0] + b.d[2] * 5, b.d[1] + b.d[3] * 5, 1.1);
  }
  for (const [ax, az, bx, bz, half] of ways.get(key(Math.floor(x / WIDE) + 1000, Math.floor(z / WIDE) + 1000)) || none) { const ex = bx - ax, ez = bz - az, u = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)); if (Math.hypot(x - ax - ex * u, z - az - ez * u) < half + r) return true; }
  return false;
}
// The nearest spot with room for something r metres across, off every path.
export function clearOf(x, z, r) { if (!onWay(x, z, r)) return [x, z]; for (let d = 0.5; d < 12; d += 0.5) for (let i = 0; i < 16; i++) { const a = i * 0.3927, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (!onWay(u, v, r) && !buildingsNear(u, v).some(b => inBuilding(b, u, v))) return [u, v]; } return [x, z]; }
// The section of campus you are in: the one with the nearest hall, or the open ground you stand on.
export function sectionAt(x, z) {
  let best = null, bd = 130;
  for (const s of W.sections) for (const [gx, gz, r] of s.g) { const d = Math.hypot(x - gx, z - gz) - r; if (d < 0 && d * 0.35 + 60 < bd) { bd = d * 0.35 + 60; best = s.n; } }
  for (const b of W.halls) { const d = gap(b, x, z); if (d < bd) { bd = d; best = b.s; } }
  return best;
}
export const gap = (h, x, z) => { const b = h.box || h; return Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)); };
export function streetAt(x, z) { let best = null, bd = 26; for (const r of W.named) for (let i = 1; i < r.p.length; i++) { const [ax, az] = r.p[i - 1], ex = r.p[i][0] - ax, ez = r.p[i][1] - az, u = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)), d = Math.hypot(x - ax - ex * u, z - az - ez * u); if (d < bd) { bd = d; best = r.n; } } return best; }
const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (dx, dz) => DIRS[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8];
export const feet = m => { const f = m * 3.28084; return f > 1500 ? `${(f / 5280).toFixed(1)} miles` : `${Math.max(10, Math.round(f / 10) * 10)} feet`; };
