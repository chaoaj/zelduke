// Paints what covers the ground: streets, paths, parking, sports fields. Grass is left see-through, and the ground's shader fills it in.
// One picture covers the whole map. Squares close to Bowers get a sharper picture of their own.
import * as THREE from 'three';
import { W, X0, X1, Z0, Z1 } from './world.js';

const C = { tar: '#54565a', lot: '#5d5f62', lane: '#606264', walk: '#b9b2a4', joint: 'rgba(80,72,60,.35)', curb: '#a9a498', trail: '#8a7355', bed: '#7b746b', line: 'rgba(246,243,232,.88)', yellow: '#d9a92e', wet: '#3f6a6b' };
const FILL = { lawn: 'rgba(150,190,84,.16)', wood: 'rgba(74,58,30,.50)', parking: C.lot, court: '#4c7a6a', sand: '#d5c294', football: '#3d8a3f', pitch: 'rgba(120,190,80,.30)', diamond: 'rgba(120,190,80,.26)', track: '#a5533c', infield: '#4b8f45', pool: '#58b4d0', plaza: C.walk };
let boxes;

function path(x, p, close) { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); if (close) x.closePath(); }
function side(p, d) {                                         // the same line, moved d metres to one side
  return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; });
}
function line(x, p, w, c, dash, cap = 'butt') { path(x, p); x.lineWidth = w; x.strokeStyle = c; x.lineCap = cap; x.lineJoin = 'round'; x.setLineDash(dash || []); x.stroke(); }

// Everything that touches a square, found once and remembered.
function gather() {
  const box = (p, m) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return [a - m, b + m, c - m, d + m]; };
  boxes = { areas: W.areas.map(o => [box(o.p, 1), o]), roads: W.roads.map(o => [box(o.p, o.w), o]), houses: W.buildings.map(o => [[o.x0 - 3, o.x1 + 3, o.z0 - 3, o.z1 + 3], o]), cross: W.crossings.map(o => [box(o, 3), o]) };
}

/** Paint the square from (x0, z0), size metres wide and deep metres long, onto a canvas. fine: draw small things like parking lines. */
export function paint(cv, x0, z0, size, deep, fine) {
  if (!boxes) gather();
  const x = cv.getContext('2d'), k = cv.width / size, hit = ([[a, b, c, d]]) => a < x0 + size && b > x0 && c < z0 + deep && d > z0, get = n => boxes[n].filter(hit).map(b => b[1]);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, cv.height / deep, -x0 * k, -z0 * cv.height / deep);
  const roads = get('roads'), of = (...n) => roads.filter(r => n.includes(r.k)), areas = get('areas');
  for (const a of areas) { path(x, a.p, true); x.fillStyle = FILL[a.k]; x.fill(); if (fine) marks(x, a); }
  for (const r of of('stream')) { line(x, r.p, r.w + 1.6, 'rgba(96,84,58,.7)', null, 'round'); line(x, r.p, r.w, C.wet, null, 'round'); }
  for (const r of of('rail')) { line(x, r.p, 4.4, C.bed, null, 'round'); if (fine) { line(x, r.p, 2.5, '#4d3f33', [0.24, 0.34]); for (const d of [-0.72, 0.72]) line(x, side(r.p, d), 0.13, '#c9c4bd'); } else line(x, r.p, 1.6, '#574c42'); }
  for (const r of of('trail')) line(x, r.p, r.w, C.trail, null, 'round');
  for (const r of of('walk')) line(x, r.p, r.w + 0.3, 'rgba(70,66,52,.35)', null, 'round');
  for (const r of of('walk')) line(x, r.p, r.w, C.walk, null, 'round');
  if (fine) for (const r of of('walk')) line(x, r.p, r.w, C.joint, [0.07, 1.75]);
  for (const r of of('steps')) { line(x, r.p, r.w, '#a8a090'); line(x, r.p, r.w, 'rgba(60,54,44,.55)', [0.1, 0.32]); }
  for (const r of of('street')) line(x, r.p, r.w + 0.7, C.curb, null, 'round');
  for (const r of of('lane', 'aisle')) line(x, r.p, r.w + 0.4, r.k === 'lane' ? C.curb : C.lot, null, 'round');
  for (const r of of('aisle')) line(x, r.p, r.w, C.lot, null, 'round');
  for (const r of of('lane')) line(x, r.p, r.w, C.lane, null, 'round');
  for (const r of of('street', 'freeway')) line(x, r.p, r.w, C.tar, null, 'round');
  if (fine) {
    // Parking spaces: white lines on both sides of each driving lane, but only inside a parking lot.
    const lots = areas.filter(a => a.k === 'parking'); if (lots.length) { x.save(); x.beginPath(); for (const a of lots) { x.moveTo(...a.p[0]); for (const q of a.p) x.lineTo(...q); x.closePath(); } x.clip(); for (const r of of('aisle')) for (const s of [-1, 1]) line(x, side(r.p, s * (r.w / 2 + 2.6)), 4.9, C.line, [0.11, 2.64]); x.restore(); for (const r of of('aisle')) line(x, r.p, r.w, C.lot, null, 'round'); }
    for (const r of of('street')) if (r.two) for (const d of [-0.12, 0.12]) line(x, side(r.p, d), 0.1, C.yellow);
    for (const r of of('street')) if (r.two && r.w > 11) for (const d of [-r.w / 2 + 0.5, r.w / 2 - 0.5]) line(x, side(r.p, d), 0.1, C.line);
    for (const r of of('freeway')) { line(x, side(r.p, 1.2), 0.14, C.line, [3, 9]); line(x, side(r.p, -r.w / 2 + 1.4), 0.14, C.yellow); line(x, side(r.p, r.w / 2 - 2.6), 0.14, C.line); }
    for (const c of get('cross')) { const l = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) || 1, u = [(c[1][0] - c[0][0]) / l, (c[1][1] - c[0][1]) / l]; for (let t = 0.7; t < l - 0.5; t += 1.15) { const m = [c[0][0] + u[0] * t, c[0][1] + u[1] * t]; line(x, [[m[0] - u[1] * 1.4, m[1] + u[0] * 1.4], [m[0] + u[1] * 1.4, m[1] - u[0] * 1.4]], 0.6, C.line); } }
  }
  x.setLineDash([]); for (const b of get('houses')) { path(x, b.p, true); for (const [w, a] of fine ? [[2.6, 0.10], [1.4, 0.14], [0.6, 0.2]] : [[1.6, 0.2]]) { x.lineWidth = w; x.strokeStyle = `rgba(38,34,26,${a})`; x.stroke(); } x.fillStyle = '#6b675f'; x.fill(); }
}

