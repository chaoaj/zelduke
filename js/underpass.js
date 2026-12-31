// The walking tunnel under South Main Street, between the Quad side and the Forbes Center: two sunken courts with stone walls, an arch at each end,
// steps up to the street, and a lit vault between. Its places come from MAIN in tools/massing.py. x runs north-east here, and z towards the Quad.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { stoneWork, STONE } from './shapes.js';

const CAP = '#ded9cc', PAVE = '#c3bcad', TREAD = '#b6afa0', DARK = '#26292c', LAMP = '#fff1cc', WALL = '#b5a792';

export function makeUnderpass({ paint, box, cyl, bar }) {
  const U = W.underpass, g = [], street = U.street, c = Math.cos(U.yaw), s = Math.sin(U.yaw), world = (a, b) => [U.mid[0] + c * a + s * b, U.mid[1] - s * a + c * b], land = (a, b) => heightAt(...world(a, b)), group = new THREE.Group(), [wa, wb, wy] = U.west, [ea, eb, ey] = U.east, half = U.w / 2, spring = 1.75;
  const curve = (r, up, n = 20) => [...Array(n + 1).keys()].map(i => { const t = Math.PI * (i / n); return [Math.cos(t) * r, up + Math.sin(t) * (U.h - spring)]; });
  // A stone wall along x, with an arch in it. face: which way it looks along z.
  const wall = (x0, x1, z, y, mid, face) => {
    const top = street - y + 0.95, q = new THREE.Shape([[x0 - mid, -0.7], [-half, -0.7], ...curve(half, spring).reverse(), [half, -0.7], [x1 - mid, -0.7], [x1 - mid, top], [x0 - mid, top]].map(v => new THREE.Vector2(...v)));
    g.push(paint(new THREE.ExtrudeGeometry(q, { depth: 0.55, bevelEnabled: false }).translate(mid, y, face > 0 ? z - 0.5 : z - 0.05), STONE), box(x1 - x0 + 0.1, 0.16, 0.8, (x0 + x1) / 2, y + top + 0.06, z + (face > 0 ? -0.22 : 0.22), CAP));
    const ring = new THREE.Shape([...curve(half + 0.45, spring), ...curve(half, spring).reverse()].map(v => new THREE.Vector2(...v))); g.push(paint(new THREE.ExtrudeGeometry(ring, { depth: 0.7, bevelEnabled: false }).translate(mid, y, face > 0 ? z - 0.55 : z - 0.15), CAP)); for (const e of [-1, 1]) g.push(box(0.45, spring + 0.3, 0.7, mid + e * (half + 0.225), y + spring / 2 - 0.15, z + (face > 0 ? -0.2 : 0.2), CAP));
  };
  const [p0, p1] = U.plaza, [c0, c1, c2] = U.court; wall(p0, 14.5, wb, wy, wa, -1); wall(-17.6, 21.2, eb, ey, ea, 1);
  const tall = (x, z0, z1, y) => g.push(box(0.55, street - y + 1.6, z1 - z0, x, (street + y) / 2 + 0.15, (z0 + z1) / 2, STONE), box(0.8, 0.16, z1 - z0 + 0.1, x, street + 1.0, (z0 + z1) / 2, CAP)); tall(p0 - 0.25, -4, wb, wy); tall(p1 + 0.25, -2.4, wb, wy);
  for (const o of W.porches) if (o.n === 'walk1') { const dx = o.x - U.mid[0], dz = o.z - U.mid[1], a = c * dx - s * dz, b = s * dx + c * dz; g.push(box(o.w, 0.4, o.d, a, o.y - 0.2, b + o.d / 2, PAVE)); }      // the sidewalks at the top
  // Steps up to the street.
  for (const q of U.stairs) {
    const [a, b] = q.top, [da, db] = q.way, n = q.risers, step = q.run / n, top = q.foot + n * 0.155, put = (t0, t1, y0, y1, w0, w1, col) => { const t = (t0 + t1) / 2, m = (w0 + w1) / 2, along = Math.abs(t1 - t0), wide = w1 - w0; g.push(box(da ? along : wide, y1 - y0, da ? wide : along, a + da * t + (da ? 0 : m), (y0 + y1) / 2, b + db * t + (da ? m : 0), col)); };
    put(-0.4, 0.5, top - 1, top, -q.w / 2, q.w / 2, PAVE); for (let i = 0; i < n; i++) put(0.5 + i * step, 0.5 + (i + 1) * step, q.foot - 0.6, top - 0.155 * (i + 1), -q.w / 2, q.w / 2, i % 2 ? PAVE : TREAD);
    const sides = da ? [q.w / 2 + 0.2] : [-q.w / 2 - 0.15]; for (const e of sides) for (let i = 0; i < 6; i++) { const t0 = 0.5 + q.run * i / 6, t1 = 0.5 + q.run * (i + 1) / 6, y = top - (top - q.foot) * i / 6; put(t0, t1, q.foot - 0.8, y + 0.5, e - 0.2, e + 0.2, STONE); put(t0 - 0.03, t1 + 0.03, y + 0.5, y + 0.6, e - 0.28, e + 0.28, CAP); }
    const line = (e, t, h) => { const y = top - (top - q.foot) * t + h, d = 0.5 + q.run * t; return [a + da * d + (da ? 0 : e), y, b + db * d + (da ? e : 0)]; }; for (const e of [-q.w / 2 + 0.16, q.w / 2 - 0.16]) { g.push(bar(line(e, 0, 0.92), line(e, 1, 0.92), 0.028, DARK, 6)); for (const t of [0, 0.25, 0.5, 0.75, 1]) g.push(bar(line(e, t, 0), line(e, t, 0.92), 0.02, DARK, 5)); }
  }
  // Lamps with white globes at the walls, and low stone walls beside the walk up towards the Quad.
  const globe = (a, y, b) => g.push(cyl(0.05, 0.08, 1.3, a, y + 0.65, b, DARK, 10), paint(new THREE.SphereGeometry(0.24, 18, 12).translate(a, y + 1.45, b), LAMP)); for (const a of [-12, -3.5, 11]) globe(a, street + 1.0, wb + 0.2); for (const a of [-9, -2.6, 7.8, 14]) globe(a, street + 1.0, eb - 0.2);
  for (const e of [-1, 1]) for (let b = c2 + 0.5; b < 56; b += 2) { const a = ea - (b - eb) * 0.06 + e * (e < 0 ? 3.0 : 3.0), y = land(a, b + 1), h = 0.75; g.push(box(0.45, h + 1, 2.03, a, y + h / 2 - 0.5, b + 1, STONE), box(0.62, 0.12, 2.05, a, y + h + 0.05, b + 1, CAP)); }
  // The court in front of Forbes: rings set in the paving, planters, and picnic tables.
  const y = wy, mid = [2.5, -5.2]; for (const r of [1.4, 2.6, 3.8]) g.push(paint(new THREE.RingGeometry(r, r + 0.22, 56).rotateX(-Math.PI / 2).translate(mid[0], y + 0.012, mid[1]), '#8d8577')); for (let i = 0; i < 12; i++) g.push(box(0.12, 0.01, 2.2, 0, y + 0.01, 2.6, '#8d8577').rotateY(i * Math.PI / 6).translate(mid[0], 0, mid[1]));
  const solid = (a, b, r, h) => { const [x, z] = world(a, b); W.round.push({ x, z, r, h }); };
  for (const [a, b] of [[-8.6, -1.4], [-8.6, -6.6], [11.2, -3.6]]) { solid(a, b, 1.05, 0.9); g.push(box(1.8, 0.08, 0.8, a, y + 0.75, b, '#4d5a4f'), ...[-0.62, 0.62].map(e => box(1.8, 0.06, 0.28, a, y + 0.45, b + e, '#4d5a4f')), ...[-0.6, 0.6].map(e => box(0.08, 0.75, 1.3, a + e, y + 0.37, b, DARK))); }
  for (const [a, b] of [[-11.4, 2.2], [9.4, 2.3], [-11.2, -10.6]]) { solid(a, b, 0.8, 1); g.push(cyl(0.75, 0.6, 0.7, a, y + 0.35, b, CAP, 20), cyl(0.66, 0.66, 0.06, a, y + 0.7, b, '#4b3728', 20), paint(new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.8, 1).translate(a, y + 1.1, b), '#4f7436')); }
  const place = m => { m.position.set(U.mid[0], 0, U.mid[1]); m.rotation.y = U.yaw; m.castShadow = m.receiveShadow = true; group.add(m); }; for (const q of g) if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); place(new THREE.Mesh(mergeGeometries(g), stoneWork()));

  // The vault. It runs from the east arch down to the west one.
  const long = eb - wb, q = [], tilt = o => { const p = o.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) - wb) / long; p.setX(i, p.getX(i) + wa + (ea - wa) * t); p.setY(i, p.getY(i) + wy + (ey - wy) * t); } q.push(o); };
  const ring = new THREE.Shape([[half + 0.4, -0.4], ...[...curve(half + 0.4, spring + 0.25)], [-half - 0.4, -0.4], [-half, -0.4], ...curve(half, spring).reverse(), [half, -0.4]].map(v => new THREE.Vector2(...v))); tilt(paint(new THREE.ExtrudeGeometry(ring, { depth: long - 0.1, bevelEnabled: false }).translate(0, 0, wb + 0.05), WALL)); tilt(box(U.w, 0.3, long, 0, -0.145, wb + long / 2, '#8f8d88')); for (const e of [-1, 1]) tilt(box(0.05, 0.9, long - 0.2, e * (half - 0.02), 0.45, wb + long / 2, '#7d6f60'));
  for (let t = 2; t < long - 1; t += 3.4) for (const e of [-1, 1]) tilt(box(0.12, 0.16, 1.1, e * (half - 0.14), spring + 0.32, wb + t, '#fff3cf'));
  const m = new THREE.Mesh(mergeGeometries(q), toon({ vertexColors: true }, { uniforms: { uMid: { value: new THREE.Vector4(U.mid[0], U.mid[1], s, c) } }, fPars: 'uniform vec4 uMid;', fColor: 'diffuseColor.rgb*=.86+.2*vnoise(vec2(vW.x+vW.z,vW.y*1.6)*1.4);', fLight: `float along1=(vW.x-uMid.x)*uMid.z+(vW.z-uMid.y)*uMid.w, in1=smoothstep(${(wb - 1).toFixed(1)},${(wb + 7).toFixed(1)},along1)*smoothstep(${(eb + 1).toFixed(1)},${(eb - 7).toFixed(1)},along1); outgoingLight*=mix(1.,.4,in1); outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.62)*in1*.42; if(diffuseColor.r>.78&&diffuseColor.b<.78&&diffuseColor.b>.45) outgoingLight=vec3(2.3,2.,1.4);` })); place(m); return group;
}
