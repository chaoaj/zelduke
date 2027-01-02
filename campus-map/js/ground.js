// Paints what covers the ground: streets, paths, parking, sports fields. Grass is left see-through, and the ground's shader fills it in.
// One picture covers the whole map. Squares close to Bowers get a sharper picture of their own.
import * as THREE from 'three';
import { W, X0, X1, Z0, Z1 } from './world.js';

const C = { tar: '#54565a', lot: '#5d5f62', lane: '#606264', walk: '#b9b2a4', joint: 'rgba(80,72,60,.35)', curb: '#a9a498', trail: '#8a7355', bed: '#7b746b', line: 'rgba(246,243,232,.88)', yellow: '#d9a92e', wet: '#3f6a6b' };
const FILL = { lawn: 'rgba(150,190,84,.16)', wood: 'rgba(74,58,30,.50)', parking: C.lot, court: '#4c7a6a', sand: '#d5c294', football: '#5a7a52', turf: '#5f7d56', pitch: 'rgba(120,190,80,.30)', diamond: 'rgba(120,190,80,.26)', practice: 'rgba(120,190,80,.30)', track: '#a5533c', infield: '#63825a', pool: '#58b4d0', plaza: C.walk };
let boxes;

function path(x, p, close) { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); if (close) x.closePath(); }
function side(p, d) {                                         // the same line, moved d metres to one side
  return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; });
}
function line(x, p, w, c, dash, cap = 'butt') { path(x, p); x.lineWidth = w; x.strokeStyle = c; x.lineCap = cap; x.lineJoin = 'round'; x.setLineDash(dash || []); x.stroke(); }

// Everything that touches a square, found once and remembered.
function gather() {
  const box = (p, m) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return [a - m, b + m, c - m, d + m]; };
  boxes = { areas: W.areas.map(o => [box(o.p, 1), o]), roads: W.roads.map(o => [box(o.p, o.w), o]), houses: W.buildings.filter(o => !o.u).map(o => [[o.x0 - 3, o.x1 + 3, o.z0 - 3, o.z1 + 3], o]), cross: W.crossings.map(o => [box(o, 3), o]), fields: W.fields.map(f => { const a = f.a, m = f.k === 'diamond' ? 130 : Math.hypot(a[4], a[5]) / 2 + 4; return [[a[0] - m, a[0] + m, a[1] - m, a[1] + m], f]; }) };
}

