// Shrubs, clipped bushes and flowers for planting beds. Each one is a clump of rough leafy balls.
import * as THREE from 'three';
import { toon } from './materials.js';
import { mergeGeometries } from './merge.js';
import { noise3, rng } from './util.js';

// kind: 'round' clipped ball, 'low' hedge plant, 'juniper' tall and feathery, 'white' covered in white blossom, 'gold' covered in yellow flowers, 'plum' dark red leaves
const LEAF = { round: ['#2f5a2a', '#5b8a3c'], low: ['#34612c', '#6f9a45'], juniper: ['#1f4a33', '#4f8456'], white: ['#4d7638', '#88a85a'], gold: ['#4b7333', '#7fa04c'], plum: ['#451c28', '#7c3340'] };
function clump(kind, seed, plain) {
  const r = rng(seed), balls = kind === 'round' ? [[0, 0.55, 0, 0.62, 0.62]] : kind === 'juniper' ? [...Array(7)].map((_, i) => [(r() - 0.5) * 0.9, 0.35 + i * 0.17, (r() - 0.5) * 0.9, 0.55 - i * 0.035, 0.5]) : [...Array(5)].map(() => [(r() - 0.5) * 0.8, 0.22 + r() * 0.16, (r() - 0.5) * 0.8, 0.40 + r() * 0.12, 0.34]), parts = [], a = new THREE.Color(), b = new THREE.Color();
  for (const [x, y, z, w, h] of balls) {
    const g = new THREE.IcosahedronGeometry(1, plain ? (kind === 'round' ? 2 : 1) : kind === 'round' ? 4 : 3), p = g.attributes.position, c = new Float32Array(p.count * 3), n = new Float32Array(p.count * 3); g.deleteAttribute('uv'); a.set(LEAF[kind][0]); b.set(LEAF[kind][1]);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), q = p.getZ(i), rough = noise3(u * 3.4 + x * 9 + seed, v * 3.4, q * 3.4 + z * 9), fine = noise3(u * 9 + seed, v * 9 + y, q * 9), k = 1 + rough * (kind === 'round' ? 0.10 : 0.34) + fine * (kind === 'round' ? 0.07 : 0.20), lift = kind === 'juniper' ? 1 + Math.max(0, fine) * 0.7 : 1;
      p.setXYZ(i, x + u * w * k, Math.max(-0.1, y + v * h * k * lift), z + q * w * k); const t = Math.min(1, Math.max(0, 0.5 + v * 0.35 + fine * 0.8)); a.set(LEAF[kind][0]).lerp(b, t); if (fine > 0.16 && v > -0.2 && (kind === 'white' || kind === 'gold')) a.set(kind === 'white' ? '#f1f0e4' : '#e9b23c'); a.toArray(c, i * 3); const m = [u + rough * 0.9, v + 0.25 + fine * 0.9, q - rough * 0.9], l = Math.hypot(...m) || 1; for (let j = 0; j < 3; j++) n[i * 3 + j] = m[j] / l;      // round shading, a little ruffled
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); if (!g.index) g.setIndex([...Array(p.count).keys()]); parts.push(g);
  }
  return mergeGeometries(parts);
}
// list: [kind, x, y, z, size]. plain: simpler shapes, for when there are hundreds. Returns one group with everything in it.
export function plantShrubs(list, plain = false) {
  if (plain === true) { const squares = new Map(), all = new THREE.Group(); for (const q of list) { const k = `${Math.floor(q[1] / 200)},${Math.floor(q[3] / 200)}`; squares.has(k) ? squares.get(k).push(q) : squares.set(k, [q]); } for (const l of squares.values()) all.add(plantShrubs(l, 'near')); return all; }      // in 200-metre squares, so the ones behind you cost nothing
  const group = new THREE.Group(), mat = toon({ vertexColors: true }, { fColor: 'diffuseColor.rgb*=.80+.40*vnoise3(vW*9.);', fLight: 'outgoingLight+=diffuseColor.rgb*uHorizon*.12;' }), o = new THREE.Object3D(), r = rng(31);
  for (const kind of Object.keys(LEAF)) {
    const all = list.filter(q => q[0] === kind); for (const v of [0, 1]) { const mine = all.filter((_, i) => i % 2 === v); if (!mine.length) continue; const m = new THREE.InstancedMesh(clump(kind, 7 + v * 13, plain), mat, mine.length); mine.forEach(([, x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.y = r() * 6.28; o.scale.set(s, s * (0.9 + r() * 0.2), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); }
  }
  return group;
}
