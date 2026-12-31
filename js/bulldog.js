// A bulldog in bronze, about 10 and a half feet (3.2 metres) long, standing four-square outside the stadium. A plain dog of our own design, with nothing on.
// Built like Shmosby in shmosby.js: rounded shapes that melt into each other. In centimetres for a dog of ordinary size: +z is forward, +y is up. BIG makes a statue of him.
import * as THREE from 'three';
import { egg, limb, melt, carve, skin } from './shmosby.js';

const BIG = 4.75, WIDE = 1.16;
function solid(x, y, z) {
  const m = Math.abs(x); let d = egg(x, y, z, 0, 23.5, 9, 12.5, 11.5, 12.5);      // a barrel of a chest
  d = melt(d, egg(x, y, z, 0, 25.0, -5, 9.8, 9.0, 15.5), 6); d = melt(d, egg(x, y, z, 0, 26.6, -16.5, 9.2, 8.8, 9.0), 5); d = melt(d, egg(m, y, z, 9.8, 23.5, 9.5, 5.6, 8.8, 7.2), 3.5); d = melt(d, limb(x, y, z, 0, 29.5, 10, 0, 36, 20, 10.4, 9.4), 5);
  if (y < 32) {
    let f = limb(m, y, z, 11.6, 21, 10.5, 13.2, 12, 10.8, 5.2, 3.9); f = melt(f, limb(m, y, z, 13.2, 12, 10.8, 12.2, 4, 12.2, 3.9, 3.3), 2.4); f = melt(f, egg(m, y, z, 12.6, 2.5, 14.6, 4.3, 2.7, 4.8), 1.8);
    let b = limb(m, y, z, 7.0, 24, -17, 9.8, 14, -13, 7.4, 4.6); b = melt(b, limb(m, y, z, 9.8, 14, -13, 9.2, 8, -19.2, 4.4, 2.9), 3); b = melt(b, limb(m, y, z, 9.2, 8, -19.2, 9.4, 3, -18.4, 2.9, 2.7), 1.8); b = melt(b, egg(m, y, z, 9.6, 2.3, -16.2, 3.8, 2.5, 4.5), 1.8);
    for (const t of [-1.5, -0.5, 0.5, 1.5]) { const k = Math.abs(t) > 1 ? 1.3 : 0; f = melt(f, egg(m, y, z, 12.6 + t * 2.0, 1.7, 18.0 - k, 1.25, 1.75, 2.2), 0.6); b = melt(b, egg(m, y, z, 9.6 + t * 1.75, 1.6, -12.9 - k, 1.1, 1.6, 2.0), 0.6); }
    d = melt(d, f, 3.6); d = melt(d, b, 4.0);
  }
  if (z < -20) { d = melt(d, limb(x, y, z, 0, 30.5, -23.5, 0.8, 32.2, -27.4, 2.2, 1.2), 2); }      // a short stub of a tail
  if (z > 8 && y > 20) d = melt(d, head(x, y, z), 2.4); return d;
}
function head(x, y, z) {
  const m = Math.abs(x); let d = egg(x, y, z, 0, 41.5, 24, 9.8, 8.4, 9.2); d = melt(d, egg(m, y, z, 6.8, 37.0, 25.5, 5.0, 6.4, 6.4), 2.6);      // a broad skull and full cheeks
  d = melt(d, egg(x, y, z, 0, 37.2, 32.4, 6.6, 4.2, 4.6), 1.6); d = melt(d, limb(m, y, z, 2.6, 37.0, 34.0, 6.6, 31.6, 31.4, 3.1, 2.7), 1.0);      // a short muzzle, and lips that hang down each side
  d = melt(d, egg(x, y, z, 0, 31.4, 32.2, 4.9, 2.3, 5.3), 0.45);                                                              // his lower jaw, a little ahead of the top one
  d = melt(d, limb(m, y, z, 0, 42.2, 33.2, 6.4, 38.6, 31.6, 1.15, 0.9), 0.7); d = melt(d, egg(m, y, z, 3.9, 45.0, 30.0, 3.4, 1.5, 2.4), 1.3);     // the roll over his nose, and heavy brows
  d = carve(d, limb(x, y, z, 0, 43.8, 33.6, 0, 50.5, 26.0, 0.55, 0.75), 1.2); for (const k of [0, 1]) d = carve(d, limb(m, y, z, 6.8 + k * 1.5, 41.6 - k * 1.6, 32.4 - k * 2.6, 8.8 + k * 1.4, 33.6, 29.6 - k * 2.6, 0.4, 0.4), 0.9);      // creases
  d = carve(d, egg(m, y, z, 4.5, 42.8, 32.0, 1.9, 1.5, 1.8), 0.8); d = melt(d, egg(x, y, z, 0, 40.0, 36.2, 2.4, 1.6, 1.4), 0.5); d = carve(d, egg(m, y, z, 1.15, 39.8, 37.5, 0.62, 0.55, 0.8), 0.3);
  for (const k of [0, 1]) d = melt(d, limb(m, y, z, 1.8 + k * 1.6, 24.5 + k * 1.5, 21.5 - k, 5.4 + k * 2.2, 31.5, 25.5 - k * 2.4, 1.9, 2.0), 1.3);      // loose skin under his chin
  d = melt(d, limb(m, y, z, 7.2, 47.0, 22.6, 11.0, 48.6, 20.6, 1.7, 1.45), 1.2); return melt(d, limb(m, y, z, 11.0, 48.6, 20.6, 12.4, 45.6, 23.4, 1.45, 0.95), 0.9);      // small ears that fold back and out
}
const ball = (x, y, z, r) => { const g = new THREE.SphereGeometry(r, 16, 12).translate(x, y, z); g.deleteAttribute('uv'); return g; };
export function bulldog(step = 0.9) {
  const eyes = [-1, 1].flatMap(s => [[ball(s * 4.45, 42.7, 31.0, 1.5), '#1f160f'], [ball(s * 4.45 - 0.45, 43.3, 32.25, 0.22), '#d8c79c']]);
  return [[skin(step, solid, [-19, -0.8, -31], [38, 53, 71]), '#6b5138'], ...eyes].map(([g, c]) => [g.scale(BIG * WIDE / 100, BIG / 100, BIG / 100), c]);
}
