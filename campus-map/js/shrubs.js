// Shrubs, clipped bushes and flowers for planting beds. Each one is a clump of rough leafy balls.
import * as THREE from 'three';
import { toon } from './materials.js';
import { mergeGeometries } from './merge.js';
import { noise3, rng } from './util.js';
import { crowd } from './plants.js';
import { onWay } from './world.js';

// kind: 'round' clipped ball, 'low' hedge plant, 'juniper' tall and feathery, 'white' covered in white blossom, 'gold' covered in yellow flowers, 'plum' dark red leaves, 'pink' and 'red' azaleas in flower
const LEAF = { round: ['#2f5a2a', '#5b8a3c'], low: ['#34612c', '#6f9a45'], juniper: ['#1f4a33', '#4f8456'], white: ['#4d7638', '#88a85a'], gold: ['#4b7333', '#7fa04c'], plum: ['#451c28', '#7c3340'], violet: ['#5b7550', '#8a9c7a'], pink: ['#3f6a33', '#7a9a52'], red: ['#3a6230', '#6f9048'] }, BLOOM = { white: ['#f1f0e4', 0.16], gold: ['#e9b23c', 0.16], violet: ['#8f80c8', 0.1], pink: ['#e884b0', -0.02], red: ['#d8405a', -0.02] };
// fine: 2 close up, 1 a little way off, 0 far away.
function clump(kind, seed, fine) {
  const r = rng(seed), balls = kind === 'round' ? [[0, 0.55, 0, 0.62, 0.62]] : kind === 'juniper' ? [...Array(7)].map((_, i) => [(r() - 0.5) * 0.9, 0.35 + i * 0.17, (r() - 0.5) * 0.9, 0.55 - i * 0.035, 0.5]) : [...Array(5)].map(() => [(r() - 0.5) * 0.8, 0.22 + r() * 0.16, (r() - 0.5) * 0.8, 0.40 + r() * 0.12, 0.34]), parts = [], a = new THREE.Color(), b = new THREE.Color();
  for (const [x, y, z, w, h] of balls) {
    const g = new THREE.IcosahedronGeometry(1, (kind === 'round' ? [1, 2, 4] : [0, 1, 3])[fine]), p = g.attributes.position, c = new Float32Array(p.count * 3), n = new Float32Array(p.count * 3); g.deleteAttribute('uv'); a.set(LEAF[kind][0]); b.set(LEAF[kind][1]);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), q = p.getZ(i), rough = noise3(u * 3.4 + x * 9 + seed, v * 3.4, q * 3.4 + z * 9), small = noise3(u * 9 + seed, v * 9 + y, q * 9), k = 1 + rough * (kind === 'round' ? 0.10 : 0.34) + small * (kind === 'round' ? 0.07 : 0.20), lift = kind === 'juniper' ? 1 + Math.max(0, small) * 0.7 : 1;
      p.setXYZ(i, x + u * w * k, Math.max(-0.1, y + v * h * k * lift), z + q * w * k); const t = Math.min(1, Math.max(0, 0.5 + v * 0.35 + small * 0.8)); a.set(LEAF[kind][0]).lerp(b, t); if (BLOOM[kind] && small > BLOOM[kind][1] && v > -0.35) a.set(BLOOM[kind][0]); a.toArray(c, i * 3); const m = [u + rough * 0.9, v + 0.25 + small * 0.9, q - rough * 0.9], l = Math.hypot(...m) || 1; for (let j = 0; j < 3; j++) n[i * 3 + j] = m[j] / l;      // round shading, a little ruffled
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); if (!g.index) g.setIndex([...Array(p.count).keys()]); parts.push(g);
  }
  return mergeGeometries(parts);
}
// Shrubs wait here until the place they belong to is built. All of them are drawn together, which takes far fewer trips to the graphics card than one patch at a time.
const waiting = [], fields = new Map(), CAP = 1400;
/** Add shrubs to the map. list: [kind, x, y, z, size]. Returns an empty group, so callers can add it like anything else. */
export function plantShrubs(list) { waiting.push(...list); return new THREE.Group(); }
/** For js/regions.js: the shrubs asked for since last time, then planting them, then digging them up. */
export const takeShrubs = () => waiting.splice(0);
export function growShrubs(list) {
  const o = new THREE.Object3D(), out = []; for (const [kind, x, y, z, s] of list) { if (!clear(x, z, s)) continue; const r = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, F = fields.get(kind + (r < 0.5 ? 0 : 1)); if (!F) continue; o.position.set(x, y, z); o.rotation.y = r * 97; o.scale.set(s, s * (0.9 + (r * 7 % 1) * 0.2), s); o.updateMatrix(); const q = { x, z, y: y + s * 0.6, r: s * 1.5, matrix: o.matrix.toArray() }; F.push(q); out.push([F, q]); } return out;
}
export function cutShrubs(list) { const gone = new Set(list.map(q => q[1])); for (const F of new Set(list.map(q => q[0]))) { let k = 0; for (const q of F) if (!gone.has(q)) F[k++] = q; F.length = k; } }
// No shrub may stand on a path, a road, a step or the way up to a door, or lean over one.
const clear = (x, z, s) => !onWay(x, z, s * 0.42);
/** Get ready to draw shrubs. Close ones are detailed, and they get simpler as they get farther away. */
export function makeShrubs(phone) {
  const group = new THREE.Group(), mat = toon({ vertexColors: true }, { fColor: 'diffuseColor.rgb*=.80+.40*vnoise3(vW*9.);', fLight: 'outgoingLight+=diffuseColor.rgb*uHorizon*.12;' }), tiers = phone ? [22, 60, 160] : [16, 110, 340];
  for (const kind of Object.keys(LEAF)) for (const v of [0, 1]) { const spots = []; fields.set(kind + v, spots); group.add(crowd([{ geos: [clump(kind, 7 + v * 13, phone ? 1 : 2), clump(kind, 7 + v * 13, 1), clump(kind, 7 + v * 13, 0)], mat }], spots, tiers, CAP)); } return group;
}
