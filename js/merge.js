// Join many shapes into one, so the graphics card draws them in a single go. Every shape must have the same attributes and an index.
import * as THREE from 'three';
export function mergeGeometries(list) {
  const out = new THREE.BufferGeometry(), names = Object.keys(list[0].attributes); let v = 0, n = 0; for (const g of list) { v += g.attributes.position.count; n += g.index.count; }
  for (const k of names) { const s = list[0].attributes[k].itemSize, a = new Float32Array(v * s); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  const I = new Uint32Array(n); let o = 0, b = 0; for (const g of list) { const x = g.index.array; for (let i = 0; i < x.length; i++) I[o++] = x[i] + b; b += g.attributes.position.count; } out.setIndex(new THREE.BufferAttribute(I, 1)); return out;
}
