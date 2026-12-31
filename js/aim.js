// Aiming the bow: finding targets, locking on, working out the arc, and flying arrows.
// The same system as Hunt the Wumpus, with Zelduke's buildings, trees and hills to hit instead of caves.
import * as THREE from 'three';
import { arrowMesh } from '../ranger/ranger.js';
import { clamp, damp, dampAngle, wrapAngle } from './util.js';
import { hitAt, heightAt, here, X0, X1, Z0, Z1 } from './world.js';

const SPEED = 64, DROP = 9.5, RANGE = 120, DOTS = 26, LITTER = 40;      // metres a second, how fast arrows fall, how far you can lock on
const V3 = THREE.Vector3, a = new V3(), b = new V3(), n = new V3(), tmp = new V3(), tmp2 = new V3(), n2 = new V3(), Z = new V3(0, 0, 1), M = new THREE.Matrix4();

/**
 * The upward angle that lands an arrow on a target. It is the projectile equation solved for the angle:
 *   tan(angle) = (v^2 - sqrt(v^4 - g(g d^2 + 2 h v^2))) / (g d)
 * d is the flat distance, h the height difference. No real answer means it is out of range.
 */
export function solveArc(from, to, speed, out) {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.max(0.01, Math.hypot(dx, dz)), h = to.y - from.y, v2 = speed * speed, q = v2 * v2 - DROP * (DROP * d * d + 2 * h * v2);
  if (q < 0) return null;
  const t = Math.atan((v2 - Math.sqrt(q)) / (DROP * d));
  return out.set(dx / d * Math.cos(t), Math.sin(t), dz / d * Math.cos(t)).multiplyScalar(speed);
}