function marks(x, a) {
  const p = a.p, len = i => Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
  if (a.k === 'football' && p.length === 5) {                 // a line every five yards, and purple end zones
    let o = p[0], u, v, L, B; const e0 = [p[1][0] - p[0][0], p[1][1] - p[0][1]], e1 = [p[2][0] - p[1][0], p[2][1] - p[1][1]], l0 = len(0), l1 = len(1);
    if (l0 > l1) { u = e0.map(q => q / l0); v = e1.map(q => q / l1); L = l0; B = l1; } else { o = p[1]; u = e1.map(q => q / l1); v = e0.map(q => -q / l0); L = l1; B = l0; }
    const at = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t], Y = 0.9144, s0 = (L - 120 * Y) / 2; x.setLineDash([]);
    for (const s of [s0, s0 + 110 * Y]) { path(x, [at(s, 0.6), at(s + 10 * Y, 0.6), at(s + 10 * Y, B - 0.6), at(s, B - 0.6)], true); x.fillStyle = '#4a2480'; x.fill(); }
    for (let i = 0; i < 10; i++) if (i % 2) { path(x, [at(s0 + (10 + i * 10) * Y, 0.6), at(s0 + (20 + i * 10) * Y, 0.6), at(s0 + (20 + i * 10) * Y, B - 0.6), at(s0 + (10 + i * 10) * Y, B - 0.6)], true); x.fillStyle = 'rgba(255,255,255,.05)'; x.fill(); }
    for (let i = 0; i <= 20; i++) line(x, [at(s0 + (10 + i * 5) * Y, 0.6), at(s0 + (10 + i * 5) * Y, B - 0.6)], 0.16, C.line);
    line(x, [at(s0, 0.6), at(s0 + 120 * Y, 0.6), at(s0 + 120 * Y, B - 0.6), at(s0, B - 0.6), at(s0, 0.6)], 0.3, C.line);
  } else if (a.k === 'track') for (let i = 1; i < 6; i++) line(x, side([...p, p[1]], -i * 1.15), 0.07, C.line);
  else if ((a.k === 'court' || a.k === 'pitch') && p.length === 5) { const m = p.slice(0, 4).reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4], [0, 0]), q = p.map(c => [m[0] + (c[0] - m[0]) * 0.93, m[1] + (c[1] - m[1]) * 0.93]), h = (i, j) => [(q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2]; line(x, q, 0.12, C.line); len(0) > len(1) ? line(x, [h(0, 1), h(2, 3)], 0.12, C.line) : line(x, [h(1, 2), h(3, 0)], 0.12, C.line); }
}

export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function texture(cv, sharp) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.flipY = false; t.anisotropy = sharp; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
export function whole(width) { const c = canvas(width, Math.round(width * (Z1 - Z0) / (X1 - X0))); paint(c, X0, Z0, X1 - X0, Z1 - Z0, false); return c; }
