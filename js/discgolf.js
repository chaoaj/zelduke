// A round of disc golf in University Park: nine holes, one throw at a time. You stand where your disc came down, and can't walk off until you throw again.
// The course itself (tees, baskets, signs) is in js/course.js. This file is only fetched when you first start a round.
import * as THREE from 'three';
import { toon } from './materials.js';
import { clamp, damp, wrapAngle } from './util.js';
import { W, KIND, heightAt, floorAt, hitAt, openAt, kindAt, slide, compass } from './world.js';
import { widen } from './player.js';
import { board } from './tunnel.js';
import { NAMES } from './course.js';

const $ = id => document.getElementById(id), V3 = THREE.Vector3, UP = 1.25, MOST = 10, REACH = 0.55, DOTS = 44, ft = m => Math.round(m * 3.28084), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, feet = m => `${Math.max(1, ft(m))} ${ft(m) < 2 ? 'foot' : 'feet'}`;
// v: speed at full power, in metres a second. glide: below this speed a disc starts to sink. fade: how hard it turns left at the end. bend: how far you can curve it.
export const DISCS = [
  { n: 'Driver', v: 30, drag: 0.0062, glide: 17, lift: 0.93, fade: 0.8, bend: 2.4, c: '#d8405a' },
  { n: 'Midrange', v: 25, drag: 0.0075, glide: 14.5, lift: 0.90, fade: 0.45, bend: 2.0, c: '#f0c43c' },
  { n: 'Putter', v: 19, drag: 0.0095, glide: 12.5, lift: 0.82, fade: 0.2, bend: 1.3, c: '#3fb8a8' }];
const CURVES = [['Left', -1], ['Straight', 0], ['Right', 1]], OUT = [KIND.tar, KIND.house, KIND.water];
const SCORE = d => ({ '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' })[d] || `${d} over par`, versus = d => d ? `${Math.abs(d)} ${d < 0 ? 'under' : 'over'} par` : 'even par';
const H = 1 / 60;

/** One small step of a disc's flight. Fast discs float. As they slow down they sink, and turn to the left. */
function step(s, D, curve) {
  const sp = Math.hypot(s.vx, s.vy, s.vz), d = D.drag * sp, hs = Math.hypot(s.vx, s.vz) || 1e-6, lift = Math.min(1, (hs / D.glide) ** 2) * 9.8 * D.lift, side = curve * D.bend * (hs / D.v) ** 2 - D.fade * Math.max(0, 1 - hs / D.v) * 2, rx = -s.vz / hs, rz = s.vx / hs;
  s.vx += (-s.vx * d + rx * side) * H; s.vz += (-s.vz * d + rz * side) * H; s.vy += (-9.8 + lift - s.vy * (d + 0.35)) * H; s.x += s.vx * H; s.y += s.vy * H; s.z += s.vz * H;
}

