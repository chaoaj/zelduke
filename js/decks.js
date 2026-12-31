// Parking decks you can walk through: floors, one ramp up the middle, columns, painted stalls, lights and a few parked cars.
// Where the floors and ways in are comes from DECKS in tools/massing.py. js/world.js uses the same numbers to decide where you can walk.
import * as THREE from 'three';
import { later } from './regions.js';
import { toon } from './materials.js';
import { W, heightAt, deckAt } from './world.js';
import { mergeGeometries } from './merge.js';

const SLAB = 0.32, SILL = 1.05, LIP = 0.5;
// band: the walls between the openings. rib: thin bars across the openings. post: columns on the outside. every: metres between those columns. window: what fills an opening (see fill).
const LOOKS = {
  grace: { band: '#a3937f', post: '#998a76', every: 9, bars: '#25272a', rail: '#25272a', trim: '#b8a994' },
  brick: { band: '#8d4a3a', post: '#ddd8cc', every: 8.6, trim: '#ddd8cc' },
  arches: { band: '#dcd3bf', post: '#d3c9b3', every: 6.4, trim: '#eae3d3', arch: true },
  grey: { band: '#b9b8b2', post: '#a9a8a2', every: 8.6, trim: '#c9c8c2' },
  punched: { band: '#8d4a3a', post: '#8d4a3a', every: 3.6, trim: '#dcd3bf', wide: 1.7, ends: '#dcd3bf' },
};
const FLOOR = '#a3a29d', RAMP = '#94938e', UNDER = '#bdbbb4', PILLAR = '#cfcdc6', LINE = '#f0ede2', KERB = '#d8b13a', TYRE = '#1f2123', GLASS = '#26333c';
const PAINTS = ['#7d1f22', '#d9d9d5', '#2a4a6e', '#3b3d40', '#8f9497', '#4a2480'];

