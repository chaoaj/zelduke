// Carrier Drive over Interstate 81, following an aerial photo, Google Street View and the National Bridge Inventory: one concrete deck that carries
// two lanes and a raised sidewalk, with lamp posts, curved chain-link fences, pale green steel beams, and joints and a pier set at the angle of I-81.
// s: metres along the bridge from its west joint, heading east. d: metres south of the road's centre line. Both are the group's own x and z.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { plantShrubs } from './shrubs.js';
import { strip, along, beside, chainLink } from './shapes.js';

const DECK = '#b7b0a1', WALK = '#c9c3b4', KERB = '#a8a191', CONCRETE = '#bdb5a3', STEEL = '#9db8ae', TAR = '#54565a', LINE = '#efece0', YELLOW = '#d9a92e', POST = '#5d7069', GLOBE = '#fff1cc', GUARD = '#8c9092', WIRE = '#7f8f88';

export function makeOverpass({ paint, box, cyl, bar }) {
  const O = W.overpass, [ux, uz] = O.axis, [s0, s1] = O.deck, [N, S] = O.edges, [w0, w1] = O.walk, L = O.length, group = new THREE.Group(), g = [], out = [];
  const y = s => O.y[0] + (O.y[1] - O.y[0]) * (s - s0) / (s1 - s0), at = (s, d) => [O.start[0] + ux * s - uz * d, O.start[1] + uz * s + ux * d], lift = s => 0.15 * Math.min(1, Math.max(0, Math.min(s - s0, s1 - s) / 3)); group.position.set(O.start[0], 0, O.start[1]); group.rotation.y = Math.atan2(-uz, ux);
  // A box on the slope of the bridge. a, b: which ends follow the slant of the joints.
  const slab = (sa, sb, d0, d1, h0, h1, c, a = 0, b = 0) => { const q = new THREE.BoxGeometry(1, 1, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const d = p.getZ(i) < 0 ? d0 : d1, s = p.getX(i) < 0 ? sa - (a ? O.skew * d : 0) : sb - (b ? O.skew * d : 0); p.setXYZ(i, s, y(s) + (p.getY(i) < 0 ? h0 : h1), d); } q.computeVertexNormals(); g.push(paint(q, c)); };
  // ---------- the deck ----------
  slab(s0, 0, N, S, -0.5, 0, TAR, 0, 1); slab(0, L, N, S, -0.28, 0.005, DECK, 1, 1); slab(L, s1, N, S, -0.5, 0, TAR, 1, 0); for (const t of [0, L]) slab(t - 0.12, t + 0.12, N + 0.4, w0, -0.02, 0.018, '#3c3d3f', 1, 1);
  for (const d of [-0.14, 0.14]) slab(s0, s1, d - 0.05, d + 0.05, 0, 0.02, YELLOW); for (const d of [-3.75, 3.75]) slab(s0, s1, d - 0.06, d + 0.06, 0, 0.02, LINE);
  for (let s = 6; s < L; s += 6.1) slab(s, s + 0.03, N + 0.4, w0, 0, 0.012, '#8f897b');
  // The sidewalk: a kerb's height above the road, down to meet the ground at each end.
  { const ends = [s0, s0 + 3, s1 - 3, s1]; for (let i = 1; i < 4; i++) { const q = new THREE.BoxGeometry(1, 1, 1), p = q.attributes.position; for (let k = 0; k < p.count; k++) { const s = p.getX(k) < 0 ? ends[i - 1] : ends[i]; p.setXYZ(k, s, y(s) + (p.getY(k) < 0 ? -0.4 : lift(s) + 0.012), p.getZ(k) < 0 ? w0 : S); } q.computeVertexNormals(); g.push(paint(q, WALK)); } }
  slab(s0 + 3, s1 - 3, w0 - 0.005, w0 + 0.2, 0, 0.166, KERB); for (let s = s0 + 3; s < s1 - 3; s += 1.55) slab(s, s + 0.025, w0 + 0.2, w1, 0.1, 0.168, '#9b9586');
  // ---------- concrete walls and curved fences ----------
  const wire = { p: [], n: [], u: [], i: [] };
  for (const [d, inn] of [[N, 1], [S, -1]]) {
    const a = Math.min(d, d + inn * 0.4), b = Math.max(d, d + inn * 0.4), f = -O.skew * d - 3, e = L - O.skew * d + 3, m = d + inn * 0.2; slab(f, e, a, b, -0.5, 0.86, CONCRETE); slab(f, e, a - 0.05, b + 0.05, 0.84, 0.93, '#c9c1b0'); for (let s = f + 6; s < e; s += 6.1) slab(s, s + 0.04, a - 0.012, b + 0.012, -0.45, 0.86, '#978f7f');
    const curve = [[0.9, 0], [2.35, 0], [2.72, 0.12], [2.98, 0.36], [3.08, 0.68]], n = Math.round((e - f) / 3.05); for (let k = 0; k <= n; k++) { const s = f + (e - f) * k / n; for (let i = 1; i < curve.length; i++) g.push(bar([s, y(s) + curve[i - 1][0], m + inn * curve[i - 1][1]], [s, y(s) + curve[i][0], m + inn * curve[i][1]], 0.035, WIRE, 5)); }
    for (const [h, i] of [curve[0], [1.62, 0], curve[4]]) g.push(bar([f, y(f) + h + 0.04, m + inn * i], [e, y(e) + h + 0.04, m + inn * i], 0.026, WIRE, 4));
    let run = 0; for (let i = 1; i < curve.length; i++) { const [h0, i0] = curve[i - 1], [h1, i1] = curve[i], l = Math.hypot(h1 - h0, i1 - i0), k = wire.p.length / 3; for (const [s, uu] of [[f, 0], [e, (e - f) / 0.16]]) for (const [h, ii, v] of [[h0, i0, run], [h1, i1, run + l]]) { wire.p.push(s, y(s) + h, m + inn * ii); wire.n.push(0, 0.3, inn); wire.u.push(uu, v / 0.16); } wire.i.push(k, k + 2, k + 3, k, k + 3, k + 1); run += l; }
  }
  const lamp = (x, h, z, turn) => [cyl(0.17, 0.22, 0.5, 0, 0.25, 0, POST, 12), cyl(0.065, 0.1, 3.9, 0, 2.3, 0, POST, 10), cyl(0.1, 0.1, 0.1, 0, 4.2, 0, POST, 10), box(0.07, 0.07, 1.1, 0, 4.22, 0, POST), ...[-0.55, 0.55].flatMap(k => [cyl(0.09, 0.05, 0.2, 0, 4.32, k, POST, 10), paint(new THREE.SphereGeometry(0.21, 14, 10).translate(0, 4.6, k), GLOBE), cyl(0.02, 0.1, 0.1, 0, 4.84, k, POST, 10)])].map(q => q.rotateY(turn).translate(x, h, z));
  for (const [s, d] of O.lamps) g.push(...lamp(s, y(s) + 0.15, d, 0));
  // ---------- underneath ----------
  for (let i = 0; i < 6; i++) { const d = N + 1.2 + i * (S - N - 2.4) / 5; slab(0.4, L - 0.4, d - 0.02, d + 0.02, -2.0, -0.28, STEEL, 1, 1); for (const h of [-2.02, -0.33]) slab(0.4, L - 0.4, d - 0.24, d + 0.24, h, h + 0.05, STEEL, 1, 1); for (let s = 6; s < L; s += 7.3) slab(s, s + 0.03, d - 0.2, d + 0.2, -2.0, -0.3, '#8ea89e', 1, 1); }
  for (let s = 6; s < L; s += 7.3) slab(s, s + 0.06, N + 1.2, S - 1.2, -1.3, -1.12, '#8ea89e', 1, 1);
  { const p = O.pier, low = Math.min(...[-7, 0, 9].map(d => heightAt(...at(p - O.skew * d, d)))) - 1; slab(p - 0.7, p + 0.7, N + 0.2, S - 0.2, -3.3, -2.06, CONCRETE, 1, 1); for (const d of [-5.6, -1, 3.6, 8.2]) { const s = p - O.skew * d, top = y(s) - 3.2; g.push(cyl(0.5, 0.5, top - low, s, (top + low) / 2, d, CONCRETE, 18)); } }
  for (const [t, dir] of [[0, -1], [L, 1]]) { slab(Math.min(t, t + dir * 1.6), Math.max(t, t + dir * 1.6), N, S, -7.5, -0.28, CONCRETE, 1, 1); for (const d of [N, S - 0.4]) { const s = t - O.skew * d; const far = dir < 0 && d > 0 ? 2.8 : 9; slab(Math.min(s, s + dir * far), Math.max(s, s + dir * far), d, d + 0.4, -5.5, 0.05, CONCRETE); } }
  // ---------- the ways up to it. These follow the ground ----------
  const west = O.west, east = O.east, guard = (line, to) => { out.push(strip(line, 0.07, 0.42, 0.74, GUARD), strip(line, 0.1, 0.55, 0.6, '#5f6365')); for (const [x, z] of along(line, 1.9, 0.3)) out.push(box(0.14, 0.95, 0.14, x, heightAt(x, z) + 0.2, z, '#4a4039')); };
  guard(beside(west.slice(4), -6.1)); guard(beside(east, -6.1)); guard(O.guard);
  // The road's lines carry on past the bridge, so they meet the ones on the deck.
  for (const line of [west.slice(4), east]) { for (const d of [-0.14, 0.14]) out.push(strip(beside(line, d), 0.1, -0.02, 0.08, YELLOW)); for (const d of [-3.75, 3.75]) out.push(strip(beside(line, d), 0.12, -0.02, 0.08, LINE)); }
  { const p = beside(west.slice(3, 5), 0)[1], q = beside(west.slice(3, 6), 3.4)[1]; out.push(strip([p, q], 0.5, -0.02, 0.06, LINE)); }      // the stop line before the crosswalk
  // West of the bridge the concrete wall and its fence follow the curve of the sidewalk.
  { const line = beside(west.slice(6), 10.1), pts = along(line, 2.4).map(([x, z]) => [x, z]); pts.push(line[line.length - 1]); out.push(strip(line, 0.4, -0.5, 0.86, CONCRETE), strip(line, 0.5, 0.84, 0.93, '#c9c1b0')); let run = 0; const k0 = [];
    pts.forEach(([x, z], i) => { const h = heightAt(x, z); if (i) run += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]); out.push(bar([x, h + 0.8, z], [x, h + 2.6, z], 0.035, WIRE, 5)); if (i) for (const t of [0.95, 2.58]) out.push(bar([pts[i - 1][0], heightAt(...pts[i - 1]) + t, pts[i - 1][1]], [x, h + t, z], 0.026, WIRE, 4)); k0.push([x, h, z, run]); });
    const c = Math.cos(group.rotation.y), s = Math.sin(group.rotation.y), back = (x, h, z) => { const a = x - O.start[0], b = z - O.start[1]; return [c * a - s * b, h, s * a + c * b]; }; for (let i = 1; i < k0.length; i++) { const k = wire.p.length / 3; for (const [x, h, z, u] of [k0[i - 1], k0[i]]) for (const t of [0.93, 2.6]) { wire.p.push(...back(x, h + t, z)); wire.n.push(0, 0.3, -1); wire.u.push(u / 0.16, t / 0.16); } wire.i.push(k, k + 2, k + 3, k, k + 3, k + 1); } }
  const onDeck = (a, b, d) => { const n = Math.ceil(Math.abs(b - a) / 1.9); slab(a, b, d - 0.035, d + 0.035, 0.42, 0.74, GUARD); for (let k = 0; k <= n; k++) { const s = a + (b - a) * k / n; g.push(box(0.14, 0.9, 0.14, s, y(s) + 0.3, d, '#4a4039')); } }; onDeck(s0, -O.skew * N - 3, N + 0.3); onDeck(s0, -O.skew * S - 3 < s0 ? s0 + 0.1 : -O.skew * S - 3, S - 0.3); onDeck(L - O.skew * N + 3 > s1 ? s1 - 0.1 : L - O.skew * N + 3, s1, N + 0.3); onDeck(L - O.skew * S + 3, s1, S - 0.3);
  // The two-bar rail between the sidewalk and the road: from the crosswalk at the signal, up the hill, and on to the bridge. Then the ones round the landing at White Hall.
  const pipes = (p, y = heightAt) => { const ends = [p[0], p[p.length - 1]], pts = along(p, 2.4).map(([x, z]) => [x, z]); if (Math.hypot(pts[pts.length - 1][0] - ends[1][0], pts[pts.length - 1][1] - ends[1][1]) > 0.5) pts.push(ends[1]); else pts[pts.length - 1] = ends[1]; pts.forEach(([x, z], i) => { const h = y(x, z); out.push(bar([x, h - 0.1, z], [x, h + 1.05, z], 0.032, PIPE, 8)); if (i) for (const t of [0.52, 1.05]) out.push(bar([pts[i - 1][0], y(...pts[i - 1]) + t, pts[i - 1][1]], [x, h + t, z], 0.03, PIPE, 6)); });
    const loop = (q, n) => { const l = Math.hypot(q[0] - n[0], q[1] - n[1]) || 1, x = q[0] + (q[0] - n[0]) / l * 0.32, z = q[1] + (q[1] - n[1]) / l * 0.32, h = y(...q); out.push(bar([q[0], h + 1.05, q[1]], [x, h + 0.95, z], 0.03, PIPE, 6), bar([x, h + 0.95, z], [x, h + 0.62, z], 0.03, PIPE, 6), bar([x, h + 0.62, z], [q[0], h + 0.52, q[1]], 0.03, PIPE, 6)); }; loop(pts[0], pts[1]); loop(pts[pts.length - 1], pts[pts.length - 2]); };
  for (const p of O.pipes) pipes(p); { const d = w0 + 0.3, p = [], h = s => y(s) + lift(s); for (let s = s0 + 0.4; s < -4; s += 2.2) p.push(s); p.forEach((s, i) => { g.push(bar([s, h(s) - 0.1, d], [s, h(s) + 1.05, d], 0.032, PIPE, 8)); if (i) for (const t of [0.52, 1.05]) g.push(bar([p[i - 1], h(p[i - 1]) + t, d], [s, h(s) + t, d], 0.03, PIPE, 6)); }); }
  for (const [x, z, a] of along(beside(west, 5.7), 22, 8)) if (Math.hypot(x - O.signal[0], z - O.signal[1]) > 3 && x > O.signal[0]) out.push(...lamp(x, heightAt(x, z), z, a + Math.PI / 2)); for (const [x, z, a] of along(beside(east, 5.7), 22, 6)) out.push(...lamp(x, heightAt(x, z), z, a + Math.PI / 2));
  const hedge = along(beside(east, 10.6).slice(0, 4), 0.95).map(([x, z]) => ['low', x, heightAt(x, z), z, 1.25]);
  // The signal at the crosswalk to White Hall: a mast arm over the road, and push buttons.
  { const [x, z] = O.signal, h = heightAt(x, z), dark = '#24272b', arm = -8.4; out.push(cyl(0.1, 0.16, 6.4, x, h + 3.2, z, STEEL_POLE, 12), cyl(0.24, 0.24, 0.12, x, h + 0.05, z, '#b5afa2', 14), bar([x, h + 5.7, z], [x, h + 6.1, z + arm], 0.07, STEEL_POLE, 8));
    for (const k of [-3.4, -7.6]) for (const s of [-1, 1]) { out.push(box(0.26, 1.02, 0.34, x + s * 0.2, h + 5.72, z + k, dark)); ['#4a1512', '#4d3a10', '#2fbf6b'].forEach((c, i) => out.push(paint(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14).rotateZ(Math.PI / 2).translate(x + s * 0.345, h + 6.03 - i * 0.31, z + k), c))); }
    for (const [px, pz, d] of [[x, z, -1], [x - 0.6, z - 12.6, 1]]) { const hh = heightAt(px, pz); if (d > 0) out.push(cyl(0.05, 0.06, 2.8, px, hh + 1.4, pz, STEEL_POLE, 10)); out.push(box(0.4, 0.4, 0.2, px, hh + 2.65, pz + d * 0.2, dark), box(0.24, 0.24, 0.03, px, hh + 2.65, pz + d * 0.315, '#e9ece8'), box(0.12, 0.2, 0.1, px, hh + 1.1, pz + d * 0.15, YELLOW)); } }
  const skin = toon({ vertexColors: true }, { fColor: 'diffuseColor.rgb*=.92+.14*vnoise(vW.xz*1.7+vW.y*2.);', fLight: 'if(diffuseColor.r>.90&&diffuseColor.b>.45&&diffuseColor.b<.70) outgoingLight=mix(outgoingLight,vec3(2.4,1.75,.95),smoothstep(.2,.8,uNight));' });
  const solid = new THREE.Mesh(mergeGeometries(g), skin); solid.castShadow = solid.receiveShadow = true; group.add(solid);
  { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(wire.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(wire.n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(wire.u, 2)); q.setIndex(wire.i); const m = new THREE.Mesh(q, chainLink()); m.renderOrder = 1; group.add(m); }
  const all = new THREE.Group(), near = new THREE.Mesh(mergeGeometries(out), skin); near.castShadow = near.receiveShadow = true; all.add(group, near, plantShrubs(hedge)); return all;
}
const STEEL_POLE = '#8b9096', PIPE = '#8f969b';
