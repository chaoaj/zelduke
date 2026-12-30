// Touch controls: a stick wherever your left thumb lands, look by dragging anywhere else, and buttons on the right.
// They feed the same Input object as the keyboard and mouse, so the rest of the game doesn't know the difference.
import { clamp } from './util.js';

const $ = id => document.getElementById(id);
export const PHONE = matchMedia('(hover: none) and (pointer: coarse)').matches;

const STICK = 52;          // how far the stick travels, in CSS pixels
const RUN = 1.35;          // push this many times past the ring to run
const LOOK = 2.1;          // a drag turns the view this much more than the same mouse movement

export class Touch {
  constructor(input) {
    this.input = input; this.fingers = new Map(); this.stick = null;
    const layer = $('touch');
    // The first touch anywhere turns these controls on, and real mouse movement turns them off again.
    addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') this.use(true); }, true);
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !PHONE && (e.movementX || e.movementY)) this.use(false); }, true);
    if (PHONE) this.use(true);

    layer.addEventListener('pointerdown', e => {
      if (!input.active || e.pointerType === 'mouse') return;
      e.preventDefault(); layer.setPointerCapture(e.pointerId);
      const left = e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.32;
      if (left && !this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.fingers.set(e.pointerId, { role: 'stick' }); this.steer(e); }
      else this.fingers.set(e.pointerId, { role: 'look', x: e.clientX, y: e.clientY });
    });
    const move = e => {
      const f = this.fingers.get(e.pointerId); if (!f) return;
      if (f.role === 'stick') return this.steer(e);
      input.dx += (e.clientX - f.x) * LOOK; input.dy += (e.clientY - f.y) * LOOK; f.x = e.clientX; f.y = e.clientY;
    };
    const end = e => { const f = this.fingers.get(e.pointerId); if (!f) return; this.fingers.delete(e.pointerId); if (f.role === 'stick') this.letGo(); if (f.key) this.lift(f); };
    for (const el of [layer, ...document.querySelectorAll('[data-key]')]) { el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('contextmenu', e => e.preventDefault()); }

    // Buttons. A held button can be dragged to look around, so you can glide and steer with one thumb.
    document.querySelectorAll('[data-key]').forEach(b => {
      const key = b.dataset.key;
      b.addEventListener('pointerdown', e => {
        if (!input.active) return; e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down');
        this.fingers.set(e.pointerId, { role: 'button', key, b, x: e.clientX, y: e.clientY }); input.held.add(key); input.pressed.add(key);
      });
      // A click with no pointer comes from a screen reader, a switch or a keyboard.
      b.addEventListener('click', e => { if (e.detail || !input.active) return; input.held.add(key); input.pressed.add(key); setTimeout(() => input.held.delete(key)); });
    });
    $('mapbtn').addEventListener('click', () => { if (input.active) input.pressed.add('map'); });
    $('pausebtn').addEventListener('click', () => { if (input.active) input.pressed.add('pause'); });
  }
  use(on) { if (this.input.touch === on) return; this.input.touch = on; document.body.classList.toggle('touch', on); if (!on) this.reset(); }

  steer(e) {
    const s = this.stick, dx = e.clientX - s.x, dy = e.clientY - s.y, d = Math.hypot(dx, dy), k = clamp(d / STICK), run = d > STICK * RUN, base = $('stick');
    this.input.mx = d > 7 ? dx / d * k : 0; this.input.my = d > 7 ? -dy / d * k : 0; this.input.held[run ? 'add' : 'delete']('sprint');
    base.classList.add('on'); base.classList.toggle('run', run); base.style.transform = `translate(${s.x}px,${s.y}px)`; $('nub').style.transform = `translate(${dx * Math.min(1, STICK * RUN / (d || 1))}px,${dy * Math.min(1, STICK * RUN / (d || 1))}px)`;
  }
  letGo() { this.stick = null; this.input.mx = this.input.my = 0; this.input.held.delete('sprint'); const b = $('stick'); b.classList.remove('on', 'run'); b.style.transform = ''; $('nub').style.transform = ''; }
  lift(f) { f.b.classList.remove('down'); if (this.input.held.delete(f.key)) this.input.released.add(f.key); }
  reset() { this.fingers.clear(); this.letGo(); document.querySelectorAll('[data-key].down').forEach(b => b.classList.remove('down')); }
}
