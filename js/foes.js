// Creatures. Squirrels on the lawns, ducks and geese by the lake, boiler beetles in the tunnels, and the Turf Titan in the stadium.
// Anything you can fight follows the same rules as the practice dummies in js/yard.js: pos, size, name, struck(), shot(), cut() and down.
import * as THREE from 'three';
import { toon, RIM } from './materials.js';
import { W, here, floorAt, heightAt, slide, lakeAt, kindAt, KIND, buildingsNear, inBuilding, wall } from './world.js';
import { mergeGeometries } from './merge.js';
import { paint, box, cyl, ball } from './rooms.js';
import { titanBody } from './titan.js';
import { kettle, scorpion } from './machines.js';
import { clamp, dampAngle, damp, rng, wrapAngle } from './util.js';

const V3 = THREE.Vector3, one = (parts, more = {}) => { const m = new THREE.Mesh(mergeGeometries(parts), more.mat || creature()); m.castShadow = m.receiveShadow = true; m.userData.inside = true; return m; };
let skin; const creature = () => skin ||= toon({ vertexColors: true }, { fLight: `${RIM} if(diffuseColor.r>.93&&diffuseColor.g>.30&&diffuseColor.b<.12) outgoingLight=vec3(2.6,1.25,.22);` });      // ember-orange parts glow
const EMBER = '#ff9a2e';

// ---------- SHAPES. Each faces +z ----------
function goose(head = '#1d1c1c', back = '#6b5a48', breast = '#c9bda8') {
  const neck = new THREE.CatmullRomCurve3([[0, 0.50, 0.24], [0, 0.66, 0.34], [0, 0.84, 0.31], [0, 0.97, 0.34]].map(q => new V3(...q)));
  return [ball(0.24, 0, 0.46, 0, back, 0.86, 0.80, 1.45), ball(0.20, 0, 0.42, 0.14, breast, 0.92, 0.86, 1.1), ball(0.10, 0, 0.52, -0.36, back, 0.8, 0.5, 1.3), ball(0.07, 0, 0.45, -0.36, '#eeeae0', 0.9, 0.6, 1.2), paint(new THREE.TubeGeometry(neck, 10, 0.052, 8), head), ball(0.072, 0, 0.99, 0.37, head, 0.85, 0.9, 1.15), ball(0.045, 0, 0.955, 0.36, '#f1ede4', 1.55, 0.75, 0.9), cyl(0.012, 0.030, 0.11, 0, 0, 0, '#23211f', 7).rotateX(Math.PI / 2).translate(0, 0.98, 0.48), ...[-1, 1].flatMap(s => [ball(0.10, s * 0.19, 0.50, -0.04, '#54473a', 0.45, 0.75, 2.6), cyl(0.014, 0.014, 0.24, s * 0.08, 0.13, 0.03, '#3a342c', 6), box(0.09, 0.015, 0.13, s * 0.08, 0.012, 0.07, '#3a342c'), ball(0.011, s * 0.052, 1.005, 0.40, '#000000')])];
}
const duck = () => [ball(0.15, 0, 0.06, 0, '#8d8a80', 0.82, 0.62, 1.4), ball(0.09, 0, 0.09, 0.13, '#6d3f28', 1, 0.95, 1), ball(0.06, 0, 0.23, 0.18, '#1f5a3c', 0.9, 1, 1.05), cyl(0.045, 0.045, 0.02, 0, 0.165, 0.17, '#f1ede4', 10), box(0.045, 0.014, 0.075, 0, 0.215, 0.255, '#d8a93a'), ball(0.05, 0, 0.09, -0.19, '#2b2a28', 0.7, 0.6, 1.2), ...[-1, 1].map(s => ball(0.008, s * 0.045, 0.245, 0.21, '#000000'))];
const squirrel = () => { const tail = new THREE.CatmullRomCurve3([[0, 0.06, -0.10], [0, 0.14, -0.19], [0, 0.27, -0.17], [0, 0.33, -0.23]].map(q => new V3(...q))); return [ball(0.07, 0, 0.09, -0.03, '#8b7a68', 0.85, 0.95, 1.3), ball(0.055, 0, 0.13, 0.06, '#8b7a68', 0.85, 1, 1), ball(0.045, 0, 0.19, 0.10, '#96836f', 0.85, 0.9, 1.15), ball(0.045, 0, 0.09, 0.075, '#e6ddcf', 0.7, 1, 0.6), paint(new THREE.TubeGeometry(tail, 8, 0.045, 7), '#a3917b'), ball(0.05, 0, 0.33, -0.235, '#a3917b', 0.8, 0.8, 1), ...[-1, 1].flatMap(s => [ball(0.016, s * 0.026, 0.235, 0.085, '#8b7a68', 0.7, 1.4, 0.6), ball(0.007, s * 0.032, 0.20, 0.135, '#000000'), ball(0.025, s * 0.04, 0.025, 0.06, '#7d6c5b', 0.7, 0.7, 1.4), ball(0.035, s * 0.05, 0.035, -0.05, '#7d6c5b', 0.7, 0.9, 1.5)])]; };
const beetle = (big = false, tint) => { const B = tint || (big ? '#8c4a2c' : '#b07a35'), D = tint ? '#1f1a33' : '#4a3218', shell = paint(new THREE.SphereGeometry(0.36, 16, 9, 0, 6.2832, 0, Math.PI * 0.54).scale(1, 0.86, 1.22).translate(0, 0.20, -0.03), B), g = [shell, ball(0.33, 0, 0.20, -0.03, D, 0.95, 0.35, 1.18), ball(0.15, 0, 0.21, 0.42, D, 1.15, 0.85, 0.9), box(0.018, 0.02, 0.80, 0, 0.515, -0.05, D), cyl(0.05, 0.06, 0.16, 0.13, 0.52, -0.17, '#6f7478', 10), cyl(0.066, 0.066, 0.03, 0.13, 0.61, -0.17, '#8a9095', 10)]; for (const s of [-1, 1]) { g.push(ball(0.042, s * 0.085, 0.26, 0.52, EMBER)); for (const z of [-0.26, 0.02, 0.28]) g.push(cyl(0.02, 0.028, 0.34, 0, 0, 0, D, 6).rotateZ(s * 1.05).translate(s * 0.42, 0.13, z)); for (const [x, z] of [[0.18, 0.12], [0.2, -0.2]]) g.push(ball(0.02, s * x, 0.44, z, '#e0b56a')); if (big) g.push(cyl(0, 0.05, 0.24, 0, 0, 0, '#d9cfb8', 8).rotateX(1.1).translate(s * 0.12, 0.33, 0.56)); } return g; };