export class DiscGolf {
  // o: scene, player, camera, hero, sound, pad, options, story, say, card, fade, put, open(dialog), fading()
  constructor(o) {
    Object.assign(this, o, { on: false, hole: 0, set: 0, cards: [], disc: 0, curve: 0, state: 'off', v: new V3(), dir: new V3() });
    const g = this.group = new THREE.Group(); g.visible = false; g.name = 'disc golf'; this.scene.add(g);
    const lathe = new THREE.LatheGeometry([[0, 0.020], [0.085, 0.020], [0.112, 0.013], [0.135, 0], [0.135, -0.008], [0.122, -0.018], [0.118, -0.018], [0.118, 0.002], [0, 0.010]].map(p => new THREE.Vector2(...p)), 28);
    this.skins = DISCS.map(d => toon({ color: d.c, side: THREE.DoubleSide })); this.frisbee = new THREE.Mesh(lathe, this.skins[0]); this.frisbee.castShadow = true; g.add(this.frisbee); this.pole = new THREE.CylinderGeometry(0.016, 0.016, 1.1, 6).translate(0, 0.55, 0); this.steel = toon({ color: '#e9ece8' });
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#dffcf6', fog: false, transparent: true, opacity: 0.9 }), DOTS); this.dots.frustumCulled = false; g.add(this.dots);
    const flat = (r0, r1, c) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); g.add(m); return m; };
    this.spot = flat(0.62, 0.74, '#f0d48a'); this.land = flat(0.35, 0.5, '#dffcf6'); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 26, 10, 1, true).translate(0, 15, 0), new THREE.MeshBasicMaterial({ color: '#f0c43c', fog: false, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide })); g.add(this.beam);      // a tall gold light over the basket, so you can find it through the trees
    this.flags = []; this.o3 = new THREE.Object3D();
    for (const b of document.querySelectorAll('[data-round]')) b.onclick = () => { this.pick = +b.dataset.round; $('golf').close(); };
    $('golf').addEventListener('close', () => { const k = this.pick; this.pick = null; if (k === null || k === undefined) return this.say('Come back any time. The course is always open.', 3); this.begin(k); });
    $('golfcard').addEventListener('close', () => { if (!this.on || !this.after) return; const f = this.after; this.after = null; f(); });
    $('golfquit').onclick = () => { $('golfcard').close(); this.leave(); };
  }
  get H() { return W.golf[this.hole]; }
  get goal() { return this.H.b[this.set]; }
  get par() { return this.goal[3]; }
  get throws() { return this.cards[this.hole] || 0; }
  total(n = 9) { let d = 0, t = 0; for (let i = 0; i < n; i++) if (this.cards[i]) { d += this.cards[i] - W.golf[i].b[this.set][3]; t += this.cards[i]; } return { d, t }; }
  best(k) { return this.story.s.f[`golf${NAMES[k].toLowerCase()}`]; }

  // ---------- STARTING AND LEAVING ----------
  ask() { for (const k of [0, 1]) { const par = W.golf.reduce((t, h) => t + h.b[k][3], 0), b = this.best(k); $(`golf${k}`).textContent = `${k ? 'Play the far baskets' : 'Play the near baskets'}: par ${par}`; $(`golfb${k}`).textContent = b ? `Your best round: ${b} throws, ${versus(b - par)}.` : 'You have not finished a round yet.'; } this.pick = null; this.open('golf'); }
  begin(k) { this.fade(() => { this.set = k; this.cards = []; this.on = true; this.story.now = null; this.story.spot = [...this.start]; document.body.classList.add('golf'); $('golfbar').hidden = false; for (const m of [this.story.gold, this.story.spark]) m.visible = false; this.group.visible = true; this.tee(0); }); }
  get start() { const m = W.marks.find(q => q.k === 'golf'); return [m.x, m.z + 3, Math.PI]; }
  /** Stop playing at once. Nothing moves. */
  stop() { if (!this.on) return; this.on = false; this.after = null; this.state = 'off'; this.story.spot = null; this.group.visible = false; this.strike(); document.body.classList.remove('golf'); $('golfbar').hidden = true; for (const m of [this.story.gold, this.story.spark]) m.visible = true; this.hero.hipSword.visible = true; }
  leave() { this.fade(() => { this.stop(); this.put(...this.start); this.say('You step off the course.', 3); }); }

  // ---------- ONE HOLE ----------
  tee(i) { this.hole = i; this.cards[i] = 0; this.strike(); const [x, z] = this.H.t; this.stand(x, z); this.card(`Hole ${i + 1}`); this.tell(`Hole ${i + 1} of 9, par ${this.par}. `); }
  // Take the landing flags away.
  strike() { for (const f of this.flags) { f.removeFromParent(); f.traverse(m => { if (m.isMesh && m.geometry !== this.pole) { m.geometry.dispose(); m.material.map?.dispose(); if (m.material !== this.steel) m.material.dispose(); } }); } this.flags = []; this.spots = []; }
  // Mark where a throw came down, with a small numbered flag.
  flag(x, z, n) {
    const f = new THREE.Group(), y = floorAt(x, heightAt(x, z) + 1, z); f.add(new THREE.Mesh(this.pole, this.steel)); for (const e of [0, Math.PI]) { const b = board([String(n)], 0.36, 0.26, '#1a0a2e', '#ff9d4a', null, '"Atkinson Hyperlegible", sans-serif'); b.position.set(Math.cos(e) * 0 + 0.19, 0.96, e ? -0.006 : 0.006); b.rotation.y = e; f.add(b); }
    f.position.set(x, y, z); f.rotation.y = this.player.yaw + Math.PI; f.traverse(m => { m.castShadow = m.isMesh; }); this.group.add(f); this.flags.push(f); this.spots.push([x, z]);
  }
  // Put Bowers where the disc lies, facing the basket. He stays there until he throws.
  stand(x, z) {
    const [bx, bz] = this.goal; let d = Math.hypot(x - bx, z - bz); if (d < 1.1) { const a = d > 0.05 ? Math.atan2(x - bx, z - bz) : 0; x = bx + Math.sin(a) * 1.1; z = bz + Math.cos(a) * 1.1; }
    const q = slide(x, heightAt(x, z), z, 0.45, { x, y: heightAt(x, z), z }); this.busy = true; this.put(q.x, q.z, Math.atan2(bx - q.x, bz - q.z)); this.busy = false; const P = this.player; d = Math.hypot(bx - q.x, bz - q.z); this.lie = [q.x, q.z]; this.far = d; this.state = 'aim'; this.power = 0; this.need = 0; this.t = 0; this.swing = -1; this.plan = 0;
    P.camPitch = clamp(Math.atan2(heightAt(bx, bz) + 1.1 - P.pos.y - UP, d) * 0.8 + clamp(d / 900, 0, 0.1) - 0.03, -0.5, 0.5); P.camYaw = P.yaw; this.choose(d > 78 ? 0 : d > 30 ? 1 : 2, true); this.bend(0, true); this.beam.position.set(bx, heightAt(bx, bz), bz); this.spot.position.set(q.x, P.pos.y + 0.05, q.z); this.cam = null; for (let i = 0; i < 9 && (this.need = this.wanted()) > (d < 30 ? 0.62 : 0.93); i++) P.camPitch += 0.03;      // tip the throw up until it has the legs to get there
    P.camPitch = Math.min(P.camPitch, 0.6); this.beam.material.opacity = d < 25 ? 0.13 : 0.34; this.aims(); this.show();
  }
  choose(i, quiet) { this.disc = (i + 3) % 3; this.frisbee.material = this.skins[this.disc]; document.querySelectorAll('#golfbar [data-disc]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.disc === this.disc)); this.plan = 0; if (!quiet) { this.sound.click(); this.live(DISCS[this.disc].n); } }
  bend(c, quiet) { this.curve = c; document.querySelectorAll('#golfbar [data-curve]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.curve === c)); this.plan = 0; if (!quiet) { this.sound.click(); this.live(`Curve: ${CURVES.find(q => q[1] === c)[0].toLowerCase()}`); } }
  live(t) { $('live').textContent = ''; setTimeout(() => { $('live').textContent = t; }, 40); }
  lay() { const [bx, bz] = this.goal, P = this.player.pos, up = Math.round((heightAt(bx, bz) - P.y) * 3.28084), d = Math.hypot(bx - P.x, bz - P.z); return `Basket ${this.hole + 1}${NAMES[this.set]} is ${feet(d)} ${compass(bx - P.x, bz - P.z)}${Math.abs(up) > 4 ? `, ${Math.abs(up)} feet ${up > 0 ? 'uphill' : 'downhill'}` : ''}.`; }
  tell(first = '') { this.say(`${first}${this.lay()} Throw ${this.throws + 1}.`, 6); }
  where() { const { d } = this.total(this.hole); return `You are playing disc golf. Hole ${this.hole + 1} of 9, par ${this.par}. Throw ${this.throws + 1}. ${this.lay()} ${DISCS[this.disc].n} in hand. Your score so far is ${versus(d)}.`; }
  show() { $('section').textContent = `Hole ${this.hole + 1} of 9`; $('near').textContent = `Par ${this.par}, ${this.goal[2]} feet, basket ${NAMES[this.set]}`; const { d, t } = this.total(this.hole); $('quest').textContent = `Throw ${this.throws + 1}. ${t ? `So far: ${versus(d)}.` : ''}`; }
  hud() {
    const [bx, bz] = this.goal, p = this.state === 'fly' ? this.ball : this.player.pos, dx = bx - p.x, dz = bz - p.z; $('goal').hidden = false; $('goaltext').textContent = `Basket, ${feet(Math.hypot(dx, dz))}`; $('goaldir').setAttribute('transform', `rotate(${((this.player.camYaw - Math.atan2(dx, dz)) * 180 / Math.PI).toFixed(0)} 12 12)`);
    const i = this.input, hint = this.state === 'power' ? (i.touch ? 'Let go at the gold line' : 'Let go at the gold line') : this.state !== 'aim' ? '' : i.pad ? 'Hold RT to throw. RB: disc. D-pad left: curve' : i.touch ? 'Drag to aim. Hold Throw, let go at the gold line' : !i.locked && !i.noLock ? 'Click to aim with the mouse, or use the arrow keys' : 'Hold left button or E to throw, let go at the gold line. T: throw for me'; if ($('hint').textContent !== hint) $('hint').textContent = hint;
  }

  // ---------- EVERY FRAME ----------
  update(dt, input) {
    this.input = input; const P = this.player; P.vel.set(0, 0, 0); P.speed = 0; if (this.fading()) return; this.t += dt;
    if (input.hit('sword') || input.hit('lock')) this.choose(this.disc + 1); for (const k of [1, 2, 3]) { if (input.hit(`n${k}`)) this.choose(k - 1); if (input.hit(`n${k + 3}`)) this.bend(k - 2); } if (input.hit('cancel')) this.bend(this.curve === 1 ? -1 : this.curve + 1);
    if (this.state === 'aim' || this.state === 'power') {
      // The walking keys and the left stick turn him too, since he can't walk.
      const turn = (input.is('left') ? 1 : 0) - (input.is('right') ? 1 : 0) - input.mx, tilt = (input.is('up') ? 1 : 0) - (input.is('down') ? 1 : 0) + input.my, slow = input.is('sprint') ? 0.3 : 1; P.camYaw += turn * 0.8 * slow * dt; P.camPitch += tilt * 0.35 * slow * dt; P.look(dt, input); P.camPitch = clamp(P.camPitch, -0.6, 0.65); P.yaw = P.camYaw; if (input.hit('centre')) { const [bx, bz] = this.goal; P.camYaw = P.yaw = Math.atan2(bx - P.pos.x, bz - P.pos.z); P.turnTo = undefined; }
      if ((this.plan -= dt) <= 0) { this.plan = this.state === 'power' ? 0.06 : 0.15; if (this.state === 'aim') this.need = this.wanted(); this.aims(); }
    }
    const go = ['attack', 'read', 'jump'].some(k => input.hit(k)), off = ['attack', 'read', 'jump'].some(k => input.up(k));
    if (this.state === 'aim') { if (input.hit('time')) return this.help(); if (go) { this.state = 'power'; this.t = 0; this.power = 0; this.tick = 0; this.tap = off; this.sound.draw(); } }
    else if (this.state === 'power') {
      const was = this.power, T = this.options.slow ? 2.6 : 1.45, u = this.t / T % 2; this.power = u < 1 ? u : 2 - u; if ((was - this.need) * (this.power - this.need) <= 0 && this.t > 0.05) this.sound.lock(); else if ((this.tick -= dt) < 0) { this.tick = 0.1; this.sound.tone(170 + this.power * 330, 170 + this.power * 330, 0.05, 0.03, 'triangle'); }      // the tone climbs with the power, and a bright note marks the gold line
      // Hold and let go. Or tap once to start and again to throw.
      if (go && this.t > 0.05) this.tap = true; else if (!off && !['attack', 'read', 'jump'].some(k => input.is(k))) this.tap = true; if (off && this.t < 0.22) this.tap = true; else if ((off && !this.tap) || (this.tap && go)) this.hurl(P.camYaw, P.camPitch, Math.max(0.04, this.power), 1);
    }
    else if (this.state === 'throw') { this.swing += dt / 0.55; if (this.swing > 0.44) this.release(); }
    else if (this.state === 'fly') { if (this.swing >= 0 && (this.swing += dt / 0.55) >= 1) this.swing = -1; this.left = Math.min(0.1, (this.left || 0) + dt); while (this.left > H && this.state === 'fly') { this.left -= H; this.travel(); } }
    else if (this.state === 'down') { if ((this.rest -= dt) < 0) this.next(); }
    $('golfbar').classList.toggle('wait', !['aim', 'power'].includes(this.state)); $('gfill').style.width = `${this.power * 100}%`; $('gneed').style.left = `${this.need * 100}%`;
  }
  from(out, yaw = this.player.camYaw) { const P = this.player.pos; return Object.assign(out, { x: P.x + Math.sin(yaw) * 0.55, y: P.y + UP, z: P.z + Math.cos(yaw) * 0.55 }); }
  launch(yaw, pitch, power, D = DISCS[this.disc]) { const s = this.from({}, yaw), a = clamp(pitch + 0.1, -0.7, 0.9), v = D.v * (0.22 + 0.78 * power); return Object.assign(s, { vx: Math.sin(yaw) * Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.cos(yaw) * Math.cos(a) * v }); }
  caught(s) { const [x, z] = this.goal, y = s.y - (this.by ??= heightAt(x, z)); return y > 0.62 && y < 1.62 && Math.hypot(s.x - x, s.z - z) < REACH; }
  // Fly a disc on paper. each(s, n) sees every step. Returns how it ended.
  trial(yaw, pitch, power, curve = this.curve, D = DISCS[this.disc], trees = true, each) {
    const s = this.launch(yaw, pitch, power, D); this.by = undefined; for (let n = 0; n < 720; n++) { step(s, D, curve); each?.(s, n); if (this.caught(s)) { s.end = 'in'; break; } if (trees ? (n % 2 === 0 && (s.end = hitAt(s.x, s.y, s.z))) : s.y < heightAt(s.x, s.z)) { s.end ||= 'ground'; break; } } return s;
  }
  // How much power would bring this disc to the basket, the way it points now? Halve the range until it is found.
  wanted(yaw = this.player.camYaw, pitch = this.player.camPitch, curve = this.curve, D = DISCS[this.disc]) {
    const [bx, bz] = this.goal, by = heightAt(bx, bz) + 1.1, P = this.player.pos, far = Math.hypot(bx - P.x, bz - P.z); let lo = 0, hi = 1;
    for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; let over = false; this.trial(yaw, pitch, mid, curve, D, false, s => { if (!over && Math.hypot(s.x - P.x, s.z - P.z) >= far - 0.3 && s.y > by) over = true; }); over ? hi = mid : lo = mid; } return (lo + hi) / 2;
  }
  // The dotted line: where this throw would go. At rest it shows the power you need, and while you throw it shows the power you have.
  aims() {
    const o = this.o3, P = this.player, near = this.far < 20, gap = near ? 0.5 : Math.max(1.4, this.far / 36), show = this.options.line !== false; let n = 0, last = 0, d = 0, px = P.pos.x, pz = P.pos.z; const s = this.trial(P.camYaw, P.camPitch, this.state === 'power' ? this.power : this.need, this.curve, DISCS[this.disc], true, q => { d += Math.hypot(q.x - px, q.z - pz); px = q.x; pz = q.z; if (n < DOTS && d - last > gap && (show || d < 14)) { last = d; o.position.set(q.x, q.y, q.z); o.scale.setScalar(near ? 0.5 : 0.8 + d * 0.022); o.updateMatrix(); this.dots.setMatrixAt(n++, o.matrix); } });
    this.dots.count = n; this.dots.instanceMatrix.needsUpdate = true; this.land.visible = show; this.land.position.set(s.x, Math.max(heightAt(s.x, s.z), s.end === 'in' ? s.y : -99) + 0.06, s.z); this.land.scale.setScalar(clamp(this.far / 30, 0.7, 3)); this.land.material.color.set(s.end === 'in' ? '#f0c43c' : '#dffcf6');
  }
  // "Throw for me": try some discs, angles and curves, keep the one that ends nearest the basket, and throw it with more wobble than your own throws have.
  help() {
    const [bx, bz] = this.goal, P = this.player, to = Math.atan2(bx - P.pos.x, bz - P.pos.z), up = P.camPitch, discs = this.far > 70 ? [0, 1] : this.far > 24 ? [1, 2] : [2]; let best = null, base = Math.atan2(heightAt(bx, bz) + 1.1 - P.pos.y - UP, this.far);
    for (const k of discs) for (const c of this.far > 24 ? [0, 1, -1] : [0]) for (const pitch of [0, 0.09, 0.2]) for (const turn of [0, 0.05, -0.05, 0.12, -0.12, 0.2, -0.2]) { if (this.far < 24 && Math.abs(turn) > 0.06) continue; const a = base + pitch - 0.06, p = this.wanted(to + turn, a, c, DISCS[k]), s = this.trial(to + turn, a, p, c, DISCS[k]), d = s.end === 'in' ? 0 : Math.hypot(s.x - bx, s.z - bz) + Math.abs(turn); if (!best || d < best.d - 0.05) best = { d, k, c, a, yaw: to + turn, p }; if (!d) break; }
    this.choose(best.k, true); this.bend(best.c, true); P.camYaw = P.yaw = best.yaw; P.camPitch = clamp(best.a, -0.6, 0.65); this.need = best.p; const w = this.far < 4 ? 0.2 : 5; this.live(`You throw the ${DISCS[best.k].n.toLowerCase()}.`); this.hurl(best.yaw, best.a, clamp(best.p * (this.far > 40 ? 0.87 : 1) * (1 + (Math.random() - 0.5) * 0.06 * w), 0.04, 1), w);
  }
  word() { return this.throws === 1 ? 'Hole in one' : SCORE(this.throws - this.par); }
  hurl(yaw, pitch, power, wobble) { this.shot = [yaw + (Math.random() - 0.5) * 0.03 * wobble, pitch, power]; this.power = power; this.state = 'throw'; this.swing = 0.24; this.dots.count = 0; this.land.visible = false; this.cards[this.hole] = this.throws + 1; }
  release() {
    this.ball = this.launch(...this.shot); this.state = 'fly'; this.by = undefined; this.t = this.left = 0; this.sliding = false; this.safe = [...this.lie]; this.knocks = 0; this.cam = null; this.sound.swing(1); this.sound.hiss(1500, 1.3, 0.05, 'bandpass', 600); this.pad.rumble(0.2, 0.5, 90);
  }
  travel() {
    const s = this.ball, D = DISCS[this.disc], ox = s.x, oy = s.y, oz = s.z;
    if (this.sliding) { const v = Math.hypot(s.vx, s.vz), k = Math.max(0, v - 11 * H) / (v || 1); s.vx *= k; s.vz *= k; s.x += s.vx * H; s.z += s.vz * H; const r = hitAt(s.x, heightAt(s.x, s.z) + 0.15, s.z); if (r && r !== 'ground') { s.x = ox; s.z = oz; s.vx = s.vz = 0; } s.y = floorAt(s.x, s.y + 0.5, s.z) + 0.03; this.keep(s); if (v < 0.4) this.ended(); return; }
    step(s, D, this.curve); if (this.caught(s)) return this.sunk(); this.keep(s); if (this.t > 14 || Math.hypot(s.x - this.lie[0], s.z - this.lie[1]) > 260) return this.ended('lost');
    const r = hitAt(s.x, s.y, s.z); if (!r) return; if (r === 'water') { this.sound.splash(0.8); return this.ended('water'); }
    const floor = floorAt(s.x, oy + 0.3, s.z); if (r === 'ground' || oy < floor + 0.35) { s.y = Math.max(floor, heightAt(s.x, s.z)) + 0.03; s.vx *= 0.42; s.vz *= 0.42; s.vy = 0; this.sliding = true; this.sound.thunk(); return; }
    // Into a trunk or a wall: it bounces off, mostly back the way it came, and drops.
    s.x = ox; s.y = oy; s.z = oz; const v = Math.hypot(s.vx, s.vz), a = Math.atan2(s.vx, s.vz) + Math.PI + (Math.random() - 0.5) * 2.2, k = Math.min(5, v * 0.22); s.vx = Math.sin(a) * k; s.vz = Math.cos(a) * k; s.vy = Math.min(s.vy, 0) * 0.3; if (!this.knocks++) this.what = r; if (r === 'wall') this.sound.clink(); else this.sound.whack(); if (this.knocks > 8) { s.vx = s.vz = 0; s.y -= 0.1; }
  }
  // Remember the last spot that is in bounds: not on a road, a parking lot, a roof or in water.
  keep(s) { if (!OUT.includes(kindAt(s.x, s.z))) this.safe = [s.x, s.z]; }
  ended(why) {
    const s = this.ball, out = why || OUT.includes(kindAt(s.x, s.z)), [x, z] = out ? this.safe : [s.x, s.z], went = Math.hypot(s.x - this.lie[0], s.z - this.lie[1]), [bx, bz] = this.goal, left = Math.hypot(bx - x, bz - z); if (out) this.cards[this.hole]++;
    this.flag(x, z, this.flags.length + 1); this.spotNext = [x, z]; this.state = 'down'; this.rest = this.player.calm ? 1.9 : 1.6; this.say(`${this.what === 'tree' ? 'It hits a tree. ' : this.what === 'wall' ? 'It bounces off. ' : ''}${out ? `${why === 'water' ? 'In the water' : 'Out of bounds'}. That costs one extra throw. ` : `${feet(went)}. `}${feet(left)} left.`, 4); this.what = null; if (this.throws >= MOST) { this.done = 'picked'; }
  }
  sunk() {
    const [bx, bz] = this.goal, s = this.ball; Object.assign(s, { x: bx, z: bz, y: heightAt(bx, bz) + 0.66 }); this.state = 'down'; this.rest = 1.7; this.done = 'in'; this.what = null; for (let i = 0; i < 4; i++) setTimeout(() => this.sound.clink(), i * 90); this.pad.rumble(0.5, 0.6, 200);
    const d = this.throws - this.par, word = this.word(); setTimeout(() => (d < 0 ? this.sound.triumph() : this.sound.found()), 380); this.card(word); this.say(`In the basket! ${word}. ${many(this.throws, 'throw')}.`, 5);
  }
  next() {
    if (!this.done) { this.state = 'wait'; const [x, z] = this.spotNext; return this.fade(() => { this.stand(x, z); this.tell(); }); }
    const how = this.done; this.done = null; this.state = 'wait'; const last = this.hole === 8; if (how === 'picked') this.cards[this.hole] = MOST; if (last) this.finish(); else this.sheet(`Hole ${this.hole + 1}: ${how === 'picked' ? `ten throws, so you pick up your disc and move on` : `${this.word().toLowerCase()}, with ${many(this.throws, 'throw')}`}.`, 'Next hole');
    this.after = last ? () => this.leave() : () => this.fade(() => this.tee(this.hole + 1)); this.open('golfcard');
  }
  finish() {
    const { d, t } = this.total(), f = this.story.s.f, k = `golf${NAMES[this.set].toLowerCase()}`, was = f[k], first = !f.golfn, record = !was || t < was; f.golfn = (f.golfn || 0) + 1; if (record) f[k] = t; const pay = first ? 40 : record ? 20 : 5; this.story.pay(pay); this.story.show(); this.story.save(); this.sound.triumph();
    this.sheet(`Round finished: ${t} throws, ${versus(d)}. ${was && record ? `That beats your best of ${was}. ` : was ? `Your best is ${was}. ` : ''}You earn ${pay} coins.`, 'Leave the course');
  }

  // ---------- THE SCORECARD ----------
  map() { this.sheet(this.where(), 'Keep playing'); this.open('golfcard'); }
  sheet(words, next) {
    $('golfwords').textContent = words; $('golfnext').textContent = next; $('golfquit').hidden = next === 'Leave the course'; const { t, d } = this.total();
    $('golftable').innerHTML = `<caption class="sr">Scorecard, ${this.set ? 'far' : 'near'} baskets</caption><thead><tr><th scope="col">Hole</th><th scope="col">Feet</th><th scope="col">Par</th><th scope="col">Throws</th><th scope="col">Score</th></tr></thead><tbody>${W.golf.map((h, i) => { const [, , far, par] = h.b[this.set], n = this.cards[i], over = i < this.hole || (this.after !== null && i === this.hole && this.state === 'wait') || (i === this.hole && this.state === 'wait'), q = n - par; return `<tr${i === this.hole ? ' class="now"' : ''}><th scope="row">${i + 1}</th><td>${far}</td><td>${par}</td><td>${n || ''}</td><td>${n && over ? (q ? `${q > 0 ? '+' : '−'}${Math.abs(q)}` : 'Par') : ''}</td></tr>`; }).join('')}</tbody><tfoot><tr><th scope="row">All</th><td></td><td>${W.golf.reduce((a, h) => a + h.b[this.set][3], 0)}</td><td>${t || ''}</td><td>${this.state === 'wait' || this.hole ? versus(this.state === 'wait' ? d : this.total(this.hole).d) : ''}</td></tr></tfoot>`;
    // The course from above, north at the top. The hole you are on is bright.
    const P = this.player.pos, [cx, cz] = this.goal; let m = ''; W.golf.forEach((h, i) => { const on = i === this.hole, [x, z] = h.t; h.b.forEach(([bx, bz], k) => { const main = k === this.set; m += `<path d="M${x} ${z}L${bx} ${bz}" stroke="${on && main ? '#f0d48a' : '#8fc07a'}" stroke-width="${on && main ? 3 : main ? 7 : 4}" stroke-linecap="round" opacity="${main ? 1 : 0.35}"/>`; if (main) m += `<circle cx="${bx}" cy="${bz}" r="4" fill="${on ? '#f0c43c' : '#d9cce8'}" stroke="#1a0a2e"/>`; }); m += `<circle cx="${x}" cy="${z}" r="9" fill="${on ? '#f0d48a' : '#241040'}" stroke="${on ? '#1a0a2e' : '#d9cce8'}"/><text x="${x}" y="${z + 4.5}" text-anchor="middle" font-size="13" font-weight="700" fill="${on ? '#1a0a2e' : '#ffffff'}">${i + 1}</text>`; });
    for (const [x, z] of this.spots) m += `<path d="M${x} ${z}v-12l8 3.5l-8 3.5" fill="#ff9d4a" stroke="#1a0a2e" stroke-width="1"/>`; if (this.state === 'aim') m += `<path d="M0-9L6 7L0 3L-6 7z" transform="translate(${P.x} ${P.z}) rotate(${(Math.PI - this.player.yaw) * 180 / Math.PI})" fill="#ff5a4a" stroke="#fff" stroke-width="1.4"/>`;
    $('golfpic').innerHTML = `<svg viewBox="160 815 425 335" role="img" aria-label="Map of the course, north at the top. Hole ${this.hole + 1} runs ${compass(cx - this.H.t[0], cz - this.H.t[1])} from its tee.${this.spots.length ? ` Flags mark ${many(this.spots.length, 'landing spot')}.` : ''}"><rect x="160" y="815" width="425" height="335" rx="10" fill="#1f4a2c"/>${m}</svg>`;
  }

  // ---------- THE CAMERA, AND BOWERS ----------
  /** Places the camera. Behind his right shoulder to aim, then after the disc. */
  view(dt) {
    const c = this.camera, P = this.player, s = this.ball, v = this.v, calm = P.calm, fly = (this.state === 'fly' || this.state === 'down') && s; P.dist = 4; P.aim = 0;
    if (!fly || calm) {
      // With calm movement on, the camera stays with Bowers and only turns to watch the disc.
      if (fly) { const yaw = Math.atan2(s.x - P.pos.x, s.z - P.pos.z), up = Math.atan2(s.y - P.pos.y - 1.8, Math.hypot(s.x - P.pos.x, s.z - P.pos.z)); P.camYaw += wrapAngle(yaw - P.camYaw) * Math.min(1, dt * 3); P.camPitch += (clamp(up, -0.6, 0.6) - P.camPitch) * Math.min(1, dt * 3); }
      const sy = Math.sin(P.camYaw), cy = Math.cos(P.camYaw), cp = Math.cos(P.camPitch), sp = Math.sin(P.camPitch), over = 0.95 * Math.min(1, 0.3 + c.aspect * 0.5), px = P.pos.x - cy * over, py = P.pos.y + 1.85, pz = P.pos.z + sy * over; let far = 3.9; for (let t = 0.3; t <= 3.9; t += 0.2) { const x = px - sy * cp * t, y = py - sp * t, z = pz - cy * cp * t; if (!openAt(x, y, z) || hitAt(x, y, z)) { far = Math.max(0.4, t - 0.3); break; } }
      c.position.set(px - sy * cp * far, Math.max(py - sp * far, heightAt(px - sy * cp * far, pz - cy * cp * far) + 0.4), pz - cy * cp * far); c.rotation.set(P.camPitch, P.camYaw + Math.PI, 0, 'YXZ'); this.cam = null;
    } else {
      const hs = Math.hypot(s.vx, s.vz); if (!this.cam) { this.cam = c.position.clone(); this.look = new V3(s.x, s.y, s.z); } if (hs > 2 && !this.knocks) this.dir.set(s.vx / hs, 0, s.vz / hs); const k = this.state === 'down' ? 5.2 : 5.6; v.set(s.x - this.dir.x * k, s.y + 1.9, s.z - this.dir.z * k); v.y = Math.max(v.y, heightAt(v.x, v.z) + 1.3);
      this.cam.lerp(v, 1 - Math.exp(-dt * (this.t < 0.5 ? 3.5 : 7))); this.cam.y = Math.max(this.cam.y, heightAt(this.cam.x, this.cam.z) + 0.6); this.look.lerp(v.set(s.x, s.y + 0.3, s.z), 1 - Math.exp(-dt * 12)); c.position.copy(this.cam); c.lookAt(this.look);
    }
    const fov = widen(58, c.aspect); if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  pose() { const s = this.state; return { aiming: false, draw: 0, hasArrow: false, pitch: 0, sword: true, swing: s === 'power' ? 0.1 + 0.14 * this.power : this.swing, cut: 1, ahead: 1, side: 0 }; }
  /** After Bowers has moved: the disc goes in his hand, or to where it has flown. */
  hold() {
    const h = this.hero, m = this.frisbee, s = this.ball; h.sword.visible = false; h.hipSword.visible = true;
    if ((this.state === 'fly' || this.state === 'down') && s) { const hs = Math.hypot(s.vx, s.vz); m.position.set(s.x, s.y, s.z); m.rotation.set(0, this.player.calm ? 0 : this.t * 22, 0); if (!this.sliding && this.state === 'fly') m.rotation.set(-this.curve * (s.vz / (hs || 1)) * 0.3, 0, this.curve * (s.vx / (hs || 1)) * 0.3); m.scale.setScalar(1.35); }
    else { h.blade(0.1, this.v); m.position.copy(this.v); m.rotation.set(0.15, this.player.yaw, 0.1); m.scale.setScalar(1); } this.beam.visible = this.state !== 'down'; this.spot.visible = this.state !== 'wait';
  }
}
