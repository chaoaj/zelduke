// Moving Bowers, and the camera that follows him. Walking, running, jumping, gliding and wading.
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp, smooth } from './util.js';
import { heightAt, normalAt, floorAt, slide, openAt, tunnelAt, deckIn, onSpan, lakeAt, here, SWIM } from './world.js';

const R = 0.42, WALK = 5.2, SPRINT = 10.4, GRAVITY = 15, JUMP = 6.4, GLIDE = 11, AIMWALK = 2.6, DEEP = 1.0;      // DEEP: past this much water he swims
const v = new THREE.Vector3(), want = new THREE.Vector3(), pivot = new THREE.Vector3(), back = new THREE.Vector3(), side = new THREE.Vector3();

// A tall phone screen needs a taller view, or you could hardly see to the sides.
export const widen = (fov, aspect) => aspect > 1.2 ? fov : 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.5, 1.2 / aspect)) * 180 / Math.PI;

export class Player {
  constructor(camera) { this.camera = camera; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.sensitivity = 1; this.invert = false; this.calm = false; this.reset(0, 0, 0); }
  reset(x, z, yaw, y) {
    this.pos.set(x, y ?? 0, z); this.vel.set(0, 0, 0); this.yaw = this.camYaw = yaw; this.camPitch = -0.10; this.grounded = true; this.gliding = false; this.dist = 5.4; this.shake = 0; this.fov = 58; this.air = 0; this.speed = 0; this.bank = 0; this.py = undefined; this.below = null; this.back = null; this.wet = 0; this.aiming = false; this.aim = 0; this.strike = null; this.swimming = false; this.shove = null;
  }
  // Which way the camera looks.
  forward(out) { const c = Math.cos(this.camPitch); return out.set(Math.sin(this.camYaw) * c, Math.sin(this.camPitch), Math.cos(this.camYaw) * c); }
  look(dt, input) {
    const zoom = lerp(1, 0.55, this.aim), s = 0.0023 * this.sensitivity * zoom, k = 1.9 * this.sensitivity * zoom * dt, iv = this.invert ? -1 : 1;
    this.camYaw -= input.dx * s + ((input.is('lookRight') ? 1 : 0) - (input.is('lookLeft') ? 1 : 0)) * k;
    this.camPitch = clamp(this.camPitch - input.dy * s * iv + ((input.is('lookUp') ? 1 : 0) - (input.is('lookDown') ? 1 : 0)) * k * 0.7 * iv, -1.25, 0.95);
    if (input.hit('centre')) this.turnTo = this.yaw; if (this.turnTo !== undefined) { this.camYaw = dampAngle(this.camYaw, this.turnTo, 9, dt); if (input.dx || input.dy || Math.abs(Math.sin((this.camYaw - this.turnTo) / 2)) < 0.01) this.turnTo = undefined; }
  }
  move(dt, input) {
    let ix = (input.is('right') ? 1 : 0) - (input.is('left') ? 1 : 0), iz = (input.is('up') ? 1 : 0) - (input.is('down') ? 1 : 0); if (input.mx || input.my) { ix = input.mx; iz = input.my; }
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw); want.set(fx * iz - fz * ix, 0, fz * iz + fx * ix); if (want.lengthSq() > 1) want.normalize();
    if (this.still) want.set(0, 0, 0);
    const moving = want.lengthSq() > 0.002, sprint = input.is('sprint') && moving && !this.aiming && !this.strike, slow = this.swimming ? 0.62 : 1 - 0.55 * smooth(0.25, 0.95, this.wet), n = normalAt(this.pos.x, this.pos.z), climb = this.grounded && !this.below ? clamp(1 + (want.x * n[0] + want.z * n[2]) * 0.9, 0.35, 1.15) : 1;
    const top = this.gliding ? GLIDE : (this.aiming ? AIMWALK : this.strike ? 2.2 : sprint ? SPRINT : WALK) * slow * climb, grip = this.grounded ? (moving ? 11 : 14) : this.gliding ? 1.7 : 2.4;
    this.vel.x = damp(this.vel.x, want.x * top, grip, dt); this.vel.z = damp(this.vel.z, want.z * top, grip, dt);
    if (this.gliding && !moving) { this.vel.x += Math.sin(this.yaw) * 3 * dt; this.vel.z += Math.cos(this.yaw) * 3 * dt; }