// A foe with health that chases, winds up, then lunges. The base for beetles and geese.
class Chaser {
  constructor(game, o) {
    Object.assign(this, { kind: 'foe', size: 0.4, hp: 2, speed: 2.4, sight: 9, bite: 1, reach: 1.15, wind: 0.55, high: 0.35, hops: true, down: false, state: 'idle', t: 0, yaw: Math.random() * 6, stun: 0, gone: false, room: null, ...o }); this.game = game; this.home = [this.x, this.z]; this.rig = o.rig?.(game); this.body = this.rig?.body || one(o.shape(), {}); this.body.scale.setScalar(o.big || 1); game.scene.add(this.body); const ox = this.room ? here.room.ox : 0, oz = this.room ? here.room.oz : 0; this.x += ox; this.z += oz; this.home = [this.x, this.z]; this.y = floorAt(this.x, 0.6 + (this.room ? 0 : heightAt(this.x, this.z)), this.z); this.pos = new V3(this.x, this.y + this.high * (o.big || 1), this.z); this.phase = Math.random() * 6;
  }
  struck(a, b) { if (this.down) return null; const p = this.pos, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz || 1, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / l), r = this.size + 0.06; return (a.x + dx * t - p.x) ** 2 + (a.y + dy * t - p.y) ** 2 + (a.z + dz * t - p.z) ** 2 < r * r ? {} : null; }
  shot(v) { const l = Math.hypot(v.x, v.z) || 1; this.hurt(1, v.x / l, v.z / l); }
  cut(yaw, k) { this.hurt(k > 1 ? 2 : 1, Math.sin(yaw), Math.cos(yaw)); return this.down; }
  hurt(n, nx, nz) { if (this.down) return; this.hp -= n; this.stun = 0.45; this.kx = nx * 5; this.kz = nz * 5; this.state = 'chase'; this.angry = true; this.onHurt?.(); this.rig?.hit(this); if (this.hp <= 0) { this.down = true; this.t = 0; this.game.sound.pop(); this.onDown?.(); } else this.game.sound.whack(); }
  go(vx, vz, dt) { const p = slide(this.x + vx * dt, this.y, this.z + vz * dt, 0.34 * (this.big || 1), { x: this.x, z: this.z }), l = lakeAt(p.x, p.z); if (!this.swims && l && l.y - heightAt(p.x, p.z) > 0.3) return; this.x = p.x; this.z = p.z; }
  update(dt, player) {
    const P = player.pos, dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1, m = this.body; this.phase += dt * (this.state === 'idle' ? 2 : 9); let lift = 0, tip = 0;
    if (this.down && this.rig) { this.t += dt; this.gone = this.t > 0.45; this.rig.pose(this, dt); return; }      // a boss leaves a wreck behind
    if (this.down) { this.t += dt; m.scale.setScalar((this.big || 1) * Math.max(0.001, 1 - this.t * 2.2)); m.rotation.z = this.t * 5; if (this.t > 0.45 && !this.gone) { this.gone = true; m.removeFromParent(); m.geometry.dispose(); } return; }
    if (this.stun > 0) { this.stun -= dt; this.kx *= 1 - 5 * dt; this.kz *= 1 - 5 * dt; this.go(this.kx, this.kz, dt); tip = -0.35; }
    else if (this.state === 'idle') { if (this.calm?.()) { this.wander(dt, 0.7); } else if (d < this.sight && Math.abs(P.y - this.y) < 2.2 && !player.gone) { this.state = 'chase'; this.onSee?.(); } else this.wander(dt, 0.6); }
    else if (this.state === 'chase') { this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 7, dt); if (this.calm?.() || d > this.sight * 2.2 || player.gone) this.state = 'idle'; else if (d < this.reach + 0.75) { this.state = 'wind'; this.t = this.wind * this.game.slack; } else this.go(dx / d * this.speed, dz / d * this.speed, dt); if (this.hops) lift = Math.abs(Math.sin(this.phase)) * 0.08; }
    else if (this.state === 'wind') { tip = -0.28; lift = Math.sin(this.phase * 6) * 0.015; this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 5, dt); if ((this.t -= dt) < 0) { this.state = 'lunge'; this.t = 0.32; this.lx = Math.sin(this.yaw) * 5.6; this.lz = Math.cos(this.yaw) * 5.6; this.hit = false; this.onLunge?.(); } }
    else if (this.state === 'lunge') { tip = 0.3; lift = Math.sin(clamp(this.t / 0.32) * Math.PI) * 0.22; this.go(this.lx, this.lz, dt); if (!this.hit && d < this.reach * (this.big ? 1.25 : 1) && Math.abs(P.y - this.y) < 1.2) { this.hit = true; this.game.hurt(this.bite, this.name, this.x, this.z); } if ((this.t -= dt) < 0) { this.state = 'rest'; this.t = 0.8; } }
    else if (this.state === 'rest') { if ((this.t -= dt) < 0) this.state = 'chase'; }
    this.y = damp(this.y, Math.max(floorAt(this.x, this.y + 0.4, this.z), this.swims ? (lakeAt(this.x, this.z)?.y ?? -99) - 0.28 : -99), 14, dt); this.pos.set(this.x, this.y + this.high * (this.big || 1) + lift, this.z); m.position.set(this.x, this.y + lift, this.z); m.rotation.set(this.rig ? tip * 0.35 : tip, this.yaw, 0, 'YXZ'); this.rig?.pose(this, dt);
  }
  wander(dt, v) { if ((this.t -= dt) < 0) { this.t = 1.5 + Math.random() * 3; const a = Math.random() < 0.45 ? null : Math.atan2(this.home[0] - this.x, this.home[1] - this.z) + (Math.random() - 0.5) * 4; this.aim = a; } if (this.aim !== null && this.aim !== undefined) { this.yaw = dampAngle(this.yaw, this.aim, 3, dt); this.go(Math.sin(this.yaw) * v, Math.cos(this.yaw) * v, dt); } }
  remove() { this.gone = this.down = true; this.body.removeFromParent(); this.rig?.remove(); }
}
export const makeBeetle = (game, o) => new Chaser(game, { name: 'Boiler beetle', shape: () => beetle(!!o.big, o.tint), ...o });
export const makeKettle = (game, o) => new Chaser(game, { rig: kettle, ...o });
export const makeGlitch = (game, o) => new Chaser(game, { rig: scorpion, ...o });
export const makeGoose = (game, o) => new Chaser(game, { name: 'Goose', shape: () => goose(o.head, o.back), size: 0.42, high: 0.55, hp: 99, speed: 4.3, sight: 5, reach: 1.0, wind: 0.4, swims: true, ...o });

