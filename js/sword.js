// The sword: drawing it, and up to three cuts in a row. The poses themselves are in ranger/ranger.js.
import * as THREE from 'three';
import { wrapAngle } from './util.js';
import { hitAt } from './world.js';

const LONG = [0.44, 0.42, 0.58], PUSH = [2.6, 2.2, 3.4], REACH = 1.75, WIDE = [1.35, 1.45, 0.8];      // for each cut: seconds, step forward, and half the angle it covers
const FROM = 0.28, TO = 0.58, TRAIL = 14, tip = new THREE.Vector3(), low = new THREE.Vector3();

export class Sword {
  // targets: things with a pos, a size and a cut(yaw, strength). on: what to do when something happens.
  constructor(scene, player, hero, targets, on) {
    Object.assign(this, { player, hero, targets, on, out: false, swing: -1, cut: 0, next: false, rest: 0, done: new Set() });
    // A pale streak that follows the blade.
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3)); const ix = []; for (let i = 0; i < TRAIL - 1; i++) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setIndex(ix);
    this.trail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); this.trail.frustumCulled = false; this.trail.visible = false; scene.add(this.trail); this.path = [];
  }
  away() { this.out = false; this.stop(); }
  stop() { this.swing = -1; this.next = false; this.player.strike = null; this.path.length = 0; this.trail.visible = false; }
  start(k) {
    const p = this.player; this.cut = k; this.swing = 0; this.next = false; this.done.clear(); this.path.length = 0; if (!this.out) { this.out = true; this.on.out(); }
    // Turn towards the nearest thing worth hitting. With nothing near, cut the way he faces.
    let yaw = p.yaw, best = 4.2; for (const t of this.targets) if (t.cut && !t.down) { const dx = t.pos.x - p.pos.x, dz = t.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d < best && Math.abs(wrapAngle(Math.atan2(dx, dz) - p.yaw)) < 1.9) { best = d; yaw = Math.atan2(dx, dz); } }
    p.strike = { yaw, push: best < 1.25 ? 0 : PUSH[k] }; this.on.swing(k);
  }
  update(dt, input, able) {
    if (!able) { if (this.swing >= 0) this.stop(); return; }
    if (input.hit('sword')) { if (this.out) { this.away(); this.on.away(); } else { this.out = true; this.on.out(); } }
    if (this.out && input.hit('cancel')) { input.pressed.delete('cancel'); this.away(); this.on.away(); }
    this.rest -= dt; if (input.hit('attack')) { if (this.swing < 0) this.start(this.rest > 0 ? (this.cut + 1) % 3 : 0); else if (this.swing > 0.2) this.next = true; }
    if (this.swing < 0) return;
    this.swing += dt / LONG[this.cut]; const p = this.player;
    if (this.swing > FROM + 0.06 && this.swing < TO + 0.05) for (const t of this.targets) if (t.cut && !t.down && !this.done.has(t)) {
      const dx = t.pos.x - p.pos.x, dz = t.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d < REACH + t.size && Math.abs(t.pos.y - p.pos.y - 1.1) < 1.6 && Math.abs(wrapAngle(Math.atan2(dx, dz) - p.strike.yaw)) < WIDE[this.cut]) { this.done.add(t); this.on.hit(t, t.cut(Math.atan2(dx, dz), this.cut === 2 || this.heavy ? 1.5 : 1)); }
    }
    if (this.next && this.swing > 0.74) this.start((this.cut + 1) % 3); else if (this.swing >= 1) { this.stop(); this.rest = 0.45; }
  }
  // After the ranger has moved: draw the streak, and see whether the blade met a wall or a tree.
  follow() {
    const cutting = this.swing > FROM && this.swing < TO + 0.12, P = this.path; this.trail.visible = cutting; if (!cutting) { P.length = 0; return; }
    const h = this.hero; h.sword.updateWorldMatrix(true, false); h.blade(1, tip); h.blade(0.45, low); P.unshift([tip.clone(), low.clone()]); if (P.length > TRAIL) P.pop();
    const a = this.geo.attributes.position, c = this.geo.attributes.color; for (let i = 0; i < TRAIL; i++) { const q = P[Math.min(i, P.length - 1)], f = Math.max(0, 1 - i / Math.max(2, P.length - 1)) * 0.38; a.setXYZ(i * 2, ...q[0].toArray()); a.setXYZ(i * 2 + 1, ...q[1].toArray()); c.setXYZ(i * 2, f, f, f * 0.92); c.setXYZ(i * 2 + 1, f * 0.1, f * 0.1, f * 0.1); } a.needsUpdate = c.needsUpdate = true;
    if (!this.done.size && this.swing < TO) { const hit = hitAt(tip.x, tip.y, tip.z); if (hit) { this.done.add(hit); this.on.scrape(hit); } }
  }
}
