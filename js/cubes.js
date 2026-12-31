// The light sculpture on the lawn side of Duke Hall: an even cube of open bronze chambers, three by three by three, so every face shows nine. It is this game's own design.
// Its lights come on at 5 in the evening and go off at half past six in the morning, by the game's clock. It is also the board for three in a row: see js/three.js.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { clamp } from './util.js';

export const LIGHTS_ON = 17, LIGHTS_OFF = 6.5;
const SIZE = 2.5, HALF = SIZE * 1.5, GLOWS = ['#ffc766', '#b98cff', '#ffe2a8', '#ff9fb0'], KEYS = [0, 1, 2].flatMap(l => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => [l, r, c])));
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const bare = g => { g.deleteAttribute('uv'); return g; };
// The twelve edges of a cube, s metres across, with its middle at 0. a: how thick each edge is.
const frame = (s, a) => { const h = s / 2, out = []; for (const u of [-h, h]) for (const v of [-h, h]) out.push(new THREE.BoxGeometry(s + a, a, a).translate(0, u, v), new THREE.BoxGeometry(a, s + a, a).translate(u, 0, v), new THREE.BoxGeometry(a, a, s + a).translate(u, v, 0)); return mergeGeometries(out.map(bare)); };
const lamps = []; let pool = null, board = null, pieces = [];

export function makeCubes() {
  lamps.length = 0; pieces = []; const group = new THREE.Group(), m = W.marks.find(q => q.k === 'cubes'); if (!m) return group; const y = heightAt(m.x, m.z), metal = []; group.position.set(m.x, y, m.z); group.rotation.y = m.turn;
  const glow = (g, c, key) => { const k = toon({ color: '#d9d2c0', emissive: c, emissiveIntensity: 0 }), o = new THREE.Mesh(g, k); lamps.push({ k, key }); group.add(o); return o; };
  // The lattice: four bars each way on four levels. Inside each chamber is a thinner frame that glows.
  for (const u of [-1.5, -0.5, 0.5, 1.5]) for (const v of [-1.5, -0.5, 0.5, 1.5]) { const a = u * SIZE, b = v * SIZE, L = SIZE * 3 + 0.12; metal.push(paint(new THREE.BoxGeometry(L, 0.12, 0.12).translate(0, a + HALF + 0.04, b), '#7b5732'), paint(new THREE.BoxGeometry(0.12, L, 0.12).translate(a, HALF + 0.04, b), '#7b5732'), paint(new THREE.BoxGeometry(0.12, 0.12, L).translate(a, b + HALF + 0.04, 0), '#7b5732')); }
  GLOWS.forEach((c, i) => { const list = KEYS.filter(([l, r, q]) => (l + r + q) % 4 === i && !(l === 1 && r === 1 && q === 1)).map(([l, r, q]) => frame(SIZE - 0.34, 0.045).translate((q - 1) * SIZE, (l + 0.5) * SIZE + 0.04, (r - 1) * SIZE)); if (list.length) glow(mergeGeometries(list), c, 0.4 + i * 1.4); });
  // The lantern: a small solid cube hung by its corner in the middle chamber.
  { const mid = 1.5 * SIZE + 0.04; glow(bare(new THREE.BoxGeometry(0.72, 0.72, 0.72).rotateX(Math.PI / 4).rotateZ(0.6155)).translate(0, mid, 0), '#fff0cf', 5.4); metal.push(paint(new THREE.CylinderGeometry(0.018, 0.018, SIZE / 2 - 0.6, 8).translate(0, mid + 0.6 + (SIZE / 2 - 0.6) / 2, 0), '#5f4327')); for (const r of [0, Math.PI / 2]) metal.push(paint(new THREE.BoxGeometry(SIZE, 0.05, 0.05).rotateY(r).translate(0, 2 * SIZE + 0.04, 0), '#7b5732')); }
  { const o = new THREE.Mesh(mergeGeometries(metal), toon({ vertexColors: true }, { shine: 0.8, fColor: 'diffuseColor.rgb=mix(diffuseColor.rgb*1.15,vec3(.10,.19,.17),.4*smoothstep(.45,.8,vnoise(vW.xz*6.+vW.y*4.)));' })); o.castShadow = o.receiveShadow = true; group.add(o); }
  // Light on the paving round it, laid over the ground.
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 127); g.addColorStop(0, '#ffd48a'); g.addColorStop(0.35, '#a4793c'); g.addColorStop(0.7, '#33224a'); g.addColorStop(1, '#000000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const cs = Math.cos(m.turn), sn = Math.sin(m.turn); pool = new THREE.Mesh(new THREE.RingGeometry(0.1, 10.5, 48, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); { const p = pool.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i); p.setY(i, heightAt(m.x + a * cs + b * sn, m.z - a * sn + b * cs) - y + 0.09); } } pool.visible = false; group.add(pool);
  // Only the posts are solid, so you can walk through every chamber on the ground.
  for (const u of [-1.5, -0.5, 0.5, 1.5]) for (const v of [-1.5, -0.5, 0.5, 1.5]) { const a = u * SIZE, b = v * SIZE; W.round.push({ x: m.x + a * cs + b * sn, z: m.z - a * sn + b * cs, r: 0.12, h: SIZE * 3 }); }
  board = new THREE.Group(); board.turn = m.turn; board.at = [m.x, m.z]; group.add(board); return group;
}
/** Show a game in the chambers. cells: 27 numbers, 1 for you and 2 for the other player, level by level from the ground, and row by row from the back. won: the winning three. front: where the players stand. */
export function showBoard(cells, won = [], front = null) {
  if (!board) return; if (front) { const a = Math.atan2(front[0] - board.at[0], front[1] - board.at[1]) - board.turn; board.rotation.y = Math.round(a / (Math.PI / 2)) * Math.PI / 2; } for (const o of pieces) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } pieces = [];
  cells.forEach((v, i) => { if (!v) return; const big = won.includes(i) ? 1.35 : 1, o = new THREE.Mesh(v === 1 ? new THREE.SphereGeometry(0.62 * big, 24, 16) : new THREE.BoxGeometry(1.02 * big, 1.02 * big, 1.02 * big), toon({ color: v === 1 ? '#f0c43c' : '#8a55e0', emissive: v === 1 ? '#c98a10' : '#5a22c0', emissiveIntensity: 0.55 })); o.castShadow = true; o.position.set((i % 3 - 1) * SIZE, (Math.floor(i / 9) + 0.5) * SIZE + 0.04, (Math.floor(i / 3) % 3 - 1) * SIZE); board.add(o); pieces.push(o); });
}
// Called every frame. calm: the light stays steady for people who ask for less movement.
export function lightCubes(hour, time, night, calm) {
  if (!pool) return; const h = (hour % 24 + 24) % 24, on = h >= LIGHTS_ON ? clamp((h - LIGHTS_ON) / 0.08) : h < LIGHTS_OFF ? clamp((LIGHTS_OFF - h) / 0.08) : 0;
  for (const { k, key } of lamps) k.emissiveIntensity = on * (1.5 + 0.7 * night) * (calm ? 1 : 0.86 + 0.14 * Math.sin(time * 0.9 - key)); pool.visible = on > 0; pool.material.opacity = on * (0.16 + 0.5 * night);
}
