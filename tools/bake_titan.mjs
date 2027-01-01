// Sculpts the Turf Titan and saves its shapes in data/titan.dat, so the game doesn't have to do it every time it starts. js/titan.js puts them together.
// Run it after a change:   node tools/bake_titan.mjs
// Each part is a set of rounded shapes that melt into each other (see js/shmosby.js), then roughed up with noise, cracked, and covered in a layer of sod
// wherever it faces up. One unit is 10 centimetres. +z is forward, +y is up, and (0, 0, 0) is the joint the part turns on.
// The file is gzipped: a JSON header (its length first, as 4 bytes), then for each part its corners (all x, y, z as int16), triangles (int32) and colours (r, g, b, sod).
import { register } from 'node:module'; import { gzipSync } from 'node:zlib'; import { writeFileSync } from 'node:fs';
const here = new URL('..', import.meta.url);
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (s, c, next) => s === 'three' ? { url: ${JSON.stringify(new URL('lib/three.module.js', here).href)}, shortCircuit: true } : next(s, c); export const load = (u, c, next) => next(u, u.startsWith('file:') && u.endsWith('.js') ? { ...c, format: 'module' } : c);`)}`);
const { egg, limb, melt, carve, skin } = await import(new URL('js/shmosby.js', here)), { noise3, fbm3, smooth, lerp, clamp } = await import(new URL('js/util.js', here));