// ---------- THE TURF TITAN ----------
// A giant of sod and bleacher boards. It charges in a straight line and slams the ground. When a charge ends it is dizzy, and the seed on its back can be hit.
export class Titan {
  constructor(game, mid, axis, on) {
    Object.assign(this, { game, mid, axis, on, kind: 'foe', name: 'The Turf Titan', size: 0.95, max: 16, hp: 16, down: false, state: 'sleep', t: 0, yaw: Math.PI, x: mid[0], z: mid[1] }); this.y = heightAt(...mid);
    const rig = this.rig = titanBody(game, game.phone), g = this.group = rig.body; this.torso = rig.torso; this.head = rig.head; this.seed = rig.seed; this.pos = new V3(this.x, this.y + 2.4, this.z); game.scene.add(g); g.visible = false;
    // The strip of ground it is about to charge down, and the ring of a slam.
    const flat = (geo, c) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.42, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 2; game.scene.add(m); return m; }; this.lane = flat(new THREE.PlaneGeometry(3, 22).rotateX(-Math.PI / 2).translate(0, 0, 11), '#ffb02e'); this.ring = flat(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), '#ffe08a');
  }
  local() { const dx = this.x - this.mid[0], dz = this.z - this.mid[1], [ux, uz] = this.axis; return [dx * ux + dz * uz, -dx * uz + dz * ux]; }
  wake() { if (this.state !== 'sleep') return; this.state = 'rise'; this.t = 2.4; this.hp = this.max; this.x = this.mid[0]; this.z = this.mid[1]; this.group.visible = true; this.down = false; this.game.sound.roar(); }
  sleep() { this.state = 'sleep'; this.rig.bits.m.count = this.rig.bits.L.length = 0; this.group.visible = this.lane.visible = this.ring.visible = false; }
  get weak() { return this.state === 'dizzy'; }
  struck(a, b) { if (this.down || !this.group.visible || this.state === 'rise') return null; const p = this.pos, mx = (a.x + b.x) / 2 - this.x, mz = (a.z + b.z) / 2 - this.z, my = (a.y + b.y) / 2 - this.y; if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 + (b.z - p.z) ** 2 < 0.75) return {}; return mx * mx + mz * mz < 1.7 && my > 0.2 && my < 4.6 ? {} : null; }
  shot(v) { this.hurt(1, true); } cut(yaw, k) { this.hurt(k > 1 ? 2 : 1); return this.down; }
  hurt(n, arrow) {
    if (this.down || this.state === 'rise') return; if (!this.weak) { this.game.sound.clink(); this.flash = 0.15; if (!this.told || performance.now() - this.told > 7000) { this.told = performance.now(); this.on.tough(); } return; }
    this.hp -= n; this.flash = 0.3; this.game.sound.whack(); if (this.hp <= 0) { this.down = true; this.state = 'fall'; this.t = 2.6; this.lane.visible = this.ring.visible = false; this.game.sound.roar(0.7); this.on.down(); } else this.on.hit(this.hp / this.max);
  }
  update(dt, player) {
    if (this.state === 'sleep') return; const P = player.pos, dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1, rage = this.hp < this.max / 2 ? 1.25 : 1, slack = this.game.slack, g = this.group; let stomp = 0, lean = 0, arms = 0, low = 0, turn = 0; this.t -= dt; this.flash = Math.max(0, (this.flash || 0) - dt);
    const face = k => { this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), k, dt); }, walk = v => { this.step = (this.step || 0) + dt * v * 1.9; stomp = 1; this.x += Math.sin(this.yaw) * v * dt; this.z += Math.cos(this.yaw) * v * dt; const [a, b] = this.local(), [ux, uz] = this.axis, ca = clamp(a, -49, 49), cb = clamp(b, -23, 23); if (ca !== a || cb !== b) { this.x = this.mid[0] + ux * ca - uz * cb; this.z = this.mid[1] + uz * ca + ux * cb; return true; } return false; };
    if (this.state === 'rise') { low = clamp(this.t / 2.4) * -4.4; turn = Math.sin(this.t * 9) * 0.05; face(3); if (this.t < 0) this.next('stalk', 2.2); }
    else if (this.state === 'stalk') { face(2.4); if (d > 3.4) walk(2.1 * rage); if (d < 4.6 && this.t < 1.4 && (this.slams || 0) < 2) { this.slams = (this.slams || 0) + 1; this.next('lift', 0.95 * slack / rage); } else if (this.t < 0) { this.slams = 0; this.next('aim', 1.25 * slack / rage); } }      // never more than two slams in a row, so standing close can't stop it charging
    else if (this.state === 'aim') { if (this.t > 0.35) face(5); lean = -0.22; arms = -0.5; turn = Math.sin(performance.now() * 0.03) * 0.03; this.lane.visible = true; this.lane.position.set(this.x, this.y + 0.09, this.z); this.lane.rotation.y = this.yaw; if (this.t < 0) { this.lane.visible = false; this.hitOne = false; this.next('charge', 1.7); this.game.sound.stomp(); } }
    else if (this.state === 'charge') { lean = 0.42; arms = 0.9; const end = walk(12.5 * rage); this.game.sound.gallop?.(dt); if (!this.hitOne && d < 2.2 && P.y - this.y < 2.6) { this.hitOne = true; this.game.hurt(2, 'The Turf Titan', this.x, this.z); } if (end || this.t < 0) { this.next('dizzy', 4.4 * slack); this.game.shake(0.5); this.game.sound.stomp(); this.on.dizzy(); } }
    else if (this.state === 'lift') { arms = -2.5; lean = -0.12; if (this.t < 0) { this.next('slam', 0.6); this.wave = 1.6; this.waveHit = false; this.game.sound.stomp(); this.game.shake(0.45); } }
    else if (this.state === 'slam') { arms = 0.7; lean = 0.4; low = -0.5; if (this.t < 0) this.next('stalk', 2.0 / rage); }
    else if (this.state === 'dizzy') { lean = 0.62; low = -0.95; turn = Math.sin(performance.now() * 0.004) * 0.10; arms = 0.5; if (this.t < 0) { this.next('stalk', 1.8); this.on.up(); } }
    else if (this.state === 'fall') { low = -(1 - clamp(this.t / 2.6)) * 5; turn = Math.sin(this.t * 14) * 0.08; lean = 0.5; if (this.t < 0) { this.sleep(); this.on.over(); } }
    if (this.wave) { this.wave += dt * 8.5; const r = this.wave; this.ring.visible = true; this.ring.position.set(this.x, this.y + 0.1, this.z); this.ring.scale.setScalar(r); this.ring.material.opacity = 0.75 * (1 - r / 10); if (!this.waveHit && Math.abs(d - r) < 0.75 && P.y - floorAt(P.x, P.y, P.z) < 0.35) { this.waveHit = true; this.game.hurt(1, 'The ground wave', this.x, this.z); } if (r > 9.6) { this.wave = 0; this.ring.visible = false; } }
    const k = 1 - Math.exp(-9 * dt); this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * k; this.swing = (this.swing || 0) + (arms - (this.swing || 0)) * k; this.low = (this.low || 0) + (low - (this.low || 0)) * (this.state === 'rise' || this.state === 'fall' ? 1 : k);
    g.position.set(this.x, this.y + this.low, this.z); g.rotation.set(0, this.yaw, turn, 'YXZ'); this.pace = damp(this.pace || 0, stomp, 6, dt); this.rig.pose(this, dt, this.pace, player);
    g.updateMatrixWorld(); if (this.weak) this.seed.getWorldPosition(this.pos); else this.pos.set(this.x, this.y + 2.4 + this.low, this.z);
  }
  next(s, t) { this.state = s; this.t = t; this.on.state?.(s); }
}