/** Paint the square from (x0, z0), size metres wide and deep metres long, onto a canvas. fine: draw small things like parking lines. */
export function paint(cv, x0, z0, size, deep, fine) {
  if (!boxes) gather();
  const x = cv.getContext('2d'), k = cv.width / size, hit = ([[a, b, c, d]]) => a < x0 + size && b > x0 && c < z0 + deep && d > z0, get = n => boxes[n].filter(hit).map(b => b[1]);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, cv.height / deep, -x0 * k, -z0 * cv.height / deep);
  const roads = get('roads'), of = (...n) => roads.filter(r => n.includes(r.k)), areas = get('areas');
  const over = areas.filter(a => ['apron', 'gravel', 'drive', 'pavers', 'green'].includes(a.k));      // laid on top of lanes and parking, so these are painted last
  for (const a of areas) { if (over.includes(a)) continue; path(x, a.p, true); x.fillStyle = FILL[a.k]; x.fill(); if (a.k === 'track') lanes(x, a.p); }
  for (const f of boxes.fields.filter(hit).map(b => b[1])) field(x, f);
  for (const r of of('stream')) { line(x, r.p, r.w + 1.6, 'rgba(96,84,58,.7)', null, 'round'); line(x, r.p, r.w, C.wet, null, 'round'); }
  for (const r of of('rail')) { line(x, r.p, 4.4, C.bed, null, 'round'); if (fine) { line(x, r.p, 2.5, '#4d3f33', [0.24, 0.34]); for (const d of [-0.72, 0.72]) line(x, side(r.p, d), 0.13, '#c9c4bd'); } else line(x, r.p, 1.6, '#574c42'); }
  for (const r of of('trail')) line(x, r.p, r.w, C.trail, null, 'round');
  for (const r of of('walk')) line(x, r.p, r.w + 0.3, 'rgba(70,66,52,.35)', null, 'round');
  for (const r of of('walk')) line(x, r.p, r.w, C.walk, null, 'round');
  for (const r of of('walk')) if (r.m) line(x, r.p, r.w - 0.3, '#cbc5b7');      // the main walk through the Village: pale concrete in big slabs
  if (fine) for (const r of of('walk')) { line(x, r.p, r.w, C.joint, r.m ? [0.08, 3.4] : [0.07, 1.75]); if (r.m) line(x, side(r.p, r.w * 0.17), 0.07, C.joint); }
  for (const r of of('steps')) { line(x, r.p, r.w, '#a8a090'); line(x, r.p, r.w, 'rgba(60,54,44,.55)', [0.1, 0.32]); }
  for (const [w, c] of [[0.4, C.curb], [0, C.lane]]) for (const r of of('lane')) if (r.d) line(x, r.p, r.w + w, c, null, 'round');      // house driveways first, so the curb of the street runs across them
  for (const r of of('street')) line(x, r.p, r.w + 0.7, C.curb, null, 'round');
  for (const r of of('lane', 'aisle')) if (!r.d) line(x, r.p, r.w + 0.4, r.k === 'lane' ? C.curb : C.lot, null, 'round');
  for (const r of of('aisle')) line(x, r.p, r.w, C.lot, null, 'round');
  for (const r of of('lane')) if (!r.d) line(x, r.p, r.w, C.lane, null, 'round');
  for (const r of of('street', 'freeway')) line(x, r.p, r.w, C.tar, null, 'round');
  for (const r of of('pad')) {                               // asphalt laid between the rails, where a path crosses the tracks
    line(x, r.p, r.w, '#45474a'); const [a, b] = [r.p[0], r.p[r.p.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l * r.w / 2, (b[1] - a[1]) / l * r.w / 2]; x.save(); path(x, [[a[0] - u[1], a[1] + u[0]], [a[0] + u[1], a[1] - u[0]], [b[0] + u[1], b[1] - u[0]], [b[0] - u[1], b[1] + u[0]]], true); x.clip(); for (const t of of('rail')) for (const d of [-0.72, 0.72]) line(x, side(t.p, d), 0.13, '#c9c4bd'); x.restore();
  }
  if (fine) {
    // Parking spaces: white lines on both sides of each driving lane, but only inside a parking lot.
    const lots = areas.filter(a => a.k === 'parking'); if (lots.length) { x.save(); x.beginPath(); for (const a of lots) { x.moveTo(...a.p[0]); for (const q of a.p) x.lineTo(...q); x.closePath(); } x.clip(); for (const r of of('aisle')) for (const s of [-1, 1]) line(x, side(r.p, s * (r.w / 2 + 2.6)), 4.9, C.line, [0.11, 2.64]); x.restore(); for (const r of of('aisle')) line(x, r.p, r.w, C.lot, null, 'round'); }
    for (const r of of('street')) if (r.two) for (const d of [-0.12, 0.12]) line(x, side(r.p, d), 0.1, C.yellow);
    for (const r of of('street')) if (r.two && r.w > 11) for (const d of [-r.w / 2 + 0.5, r.w / 2 - 0.5]) line(x, side(r.p, d), 0.1, C.line);
    for (const r of of('freeway')) { line(x, side(r.p, 1.2), 0.14, C.line, [3, 9]); line(x, side(r.p, -r.w / 2 + 1.4), 0.14, C.yellow); line(x, side(r.p, r.w / 2 - 2.6), 0.14, C.line); }
    for (const c of get('cross')) { const l = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) || 1, u = [(c[1][0] - c[0][0]) / l, (c[1][1] - c[0][1]) / l]; for (let t = 0.7; t < l - 0.5; t += 1.15) { const m = [c[0][0] + u[0] * t, c[0][1] + u[1] * t]; line(x, [[m[0] - u[1] * 1.4, m[1] + u[0] * 1.4], [m[0] + u[1] * 1.4, m[1] - u[0] * 1.4]], 0.6, C.line); } }
  }
  x.setLineDash([]); for (const a of over) { path(x, a.p, true); if (a.k === 'green') { x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'source-over'; continue; } x.fillStyle = { gravel: '#a89f8d', drive: '#6a6b6d', pavers: '#84878a' }[a.k] || C.walk; x.fill(); if (a.k === 'pavers') slabs(x); if (fine && a.k === 'apron') { x.lineWidth = 0.12; x.strokeStyle = C.curb; x.stroke(); } }
  for (const b of get('houses')) { path(x, b.p, true); for (const [w, a] of fine ? [[2.6, 0.10], [1.4, 0.14], [0.6, 0.2]] : [[1.6, 0.2]]) { x.lineWidth = w; x.strokeStyle = `rgba(38,34,26,${a})`; x.stroke(); } x.fillStyle = '#6b675f'; x.fill(); }
}

