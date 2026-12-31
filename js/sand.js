// Sand volleyball courts: raked sand in a timber frame, blue tape for the lines, a net with padded posts, and a ball left behind.
// The courts come from the map data and from an aerial photo. See SAND in tools/massing.py.
import * as THREE from 'three';
import { later } from './regions.js';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';

const TAPE = '#1f3f93', TIMBER = '#8a7455', POST = '#5b6166', PAD = '#4a2480', WHITE = '#f2efe4';

export function makeSand({ paint, box, cyl, bar }) {
  const group = new THREE.Group(), solid = toon({ vertexColors: true }), sand = toon({ color: '#e0cc9b' }, { shine: 0.02, fColor: 'diffuseColor.rgb*=.86+.16*vnoise(vW.xz*2.1)+.10*vnoise(vW.xz*11.)+.06*sin((vW.x+vW.z*.6+vnoise(vW.xz*.7)*2.2)*7.5);' });
  const c = document.createElement('canvas'); c.width = c.height = 64; { const x = c.getContext('2d'); x.strokeStyle = '#2b2d30'; x.lineWidth = 9; x.strokeRect(0, 0, 64, 64); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; const web = toon({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  W.sand.forEach((q, n) => later('a volleyball court', q.x, q.z, 18, () => {      // each court's own space: x along it, z across it
    const g = [], H = 2.43, { L, B, l, w, p } = q, o = new THREE.Group(); o.position.set(q.x, heightAt(q.x, q.z), q.z); o.rotation.y = Math.atan2(-q.uz, q.ux);
    const bed = new THREE.PlaneGeometry(L, B, Math.round(L * 1.6), Math.round(B * 1.6)).rotateX(-Math.PI / 2), v = bed.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i), edge = Math.min(1, Math.min(L / 2 - Math.abs(x), B / 2 - Math.abs(z)) / 0.6); v.setY(i, 0.05 + edge * (0.035 * Math.sin(x * 2.3 + n) * Math.sin(z * 2.9 + n * 2) + 0.02 * Math.sin(x * 5.1 + z * 4.3))); } bed.computeVertexNormals(); const m = new THREE.Mesh(bed, sand); m.receiveShadow = true; o.add(m);
    for (const s of [-1, 1]) { g.push(box(L + 0.44, 0.42, 0.2, 0, -0.03, s * (B / 2 + 0.1), TIMBER), box(0.2, 0.42, B, s * (L / 2 + 0.1), -0.03, 0, TIMBER), box(l, 0.03, 0.06, 0, 0.115, s * w / 2, TAPE), box(0.06, 0.03, w, s * l / 2, 0.115, 0, TAPE));
      g.push(cyl(0.06, 0.06, 2.75, 0, 1.35, s * p, POST, 12), cyl(0.15, 0.15, 1.75, 0, 0.95, s * p, PAD, 14), cyl(0.07, 0.07, 0.05, 0, 2.74, s * p, '#23262b', 12)); for (const y of [H - 0.05, H - 0.98]) g.push(bar([0, y, s * w / 2], [0, y, s * p], 0.012, '#d8d8d2', 4)); for (let i = 0; i < 6; i++) g.push(cyl(0.012, 0.012, 0.31, 0, H - 1 + 0.155 + i * 0.31, s * (w / 2 - 0.05), i % 2 ? '#c8322a' : WHITE, 6)); }
    g.push(box(0.03, 0.08, w, 0, H - 0.04, 0, '#e8c23a'), box(0.03, 0.06, w, 0, H - 0.98, 0, '#e8c23a')); for (const s of [-1, 1]) g.push(box(0.03, 1, 0.05, 0, H - 0.5, s * w / 2, '#e8c23a'));
    const net = new THREE.PlaneGeometry(w, 0.94).rotateY(Math.PI / 2).translate(0, H - 0.5, 0); { const u = net.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 0.11, u.getY(i) * 0.94 / 0.11); } const k = new THREE.Mesh(net, web); k.renderOrder = 1; o.add(k);
    const bx = (n % 2 ? 1 : -1) * l * 0.31, bz = (n % 3 - 1) * w * 0.28; g.push(paint(new THREE.SphereGeometry(0.12, 18, 12).translate(bx, 0.17, bz), WHITE)); for (const r of [0, 1.05, 2.1]) g.push(paint(new THREE.TorusGeometry(0.1205, 0.006, 5, 28).rotateY(r).rotateX(0.5).translate(bx, 0.17, bz), PAD));
    const s = new THREE.Mesh(mergeGeometries(g), solid); s.castShadow = s.receiveShadow = true; o.add(s); group.add(o);
  }, group));
  return group;
}