// ---------- THE BODY, WITHOUT ITS SKIN ----------
const PARTS = {
  torso: { step: 0.78, lo: [-23, -17, -16], size: [46, 36, 31], d(x, y, z) {
    const m = Math.abs(x); let d = egg(x, y, z, 0, -8.5, 0, 10, 6.8, 7.8); d = melt(d, egg(x, y, z, 0, -2.5, 1.8, 11, 8.6, 9.2), 4); d = melt(d, egg(x, y, z, 0, 5.8, 0, 14.2, 8.8, 9.6), 5);
    d = melt(d, egg(m, y, z, 6.0, 6.2, 6.4, 6.4, 4.6, 4.2), 2.2); d = melt(d, egg(x, y, z, 0, 10.8, -4.6, 11, 5.8, 7.4), 4); d = melt(d, egg(m, y, z, 15.2, 6.8, 0.4, 5.8, 6.2, 6.2), 3.4);      // chest, hump and shoulders
    d = melt(d, limb(x, y, z, 0, 8, 1.5, 0, 13.0, 3.6, 6.0, 4.8), 3); d = melt(d, egg(m, y, z, 9.6, 0.5, -3.4, 4.4, 8.4, 5.2), 3.4); d = carve(d, limb(x, y, z, 0, 9.5, 11.5, 0, -1, 12.6, 0.9, 0.6), 1.8);      // neck, flanks, and the line down the chest
    for (const k of [0, 1, 2, 3]) d = carve(d, limb(m, y, z, 4.2, -0.6 - k * 3.0, 11.2 - k * 0.55, 10.2, 1.2 - k * 2.6, 6.4 - k * 0.6, 0.55, 0.4), 1.5);      // folds over the ribs and belly
    d = melt(d, egg(m, y, z, 2.6, 5, -9.6, 1.5, 7, 1.6), 2); return carve(d, egg(x, y, z, 0, 3.5, -11.6, 4.3, 5.0, 4.0), 1.6); } },      // the hollow in its back that holds the seed
  head: { step: 0.44, lo: [-9.5, -9, -8.5], size: [19, 18, 18.5], d(x, y, z) {
    const m = Math.abs(x); let d = egg(x, y, z, 0, 1.6, -0.6, 6.2, 5.4, 6.4); d = melt(d, egg(m, y, z, 3.7, -1.0, 3.2, 2.7, 2.9, 2.9), 1.8); d = melt(d, egg(x, y, z, 0, -4.4, 2.9, 5.2, 2.6, 4.5), 1.6);
    d = carve(d, egg(x, y, z, 0, -2.25, 6.6, 4.3, 1.15, 4.2), 0.7); d = carve(d, egg(m, y, z, 2.55, 0.95, 6.1, 1.65, 1.15, 1.9), 0.8); d = melt(d, limb(m, y, z, 0.5, 2.0, 6.2, 5.4, 3.3, 3.6, 1.35, 1.25), 1.0);      // mouth, eye sockets and a heavy brow
    d = melt(d, egg(x, y, z, 0, 0.2, 6.0, 1.25, 1.7, 1.2), 0.9); d = carve(d, egg(m, y, z, 0.62, -0.55, 7.2, 0.35, 0.4, 0.6), 0.3); return melt(d, limb(x, y, z, 0, -1, -2, 0, -6, -4, 4.6, 5), 2.5); } },
  upper: { step: 0.60, lo: [-7, -13, -7], size: [14, 19, 14], d(x, y, z) {
    let d = limb(x, y, z, 0, 0.5, 0, 0, -8.5, 0, 4.7, 3.5); d = melt(d, egg(x, y, z, 0, -3.6, 1.7, 3.8, 4.0, 3.3), 1.8); return melt(d, egg(x, y, z, 0, -4.6, -1.9, 3.3, 4.2, 2.9), 1.8); } },
  fore: { step: 0.46, lo: [-7.5, -17, -6], size: [15, 21, 14], d(x, y, z) {
    let d = limb(x, y, z, 0, 0, 0, 0, -8.6, 0.9, 3.8, 2.7); d = melt(d, egg(x, y, z, 0.3, -3.2, 0.2, 4.5, 4.4, 4.1), 2.2); d = melt(d, egg(x, y, z, 0, -10.2, 1.2, 3.9, 2.7, 2.9), 1.6);
    for (const [i, a] of [-2.75, -0.95, 0.85, 2.6].entries()) { const l = [0.6, 0, 0, 0.7][i]; let f = limb(x, y, z, a, -11.2, 1.9, a * 1.08, -13.6 + l, 3.4, 1.12, 1.0); f = melt(f, limb(x, y, z, a * 1.08, -13.6 + l, 3.4, a * 1.02, -15.2 + l, 2.3, 1.0, 0.78), 0.5); d = melt(d, f, 0.75); }      // four fingers, half closed
    let t = limb(x, y, z, 3.3, -9.2, 2.6, 4.7, -11.0, 4.2, 1.2, 1.05); t = melt(t, limb(x, y, z, 4.7, -11.0, 4.2, 3.9, -12.8, 5.0, 1.05, 0.8), 0.5); return melt(d, t, 1.0); } },
  thigh: { step: 0.64, lo: [-7, -13, -7.5], size: [14, 19, 15], d(x, y, z) { const d = limb(x, y, z, 0, 0.5, 0, 0, -8, 0.8, 5.2, 4.0); return melt(d, egg(x, y, z, 0, -3, 1.6, 4.6, 4.6, 4.0), 2); } },
  shin: { step: 0.56, lo: [-7, -9.4, -7], size: [14, 15, 17], d(x, y, z) {
    let d = limb(x, y, z, 0, 0, 0, 0, -6, -0.4, 4.2, 3.5); d = melt(d, egg(x, y, z, 0, 0.2, 1.8, 2.9, 2.7, 2.6), 1.4); d = melt(d, egg(x, y, z, 0, -7.0, 1.6, 4.4, 2.3, 5.2), 2);
    for (const a of [-2.7, 0, 2.7]) d = melt(d, egg(x, y, z, a, -7.4, 6.2 - Math.abs(a) * 0.35, 1.45, 1.35, 1.9), 0.9); return Math.max(d, -8.5 - y); } },
};
// ---------- SOIL, CRACKS AND SOD ----------
const GRASS = [[74, 112, 44], [96, 134, 54]], SOIL = [[88, 63, 42], [62, 43, 28]], DARK = [34, 23, 15], CLAY = [122, 84, 54], PAINT = [226, 225, 214], mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
let O = 0; const crack = (x, y, z) => Math.min(Math.abs(noise3(x * 0.17 + O, y * 0.17, z * 0.17)), Math.abs(noise3(x * 0.30 + 9, y * 0.30 + O, z * 0.30)) * 1.5);
const facing = (f, x, y, z) => (f(x, y + 1.1, z) - f(x, y - 1.1, z)) / 2.2;
const sodAt = (f, x, y, z) => facing(f, x, y, z) + 0.62 * fbm3(x * 0.24 + O, y * 0.24, z * 0.24, 3) - 0.16;      // over 0.2: covered in sod
function rough(f, x, y, z) {
  let d = f(x, y, z); if (d > 3 || d < -3) return d; const c = smooth(0.09, 0.0, crack(x, y, z)), s = sodAt(f, x, y, z), sod = smooth(0.14, 0.24, s);
  d -= 0.75 * fbm3(x * 0.30, y * 0.30 + O, z * 0.30, 3) + 0.20 * noise3(x * 1.3, y * 1.3, z * 1.3 + O); d += c * 0.75 * (1 - sod); return d - sod * (0.78 + 0.22 * noise3(x * 0.9 + O, y * 0.9, z * 0.9));
}
const paint = (name, f, p, n) => {
  const [x, y, z] = p, s = sodAt(f, x, y, z), g = fbm3(x * 0.5, y * 0.5 + O, z * 0.5, 3), c = crack(x, y, z); let k, sod = 0;
  if (s > 0.215) { sod = 1; k = mix(GRASS[0], GRASS[1], clamp(0.5 + g)); if (name === 'torso' && Math.abs(x - 9.4 - z * 0.22 + 0.5 * noise3(x, y, z)) < 1.25) k = mix(k, PAINT, 0.88); }      // a yard line runs over one shoulder
  else { k = mix(SOIL[0], SOIL[1], clamp(0.5 + g * 1.1)); k = mix(k, CLAY, smooth(0.18, 0.4, noise3(x * 0.4 + 30, y * 0.9, z * 0.4)) * 0.6); k = mix(k, DARK, smooth(0.07, 0.0, c) * 0.85); k = mix(k, DARK, smooth(0.05, 0.19, s) * 0.6); }      // topsoil is darkest just under the sod
  let ao = 1; for (const [r, w] of [[0.9, 0.35], [2.4, 0.4]]) ao -= w * clamp(1 - rough(f, x + n[0] * r, y + n[1] * r, z + n[2] * r) / r); return [...k.map(v => v * clamp(ao, 0.3, 1)), sod * 255];
};

