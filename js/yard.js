// The practice yard on the Quad: four archery targets, three straw dummies and a rack that refills the quiver.
// Anything the bow and the sword can hit has the same few parts, so real enemies can join this list later:
//   pos, size and name; struck(from, to), would an arrow hit it on the way?; shot(velocity), an arrow did; cut(yaw, strength), the sword did; and down, while it can't be hit.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { clamp } from './util.js';
import { shape, tube, v3 } from '../ranger/shapes.js';
import { arrowMesh } from '../ranger/ranger.js';

// Steps away from the rack: x, z. The four targets are about 50, 80, 100 and 125 feet from it.
const BUTTS = [[-5, -15], [-14, -20], [-1, -30.5], [-16, -34]], DUMMIES = [[4.5, -8], [8, -11], [11, -7.5]], FACE = 0.66;
const RINGS = [[0.13, 'Bullseye'], [0.30, 'Inner ring'], [0.48, 'Middle ring'], [FACE, 'Outer ring']];      // how far from the middle, and what it's called
const WOOD = '#7a5536', STRAW = '#cba75e', ROPE = '#8b6a3a';

const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const q of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(q)) g.deleteAttribute(q); if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
const pole = (p, q, r, c = WOOD) => paint(tube([v3(...p), v3(...q)], [r, r * 0.9], 8), c);
const wool = () => toon({ vertexColors: true }, { vPars: 'varying vec3 vL;', vPos: 'vL=position;', fPars: 'varying vec3 vL;', fColor: 'diffuseColor.rgb*=.82+.36*vnoise3(vL*vec3(38.,9.,38.));' });

// A round straw target on three legs. It faces along +z and leans back a little.
function butt() {
  const g = [], lean = -0.12, y = 1.25, face = q => q.rotateX(lean).translate(0, y, 0);
  g.push(face(paint(new THREE.CylinderGeometry(FACE + 0.05, FACE + 0.05, 0.20, 40).rotateX(Math.PI / 2), STRAW))); for (const r of [0.25, 0.42, 0.60]) g.push(face(paint(new THREE.TorusGeometry(r, 0.012, 5, 40).translate(0, 0, -0.10), ROPE)));
  ['#5a2a9c', '#efe7d4', '#5a2a9c', '#e8bf55'].forEach((c, i) => { const [r] = RINGS[3 - i], hole = i < 3 ? RINGS[2 - i][0] : 0; g.push(face(paint(hole ? new THREE.RingGeometry(hole, r, 48) : new THREE.CircleGeometry(r, 32), c).translate(0, 0, 0.106))); });
  for (const s of [-1, 1]) g.push(pole([s * 0.62, -0.1, 0.24], [s * 0.16, 2.15, -0.22], 0.042)); g.push(pole([0, -0.1, -1.05], [0, 2.1, -0.24], 0.042), pole([-0.55, 0.56, 0.16], [0.55, 0.56, 0.16], 0.035)); return mergeGeometries(g);
}
function dummy() {
  const g = [pole([0, -0.2, 0], [0, 1.75, 0], 0.05), pole([-0.62, 1.32, 0], [0.62, 1.32, 0], 0.036)];
  g.push(paint(shape(24, 18, (x, y, z) => [x * 0.235 * (1 + 0.12 * y), 1.12 + y * 0.36, z * 0.20]), STRAW), paint(shape(18, 14, (x, y, z) => [x * 0.145, 1.70 + y * 0.165, z * 0.145]), '#d9c290'));
  for (const s of [-1, 1]) g.push(paint(shape(12, 10, (x, y, z) => [s * 0.40 + x * 0.20, 1.32 + y * 0.085, z * 0.085]), STRAW), paint(shape(8, 6, (x, y, z) => [s * 0.66 + x * 0.09, 1.32 + y * 0.05, z * 0.05]), '#dcbf78'));
  for (const [y, r] of [[0.90, 0.225], [1.14, 0.250], [1.34, 0.225]]) g.push(paint(new THREE.TorusGeometry(r, 0.018, 6, 28).rotateX(Math.PI / 2).scale(1, 1, 0.86).translate(0, y, 0), y === 1.14 ? '#5a2a9c' : ROPE)); g.push(paint(new THREE.TorusGeometry(0.095, 0.02, 6, 20).rotateX(Math.PI / 2).translate(0, 1.54, 0), ROPE));
  for (const s of [-1, 1]) g.push(paint(new THREE.BoxGeometry(0.055, 0.012, 0.012).rotateZ(0.75).translate(s * 0.05, 1.73, 0.142), '#3a2a1c'), paint(new THREE.BoxGeometry(0.055, 0.012, 0.012).rotateZ(-0.75).translate(s * 0.05, 1.73, 0.142), '#3a2a1c')); return mergeGeometries(g);
}

