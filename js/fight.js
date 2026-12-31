// Puts the bow, the sword and the practice yard together: the arrow count, the sounds, the messages and the aiming marks on screen.
import * as THREE from 'three';
import { Archery } from './aim.js';
import { Sword } from './sword.js';
import { Yard, ringName } from './yard.js';
import { feet, here } from './world.js';
import { clamp } from './util.js';

export const QUIVER = 12;                                     // arrows to start with, and the most he can carry
const $ = id => document.getElementById(id), ARROW = '<svg viewBox="0 0 10 34"><path d="M5 9v23" stroke="#f7f2e8" stroke-width="2"/><path d="M1 10L5 1l4 9z" fill="#5ee0c8"/><path d="M5 26l-4 6M5 26l4 6" stroke="#ff9585" stroke-width="2"/></svg>';

export class Fight {
  constructor(scene, player, camera, hero, sound, pad, say) {
    Object.assign(this, { player, camera, hero, sound, pad, say, arrows: QUIVER, cap: QUIVER }); const v = this.v = new THREE.Vector3(), yard = this.yard = new Yard(scene);
    this.bow = new Archery(scene, player, camera, yard.targets, {
      raise: () => { if (this.sword.out) this.sword.away(); }, canDraw: () => { if (this.arrows > 0) return true; say('Your quiver is empty. Pick up the arrows you shot, or refill at the rack in the practice yard.', 5); return false; },
      draw: () => sound.draw(), away: () => say('You put the bow away.', 2), lock: () => sound.lock(), nothing: () => say('Nothing to lock on to in that direction.', 2),
      shot: p => { this.count(this.arrows - 1); sound.shoot(p); pad.rumble(0.25, 0.6, 90); },
      picked: () => { this.count(this.arrows + 1); sound.pick(); say(`Arrow recovered. You have ${this.arrows}.`, 2.5); },
      landed: (r, p, far) => {
        if (r.hit === 'water') return say('Your arrow is lost in the water.', 3); if (r.hit === 'away') return say('Your arrow is lost.', 3); sound.thunk();
        if (r.target?.kind === 'butt') { if (r.ring < 0) say('You hit the back of the target.', 3); else { if (!r.ring) sound.bell(); say(r.ring ? `${ringName(r.ring)}, from ${feet(far)}.` : `Bullseye, from ${feet(far)}!`, 3); } }
        else if (r.target?.kind === 'foe') { if (r.target.tell) say(r.target.tell, 2); } else if (r.target) say(r.target.down ? 'Your arrow knocks the dummy flat!' : 'Your arrow hits the dummy.', 2.5);
      },
    });
    this.sword = new Sword(scene, player, hero, yard.targets, {
      out: () => sound.unsheathe(), away: () => { sound.sheathe(); say('You put the sword away.', 2); }, swing: k => sound.swing(k), scrape: hit => { if (hit === 'wall') sound.clink(); else if (hit === 'tree') sound.thunk(); pad.rumble(0.3, 0.3, 60); },
      hit: (t, flat) => { if (t.kind === 'foe') { pad.rumble(0.6, 0.3, 110); if (!player.calm) player.shake = Math.max(player.shake, 0.2); return; } sound.whack(); pad.rumble(0.6, 0.3, 110); if (!player.calm) player.shake = Math.max(player.shake, 0.2); say(flat ? 'You knock the dummy flat! It will get back up.' : 'You hit the dummy.', 2.5); },
    });
    this.count(QUIVER);
  }
  count(n) {
    this.arrows = clamp(n, 0, this.cap); this.hero.setQuiver(this.arrows); $('arrows').textContent = this.arrows; $('arrowword').textContent = this.arrows === 1 ? 'arrow' : 'arrows';
    if ($('quiver').children.length !== this.cap) $('quiver').innerHTML = ARROW.repeat(this.cap); [...$('quiver').children].forEach((e, i) => e.classList.toggle('spent', i >= this.arrows));
  }
  // How many arrows he can carry. A bigger quiver is for sale at the market.
  setCap(n) { if (n === this.cap) return; this.cap = n; this.count(Math.min(this.arrows, n)); }
  // Take back every arrow that is stuck or in the air, before going through a door.
  sweep() { const b = this.bow, n = b.stuck.length + b.flying.length; for (const s of [...b.stuck, ...b.flying]) b.keep(s.mesh); b.stuck.length = b.flying.length = 0; if (n) this.count(this.arrows + n); }
  // Both weapons down, for travelling and the title screen.
  rest() { this.bow.lower(); this.sword.away(); }

