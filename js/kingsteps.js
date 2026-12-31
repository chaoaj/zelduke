// The two long stairs up the lawn to King Hall, from Google Street View and an aerial photo: pale concrete, seven steps to a flight with landings between,
// a low wall on each side, and four lines of steel handrail on every flight. Their places come from KING_STEPS in tools/massing.py.
import * as THREE from 'three';
import { W, heightAt } from './world.js';
import { toon } from './materials.js';
import { mergeGeometries } from './merge.js';

const PALE = '#cfc7b6', TREAD = '#bdb5a4', NOSE = '#a79f8f', WALL = '#c4bcab', CAP = '#d8d2c3', RAIL = '#aeb4b8', PIER = '#cdc5b4';

export function makeKingSteps({ paint, box, bar }) {
  const group = new THREE.Group(), mat = toon({ vertexColors: true }, { fColor: 'diffuseColor.rgb*=.90+.16*vnoise(vW.xz*1.6+vW.y*2.)-.05*vnoise(vW.xz*9.);' });
  for (const F of W.fronts['the stairs to King Hall'].flights) {
    const g = [], [x, z] = F.top, [nx, nz] = F.way, w = F.w, e = w / 2 + 0.16, put = (s0, s1, y0, y1, a, b, c) => g.push(box(b - a, y1 - y0, s1 - s0, (a + b) / 2, (y0 + y1) / 2, (s0 + s1) / 2, c)), ground = (s, k) => heightAt(x + nx * s + nz * k, z + nz * s - nx * k);
    F.f.forEach(([s0, s1, y0, y1, n], i) => {
      const run = (s1 - s0) / n, from = i ? F.f[i - 1][1] : -0.6; put(from, s0 + 0.02, y0 - 0.7, y0, -w / 2, w / 2, PALE);
      for (let k = 0; k < n; k++) { const y = y0 - 0.155 * (k + 1), a = s0 + run * k, last = k === n - 1; if (!last) { put(a, a + run + 0.02, y - 0.6, y, -w / 2, w / 2, k % 2 ? TREAD : PALE); } put(a - 0.02, a + 0.05, y + 0.02, y + 0.157, -w / 2, w / 2, NOSE); }
      // The side walls: level beside a landing, and sloped beside the steps.
      for (const k of [-1, 1]) { const top = [[from, y0 + 0.42], [s0, y0 + 0.42], [s1, y1 + 0.42]], low = Math.min(ground(s1, k * (e + 0.6)), y1) - 0.7; for (const [h0, h1, d0, d1, c] of [[null, 0, k * e - 0.16, k * e + 0.16, WALL], [0, 0.1, k * e - 0.2, k * e + 0.2, CAP]]) { const p = [...top.map(([s, y]) => [s, y + h1]), ...top.slice().reverse().map(([s, y]) => [s, h0 === null ? low : y + h0])]; g.push(paint(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(...q))), { depth: d1 - d0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(d1, 0, 0), c)); } }
      // Handrails: one inside each wall and two between, each a bent pipe on two posts.
      for (const a of [-w / 2 + 0.12, -w / 6, w / 6, w / 2 - 0.12]) { const p = [[s0 - 0.35, y0], [s0 - 0.3, y0 + 0.9], [s0 + 0.05, y0 + 0.92], [s1 - run + 0.05, y1 + 0.92], [s1 + 0.12, y1 + 0.86], [s1 + 0.16, y1]]; for (let k = 1; k < p.length; k++) g.push(bar([a, p[k - 1][1], p[k - 1][0]], [a, p[k][1], p[k][0]], 0.028, RAIL, 6)); const m = (s0 + s1) / 2; g.push(bar([a, (y0 + y1) / 2 - 0.1, m], [a, (y0 + y1) / 2 + 0.93, m], 0.024, RAIL, 5)); }
    });
    const end = F.f[F.f.length - 1]; put(end[1] - 0.02, end[1] + 1.8, end[3] - 0.5, end[3] + 0.004, -w / 2, w / 2, PALE);
    for (const k of [-1, 1]) { const y = F.f[0][2]; g.push(box(0.75, 1.5, 0.75, k * (e + 0.12), y + 0.05, -0.55, PIER), box(0.9, 0.12, 0.9, k * (e + 0.12), y + 0.84, -0.55, CAP), bar([k * (e + 0.12), y + 0.9, -0.55], [k * (e + 0.12), y + 1.5, -0.55], 0.13, '#23493a', 12), bar([k * (e + 0.12), y + 1.5, -0.55], [k * (e + 0.12), y + 5.0, -0.55], 0.065, '#23493a', 10), box(0.62, 0.16, 0.62, k * (e + 0.12), y + 5.2, -0.55, '#23493a'), box(0.44, 0.1, 0.44, k * (e + 0.12), y + 5.08, -0.55, '#fff1cc')); }
    const m = new THREE.Mesh(mergeGeometries(g), mat); m.position.set(x, 0, z); m.rotation.y = Math.atan2(nx, nz); m.castShadow = m.receiveShadow = true; group.add(m);
  }
  return group;
}