export class Yard {
  constructor(scene) {
    const at = W.marks.find(m => m.k === 'yard'), solid = toon({ vertexColors: true }), cloth = wool(), add = (g, m, x, z, yaw) => { const o = new THREE.Mesh(g, m); o.position.set(x, heightAt(x, z), z); o.rotation.y = yaw; o.castShadow = o.receiveShadow = true; scene.add(o); o.updateMatrixWorld(); return o; };
    this.at = at; this.targets = [];
    const face = butt(); BUTTS.forEach(([dx, dz], i) => {
      const x = at.x + dx, z = at.z + dz, o = add(face, cloth, x, z, Math.atan2(-dx, -dz)), mid = o.localToWorld(v3(0, 1.25 + 0.013, 0.106)), out = v3(0, 0.1197, 0.9928).applyQuaternion(o.quaternion); W.round.push({ x, z, r: 0.75, h: 2, soft: true });
      this.targets.push({ kind: 'butt', name: `Target ${i + 1}`, pos: mid, size: FACE, holder: o, struck(a, b) { const p = (a.x - mid.x) * out.x + (a.y - mid.y) * out.y + (a.z - mid.z) * out.z, q = (b.x - mid.x) * out.x + (b.y - mid.y) * out.y + (b.z - mid.z) * out.z; if (p * q > 0 || p === q) return null; const t = p / (p - q), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t, r = Math.hypot(x - mid.x, y - mid.y, z - mid.z); if (r > FACE) return null; b.set(x, y, z); return p > 0 ? { ring: RINGS.findIndex(([far]) => r <= far) } : { ring: -1 }; } });
    });
    const body = dummy(); DUMMIES.forEach(([dx, dz], i) => {
      const x = at.x + dx, z = at.z + dz, o = add(body, cloth, x, z, Math.atan2(-dx - 1, -dz)), y = o.position.y; W.round.push({ x, z, r: 0.32, h: 1.9, soft: true });
      const t = { kind: 'dummy', name: `Straw dummy ${i + 1}`, pos: v3(x, y + 1.2, z), size: 0.35, holder: o, down: false, hits: 0, tx: 0, tz: 0, vx: 0, vz: 0, rest: 0, yaw: o.rotation.y,
        struck(a, b) { if (this.down) return null; const d = Math.max(0, Math.abs(b.y - this.pos.y) - 0.45); if ((b.x - x) ** 2 + (b.z - z) ** 2 + d * d > 0.30 ** 2) return null; return {}; },
        shot(v) { const l = Math.hypot(v.x, v.z) || 1; this.knock(v.x / l, v.z / l, 1); },
        cut(yaw, strength) { return this.knock(Math.sin(yaw), Math.cos(yaw), strength); },
        // Rock away from the blow. The third one flattens it for a few seconds.
        knock(nx, nz, k) { this.hits += k; this.vx += nx * 5 * k; this.vz += nz * 5 * k; if (this.hits >= 3) { this.down = true; this.rest = 3.2; this.fx = nx * 1.42; this.fz = nz * 1.42; } return this.down; } }; this.targets.push(t);
    });
    // The rack, with spare arrows and a practice sword.
    const g = [pole([-0.85, -0.1, 0], [-0.85, 1.15, 0], 0.05), pole([0.85, -0.1, 0], [0.85, 1.15, 0], 0.05), pole([-0.95, 0.95, 0], [0.95, 0.95, 0], 0.042), pole([-0.95, 0.42, 0.0], [0.95, 0.42, 0.0], 0.042)]; for (const s of [-0.85, 0.85]) g.push(pole([s, 0, -0.42], [s, 0.62, 0], 0.036), pole([s, 0, 0.42], [s, 0.62, 0], 0.036));
    const bin = new THREE.LatheGeometry([[0.01, 0.02], [0.20, 0.02], [0.24, 0.55], [0.21, 0.55], [0.18, 0.08], [0.01, 0.08]].map(q => new THREE.Vector2(...q)), 20); g.push(paint(bin, '#6b4a2e').translate(0.42, 0, 0.34), paint(new THREE.TorusGeometry(0.232, 0.014, 6, 24).rotateX(Math.PI / 2).translate(0.42, 0.42, 0.34), '#d2ab5c'));
    const rack = add(mergeGeometries(g), solid, at.x, at.z, Math.PI); for (let i = 0; i < 7; i++) { const a = arrowMesh(), k = i * 2.4; a.rotation.set(Math.PI / 2 + Math.cos(k) * 0.12, 0, Math.sin(k) * 0.12); a.position.set(0.42 + Math.cos(k) * 0.10, 0.98, 0.34 + Math.sin(k) * 0.10); rack.add(a); }
  }
  update(dt) {
    for (const t of this.targets) if (t.kind === 'dummy') {
      if (t.down) { if ((t.rest -= dt) < 0) { t.down = false; t.hits = 0; } } else if (t.hits && !t.vx && !t.tx) t.hits = 0;
      if (!t.down && !t.tx && !t.tz && !t.vx && !t.vz) continue;
      const gx = t.down ? t.fx : 0, gz = t.down ? t.fz : 0, h = Math.min(dt, 0.033), k = t.down ? 34 : 60, c = t.down ? 9 : 5; t.vx += ((gx - t.tx) * k - t.vx * c) * h; t.vz += ((gz - t.tz) * k - t.vz * c) * h; t.tx = clamp(t.tx + t.vx * h, -1.45, 1.45); t.tz = clamp(t.tz + t.vz * h, -1.45, 1.45);
      if (!t.down && Math.abs(t.tx) + Math.abs(t.tz) + Math.abs(t.vx) + Math.abs(t.vz) < 0.01) t.tx = t.tz = t.vx = t.vz = 0;
      const a = Math.hypot(t.tx, t.tz); if (a > 1e-4) t.holder.quaternion.setFromAxisAngle(ax.set(t.tz / a, 0, -t.tx / a), a).multiply(q.setFromAxisAngle(up, t.yaw)); else t.holder.quaternion.setFromAxisAngle(up, t.yaw);
    }
  }
}
export const ringName = i => RINGS[i][1];
const ax = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
