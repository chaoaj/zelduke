// Bronze statues: Shmosby the dog in his back yard on Mason Street, a big bulldog outside the stadium, and the two James Madisons: Little Jimmy by Varner House (5 feet 4 inches) and Big Jimmy by King Hall (about 10 feet).
// The figures are our own design. The Madisons stand where the real statues do and are the same size, but don't copy their poses.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { shape, tube, v3 } from '../ranger/shapes.js';
import { plantShrubs } from './shrubs.js';

const TALL = 1.63;                                            // Madison's height, 5 feet 4 inches, in metres
const COAT = '#4d3c2d', FACE = '#7b6046', DARK = '#33281f', STONE = '#a7a59e';
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const q of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(q)) g.deleteAttribute(q); if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
const ball = (x, y, z, a, b, c, col) => paint(shape(14, 10, (p, q, r) => [x + p * a, y + q * b, z + r * c]), col);
const box = (w, h, d, x, y, z, col, turn = [0, 0, 0]) => paint(new THREE.BoxGeometry(w, h, d).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x, y, z), col);
const pipe = (pts, r, col, sides = 10) => paint(tube(pts.map(q => v3(...q)), r, sides), col);
// Ovals stacked up into a body. rows: height, half width, half depth, how far forward. open leaves a gap at the front, in radians each side.
function loft(rows, col, open = 0, sides = 28) {
  const p = [], ix = []; rows.forEach(([y, a, b, f = 0]) => { for (let k = 0; k <= sides; k++) { const t = open + (6.2832 - open * 2) * k / sides, fold = open ? 1 + 0.05 * Math.sin(t * 9) * Math.max(0, 1 - y) : 1; p.push(Math.sin(t) * a * fold, y, Math.cos(t) * b * fold + f); } });
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k, b = a + sides + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return paint(g, col);
}
function arm(s, elbow, hand, col = COAT) {
  const d = v3(...hand).sub(v3(...elbow)).normalize(), w = v3(...hand).addScaledVector(d, -0.05);
  return [ball(s * 0.165, 1.262, 0, 0.066, 0.072, 0.066, col), ball(...elbow, 0.0525, 0.0525, 0.0525, col), pipe([[s * 0.17, 1.27, 0], elbow], [0.062, 0.0525], col), pipe([elbow, w.toArray()], [0.0525, 0.046], col), pipe([w.clone().addScaledVector(d, -0.055).toArray(), w.toArray()], [0.056, 0.06], col),
    pipe([w.toArray(), v3(...hand).toArray()], [0.036, 0.03], '#7a5a3c'), ball(...hand, 0.036, 0.04, 0.036, FACE)];
}
function madison(big) {
  const g = [], step = big ? 0.13 : 0.06;
  for (const s of [-1, 1]) {
    const z = s < 0 ? step : -step * 0.5, x = s * 0.095;
    g.push(pipe([[s * 0.08, 0.92, 0], [x, 0.70, z * 0.4], [x, 0.47, z * 0.8]], [0.088, 0.08, 0.058], COAT), pipe([[x, 0.49, z * 0.8], [x, 0.455, z * 0.8]], [0.064, 0.062], DARK), pipe([[x, 0.47, z * 0.8], [x * 1.05, 0.33, z - 0.02], [x * 1.05, 0.07, z - 0.01]], [0.050, 0.056, 0.034], '#76573a'));
    g.push(ball(x * 1.12, 0.045, z + 0.045, 0.045, 0.045, 0.125, DARK), box(0.05, 0.035, 0.02, x * 1.12, 0.085, z + 0.075, FACE, [-0.6, 0, 0]));
  }
  // Waistcoat, coat and coat tails.
  g.push(loft([[0.80, 0.135, 0.115, 0.012], [0.95, 0.142, 0.118, 0.015], [1.12, 0.160, 0.125, 0.012], [1.30, 0.13, 0.095, 0.01]], '#6d5138'));
  g.push(loft([[0.42, 0.235, 0.20, -0.05], [0.62, 0.215, 0.185, -0.035], [0.82, 0.182, 0.152, -0.015], [0.97, 0.160, 0.130, 0], [1.12, 0.186, 0.138, 0], [1.25, 0.200, 0.126, 0], [1.33, 0.140, 0.098, -0.005], [1.375, 0.074, 0.070, -0.005]], COAT, 0.42));
  for (const s of [-1, 1]) g.push(pipe([[s * 0.055, 1.365, 0.055], [s * 0.085, 1.27, 0.118], [s * 0.078, 1.1, 0.130], [s * 0.066, 0.97, 0.122], [s * 0.078, 0.82, 0.124], [s * 0.095, 0.42, 0.130]], [0.018, 0.024, 0.018, 0.010, 0.010, 0.009], DARK, 7));
  for (let i = 0; i < 6; i++) g.push(ball(0, 0.87 + i * 0.066, 0.131 + Math.sin(i / 5 * 3) * 0.007, 0.010, 0.010, 0.007, FACE));
  g.push(pipe([[-0.07, 1.375, 0.035], [-0.078, 1.385, -0.03], [0, 1.395, -0.078], [0.078, 1.385, -0.03], [0.07, 1.375, 0.035]], [0.018, 0.026, 0.028, 0.026, 0.018], COAT));
  g.push(pipe([[0, 1.33, 0], [0, 1.43, 0.004]], [0.062, 0.056], '#7a5a3c'), ball(0, 1.345, 0.085, 0.040, 0.045, 0.028, '#7a5a3c'), ball(0, 1.285, 0.113, 0.030, 0.05, 0.018, '#7a5a3c'));
  // Head, hair and a queue tied with a ribbon.
  g.push(paint(shape(26, 20, (x, y, z) => { const jaw = y < 0 ? 1 - 0.26 * y * y : 1, f = Math.max(0, z), brow = Math.exp(-(((y - 0.22) / 0.10) ** 2)) * f * 0.004, eye = Math.exp(-(((y - 0.06) / 0.10) ** 2) - ((Math.abs(x) - 0.38) / 0.17) ** 2) * f * 0.010, chin = Math.exp(-(((y + 0.80) / 0.16) ** 2)) * f * 0.012, mouth = Math.exp(-(((y + 0.50) / 0.04) ** 2) - (x / 0.34) ** 2) * f * 0.005; return [x * 0.074 * jaw, 1.505 + y * 0.110, 0.012 + z * 0.090 * jaw + brow - eye + chin - mouth]; }), FACE));
  for (const s of [-1, 1]) g.push(ball(s * 0.028, 1.513, 0.0885, 0.0125, 0.0065, 0.007, '#2a1f18'), ball(s * 0.028, 1.5195, 0.0900, 0.0145, 0.0040, 0.008, FACE), pipe([[s * 0.012, 1.533, 0.1015], [s * 0.030, 1.538, 0.0975], [s * 0.048, 1.530, 0.0830]], [0.0035, 0.0048, 0.0030], DARK, 6), ball(s * 0.073, 1.500, 0.012, 0.010, 0.022, 0.014, FACE));
  g.push(pipe([[-0.021, 1.4495, 0.0885], [0, 1.4515, 0.0965], [0.021, 1.4495, 0.0885]], [0.0025, 0.0046, 0.0025], '#5a4030', 6), pipe([[-0.017, 1.4435, 0.0875], [0, 1.4430, 0.0955], [0.017, 1.4435, 0.0875]], [0.0020, 0.0050, 0.0020], FACE, 6));
  g.push(pipe([[0, 1.525, 0.095], [0, 1.495, 0.116], [0, 1.478, 0.102]], [0.009, 0.014, 0.012], FACE, 8));
  g.push(paint(shape(30, 20, (x, y, z) => { const lock = 1 + 0.035 * Math.sin(Math.atan2(x, y + 0.4) * 17 + z * 5), front = z > 0.35 ? 1 - (z - 0.35) * 0.55 : 1; return [x * 0.089 * lock, 1.535 + y * 0.092 * lock + Math.max(0, z) * 0.016, -0.020 + z * 0.098 * lock * front]; }), DARK));
  for (const s of [-1, 1]) for (const [y, r] of [[1.50, 0.021], [1.462, 0.018]]) g.push(pipe([[s * 0.080, y, 0.028], [s * 0.088, y - 0.004, -0.045]], [r * 0.75, r], DARK, 9));
  g.push(pipe([[0, 1.50, -0.105], [0, 1.41, -0.130], [0, 1.27, -0.140], [0, 1.17, -0.145]], [0.034, 0.026, 0.022, 0.006], DARK), box(0.11, 0.035, 0.02, 0, 1.415, -0.142, FACE), box(0.03, 0.045, 0.03, 0, 1.415, -0.142, DARK));
  if (big) {                                                  // a walking stick in one hand, the other behind his back
    g.push(...arm(-1, [-0.275, 1.07, 0.05], [-0.285, 0.985, 0.285]), pipe([[-0.285, 1.02, 0.292], [-0.290, 0, 0.315]], [0.013, 0.010], DARK, 8), ball(-0.285, 1.032, 0.292, 0.022, 0.018, 0.022, FACE));
    g.push(...arm(1, [0.285, 1.05, -0.055], [0.075, 0.965, -0.175]));
  } else {                                                    // a book held to his chest, and his hat at his side
    g.push(...arm(1, [0.255, 1.045, 0.0], [0.105, 1.075, 0.175]), box(0.13, 0.185, 0.036, 0.095, 1.125, 0.158, DARK, [-0.18, 0.1, 0.12]), box(0.118, 0.172, 0.030, 0.090, 1.125, 0.160, FACE, [-0.18, 0.1, 0.12]));
    g.push(...arm(-1, [-0.245, 1.035, 0.0], [-0.255, 0.80, 0.055]));
    const hat = shape(30, 14, (x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z), rim = 0.135 + 0.022 * Math.cos(a * 3), up = Math.max(0, r - 0.62) * (0.16 - 0.06 * Math.cos(a * 3)); return [Math.sin(a) * r * rim, (y > 0 ? y * 0.075 * (r < 0.62 ? 1 : 0.15) : y * 0.012) + up, Math.cos(a) * r * rim]; });
    g.push(paint(hat.rotateZ(1.35).translate(-0.268, 0.70, 0.075), DARK));
  }
  return mergeGeometries(g);
}

