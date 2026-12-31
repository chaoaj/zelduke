// The north end of Newman Lake, from an aerial photo: an arched footbridge with white rails, the wall and culvert where the road's fill stops at the water,
// a bed of rocks and shrubs above it, and pale stones along both banks.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt, onSpan, within } from './world.js';
import { mergeGeometries } from './merge.js';
import { plantShrubs } from './shrubs.js';
import { stoneWork, along, beside, STONE } from './shapes.js';
import { rng } from './util.js';
import { keepNear } from './far.js';

const WHITE = '#e9e6dc', PLANK = ['#8b8379', '#81796f', '#958c81'], CONCRETE = '#bdb7aa', CAP = '#ded9cc';

export function makeLakeside({ paint, box, cyl, bar }) {
  const group = new THREE.Group(), g = [], b = W.bridges.find(o => o.k === 'lake'), L = W.lakeside, lake = W.lakes.find(l => within(l.p, -530, -109));
  // ---------- the footbridge. s: along it, d: across, y: from the sea up ----------
  const at = (s, d) => [b.a[0] + b.ux * s - b.uz * d, b.a[1] + b.uz * s + b.ux * d], top = s => onSpan(b, ...at(s, 0)).y, turn = Math.atan2(-b.uz, b.ux), half = b.w / 2;
  const lie = (s0, s1, d0, d1, h0, h1, c) => { const y0 = top(s0), y1 = top(s1), l = Math.hypot(s1 - s0, y1 - y0), [x, z] = at((s0 + s1) / 2, (d0 + d1) / 2); g.push(box(l, h1 - h0, d1 - d0, 0, (h0 + h1) / 2, 0, c).rotateZ(Math.atan2(y1 - y0, s1 - s0)).rotateY(turn).translate(x, (y0 + y1) / 2, z)); };
  const n = Math.round(b.l / 0.3); for (let i = 0; i < n; i++) lie(i * b.l / n, (i + 1) * b.l / n - 0.015, -half + 0.12, half - 0.12, -0.07, 0.012, PLANK[(i * 7) % 3]);
  const parts = 20; for (let i = 0; i < parts; i++) { const s0 = i * b.l / parts, s1 = (i + 1) * b.l / parts + 0.02, u = (i + 0.5) / parts, deep = 0.42 + 0.55 * (2 * u - 1) ** 2; for (const e of [-1, 1]) { const d = e * (half - 0.06); lie(s0, s1, d - 0.1, d + 0.1, -deep, 0.07, WHITE); for (const h of [0.35, 0.68]) lie(s0, s1, d - 0.02, d + 0.02, h - 0.02, h + 0.02, WHITE); lie(s0, s1, d - 0.045, d + 0.045, 1.03, 1.1, WHITE); const [x, z] = at(s0, d); g.push(cyl(0.035, 0.035, 1.05, x, top(s0) + 0.52, z, WHITE, 8)); } }
  for (const [s, e] of [[0, -1], [b.l, 1]]) { const y = top(s), put = (s0, s1, d0, d1, y0, y1, c) => { const [x, z] = at((s0 + s1) / 2, (d0 + d1) / 2); g.push(box(Math.abs(s1 - s0), y1 - y0, d1 - d0, 0, (y0 + y1) / 2, 0, c).rotateY(turn).translate(x, 0, z)); }; put(s - e * 2.3, s + e * 1.0, -half - 0.35, half + 0.35, lake.y - 1.6, y - 0.12, CONCRETE); for (const k of [-1, 1]) { const d = k * (half + 0.2); put(s - e * 1.2, s + e * 1.6, d - 0.2, d + 0.2, y - 1.2, y + 0.42, CONCRETE); put(s - e * 1.25, s + e * 1.65, d - 0.27, d + 0.27, y + 0.42, y + 0.52, CAP); } }
  // ---------- the wall at the head of the lake, with a culvert for the stream ----------
  const [[x0, z0], [x1, z1]] = L.wall, l = Math.hypot(x1 - x0, z1 - z0), wt = Math.atan2(-(z1 - z0), x1 - x0), cx = l * 0.56, r = 0.95, low = lake.y - 1.4, H = L.top + 0.35 - low, shape = new THREE.Shape([[-2.8, 0], [cx - r, 0], [cx - r, lake.y - low + 0.35], ...[...Array(13).keys()].map(i => [cx - Math.cos(i / 12 * Math.PI) * r, lake.y - low + 0.35 + Math.sin(i / 12 * Math.PI) * r]), [cx + r, 0], [l + 1.2, 0], [l + 1.2, H], [-2.8, H]].map(q => new THREE.Vector2(...q)));
  const set = q => { if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); g.push(q.rotateY(wt).translate(x0, 0, z0)); }; set(paint(new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false }).translate(0, low, -0.5), STONE)); set(box(l + 4.2, 0.16, 0.8, l / 2 - 0.8, L.top + 0.42, -0.22, CAP)); set(cyl(r + 0.05, r + 0.05, 5, 0, 0, 0, '#15171a', 20).rotateX(Math.PI / 2).translate(cx, lake.y + 0.35, -3.1)); for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI; set(box(0.3, 0.42, 0.12, 0, r + 0.2, 0.08, CAP).rotateZ(a - Math.PI / 2).translate(cx, lake.y + 0.35, 0)); }
  set(box(l + 2.2, 0.5, 3.3, l / 2, L.top - 0.24, -1.9, '#8a8478'));
  // White pipe rails along the lake side of the road.
  const rail = beside(L.road.slice(1, 3), 3.4), posts = along(rail, 2.2, 0.2); posts.forEach(([x, z], i) => { const y = heightAt(x, z); g.push(cyl(0.035, 0.035, 1.15, x, y + 0.5, z, WHITE, 8)); if (i) for (const h of [0.55, 1.05]) { const [px, pz] = posts[i - 1]; g.push(bar([px, heightAt(px, pz) + h, pz], [x, y + h, z], 0.03, WHITE, 6)); } });
  for (const q of g) if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); const solid = new THREE.Mesh(mergeGeometries(g), stoneWork()); solid.castShadow = solid.receiveShadow = true; group.add(solid);
  // ---------- stones along the banks, and in the bed above the wall ----------
  const R = rng(71), spots = [], [north, south] = L.stones, p = lake.p, bridgeClear = (x, z) => { const s = onSpan(b, x, z); return s.t < -1.5 || s.t > b.l + 1.5 || Math.abs(s.d) > half + 0.7; };
  for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], m = Math.hypot(bx - ax, bz - az); for (let t = 0; t < m; t += 0.34) for (let k = 0; k < 3; k++) { const x = ax + (bx - ax) * t / m + (R() - 0.5) * 4.6, z = az + (bz - az) * t / m + (R() - 0.5) * 1.6; if (z < north || z > south || !bridgeClear(x, z)) continue; const y = heightAt(x, z); if (y < lake.y - 0.45 || y > lake.y + 1.15) continue; spots.push([x, y, z, 0.2 + R() * 0.32]); } }
  for (let i = 0; i < 90; i++) { const t = R() * (l + 1), d = 0.9 + R() * 3.2, x = x0 + (x1 - x0) * t / l + (z1 - z0) / l * d, z = z0 + (z1 - z0) * t / l - (x1 - x0) / l * d; spots.push([x, Math.max(L.top, heightAt(x, z)), z, 0.16 + R() * 0.24]); }
  const rock = new THREE.IcosahedronGeometry(1, 1), v = rock.attributes.position; for (let i = 0; i < v.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(v.getX(i) * 5.1 + v.getY(i) * 3.7 + v.getZ(i) * 4.3)); v.setXYZ(i, v.getX(i) * k, v.getY(i) * k * 0.72, v.getZ(i) * k); } rock.computeVertexNormals();
  const o = new THREE.InstancedMesh(rock, toon({ color: '#ffffff' }, { fColor: 'diffuseColor.rgb*=.82+.3*vnoise(vW.xz*3.+vW.y*4.);' }), spots.length), q = new THREE.Object3D(), c = new THREE.Color(); spots.forEach(([x, y, z, s], i) => { q.position.set(x, y + s * 0.16, z); q.rotation.set(R() * 0.7, R() * 6.28, R() * 0.7); q.scale.set(s * (0.8 + R() * 0.6), s, s * (0.8 + R() * 0.5)); q.updateMatrix(); o.setMatrixAt(i, q.matrix); o.setColorAt(i, c.set(['#c9c7c0', '#b6b5b0', '#d6d3ca', '#a5a6a4'][i % 4])); }); o.receiveShadow = true; group.add(keepNear(o, 240));
  group.add(plantShrubs([...Array(9).keys()].map(i => { const t = 0.8 + i * (l - 1) / 8, d = 1.6 + (i % 2) * 1.3, x = x0 + (x1 - x0) * t / l + (z1 - z0) / l * d, z = z0 + (z1 - z0) * t / l - (x1 - x0) / l * d; return [i % 3 ? 'low' : 'gold', x, Math.max(L.top, heightAt(x, z)), z, 0.7]; }), true));
  return group;
}