// The courtyard's paving: dark squares in a net of pale bands, lined up with the building.
function slabs(x) { const { mid, run } = W.fronts['the courtyard'], at = (a, b) => [mid[0] + run[0] * a - run[1] * b, mid[1] + run[1] * a + run[0] * b]; x.save(); x.clip(); for (let i = -10; i <= 11; i++) line(x, [at(i * 3.3, -24), at(i * 3.3, 16)], 0.42, C.walk); for (let i = -7; i <= 4; i++) line(x, [at(-34, i * 3.3 + 0.3), at(37, i * 3.3 + 0.3)], 0.42, C.walk); x.restore(); }
function lanes(x, p) { for (let i = 1; i < 7; i++) line(x, side([p[p.length - 2], ...p, p[1]], -i * 1.1).slice(1, -1), 0.07, C.line); }
// The lines on a sports field. at(s, t): s metres along the field and t metres across it, from the middle.
function field(x, { k, a, blue }) {
  if (k === 'diamond') return diamond(x, a);
  const [cx, cz, ux, uz, L, B] = a, at = (s, t) => [cx + ux * s - uz * t, cz + uz * s + ux * t], rect = (s0, s1, t0, t1) => [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1), at(s0, t0)], l = (...q) => line(x, q.map(c => at(...c)), 0.12, C.line), box = (...q) => line(x, rect(...q), 0.12, C.line), fill = (c, ...q) => { path(x, rect(...q), true); x.fillStyle = c; x.fill(); };
  const arc = (s, t, r, from = 0, to = Math.PI * 2) => { const turn = Math.atan2(uz, ux), c = at(s, t); x.beginPath(); x.arc(c[0], c[1], r, turn + from, turn + to); x.lineWidth = 0.12; x.strokeStyle = C.line; x.setLineDash([]); x.stroke(); }, h = L / 2, w = B / 2;
  if (k === 'stadium' || k === 'american_football') {        // a line every five yards. The stadium has purple end zones
    const Y = 0.9144, s0 = -60 * Y, W2 = Math.min(w - 0.4, 24.4); if (k === 'stadium') { fill('#4a2480', s0, s0 + 10 * Y, -W2, W2); fill('#4a2480', -s0 - 10 * Y, -s0, -W2, W2); for (let i = 1; i < 10; i += 2) fill('rgba(255,255,255,.06)', s0 + (10 + i * 10) * Y, s0 + (20 + i * 10) * Y, -W2, W2); }
    for (let i = 0; i <= 20; i++) l([s0 + (10 + i * 5) * Y, -W2], [s0 + (10 + i * 5) * Y, W2]); for (let i = 1; i < 100; i++) for (const t of [-W2 + 0.6, -3, 3, W2 - 0.6]) l([s0 + (10 + i) * Y, t - 0.3], [s0 + (10 + i) * Y, t + 0.3]); line(x, rect(s0, -s0, -W2, W2), 0.3, C.line);
  } else if (k === 'soccer') { box(-h, h, -w, w); l([0, -w], [0, w]); arc(0, 0, Math.min(9.15, w * 0.3)); for (const e of [-1, 1]) { const b = Math.min(16.5, L * 0.16), g = Math.min(5.5, L * 0.055), bw = Math.min(20.15, w * 0.62), gw = Math.min(9.16, w * 0.3); box(...(e < 0 ? [-h, -h + b] : [h - b, h]), -bw, bw); box(...(e < 0 ? [-h, -h + g] : [h - g, h]), -gw, gw); } }
  else if (k === 'field_hockey') { box(-h, h, -w, w); for (const s of [-h * 0.5, 0, h * 0.5]) l([s, -w], [s, w]); arc(-h, 0, 14.6, -Math.PI / 2, Math.PI / 2); arc(h, 0, 14.6, Math.PI / 2, Math.PI * 1.5); }
  else if (k === 'tennis' || k === 'pickleball') { const c = k === 'tennis' ? [11.89, 5.49, 4.11, 6.4] : [6.7, 3.05, 3.05, 2.13], z = Math.min(1, h * 0.92 / c[0], w * 0.92 / c[1]), [a1, b1, b2, s1] = c.map(q => q * z); fill('#7d8152', -h - 1.5, h + 1.5, -w, w); fill('#574a78', -a1, a1, -b1, b1); box(-a1, a1, -b1, b1); box(-a1, a1, -b2, b2); box(-s1, s1, -b2, b2); l([-s1, 0], [s1, 0]); }
  else if (k === 'sand') { fill('#cdb98a', -h - 0.3, h + 0.3, -w - 0.3, w + 0.3); }      // js/sand.js puts the sand, the lines and the net on top
  else if (k === 'basketball') { fill(blue ? '#4f7fae' : '#83878a', -h, h, -w, w); box(-h, h, -w, w); l([0, -w], [0, w]); arc(0, 0, 1.8); for (const e of [-1, 1]) { box(...(e < 0 ? [-h, -h + 5.8] : [h - 5.8, h]), -2.4, 2.4); arc(e * (h - 5.8), 0, 1.8); arc(e * (h - 1.2), 0, Math.min(6.7, w - 0.4), e < 0 ? -Math.PI / 2 : Math.PI / 2, e < 0 ? Math.PI / 2 : Math.PI * 1.5); } }
  else box(-h * 0.9, h * 0.9, -w * 0.85, w * 0.85);
}
// Baseball and softball: a dirt infield, bases, a mound and two foul lines.
function diamond(x, [hx, hz, ax, az, bx, bz, base, dirt, la, lb]) {
  const at = (p, q) => [hx + ax * p + bx * q, hz + az * p + bz * q], disc = (c, r, f) => { x.beginPath(); x.arc(c[0], c[1], r, 0, 7); x.fillStyle = f; x.fill(); }, soil = '#b98f60', m = base * 0.471, a0 = Math.atan2(az, ax), a1 = Math.atan2(bz, bx); x.setLineDash([]);
  if (dirt) { let d = a1 - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); const c = at(m * 0.95, m * 0.95); x.save(); x.beginPath(); x.moveTo(hx, hz); x.arc(hx, hz, base * 2.4, a0 - Math.sign(d) * 0.05, a1 + Math.sign(d) * 0.05, d < 0); x.closePath(); x.clip(); disc(c, dirt, soil); x.restore(); if (base > 20) { path(x, [at(2.5, 2.5), at(base - 2, 2.5), at(base - 2, base - 2), at(2.5, base - 2)], true); x.fillStyle = '#4f7f3a'; x.fill(); } } else for (const c of [at(base, 0), at(base, base), at(0, base)]) disc(c, 4, soil);
  disc([hx, hz], 4, soil); disc(at(m, m), base > 20 ? 2.7 : 2.4, soil); for (const [d, e, l] of [[1, 0, la], [0, 1, lb]]) line(x, [at(0, 0), at(d * l, e * l)], 0.13, C.line);
  for (const c of [at(base, 0), at(base, base), at(0, base), at(0, 0)]) { path(x, [[c[0] - 0.24, c[1]], [c[0], c[1] - 0.24], [c[0] + 0.24, c[1]], [c[0], c[1] + 0.24]], true); x.fillStyle = '#fff'; x.fill(); }
}

export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function texture(cv, sharp) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.flipY = false; t.anisotropy = sharp; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
export function whole(width) { const c = canvas(width, Math.round(width * (Z1 - Z0) / (X1 - X0))); paint(c, X0, Z0, X1 - X0, Z1 - Z0, false); return c; }
