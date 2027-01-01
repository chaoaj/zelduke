// Shared shader code. The file itself is in Bowers's folder, so that folder has everything he needs. Here it gets one change: the drifting cloud shadows
// are read from a small picture that repeats, instead of being worked out again for every dot on the screen.
import * as THREE from 'three';
import { G, toon as plain } from '../ranger/toon.js';
export * from '../ranger/toon.js';

const N = 256, clouds = () => {
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, sum = new Float32Array(N * N);
  for (const [cells, k] of [[16, 0.5], [32, 0.25], [64, 0.125], [128, 0.0625]]) { const g = Float32Array.from({ length: cells * cells }, r), s = v => v * v * (3 - 2 * v); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), at = (p, q) => g[(q % cells) * cells + p % cells]; sum[y * N + x] += k * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); } }
  const t = new THREE.DataTexture(Uint8Array.from(sum, v => v * 255), N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
G.uCloud = { value: clouds() };
const OLD = 'vfbm(p*.0085+vec2(uTime*.011,uTime*.006))';
export function toon(params, o) {
  const m = plain(params, o), first = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { first(s, r); for (const k of ['vertexShader', 'fragmentShader']) if (s[k].includes(OLD)) s[k] = s[k].replace(OLD, 'texture2D(uCloud,(p*.0085+vec2(uTime*.011,uTime*.006))/16.).r').replace('float cloudShade(', 'uniform sampler2D uCloud;\nfloat cloudShade('); };
  m.customProgramCacheKey = () => key + 'clouds'; return m;
}
