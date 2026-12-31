// Sculpts the two dog statues and saves their shapes in data/statues.dat, so the game doesn't have to do it every time it starts.
// Run it after a change to js/shmosby.js or js/bulldog.js:   node tools/bake_statues.mjs
// The file is gzipped: a JSON header (its length first, as 4 bytes), then for each dog its corners (all x, then all y, then all z, as int16)
// and its triangles (int32). Every number is the step from the one before, because small numbers squeeze better. The game works out the normals itself.
import { register } from 'node:module'; import { gzipSync } from 'node:zlib'; import { writeFileSync } from 'node:fs';
const here = new URL('..', import.meta.url);
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (s, c, next) => s === 'three' ? { url: ${JSON.stringify(new URL('lib/three.module.js', here).href)}, shortCircuit: true } : next(s, c); export const load = (u, c, next) => next(u, u.startsWith('file:') && u.endsWith('.js') ? { ...c, format: 'module' } : c);`)}`);
const { shmosby } = await import(new URL('js/shmosby.js', here)), { bulldog } = await import(new URL('js/bulldog.js', here)), head = {}, body = [], FINE = 4000; let at = 0;
const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = -b.length & 3, from = at; body.push(b, Buffer.alloc(pad)); at += b.length + pad; return from; };
for (const [name, parts] of [['shmosby', shmosby(0.6)], ['bulldog', bulldog(1.1)]]) {
  let n = 0, t = 0, most = 0; for (const [g] of parts) { n += g.attributes.position.count; t += g.index.count; for (const v of g.attributes.position.array) most = Math.max(most, Math.abs(v)); }
  const P = new Int16Array(n * 3), I = new Int32Array(t), colours = []; let a = 0, b = 0;
  for (const [g, c] of parts) { const p = g.attributes.position; colours.push([c, p.count]); for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) P[k * n + a + i] = Math.round(p.array[i * 3 + k] / most * FINE); for (const v of g.index.array) I[b++] = v + a; a += p.count; }
  for (const A of [P, I]) for (let i = A.length - 1; i; i--) A[i] -= A[i - 1];
  head[name] = { n, t, scale: most / FINE, colours, p: put(P), i: put(I) }; console.log(name, n, 'corners', t / 3, 'triangles');
}
let text = Buffer.from(JSON.stringify(head)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]); const size = Buffer.alloc(4); size.writeUInt32LE(text.length); const out = gzipSync(Buffer.concat([size, text, ...body]), { level: 9 }); writeFileSync(new URL('data/statues.dat', here), out); console.log((out.length / 1024).toFixed(0), 'KB');