export function makeDecks({ paint, box, cyl }) {
  const group = new THREE.Group(), mat = toon({ vertexColors: true }, {
    fColor: 'diffuseColor.rgb*=.92+.14*vnoise(vW.xz*1.3+vW.y)*step(diffuseColor.r,.98);',
    fLight: 'if(diffuseColor.r>.97&&diffuseColor.b<.85) outgoingLight=vec3(1.9,1.8,1.45); else outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.78)*lit1*.30;',
    fPars: 'varying float lit1;', vPars: 'attribute float aIn; varying float lit1;', vPos: 'lit1=aIn;' });
  for (const b of W.buildings) if (b.k) later(b.n || b.o || 'a deck', b.x, b.z, Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2, () => {
    const K = b.k, L = LOOKS[K.style], g = [], inner = [], P = b.p, roof = K.y + (K.n - 1) * K.h, yaw = Math.atan2(-K.u[1], K.u[0]);
    const local = q => { const dx = q[0] - K.c[0], dz = q[1] - K.c[1]; return [dx * K.u[0] + dz * K.u[1], -dx * K.u[1] + dz * K.u[0]]; }, flat = P.map(local);      // a: along the deck. s: across it. Everything here is drawn in those directions, then turned.
    // ---------- FLOORS ----------
    const plate = (y, open) => {
      const s = new THREE.Shape(flat.map(q => new THREE.Vector2(q[0], q[1]))); if (open) s.holes.push(new THREE.Path([[-K.r, -K.w], [-K.r, K.w], [K.r, K.w], [K.r, -K.w]].map(q => new THREE.Vector2(...q))));
      const top = new THREE.ShapeGeometry(s).rotateX(Math.PI / 2).translate(0, y, 0), n = top.attributes.normal, x = top.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); inner.push(paint(top, FLOOR));
      if (open) inner.push(paint(new THREE.ShapeGeometry(s).rotateX(Math.PI / 2).translate(0, y - SLAB, 0), UNDER));
    };
    const slope = (y0, y1) => {      // one ramp, from a = -r up to a = r
      const e = Math.atan2(y1 - y0, 2 * K.r), l = Math.hypot(y1 - y0, 2 * K.r), r = box(l, SLAB, 2 * K.w, 0, -SLAB / 2, 0, RAMP); inner.push(r.rotateZ(e).translate(0, (y0 + y1) / 2, 0));
      for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) inner.push(box(1.5, 0.012, 0.13, 0, 0.006, 0, LINE).rotateY(s * 0.7).translate(i * K.r / 3 + 0, 0, s * 0.42).rotateZ(e).translate(0, (y0 + y1) / 2, 0));      // arrows that point uphill
    };
    for (let i = 0; i < K.n; i++) {
      const y = K.y + i * K.h; plate(y, i > 0); if (i < K.n - 1) slope(y, y + K.h); const top = i === K.n - 1;
      if (i) for (const e of [-1, 1]) { inner.push(box(2 * K.r, SLAB, 0.14, 0, y - SLAB / 2, e * (K.w + 0.02), UNDER)); }
      // Low walls beside the ramps, and across the end that has no ramp.
      for (const s of [-1, 1]) inner.push(box(2 * K.r, 0.85, 0.16, 0, y + 0.42, s * (K.w + 0.1), PILLAR), box(2 * K.r, 0.07, 0.17, 0, y + 0.87, s * (K.w + 0.1), KERB));
      if (!i) inner.push(box(0.16, 0.95, 2 * K.w, K.r, y + 0.47, 0, PILLAR), box(0.17, 0.07, 2 * K.w, K.r, y + 0.95, 0, KERB)); if (top) inner.push(box(0.16, 0.95, 2 * K.w, -K.r, y + 0.47, 0, PILLAR), box(0.17, 0.07, 2 * K.w, -K.r, y + 0.95, 0, KERB));
      if (!top) { for (const [a, s] of K.posts) inner.push(box(0.42, K.h - SLAB, 0.42, a, y + (K.h - SLAB) / 2, s, PILLAR)); for (const s of [-1, 1]) { const at = s * (K.w + K.hz - 2.5) / 2; inner.push(box(2 * K.hx - 3, 0.42, 0.3, 0, y + K.h - SLAB - 0.2, s * (K.w + 0.3), UNDER)); for (let a = -K.hx + 4; a < K.hx - 3; a += 7.4) inner.push(box(1.25, 0.07, 0.2, a, y + K.h - SLAB - 0.05, at, '#fffbd8')); } }
      for (const s of [-1, 1]) for (let a = -K.hx + 2.6; a < K.hx - 2; a += 2.75) if (inside(flat, a, s * (K.hz - 5.2)) && inside(flat, a, s * (K.hz - 0.8))) inner.push(box(0.1, 0.012, 4.6, a, y + 0.006, s * (K.hz - 3), LINE));      // stalls
    }
    for (const [a, s, lv, c] of K.cars) car(a, K.y + lv * K.h, s, PAINTS[c]);
    // ---------- OUTSIDE WALLS ----------
    for (let e = 0; e < P.length; e++) {
      const p = P[e], q = P[(e + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1) continue; const [a0, s0] = flat[e], [a1, s1] = flat[(e + 1) % P.length], turn = Math.atan2(-(s1 - s0), a1 - a0), nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l;
      const put = (t0, t1, y0, y1, z0, z1, c, to = g) => { if (t1 - t0 > 0.02 && y1 - y0 > 0.02) to.push(box(t1 - t0, y1 - y0, z1 - z0, (t0 + t1) / 2, (y0 + y1) / 2, -(z0 + z1) / 2, c).rotateY(turn).translate(a0, 0, s0)); };      // t: along this wall. z: outwards
      const land = t => heightAt(p[0] + (q[0] - p[0]) * t / l + nx * 1.3, p[1] + (q[1] - p[1]) * t / l + nz * 1.3), bays = Math.max(1, Math.round(l / L.every)), bay = l / bays, doors = K.in.filter(d => d[0] === e);
      const except = (lv, t0, t1, f) => { let from = t0; for (const [, t, w, k] of [...doors].sort((m, n) => m[1] - n[1])) if (k === lv) { const d0 = t - w / 2, d1 = t + w / 2; if (d1 <= from || d0 >= t1) continue; f(from, Math.max(from, d0)); from = Math.min(t1, d1); } f(from, t1); };
      put(0, l, b.b - 0.4, K.y - LIP, -0.28, 0.02, L.band);
      for (let i = 0; i < K.n; i++) {
        const y = K.y + i * K.h, last = i === K.n - 1, tone = L.ends && (i === K.n - 1 || !i) ? L.ends : L.band;
        put(0, l, y - LIP, y - 0.004, -0.3, 0.06, tone); if (L.trim) put(0, l, y - LIP - 0.06, y - LIP + 0.04, 0.02, 0.12, L.trim);
        if (last && L.rail) { except(i, 0, l, (t0, t1) => { put(t0, t1, y, y + 0.55, -0.3, 0.06, tone); for (const h of [0.75, 1.02]) put(t0, t1, y + h - 0.025, y + h + 0.025, -0.14, -0.09, L.rail); for (let t = t0 + 0.3; t < t1; t += 2.2) put(t, t + 0.05, y + 0.5, y + 1.02, -0.14, -0.09, L.rail); }); continue; }
        except(i, 0, l, (t0, t1) => { put(t0, t1, y - 0.004, y + SILL, -0.3, 0.06, tone); put(t0, t1, y + SILL - 0.04, y + SILL + 0.06, -0.34, 0.11, L.trim); }); if (last) continue;
        for (let k = 0; k < bays; k++) {
          const t0 = k * bay, t1 = t0 + bay, up = y + K.h - LIP, open = (a, c) => !doors.some(([, t, w, lv]) => lv === i && t + w / 2 > a && t - w / 2 < c), g0 = Math.max(land(t0 + bay * 0.25), land(t0 + bay * 0.75)); if (!open(t0 + 0.2, t1 - 0.2)) continue;
          if (g0 > y + SILL + 0.1) put(t0, t1, y + SILL, Math.min(up, g0 + 0.25), -0.28, 0, L.band);      // below the ground outside: a solid wall
          if (L.bars) { for (let t = t0 + 0.6; t < t1 - 0.3; t += 0.62) put(t - 0.03, t + 0.03, y + SILL, up, -0.12, -0.06, L.bars); }
          if (L.wide) { const half = (bay - L.wide) / 2; put(t0, t0 + half, y + SILL, up, -0.28, 0.04, tone); put(t1 - half, t1, y + SILL, up, -0.28, 0.04, tone); }
          if (L.arch && i === K.n - 2) { const w = bay - 0.7, h = up - y - SILL, s = new THREE.Shape(), R = Math.min(h * 0.8, w / 2); s.moveTo(-w / 2, h); s.lineTo(-w / 2, h - R); for (let m = 0; m <= 12; m++) s.lineTo(-Math.cos(m / 12 * Math.PI) * w / 2, h - R + Math.sin(m / 12 * Math.PI) * (R - 0.12)); s.lineTo(w / 2, h); g.push(paint(new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }), L.band).translate(t0 + bay / 2, y + SILL, -0.0).rotateY(turn).translate(a0, 0, s0)); }
        }
      }
      if (!L.wide) for (let k = 0; k <= bays; k++) { const t = Math.min(Math.max(k * bay, 0.3), l - 0.3), clash = doors.find(d => Math.abs(d[1] - t) < d[2] / 2 + 0.3), lv = clash ? clash[3] : -1; for (let i = 0; i < K.n - 1; i++) if (i !== lv) put(t - 0.32, t + 0.32, K.y + i * K.h - LIP, K.y + (i + 1) * K.h - LIP, -0.34, L.arch ? 0.1 : 0.03, L.post); }
      for (const [, t, w, lv] of doors) {      // each way in: yellow posts, a height bar, and a board that says what it is
        const y = K.y + lv * K.h; for (const d of [-1, 1]) { put(t + d * (w / 2 + 0.18) - 0.18, t + d * (w / 2 + 0.18) + 0.18, y - 0.4, lv < K.n - 1 ? y + K.h - LIP : y + SILL, -0.36, 0.2, L.trim); put(t + d * (w / 2 + 0.18) - 0.2, t + d * (w / 2 + 0.18) + 0.2, y, y + 0.9, -0.38, 0.22, KERB); } put(t - w / 2, t + w / 2, y - 0.5, y, -0.3, 0.3, FLOOR);
        if (lv < K.n - 1) { put(t - w / 2, t + w / 2, y + 2.28, y + 2.4, 0.3, 0.42, KERB); for (let m = 0; m < 6; m++) put(t - w / 2 + (m + 0.25) * w / 6, t - w / 2 + (m + 0.6) * w / 6, y + 2.275, y + 2.405, 0.295, 0.425, TYRE); }
      }
    }
    for (const [list, within] of [[g, 0], [inner, 1]]) { const m = mergeGeometries(list), n = m.attributes.position, a = new Float32Array(n.count); if (within) for (let i = 0; i < n.count; i++) a[i] = n.getY(i) < roof - 0.1 ? 1 : 0; m.setAttribute('aIn', new THREE.BufferAttribute(a, 1)); m.rotateY(yaw).translate(K.c[0], 0, K.c[1]); const o = new THREE.Mesh(m, mat); o.castShadow = o.receiveShadow = true; if (within) o.userData.reach = 260; group.add(o); }

    function car(a, y, s, c) {
      const f = Math.sign(s), at = (w, h, d, x, u, z, k) => inner.push(box(w, h, d, a + x, y + u, s + z * f, k)); at(1.72, 0.52, 4.3, 0, 0.62, 0, c); at(1.6, 0.16, 3.9, 0, 0.92, 0, c); at(1.42, 0.5, 2.1, 0, 1.2, 0.1, GLASS); at(1.36, 0.06, 1.7, 0, 1.47, 0.1, c);
      for (const x of [-0.8, 0.8]) for (const z of [-1.35, 1.35]) inner.push(cyl(0.33, 0.33, 0.2, 0, 0, 0, TYRE, 12).rotateZ(Math.PI / 2).translate(a + x, y + 0.33, s + z)); for (const x of [-0.6, 0.6]) { at(0.34, 0.14, 0.05, x, 0.72, -2.16, '#c33a2e'); at(0.34, 0.14, 0.05, x, 0.72, 2.16, '#e9e7de'); }
    }
  }, group);
  return group;
}
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
