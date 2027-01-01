// The Lake Area's halls up close: Hartman Hall, Showker, Eagle, Shorts, Sonner, Lakeview, the Tree Houses and Greek Row. They follow aerial photos, Google
// Street View and JMU's own photos. The blocks come from tools/massing.py, by way of data/world.json. Each block has a style, x, and every wall is dressed by it.
import * as THREE from 'three';
import { later } from './regions.js';
const round1 = all => { const x0 = Math.min(...all.map(b => b.x0)), x1 = Math.max(...all.map(b => b.x1)), z0 = Math.min(...all.map(b => b.z0)), z1 = Math.max(...all.map(b => b.z1)); return [(x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2]; };
import { W, heightAt, within } from './world.js';
import { mergeGeometries } from './merge.js';
import { Sheet } from './quad.js';
import { stoneWork, GLASS, BRICK, WARM } from './shapes.js';
import { board } from './tunnel.js';
import { rng } from './util.js';

const WHITE = '#e6e3da', STUCCO = '#e2ddd0', LIME = '#d8d1be', LIME2 = '#c9c1ac', TANBAND = '#c4b292', STEEL = '#7f868c', PALESTEEL = '#c3c9cb', GREEN = '#a9b9a6', DARK = '#2b2e31', SPANDREL = '#55585b', BLIND = '#d9d5c8', BRONZE = '#4d443d', LAMP = '#fff1cc', PAVER = '#96604c', SLATE = '#6a6e74', EDGE = '#d9d6cc';

// One wall of a block, seen from outside: x runs to the right, y up from the hall's floor, z outwards.
export class Walls extends Sheet {
  constructor(y) { super(); this.y = y; }
  at(x, y, z) { const p = super.at(x, y, z); p[1] += this.y; return p; }
  wall(P, i) {
    const n = P.length, q = k => P[(k + n) % n], a = q(i), d = q(i + 1), l = Math.hypot(d[0] - a[0], d[1] - a[1]), u = [(d[0] - a[0]) / l, (d[1] - a[1]) / l], bend = k => { const [o, p, r] = [q(k - 1), q(k), q(k + 1)]; return (p[0] - o[0]) * (r[1] - p[1]) - (p[1] - o[1]) * (r[0] - p[0]); };
    this.face(d, [-u[0], -u[1]], [u[1], -u[0]]); this.l = l; this.inR = bend(i) < 0; this.inL = bend(i + 1) < 0; return this;      // inL, inR: whether the wall ends in an inside corner
  }
  spot(x, z) { const p = super.at(x, 0, z); return [p[0], p[2]]; }
}

export function makeLakeHalls({ paint, box, cyl }) {
  const group = new THREE.Group(), mat = stoneWork(), shrubs = [], bush = (kind, x, z, s) => shrubs.push([kind, x, heightAt(x, z) - 0.05, z, s]), r = rng(207);
  const hall = (name, dress, more) => {
    const all = W.buildings.filter(b => b.n === name || b.o === name), main = all.find(b => b.n === name); if (!main) return; later(name, ...round1(all), () => { const sh = new Walls(main.g), g = [];
    const buried = (b, x, y) => { const [px, pz] = sh.spot(x, 0.35); return all.some(o => o !== b && !(o.u && main.g + y < o.b) && main.g + y < o.e && within(o.p, px, pz)); };
    for (const b of all) if (b.style) b.p.forEach((_, i) => { sh.wall(b.p, i); if (sh.l > 0.4) dress(sh, b, b.style, (x, y) => buried(b, x, y), g); });
    more?.(sh, main, g, all); if (sh.i.length) g.push(sh.geometry()); for (const q of g) if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]);
    const m = new THREE.Mesh(mergeGeometries(g), mat); m.castShadow = m.receiveShadow = true; group.add(m); }, group, shrubs);
  };
  // Things that stand in front of a door: X to its right, Y up, Z outwards.
  const door = (main, g, d = main.d) => { const [x, z, nx, nz, y] = d, turn = Math.atan2(nx, nz); return { put: (...q) => { for (const o of q) g.push(o.rotateY(turn).translate(x, y, z)); }, add: (o, X, Y, Z) => { o.rotation.y = turn; o.position.set(x + nz * X + nx * Z, y + Y, z - nx * X + nz * Z); group.add(o); }, at: (X, Z) => [x + nz * X + nx * Z, z - nx * X + nz * Z] }; };
  const glassDoors = (put, w, h, z, frame = PALESTEEL) => { const n = Math.max(2, Math.round(w / 1.05)); put(box(w + 0.24, h + 0.16, 0.16, 0, h / 2, z, frame)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; put(box(w / n - 0.1, 2.16, 0.22, x, 1.1, z, GLASS), box(w / n - 0.1, h - 2.36, 0.22, x, (h + 2.24) / 2, z, GLASS), box(0.05, 0.5, 0.34, x + (i % 2 ? -1 : 1) * (w / n / 2 - 0.13), 1.05, z, '#d5d8d8')); } };
  // A strip of windows from floor to roof: a pane and a panel for every storey. Some blinds are down.
  const strip = (s, x, w, floors, lh, { y0 = 0, pane = 1.62, sill = 0.86, panel = SPANDREL, low = panel, frame = PALESTEEL, blinds = 0.35, n = 1 } = {}) => {
    s.pane(x - w / 2, x + w / 2, y0, y0 + floors * lh, 0.03, panel); for (let f = 0; f < floors; f++) { const y = y0 + f * lh; if (f < 2 && low !== panel) s.pane(x - w / 2, x + w / 2, y, y + sill - 0.05, 0.04, low); s.pane(x - w / 2, x + w / 2, y + sill - 0.07, y + sill + pane + 0.07, 0.045, frame); for (let k = 0; k < n; k++) { const a = x - w / 2 + w * k / n + 0.05, b = x - w / 2 + w * (k + 1) / n - 0.05, down = r() < blinds ? 0.3 + r() * 0.55 : 0; s.pane(a, b, y + sill, y + sill + pane * (1 - down) - (down ? 0.03 : 0), 0.06, GLASS); if (down) s.pane(a, b, y + sill + pane * (1 - down), y + sill + pane, 0.06, BLIND); } }
  };
  const coping = (s, y, c = EDGE, z = 0.12, h = 0.34) => s.slab(-0.05, s.l + 0.05, y - h, y + 0.06, 0, z, c);

  // ---------- HARTMAN HALL ----------
  const H = W.fronts['Hartman Hall'];
  if (H) hall('Hartman Hall', (s, b, style, buried) => {
    const l = s.l, m = l / 2, top = b.e - H.y;
    // A tall glass wall with thin fins, a green band at the middle floor, and a deep flat cornice.
    const curtain = (y0, y1, bands = []) => { const n = Math.max(1, Math.round(l / 1.25)); for (let i = 0; i < n; i++) if (!buried((i + 0.5) * l / n, (y0 + y1) / 2)) s.slab(l * i / n - 0.05, l * i / n + 0.05, y0, y1, 0, 0.42, STEEL); for (const [a, c, col] of bands) s.slab(0, l, a, c, 0, 0.1, col); };
    if (style === 'core') {
      if (buried(m, top - 0.5)) return; coping(s, top + 0.75, EDGE, 0.1, 0.3);
      if (l > 9 && l < 14) {      // the end of an arm: one great window in a brick frame, and narrow ones below it
        const w = l * 0.7, x0 = m - w / 2, x1 = m + w / 2, y0 = 5.2, y1 = 12.6; if (buried(m, 8)) return; s.slab(x0 - 0.16, x1 + 0.16, y0 - 0.2, y1 + 0.16, 0, 0.12, PALESTEEL); s.slab(x0 - 0.35, x1 + 0.35, y0 - 0.42, y0 - 0.16, 0, 0.26, LIME); s.pane(x0, x1, y0, y1, 0.14, GLASS); for (let i = 1; i < 6; i++) s.slab(x0 + w * i / 6 - 0.05, x0 + w * i / 6 + 0.05, y0, y1, 0.14, 0.3, PALESTEEL); for (const y of [y0 + 1.1, y0 + 3.3, y0 + 4.1, y0 + 6.3]) s.slab(x0, x1, y - 0.04, y + 0.04, 0.14, 0.2, PALESTEEL); s.pane(x0, x1, y0 + 3.34, y0 + 4.06, 0.16, GREEN);
        for (const e of [-1, 0, 1]) { const x = m + e * w * 0.32; s.slab(x - 0.42, x + 0.42, 0.9, 3.6, 0, 0.08, PALESTEEL); s.pane(x - 0.34, x + 0.34, 0.98, 3.52, 0.1, GLASS); }
      }
    } else if (style === 'foot SE') {      // pale stone piers with dark slots between them
      s.slab(-0.02, l + 0.02, 3.55, 4.3, 0, 0.3, LIME); s.slab(-0.02, l + 0.02, 0, 0.35, 0, 0.3, LIME2); const n = Math.max(1, Math.round(l / 2.2)); for (let i = 0; i < n; i++) { s.slab(l * i / n + 0.3, l * (i + 1) / n - 0.3, 0.35, 3.55, 0, 0.26, LIME); s.pane(l * i / n, l * i / n + 0.3, 0.35, 3.55, 0.06, GLASS); s.pane(l * (i + 1) / n - 0.3, l * (i + 1) / n, 0.35, 3.55, 0.06, GLASS); }
    } else if (style?.startsWith('foot')) curtain(H.lake - H.y - 0.2, 4.3, []);
    else if (style?.startsWith('glass')) {
      const outer = l < 5; if (buried(m, 8)) return; if (outer) curtain(4.6, 11.5, [[7.75, 8.45, GREEN]]); s.slab(-0.04, l + 0.04, 4.25, 4.75, 0, 0.5, PALESTEEL); s.slab(-0.12, l + 0.12, 11.45, 11.85, 0, 0.62, PALESTEEL); s.slab(-0.25, l + 0.25, 11.85, 12.3, 0, 1.15, WHITE); s.slab(-0.05, l + 0.05, 12.3, 13.0, 0, 0.1, WHITE);
    } else if (style === 'drum') { if (s.l > 0.4) { const lit = (s.f[0] * 0.6 + s.f[1] * 0.8 > 0.55) || s.f[0] * 0.75 - s.f[1] * -0.66 < -0.62; for (let i = 0; i < 2; i++) s.slab(l * i / 2 - 0.06, l * i / 2 + 0.06, 16.3, top, 0, 0.2, STEEL); if (lit) s.pane(0, l, 16.7, 18.9, 0.05, GLASS); s.slab(-0.05, l + 0.05, top - 0.1, top + 0.25, 0, 0.75, WHITE); s.slab(-0.02, l + 0.02, top + 0.25, top + 0.8, 0, 0.12, WHITE); } }
    else if (style === 'eye') s.slab(-0.03, l + 0.03, top - 0.05, top + 0.8, 0, 0.35, WHITE);
    else if (style === 'link') { if (l > 3 && !buried(m, 5)) curtain(0, top - 0.5, [[3.6, 4.2, PALESTEEL]]); s.slab(0, l, top - 0.5, top + 0.8, 0, 0.3, WHITE); }
  }, (s, main, g) => {
    // The front door: glass doors in a stone frame, and the name in dark letters on the metal band above.
    const D = door(main, g); D.put(box(7.4, 4.2, 0.5, 0, 2.1, 0.25, LIME)); glassDoors(D.put, 5.6, 3.1, 0.5); D.put(box(7.8, 0.3, 2.6, 0, 3.4, 1.4, PALESTEEL), box(7.4, 0.05, 2.2, 0, 3.23, 1.3, WHITE)); for (const x of [-2.2, 0, 2.2]) D.put(cyl(0.13, 0.13, 0.05, x, 3.2, 1.5, LAMP, 14));
    D.put(box(7.2, 1.0, 0.24, 0, 4.18, 1.02, PALESTEEL)); D.add(board(['HARTMAN HALL'], 6.4, 0.82, '#24272a', '#c3c9cb'), 0, 4.18, 1.15);
    const L = door(main, g, H.west); glassDoors(L.put, 5.2, 3.0, -2.35); L.put(box(6, 0.3, 1.7, 0, 3.35, -1.7, PALESTEEL));
    for (const [x, z] of H.cols) { const y = heightAt(x, z); g.push(cyl(0.3, 0.3, H.y + H.base - y + 0.3, x, (H.y + H.base + y - 0.3) / 2, z, WHITE, 20), cyl(0.36, 0.36, 0.12, x, y + 0.05, z, PALESTEEL, 20)); }
    // The round brick plaza to the north, with a seat wall round half of it.
    { const [x, z, rr, y] = H.plaza, d = new THREE.CylinderGeometry(rr, rr, 0.5, 56).translate(x, y - 0.21, z); g.push(paint(d, PAVER), cyl(1.7, 1.7, 0.5, x, y - 0.2, z, '#6d5440', 28)); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; g.push(box(0.5, 0.02, 0.24, 0, 0, 0, '#b9a58f').rotateY(-a).translate(x + Math.cos(a) * (rr - 0.3), y + 0.045, z + Math.sin(a) * (rr - 0.3))); }
      for (const [x0, z0, x1, z1] of H.walls) { const l = Math.hypot(x1 - x0, z1 - z0), t = Math.atan2(-(z1 - z0), x1 - x0); g.push(box(l + 0.06, 0.95, 0.42, 0, 0.05, 0, LIME).rotateY(t).translate((x0 + x1) / 2, y, (z0 + z1) / 2), box(l + 0.1, 0.1, 0.56, 0, 0.56, 0, WHITE).rotateY(t).translate((x0 + x1) / 2, y, (z0 + z1) / 2)); } }
    // The planted oval by the front door, and hedges round the lawn.
    { const [x, z, a, b, t] = H.garden, c = Math.cos(t), q = Math.sin(t); for (let i = 0; i < 46; i++) { const w = i * 2.39996, k = Math.sqrt((i + 0.5) / 46) * 0.92, u = Math.cos(w) * k * a, v = Math.sin(w) * k * b; bush(k > 0.72 ? 'low' : ['gold', 'plum', 'white', 'gold'][i % 4], x + u * c - v * q, z + u * q + v * c, k > 0.72 ? 0.75 : 0.85); } }
    { const [x, z, a, b] = H.lawn; for (let i = 0; i < 26; i++) { const w = 2.2 + i / 25 * 2.6; bush(i % 3 ? 'plum' : 'low', x + Math.cos(w) * (a - 0.9), z + Math.sin(w) * (b - 0.9), 0.8); } }
    // Two bins and a bench line by the walk.
    for (const X of [-5.2, 5.2]) { const [x, z] = D.at(X, 1.9), y = heightAt(x, z); g.push(cyl(0.34, 0.34, 0.95, x, y + 0.47, z, LIME2, 16), cyl(0.37, 0.37, 0.08, x, y + 0.97, z, DARK, 16)); }
  });

  // ---------- SHOWKER HALL ----------
  hall('Showker Hall', (s, b, style, buried) => {
    const l = s.l, top = b.e - b.g, band = (y0, y1) => { if (!buried(l / 2, y0)) s.slab(-0.03, l + 0.03, y0, y1, 0, 0.09, TANBAND); }; band(4.3, 5.5); band(8.6, 9.7); if (top > 10) band(top - 0.7, top + 0.8); else s.slab(0, l, top + 0.2, top + 0.8, 0, 0.1, TANBAND);
    const n = Math.floor((l - 1.6) / 3.1), at = i => l / 2 + (i - (n - 1) / 2) * 3.1; const end = style === 'tower' && !s.inL && !s.inR && l > 11;
    if (style === 'tower') {
      for (let i = 0; i < n; i++) { const x = at(i); if (buried(x, 12)) continue; if (l > 4) strip(s, x, 1.25, end ? 3 : 4, 3.75, { y0: 10.2, pane: 2.0, sill: 0.9, panel: '#b9b7b0', blinds: 0.3 }); if (!buried(x, 7)) { s.slab(x - 0.7, x + 0.7, 5.9, 8.3, 0, 0.06, PALESTEEL); s.pane(x - 0.6, x + 0.6, 6, 8.2, 0.08, GLASS); } if (i % 2 && !buried(x, 2)) { s.slab(x - 0.7, x + 0.7, 1.2, 3.6, 0, 0.06, PALESTEEL); s.pane(x - 0.6, x + 0.6, 1.3, 3.5, 0.08, GLASS); } }
      if (end && !buried(l / 2, 23)) { s.slab(-0.45, l + 0.45, 21.7, 22.1, 0, 0.6, PALESTEEL); s.slab(-0.4, l + 0.4, 22.1, 25.3, 0, 0.5, GLASS); const k = Math.round(l / 1.4); for (let i = 0; i <= k; i++) s.slab(-0.4 + (l + 0.8) * i / k - 0.05, -0.4 + (l + 0.8) * i / k + 0.05, 22.1, 25.3, 0.5, 0.6, PALESTEEL); s.slab(-0.42, l + 0.42, 23.65, 23.75, 0.5, 0.58, PALESTEEL); s.slab(-0.45, l + 0.45, 25.3, 25.7, 0, 0.62, PALESTEEL); }      // the glass corner rooms on the top floor
    } else if (style === 'block') {
      for (let i = 0; i < n; i++) { const x = at(i); if (buried(x, 12)) continue; s.slab(x - 0.8, x + 0.8, 10.5, 13.7, 0, 0.07, PALESTEEL); s.pane(x - 0.68, x + 0.68, 10.6, 12.3, 0.09, GLASS); s.pane(x - 0.68, x + 0.68, 12.42, 13.6, 0.09, GLASS); }
      if (l > 14 && l < 16 && !buried(l / 2, 7)) { s.slab(0.6, l - 0.6, 5.9, 8.3, 0, 0.16, PALESTEEL); for (let x = 0.75; x < l - 1.6; x += 1.3) s.pane(x, x + 1.18, 6, 8.2, 0.18, GLASS); }
    } else for (let i = 0; i < n; i++) { const x = at(i); if (buried(x, 7)) continue; s.slab(x - 0.7, x + 0.7, 6.1, 8.2, 0, 0.06, PALESTEEL); s.pane(x - 0.6, x + 0.6, 6.2, 8.1, 0.08, GLASS); }
  }, (s, main, g) => {
    const D = door(main, g); D.put(box(9.6, 4.3, 0.3, 0, 2.15, 0.15, PALESTEEL)); for (let i = 0; i < 7; i++) D.put(box(1.2, 1.1, 0.36, (i - 3) * 1.32, 3.6, 0.15, GLASS)); glassDoors(D.put, 5.2, 2.9, 0.3); for (const x of [-3.9, 3.9]) D.put(box(1.4, 2.7, 0.36, x, 1.5, 0.15, GLASS)); D.put(box(10.4, 0.4, 3.0, 0, 4.5, 1.4, TANBAND), box(9.8, 0.05, 2.6, 0, 4.28, 1.4, WHITE)); for (const x of [-4.6, 4.6]) D.put(box(0.6, 4.4, 0.6, x, 2.2, 2.5, BRICK)); for (const x of [-2.5, 0, 2.5]) D.put(cyl(0.14, 0.14, 0.05, x, 4.25, 1.5, LAMP, 14));
    D.add(board(['ZANE SHOWKER HALL'], 6.6, 0.62, '#24272a', '#c4b292'), 0, 5.05, 0.16); { const [x, z] = D.at(7.4, -0.0); for (let i = 0; i < 8; i++) { const [bx, bz] = D.at(-5.8 - i * 0.05, 1.2 + i * 1.1); bush('low', bx, bz, 0.7); } }
    const [cx, cz, ux, uz] = [-366, 104, 0.904, 0.427], at = (a, b) => [cx + ux * a - uz * b, cz + uz * a + ux * b]; for (let b = -49; b < -29; b += 2.4) bush('round', ...at(20.6, b), 0.9); for (let a = -6; a < 1; a += 2) bush('gold', ...at(a, -63.4), 0.9);
    // The slanted skylight over the middle, and a small brick yard for the machines behind the tower.
    { const q = [[-12.6, -44], [2.8, -44], [2.8, -36], [-12.6, -36]].map(p => at(...p)), y0 = main.g + 9.7, y1 = y0 + 3.4; s.y = 0; s.face([0, 0], [1, 0], [0, 1]); const v = (k, y) => [q[k][0], y, q[k][1]]; s.poly([v(3, y0), v(2, y0), v(1, y1), v(0, y1)], [-uz * 0.39, 0.92, ux * 0.39], SLATE); s.poly([v(1, y0), v(0, y0), v(0, y1), v(1, y1)], [uz, 0, -ux], PALESTEEL); s.poly([v(2, y0), v(1, y0), v(1, y1)], [ux, 0, uz], PALESTEEL); s.poly([v(0, y0), v(3, y0), v(0, y1)], [-ux, 0, -uz], PALESTEEL); s.y = main.g; }
  });

  // ---------- EAGLE AND SHORTS ----------
  for (const name of ['Eagle Hall', 'Shorts Hall']) hall(name, (s, b) => {
    const l = s.l, lh = b.lh, floors = Math.round((b.e - b.g - 0.6) / lh), T = floors * lh, opts = { low: '#cdbd9c', panel: SPANDREL }; s.slab(-0.12, l + 0.12, T + 0.05, T + 1.4, 0, 0.16, '#d5c8ac');
    const one = x => { strip(s, x, 1.15, floors, lh, opts); for (const e of [-1, 1]) s.slab(x + e * 0.93 - 0.35, x + e * 0.93 + 0.35, -2, T + 0.05, 0, 0.3, WARM); };
    if (!s.inL && !s.inR) { one(l / 2); return; }      // the end of a wing: plain brick, with one strip down the middle
    // A long side. Next to an inside corner on the right, a wide bay of windows with pale panels.
    const bay = s.inR ? 3.5 : 0; if (bay) strip(s, l - 2.05, 2.9, floors, lh, { panel: '#cdbd9c', pane: 1.75, sill: 0.9, n: 4, blinds: 0.45 }); const free = l - bay - 1.4, n = Math.max(1, Math.round(free / 4.3)); for (let i = 0; i < n; i++) one(0.9 + free * (i + 0.5) / n);
  }, (s, main, g) => {
    const D = door(main, g); D.put(box(3.5, 3.0, 0.24, 0, 1.5, 0.12, '#cdbd9c')); glassDoors(D.put, 2.7, 2.7, 0.24, PALESTEEL); const c = new THREE.CylinderGeometry(2.6, 2.6, 0.55, 28, 1, false, -Math.PI / 2, Math.PI).translate(0, 3.35, 0); D.put(paint(c, '#d5c8ac')); D.put(cyl(0.14, 0.14, 0.05, 0, 3.05, 1.2, LAMP, 14));
    const P = main.p; P.forEach((_, i) => { s.wall(P, i); if (s.inL || s.inR) return; for (let x = 1.2; x < s.l - 0.8; x += 1.9) bush(i % 2 ? 'round' : 'low', ...s.spot(x, 1.3), 0.95); });
    const top = Math.max(...W.buildings.filter(b => b.o === name).map(b => b.e)); for (const [x, z] of [[-5, 2], [4, -4], [6, 3]]) g.push(box(1.8, 1.3, 1.4, main.x + x, main.e + 0.6, main.z + z, '#9aa0a2'), cyl(0.12, 0.12, 1.6, main.x + x + 2.4, main.e + 0.8, main.z + z, PALESTEEL, 8)); if (name === 'Eagle Hall') g.push(cyl(0.05, 0.05, 3, main.x, top + 1.5, main.z, STEEL, 6));
  });

  // ---------- SONNER ADMISSIONS HALL ----------
  hall('Sonner Admissions Hall', (s, b, style, buried) => {
    const l = s.l; if (style === 'wing') { if (buried(l / 2, 2)) return; s.slab(-0.12, l + 0.12, 3.05, 4.2, 0, 0.32, STUCCO); s.slab(-0.5, l + 0.5, 4.15, 4.42, 0, 0.62, BRONZE); if (l > 5) { s.slab(0.7, l - 0.7, 1.7, 3.05, 0, 0.1, BRONZE); for (let x = 0.8; x < l - 1.6; x += 1.25) s.pane(x, x + 1.12, 1.82, 2.98, 0.12, GLASS); } }
  }, (s, main, g) => {
    // The gable over the front doors: white frames set one inside another, stepping back to a window with a peaked top.
    const D = door(main, g), w = 6.45, house = (half, foot, eave, peak) => [[-half, foot], [half, foot], [half, eave], [0, peak], [-half, eave]].map(q => new THREE.Vector2(...q)), slope = 0.56, frame = (out, hole, z0, z1, c) => { const f = new THREE.Shape(out); f.holes.push(new THREE.Path(hole)); D.put(paint(new THREE.ExtrudeGeometry(f, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0), c)); };
    const P = 0.5, A = house(4.6, 2.7, 4.35, 4.35 + 4.6 * P), B = house(3.5, 2.8, 4.05, 4.05 + 3.5 * P), C = house(2.4, 2.95, 3.75, 3.75 + 2.4 * P); frame(house(w, 2.6, 4.7, 4.7 + w * slope), A, 0.95, 1.25, '#e9e5da'); frame(house(4.9, 2.62, 4.5, 4.5 + 4.9 * P), B, 0.6, 0.95, '#dfdacd'); frame(house(3.8, 2.62, 4.2, 4.2 + 3.8 * P), C, 0.28, 0.6, '#e9e5da'); D.put(paint(new THREE.ExtrudeGeometry(new THREE.Shape(C), { depth: 0.06, bevelEnabled: false }).translate(0, 0, 0.1), GLASS), box(0.1, 2.0, 0.2, 0, 3.95, 0.2, PALESTEEL));
    for (const e of [-1, 1]) { const len = Math.hypot(w + 0.5, (w + 0.5) * slope); D.put(paint(new THREE.BoxGeometry(len, 0.24, 1.9).translate(-e * len / 2, 0, 0).rotateZ(-e * Math.atan(slope)).translate(e * (w + 0.5), 4.7 - 0.5 * slope + 0.16, 0.55), BRONZE)); for (const [half, eave, z] of [[4.55, 4.35, 0.98], [3.45, 4.05, 0.63]]) { const k = Math.hypot(half, half * P); D.put(paint(new THREE.BoxGeometry(k, 0.05, 0.06).translate(-e * k / 2, 0, 0).rotateZ(-e * Math.atan(P)).translate(e * half, eave - 0.06, z), LAMP)); } }
    // Under it: brick on each side, dark glass, and four white doors.
    D.put(box(12.9, 0.14, 1.25, 0, 2.62, 0.62, STUCCO)); for (const e of [-1, 1]) D.put(box(2.7, 2.6, 0.3, e * 5.1, 1.3, 0.15, '#7f6350'), box(1.2, 2.5, 0.16, e * 3.15, 1.25, 0.08, BRONZE), box(1.02, 2.3, 0.2, e * 3.15, 1.25, 0.1, GLASS), box(0.7, 0.75, 0.7, e * 5.6, 0.38, 2.6, '#a9a294')); glassDoors(D.put, 4.6, 2.5, 0.16, '#eceae2'); for (const x of [-1.2, 1.2]) D.put(cyl(0.12, 0.12, 0.04, x, 2.53, 0.8, LAMP, 12)); D.put(box(3.4, 0.03, 6.2, 0, 0.0, 3.3, PAVER));
    for (const e of [-1, 1]) { for (const [X, Z, kind, k] of [[9.6, 2.4, 'plum', 1.4], [11.4, 3.2, 'round', 0.8], [12.6, 3.0, 'round', 0.8], [14, 2.2, 'plum', 1.2]]) bush(kind, ...D.at(e * X, Z), k); }
    // The end that looks over the lake: two floors of dark glass behind brick piers and a deck, under a white gable. A round white stair stands beside it.
    const ends = main.p.map((_, i) => { s.wall(main.p, i); return [i, s.l, -(s.f[0] * main.d[2] + s.f[1] * main.d[3]), s.spot(0, 0)]; }).filter(q => q[2] > 0.9), west = ends.reduce((a, q) => a + q[1], 0); s.wall(main.p, ends[0][0]); { const r = s.r, o = ends.map(q => q[3]).sort((a, b) => (a[0] - b[0]) * r[0] + (a[1] - b[1]) * r[1])[0]; s.face(o, r, s.f); }
    const l2 = west, foot = Math.min(-1.5, heightAt(...s.spot(l2 / 2, 2)) - main.g - 0.3); s.slab(0.9, l2 - 0.9, foot, 4.5, 0, 0.14, BRONZE); for (let x = 1.05; x < l2 - 2; x += 1.45) for (const [a, b] of [[-1.3, 0.05], [0.5, 2.5], [2.65, 4.35]]) if (a > foot) s.pane(x, x + 1.34, a, b, 0.16, GLASS);
    for (const x of [0.5, l2 * 0.35, l2 * 0.65, l2 - 0.5]) s.slab(x - 0.42, x + 0.42, foot, 4.6, 0.1, 1.5, '#7f6350'); s.slab(0, l2, 4.5, 5.0, 0, 1.7, '#e9e5da'); s.slab(-0.2, l2 + 0.2, 0.0, 0.3, 0, 1.9, '#8a7a68'); for (const y of [0.75, 1.2]) s.slab(0, l2, y, y + 0.06, 1.8, 1.86, BRONZE); for (let x = 0.1; x < l2; x += 0.9) s.slab(x, x + 0.05, 0.3, 1.2, 1.8, 1.85, BRONZE);
    { const [x, z] = s.spot(l2 + 1.6, 0.9), r = 2.7; g.push(cyl(r, r, 7.4 - foot, x, main.g + (7.4 + foot) / 2, z, '#e6e2d7', 32), cyl(r + 0.12, r + 0.12, 0.3, x, main.g + 7.4, z, '#cfcabc', 32)); W.round.push({ x, z, r, h: 8 }); }
  });

  // ---------- LAKEVIEW HALL ----------
  hall('Lakeview Hall', (s, b, style, buried) => {
    const l = s.l, south = s.f[1] > 0.6; if (buried(l / 2, 1.5)) return;
    // Towards the lake: one long ribbon of dark glass between bands of pale metal, and a brick pier at its end.
    if (style === 'base' && !south && l > 7 && (s.f[0] > 0.3 || s.f[1] < -0.6)) { s.slab(0, l, -1.6, 0.95, 0, 0.1, '#dcdacf'); s.slab(0, l, 0.9, 1.02, 0, 0.16, WHITE); s.slab(0.1, l - 0.1, 1.02, 3.0, 0, 0.1, BRONZE); for (let x = 0.2; x < l - 1.3; x += 1.25) s.pane(x, x + 1.17, 1.12, 2.92, 0.12, GLASS); for (const x of l > 20 ? [0.6, l - 0.6] : [l - 0.6]) s.slab(x - 0.6, x + 0.6, -1.6, 3.9, 0, 0.4, BRICK); s.slab(-0.05, l + 0.05, 3.0, 3.2, 0, 0.3, WHITE); if (l > 24) { const m = l * 0.56; for (let i = 0; i < 6; i++) s.slab(m - 1.1, m + 1.1, -1.6, 0.9 - i * 0.26, 0.1 + i * 0.3, 0.4 + i * 0.3, '#b9b5a8'); s.slab(m - 0.6, m + 0.6, 0.95, 3.0, 0.1, 0.16, WHITE); s.pane(m - 0.5, m + 0.5, 1.0, 2.9, 0.18, GLASS); } return; }
    if (style === 'base') { if (south && l > 3) { s.slab(0.2, l - 0.2, 0.35, 3.0, 0, 0.1, BRONZE); for (let x = 0.35, i = 0; x < l - 1.5; x += 1.5, i++) if (i % 4 === 3) s.slab(x + 0.1, x + 1.25, -0.4, 3.1, 0, 0.3, BRICK); else s.pane(x, x + 1.4, 0.45, 2.9, 0.12, GLASS); } else if (l > 7) { const n = Math.floor(l / 5); for (let i = 0; i < n; i++) { const x = l * (i + 0.5) / n; s.slab(x - 0.8, x + 0.8, 1.0, 2.5, 0, 0.07, BRONZE); s.pane(x - 0.7, x + 0.7, 1.1, 2.4, 0.09, GLASS); } } s.slab(-0.05, l + 0.05, 3.0, 3.2, 0, 0.14, WHITE); }
    else s.slab(-0.05, l + 0.05, 5.5, 5.8, 0, 0.14, WHITE);
  }, (s, main, g) => {
    const D = door(main, g); glassDoors(D.put, 4.0, 2.8, 0.1, BRONZE); for (const [x, z] of W.fronts['Lakeview Hall'].cols) g.push(cyl(0.27, 0.27, 3.5, x, main.g + 1.65, z, WHITE, 20)); D.put(cyl(0.13, 0.13, 0.05, 0, 3.27, 1.8, LAMP, 12));
    // The bed in front, with a rough stone seat.
    for (let i = 0; i < 9; i++) { const t = i / 8, x = -668 + 19 * t, z = 288.6 + Math.sin(t * 3) * 1.1 - t * 2.6, y = heightAt(x, z); if (i > 1 && i < 6) g.push(box(1.7, 0.75, 0.8, 0, 0.3, 0, '#9b9a94').rotateY(0.2 + (i % 3) * 0.12).translate(x, y, z + 1.0)); bush(['gold', 'round', 'low'][i % 3], x, z - 0.9, 0.85); bush('gold', x + 0.9, z + 2.3, 0.6); }
  });

  // ---------- THE TREE HOUSES AND GREEK ROW ----------
  // JMU's photo from the stadium side shows them: brick gables, an upper storey of white panels that hangs over the ground floor, and dark slots of glass at its edges.
  const UB = WARM, PANEL = '#d3d2ca', LETTERS = { 'Alpha Delta Pi': 'ΑΔΠ', 'Alpha Phi': 'ΑΦ', 'Alpha Sigma Alpha': 'ΑΣΑ', 'Alpha Sigma Tau': 'ΑΣΤ', 'Delta Gamma': 'ΔΓ', 'Kappa Alpha Theta': 'ΚΑΘ', 'Phi Mu': 'ΦΜ', 'Phi Sigma Sigma': 'ΦΣΣ', 'Sigma Kappa': 'ΣΚ', 'Tri-Delta': 'ΔΔΔ', 'Tri-Sigma': 'ΣΣΣ', 'Zeta Tau Alpha': 'ΖΤΑ' };
  for (const main of W.buildings.filter(b => b.style === 'unit' && b.n)) hall(main.n, (s, b, style, buried) => {
    const l = s.l; if (style !== 'unit') { if (!buried(l / 2, 2) && l > 2) { s.slab(-0.05, l + 0.05, b.e - b.g + 0.5, b.e - b.g + 0.82, 0, 0.1, SLATE); if (l > 3) { const x = l / 2; s.slab(x - 0.35, x + 0.35, 1, 4.6, 0, 0.05, DARK); s.pane(x - 0.28, x + 0.28, 1.1, 4.5, 0.07, GLASS); } } return; }
    const e = b.e - b.g, i = b.p.findIndex(p => Math.hypot(p[0] - s.o[0], p[1] - s.o[1]) < 0.01), t0 = b.t[i], t1 = b.t[(i + b.p.length - 1) % b.p.length];
    if (Math.abs(t0 - t1) > 0.05) {      // half of a gable end: a tall brick wall that stands a little above the roof
      const a = t0 - b.g + 0.55, d = t1 - b.g + 0.55, z = 0.62; s.poly([[t0 < t1 ? 0 : -0.03, -2.5, z], [t0 < t1 ? l + 0.03 : l, -2.5, z], [t0 < t1 ? l + 0.03 : l, d, z], [t0 < t1 ? 0 : -0.03, a, z]], [0, 0, 1], UB); s.poly([[0, a, z], [l, d, z], [l, d, -0.05], [0, a, -0.05]], [0, 1, 0], '#8b8c8c'); s.poly([[l, d, -0.05], [l, d - 0.7, -0.05], [0, a - 0.7, -0.05], [0, a, -0.05]], [0, 0, -1], UB);
      if (t0 < t1) { s.poly([[0, -2.5, -0.05], [0, -2.5, z], [0, a, z], [0, a, -0.05]], [-1, 0, 0], UB); } else s.poly([[l, -2.5, z], [l, -2.5, -0.05], [l, d, -0.05], [l, d, z]], [1, 0, 0], UB); return;
    }
    if (buried(l / 2, e - 1)) return; s.slab(0, l, -1.6, 2.4, 0, 0.06, UB); s.pane(0, l, 1.9, 2.4, 0.065, '#5c3a2e');
    // glass doors and brick piers on the ground floor, in the shade of the storey above
    const n = Math.max(1, Math.round(l / 3.4)); for (let k = 0; k < n; k++) { const x = l * (k + 0.5) / n; s.slab(x - 0.95, x + 0.95, 0.12, 2.2, 0.06, 0.12, DARK); for (const c of [-1, 1]) s.pane(x + c * 0.47 - 0.42, x + c * 0.47 + 0.42, 0.2, 2.12, 0.135, GLASS); }
    const o = l > 3 && !buried(0.3, e - 1) && !buried(l - 0.3, e - 1) ? 0.5 : 0.12; s.slab(0.04, l - 0.04, 2.42, e + 0.02, 0, o, PANEL); s.slab(0.02, l - 0.02, 2.36, 2.52, 0, o + 0.05, '#aaa79c'); s.slab(-0.02, l + 0.02, e - 0.02, e + 0.14, 0, o + 0.22, '#5b5c60');
    for (let x = 1.25; x < l - 0.6; x += 1.25) s.slab(x - 0.015, x + 0.015, 2.55, e, o, o + 0.012, '#b9b8b0');
    const slot = x => { s.slab(x - 0.36, x + 0.36, 2.9, e - 0.15, o, o + 0.05, DARK); for (const [a, b] of e > 6.2 ? [[3.0, 3.85], [3.95, 5.0], [5.1, e - 0.25]] : [[3.0, 3.85], [3.95, e - 0.25]]) s.pane(x - 0.28, x + 0.28, a, b, o + 0.065, GLASS); }; if (l > 2) { slot(0.44); if (l > 4) slot(l - 0.44); if (l > 6) slot(l * ((b.i % 2) ? 0.56 : 0.46)); }
  }, (s, m, g, all) => {
    if (m.d) { const D = door(m, g); D.put(box(1.7, 2.6, 0.4, 0, 1.3, 0.1, DARK), box(1.0, 2.1, 0.5, 0, 1.05, 0.1, '#3a1f55'), box(0.24, 1.7, 0.52, 0.26, 1.15, 0.1, GLASS), box(0.06, 0.1, 0.6, -0.36, 1.02, 0.12, '#d2ab5c'), box(2.6, 0.18, 1.5, 0, 2.75, 0.75, SLATE), box(2.8, 0.5, 1.8, 0, -0.24, 0.9, '#b8b1a2'), cyl(0.1, 0.1, 0.16, 1.05, 2.1, 0.4, LAMP, 10)); for (const e of [-1, 1]) bush(e > 0 ? 'round' : 'low', ...D.at(e * 2.5, 1.2), 0.9); }
    const big = all.filter(b => b.style === 'unit').sort((a, b) => b.e - a.e)[0], [a, , c] = [big.p[0], 0, big.p[2]], x = a[0] * 0.72 + big.x * 0.28, z = a[1] * 0.72 + big.z * 0.28; g.push(box(1.3, 4.4, 0.8, x, big.e + 0.9, z, UB), box(1.5, 0.16, 1.0, x, big.e + 3.15, z, '#b9b3a4'));
    // The house's letters, one above another on a white panel. They face the lake where they can.
    const L = LETTERS[m.n]; if (L) { let best = null; for (const b of all) if (b.style === 'unit') b.p.forEach((_, i) => { s.wall(b.p, i); const q = b.p.findIndex(p => Math.hypot(p[0] - s.o[0], p[1] - s.o[1]) < 0.01); if (Math.abs(b.t[q] - b.t[(q + b.p.length - 1) % b.p.length]) > 0.05 || s.l < 4) return; const [px, pz] = s.spot(s.l / 2, 0.4); if (all.some(o => o !== b && within(o.p, px, pz))) return; const v = s.f[0] * 2 + s.l * 0.1 + b.e * 0.05; if (!best || v > best[0]) best = [v, b, i]; });
      if (best) { const [, b, i] = best, e = b.e - b.g; s.wall(b.p, i); const o = board([...L], 0.62, L.length * 0.72, '#1d1d20', PANEL), [x, z] = s.spot(s.l - 1.35, 0.54); o.rotation.y = Math.atan2(s.f[0], s.f[1]); o.position.set(x, b.g + 2.75 + L.length * 0.36, z); group.add(o); } }
  });
  return group;
}