// A dog's shape, read from data/statues.dat. tools/bake_statues.mjs sculpts them from js/shmosby.js and js/bulldog.js, and says how the file is laid out.
function cast(name) {
  const D = W.casts, size = new DataView(D).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(D, 4, size)))[name], { n, t, scale, colours } = H, from = 4 + size, q = new Int16Array(D, from + H.p, n * 3), d = new Int32Array(D, from + H.i, t), P = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint32Array(t), c = new THREE.Color();
  for (let i = 0, v = 0; i < n * 3; i++) { v += q[i]; P[i % n * 3 + Math.floor(i / n)] = v * scale; } for (let i = 0, v = 0; i < t; i++) I[i] = v += d[i]; let a = 0; for (const [k, m] of colours) { c.set(k); for (let i = 0; i < m; i++) c.toArray(C, (a + i) * 3); a += m; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); return g;
}

export function makeStatues(marks) {
  const group = new THREE.Group(), stone = [], bronze = toon({ vertexColors: true, side: THREE.DoubleSide }, { shine: 0.75, relief: 'world', fColor: 'float pat=smoothstep(.42,.80,vnoise(vW.xz*7.+vW.y*5.)*.6+vnoise(vW.zx*19.-vW.y*13.)*.4); diffuseColor.rgb=mix(diffuseColor.rgb*1.15,vec3(.085,.20,.19),pat*.55);' });
  for (const m of marks) if (m.k === 'dog') {
    // Shmosby stands side-on to the lawn on a waist-high block, and looks round at whoever walks up. Life size, so the block does the lifting.
    const y = heightAt(m.x, m.z), turn = m.turn, o = new THREE.Mesh(cast('shmosby'), toon({ vertexColors: true }, { shine: 0.85, fColor: 'float pat=smoothstep(.45,.85,vnoise(vW.xz*31.+vW.y*24.)*.6+vnoise(vW.zx*77.-vW.y*60.)*.4); diffuseColor.rgb=mix(diffuseColor.rgb*(1.05+.25*vnoise3(vW*vec3(160.,60.,160.))),vec3(.085,.20,.19),pat*.32*step(diffuseColor.r,.5)*step(.03,diffuseColor.r));' }));
    o.position.set(m.x, y + 1.0, m.z); o.rotation.y = turn + Math.PI / 2; o.castShadow = o.receiveShadow = true; group.add(o);
    const slab = (w, h, d, at, c) => stone.push(box(w, h, d, 0, 0, 0, c).rotateY(turn).translate(m.x, y + at, m.z)); slab(1.9, 0.34, 1.5, 0.05, '#8f959c'); slab(1.02, 0.72, 0.66, 0.56, '#9aa0a6'); slab(1.14, 0.1, 0.78, 0.95, '#c3bcab');
    // His name on a bronze plate: cream on dark brown, a contrast of 12 to 1.
    const c = document.createElement('canvas'); c.width = 768; c.height = 256; const k = c.getContext('2d'); k.fillStyle = '#2e2118'; k.fillRect(0, 0, 768, 256); k.strokeStyle = '#c9a45c'; k.lineWidth = 9; k.strokeRect(14, 14, 740, 228); k.fillStyle = '#f6ecd2'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 138px "Marcellus", serif'; k.fillText('Shmosby', 384, 136, 690);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.26), toon({ map }, { fLight: 'outgoingLight+=diffuseColor.rgb*(.08+.4*uNight);' })); p.position.set(m.x + Math.sin(turn) * 0.335 * s, y + 0.62, m.z + Math.cos(turn) * 0.335 * s); p.rotation.y = turn + (s < 0 ? Math.PI : 0); p.receiveShadow = true; group.add(p); }
    group.add(plantShrubs([...Array(10).keys()].map(i => { const a = turn + Math.PI + (i - 4.5) * 0.42, r = 1.75 + (i % 2) * 0.25, x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r; return [['gold', 'white', 'low', 'plum', 'gold'][i % 5], x, heightAt(x, z) - 0.05, z, 0.62]; })));      // flowers round the back of it
  } else if (m.k === 'bulldog') {
    // As bulky as the Duke Dog statue that stands on this spot in real life: his back is level with Bowers's head. He looks out from the doors of the Athletic Performance Center, a little east of south, as in photos, from two tiers of tan stone.
    const y = heightAt(m.x, m.z), turn = m.turn, o = new THREE.Mesh(cast('bulldog'), bronze), at = (a, b) => [m.x + Math.sin(turn) * b + Math.cos(turn) * a, m.z + Math.cos(turn) * b - Math.sin(turn) * a]; o.position.set(m.x, y + 0.86, m.z); o.rotation.y = turn; o.castShadow = o.receiveShadow = true; group.add(o);
    const slab = (w, h, d, up, c, out = 0, side = 0) => stone.push(box(w, h, d, 0, 0, 0, c).rotateY(turn).translate(at(side, out)[0], y + up, at(side, out)[1])); slab(4.7, 0.62, 4.6, 0.17, '#c9b896'); slab(4.8, 0.06, 4.7, 0.47, '#d6c9ab'); slab(3.1, 0.34, 4.0, 0.64, '#c2b08d'); slab(3.2, 0.06, 4.1, 0.83, '#8f9a9b'); slab(0.95, 0.24, 0.05, 0.64, '#e3ddcc', 2.02); for (const e of [-1, 1]) slab(0.34, 0.5, 0.5, 0.66, '#c2b08d', 1.75, e * 1.75); for (const b of [-1.1, 0, 1.1]) for (const a of [-1.1, 1.1]) W.round.push({ x: at(a, b)[0], z: at(a, b)[1], r: 1.3, h: 3 });
  } else {
    const big = m.k === 'bigjimmy', y = heightAt(m.x, m.z), k = big ? 3.05 / TALL : 1, turn = big ? -1.5 : -0.46, base = big ? 0.62 : 0.42;
    const o = new THREE.Mesh(madison(big), bronze); o.position.set(m.x, y + base, m.z); o.rotation.y = turn; o.scale.setScalar(k); o.castShadow = o.receiveShadow = true; group.add(o);
    const slab = (w, h, d, at, c, out = 0, tilt = 0) => stone.push(box(w, h, d, 0, 0, 0, c, [tilt, 0, 0]).rotateY(turn).translate(m.x + Math.sin(turn) * out, y + at, m.z + Math.cos(turn) * out));
    if (big) {
      // The round planter he shares with the flagpoles.
      const [cx, cz, r] = m.bed, ring = (r0, r1, h0, h1, c) => stone.push(paint(new THREE.LatheGeometry([[r0, h0], [r1, h0], [r1, h1], [r0, h1], [r0, h0]].map(q => new THREE.Vector2(...q)), 56), c).translate(cx, y, cz));
      ring(r - 0.42, r - 0.05, -0.8, 0.44, '#c3bcab'); ring(r - 0.5, r, 0.42, 0.54, '#d6cfbf'); ring(0.01, r - 0.4, 0, 0.40, '#4b3426');
      slab(1.5, 0.5, 1.5, 0.37, '#b9b4a8'); slab(0.62, 0.42, 0.05, 0.62, '#3a2c22', 1.25, -0.7);
      let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 54; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (r - 0.75), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (Math.hypot(x - m.x, z - m.z) < 1.35) continue; const s = 0.17 + rnd() * 0.10, c = rnd() < 0.5 ? '#6b45a0' : '#c9a23c'; stone.push(ball(x, y + 0.42, z, s, s * 0.75, s, rnd() < 0.5 ? '#3d5a30' : '#4a6636')); for (let n = 0; n < 7; n++) { const e = rnd() * 6.283, f = Math.sqrt(rnd()) * 0.8; stone.push(paint(new THREE.IcosahedronGeometry(0.034, 0).translate(x + Math.cos(e) * f * s, y + 0.425 + s * 0.75 * Math.sqrt(1 - f * f), z + Math.sin(e) * f * s), c)); } }
    } else { slab(1.25, 0.24, 1.25, 0.05, '#8f959c'); slab(0.98, 0.26, 0.98, 0.29, STONE); slab(0.5, 0.17, 0.03, 0.29, '#3a2c22', 0.495); }
  }
  if (stone.length) { const o = new THREE.Mesh(mergeGeometries(stone), toon({ vertexColors: true })); o.castShadow = o.receiveShadow = true; group.add(o); }
  return group;
}
