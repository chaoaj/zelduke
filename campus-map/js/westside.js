// The smaller buildings west of South Main Street and on West Grace Street, from Google Street View: JMAC 5, Taaza 2.0, the houses on South Main Street,
// the Artworks Gallery, the Studio Center, University Services and its annex, and the low office on the tracks. Walls and roofs come from tools/build_world.py.
// Each one has its own space: x runs along its front (to the right as you face it), y is up from its ground floor, and +z comes out of the front.
import * as THREE from 'three';
import { later } from './regions.js';
import { W, heightAt, wall } from './world.js';
import { mergeGeometries } from './merge.js';
import { stoneWork, hip, GLASS, BRICK } from './shapes.js';
import { board } from './tunnel.js';

const WHITE = '#e8e6df', TRIM = '#cfc9ba', LAMP = '#fff1cc', DARK = '#26292c', PAVE = '#b5b0a3', SMOKED = '#1f262c';

/** Tools for drawing on a building from its front: windows, doors, awnings, roofs. js/houses.js uses them too. */
export function kit({ paint, box, cyl, bar }) {
  const group = new THREE.Group(), shrubs = [], mat = stoneWork();
  const build = (name, draw) => {
    const F = typeof name === 'string' ? W.fronts[name] : name; if (!F) return; later(typeof name === 'string' ? name : F.name || 'a house', F.mid[0], F.mid[1], 30, () => { F.run ??= [Math.cos(F.yaw), -Math.sin(F.yaw)]; const g = [], turn = Math.atan2(-F.run[1], F.run[0]);
    const at = (a, b) => [F.mid[0] + F.run[0] * a - F.run[1] * b, F.mid[1] + F.run[1] * a + F.run[0] * b], land = (a, b) => heightAt(...at(a, b)) - F.y, put = (...q) => { for (const o of q) g.push(o.rotateY(turn).translate(F.mid[0], F.y, F.mid[1])); };
    // Work on one wall at a time: x runs right from its left end, and z comes out of it.
    const side = (x0, z0, t = 0) => (...q) => put(...q.map(o => o.rotateY(t).translate(x0, 0, z0)));
    const add = (o, a, y, b, t = 0) => { const [x, z] = at(a, b); o.rotation.y = turn + t; o.position.set(x, F.y + y, z); group.add(o); }, bush = (kind, a, b, s) => { const [x, z] = at(a, b); shrubs.push([kind, x, heightAt(x, z) - 0.05, z, s]); };
    const post = (a, b, r, h) => { const [x, z] = at(a, b); W.round.push({ x, z, r, h }); }, fence = (a0, b0, a1, b1, h = 1) => wall(...at(a0, b0), ...at(a1, b1), h);
    draw({ F, put, at, land, side, add, bush, post, fence, g }); for (const q of g) if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); if (!g.length) return;
    const m = new THREE.Mesh(mergeGeometries(g), mat); m.castShadow = m.receiveShadow = true; group.add(m); }, group, shrubs);
  };
  // A window: nx panes by ny in a frame, with a sill and maybe shutters.
  const window = (P, x, w, y0, y1, { nx = 2, ny = 2, frame = WHITE, sill = TRIM, shut, glass = GLASS, z = 0 } = {}) => {
    P(box(w + 0.14, y1 - y0 + 0.14, 0.1, x, (y0 + y1) / 2, z + 0.05, frame)); const a = w / nx, b = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) P(box(a - 0.05, b - 0.05, 0.1, x - w / 2 + (i + 0.5) * a, y0 + (j + 0.5) * b, z + 0.07, glass)); if (sill) P(box(w + 0.3, 0.1, 0.2, x, y0 - 0.12, z + 0.09, sill));
    if (shut) for (const e of [-1, 1]) { P(box(w * 0.42, y1 - y0 + 0.1, 0.07, x + e * (w * 0.71 + 0.1), (y0 + y1) / 2, z + 0.05, shut)); for (let y = y0 + 0.12; y < y1; y += 0.16) P(box(w * 0.34, 0.025, 0.09, x + e * (w * 0.71 + 0.1), y, z + 0.055, shut)); }
  };
  const leaf = (P, x, w, h, c, frame = WHITE) => P(box(w + 0.24, h + 0.14, 0.12, x, h / 2 + 0.03, 0.06, frame), box(w, h, 0.14, x, h / 2, 0.08, c), box(0.06, 0.22, 0.2, x + w * 0.36, 1.0, 0.1, '#c9ccce'));
  const pipe = (P, x, h, y0 = 0, c = WHITE) => P(cyl(0.055, 0.055, h - y0, x, (h + y0) / 2, 0.12, c, 8));
  const slope = (pts, c) => { const q = new THREE.BufferGeometry(), v = []; for (let i = 2; i < pts.length; i++) v.push(...pts[0], ...pts[i - 1], ...pts[i]); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); return paint(q, c); };
  // An awning that slopes down and out from the wall.
  const awning = (P, x, y, w, c, d = 1.1, h = 0.75) => P(slope([[x - w / 2, y - h, d], [x + w / 2, y - h, d], [x + w / 2, y, 0.05], [x - w / 2, y, 0.05]], c), slope([[x - w / 2, y - h, 0.05], [x - w / 2, y - h, d], [x - w / 2, y, 0.05]], c), slope([[x + w / 2, y - h, d], [x + w / 2, y - h, 0.05], [x + w / 2, y, 0.05]], c), slope([[x - w / 2, y - h, 0.05], [x + w / 2, y - h, 0.05], [x + w / 2, y - h, d], [x - w / 2, y - h, d]], c));
  return { group, shrubs, build, window, leaf, pipe, slope, awning };
}