    if (this.strike?.push) { this.vel.x += Math.sin(this.strike.yaw) * this.strike.push; this.vel.z += Math.cos(this.strike.yaw) * this.strike.push; this.strike.push = 0; }      // step into a sword cut

    if (this.shove) { this.vel.x = this.shove[0]; this.vel.z = this.shove[1]; this.vel.y = Math.max(this.vel.y, 2.6); this.grounded = false; this.air = 1; this.shove = null; }      // knocked back by a blow
    // Jump, then press and hold again in the air to open the sail.
    if (input.hit('jump') && !this.still) { if (this.grounded || this.air < 0.12) { this.vel.y = JUMP; this.grounded = false; this.air = 1; this.onJump?.(); } else if (!this.below && this.pos.y - floorAt(this.pos.x, this.pos.y, this.pos.z) > 1.2) this.ready = true; }
    const high = this.pos.y - heightAt(this.pos.x, this.pos.z);
    if (!this.gliding && !this.grounded && !this.below && !this.aiming && input.is('jump') && this.vel.y < 1 && (this.ready || high > 2.2)) { this.gliding = true; this.ready = false; this.onGlide?.(true); }
    if (this.gliding && !input.is('jump')) { this.gliding = false; this.onGlide?.(false); }
    this.vel.y = this.gliding ? damp(this.vel.y, -1.7, 4, dt) : Math.max(-46, this.vel.y - GRAVITY * dt);