// ---------- SQUIRRELS AND DUCKS ----------
// Drawn many at a time. They only move when you are near enough to see them.
export class Wildlife {
  constructor(scene, calm) {
    const r = this.r = rng(404), many = (g, n) => { const m = new THREE.InstancedMesh(mergeGeometries(g), creature(), n); m.castShadow = true; m.count = 0; m.frustumCulled = false; scene.add(m); return m; }; this.o = new THREE.Object3D(); this.sq = many(squirrel(), 5); this.du = many(duck(), 8); this.squirrels = []; this.clock = 0; this.most = calm ? 2 : 4;
    const lake = W.lakes.map(l => l).sort((a, b) => b.p.length - a.p.length).find(l => l.p.some(([x, z]) => x < -500 && x > -660 && z > -20 && z < 320)); this.lake = lake; this.ducks = [...Array(calm ? 5 : 8)].map((_, i) => ({ x: -545 - r() * 40, z: 40 + r() * 190, yaw: r() * 6, turn: 0, t: 0, v: 0.35 + r() * 0.3 }));
  }
  update(dt, player, night) {
    const P = player.pos, S = this.squirrels, o = this.o; if ((this.clock -= dt) < 0) {
      this.clock = 0.7; for (let i = S.length - 1; i >= 0; i--) if (Math.hypot(S[i].x - P.x, S[i].z - P.z) > 60) S.splice(i, 1); if (S.length < (night > 0.5 ? 0 : this.most)) for (let k = 0; k < 14; k++) { const a = this.r() * 6.28, d = 20 + this.r() * 34, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, on = kindAt(x, z); if ((on !== KIND.lawn && on !== KIND.wood) || buildingsNear(x, z).some(b => inBuilding(b, x, z)) || lakeAt(x, z)) continue; S.push({ x, z, y: heightAt(x, z), yaw: a, t: this.r() * 3, hop: 0, run: 0 }); break; }
    }
    S.forEach((q, i) => { const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz) || 1; if (d < 4.6 && !q.run) { q.run = 1.5 + this.r(); q.yaw = Math.atan2(dx, dz) + (this.r() - 0.5); } q.t -= dt; let v = 0; if (q.run > 0) { q.run -= dt; v = 5.2; } else { q.run = 0; if (q.t < 0) { q.t = 0.6 + this.r() * 3; q.go = this.r() < 0.55; if (q.go) q.yaw += (this.r() - 0.5) * 2.6; } if (q.go) v = 1.3; } const nx = q.x + Math.sin(q.yaw) * v * dt, nz = q.z + Math.cos(q.yaw) * v * dt; if (v && !lakeAt(nx, nz) && !buildingsNear(nx, nz).some(b => inBuilding(b, nx, nz))) { q.x = nx; q.z = nz; } else if (v) q.yaw += 2; q.hop += dt * v * 3.4; q.y = heightAt(q.x, q.z); o.position.set(q.x, q.y + (v ? Math.abs(Math.sin(q.hop)) * 0.12 : 0), q.z); o.rotation.set(v ? Math.cos(q.hop) * 0.25 : 0, q.yaw, 0, 'YXZ'); o.scale.setScalar(1.15); o.updateMatrix(); this.sq.setMatrixAt(i, o.matrix); }); this.sq.count = S.length; this.sq.instanceMatrix.needsUpdate = true;
    const L = this.lake, near = L && Math.hypot(P.x + 560, P.z - 120) < 260; this.du.count = near ? this.ducks.length : 0; if (near) { this.ducks.forEach((q, i) => { if ((q.t -= dt) < 0) { q.t = 2 + this.r() * 5; q.turn = (this.r() - 0.5) * 0.7; } const f = Math.hypot(q.x - P.x, q.z - P.z) < 5 ? 3 : 1; q.yaw += q.turn * dt; const nx = q.x + Math.sin(q.yaw) * q.v * f * dt, nz = q.z + Math.cos(q.yaw) * q.v * f * dt; if (lakeAt(nx, nz) && L.y - heightAt(nx, nz) > 0.4) { q.x = nx; q.z = nz; } else q.yaw += 1.6 * dt; o.position.set(q.x, L.y - 0.02 + Math.sin(W.time.value * 1.7 + i) * 0.015, q.z); o.rotation.set(0, q.yaw, 0); o.scale.setScalar(1.35); o.updateMatrix(); this.du.setMatrixAt(i, o.matrix); }); this.du.instanceMatrix.needsUpdate = true; }
  }
}
