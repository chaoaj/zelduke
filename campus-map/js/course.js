// The disc golf course in University Park: nine tees, two baskets on every hole, signs and the starting board. Where they stand comes from
// tools/course.py, which reads JMU's course map and scorecard. The round itself is in js/discgolf.js.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { board } from './tunnel.js';

const STEEL = '#8d9499', LINK = '#b9c0c4', BAND = ['#f0c43c', '#7a4fc0'], WOOD = '#7a5a3c';      // A baskets have a gold band, B baskets a purple one
export const NAMES = ['A', 'B'];

/** What to walk round: baskets and sign posts. */
export function solids() { for (const { t, b } of W.golf) { for (const [x, z] of b) W.round.push({ x, z, r: 0.3, h: 1.5 }); const s = sign(t, b); W.round.push({ x: s.x, z: s.z, r: 0.12, h: 1.5 }); } }
// The sign stands to the right of the tee, a little behind it, and faces the player who walks up.
const sign = ([x, z], [[bx, bz]]) => { const yaw = Math.atan2(bx - x, bz - z), s = Math.sin(yaw), c = Math.cos(yaw); return { x: x - c * 1.9 + s * 1.1, z: z + s * 1.9 + c * 1.1, yaw: yaw + Math.PI }; };

export function makeCourse({ paint, box, cyl, bar }) {
  const group = new THREE.Group(), g = [], add = (m, x, y, z, yaw) => { m.position.set(x, y, z); m.rotation.y = yaw; group.add(m); };
  const ring = (r, w, x, y, z, c) => paint(new THREE.TorusGeometry(r, w, 5, 18).rotateX(Math.PI / 2).translate(x, y, z), c);
  const basket = (x, z, k, name) => {
    const y = heightAt(x, z); g.push(cyl(0.028, 0.028, 1.75, x, y + 0.72, z, STEEL, 8), cyl(0.26, 0.26, 0.11, x, y + 1.43, z, BAND[k], 20), ring(0.33, 0.016, x, y + 0.8, z, STEEL), ring(0.33, 0.012, x, y + 0.68, z, STEEL), cyl(0.33, 0.30, 0.02, x, y + 0.6, z, STEEL, 18));
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, s = Math.sin(a), c = Math.cos(a); g.push(bar([x + s * 0.235, y + 1.38, z + c * 0.235], [x + s * 0.13, y + 1.05, z + c * 0.13], 0.009, LINK, 3), bar([x + s * 0.13, y + 1.05, z + c * 0.13], [x + s * 0.04, y + 0.84, z + c * 0.04], 0.009, LINK, 3), bar([x + s * 0.33, y + 0.6, z + c * 0.33], [x + s * 0.33, y + 0.8, z + c * 0.33], 0.007, STEEL, 3)); }
    for (const turn of [0, Math.PI / 2]) for (const e of [0, Math.PI]) { const b = board([name], 0.3, 0.2, k ? '#ffffff' : '#1a0a2e', k ? '#4a2380' : '#f0c43c', null, '"Atkinson Hyperlegible", sans-serif'); add(b, x + Math.sin(turn + e) * 0.012, y + 1.66, z + Math.cos(turn + e) * 0.012, turn + e); }
  };
  W.golf.forEach(({ t: [x, z], b }, i) => {
    const y = heightAt(x, z), [[bx, bz]] = b, yaw = Math.atan2(bx - x, bz - z), slab = new THREE.BoxGeometry(1.7, 0.5, 3.4); g.push(paint(slab.rotateY(yaw).translate(x, y - 0.17, z), '#bdb7ab'));
    const s = sign([x, z], b), sy = heightAt(s.x, s.z); g.push(box(0.1, 1.7, 0.1, s.x, sy + 0.75, s.z, WOOD));
    const words = [`Hole ${i + 1}`, ...b.map(([, , ft, par], k) => `${NAMES[k]}: ${ft} feet, par ${par}`)]; add(board(words, 0.92, 0.66, '#ffffff', '#35205c', '#f0d48a', '"Atkinson Hyperlegible", sans-serif'), s.x + Math.sin(s.yaw) * 0.075, sy + 1.3, s.z + Math.cos(s.yaw) * 0.075, s.yaw); g.push(paint(new THREE.BoxGeometry(0.98, 0.72, 0.04).rotateY(s.yaw).translate(s.x + Math.sin(s.yaw) * 0.05, sy + 1.3, s.z + Math.cos(s.yaw) * 0.05), WOOD));
    b.forEach(([x, z], k) => basket(x, z, k, `${i + 1}${NAMES[k]}`));
  });
  // The starting board, and a basket to practice on
  const m = W.marks.find(q => q.k === 'golf'), my = heightAt(m.x, m.z); for (const e of [-1, 1]) g.push(box(0.14, 2.7, 0.14, m.x + e * 1.15, my + 1.2, m.z, WOOD)); g.push(box(2.7, 0.12, 0.5, m.x, my + 2.6, m.z, '#4d3a2a')); add(board(['University Park', 'Disc Golf', 'Nine holes. Start here.'], 2.1, 1.25, '#ffffff', '#35205c', '#f0d48a'), m.x, my + 1.65, m.z + 0.08, 0); g.push(box(2.2, 1.35, 0.1, m.x, my + 1.65, m.z, '#4d3a2a'));
  const o = new THREE.Mesh(mergeGeometries(g), toon({ vertexColors: true })); o.castShadow = o.receiveShadow = true; group.add(o); return group;
}