  update(dt, input) {
    const p = this.player, free = !p.gliding && !p.swimming && !p.still, was = p.aiming; this.bow.update(dt, input, free); this.sword.update(dt, input, free && !p.aiming && !was); this.yard.update(dt);
    const y = this.yard.at; if (!here.room && this.arrows < this.cap && Math.hypot(y.x - p.pos.x, y.z - p.pos.z) < 2.6) { this.count(this.cap); this.sound.pick(); this.say(`You fill your quiver at the rack. ${this.cap} arrows.`, 3); }
  }
  // What the ranger needs to know to hold and swing them.
  pose(p) { const v = p.vel, m = Math.hypot(v.x, v.z), s = Math.sin(p.yaw), c = Math.cos(p.yaw), go = m > 0.3 && (p.aiming || p.strike); return { aiming: p.aiming, draw: this.bow.draw, hasArrow: this.arrows > 0, pitch: p.camPitch, sword: this.sword.out, swing: this.sword.swing, cut: this.sword.cut, ahead: go ? (v.x * s + v.z * c) / m : 1, side: go ? (v.x * c - v.z * s) / m : 0 }; }
  hint(input) {
    if (!this.player.aiming) return ''; const lock = this.bow.lock;
    if (input.pad) return lock ? 'Hold RT, let go to shoot. RB: next target. D-pad left: put away' : 'RB: lock on. Hold RT, let go to shoot. D-pad left: put away';
    return lock ? 'Hold left button or E, let go to shoot. Q: next target. X: put away' : 'Q: lock on. Hold left button or E, let go to shoot. X: put away';
  }
  // The ring in the middle of the screen, and the box and label around a target.
  marks(input) {
    const p = this.player, on = p.aiming, bow = this.bow, t = bow.target, mark = $('mark'), cam = this.camera; $('reticle').toggleAttribute('hidden', !on);
    if (on) { $('power').style.strokeDasharray = `${bow.draw * 100} 100`; $('ring').setAttribute('r', 26 - bow.draw * 10); }
    if (!on || !t) { mark.hidden = true; this.told = null; return; }
    const v = this.v.copy(t.pos).project(cam), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; mark.hidden = !(v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02); if (mark.hidden) return;
    const size = clamp((t.size + 0.35) * 2 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(t.pos)) * innerHeight, 54, innerHeight * 0.5); mark.style.transform = `translate(${x}px,${y}px)`; mark.style.setProperty('--s', `${size}px`);
    const over = bow.onTarget(), clear = bow.verdict === 'clear', locked = bow.lock === t; mark.className = `${!over ? '' : clear ? 'clear' : 'blocked'}${locked ? ' locked' : ''}`;
    const far = feet(Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z)), state = !over ? (input.touch ? 'Lock on to aim' : input.pad ? 'RB locks on' : 'Q locks on') : clear ? 'Clear shot' : bow.verdict === 'far' ? 'Too far' : 'No clear shot', text = `${t.name}, ${far}. ${state}${locked ? ', locked on' : ''}`;
    if (this.text !== text) { $('marktext').textContent = this.text = text; this.wide = $('marktext').offsetWidth; } const edge = this.wide / 2 + 10; $('marktext').style.marginLeft = `${innerWidth > edge * 2 ? clamp(x, edge, innerWidth - edge) - x : 0}px`;      // keep the label on screen
    const said = `${t.name}|${state}|${locked}`; if (locked && this.told !== said) { this.told = said; $('live').textContent = `Locked on. ${t.name}, ${far}. ${state}.`; }
  }
}
