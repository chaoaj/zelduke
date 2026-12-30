// The front of the recreation center, following photos on JMU's UREC pages: a leaning stone base with slim windows, a long band of glass above it,
// and a tall glass bay over the way in, with a terrace, steps, a ramp and planting in front. The blocks behind it come from tools/build_world.py.
// Everything here is in the front's own space: x runs along it, y is up from the terrace, and +z comes out towards the visitor.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { plantShrubs } from './shrubs.js';

const STONE = '#d2c09c', CAP = '#e8dfca', DARK = '#33312d', FRAME = '#454b49', GLASS = '#33505e', PAVE = ['#c6c0b2', '#b8b2a4'], RAIL = '#e9ebea';

export function makeUrec({ paint, box, cyl, bar }) {
  const U = W.urec, group = new THREE.Group(), g = [], s = Math.sin(U.yaw), c = Math.cos(U.yaw), at = (x, z) => [U.mid[0] + c * x + s * z, U.mid[1] - s * x + c * z], land = (x, z) => heightAt(...at(x, z)) - U.y; group.position.set(U.mid[0], U.y, U.mid[1]); group.rotation.y = U.yaw;
  const slab = (pts, wide, x, col) => paint(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: wide, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + wide / 2, 0, 0), col);      // pts: [z, y], pushed along x
  // ---------- the long walls ----------
  const foot = -4.35, top = -5.42, low = -2.4, high = 4.9, lean = Math.atan2(foot - top, high - low), out = y => foot + (top - foot) * (y - low) / (high - low);
  for (const [x0, x1, n] of [[7.1, 38.6, 4], [-39.4, -7.1, 4]]) {
    const w = x1 - x0, mid = (x0 + x1) / 2; g.push(slab([[-6.4, low], [foot, low], [top, high], [-6.4, high]], w, mid, STONE), box(w + 0.1, 0.32, 1.2, mid, 5.04, -5.72, CAP));
    for (let i = 0; i < n; i++) for (const d of [-0.95, 0.95]) { const x = x0 + (i + 0.5) * w / n + d, y = 2.35, z = out(y), win = (a, b, t, col) => paint(new THREE.BoxGeometry(a, b, t).rotateX(-lean).translate(x, y, z), col); g.push(win(0.98, 2.35, 0.10, CAP), win(0.72, 2.1, 0.16, DARK), win(0.60, 1.96, 0.20, GLASS), win(0.64, 0.06, 0.23, FRAME)); }
    for (let x = x0 + 0.15; x <= x1; x += (w - 0.3) / 7) g.push(box(0.26, 2.85, 0.3, x, 6.58, -5.38, DARK)); g.push(box(w, 0.42, 0.34, mid, 8.0, -5.42, DARK), box(w, 0.14, 0.34, mid, 5.24, -5.4, FRAME)); for (let y of [5.95, 7.25]) g.push(box(w, 0.07, 0.12, mid, y, -5.38, '#aeb8b6'));
    for (let x = x0 + 0.8; x < x1; x += 2.3) g.push(box(0.16, 0.22, 1.2, x, 8.02, -4.95, DARK));      // brackets under the eaves
  }
  // ---------- the glass bay and the way in ----------
  for (const x of [-7.02, 7.02]) for (const z of [0.02, -5.8]) g.push(box(0.34, 5.8, 0.34, x, 7.3, z, DARK));
  g.push(box(14.5, 0.5, 0.36, 0, 9.96, 0.04, DARK), box(14.6, 0.36, 0.5, 0, 4.42, 0.06, CAP)); for (const x of [-5.1, -3.4, 3.4, 5.1]) g.push(box(0.2, 5.4, 0.22, x, 7.2, 0.06, DARK)); for (const y of [5.75, 8.65]) g.push(box(14, 0.1, 0.16, 0, y, 0.07, '#aeb8b6'));
  for (const x of [-7.06, 7.06]) { g.push(box(0.36, 0.5, 5.9, x, 9.96, -2.9, DARK), box(0.42, 0.36, 5.9, x, 4.42, -2.9, CAP)); for (const z of [-1.5, -3, -4.5]) g.push(box(0.2, 5.4, 0.2, x, 7.2, z, DARK)); }
  g.push(box(14.2, 1.42, 0.62, 0, 3.7, -0.28, STONE), box(11.3, 0.16, 3.6, 0, 3.02, -1.75, CAP)); for (const x of [-5.75, -1.95, 1.95, 5.75]) g.push(slab([[-1.0, -0.2], [0.42, -0.2], [0.06, 3.1], [-1.0, 3.1]], x > -5 && x < 5 ? 1.05 : 1.5, x + (Math.abs(x) > 5 ? Math.sign(x) * 0.52 : 0), STONE));
  for (const x of [-1.95, 1.95]) g.push(box(0.34, 0.5, 0.14, x, 2.45, 0.18, DARK), box(0.22, 0.34, 0.1, x, 2.42, 0.24, '#fff1cc')); for (const x of [-3.8, 0, 3.8]) g.push(cyl(0.16, 0.16, 0.05, x, 2.92, -1.7, '#fff1cc', 14));
  g.push(box(11.3, 3.1, 0.14, 0, 1.5, -3.46, FRAME)); for (const x of [-3.8, 0, 3.8]) for (const d of [-1, 1]) {      // three pairs of glass doors, with a window over each
    const m = x + d * 0.86; g.push(box(1.5, 2.2, 0.18, m, 1.16, -3.45, GLASS), box(1.5, 0.52, 0.18, m, 2.68, -3.45, GLASS), box(1.56, 0.3, 0.22, m, 0.18, -3.45, FRAME), box(0.05, 0.9, 0.3, x + d * 0.22, 1.15, -3.42, '#d9dcdb')); }
  // ---------- terrace, steps and ramp ----------
  g.push(box(18, 2.4, 10.5, 0, -1.2, 1.25, PAVE[1]), box(17.9, 0.03, 10.4, 0, 0.008, 1.25, PAVE[0])); for (let x = -7.5; x < 9; x += 1.5) g.push(box(0.03, 0.034, 10.3, x, 0.01, 1.25, PAVE[1])); for (let z = -2.5; z < 6.4; z += 1.5) g.push(box(17.8, 0.034, 0.03, 0, 0.01, z, PAVE[1]));
  const wall = (x, z, w, d, h = 0.92, y0 = -1.8) => g.push(box(w, h - y0, d, x, (h + y0) / 2, z, STONE), box(w + 0.16, 0.14, d + 0.16, x, h + 0.05, z, CAP)); wall(0, 6.42, 9.0, 0.4); wall(-8.9, 1.2, 0.4, 10.5); wall(8.9, 2.35, 0.4, 8.2);
  const run = U.risers * 0.36, drop = U.risers * 0.155; for (const x of [-6.75, 6.75]) {
    for (let i = 0; i < U.risers; i++) { const y = -(i + 1) * 0.155; g.push(box(4.5, y + 2.2, 0.37, x, (y - 2.2) / 2, 6.5 + (i + 0.5) * 0.36, PAVE[1]), box(4.4, 0.03, 0.33, x, y + 0.004, 6.5 + (i + 0.5) * 0.36, PAVE[i % 2]), box(4.4, 0.05, 0.05, x, y - 0.02, 6.5 + (i + 1) * 0.36 - 0.02, '#7e786b')); }
    for (const d of [-2.2, 2.2]) { g.push(slab([[6.2, -2], [6.2 + run + 0.6, -2], [6.2 + run + 0.6, 0.92 - drop], [6.6, 0.92]], 0.4, x + d, STONE), slab([[6.2, 0.92], [6.6, 0.92], [6.2 + run + 0.68, 0.92 - drop], [6.2 + run + 0.68, 1.06 - drop], [6.6, 1.06], [6.2, 1.06]], 0.52, x + d, CAP)); }
    for (const h of [0.55, 0.92]) g.push(bar([x, h, 6.3], [x, h - drop, 6.5 + run], 0.028, RAIL, 8)); for (const k of [0, 0.5, 1]) g.push(bar([x, -drop * k - 0.1, 6.4 + run * k], [x, 0.92 - drop * k, 6.4 + run * k], 0.028, RAIL, 8));
  }
  { const L = 13.5, a = Math.atan2(U.ramp, L), len = Math.hypot(L, U.ramp), piece = (w, h, d, y, z, col) => paint(new THREE.BoxGeometry(w, h, d).rotateZ(-a).translate(9 + L / 2, -U.ramp / 2 + y, z), col); g.push(piece(len + 0.1, 0.8, 2.3, -0.40, -2.95, PAVE[1]), piece(len, 0.03, 2.2, 0.008, -2.95, PAVE[0]), piece(len, 1.7, 0.36, -0.05, -1.72, STONE), piece(len + 0.1, 0.13, 0.5, 0.86, -1.72, CAP)); for (const z of [-3.95, -1.98]) { g.push(piece(len - 0.4, 0.05, 0.05, z < -3 ? 0.86 : 0.70, z, RAIL)); if (z < -3) for (let k = 0; k <= 6; k++) { const x = 9.2 + k * (L - 0.4) / 6; g.push(box(0.045, 0.95, 0.045, x, 0.42 - U.ramp * (x - 9) / L, z, RAIL)); } } }
  // ---------- shelters over the bike racks at each end ----------
  for (const x of [44, -47.6]) {
    const z = x > 0 ? -5.4 : -6.3, y = land(x, z), P = []; for (let i = 0; i <= 10; i++) { const t = i / 10; P.push([-1.5 + t * 3, 2.45 + Math.sin(t * Math.PI) * 0.42]); } for (const q of [...P].reverse()) P.push([q[0], q[1] + 0.06]);
    g.push(slab(P, 7.4, x, '#3c4a4e').translate(0, y, z)); for (const a of [-3.3, 0, 3.3]) { for (const d of [-1.25, 1.25]) g.push(cyl(0.05, 0.05, 2.9, x + a, y + 1.15, z + d, DARK, 8)); g.push(slab(P.map(q => [q[0], q[1] - 0.09]), 0.1, x + a, DARK).translate(0, y, z)); }
  }
  // Fine lines in the stone show the courses.
  const solid = new THREE.Mesh(mergeGeometries(g), toon({ vertexColors: true }, { shine: 0.12, vPars: 'varying vec3 vL, vN2;', vPos: 'vL=position; vN2=normal;', fPars: 'varying vec3 vL, vN2;',
    fColor: 'float isStone=step(.5,diffuseColor.r)*step(diffuseColor.b,.45)*step(.25,diffuseColor.b)*step(abs(vN2.y),.6); float al=abs(vN2.x)>.7?vL.z:vL.x, row=floor(vL.y/.61), far1=smoothstep(.10,.02,fwidth(vL.y)); vec2 q=abs(fract(vec2(al/1.22+mod(row,2.)*.5,vL.y/.61))-.5); float ln=max(smoothstep(.488,.496,q.x),smoothstep(.476,.492,q.y)); diffuseColor.rgb*=mix(1.,mix(1.,.76,ln)*(.95+.10*h21(vec2(floor(al/1.22+mod(row,2.)*.5),row))),isStone*far1);',
    fLight: 'if(diffuseColor.r>.96&&diffuseColor.b>.45&&diffuseColor.b<.86) outgoingLight=mix(outgoingLight,vec3(2.4,1.75,.95),smoothstep(.2,.8,uNight));' })); solid.castShadow = solid.receiveShadow = true; group.add(solid);

  // The name over the doors: dark bronze letters on stone, a contrast of 8 to 1.
  const t = document.createElement('canvas'); t.width = 2048; t.height = 150; const k = t.getContext('2d'); k.font = '700 112px "Marcellus", serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#2a2016'; k.fillText('UNIVERSITY RECREATION CENTER', 1024, 80, 1990); const map = new THREE.CanvasTexture(t); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const name = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 0.85), toon({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); name.position.set(0, 3.72, 0.045); name.receiveShadow = true; group.add(name);

  // ---------- planting ----------
  const bed = new THREE.PlaneGeometry(8.2, 4.3, 12, 6).rotateX(-Math.PI / 2).translate(0, 0, 8.85), p = bed.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i)) + 0.08); bed.computeVertexNormals(); const soil = new THREE.Mesh(bed, toon({ color: '#4b3728' }, { fColor: 'diffuseColor.rgb*=.7+.6*vnoise(vW.xz*8.);' })); soil.receiveShadow = true; group.add(soil);
  const list = []; for (let x = -3.6; x <= 3.7; x += 0.9) for (const [z, kind] of [[7.4, 'low'], [8.7, 'gold'], [10.1, 'low']]) list.push([kind, x + (z > 8 ? 0.4 : 0), land(x, z), z, 0.72]);
  for (const x of [13.5, 18.5, 29.5, 35, -12.5, -18, -24, -30, -36]) { const z = x > 0 && x < 24 ? -0.55 : -2.7; list.push(['round', x, land(x, z) - 0.1, z, 1.75]); } for (let x = -37.5; x < -9.5; x += 1.15) if (Math.abs(((x + 12) % 6) + 0) > 1.5) list.push(['low', x, land(x, -3.6), -3.6, 0.72]); for (let x = 27.2; x < 38; x += 1.15) list.push(['low', x, land(x, -3.7), -3.7, 0.72]);
  group.add(plantShrubs(list)); return group;
}
