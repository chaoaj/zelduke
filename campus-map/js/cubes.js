// The light sculpture on the lawn side of Duke Hall: a walk-through cluster of open bronze cubes, seventeen chambers in all, turned and stacked at odd angles. It is this game's own design.
// Its lights come on at 5 in the evening and go off at half past six in the morning, by the game's clock.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { clamp } from './util.js';

export const LIGHTS_ON = 17, LIGHTS_OFF = 6.5;
// Each chamber: how big, where it sits (x, up, z), how far it is turned, and its light's colour. The ones on the ground are tall enough to walk through.
const GOLD = '#ffc766', VIOLET = '#b98cff', PALE = '#ffe2a8', ROSE = '#ff9fb0';
const CUBES = [[3.0, 0, 0, 0, 0, GOLD], [2.6, -3.1, 0, 1.2, 0.25, VIOLET], [2.6, 3.1, 0, -0.8, -0.2, PALE], [2.4, 0.6, 0, 3.2, 0.12, ROSE], [2.4, -0.9, 0, -3.1, -0.15, VIOLET], [2.3, 3.5, 0, 2.3, 0.4, GOLD], [2.3, -4.2, 0, -1.9, -0.35, PALE], [2.3, 3.1, 0, -3.8, 0.3, ROSE], [2.2, -3.3, 0, 4.3, 0.5, GOLD],
  [2.2, 0, 3.0, 0, 0.35, PALE], [1.8, -3.1, 2.6, 1.2, 0.6, ROSE], [1.7, 3.1, 2.6, -0.8, 0.3, VIOLET], [1.5, 0.6, 2.4, 3.2, -0.3, GOLD], [1.4, -0.9, 2.4, -3.1, 0.5, PALE], [1.4, 0, 5.2, 0, 0.1, GOLD], [1.2, 3.5, 2.3, 2.3, 0.0, VIOLET], [1.1, 3.1, 2.3, -3.8, 0.7, PALE]];
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
// The twelve edges of a cube, s metres across, standing on y = 0. a and b: how thick each edge is, both ways.
function frame(s, a, b = a) {
  const out = [], h = s / 2; for (const u of [-1, 1]) for (const v of [-1, 1]) for (const g of [new THREE.BoxGeometry(s + a, a, b).translate(0, h + u * h, v * h), new THREE.BoxGeometry(a, s + a, b).translate(u * h, h, v * h), new THREE.BoxGeometry(b, a, s + a).translate(u * h, h + v * h, 0)]) { g.deleteAttribute('uv'); out.push(g); } return mergeGeometries(out);
}
const lamps = []; let pool = null;

export function makeCubes() {
  const group = new THREE.Group(), m = W.marks.find(q => q.k === 'cubes'); if (!m) return group; const y = heightAt(m.x, m.z), metal = []; group.position.set(m.x, y, m.z); group.rotation.y = m.turn;
  const glow = (g, c, key) => { const k = toon({ color: '#d9d2c0', emissive: c, emissiveIntensity: 0 }), o = new THREE.Mesh(g, k); lamps.push({ k, key }); group.add(o); return o; };
  CUBES.forEach(([s, x, up, z, turn, c], i) => { const put = g => g.rotateY(turn).translate(x, up + (up ? 0.05 : 0.0), z); metal.push(paint(put(frame(s, 0.10)), '#7b5732')); glow(put(mergeGeometries([frame(s, 0.118, 0.035), frame(s, 0.035, 0.118)])), c, 0.4 + i * 0.7); });
  // The lantern: a small solid cube hung by its corner inside the upper chamber in the middle.
  { const [s, x, up, z] = CUBES[9], at = up + s * 0.5, g = new THREE.BoxGeometry(0.72, 0.72, 0.72).rotateX(Math.PI / 4).rotateZ(0.6155); g.deleteAttribute('uv'); glow(g.translate(x, at, z), '#fff0cf', 5.4); metal.push(paint(new THREE.CylinderGeometry(0.018, 0.018, s * 0.5 - 0.5, 8).translate(x, up + s - (s * 0.5 - 0.5) / 2, z), '#5f4327')); for (const r of [0, Math.PI / 2]) metal.push(paint(new THREE.BoxGeometry(s, 0.05, 0.05).rotateY(r + 0.35).translate(x, up + s, z), '#7b5732')); }
  for (const [g, k] of [[metal, toon({ vertexColors: true }, { shine: 0.8, fColor: 'diffuseColor.rgb=mix(diffuseColor.rgb*1.15,vec3(.10,.19,.17),.4*smoothstep(.45,.8,vnoise(vW.xz*6.+vW.y*4.)));' })]]) { const o = new THREE.Mesh(mergeGeometries(g), k); o.castShadow = o.receiveShadow = true; group.add(o); }
  // Light on the paving round it, laid over the ground.
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 127); g.addColorStop(0, '#ffd48a'); g.addColorStop(0.35, '#a4793c'); g.addColorStop(0.7, '#33224a'); g.addColorStop(1, '#000000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  pool = new THREE.Mesh(new THREE.RingGeometry(0.1, 10.5, 48, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); { const p = pool.geometry.attributes.position, s = Math.sin(m.turn), k = Math.cos(m.turn); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i); p.setY(i, heightAt(m.x + a * k + b * s, m.z - a * s + b * k) - y + 0.09); } } pool.visible = false; group.add(pool);
  // Only the corner posts are solid, so you can walk through every chamber on the ground.
  const cs = Math.cos(m.turn), sn = Math.sin(m.turn); for (const [s, x, up, z, turn] of CUBES) if (!up) for (const u of [-1, 1]) for (const v of [-1, 1]) { const a = u * s / 2, b = v * s / 2, X = x + a * Math.cos(turn) + b * Math.sin(turn), Z = z - a * Math.sin(turn) + b * Math.cos(turn); W.round.push({ x: m.x + X * cs + Z * sn, z: m.z - X * sn + Z * cs, r: 0.12, h: s }); } return group;
}
// Called every frame. calm: the light stays steady for people who ask for less movement.
export function lightCubes(hour, time, night, calm) {
  if (!pool) return; const h = (hour % 24 + 24) % 24, on = h >= LIGHTS_ON ? clamp((h - LIGHTS_ON) / 0.08) : h < LIGHTS_OFF ? clamp((LIGHTS_OFF - h) / 0.08) : 0;
  for (const { k, key } of lamps) k.emissiveIntensity = on * (1.5 + 0.7 * night) * (calm ? 1 : 0.86 + 0.14 * Math.sin(time * 0.9 - key)); pool.visible = on > 0; pool.material.opacity = on * (0.16 + 0.5 * night);
}
