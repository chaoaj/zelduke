// The East Campus Land Bridge: Driver Drive goes through a wide arch of corrugated steel, with a path, rails and planting on top. From Google Street View
// and an aerial photo. The north end is a tall wall of tan blocks; the south end is cut on a slope, with a pale concrete rim.
// t: metres south from the north face. d: metres to the west of the road's middle. Its places come from LANDBRIDGE in tools/massing.py.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, archAt, slopeAt, rimOf, faceAt, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { plantShrubs } from './shrubs.js';
import { rng } from './util.js';

const STEEL = '#a9b1b3', BLOCK = '#c2ad8a', CONCRETE = '#c9c2b2', TAR = '#54565a', GRAVEL = '#8b8172', WALK = '#c9c3b4', KERB = '#a8a191', DARK = '#3a3d40', LAMP = '#fff3cf', YELLOW = '#d9a92e', MULCH = '#4b3728', GRASS = '#58752f';

export function makeLandBridge({ paint, bar }) {
  const T = W.tunnels.find(t => t.face), group = new THREE.Group(), g = [], w = T.w / 2, road = t => T.ya + (T.yb - T.ya) * t / T.l, at = (t, d, y) => [T.a[0] + T.ux * t - T.uz * d, y, T.a[1] + T.uz * t + T.ux * d];
  // A sheet made of four-cornered pieces. rows: lists of points; each piece joins two rows. up: a direction its front should look.
  const sheet = (rows, c, up) => { const P = []; for (let i = 1; i < rows.length; i++) for (let k = 1; k < rows[i].length; k++) { const a = rows[i - 1][k - 1], b = rows[i - 1][k], d = rows[i][k], e = rows[i][k - 1], n = [0, 1, 2].map(q => { const u = (q + 1) % 3, v = (q + 2) % 3; return (b[u] - a[u] + d[u] - e[u]) * (e[v] - a[v] + d[v] - b[v]) - (b[v] - a[v] + d[v] - e[v]) * (e[u] - a[u] + d[u] - b[u]); }), m = up(a), ok = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0; P.push(...(ok ? [a, b, d, a, d, e] : [a, d, b, a, e, d]).flat()); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.computeVertexNormals(); return paint(q, c); };
  const north = () => [-T.ux, 0, -T.uz], south = () => [T.ux * 0.5, 0.85, T.uz * 0.5], sky = () => [0, 1, 0], line = (d, y, t0 = -0.15, t1 = T.l + 0.6) => [at(t0, d, road(t0) + y), at(t1, d, road(t1) + y)];
  // ---------- the road, the sidewalk and the gravel beside them ----------
  const strip = (d0, d1, y, c) => g.push(sheet([line(d0, y), line(d1, y)], c, sky)); strip(-w - 0.5, -4.1, 0, GRAVEL); strip(6.4, w + 0.5, 0, GRAVEL); strip(-4.1, 4.1, 0.01, TAR); strip(4.1, 4.3, 0.08, KERB); strip(4.3, 6.4, 0.08, WALK); g.push(sheet([line(4.1, -0.05), line(4.1, 0.08)], KERB, () => [T.uz, 0, -T.ux]), sheet([line(6.4, -0.05), line(6.4, 0.08)], KERB, () => [-T.uz, 0, T.ux]));
  { const t = T.l + 0.6, ends = y => [at(t, -w - 0.9, road(t) + y), at(t, w + 0.9, road(t) + y)]; g.push(sheet([ends(0), ends(-2.4)], GRAVEL, () => [T.ux, 0, T.uz])); }      // the edge of the floor, where the ground beside it is lower
  for (const d of [-0.14, 0.14]) strip(d - 0.05, d + 0.05, 0.022, YELLOW);
  // ---------- the steel arch ----------
  const rim = rimOf(T, 32), k = (T.rim - T.yb) / (T.l - T.crown); { const cols = rim.map(([d, end]) => [...Array(9).keys()].map(i => { const t = 0.05 + (end - 0.05) * i / 8; return at(t, d, road(t) + archAt(T, d)); })); g.push(sheet(cols, STEEL, a => [T.a[0] - a[0] + T.ux * 20, T.ya + 1 - a[1], T.a[1] - a[2] + T.uz * 20])); }
  const lamps = []; for (let t = 4; t < T.crown; t += 6) for (const d of [-3.4, 3.4]) { const y = road(t) + archAt(T, d) - 0.12; lamps.push([d, t, y]); g.push(bar(at(t, d - 0.75, y), at(t, d + 0.75, y), 0.06, LAMP, 6)); }
  // ---------- the north face: tan blocks, a pale ring round the arch, a coping and a rail ----------
  { const F = T.face, d0 = F[0][0], d1 = F[F.length - 1][0], n = Math.round((d1 - d0) / 0.5), low = [], high = [], open = d => Math.abs(d) < w ? archAt(T, d) : -2.2;
    for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n, [t, y] = faceAt(T, Math.min(d1 - 1e-6, Math.max(d0 + 1e-6, d))); low.push(at(t, d, Math.min(y, road(0) + open(d)))); high.push(at(t, d, y + 0.12)); } g.push(sheet([low, high], BLOCK, north));
    const ring = (r, t, out) => [...Array(33).keys()].map(i => { const a = i / 32 * Math.PI; return at(t, -Math.cos(a) * (w + r), road(0) + Math.sin(a) * (T.h + r) - (i % 32 ? 0 : 0.6)); }); g.push(sheet([ring(0, -0.12), ring(0.62, -0.12)], CONCRETE, north), sheet([ring(0.62, -0.12), ring(0.62, 0.1)], CONCRETE, sky), sheet([ring(0, -0.12), ring(0, 0.3)], CONCRETE, () => [0, -1, 0]));
    const cap = (o, y) => high.map((p, i) => { const d = d0 + (d1 - d0) * i / n, [t] = faceAt(T, Math.min(d1 - 1e-6, Math.max(d0 + 1e-6, d))); return at(t + o, d, p[1] + y); }); g.push(sheet([cap(-0.1, 0), cap(-0.1, 0.16)], CONCRETE, north), sheet([cap(-0.1, 0.16), cap(0.4, 0.16)], CONCRETE, sky), sheet([cap(0.4, 0.16), cap(0.4, -0.3)], CONCRETE, () => [T.ux, 0, T.uz]));
    const top = cap(0.15, 0.16), up = (p, h) => [p[0], p[1] + h, p[2]]; for (let i = 4; i <= n; i += 4) { for (const h of [0.55, 0.95]) g.push(bar(up(top[i - 4], h), up(top[i], h), 0.025, DARK, 5)); g.push(bar(top[i], up(top[i], 0.95), 0.025, DARK, 5)); } }
  // ---------- the south end: a sloping apron of concrete round the arch, with a raised rim ----------
  for (const e of [-1, 1]) { const d = e * (w + 0.06), low = [], high = []; for (let i = 0; i <= 10; i++) { const t = T.crown - 1 + (T.l + 1.2 - T.crown) * i / 10; low.push(at(t, d, road(t) - 2.4)); high.push(at(t, d, Math.max(road(t) - 0.02, slopeAt(T, Math.max(t, T.crown)) + 0.2))); } g.push(sheet([low, high], CONCRETE, () => [T.uz * e, 0, -T.ux * e])); }
  { const y = 0.42, inner = [], outer = [], lip = [], N = rim.length - 1, side = 9.3, t0 = T.crown - 0.7; rim.forEach(([d, t, h], i) => { const a = Math.abs(d), [od, ot] = a > 6.2 ? [Math.sign(d) * side, t0 + (t - t0) * Math.min(1, (a - 6.2) / 1.2)] : [d * 1.5, t0]; inner.push(at(t, d, slopeAt(T, t) + y)); outer.push(at(ot, od, slopeAt(T, Math.max(ot, T.crown)) + y - 0.02)); lip.push(at(t, d, h - 0.03)); });
    g.push(sheet([inner, outer], CONCRETE, south), sheet([lip, inner], '#ddd8ca', a => [T.a[0] + T.ux * 44 - a[0], 0, T.a[1] + T.uz * 44 - a[2]])); for (let i = 1; i <= N; i++) g.push(bar(inner[i - 1], inner[i], 0.16, '#ddd8ca', 6)); }
  const solid = new THREE.Mesh(mergeGeometries(g), toon({ vertexColors: true, side: THREE.DoubleSide }, { uniforms: { uTa: { value: new THREE.Vector4(...T.a, ...T.b) }, uTb: { value: new THREE.Vector4(T.ya, T.yb, T.crown, T.h) } }, fPars: 'uniform vec4 uTa,uTb;', fColor: /* glsl */`
    { vec2 ab0=uTa.zw-uTa.xy; float ln=length(ab0), s0=dot(vW.xz-uTa.xy,ab0/ln), d0=dot(vW.xz-uTa.xy,vec2(-ab0.y,ab0.x)/ln); vec3 q=diffuseColor.rgb;
      if(q.b>q.r+.02&&q.r>.35&&q.r<.45){ float w=smoothstep(.30,.10,fwidth(s0)); diffuseColor.rgb*=mix(.86,.56+.60*abs(sin(s0*8.2)),w)*(.90+.18*vnoise(vec2(s0*.9,vW.y*1.3))); }
      else if(abs(q.r-.5395)<.012&&abs(q.b-.2542)<.012){ float row=floor(vW.y/.30), c=d0/.62+.5*mod(row,2.), r=h21(vec2(floor(c),row)); vec2 f=vec2(fract(c),fract(vW.y/.30)); float gap=smoothstep(0.,.05,min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y))); diffuseColor.rgb*=mix(.98,mix(.80,1.18,r)*mix(.62,1.,gap),smoothstep(.16,.05,fwidth(vW.y))); }
      else diffuseColor.rgb*=.92+.14*vnoise(vW.xz*1.7+vW.y*2.); }`,
    fLight: 'vec2 ab1=uTa.zw-uTa.xy; float l1=length(ab1), s1=dot(vW.xz-uTa.xy,ab1/l1), d1=dot(vW.xz-uTa.xy,vec2(-ab1.y,ab1.x)/l1), y1=mix(uTb.x,uTb.y,s1/l1), in1=smoothstep(0.,9.,s1)*smoothstep(-2.,10.,uTb.z-s1)*step(abs(d1),8.4)*step(vW.y,y1+uTb.w+.02); outgoingLight*=mix(1.,.50,in1); outgoingLight+=diffuseColor.rgb*vec3(1.,.90,.68)*in1*.26; if(diffuseColor.r>.9&&diffuseColor.b<.78&&diffuseColor.b>.5) outgoingLight=vec3(2.3,2.,1.4);' }));
  solid.castShadow = solid.receiveShadow = true; group.add(solid);
  // ---------- the bed behind the north wall ----------
  { const F = T.face, d0 = F[0][0] + 0.01, d1 = F[F.length - 1][0] - 0.01, N = 60, K = 8, P = [], C = [], I = [], m = new THREE.Color(MULCH), e = new THREE.Color(GRASS), c = new THREE.Color(); for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) { const d = d0 + (d1 - d0) * i / N, [t, y] = faceAt(T, d), q = 6.6 * j / K, p = at(t + q, d, 0); P.push(p[0], Math.max(y + 0.06 * q, j ? heightAt(p[0], p[2]) : 0) + 0.04, p[2]); c.copy(m).lerp(e, j > 4 ? 1 : j / 8); C.push(c.r, c.g, c.b); if (i < N && j < K) { const a = i * (K + 1) + j; I.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); const n = q.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const bed = new THREE.Mesh(q, toon({ vertexColors: true, side: THREE.DoubleSide }, { up: true, fColor: 'diffuseColor.rgb*=.66+.68*vnoise(vW.xz*7.)*vnoise(vW.xz*2.3+4.)+.2*vnoise(vW.xz*19.);' })); bed.receiveShadow = true; group.add(bed); }
  // ---------- planting: a row behind the wall, brush on the banks beside the road, and rows of young plants above the south end ----------
  const r = rng(1908), shrubs = [], put = (kind, t, d, s, y) => { const [x, , z] = at(t, d, 0); shrubs.push([kind, x, (y ?? heightAt(x, z)) - 0.06, z, s]); }, some = q => q[Math.floor(r() * q.length)];
  for (let d = -19; d < 21; d += 1.5) { const [t, y] = faceAt(T, d); put(some(['low', 'plum', 'gold', 'low']), t + 1.3 + r() * 0.8, d + r() * 0.5, 0.45 + r() * 0.3, y + 0.08); }
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) put(some(['low', 'juniper', 'low', 'low', 'white']), -3 - r() * 20, s * (12.5 + r() * 8), 0.5 + r() * 0.5);
  for (let j = 0; j < 4; j++) for (let d = -15; d <= 15; d += 1.7) { const t = T.crown - 2.5 - j * 1.6 + (Math.abs(d) > 9.6 ? (Math.abs(d) - 9.6) * 1.5 : 0); put(some(['low', 'low', 'gold', 'plum']), t, d, 0.34 + r() * 0.2); }
  group.add(plantShrubs(shrubs)); return group;
}
