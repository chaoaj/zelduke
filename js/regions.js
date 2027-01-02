// Builds the close-up detail of campus one place at a time, and takes it down again. Far away you only see the land, the trees and plain buildings.
//   later(name, x, z, r, make)   a maker calls this instead of building: r is how far the place reaches from (x, z), in metres
//   soon(name, x, z, r, load)    a neighborhood whose files are downloaded first. load() gets them, and then calls later() for each house
//   regions.update(x, z)         every frame: build the next place that is due, or take one down that is far behind
//   regions.fill(x, z, near)     build everything near a spot at once, a little per frame
// The region of campus you stand in is always built in full. Its neighbours are built as you come near them, nearest first.
import * as THREE from 'three';
import { W, hush, sectionAt } from './world.js';
import { hideFar, sortNear, taken, takeJobs, giveJobs } from './far.js';
import { cutShrubs, growShrubs, takeShrubs } from './shrubs.js';

const places = [], hoods = [], stands = new Map(), uses = new Map(), root = new THREE.Group(); root.name = 'places';
let reach = 240, keep = 110, most = 1100, now = null, wait = 0, scan = 0, at = [1e9, 0], due = [];

/** A place to build when someone comes near. make returns a group. Or give it the group and list of shrubs that make adds to, and what it added is taken from them. */
export function later(name, x, z, r, make, group, shrubs) { places.push({ name, x, z, r, make, group, shrubs, on: null, ran: false }); }
/** A group of places that has to be downloaded first. load is called once, when someone comes near. */
export function soon(name, x, z, r, load) { hoods.push({ name, x, z, r, load, on: 0 }); }
// Ask a little earlier than the houses are due, so that they are there in time. If the download fails, try again after a while.
const ask = (x, z, near = reach + 150) => { for (const h of hoods) if (!h.on && far(h, x, z) < near) { h.on = 1; h.load().then(() => { h.on = 2; at = [1e9, 0]; }, e => { console.warn(`${h.name} did not load.`, e); h.lost = true; setTimeout(() => { h.on = 0; }, 20000); }); } };
const coming = (x, z, near) => hoods.filter(h => h.on < 2 && !h.lost && far(h, x, z) < near).length;
/** Plain buildings to show while a place is not built: swap(true) when its detail is there, swap(false) when it is gone. */
export function standIn(name, swap) { stands.has(name) ? stands.get(name).push(swap) : stands.set(name, [swap]); }
// Several files can add to one hall. Its plain look goes when the first is built, and comes back when the last is gone.
const stand = (p, v) => { if (stands.has(p.name) && (v || !places.some(o => o.on && o !== p && o.name === p.name))) for (const f of stands.get(p.name)) f(v); };

function build(p) {
  const jobs = taken(), rounds = W.round.length, g0 = p.group?.children.length, s0 = p.shrubs?.length; hush.on = p.ran; let out = p.make(); hush.on = false; if (p.ran) W.round.length = rounds; p.ran = true;      // what is solid stays solid, so it is only noted once
  if (p.group) { const made = p.group.children.slice(g0); out = new THREE.Group(); for (const m of made) out.add(m); } out ||= new THREE.Group(); out.name ||= p.name;
  const bushes = takeShrubs(); if (p.shrubs) bushes.push(...p.shrubs.splice(s0)); root.add(out); out.updateMatrixWorld(true); out.traverse(m => { if (!m.isMesh) return; for (const k of [m.material].flat()) uses.set(k, (uses.get(k) || 0) + 1); });
  hideFar(out, most); p.on = out; p.jobs = takeJobs(jobs); p.bushes = growShrubs(bushes); stand(p, true);
}
function clear(p) {
  if (!p.on) return; stand(p, false); p.on.removeFromParent();
  p.on.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); m.dispose?.(); for (const k of [m.material].flat()) { const n = uses.get(k) - 1; uses.set(k, n); if (!n) { uses.delete(k); if (k.map?.isCanvasTexture) k.map.dispose(); } } }); giveJobs(p.jobs); cutShrubs(p.bushes); p.on = p.jobs = p.bushes = null;
}
const far = (p, x, z) => Math.max(0, Math.hypot(p.x - x, p.z - z) - p.r), home = p => p.s === undefined ? p.s = sectionAt(p.x, p.z) : p.s;

export const regions = {
  root, places, hoods,
  /** phone: shorter reach. all: never take anything down. */
  set({ phone, all } = {}) { if (phone) { reach = 130; keep = 70; most = 650; } if (all) reach = keep = 1e6; },
  get built() { return places.filter(p => p.on).length; }, get region() { return now; },
  wanted(p, x, z) { return far(p, x, z) < reach || (now && home(p) === now); },
  look(x, z) { now = sectionAt(x, z); at = [x, z]; ask(x, z); due = places.filter(p => !p.on && this.wanted(p, x, z)).sort((a, b) => far(a, x, z) - far(b, x, z)); },
  /** One step of work. Returns true when a place was built or taken down. */
  update(x, z, camera, rush) {
    if (Math.hypot(x - at[0], z - at[1]) > 12 || --scan < 0) { scan = 90; this.look(x, z); const old = places.find(p => p.on && !this.wanted(p, x, z) && far(p, x, z) > reach + keep); if (old && !rush) { clear(old); scan = 4; return true; } }
    if (!due.length || (!rush && --wait > 0)) return false; const t = performance.now(), p = due.shift(); if (p.on) return false; build(p); if (camera && !rush) sortNear(camera, true); p.ms = performance.now() - t; wait = Math.min(24, Math.ceil(p.ms / 3)); return true;      // a slow one is followed by a rest, so walking stays smooth
  },
  /** Is everything within near metres built? */
  ready(x, z, near) { return !places.some(p => !p.on && far(p, x, z) < near) && !coming(x, z, near); },
  /** Build for up to ms, nearest first. Returns how many places within near metres are still to come. */
  work(x, z, near, ms) { this.look(x, z); const t = performance.now(); let left = places.filter(p => !p.on && far(p, x, z) < near).sort((a, b) => far(a, x, z) - far(b, x, z)); while (left.length && performance.now() - t < ms) build(left.shift()); at = [1e9, 0]; return left.length + coming(x, z, near); },
  async fill(x, z, near, tick = () => {}) { const all = this.count(x, z, near); for (let n = 1; n;) { n = this.work(x, z, near, 40); tick(all ? 1 - n / all : 1); await new Promise(r => setTimeout(r, n && !this.places.some(p => !p.on && far(p, x, z) < near) ? 15 : 0)); } },
  count(x, z, near) { ask(x, z); return places.filter(p => !p.on && far(p, x, z) < near).length + coming(x, z, near); },
  /** Take everything down, to leave room for the inside of a building. */
  clear() { for (const p of places) clear(p); at = [1e9, 0]; due = []; },
};