export class Archery {
  // targets: see yard.js. on: what to do when something happens.
  constructor(scene, player, camera, targets, on) {
    Object.assign(this, { scene, player, camera, targets, on, flying: [], stuck: [], pool: [], target: null, lock: null, draw: 0, drawing: false, verdict: 'none', timer: 0, flick: 0, up: false });
    this.trailMat = new THREE.MeshBasicMaterial({ color: '#c9fff4', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    this.trailGeo = new THREE.CylinderGeometry(0.012, 0.035, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.5);
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#dffcf6', fog: false, transparent: true, opacity: 0.85 }), DOTS); this.dots.frustumCulled = false; this.dots.visible = false; scene.add(this.dots);
  }
  release() { this.lock = this.target = null; this.draw = 0; this.drawing = false; }
  // Bring the bow down, for instance before travelling.
  lower() { this.release(); this.up = this.player.aiming = false; this.dots.visible = false; }
  bow(out) { const p = this.player, s = Math.sin(p.camYaw), c = Math.cos(p.camYaw); return out.set(p.pos.x + s * 0.6 - c * 0.12, p.pos.y + 1.45, p.pos.z + c * 0.6 + s * 0.12); }

  // Every target in front of the camera, with how far it is from the middle of the view.
  scan() {
    const p = this.player; p.forward(a);
    return this.targets.filter(t => !t.down).map(t => { b.subVectors(t.pos, this.camera.position).normalize(); return { t, dist: Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z), off: Math.acos(clamp(a.dot(b), -1, 1)), turn: wrapAngle(Math.atan2(b.x, b.z) - p.camYaw) }; })
      .filter(c => c.dist < RANGE && c.dist > 2.5 && c.off < 1.1);
  }
  // Lock on to the best target, or move to the next one. dir: 1 for the left, -1 for the right, 0 for simply the next.
  cycle(dir = 0) {
    const c = this.scan(); if (!c.length) return null; const cur = c.find(q => q.t === this.lock);
    if (!cur) this.lock = c.sort((x, y) => x.off + x.dist * 0.004 - y.off - y.dist * 0.004)[0].t;
    else if (dir) { const side = c.filter(q => q !== cur && Math.sign(q.turn - cur.turn) === dir).sort((x, y) => Math.abs(x.turn - cur.turn) - Math.abs(y.turn - cur.turn)); if (side.length) this.lock = side[0].t; }
    else { const row = c.sort((x, y) => y.turn - x.turn); this.lock = row[(row.indexOf(cur) + 1) % row.length].t; }
    this.timer = 0; return this.lock;
  }

  update(dt, input, able) {
    const p = this.player, on = this.on, next = dir => { const t = this.cycle(dir); if (t) on.lock(t); else on.nothing(); };
    // While the bow is up, the read key draws it too, so the keyboard alone is enough.
    if (p.aiming || this.up) { if (input.pressed.delete('read')) { input.pressed.add('attack'); input.held.add('attack'); } if (input.released.delete('read') && input.held.delete('attack')) input.released.add('attack'); }
    // ---- putting the arrow away ----
    // Forget any held buttons too, or the bow would come straight back up.
    if (input.hit('cancel') && p.aiming) { for (const k of ['attack', 'aimHold', 'cancel']) { input.held.delete(k); input.pressed.delete(k); input.released.delete(k); } this.lower(); on.away(); return; }
    // ---- raising the bow ----
    if (input.hit('aim')) this.up = !this.up;
    if (able && input.hit('lock')) { this.up = true; next(0); }
    if (this.up && p.aiming && input.wheel) next(input.wheel > 0 ? -1 : 1);
    if (input.up('aimHold')) this.up = false;
    const aiming = able && (this.up || input.is('aimHold') || this.drawing);
    if (!aiming) { if (p.aiming) this.lower(); this.up = false; return; }
    if (!p.aiming) { p.aiming = true; on.raise(); }

    // ---- choosing a target ----
    if (this.lock) {
      if (this.lock.down || Math.hypot(this.lock.pos.x - p.pos.x, this.lock.pos.z - p.pos.z) > RANGE + 10) this.lock = null;
      else { this.flick = this.flick * Math.exp(-4 * dt) + input.dx; if (Math.abs(this.flick) > 190) { next(this.flick > 0 ? -1 : 1); this.flick = 0; } }
    }
    const before = this.target; this.target = this.lock || this.scan().filter(c => c.off < 0.2).sort((x, y) => x.off + x.dist * 0.0012 - y.off - y.dist * 0.0012)[0]?.t || null;
    if (this.target !== before) this.timer = 0;
    if (this.lock) {                                            // the camera swings round to hold a locked target
      b.subVectors(this.lock.pos, this.camera.position); p.camYaw = dampAngle(p.camYaw, Math.atan2(b.x, b.z), 13, dt); p.camPitch = damp(p.camPitch, clamp(Math.atan2(b.y, Math.hypot(b.x, b.z)), -1.1, 0.95), 13, dt);
    }
    // ---- would this shot land? ----
    if ((this.timer -= dt) <= 0) { this.timer = 0.12; this.verdict = this.target ? this.judge(this.target) : 'none'; }

    // ---- drawing and loosing ----
    if (input.hit('attack') && on.canDraw()) { this.drawing = true; this.draw = 0; on.draw(); }
    if (this.drawing) {
      this.draw = Math.min(1, this.draw + dt / 0.6);
      if (input.up('attack')) { if (this.draw > 0.22) this.shoot(); this.drawing = false; this.draw = 0; }
      else if (!input.is('attack')) { this.drawing = false; this.draw = 0; }      // the game was paused mid-draw: keep the arrow
    }
    this.preview();
  }
  // Will the arrow go for the target? Yes if it is locked, or if the reticle is over it.
  onTarget() { if (!this.target) return false; if (this.lock) return true; const c = this.scan().find(c => c.t === this.target); return !!c && c.off < Math.max(0.02, Math.atan(0.7 / c.dist)); }
  velocity(out, power = 1) {
    const s = SPEED * (0.5 + 0.5 * power), near = this.onTarget(), from = this.bow(tmp);
    if (this.lock && near) { const v = solveArc(from, this.target.pos, s, out); if (v) return v; }
    // Not locked: aim at whatever is under the reticle, and arc up enough to reach it.
    this.player.forward(n); b.copy(this.camera.position).addScaledVector(n, near ? this.camera.position.distanceTo(this.target.pos) : 160);
    if (!near) for (let d = 3.4; d < 160; d += d < 40 ? 0.7 : 2) { tmp2.copy(this.camera.position).addScaledVector(n, d); if (hitAt(tmp2.x, tmp2.y, tmp2.z)) { b.copy(tmp2); break; } }
    return solveArc(from, b, s, out) || out.subVectors(b, from).normalize().multiplyScalar(s);
  }
  judge(t) { if (!solveArc(this.bow(a), t.pos, SPEED, n)) return 'far'; return this.trace(a.clone(), n.clone(), 3).target === t ? 'clear' : 'blocked'; }
  // Fly an imaginary arrow. Returns what it hits first.
  trace(p, v, seconds, dot) { const h = 1 / 90; let k = 0; for (let i = 0; i < seconds / h; i++) { const r = this.step(p, v, h); if (dot && i % 4 === 3 && k < DOTS) dot(k++, p); if (r) return r; } return {}; }
  step(p, v, h) {
    from.copy(p); v.y -= DROP * h; p.addScaledVector(v, h);
    for (const t of this.targets) if (Math.abs(p.x - t.pos.x) < 2 && Math.abs(p.z - t.pos.z) < 2) { const r = t.struck(from, p); if (r) return { hit: 'target', target: t, ...r }; }
    const half = hitAt((from.x + p.x) / 2, (from.y + p.y) / 2, (from.z + p.z) / 2); if (half) { p.lerp(from, 0.5); return { hit: half }; }
    const hit = hitAt(p.x, p.y, p.z); return hit ? { hit } : null;
  }
  // The dotted line that shows where the arrow will go.
  preview() {
    const show = this.dots.visible = this.drawing && this.draw > 0.2; if (!show) return; for (let k = 0; k < DOTS; k++) this.dots.setMatrixAt(k, M.makeScale(0, 0, 0));
    this.velocity(n2, this.draw); this.trace(this.bow(new V3()), n2, 2, (k, p) => { const s = 0.4 + p.distanceTo(this.camera.position) * 0.05; this.dots.setMatrixAt(k, M.makeScale(s, s, s).setPosition(p)); }); this.dots.instanceMatrix.needsUpdate = true;
  }
  shoot() {
    const mesh = this.pool.pop() || arrowMesh(), v = this.velocity(new V3(), this.draw), p = this.bow(new V3());
    mesh.position.copy(p); mesh.quaternion.setFromUnitVectors(Z, n.copy(v).normalize()); mesh.scale.setScalar(1.25); this.scene.add(mesh);
    const tail = new THREE.Mesh(this.trailGeo, this.trailMat); tail.scale.z = 0.01; mesh.add(tail);
    this.flying.push({ mesh, tail, p, v, age: 0, start: p.clone() }); if (!this.player.calm) this.player.shake = Math.max(this.player.shake, 0.22); this.on.shot(this.draw);
  }
  // Move the arrows that are in the air. This runs even when the bow is down. full: is the quiver full?
  fly(dt, full) {
    for (const f of [...this.flying]) {
      f.age += dt; let r = null; const steps = Math.max(1, Math.ceil(dt * 120)); for (let k = 0; k < steps && !r; k++) r = this.step(f.p, f.v, dt / steps);
      f.mesh.position.copy(f.p); f.mesh.quaternion.setFromUnitVectors(Z, n.copy(f.v).normalize()); f.tail.scale.set(1, 1, Math.min(4.5, f.age * 40));
      if (!r && (f.age > 8 || f.p.x < X0 + 2 || f.p.x > X1 - 2 || f.p.z < Z0 + 2 || f.p.z > Z1 - 2)) r = { hit: 'away' };
      if (!r) continue;
      this.flying.splice(this.flying.indexOf(f), 1); f.mesh.remove(f.tail);
      if (r.hit === 'water' || r.hit === 'away') this.keep(f.mesh);
      else { f.mesh.position.addScaledVector(n, -0.72); if (r.target?.holder) { r.target.holder.updateWorldMatrix(true, false); r.target.holder.attach(f.mesh); } this.stuck.push({ mesh: f.mesh, p: f.p.clone(), t: 0 }); if (this.stuck.length > LITTER) this.keep(this.stuck.shift().mesh); r.target?.shot?.(f.v); }
      this.on.landed(r, f.p, Math.hypot(f.p.x - f.start.x, f.p.z - f.start.z));
    }
    // Walk near a spent arrow to pick it up, wherever it stuck.
    for (const s of [...this.stuck]) { s.t += dt; if (!full && s.t > 0.5 && Math.hypot(s.p.x - this.player.pos.x, s.p.z - this.player.pos.z) < 2.6 && Math.abs(s.p.y - this.player.pos.y) < 6) { this.stuck.splice(this.stuck.indexOf(s), 1); this.keep(s.mesh); this.on.picked(); break; } }
  }
  keep(mesh) { mesh.removeFromParent(); this.pool.push(mesh); }
}
const from = new V3();