const head = {}, body = [], FINE = 6000; let at = 0;
const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = -b.length & 3, from = at; body.push(b, Buffer.alloc(pad)); at += b.length + pad; return from; };
for (const [name, q] of Object.entries(PARTS)) {
  O += 13.7; const g = skin(q.step, (x, y, z) => rough(q.d, x, y, z), q.lo, q.size), p = g.attributes.position.array, N = g.attributes.normal.array, n = p.length / 3, t = g.index.count, most = p.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  const P = new Int16Array(n * 3), I = Int32Array.from(g.index.array), C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) P[k * n + i] = Math.round(p[i * 3 + k] / most * FINE); const c = paint(name, q.d, [...p.slice(i * 3, i * 3 + 3)], [...N.slice(i * 3, i * 3 + 3)]); for (let k = 0; k < 4; k++) C[k * n + i] = Math.round(c[k]); }
  for (const A of [P, I]) for (let i = A.length - 1; i; i--) A[i] -= A[i - 1]; head[name] = { n, t, scale: most / FINE / 10, p: put(P), i: put(I), c: put(C) }; console.log(name, n, 'corners', t / 3, 'triangles');
}
let text = Buffer.from(JSON.stringify(head)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]); const size = Buffer.alloc(4); size.writeUInt32LE(text.length); const out = gzipSync(Buffer.concat([size, text, ...body]), { level: 9 }); writeFileSync(new URL('data/titan.dat', here), out); console.log((out.length / 1024).toFixed(0), 'KB');