export function makeWestside(tools) {
  const { paint, box, cyl, bar } = tools, { group, shrubs, build, window, leaf, pipe, slope, awning } = kit(tools);

  // ---------- JMAC 5 ----------
  build('JMAC 5', ({ F, side, put, bush }) => {
    const h = F.half, d = F.deep, E = 2.75, top = E + 0.24 * (h + 0.0), P = side(0, 0), R = side(h, 0, Math.PI / 2), L = side(-h, -d, -Math.PI / 2), B = side(h, -d, Math.PI);
    P(slope([[-h - 0.45, E - 0.12, 0.07], [h + 0.45, E - 0.12, 0.07], [0, top + 0.1, 0.07]], WHITE)); B(slope([[-h - 0.45, E - 0.12, 0.07].map((v, i) => i ? v : v + h), [h * 2 + 0.45, E - 0.12, 0.07], [h, top + 0.1, 0.07]], WHITE));
    for (const e of [-1, 1]) { put(slope(e > 0 ? [[0, top + 0.16, 0.55], [h + 0.5, E + 0.02, 0.55], [h + 0.5, E - 0.2, 0.55], [0, top - 0.06, 0.55]].reverse() : [[0, top + 0.16, 0.55], [-h - 0.5, E + 0.02, 0.55], [-h - 0.5, E - 0.2, 0.55], [0, top - 0.06, 0.55]], '#3d3733')); }
    // The glass corner, where the way in is.
    P(box(3.3, E - 0.1, 0.14, h - 1.65, E / 2, 0.05, WHITE)); for (const [x, w] of [[h - 2.7, 1.05], [h - 0.45, 0.8]]) P(box(w, 2.4, 0.16, x, 1.35, 0.07, GLASS)); leaf(P, h - 1.45, 0.92, 2.15, GLASS); R(box(2.4, E - 0.1, 0.14, 1.2, E / 2, 0.05, WHITE)); for (const x of [0.62, 1.78]) R(box(1.0, 2.4, 0.16, x, 1.35, 0.07, GLASS)); pipe(P, h - 3.5, E); pipe(R, 2.6, E); pipe(P, -h + 0.2, E);
    for (const x of [-6.2, -2.6, 1.4]) window(P, x, 1.9, 1.0, 2.2, { nx: 3, ny: 1 }); for (let x = 4.6; x < d - 1; x += 3.3) { window(R, x, 1.5, 1.0, 2.2, { nx: 2, ny: 1 }); window(L, x, 1.5, 1.0, 2.2, { nx: 2, ny: 1 }); } for (const x of [3, 8.7, 14.4]) window(B, x, 1.5, 1.0, 2.2, { nx: 2, ny: 1 });
    put(box(1.7, 0.3, 1.6, h - 1.45, -0.12, 0.8, PAVE)); for (const [a, b, k, s] of [[-7.4, 1.6, 'juniper', 1.7], [-4.6, 2.2, 'juniper', 1.9], [-1.4, 1.8, 'juniper', 1.8], [1.6, 1.7, 'round', 1.4], [3.8, 1.3, 'low', 1.0]]) bush(k, a, b, s);
  });

  // ---------- TAAZA 2.0 ----------
  build('Taaza 2.0', ({ F, put, side, add, post, land, bush }) => {
    const P = side(0, 0), CAP = '#3a2d28', sm = { nx: 4, ny: 1, frame: '#2b2624', sill: null, glass: SMOKED }; window(P, -4.6, 5.2, 0.95, 2.65, sm); window(P, 6.0, 5.4, 0.95, 2.65, sm); put(box(21.6, 0.16, 0.5, 1.7, 4.28, -0.12, CAP));
    P(box(3.0, 2.95, 0.12, -0.2, 1.48, 0.03, '#17191b'), box(0.35, 3.3, 0.5, -1.85, 1.65, 0.1, BRICK), box(0.35, 3.3, 0.5, 1.45, 1.65, 0.1, BRICK), box(1.02, 2.15, 0.2, -0.7, 1.08, 0.08, GLASS), box(1.02, 2.15, 0.2, 0.45, 1.08, 0.08, GLASS), box(0.06, 2.2, 0.26, -0.12, 1.1, 0.08, '#8d9296'), box(3.4, 0.1, 1.5, -0.2, -0.02, 0.8, PAVE));
    P(box(3.7, 0.95, 0.12, -3.9, 3.42, 0.12, '#e9e7e2')); add(board(['TAAZA 2.0'], 3.5, 0.78, '#5a1f2b', '#f1efe9'), -3.9, 3.42, 0.2);
    for (const [a, b, r, up, k] of F.drums) { put(cyl(r + 0.05, r + 0.05, 0.2, a, up + 0.08, b, k === 'dark' ? '#2f3338' : CAP, 40)); if (k === 'dark') put(cyl(r + 0.03, r + 0.03, up - 3.4, a, (up + 3.4) / 2, b, '#3b4047', 40)); }
    // The sign by the road: a half-round top on two brick piers, with a board for messages.
    const X = 5.4, Z = 12.6, y = land(X, Z); put(box(0.5, 3.3, 0.5, X - 0.75, y + 1.4, Z, BRICK), box(0.5, 3.3, 0.5, X + 0.75, y + 1.4, Z, BRICK), box(2.6, 0.75, 0.42, X, y + 3.25, Z, '#dcd9d0'), box(2.7, 0.08, 0.5, X, y + 3.66, Z, '#2f3338')); const s = new THREE.Shape(); s.absarc(0, 0, 1.3, 0, Math.PI); put(paint(new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: false, curveSegments: 28 }).translate(X, y + 3.7, Z - 0.18), '#2f3338'));
    for (const e of [1, -1]) { add(board(['INDIAN CUISINE'], 2.4, 0.55, '#26292c', '#e4e1d8'), X, y + 3.25, Z + e * 0.225, e > 0 ? 0 : Math.PI); add(board(['TAAZA', '2.0'], 1.35, 0.85, '#f6ecd2', '#5a1f2b'), X, y + 4.2, Z + e * 0.2, e > 0 ? 0 : Math.PI); } post(X, Z, 1.1, 4.5); for (const a of [8.6, 10.2, 11.8]) bush('plum', a, 2.6, 0.9);
  });

  // ---------- THE HOUSES ----------
  const houses = { '1077 South Main': { frame: WHITE, door: '#33302e', pots: [0], south: 1 }, 'the tan brick house': { frame: WHITE, door: '#dcd8cc', shut: '#22252a', pots: [-2.6, 2.6], dentil: 1 }, 'the house with green shutters': { frame: WHITE, door: '#25573d', shut: '#25573d', pots: [-99] }, 'Campus Catholic Ministries': {} };
  for (const [name, o] of Object.entries(houses)) build(name, ({ F, side, put, bush, land }) => {
    const [m0, m1] = F.main, mid = (m0 + m1) / 2, w = m1 - m0, E = F.eave, d = F.deep, P = side(mid, 0), top = E + F.pitch * d / 2, B = side(mid, -d, Math.PI);
    const chimney = (x, z, y0, y1) => put(box(0.95, y1 - y0, 0.75, x, (y0 + y1) / 2, z, BRICK), box(1.1, 0.14, 0.9, x, y1 + 0.02, z, '#a9a294'));
    // A small window with its own roof, standing on the slope.
    const dormer = (x, z, y, roof, wd = 1.15, hd = 1.35) => { put(box(wd + 0.3, hd + 0.3, 2.4, x, y + hd / 2, z - 1.2, WHITE)); window(side(x, z), 0, wd - 0.25, y + 0.15, y + hd - 0.05, { sill: null, ny: 2 }); const r = (wd + 0.7) / 2, h0 = y + hd + 0.12, h1 = h0 + r * 0.95; for (const e of [-1, 1]) { const q = [[x, h1, z + 0.25], [x + e * r, h0, z + 0.25], [x + e * r, h0, z - 2.8], [x, h1, z - 2.8]]; put(slope(e > 0 ? q : [...q].reverse(), roof)); } put(slope([[x - r, h0, z + 0.12], [x + r, h0, z + 0.12], [x, h1, z + 0.12]], WHITE)); };
    if (F.like === 'cape') {
      const roof = name === '1077 South Main' ? '#5c646c' : '#565e68', n = Math.max(1, Math.round((w / 2 - 1.4) / 2.6)); for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const x = e * (1.5 + (i + 0.5) * (w / 2 - 1.7) / n); window(P, x, 1.15, 0.75, 2.35, { shut: o.shut, frame: o.frame, ny: 3 }); window(B, x, 1.0, 0.95, 2.3); }
      for (const x of [-w * 0.32, 0, w * 0.32]) dormer(mid + x, -0.85, E + 0.75, roof); P(box(w + 0.3, 0.22, 0.3, 0, E - 0.08, 0.14, WHITE)); if (o.dentil) for (let x = -w / 2; x < w / 2; x += 0.42) P(box(0.2, 0.16, 0.14, x, E - 0.28, 0.12, WHITE));
      P(box(1.95, 2.75, 0.14, 0, 1.36, 0.05, WHITE), box(2.15, 0.2, 0.34, 0, 2.72, 0.14, WHITE)); for (const e of [-1, 1]) P(box(0.26, 1.9, 0.16, e * 0.72, 1.2, 0.08, GLASS)); P(box(1.6, 0.3, 0.16, 0, 2.42, 0.08, GLASS)); leaf(P, 0, 0.92, 2.1, o.door); P(box(2.3, 0.34, 1.3, 0, -0.18, 0.7, BRICK), box(2.4, 0.06, 1.4, 0, 0.01, 0.7, PAVE));
      for (const s of [side(m1, 0, Math.PI / 2), side(m0, -d, -Math.PI / 2)]) { for (const x of [2.3, d - 2.3]) window(s, x, 1.0, 0.85, 2.3, { shut: o.shut }); window(s, d / 2, 1.0, E + 0.6, E + 2.0, { shut: o.shut }); } for (const x of o.pots) chimney(mid + x, -d / 2 - (o.pots.length > 1 ? 0.6 : 0), top - 1, top + 1.3);
      for (const [a, b] of [[-F.half, m0], [m1, F.half]]) if (b - a > 1.5) { const S = side((a + b) / 2, -1.2); window(S, 0, 0.95, 0.85, 2.1, { shut: o.shut }); }
      for (let x = -w / 2 + 0.6; x < w / 2; x += 1.25) if (Math.abs(x) > 1.6) bush(['low', 'round', 'low'][Math.abs(Math.round(x)) % 3], mid + x, 1.0, 0.75); if (o.dentil) for (const e of [-1, 1]) for (let i = 0; i < 5; i++) for (const z of [5, 6.3, 7.6]) bush('low', mid + e * (1.7 + i * 1.5), z, 0.7);
    } else if (F.like === 'colonial') {
      for (const x of [-w * 0.36, w * 0.36]) for (const y of [0.85, 3.55]) window(P, x, 1.9, y, y + 1.55, { nx: 3, ny: 2, shut: o.shut }); window(P, 0, 1.3, 3.65, 5.1, { nx: 2, shut: o.shut }); for (const x of [-w * 0.36, 0, w * 0.36]) for (const y of [0.85, 3.55]) window(B, x, 1.2, y, y + 1.5);
      P(box(w + 0.4, 0.26, 0.4, 0, E - 0.1, 0.18, WHITE)); const s = new THREE.Shape([[-1.05, 0], [1.05, 0], [1.05, 2.4]].map(q => new THREE.Vector2(...q))); s.absarc(0, 2.4, 1.05, 0, Math.PI); P(paint(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 20 }), WHITE)); P(box(1.0, 2.15, 0.24, 0, 1.08, 0.08, o.door)); for (const e of [-1, 1]) P(box(0.22, 1.7, 0.24, e * 0.74, 1.3, 0.08, GLASS)); const f = new THREE.Shape(); f.absarc(0, 2.4, 0.75, 0, Math.PI); P(paint(new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: false }), GLASS)); P(box(2.6, 0.36, 1.4, 0, -0.18, 0.72, BRICK), box(2.7, 0.06, 1.5, 0, 0.02, 0.72, PAVE));
      for (const q of [side(m1, 0, Math.PI / 2), side(m0, -d, -Math.PI / 2)]) for (const x of [2.2, d - 2.2]) for (const y of [0.85, 3.55]) window(q, x, 1.1, y, y + 1.5, { shut: o.shut }); chimney(m0 + 0.6, -d / 2, top - 1.6, top + 1.1); for (let x = m0; x <= m1; x += 0.6) put(slope([[x - 0.02, E + 0.05, 0.42], [x + 0.02, E + 0.05, 0.42], [x + 0.02, top + 0.05, -d / 2], [x - 0.02, top + 0.05, -d / 2]], '#9c9896'));
      for (const x of [-5.6, -3.2, -1.9, 1.9, 3.4, 5.8]) bush('round', mid + x, 1.2, 1.0);
    } else {      // the old house at Campus Catholic Ministries, with its long brick wing
      const X = m0 + 4.6, D = side(X, 0), MET = '#cfd0cc'; D(box(2.6, 2.7, 0.14, 0, 1.35, 0.05, WHITE)); for (const e of [-1, 1]) D(box(0.42, 1.9, 0.16, e * 0.95, 1.15, 0.08, GLASS)); leaf(D, 0, 1.0, 2.15, GLASS); for (let i = 0; i < 7; i++) put(box(3.0, 0.16, 0.34, X, -0.08 - i * 0.165, 0.9 + i * 0.32, '#8a7a6c')); put(box(3.0, 0.16, 0.8, X, -0.08, 0.4, '#8a7a6c')); for (const e of [-1.55, 1.55]) { put(bar([X + e, 0.9, 0.3], [X + e, 0.9, 0.8], 0.03, DARK, 6), bar([X + e, 0.9, 0.8], [X + e, -0.25, 2.9], 0.03, DARK, 6)); for (let i = 0; i < 6; i++) put(bar([X + e, 0.85 - i * 0.22, 0.9 + i * 0.4], [X + e, -0.1 - i * 0.2, 0.9 + i * 0.4], 0.016, DARK, 4)); }
      for (const x of [m0 + 1.4, X + 4.0, X + 7.6, X + 12.2, X + 16.4]) if (x < m1 - 1) window(side(x, 0), 0, 1.9, 0.95, 2.45, { ny: 1 }); for (const x of [m0 + 0.3, X + 5.8, X + 10, m1 - 0.3]) put(box(0.5, E, 0.2, x, E / 2, 0.08, BRICK)); put(box(w + 0.6, 0.24, 0.7, mid, E - 0.05, 0.2, WHITE)); for (const [q, l] of [[side(m1, 0, Math.PI / 2), d], [side(m0, -d, -Math.PI / 2), d], [B, w]]) for (let x = 2.4; x < l - 1.5; x += 3.8) window(q, x - (q === B ? w / 2 : 0), 1.5, 0.95, 2.45, { ny: 1 });
      const U = side(m0 + 5.2, -1.4); for (const [x, ww] of [[-2.6, 1.6], [0.2, 1.6], [2.9, 0.9]]) window(U, x, ww, E + 0.75, E + 2.3, { nx: ww > 1 ? 2 : 1 }); for (const q of [side(m0 + 9.6, -1.4, Math.PI / 2), side(m0 + 0.8, -9.6, -Math.PI / 2)]) for (const x of [2, 5.8]) window(q, x, 1.2, E + 0.75, E + 2.3); dormer(m0 + 5.2, -2.6, E + 3.5, MET, 1.5, 1.1); for (const x of [m0 + 2.2, m0 + 8.4]) chimney(x, -5.2, E + 3.2, E + 5.9);
      for (const [a, k, s] of [[X + 2.6, 'round', 1.4], [X + 4.6, 'round', 1.3], [X + 6.4, 'plum', 1.1], [X + 8.6, 'round', 1.3], [X + 11, 'low', 1.1], [X + 14, 'round', 1.4], [X + 17, 'plum', 1.0]]) if (a < m1) bush(k, a, 1.6, s);
    }
  });

  // ---------- THE ARTWORKS GALLERY ----------
  build('Artworks Gallery', ({ F, side, put, add, bush, fence }) => {
    // Everything here is drawn as if the long side were on the right, then turned over like a page, because Chesapeake Avenue is on the left.
    const flip = q => { const o = (q.index ? q.toNonIndexed() : q).scale(-1, 1, 1); for (const k of Object.keys(o.attributes)) { const A = o.attributes[k]; for (let i = 0; i < A.count; i += 3) for (let c = 0; c < 3; c++) { const v = A.array[(i + 1) * 3 + c]; A.array[(i + 1) * 3 + c] = A.array[(i + 2) * 3 + c]; A.array[(i + 2) * 3 + c] = v; } } o.computeVertexNormals(); return o; }, put0 = put; put = (...q) => put0(...q.map(flip)); side = (x0, z0, t = 0) => (...q) => put(...q.map(o => o.rotateY(t).translate(x0, 0, z0)));
    const h = F.half, d = F.deep, P = side(0, 0), R = side(h, 0, Math.PI / 2), L = side(-h, -d, -Math.PI / 2), RUST = '#5d3329', steel = { frame: '#3b3f42', sill: '#a49a8a', ny: 4 }, pier = (q, x, t, wd = 0.75) => q(box(wd, t + 0.4, 0.42, x, t / 2 - 0.2, 0.14, BRICK), box(wd + 0.12, 0.14, 0.54, x, t + 0.05, 0.14, '#8f877a'));
    for (const x of [h - 0.4, 2.7, -1.7, -h + 0.4]) pier(P, x, 8.5); for (const [x, w, nx] of [[5.9, 2.5, 5], [-5.6, 1.8, 4]]) { window(P, x, w, 1.0, 3.2, { ...steel, nx }); window(P, x, w, 4.6, 6.3, { ...steel, nx }); } window(P, 0.5, 1.7, 4.5, 6.0, { ...steel, nx: 4 }); leaf(P, 0.4, 1.0, 2.2, '#e8e6df'); awning(P, 0.4, 3.5, 2.6, RUST);
    P(box(3.5, 0.95, 0.08, 0.5, 6.95, 0.04, '#c9b98a')); add(board(['WHITESEL'], 3.3, 0.78, '#f0cf63', '#21507d'), -0.5, 6.95, 0.1); P(box(2 * h, 0.16, 0.3, 0, 7.84, 0.0, '#8f877a'));
    // The long side, on Chesapeake Avenue: five bays, a sloped band of dark slates over them, and a taller end with a wide white door.
    const T = d - 6.2; for (let i = 0; i <= 6; i++) pier(R, 0.4 + (T - 0.4) * i / 6, i && i < 6 ? 6.6 : i ? 10 : 8.5, 0.6); for (let i = 0; i < 6; i++) { const x = 0.4 + (T - 0.4) * (i + 0.5) / 6; window(R, x, 1.7, 4.6, 6.2, { ...steel, nx: 4 }); if (i === 1) { leaf(R, x, 1.9, 2.3, GLASS); awning(R, x, 3.5, 3.2, RUST); } else if (i === 2) R(box(2.5, 3.0, 0.14, x, 1.5, 0.05, WHITE), box(2.2, 2.8, 0.16, x, 1.42, 0.06, '#dfe0dc')); else window(R, x, 1.7, 1.0, 3.1, { ...steel, nx: 4 }); }
    R(slope([[0.9, 6.75, 0.35], [T, 6.75, 0.35], [T, 8.5, -0.35], [0.9, 8.5, -0.35]], '#3f454d'), box(T - 0.9, 0.16, 0.3, (T + 0.9) / 2, 6.72, 0.3, '#d9d7d0'), box(T - 0.9, 0.1, 0.4, (T + 0.9) / 2, 8.52, -0.4, '#8f877a')); R(slope([[0.9, 6.75, 0.35], [0.9, 8.5, -0.35], [0.9, 6.75, -0.35]], '#3f454d'));
    R(box(3.9, 3.8, 0.14, T + 3.1, 1.9, 0.05, WHITE), box(3.6, 3.6, 0.16, T + 3.1, 1.8, 0.06, '#e9e8e3')); for (const e of [-1, 1]) window(R, T + 3.1 + e * 0.9, 1.3, 2.6, 3.4, { nx: 2, ny: 1, frame: '#e9e8e3', sill: null, z: 0.08 }); for (const y of [0.9, 1.8]) R(box(3.6, 0.03, 0.18, T + 3.1, y, 0.06, '#bdbcb6')); window(R, T + 3.1, 2.2, 5.4, 7.0, { ...steel, nx: 5 }); pier(R, d - 0.35, 10, 0.6);
    for (let i = 0; i < 7; i++) for (const y of [1.0, 4.6]) window(L, 2.4 + i * (d - 4.8) / 6, 1.7, y, y + 1.7, { ...steel, nx: 4 }); put(box(0.9, 1.6, 0.9, h - 1.2, 9.2, -9, BRICK)); P(box(1.7, 0.07, 0.5, -3.4, 0.45, 0.75, '#2f3338'), box(1.7, 0.45, 0.06, -3.4, 0.75, 0.52, '#2f3338')); for (const e of [-0.75, 0.75]) P(box(0.06, 0.45, 0.5, -3.4 + e, 0.22, 0.75, '#2f3338'));
    for (const a of [-h - 1, -h - 1.6]) bush('gold', a, -6.5, 0.4);
  });

  // ---------- THE STUDIO CENTER ----------
  build('Studio Center', ({ F, side, put, fence, land, bush }) => {
    const h = F.half, d = F.deep, k = F.annex, P = side(0, 0), R = side(h, 0, Math.PI / 2), GREEN = '#3f5a50', E = 7.6, top = E + 0.16 * h; for (const x of [-10.2, -2.4, 3.4, 9.4]) window(P, x, 1.7, 0.95, 2.35, { nx: 2, ny: 1 }); leaf(P, -6.5, 1.0, 2.15, WHITE); P(box(2 * h + 0.2, 0.18, 0.36, 0, 3.82, 0, GREEN)); for (const x of [2.4, 6.8]) window(R, x, 1.7, 0.95, 2.35, { nx: 2, ny: 1 });
    for (const [z, s] of [[-k + 0.12, 1], [-d - 0.12, -1]]) for (const e of [-1, 1]) { const q = [[0, top + 0.18, z], [e * (h + 0.2), E + 0.1, z], [e * (h + 0.2), E - 0.2, z], [0, top - 0.12, z]]; put(slope(e * s > 0 ? [...q].reverse() : q, GREEN)); } for (const e of [-1, 1]) put(box(0.3, 0.3, d - k, e * (h + 0.1), E - 0.05, -(d + k) / 2, GREEN));
    // The ramp to the door, with white railings.
    put(box(6.6, 0.5, 1.5, -9.6, -0.27, 1.2, PAVE), box(2.0, 0.5, 2.0, -6.4, -0.25, 1.0, PAVE)); for (const z of [0.45, 1.95]) for (const y of [0.5, 0.92]) put(bar([-12.8, y - 0.3, z], [-7.4, y, z], 0.03, '#eceae4', 6)); for (let i = 0; i < 8; i++) for (const z of [0.45, 1.95]) put(bar([-12.8 + i * 0.77, -0.4, z], [-12.8 + i * 0.77, 0.65 + i * 0.037, z], 0.025, '#eceae4', 5)); fence(-12.8, 1.95, -7.4, 1.95);
    // The loading dock round the side, under a green roof on brick piers.
    R(box(13, 0.35, 5.2, k + 8.5, 4.4, 2.6, GREEN), box(12.6, 1.4, 4.6, k + 8.5, 0.1, 2.3, '#a8a59b')); for (const x of [k + 2.4, k + 14.6]) R(box(0.9, 5.2, 0.9, x, 1.7, 4.5, BRICK)); for (const x of [k + 5.6, k + 11]) R(box(3.2, 3.0, 0.14, x, 2.3, 0.05, '#54595c')); window(R, k + 9, 2.4, 5.4, 7.0, { nx: 1, ny: 1, glass: '#c9cbc8' }); fence(h, -k - 2, h + 4.9, -k - 2, 4); fence(h + 4.9, -k - 2, h + 4.9, -k - 15, 4); fence(h + 4.9, -k - 15, h, -k - 15, 4); for (const a of [-4.6, 0.6, 6.4]) bush('round', a, 1.2, 0.9);
  });

  // ---------- UNIVERSITY SERVICES ----------
  build('University Services Building', ({ F, put, side, add, post, bush, land }) => {
    const A = F.arc.map(([x, z]) => [x - F.mid[0], z - F.mid[1]]), way = [F.way[0] - F.mid[0], F.way[1] - F.mid[1]], flat = (p, q, f) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); f((...o) => put(...o.map(k => k.rotateY(t).translate(p[0], 0, p[1]))), l); }, LIP = '#e3e2dc';
    // The curved brick front: long bands of windows in white frames. The points run from east to west, so go backwards to face the circle.
    const V = [...A].reverse(); for (let i = 1; i < V.length; i++) flat(V[i - 1], V[i], (P, l) => { const door = Math.hypot((V[i - 1][0] + V[i][0]) / 2 - way[0], (V[i - 1][1] + V[i][1]) / 2 - way[1]) < 5; P(box(l + 0.1, 0.24, 0.34, l / 2, 5.0, 0, LIP)); if (door) return; const n = Math.max(1, Math.round(l / 5.4)); for (let k = 0; k < n; k++) window(P, l * (k + 0.5) / n, Math.min(4.4, l / n - 0.7), 0.85, 2.75, { nx: Math.max(2, Math.round(Math.min(4.4, l / n - 0.7) / 0.9)), ny: 3 }); });
    // Behind it, a band of high windows under a roof that reaches out.
    const back = V.map((p, i) => { const a = V[Math.max(0, i - 1)], b = V[Math.min(V.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * 9.45, p[1] - (b[0] - a[0]) / l * 9.45]; }); for (let i = 1; i < back.length; i++) flat(back[i - 1], back[i], (P, l) => { if (l < 0.6) return; P(box(l, 1.0, 0.2, l / 2, 5.75, 0.04, WHITE)); const n = Math.max(1, Math.round(l / 1.6)); for (let k = 0; k < n; k++) P(box(l / n - 0.14, 0.8, 0.2, l * (k + 0.5) / n, 5.75, 0.08, GLASS)); P(box(l + 0.3, 0.3, 1.9, l / 2, 7.05, 0.5, LIP)); });
    // The way in, under a curved green glass roof.
    { const P = side(way[0], way[1]); P(box(6.4, 3.1, 0.2, 0, 1.55, 0.1, WHITE)); for (let i = 0; i < 4; i++) P(box(1.35, 2.2, 0.24, (i - 1.5) * 1.52, 1.12, 0.14, GLASS), box(1.35, 0.6, 0.24, (i - 1.5) * 1.52, 2.65, 0.14, GLASS)); for (let i = 0; i < 12; i++) { const t0 = Math.PI * (0.16 + 0.68 * i / 12), t1 = Math.PI * (0.16 + 0.68 * (i + 1) / 12), a = [Math.cos(t0) * 5.4, 0.4 + Math.sin(t0) * 3.6], b = [Math.cos(t1) * 5.4, 0.4 + Math.sin(t1) * 3.6], q = [[a[0], a[1], 0], [a[0], a[1], 6.5], [b[0], b[1], 6.5], [b[0], b[1], 0]]; P(slope([...q].reverse(), '#5f8f85'), slope(q, '#86a89f')); P(bar([a[0], a[1], 6.5], [b[0], b[1], 6.5], 0.09, WHITE, 6), bar([a[0], a[1], 3.2], [b[0], b[1], 3.2], 0.06, WHITE, 6)); }
      for (const e of [-1, 1]) for (const z of [2.4, 6.2]) { P(cyl(0.14, 0.14, 2.7, e * 4.4, 1.2, z, WHITE, 14)); post(way[0] + e * 4.4, way[1] + z, 0.25, 3); } add(board(['UNIVERSITY SERVICES BUILDING'], 8.6, 0.6, '#2a2c2f', '#e3e2dc'), way[0], 4.45, way[1] + 0.35); }
    // The tall pale walls at the back: big panels, a darker foot, and wide doors where the trucks come in.
    for (const b of W.buildings) if (b.o === 'University Services Building' && b.style === 'rear') b.p.forEach((p, i) => { const q = b.p[(i + 1) % b.p.length], l0 = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l0 < 5) return; const a = [q[0] - F.mid[0], q[1] - F.mid[1]], c = [p[0] - F.mid[0], p[1] - F.mid[1]], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], low = heightAt(...m) - F.y; if (Math.min(...F.arc.map(k => Math.hypot(m[0] - k[0], m[1] - k[1]))) < 13) return;
      flat(a, c, (P, l) => { P(box(l, 1.3, 0.1, l / 2, low + 0.65, 0.0, '#a3937c'), box(l + 0.2, 0.2, 0.3, l / 2, 7.1, 0, LIP)); if (l > 38 && m[1] < -835) for (let k = 0; k < 4; k++) { const x = l * (0.18 + k * 0.17); P(box(4.0, 3.9, 0.12, x, low + 1.95, 0.02, '#8d8472'), box(3.7, 3.7, 0.16, x, low + 1.85, 0.03, '#6d7276')); for (let y = 0.5; y < 3.6; y += 0.45) P(box(3.7, 0.03, 0.2, x, low + y, 0.03, '#5b6063')); } }); });
    for (let i = 0; i < 9; i++) { const t = Math.PI * (0.62 + i * 0.09); bush(i % 3 ? 'gold' : 'low', way[0] + 9 + Math.cos(t) * 3, way[1] + 2.4 - Math.sin(t), 0.9); }
  });

  // ---------- LOW SHEDS AND OFFICES ----------
  const shed = (name, i, j, draw) => { const b = W.buildings.find(q => q.n === name); if (!b) return; const p = b.p[i], q = b.p[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]), run = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], z = Math.max(...b.p.map(c => Math.abs(-(c[0] - p[0]) * run[1] + (c[1] - p[1]) * run[0]))); build({ mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], run, y: b.g }, k => draw({ ...k, l, d: z, b })); };
  const roofed = (put, l, d, y, up, c, o = 0.6) => { for (const e of [-1, 1]) { const q = [[-l / 2 - o, y, e > 0 ? o : -d - o], [l / 2 + o, y, e > 0 ? o : -d - o], [l / 2 + o, y + up, -d / 2], [-l / 2 - o, y + up, -d / 2]]; put(slope(e > 0 ? q : [...q].reverse(), c)); } for (const e of [-1, 1]) { const q = [[e * l / 2, y - 0.05, 0], [e * l / 2, y - 0.05, -d], [e * l / 2, y + up - 0.05, -d / 2]]; put(slope(e > 0 ? q : [...q].reverse(), '#cfcabb')); } };
  // The annex: white walls over a brick foot, a long metal roof, wide doors and a gabled porch.
  shed('University Services Building Annex', 0, 3, ({ side, put, l, d, b, land, add, post }) => {
    const E = b.e - b.g + 0.55, P = side(0, 0), low = x => land(x, 1); roofed(put, l, d, E, 3.1, '#5d6266', 0.9); for (let x = -l / 2; x <= l / 2; x += 1.2) put(slope([[x - 0.03, E + 0.05, 0.9], [x + 0.03, E + 0.05, 0.9], [x + 0.03, E + 3.15, -d / 2], [x - 0.03, E + 3.15, -d / 2]], '#4c5155')); for (const q of [P, side(0, -d, Math.PI)]) { q(box(l + 0.1, 3.4, 0.1, 0, -0.2, 0.02, BRICK), box(l + 0.1, 0.12, 0.16, 0, 1.55, 0.04, TRIM)); for (let x = -l / 2 + 6; x < l / 2 - 3; x += 9.2) { if (Math.abs(x - 12) < 6 && q === P) continue; if (Math.round(x / 9.2) % 2) q(box(3.6, 3.5, 0.14, x, low(x) + 1.75, 0.05, '#4b4f52')); else window(q, x, 2.4, 1.75, 2.9, { nx: 4, ny: 1 }); } }
    const X = 12, y = low(X); leaf(side(X, 0), 0, 1.9, 2.2 + y, GLASS); for (const e of [-1, 1]) { P(box(0.7, 3.0 - y, 0.7, X + e * 3, (3.0 + y) / 2 - 0.2, 3.4, BRICK)); post(X + e * 3, 3.4, 0.5, 3); const q = [[X, 4.9, 4.4], [X + e * 4.2, 2.9, 4.4], [X + e * 4.2, 2.9, -0.5], [X, 4.9, -0.5]]; put(slope(e > 0 ? q : [...q].reverse(), '#5d6266'), slope(e > 0 ? [...q].reverse() : q, '#d9d6cc'), bar([X + e * 4.2, 2.85, 4.3], [X, 4.85, 4.3], 0.12, WHITE, 6)); } put(bar([X - 3, 3.2, 4.3], [X + 3, 3.2, 4.3], 0.12, WHITE, 6), bar([X, 3.2, 4.3], [X, 4.8, 4.3], 0.1, WHITE, 6));
  });
  shed('Services Annex', 3, 0, ({ side, put, l, d, b, land }) => { const E = b.e - b.g + 0.5, P = side(0, 0), y = land(0, 1); roofed(put, l, d, E, 1.1, '#6d757b', 0.4); for (const q of [P, side(0, -d, Math.PI)]) for (let x = -l / 2 + 0.4; x < l / 2; x += 0.42) q(box(0.05, E - y, 0.06, x, (E + y) / 2, 0.02, '#4c565e')); P(box(3.4, 3.2, 0.12, -6, y + 1.6, 0.08, '#c9cbc8'), box(1.0, 2.1, 0.14, 1, y + 1.05, 0.08, '#c9cbc8')); window(P, 6, 1.4, y + 1.2, y + 2.2, { ny: 1 }); });
  // The long grey office beside the tracks on West Grace Street. It stands on a block foot, with a shingled edge.
  shed('Grace Street Modular', 2, 1, ({ side, put, l, d, b, land, add }) => { const E = b.e - b.g, walls = [[side(-l / 2, 0), l], [side(l / 2, 0, Math.PI / 2), d], [side(l / 2, -d, Math.PI), l], [side(-l / 2, -d, -Math.PI / 2), d]]; for (const [P, w] of walls) { P(box(w + 0.1, 1.9, 0.12, w / 2, -0.5, 0.02, '#7c807f'), slope([[-0.45, E - 0.35, 0.45], [w + 0.45, E - 0.35, 0.45], [w + 0.05, E + 0.8, 0.02], [-0.05, E + 0.8, 0.02]], '#6f716f'), box(w + 0.9, 0.14, 0.14, w / 2, E - 0.38, 0.42, WHITE)); for (let x = 2.4; x < w - 1; x += 3.2) window(P, x, w > 20 ? 0.8 : 1.0, 1.1, 2.3, { nx: 1, frame: '#8d9290', sill: null }); for (let x = 1.2; x < w; x += 1.2) P(box(0.025, 2.4, 0.03, x, 1.6, 0.01, '#9da09d')); } const P = walls[0][0]; for (const x of [7, l - 9]) { leaf(P, x, 0.95, 2.1, '#6d7276'); P(box(3.6, 0.3, 1.6, x + 0.8, 0.0, 0.85, '#8b7a63')); for (const e of [-1, 2.6]) P(box(0.1, 1.3, 0.1, x + e, 0.5, 1.6, '#e2e0d8')); P(box(3.6, 0.08, 0.08, x + 0.8, 1.05, 1.6, '#e2e0d8')); } });

  // ---------- JMAC 1 ----------
  // Tan-brown brick with a pale metal edge, a glass way in with white panels over it, and one big window on the end by the crossing.
  { const b = W.buildings.find(q => q.n === 'JMAC 1'); if (b) b.p.forEach((p, i) => { const q = b.p[(i + 1) % b.p.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), T = b.e - b.g + 0.8; build({ mid: [q[0], q[1]], run: [(p[0] - q[0]) / l, (p[1] - q[1]) / l], y: b.g }, ({ side, put, land, bush }) => {
    const P = side(0, 0); P(box(l + 0.1, 0.24, 0.36, l / 2, T - 0.06, 0, '#c9ccce')); const [nx, nz] = [-(p[1] - q[1]) / l, (p[0] - q[0]) / l], main = nx < -0.3 && nz > 0.3; if (l < 7) { const y = land(l / 2, 0.8); P(box(2.9, 3.3, 0.14, l / 2, y + 1.95, 0.05, WHITE), box(2.6, 1.2, 0.18, l / 2, y + 2.9, 0.06, '#a9bcb8')); for (const e of [-1, 0, 1]) P(box(0.8, 1.2, 0.2, l / 2 + e * 0.88, y + 1.55, 0.06, GLASS)); return; }
    const X = main ? l * 0.62 : -99; if (main) { P(box(3.5, T - 0.2, 0.14, X, (T - 0.2) / 2, 0.05, WHITE)); for (const e of [-1, 0, 1]) { P(box(1.04, 0.62, 0.18, X + e * 1.13, T - 0.62, 0.06, '#d3d5d3'), box(1.04, 0.62, 0.18, X + e * 1.13, T - 1.3, 0.06, '#d3d5d3')); P(box(1.04, 2.3, 0.18, X + e * 1.13, 1.2, 0.06, GLASS)); } P(box(1.0, 0.06, 0.24, X, 1.05, 0.06, WHITE), box(0.06, 0.4, 0.3, X - 0.38, 1.15, 0.08, '#c9ccce'), box(3.8, 0.2, 2.0, X, -0.1, 1.0, PAVE)); }
    for (let x = 2.2; x < l - 1.2; x += 2.9) if (Math.abs(x - X) > 2.6) window(P, x, 0.95, 1.05, 2.25, { ny: 1, sill: BRICK }); if (main) for (let x = 1.4; x < l; x += 2.4) if (Math.abs(x - X) > 2.4) bush('low', x, 1.4, 0.8); }); }); }

  return group;
}