    const ox = this.pos.x, oy = this.pos.y, oz = this.pos.z, steps = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / 0.3)); this.bump = null;
    for (let i = 0; i < steps; i++) {
      const bx = this.pos.x, bz = this.pos.z, p = slide(bx + this.vel.x * dt / steps, this.pos.y, bz + this.vel.z * dt / steps, R, this.pos); let nx = p.x, nz = p.z; if (p.hit) this.bump = p.hit;
      // Too steep to climb: walls of earth and the like.
      const f = floorAt(nx, this.pos.y, nz), run = Math.hypot(nx - bx, nz - bz), rise = f - this.pos.y; if (this.grounded && rise > 0.16 && rise > run * 1.75 && rise > 0.55 && !this.swimming) { nx = bx; nz = bz; this.bump ||= 'steep'; }
      this.pos.x = nx; this.pos.z = nz;
    }
    this.pos.y += this.vel.y * dt;
    this.below = tunnelAt(this.pos.x, this.pos.y, this.pos.z); const floor = floorAt(this.pos.x, Math.max(oy, this.pos.y), this.pos.z), was = this.grounded, fall = this.vel.y;
    if (this.below) { const c = onSpan(this.below, this.pos.x, this.pos.z).y + this.below.h - 1.9; if (this.pos.y > c) { this.pos.y = c; this.vel.y = Math.min(0, this.vel.y); } }
    if (here.room) { const s = here.room.in(this.pos.x - here.room.ox, this.pos.z - here.room.oz); if (s && this.pos.y > s.h - 1.95) { this.pos.y = Math.max(floor, s.h - 1.95); this.vel.y = Math.min(0, this.vel.y); } }
    // Stay stuck to the ground going downhill, unless he has jumped.
    if (this.pos.y <= floor || (was && this.vel.y <= 0 && this.pos.y - floor < 0.42)) { this.pos.y = this.pos.y < floor - 0.02 && was ? Math.max(this.pos.y, damp(oy, floor, 26, dt), floor - 0.35) : floor; this.grounded = true; } else this.grounded = false;
    this.air = this.grounded ? 0 : this.air + dt;
    if (this.grounded) { this.ready = false; if (!was && fall < -4) this.onLand?.(-fall); this.vel.y = Math.min(this.vel.y, 0); this.vel.y = Math.max(this.vel.y, -1.5); if (this.gliding) { this.gliding = false; this.onGlide?.(false); } }
    const l = lakeAt(this.pos.x, this.pos.z), was2 = this.swimming; this.wet = l ? Math.max(0, l.y - this.pos.y) : 0; this.swimming = !!l && this.grounded && l.y - heightAt(this.pos.x, this.pos.z) > SWIM - 0.02 && this.wet > DEEP; if (this.swimming !== was2) this.onSwim?.(this.swimming);
    this.speed = Math.min(30, Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, 1e-4));
    const old = this.yaw; if (this.aiming) this.yaw = dampAngle(this.yaw, this.camYaw, 18, dt); else if (this.strike) this.yaw = dampAngle(this.yaw, this.strike.yaw, 22, dt); else if (moving) this.yaw = dampAngle(this.yaw, Math.atan2(want.x, want.z), this.gliding ? 3 : 10, dt); this.bank = damp(this.bank, this.gliding ? clamp(-(Math.atan2(Math.sin(this.yaw - old), Math.cos(this.yaw - old))) / Math.max(dt, 1e-4) * 0.3, -0.4, 0.4) : 0, 5, dt);
  }
  // Third-person camera: sit behind his shoulder, and move in when a wall or hill is in the way.
  follow(dt) {
    const a = this.aim = damp(this.aim, this.aiming ? 1 : 0, 11, dt), c = this.camera, cp = Math.cos(this.camPitch); back.set(-Math.sin(this.camYaw) * cp, -Math.sin(this.camPitch), -Math.cos(this.camYaw) * cp); side.set(-Math.cos(this.camYaw), 0, Math.sin(this.camYaw));
    this.py = this.py === undefined || Math.abs(this.py - this.pos.y) > 3 ? this.pos.y : damp(this.py, this.pos.y, 14, dt); pivot.set(this.pos.x, this.py + lerp(1.62, 1.6, a), this.pos.z);
    // Aiming, the camera moves in over his right shoulder, unless a wall is there.
    let over = lerp(0.12, 0.95 * Math.min(1, 0.22 + c.aspect * 0.6), a); while (over > 0.12 && !openAt(pivot.x + side.x * (over + 0.2), pivot.y, pivot.z + side.z * (over + 0.2), this.below)) over -= 0.12; pivot.addScaledVector(side, Math.max(0.12, over));
    const rb = this.rb = damp(this.rb || 0, smooth(6, 10, this.speed), 5, dt), far = lerp(5.4 + rb * 0.9 + (this.gliding ? 2.2 : 0), 3.05, a); let hit = far;
    for (let t = 0.3; t <= far; t += 0.2) { v.copy(pivot).addScaledVector(back, t); if (!openAt(v.x, v.y, v.z, this.below)) { hit = Math.max(0.5, t - 0.3); break; } }
    this.dist = hit < this.dist ? damp(this.dist, hit, 30, dt) : damp(this.dist, hit, 4, dt); c.position.copy(pivot).addScaledVector(back, this.dist); if (!this.below && !deckIn(c.position.x, c.position.z)) c.position.y = Math.max(c.position.y, heightAt(c.position.x, c.position.z) + 0.25);
    c.rotation.set(this.camPitch, this.camYaw + Math.PI, 0, 'YXZ'); this.shake = Math.max(0, this.shake - dt * 1.4); if (this.shake > 0 && !this.calm) { const s = this.shake * this.shake * 0.16, t = performance.now() / 1000; c.position.y += Math.sin(t * 83) * s; }
    this.fov = damp(this.fov, lerp(this.calm ? 58 : 58 + rb * 7, 37, a), 9, dt); const fov = widen(this.fov, c.aspect); if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
}
