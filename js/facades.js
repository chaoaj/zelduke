// The outsides of the halls beyond the Quad, Warner Commons and the lake: Skyline, East Campus, Hillside, the Village, the Convocation Center, Godwin, and Grace Street
// and West Campus. They follow photos from JMU's own pages, architects and visitors. Two parts work together:
//  - LOOKS says what colour each hall is and how its windows repeat. js/buildings.js paints those on the walls, so they cost nothing to draw.
//  - DRESS adds what stands out from the walls: glass corners, porches, piers, cornices, canopies and doors.
import * as THREE from 'three';
import { W, heightAt, wall, within } from './world.js';
import { mergeGeometries } from './merge.js';
import { plantShrubs } from './shrubs.js';
import { Walls } from './lakehalls.js';
import { stoneWork, GLASS, BRICK, STONE } from './shapes.js';
import { board } from './tunnel.js';

const WHITE = '#e4e2da', CREAM = '#ddd2ba', DARK = '#2f3236', STEEL = '#8b9196', PALE = '#c9cccb', CONCRETE = '#a8a59b', LAMP = '#fff1cc', SLATE = '#5f646b', BRONZE = '#443d38', PAVER = '#8f8a80';
const UREC = 'University Recreation Center (UREC)', EHALL = 'East Campus Dining Hall (E-Hall)', ENGEO = 'Engineering/Geosciences Building', PHYS = 'Physics/Chemistry Building', FEST = 'Festival Conference and Student Center';

// win: [metres from bay to bay, half a window's width, where it starts and ends in its storey]. trim: [frame, panes, pattern, first storey]. See js/buildings.js for what the numbers mean.
const skyline = tint => ({ w: 'tan', tint, win: [3.05, 0.62, 0.32, 0.74], trim: [0, 2, 1, 0] }), science = { w: 'tan', tint: '#b9ac96', win: [5.6, 2.3, 0.36, 0.76], trim: [1, 5, 1, 0] };
const village = { w: 'brick', tint: '#8c5342', win: [3.3, 0.55, 0.36, 0.74], trim: [2, 1, 0, 0], rtint: '#666a70' }, hillside = { w: 'brick', tint: '#8a5040', win: [3.3, 0.42, 0.06, 0.93], trim: [1, 1, 3, 0], rtint: '#5b4a3f' };
const LOOKS = {
  [UREC]: { q: 1, tint: '#b5a68c' }, 'Atlantic Union Bank Center': { w: 'tan', tint: '#b5a28a', q: 1 }, 'Convocation Center': { q: 1 }, 'Godwin Hall': { w: 'brick', tint: '#80493a', q: 1 },
  'Paul Jennings Hall': { w: 'brick', tint: '#a39584', win: [2.9, 0.55, 0.24, 0.78], trim: [2, 2, 0, 0] }, 'Chandler Hall': skyline('#b6aa99'), 'Chesapeake Hall': skyline('#b6aa99'), 'Shenandoah Hall': skyline('#ae9f8c'),
  [EHALL]: { w: 'tan', tint: '#b9a88f', win: [6.2, 2.7, 0.18, 0.80], trim: [2, 5, 0, 0] }, [FEST]: { w: 'pale', tint: '#c9c1ae', win: [4.2, 1.25, 0.30, 0.76], trim: [1, 3, 1, 0] },
  'King Hall': { w: 'tan', tint: '#b6a68c', win: [3.7, 0.95, 0.36, 0.74], trim: [0, 2, 1, 0] }, [ENGEO]: science, [PHYS]: science, 'Bioscience Building': { ...science, tint: '#beb29c' },
  'Rose Library': { w: 'pale', tint: '#dcdedd', win: [6.4, 2.95, 0.34, 0.80], trim: [1, 5, 0, 0], rtint: '#a98468' }, 'Leeolou Alumni Center': { w: 'pale', tint: '#d9dad6', win: [4.4, 1.7, 0.30, 0.74], trim: [1, 3, 0, 0] },
  'East Campus Power Plant': { w: 'zinc', tint: '#a9adaf', q: 1 },
  'Hillside Hall': hillside, 'Bell Hall': hillside, 'McGraw-Long Hall': hillside,
  'Potomac Hall': { w: 'brick', tint: '#91503c', win: [3.2, 0.52, 0.30, 0.74], trim: [2, 1, 0, 0], rtint: '#5a5f68' }, 'The Hub': { w: 'metal', q: 1 }, 'Cardinal House': { w: 'brick', tint: '#8c5342', win: [3.2, 0.6, 0.30, 0.74], trim: [2, 2, 0, 0] },
  Bookstore: { w: 'brick', tint: '#7f4c3f', win: [5.0, 1.35, 0.24, 0.84], trim: [2, 3, 0, 0] }, 'Power Plant': { w: 'pale', tint: '#cfc6b2', win: [3.4, 1.35, 0.44, 0.86], trim: [2, 4, 0, 1] },
  'Memorial Hall': { w: 'brick', tint: '#a27358', win: [4.3, 1.6, 0.22, 0.80], trim: [2, 4, 0, 0] }, 'Memorial Hall Arts Complex': { w: 'brick', tint: '#9b6d56', win: [4.3, 1.5, 0.3, 0.75], trim: [2, 3, 0, 0] },
  'Hotel Madison': { w: 'cream', tint: '#ddd4be', win: [3.7, 0.78, 0.27, 0.74], trim: [1, 2, 0, 1] }, 'Health and Behavioral Studies': { w: 'pale', tint: '#a9adb0', win: [2.9, 0.42, 0.20, 0.82], trim: [1, 1, 0, 1] },
  'Foundation Hall': { w: 'brick', tint: '#8f4f3d', win: [3.7, 0.62, 0.26, 0.78], trim: [2, 2, 0, 0] },
  'Apartments on Grace': { w: 'brick', tint: '#844a3b', win: [3.5, 0.62, 0.28, 0.78], trim: [2, 1, 2, 0], rtint: '#565b63' }, 'Anthony Seeger Hall': { w: 'brick', tint: '#86503f', win: [5.4, 1.0, 0.16, 0.86], trim: [1, 2, 0, 0] },
  'Massanutten Hall': { w: 'brick', tint: '#7d4a3a', q: 1, rtint: '#45484c' }, 'University Services Building': { w: 'brick', tint: '#8e5b48', win: [4.6, 1.45, 0.30, 0.78], trim: [0, 4, 0, 0] }, 'University Services Building Annex': { w: 'brick', tint: '#8e5b48', win: [5.2, 1.3, 0.34, 0.74], trim: [0, 3, 0, 0] },
  'Studio Center': { w: 'brick', tint: '#87594a', win: [5, 1.5, 0.28, 0.8], trim: [1, 4, 0, 0] }, 'Artworks Gallery': { w: 'brick', tint: '#93604c', win: [4.4, 1.5, 0.22, 0.8], trim: [1, 3, 0, 0] }, 'Services Annex': { w: 'tan', win: [5, 1.0, 0.35, 0.75], trim: [1, 2, 0, 0] }, 'Campus Catholic Ministries': { w: 'brick', tint: '#8f5b49', win: [3.4, 0.6, 0.26, 0.8], trim: [2, 2, 0, 0] },
  'JMAC 1': { w: 'brick', tint: '#a26c4c', win: [3.4, 0.7, 0.28, 0.76], trim: [2, 2, 0, 0] }, 'JMAC 2': { w: 'brick', tint: '#8a5646', win: [3.2, 0.55, 0.28, 0.76], trim: [2, 1, 0, 0] }, 'JMAC 4': { w: 'brick', tint: '#93604c', win: [3.2, 0.55, 0.28, 0.76], trim: [2, 1, 0, 0] }, 'JMAC 5': { w: 'brick', tint: '#865243', win: [3.2, 0.55, 0.28, 0.76], trim: [2, 1, 0, 0] },
  'Duke Hall': { win: [3.8, 0.98, 0.26, 0.80], trim: [2, 4, 0, 0] }, 'Dukes Dining': {},
  'Edith J. Carrier Arboretum Visitor Center': { w: 'tan', tint: '#b39a75', win: [3.6, 1.1, 0.2, 0.8], trim: [1, 2, 0, 0] },
};
const nameOf = b => b.n || b.o, soft = c => { const k = new THREE.Color(c), m = k.r * 0.4 + k.g * 0.4 + k.b * 0.2; return `#${k.lerp(new THREE.Color(m, m * 0.96, m * 0.9), 0.42).getHexString()}`; };      // real brick is browner than it looks on a screen

/** Set each listed hall's colour and windows. Runs before the walls are built. */
export function dressHalls() {
  for (const b of W.buildings) {
    const L = LOOKS[nameOf(b)]; if (!L) continue; b.face = 1; if (L.w) b.w = L.w; if (L.tint) b.tint = L.w === 'brick' ? soft(L.tint) : L.tint; if (L.rtint) b.rtint = L.rtint; b.q = L.q; const win = L.win && [L.win, L.trim], n = nameOf(b), up = b.b > (main(n)?.g ?? 0) + 3; if (win) b.win = () => win;
    if (up && !['Rose Library'].includes(n)) { b.win = null; b.q = 1; }      // rooms for machines on the roof
    if (n === 'Convocation Center') { if (b.n) b.own = 1; else { b.w = 'bronze'; b.tint = '#54403a'; b.r = 'bronze'; b.rtint = '#5a463e'; } }
    if (n === 'Atlantic Union Bank Center' && up) { b.w = 'pale'; b.tint = '#dfe1e2'; }
    if (n === 'King Hall' && b.e - b.g > 20) b.own = 1;      // its bell tower has open sides
    if (n === FEST && round(b)) { b.w = 'glass'; b.tint = '#d9dcda'; b.win = null; b.q = 0; b.lh = 3.4; } if (n === EHALL && round(b)) { b.w = 'glass'; b.lh = 4; b.tint = '#d9dcda'; b.win = null; b.q = 0; }
    if (n === 'Rose Library') { if (b.w === 'pale' && b.e - b.g > 15) { b.w = 'brick'; b.tint = soft('#a8714f'); const v = [[3.5, 1.05, 0.34, 0.76], [2, 3, 0, 0]]; b.win = () => v; b.r = 'flat'; b.rtint = '#8d8a84'; } else if (up) { b.win = null; b.w = 'zinc'; b.tint = '#b9bdbe'; } }
    if (n === ENGEO && b.e - b.g < 14 && !b.n && !up) { b.w = 'glass'; b.tint = '#d4d8d8'; b.win = null; b.q = 0; } if (n === 'Bioscience Building' && !b.n && !up) { b.w = 'pale'; b.tint = '#d4d6d3'; const v = [[5, 2.0, 0.2, 0.7], [1, 4, 0, 0]]; b.win = () => v; }
    if (n === 'Memorial Hall' && b.w && !b.n && b.e - b.g > 6 && b.g > main(n).g + 5) { b.win = null; b.q = 1; }
    if (n === 'Hotel Madison' && !b.n && b.e - b.g < 14) { const v = [[4.6, 1.5, 0.16, 0.82], [1, 3, 0, 0]]; b.win = () => v; }
    if (['Hillside Hall', 'Bell Hall', 'McGraw-Long Hall'].includes(n) && b.e - b.g < 7) { const v = [[2.6, 0.95, 0.12, 0.93], [1, 1, 0, 0]]; b.win = () => v; }      // the lobby
    if (n in VILLAGE && b.e - b.g < 5) { b.win = null; b.q = 1; b.w = 'tan'; b.tint = '#a08a72'; }
  }
}
const VILLAGE = Object.fromEntries(['Frederikson Hall', 'Hanson Hall', 'Chappelear Hall', 'Weaver Hall', 'White Hall', 'Huffman Hall', 'Garber Hall', 'Dingledine Hall'].map(n => [n, 1])); for (const n in VILLAGE) LOOKS[n] = village;
const main = n => W.buildings.find(b => b.n === n), round = b => b.p.length > 17 && b.p.length < 23 && Math.abs((b.x1 - b.x0) - (b.z1 - b.z0)) < 0.8;

export function makeFacades({ paint, box, cyl, bar }) {
  const group = new THREE.Group(), shrubs = [], mat = stoneWork(), bush = (kind, x, z, s) => shrubs.push([kind, x, heightAt(x, z) - 0.05, z, s]);
  const hall = (name, dress, more) => {
    const all = W.buildings.filter(b => nameOf(b) === name), M = main(name); if (!M) return; const s = new Walls(M.g), g = [];
    const buried = (b, x, y) => { const [px, pz] = s.spot(x, 0.35); return all.some(o => o !== b && M.g + y > o.b - 0.05 && M.g + y < o.e && within(o.p, px, pz)); };
    if (dress) for (const b of all) b.p.forEach((_, i) => { s.wall(b.p, i); if (s.l > 0.3) dress(s, b, { l: s.l, top: b.e - M.g, low: Math.max(-1, b.b - M.g + 0.9), hid: (x, y) => buried(b, x, y), up: b.b > M.g + 3, i, g, M }); });
    more?.(s, M, g, all); if (s.i.length) g.push(s.geometry()); if (!g.length) return; for (const q of g) if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]);
    const m = new THREE.Mesh(mergeGeometries(g), mat); m.castShadow = m.receiveShadow = true; group.add(m);
  };
  const door = (d, g) => { const [x, z, nx, nz, y] = d, turn = Math.atan2(nx, nz); return { put: (...q) => { for (const o of q) g.push(o.rotateY(turn).translate(x, y, z)); }, add: (o, X, Y, Z) => { o.rotation.y = turn; o.position.set(x + nz * X + nx * Z, y + Y, z - nx * X + nz * Z); group.add(o); }, at: (X, Z) => [x + nz * X + nx * Z, z - nx * X + nz * Z], post: (X, Z, r, h = 6) => W.round.push({ x: x + nz * X + nx * Z, z: z - nx * X + nz * Z, r, h }) }; };
  // ---------- SHARED PIECES ----------
  const cap = (s, y, h, z, c, over = 0.05) => s.slab(-over, s.l + over, y - h, y, 0, z, c);
  // A wall of glass in a frame: nx panes across and ny up.
  const glazed = (s, x0, x1, y0, y1, nx, ny, frame = PALE, z = 0.1) => { s.slab(x0, x1, y0, y1, 0, z, frame); const w = (x1 - x0) / nx, h = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) s.pane(x0 + i * w + 0.05, x0 + (i + 1) * w - 0.05, y0 + j * h + 0.05, y0 + (j + 1) * h - 0.05, z + 0.02, GLASS); };
  // Glass with a panel at every floor, as on a stair tower or a corner lounge.
  const tower = (s, x0, x1, y0, floors, lh, { frame = PALE, panel = '#8f9294', nx = Math.max(1, Math.round((x1 - x0) / 1.4)), z = 0.12 } = {}) => { s.slab(x0, x1, y0, y0 + floors * lh, 0, z, frame); const w = (x1 - x0) / nx; for (let f = 0; f < floors; f++) { s.pane(x0, x1, y0 + f * lh, y0 + f * lh + 0.75, z + 0.01, panel); for (let i = 0; i < nx; i++) s.pane(x0 + i * w + 0.05, x0 + (i + 1) * w - 0.05, y0 + f * lh + 0.8, y0 + (f + 1) * lh - 0.06, z + 0.02, GLASS); } };
  const leaves = (put, w, h, z, frame) => { const n = Math.max(2, Math.round(w / 1.05)); put(box(w + 0.24, h + 0.16, 0.16, 0, h / 2, z, frame)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; put(box(w / n - 0.1, 2.16, 0.22, x, 1.1, z, GLASS)); if (h > 2.6) put(box(w / n - 0.1, h - 2.36, 0.22, x, (h + 2.24) / 2, z, GLASS)); put(box(0.05, 0.5, 0.34, x + (i % 2 ? -1 : 1) * (w / n / 2 - 0.13), 1.05, z, '#d5d8d8')); } };
  // The way in: glass doors under a flat canopy. posts: whether columns hold it up.
  const entry = (M, g, { w = 4.2, h = 2.9, deep = 2.6, over = 1.4, frame = PALE, roof = WHITE, posts = 0, post = 0.16, name, size = 0.6, ink = '#24272a', back, thick = 0.32, d = M.d, plants = true, floor = true } = {}) => {
    if (!d) return null; const D = door(d, g); leaves(D.put, w, h, 0.06, frame); D.put(box(w + over * 2, thick, deep + 0.3, 0, h + 0.26 + thick / 2, deep / 2, roof), box(w + over * 2 - 0.4, 0.03, deep - 0.2, 0, h + 0.245, deep / 2, '#efece2')); for (const x of [-w / 4, w / 4]) D.put(cyl(0.12, 0.12, 0.04, x, h + 0.22, deep * 0.55, LAMP, 12));
    if (floor) D.put(box(w + over * 2 - 0.2, 0.5, deep + 0.6, 0, -0.24, deep / 2 + 0.2, PAVER)); if (posts) for (const e of [-1, 1]) for (let i = 0; i < posts; i++) D.post(e * (w / 2 + over - 0.35), deep - 0.3 - i * (deep - 0.8), post, 3), D.put(cyl(post, post, h + 0.3, e * (w / 2 + over - 0.35), (h + 0.3) / 2, deep - 0.3 - i * (deep - 0.8), roof, 14));
    if (name) D.add(board([name], w + over * 2 - 0.6, size, ink, back || roof), 0, h + 0.26 + thick + size / 2, 0.3); if (plants) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) bush(['round', 'low', 'gold'][i], ...D.at(e * (w / 2 + over + 1.1 + i * 1.3), 1.0), 0.8); return D;
  };
  const facing = (s, d) => s.f[0] * d[2] + s.f[1] * d[3];
  const units = (g, M, list, y = M.e) => { for (const [x, z] of list) if (within(M.p, M.x + x, M.z + z)) g.push(box(2.6, 1.4, 1.9, M.x + x, y + 0.7, M.z + z, '#a4a8a8'), box(2.2, 0.1, 1.5, M.x + x, y + 1.45, M.z + z, '#7d8182')); };

  // ---------- ATLANTIC UNION BANK CENTER ----------
  hall('Atlantic Union Bank Center', (s, b, { l, top, up, hid, M }) => {
    const front = facing(s, M.d);
    if (up) { s.slab(-0.02, l + 0.02, top - 0.55, top + 0.8, 0, 0.14, '#cfd2d4'); if (front > 0.3) { s.pane(0, l, top - 6.4, top - 4.3, 0.05, '#77747f'); for (let x = 0.3; x < l; x += 0.6) s.pane(x, x + 0.26, top - 6.3, top - 4.4, 0.07, '#cfd2d4'); } return; }
    if (hid(l / 2, 4)) return; const deep = front > 0.25 ? 1.5 : 0.25; s.slab(-0.05, l + 0.05, top - 1.5, top + 0.85, 0, deep, '#dcdedd'); if (front > 0.25) s.pane(0, l, top - 1.52, top - 1.4, deep + 0.01, '#8d8f90');
    if (front > -0.2 && l > 4) { const n = Math.floor((l - 1.6) / 1.75), x0 = (l - n * 1.75) / 2; if (n > 1) glazed(s, x0, x0 + n * 1.75, 0.5, 4.1, n, 2, '#3a4144', 0.14); s.slab(0, l, -1, 0.45, 0, 0.22, '#9c8c76'); }
    else if (l > 9) { for (let x = 4; x < l - 3; x += 9) glazed(s, x - 1.6, x + 1.6, 1.2, 3.6, 3, 1, '#3a4144', 0.1); s.slab(0, l, 4.7, 5.0, 0, 0.08, '#d6c6a4'); }
  }, (s, M, g) => {
    // The way in: a deep white roof over a row of doors, between two tan walls, with the name along its edge.
    const D = door(M.d, g); D.put(box(27, 7.2, 0.3, 0, 3.6, 0.2, '#34393d')); for (let i = 0; i < 13; i++) { D.put(box(1.8, 2.5, 0.2, (i - 6) * 1.98, 1.3, 0.32, GLASS), box(1.8, 2.9, 0.2, (i - 6) * 1.98, 4.6, 0.32, GLASS), box(0.09, 6.4, 0.3, (i - 6.5) * 1.98, 3.2, 0.36, PALE)); } D.put(box(26, 0.3, 0.4, 0, 2.86, 0.36, PALE));
    D.put(box(33, 1.9, 9.6, 0, 8.1, 4.4, '#dfe1e0'), box(32, 0.06, 9.0, 0, 7.12, 4.4, '#b9ada0')); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) D.put(box(1.5, 0.05, 0.16, (i - 4) * 3.4, 7.07, 1.8 + j * 2.7, LAMP)); for (const e of [-1, 1]) { D.put(box(2.4, 7.2, 8.4, e * 14.9, 3.6, 4.0, '#b5a28a')); for (let i = 0; i < 6; i++) D.post(e * 14.9, 0.8 + i * 1.3, 1.25); } D.add(board(['ATLANTIC UNION BANK CENTER'], 24, 1.25, '#25282c', '#dfe1e0'), 0, 8.15, 9.24);
    D.put(box(36, 0.06, 15, 0, -0.01, 8, '#b7b2a6')); for (const e of [-1, 1]) { D.put(box(0.9, 0.55, 5.4, e * 19.4, 0.2, 8, '#c9b48f')); for (let i = 0; i < 4; i++) bush(i % 2 ? 'gold' : 'round', ...D.at(e * 21, 5.4 + i * 1.6), 0.9); }
    // The tall sign by the walk, with a dark screen.
    { const X = 27, Z = 17, [x, z] = D.at(X, Z), y = heightAt(x, z) - M.d[4]; D.put(box(3.4, 0.9, 1.5, X, y + 0.3, Z, '#c9b48f'), box(2.8, 6.4, 1.1, X, y + 3.6, Z, '#dcd9cf'), box(3.6, 0.5, 1.7, X, y + 7.0, Z, WHITE), box(2.1, 3.1, 1.16, X, y + 4.2, Z, '#3a1f6b')); }
    units(g, M, [[-30, 38], [-22, 44], [34, 30], [40, 22]], M.e);
  });

  // ---------- THE CONVOCATION CENTER ----------
  // Leaning concrete walls round a low flat roof, with a dark metal roof rising from the middle.
  hall('Convocation Center', null, (s, M, g, all) => {
    const P = M.p, n = P.length, T = M.e, tilt = 2.3, foot = Math.min(...P.map(q => heightAt(...q))) - 1.2, inset = d => P.map((q, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, v = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1, n1 = [(q[1] - a[1]) / u, -(q[0] - a[0]) / u], n2 = [(b[1] - q[1]) / v, -(b[0] - q[0]) / v], k = 1 + n1[0] * n2[0] + n1[1] * n2[1], m = Math.max(0.35, k); return [q[0] - (n1[0] + n2[0]) / m * d, q[1] - (n1[1] + n2[1]) / m * d]; });
    const I = inset(tilt), J = inset(tilt + 1.1), V = [], C = [], col = c => new THREE.Color(c).toArray(), tri = (a, b, c, k) => { V.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(...k); }, quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
    const G0 = M.g, at = (i, t) => { const y = T + (G0 - T) * t; return [I[i][0] + (P[i][0] - I[i][0]) * t, y, I[i][1] + (P[i][1] - I[i][1]) * t]; };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = at(i, 0), b = at(j, 0), c = at(j, 1), d = at(i, 1), con = col(CONCRETE); quad(b, a, d, c, con); quad(c, d, [d[0], foot, d[2]], [c[0], foot, c[2]], col('#8f8c83')); quad(a, b, [J[j][0], T, J[j][1]], [J[i][0], T, J[i][1]], col('#bbb8ad')); quad([J[i][0], T, J[i][1]], [J[j][0], T, J[j][1]], [J[j][0], T - 0.5, J[j][1]], [J[i][0], T - 0.5, J[i][1]], col('#77746c')); }
    for (const t of THREE.ShapeUtils.triangulateShape(J.map(q => new THREE.Vector2(...q)), [])) tri(...[t[0], t[2], t[1]].map(k => [J[k][0], T - 0.5, J[k][1]]), col('#4b4c4f'));
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); { const p = V; for (let k = 0; k < p.length; k += 9) { const ax = p[k + 3] - p[k], az = p[k + 5] - p[k + 2], bx = p[k + 6] - p[k], bz = p[k + 8] - p[k + 2], ny = az * bx - ax * bz; if (ny < -1e-3) for (let e = 0; e < 3; e++) { const m = p[k + 3 + e]; p[k + 3 + e] = p[k + 6 + e]; p[k + 6 + e] = m; } } q.attributes.position.array.set(p); } q.computeVertexNormals(); g.push(q);
    // Slim dark slits in the long walls, and glass doors under a concrete beam in the middle of the main ones.
    const ways = [M.d]; P.forEach((_, i) => { s.wall(P, i); const l = s.l, m = l / 2; if (l < 16 || s.inL && s.inR) return; const [dx, dz] = [M.d[0] - s.o[0], M.d[1] - s.o[1]], along = dx * s.r[0] + dz * s.r[1], own = Math.abs(dx * s.f[0] + dz * s.f[1]) < 1 && along > 0 && along < l; if (!own && l > 40) { const [x, z] = s.spot(m, 0); ways.push([x, z, s.f[0], s.f[1], Math.max(heightAt(x + s.f[0] * 2, z + s.f[1] * 2), G0 - 3)]); } const mid = own ? along : l > 40 ? m : -99;
      const H = T - G0, z = y => -tilt * y / H + 0.05; for (let x = 2.6; x < l - 2; x += 2.5) { if (Math.abs(x - mid) < 13) continue; const a = 1.2, b = H - 1.7; s.poly([[x, a, z(a)], [x + 0.62, a, z(a)], [x + 0.62, b, z(b)], [x, b, z(b)]], [0, 0.3, 0.95], '#33373b'); } });
    for (const d of ways) { const D = door(d, g), H = T - d[4]; D.put(box(21, H - 1.3, 0.4, 0, (H - 1.3) / 2, 0.2, '#2b2d30'), box(24.6, 1.5, 6.4, 0, H - 0.72, 0.6, '#b1aea3'), box(21, 0.05, 3.2, 0, H - 1.5, 2.0, '#8d8a80')); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) D.post(e * 11.6, 0.6 + i * 1.2, 1.2); for (const e of [-1, 1]) D.put(paint(new THREE.ExtrudeGeometry(new THREE.Shape([[-1, -1], [5.0, -1], [3.6, H], [-2.6, H]].map(v => new THREE.Vector2(...v))), { depth: 2.4, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(e * 11.6 + 1.2, 0, 0), CONCRETE)); for (let i = 0; i < 10; i++) D.put(box(1.8, 2.3, 0.2, (i - 4.5) * 2.02, 1.2, 0.44, GLASS), box(1.8, Math.max(0.6, H - 4.4), 0.2, (i - 4.5) * 2.02, 2.7 + (H - 4.4) / 2, 0.44, GLASS), box(0.06, 0.8, 0.3, (i - 4.5) * 2.02 + 0.7, 1.1, 0.52, '#c8cccc'));
      for (let i = 0; i < 6; i++) D.put(cyl(0.13, 0.13, 0.05, (i - 2.5) * 3.4, H - 1.55, 2.0, LAMP, 10)); D.put(box(23, 0.1, 6, 0, -0.02, 4.4, '#b5b0a3')); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) bush(['round', 'gold', 'low', 'round'][i], ...D.at(e * (14.2 + i * 1.5), 1.6), 0.9); }
    { const D = door(M.d, g), up = all.find(b => !b.n); D.add(board(['CONVOCATION CENTER'], 13, 0.85, '#2b2e31', '#b1aea3'), 0, T - M.d[4] - 0.7, 3.83); if (up) for (const e of [-1, 1]) g.push(box(3, 1.6, 2.4, up.x + e * 26, M.e - 0.2 + 0.6, up.z + (e > 0 ? 34 : -40), '#8b8d8c')); }
  });

  // ---------- THE RECREATION CENTER, AWAY FROM ITS FRONT ----------
  hall(UREC, (s, b, { l, top, up, hid, M }) => { const U = W.urec, [mx, mz] = s.spot(l / 2, 0), lx = Math.cos(U.yaw) * (mx - U.mid[0]) - Math.sin(U.yaw) * (mz - U.mid[1]); if (up || l < 3 || facing(s, [0, 0, Math.sin(U.yaw), Math.cos(U.yaw)]) > 0.9 && Math.abs(lx) < 39) return; const h = top; s.slab(-0.05, l + 0.05, h - 0.5, h + 0.1, 0, 0.5, '#33312d'); if (hid(l / 2, h - 2)) return; const n = Math.floor((l - 1) / 2.2); if (n > 1) glazed(s, (l - n * 2.2) / 2, (l + n * 2.2) / 2, h - 2.7, h - 0.6, n, 2, '#454b49', 0.16); s.slab(0, l, h - 3.05, h - 2.7, 0, 0.3, '#e8dfca'); s.slab(0, l, -1.5, 0.7, 0, 0.35, '#b8a684'); for (let x = 3; x < l - 2; x += 7.4) { s.slab(x - 0.5, x + 0.5, 1.5, h - 3.6, 0, 0.1, '#e8dfca'); s.pane(x - 0.4, x + 0.4, 1.6, h - 3.7, 0.12, GLASS); } });

  // ---------- GODWIN HALL ----------
  hall('Godwin Hall', (s, b, { l, top, up, hid, M }) => {
    s.slab(-0.06, l + 0.06, top - 1.5, top + 0.85, 0, 0.42, '#3d4045'); if (up || l < 2) return; const n = Math.max(1, Math.round(l / 5.2)), w = l / n, busy = l > 25 && facing(s, M.d) > -0.5;
    for (let i = 0; i <= n; i++) if (!hid(Math.min(l - 0.1, Math.max(0.1, i * w)), 6)) s.slab(i * w - 0.42, i * w + 0.42, 3.4, top - 1.5, 0, 0.42, BRICK);
    if (hid(l / 2, 2)) return; s.slab(0, l, 3.05, 3.45, 0, 0.55, '#d5cfbf'); s.slab(0, l, -1.5, 0.4, 0, 0.12, '#bdb6a5');
    for (let i = 0; i < n; i++) { const m = (i + 0.5) * w; if (hid(m, 1.5)) continue; glazed(s, m - w * 0.36, m + w * 0.36, 0.5, 2.9, 3, 1, '#4a4d50', 0.08); if (!hid(m, 7)) for (const e of [-1, 1]) for (const y of busy ? [4.4, 7.6] : [7.4]) { const x = m + e * w * 0.17; s.slab(x - 0.42, x + 0.42, y - 0.1, y + 2.0, 0, 0.06, '#d5cfbf'); s.pane(x - 0.33, x + 0.33, y, y + 1.9, 0.08, GLASS); } }
  }, (s, M, g) => { const D = entry(M, g, { w: 7.4, h: 3.0, deep: 3.4, over: 1.8, frame: '#4a4d50', roof: '#d5cfbf', posts: 1, post: 0.24 }); D.put(box(10.5, 6.2, 0.7, 0, 6.6, 0.3, BRICK)); for (const e of [-1, 0, 1]) D.put(box(2.1, 4.6, 0.12, e * 3.1, 6.5, 0.72, '#45208a'), box(1.7, 0.5, 0.14, e * 3.1, 7.8, 0.74, '#d3ba7a')); D.add(board(['GODWIN HALL'], 7.6, 0.6, '#2c2e31', '#d5cfbf'), 0, 3.58 + 0.12, 3.62); units(g, M, [[-22, 8], [-16, 12], [18, -20], [24, -14]]); });

  // ---------- SKYLINE'S RESIDENCE HALLS ----------
  for (const name of ['Chandler Hall', 'Chesapeake Hall', 'Shenandoah Hall']) hall(name, (s, b, { l, top, hid, M }) => {
    const lh = b.lh, tall = top > 12, floors = Math.round((b.e - b.g) / lh);
    if (!tall) {      // the glass lobby between the two wings
      if (l < 1.5 || hid(l / 2, 3)) return; cap(s, top + 0.8, 0.9, 0.7, WHITE); s.slab(0, l, 3.2, 3.9, 0, 0.3, '#cfc3a8'); const n = Math.max(1, Math.floor((l - 0.5) / 1.7)); glazed(s, 0.25, l - 0.25, 0.3, 3.1, n, 2, PALE, 0.12); glazed(s, 0.25, l - 0.25, 4.0, top - 0.4, n, 1, PALE, 0.12); return;
    }
    cap(s, top + 0.8, 0.55, 0.22, '#e2dac8'); if (l < 1.2) return; if (!hid(l / 2, 1)) s.slab(0, l, -1.5, 0.35, 0, 0.18, '#a8a398');
    // Where a wing ends: a lounge with a glass corner on every floor, beside plum-coloured brick.
    if (l > 5 && l < 19 && !s.inL && !s.inR && !hid(l / 2, 8)) { const w = Math.min(5.4, l * 0.42); tower(s, l - w - 0.1, l + 0.12, 0.4, floors, lh, { panel: '#d9d0bc' }); s.slab(l - w - 1.9, l - w - 0.1, 0, top + 1.6, 0, 0.35, '#84706c'); if (name === 'Shenandoah Hall') tower(s, 0.8, 2.6, 0.4, floors, lh, { panel: '#3c4043', frame: DARK }); }
    else if (l > 30) { for (const x of [l * 0.5]) if (!hid(x, 8)) tower(s, x - 1.3, x + 1.3, 0.4, floors, lh, { panel: '#8b8f92' }); if (!s.inR && !hid(1.6, 8)) tower(s, -0.12, 3.4, 0.4, floors, lh, { panel: '#d9d0bc' }); }
  }, (s, M, g, all) => { entry(M, g, { w: 4.8, deep: 3.2, posts: 1, roof: WHITE, name: null }); for (const b of all) if (b.e - b.g > 12) units(g, b, [[0, -9], [1.5, 6], [-1, 18]], b.e - 0.1); });

  // ---------- PAUL JENNINGS HALL ----------
  hall('Paul Jennings Hall', (s, b, { l, top, hid, M }) => {
    const lh = b.lh, floors = Math.round((b.e - b.g) / lh); if (b.e - b.g < 12) { if (l < 1.5 || hid(l / 2, 3)) return; s.slab(-1.2, l + 1.2, top + 0.1, top + 0.95, 0, 2.2, WHITE); const n = Math.max(1, Math.floor((l - 0.4) / 1.6)); glazed(s, 0.2, l - 0.2, 0.3, 3.7, n, 2, DARK, 0.12); s.slab(0, l, 3.7, 4.3, 0, 0.3, '#b7b3a8'); glazed(s, 0.2, l - 0.2, 4.3, top, n, 2, DARK, 0.12); return; }
    if (l < 0.8) return; s.slab(-0.6, l + 0.6, top + 0.35, top + 0.8, 0, 0.8, WHITE); if (hid(l / 2, 2)) return; s.slab(0, l, -2, 0.3, 0, 0.16, '#8f8b83');
    if (l > 8 && l < 21 && !s.inL && !s.inR) { s.slab(0, l * 0.36, 0.3, top + 0.3, 0, 0.1, '#77716c'); tower(s, l * 0.36, l * 0.78, 0.3, floors, lh, { panel: '#b8bbba', nx: 4 }); }
    // White panels where the wings meet, and round every few windows.
    else if (l > 10) { if (s.inR || s.inL) { const x0 = s.inR ? l - 5.4 : 0.1; s.slab(x0, x0 + 5.3, 0.3, top + 0.3, 0, 0.1, WHITE); for (let f = 0; f < floors; f++) for (const e of [1.1, 3.0]) { s.slab(x0 + e - 0.05, x0 + e + 1.35, f * lh + 0.85, f * lh + 2.75, 0.1, 0.15, DARK); s.pane(x0 + e + 0.03, x0 + e + 1.27, f * lh + 0.93, f * lh + 2.67, 0.17, GLASS); } } s.slab(0, l, lh * (floors - 1) + 0.0, lh * (floors - 1) + 0.28, 0, 0.12, WHITE); }
  }, (s, M, g) => { entry(M, g, { w: 5.2, deep: 3.4, posts: 1, name: 'PAUL JENNINGS HALL', size: 0.55 }); units(g, M, [[-6, 3], [0, 5]]); const D = door(M.d, g); for (let i = 0; i < 7; i++) D.put(paint(new THREE.IcosahedronGeometry(0.7 + (i % 3) * 0.2, 0).scale(1.3, 0.75, 1).rotateY(i).translate(7.5 + i * 1.25, 0.25, 6 + Math.sin(i * 1.3) * 1.2), '#a49a89')); });

  // ---------- E-HALL ----------
  hall(EHALL, (s, b, { l, top, hid, M }) => {
    if (round(b)) { s.slab(-0.02, l + 0.02, top - 0.7, top + 0.9, 0, 0.2, WHITE); if (!hid(l / 2, 1)) s.slab(0, l, 3.6, 4.1, 0, 0.16, WHITE); return; } if (l < 0.6) return; s.slab(-0.05, l + 0.05, top + 0.1, top + 0.85, 0, 0.6, WHITE); if (hid(l / 2, 2)) return; s.slab(0, l, -2, 0.5, 0, 0.2, '#a38c67'); const n = Math.round(l / 6.2); for (let i = 0; i <= n && l > 8; i++) s.slab(i * l / n - 0.3, i * l / n + 0.3, 0.5, top, 0, 0.22, '#d3bf98');
  }, (s, M, g, all) => {
    const R = all.find(round); if (!R) return; const r = (R.x1 - R.x0) / 2, ring = (r0, r1, y, h, c) => { const q = new THREE.ExtrudeGeometry(Object.assign(new THREE.Shape().absarc(0, 0, r1, 0, Math.PI * 2), { holes: [new THREE.Path().absarc(0, 0, r0, 0, Math.PI * 2, true)] }), { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2).translate(R.x, y, R.z); g.push(paint(q, c)); };
    ring(r + 1.7, r + 2.7, R.e - 0.4, 0.22, WHITE); ring(r + 0.4, r + 1.1, R.e - 0.4, 0.22, WHITE); ring(r - 0.6, r + 0.5, R.e + 1.9, 0.3, WHITE); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), p = k => [R.x + c * k, R.z + q * k]; const [x0, z0] = p(r - 0.1), [x1, z1] = p(r + 2.6); g.push(bar([x0, R.e - 1.3, z0], [x1, R.e - 0.3, z1], 0.07, WHITE, 6), bar([x0, R.e + 0.6, z0], [x0, R.e + 2.0, z0], 0.06, WHITE, 6)); }
    entry(M, g, { w: 5, deep: 4, posts: 2, post: 0.2, roof: '#d9ceb2', name: 'E-HALL', size: 0.7 }); units(g, M, [[-18, 10], [-10, 16], [-22, 22]]);
  });

  // ---------- FESTIVAL ----------
  hall(FEST, (s, b, { l, top, up, hid, M }) => {
    if (round(b)) { s.slab(-0.03, l + 0.03, top - 2.3, top + 0.9, 0, 0.55, '#dfe0dc'); s.slab(-0.02, l + 0.02, -2, 0.6, 0, 0.3, '#cfc8b6'); return; } cap(s, top + 0.8, up ? 0.5 : 0.7, 0.35, '#e0dbcd'); if (up || l < 2 || hid(l / 2, 2)) return; s.slab(0, l, -2, 0.4, 0, 0.18, '#b3a98f'); if (l > 24) { const m = l / 2; glazed(s, m - 4, m + 4, 0.5, top - 0.5, 6, 5, PALE, 0.16); }
  }, (s, M, g, all) => { entry(M, g, { w: 6.2, deep: 4.2, posts: 1, post: 0.22, roof: '#dfe0dc', name: 'FESTIVAL', size: 0.65 }); const up = all.find(b => b.b > M.g + 3); if (up) units(g, up, [[-6, 0], [4, 6]], up.e); units(g, M, [[-20, 26], [18, 30]]); });

  // ---------- KING HALL ----------
  hall('King Hall', (s, b, { l, top, up, hid, M }) => {
    if (up) return cap(s, top + 0.8, 0.4, 0.2, WHITE); if (b.e - b.g > 20) return; if (l < 0.8) return; cap(s, top + 0.8, 0.8, 0.3, '#e2d9c3'); if (hid(l / 2, 2)) return; s.slab(0, l, -4, 0.4, 0, 0.2, '#cfc5ac'); if (l > 30 && !hid(l * 0.35, 8)) tower(s, l * 0.35 - 2.2, l * 0.35 + 2.2, 0.4, 4, b.lh, { panel: '#5e6466' });
  }, (s, M, g, all) => {
    // The open bell tower: four square legs that carry on up past the roof, joined by pale beams.
    const T = all.find(b => b.e - b.g > 20), D = entry(M, g, { w: 5.6, h: 3.1, deep: 3.6, posts: 1, post: 0.3, roof: '#e2d9c3' }); if (T) { const y = T.g, X = T.x, Z = T.z, h = T.e - T.g, half = (T.x1 - T.x0) / 2 + 0.3, tan = '#b6a68c', pale = '#e2dac6'; for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(box(2.1, h + 2, 2.1, X + a * (half - 0.6), y + h / 2 - 1, Z + b * (half - 0.6), tan), box(2.4, 6.2, 2.4, X + a * (half - 0.6), y + 2.1, Z + b * (half - 0.6), pale));
      for (const [k, t] of [[6.2, 1.9], [13.2, 1.0], [18.6, 1.0], [h - 0.2, 1.4]]) g.push(box(half * 2 + 1.5, t, half * 2 + 1.5, X, y + k, Z, pale)); g.push(box(half * 1.7, 2.4, half * 1.7, X, y + h + 1.6, Z, pale), box(half * 1.2, 1.2, half * 1.2, X, y + h + 3.2, Z, pale)); for (const [dx, dz] of [[-1, 0], [0, 1]]) { const q = board(['KING HALL'], 6.4, 1.1, '#2b2d30', '#e2dac6'); q.rotation.y = Math.atan2(dx, dz); q.position.set(X + dx * (half + 0.77), y + 6.25, Z + dz * (half + 0.77)); group.add(q); } }
    units(g, M, [[10, 14], [16, 6]]);
  });
  // The tower's legs replace its walls.
  // ---------- THE SCIENCE BUILDINGS ----------
  for (const name of [ENGEO, PHYS, 'Bioscience Building']) hall(name, (s, b, { l, top, up, hid, M }) => {
    cap(s, top + 0.8, up ? 0.4 : 0.8, up ? 0.2 : 0.3, '#e4dcc8'); if (up || l < 1 || hid(l / 2, 5)) return; const lh = b.lh, floors = Math.round((b.e - b.g) / lh); if (b.w === 'glass') { cap(s, top + 0.8, 1.6, 0.9, '#dcdedb'); return; } s.slab(0, l, -4, 0.5, 0, 0.2, '#b7a27d'); if (b.w === 'pale') return;
    if (l > 9 && l < 24 && !s.inL && !s.inR) { tower(s, l * 0.2, l * 0.2 + 1.9, 0.5, floors, lh, { panel: '#50575b', frame: '#d8d2c2' }); tower(s, l - 1.5, l + 0.12, 0.5, floors, lh, { panel: '#50575b', frame: '#d8d2c2', nx: 1 }); } else if (l > 30) for (const t of [0.27, 0.73]) if (!hid(l * t, 8)) tower(s, l * t - 1.5, l * t + 1.5, 0.5, floors, lh, { panel: '#50575b', frame: '#d8d2c2' });
  }, (s, M, g, all) => {
    if (name !== 'Bioscience Building') { entry(M, g, { w: 5.2, deep: 3.6, posts: 1, post: 0.22, roof: '#e4dcc8' }); const up = all.find(b => b.b > M.g + 3); if (up) { g.push(cyl(0.1, 0.1, 4, up.x, up.e + 2, up.z, STEEL, 8)); if (name === PHYS) g.push(paint(new THREE.SphereGeometry(1.5, 16, 8, 0, 6.2832, 0, 1.2).rotateX(2.2).translate(up.x + 1, up.e + 2.4, up.z), '#d9dbda')); } return; }
    // Bioscience's front: four storeys of glass under a wide white roof held up by two tall columns.
    const D = door(M.d, g), h = Math.min(17, M.e - M.d[4] - 1); D.put(box(12.4, h, 0.5, 0, h / 2, 0.2, '#d8dad8')); for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) D.put(box(1.86, h / 8 - 0.16, 0.56, (i - 2.5) * 2.02, h / 8 * (j + 0.5), 0.24, j % 2 ? GLASS : j ? '#5d7f95' : GLASS)); D.put(box(17, 0.7, 6.4, 0, h + 0.6, 2.8, WHITE), box(16.4, 0.05, 5.8, 0, h + 0.23, 2.8, '#d6d3c8')); for (const e of [-1, 1]) D.post(e * 7.2, 5, 0.36), D.put(cyl(0.34, 0.34, h + 0.4, e * 7.2, h / 2, 5.0, WHITE, 20)); leaves(D.put, 4.2, 2.7, 0.6, PALE); D.put(box(8, 0.26, 2.4, 0, 3.1, 1.6, WHITE), box(16, 0.12, 6.6, 0, -0.02, 3, PAVER)); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) bush(['low', 'gold', 'round', 'low', 'plum'][i], ...D.at(e * (4 + i * 1.5), 7.4), 0.8);
  });

  // ---------- ROSE LIBRARY ----------
  hall('Rose Library', (s, b, { l, top, up, hid, M }) => {
    if (up) return cap(s, top + 0.8, 0.4, 0.2, PALE); if (b.w === 'brick') { cap(s, top + 0.8, 0.7, 0.35, '#e0d3bb'); const n = Math.round(l / 3.5); if (l > 6) for (let i = 0; i <= n; i++) s.slab(i * l / n - 0.16, i * l / n + 0.16, 11.3, top - 0.7, 0, 0.14, '#b98262'); if (!hid(1, 16)) tower(s, -0.1, 2.6, 11.4, 2, 4.2, { panel: '#8b6a55' }); return; }
    if (l < 0.6 || hid(l / 2, 4)) return; s.slab(-0.1, l + 0.1, top - 0.2, top + 1.5, 0, 0.5, '#e6e8e7'); s.slab(0, l, 4.9, 5.3, 0, 0.9, '#e6e8e7'); s.slab(0, l, -2, 0.35, 0, 0.2, '#b5b7b4');
  }, (s, M, g) => { const D = entry(M, g, { w: 6, h: 3.4, deep: 6, over: 3, posts: 2, post: 0.24, roof: '#e6e8e7', thick: 0.5, name: 'ROSE LIBRARY', size: 0.7 }); D.put(box(1.1, 13.2, 7.5, -7.2, 5.8, 3.4, '#e6e8e7'), box(12, 0.45, 5.4, -1.4, 8.6, 2.6, '#a98468')); for (let i = 1; i < 6; i++) D.put(box(1.14, 0.05, 7.54, -7.2, i * 2.2, 3.4, '#c4c7c6')); });

  // ---------- LEEOLOU, THE POWER PLANTS, THE HUB AND THE BOOKSTORE ----------
  hall('Leeolou Alumni Center', (s, b, { l, top, hid }) => { if (l < 1) return; cap(s, top + 0.8, 0.7, 0.4, WHITE); if (hid(l / 2, 2)) return; s.slab(0, l, -2, 0.4, 0, 0.16, '#a9aaa5'); if (l > 12) glazed(s, 1, 6.6, 0.5, top - 1, 4, 4, DARK, 0.14); }, (s, M, g) => { entry(M, g, { w: 4.4, h: 3.1, deep: 4.4, over: 2, posts: 1, post: 0.3, roof: '#e2e3df', thick: 1.0, name: null }); const D = door(M.d, g); D.add(board(['LEEOLOU ALUMNI CENTER'], 7.2, 0.6, '#2b2d30', '#e2e3df'), 0, 3.86, 4.57); });
  hall('East Campus Power Plant', (s, b, { l, top }) => { if (l < 1) return; cap(s, top + 0.8, 0.5, 0.2, '#7f8486'); s.slab(0, l, -2, 2.2, 0, 0.15, '#9c978b'); for (let x = 5; x < l - 4; x += 9) { s.slab(x - 1.9, x + 1.9, 4.6, 6.8, 0, 0.1, '#6d7274'); for (let y = 4.75; y < 6.7; y += 0.3) s.slab(x - 1.8, x + 1.8, y, y + 0.14, 0.1, 0.18, '#989da0'); } }, (s, M, g) => {
    entry(M, g, { w: 2.2, deep: 1.8, over: 0.8, roof: '#7f8486', plants: false }); const D = door(M.d, g); D.put(box(4.6, 4.4, 0.2, 9, 2.2, 0.1, '#6f7577')); for (let i = 0; i < 9; i++) D.put(box(4.5, 0.06, 0.24, 9, 0.4 + i * 0.46, 0.12, '#8d9395')); for (const [x, h, r] of [[-6, 13, 1.1], [-1, 13, 1.1], [6, 9, 0.7]]) g.push(cyl(r, r, h, M.x + x, M.e + h / 2 - 0.5, M.z, '#c3beb0', 20), cyl(r + 0.2, r + 0.2, 0.7, M.x + x, M.e + h - 0.6, M.z, '#8d8a80', 20), cyl(r + 0.12, r + 0.12, 0.3, M.x + x, M.e + h * 0.5, M.z, '#8d8a80', 20)); units(g, M, [[12, 8], [-14, 10]]); });
  hall('Power Plant', (s, b, { l, top }) => { if (l > 1) { cap(s, top, 0.4, 0.3, WHITE); s.slab(0, l, -2, 1.0, 0, 0.14, STONE); } }, (s, M, g) => { entry(M, g, { w: 1.9, deep: 1.6, over: 0.6, plants: false }); const D = door(M.d, g); D.put(box(4, 3.8, 0.2, 8, 1.9, 0.1, '#dcd8cc')); for (let i = 0; i < 7; i++) D.put(box(3.9, 0.06, 0.24, 8, 0.4 + i * 0.5, 0.12, '#b9b4a6')); });
  hall('The Hub', (s, b, { l, top, hid }) => { if (l < 2 || hid(l / 2, 2)) return; s.slab(0, l, -2, 1.0, 0, 0.2, BRICK); cap(s, top, 0.35, 0.25, WHITE); const n = Math.floor((l - 2) / 5); for (let i = 0; i < n; i++) { const x = l * (i + 0.5) / n; glazed(s, x - 1.5, x + 1.5, 1.4, 3.4, 3, 1, DARK, 0.1); } }, (s, M, g) => entry(M, g, { w: 4.2, deep: 3, posts: 1, name: 'THE HUB', size: 0.6 }));
  hall('Bookstore', (s, b, { l, top, hid }) => {
    if (l < 1.5) return; cap(s, top, 0.5, 0.4, WHITE); if (hid(l / 2, 2)) return; s.slab(0, l, 3.4, 3.8, 0, 0.12, '#d8d0be'); s.slab(0, l, -1.5, 0.5, 0, 0.14, '#cbc3b1');
    if (!b.n) { const m = l / 2; for (const [y, h] of [[0.7, 2.4], [5.0, 3.0]]) { s.slab(m - 2.2, m + 2.2, y - 0.2, y + h, 0, 0.1, WHITE); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) s.pane(m - 2.05 + i * 1.04, m - 2.05 + i * 1.04 + 0.94, y + j * h / 2, y + (j + 1) * h / 2 - 0.08, 0.12, GLASS); s.fan(m, y + h, 0, 2.2, 0, Math.PI, 0.1, y > 3 ? WHITE : '#d8d0be', 14); if (y > 3) for (let k = 0; k < 6; k++) s.fan(m, y + h + 0.06, 0.2, 2.0, k * Math.PI / 6 + 0.04, (k + 1) * Math.PI / 6 - 0.04, 0.12, GLASS, 2); } }
  }, (s, M, g) => entry(M, g, { w: 3.6, deep: 2.4, posts: 1, name: 'BOOKSTORE', size: 0.6 }));

  // ---------- HILLSIDE ----------
  // Brick below, pale panels above with slim dark windows, and open brick stairs at the ends.
  for (const name of ['Hillside Hall', 'Bell Hall', 'McGraw-Long Hall']) hall(name, (s, b, { l, top, hid, M }) => {
    const e = b.e - M.g, i = b.p.findIndex(p => Math.hypot(p[0] - s.o[0], p[1] - s.o[1]) < 0.01), t0 = b.t?.[i] ?? b.e, t1 = b.t?.[(i + b.p.length - 1) % b.p.length] ?? b.e, slope = Math.abs(t0 - t1) > 0.05, low = e < 7;
    if (!slope) { s.slab(-0.4, l + 0.4, e - 0.05, e + 0.22, 0, 0.55, BRONZE); if (!low && l > 6 && !hid(l / 2, 5)) s.slab(0, l, b.lh - 0.06, b.lh + 0.16, 0, 0.1, '#6d655c'); return; }
    // half of an end wall, up to the ridge
    s.poly([[0, -2, 0.1], [l, -2, 0.1], [l, t1 - M.g, 0.1], [0, t0 - M.g, 0.1]], [0, 0, 1], BRICK); const hi = t0 > t1 ? 0 : l, out = t0 > t1 ? 1 : -1;
    if (low) { const x0 = hi + out * 0.2, x1 = hi + out * (l - 0.9), n = 3; for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n + out * 0.1, c = x0 + (x1 - x0) * (k + 1) / n - out * 0.1, y = q => Math.min(t0, t1) - M.g + Math.abs(t0 - t1) * (1 - Math.abs(q - hi) / l) - 0.9; const A = Math.min(a, c), C = Math.max(a, c); s.poly([[A, 0.7, 0.16], [C, 0.7, 0.16], [C, y(C), 0.16], [A, y(A), 0.16]], [0, 0, 1], GLASS); } return; }
    if (hid(hi + out * 1.5, 4)) return; const floors = Math.round(e / b.lh), w = l * 0.72, x0 = Math.min(hi, hi + out * w), x1 = Math.max(hi, hi + out * w); s.pane(x0, x1, 0, e - 0.3, 0.13, '#26221f'); for (let f = 0; f <= floors - 1; f++) { s.slab(x0, x1, f * b.lh - 0.16, f * b.lh + 0.1, 0.1, 0.6, '#b8b2a5'); s.slab(x0, x1, f * b.lh + 0.1, f * b.lh + 1.0, 0.45, 0.6, BRICK); } s.slab(hi - 0.2, hi + 0.2, -1, e, 0.1, 0.62, BRICK);
  }, (s, M, g, all) => {
    const L = all.find(b => b.e - b.g < 7), D = entry(M, g, { w: 2.6, deep: 2.2, over: 0.9, frame: BRONZE, roof: BRONZE, plants: false }); if (L) { const [a, c] = [L.p[0], L.p[3]], x = L.x * 0.55 + a[0] * 0.45, z = L.z * 0.55 + a[1] * 0.45; g.push(box(1.9, 6.4, 1.3, x, L.e + 0.9, z, BRICK), box(2.1, 0.3, 1.5, x, L.e + 4.2, z, '#5c3a30'), box(0.5, 0.5, 0.5, x - 0.4, L.e + 4.5, z, '#8a4a36'), box(0.5, 0.5, 0.5, x + 0.4, L.e + 4.5, z, '#8a4a36')); L.p.forEach((_, i) => { s.wall(L.p, i); for (let q = 1.5; q < s.l - 1; q += 2.4) { const [bx, bz] = s.spot(q, 1.4); if (!W.buildings.some(b => (b.n === name || b.o === name) && within(b.p, bx, bz))) bush(['round', 'low', 'plum', 'gold'][Math.round(q) % 4], bx, bz, 0.9); } }); }
    // A run of white arches over the walk to the door.
    for (let i = 0; i < 4; i++) { const Z = 3.2 + i * 1.7; D.put(paint(new THREE.TorusGeometry(2.4, 0.06, 6, 16, Math.PI).scale(1, 0.38, 1).translate(0, 2.7, Z), '#4b4f54')); for (const e of [-1, 1]) D.put(box(0.1, 2.9, 0.1, e * 2.4, 1.25, Z, '#4b4f54')); }
  });

  // ---------- THE VILLAGE ----------
  // Three brick wings with shallow roofs and deep white eaves, and a low stone lounge with a glass gable.
  for (const name in VILLAGE) hall(name, (s, b, { l, hid, M }) => {
    const e = b.e - M.g, i = b.p.findIndex(p => Math.hypot(p[0] - s.o[0], p[1] - s.o[1]) < 0.01), t0 = (b.t?.[i] ?? b.e) - M.g, t1 = (b.t?.[(i + b.p.length - 1) % b.p.length] ?? b.e) - M.g, low = e < 5;
    if (Math.abs(t0 - t1) < 0.05) { s.slab(-0.5, l + 0.5, e - 0.32, e + 0.02, 0, 0.55, '#e3e1d9'); if (!hid(l / 2, 0.5)) s.slab(0, l, -2, 0.25, 0, 0.1, '#a39c8e'); return; }
    const y = x => t0 + (t1 - t0) * x / l; s.poly([[0, y(0) - 0.32, 0.55], [l, y(l) - 0.32, 0.55], [l, y(l) + 0.04, 0.55], [0, y(0) + 0.04, 0.55]], [0, 0, 1], '#e3e1d9'); s.poly([[0, y(0) - 0.32, 0], [l, y(l) - 0.32, 0], [l, y(l) - 0.32, 0.55], [0, y(0) - 0.32, 0.55]], [0, -1, 0], '#cfccc2');
    if (!low) { s.poly([[0, e - 0.02, 0.04], [l, e - 0.02, 0.04], [l, y(l) - 0.32, 0.04], [0, y(0) - 0.32, 0.04]], [0, 0, 1], soft('#8c5342')); return; } if (hid(l / 2, 1.5)) return;
    const n = Math.max(2, Math.round(l / 1.5)); for (let k = 0; k < n; k++) { const a = l * k / n + 0.07, c = l * (k + 1) / n - 0.07; s.poly([[a, 0.75, 0.1], [c, 0.75, 0.1], [c, y(c) - 0.5, 0.1], [a, y(a) - 0.5, 0.1]], [0, 0, 1], GLASS); } s.poly([[0, 0.5, 0.05], [l, 0.5, 0.05], [l, y(l) - 0.32, 0.05], [0, y(0) - 0.32, 0.05]], [0, 0, 1], '#3b332c');
  }, (s, M, g, all) => { entry(M, g, { w: 2.4, h: 2.4, deep: 2.0, over: 0.9, frame: WHITE, roof: '#e3e1d9', thick: 0.24, plants: false }); const L = all.find(b => b.e - b.g < 5); if (L) L.p.forEach((_, i) => { s.wall(L.p, i); for (let q = 1; q < s.l - 0.6; q += 1.9) { const [bx, bz] = s.spot(q, 1.3); if (!all.some(b => within(b.p, bx, bz)) && Math.hypot(bx - M.d[0], bz - M.d[1]) > 3.4) bush(['low', 'round', 'low', 'juniper'][(i + Math.round(q)) % 4], bx, bz, 0.8); } }); });

  hall('Potomac Hall', (s, b, { l, top, hid, M }) => {
    const lh = b.lh, floors = Math.round((b.e - b.g) / lh); cap(s, top + 0.05, 0.6, 0.6, WHITE); s.slab(0, l, -2, 0.5, 0, 0.14, '#b9b1a0'); s.slab(0, l, lh * (floors - 1) - 0.1, lh * (floors - 1) + 0.12, 0, 0.1, '#cfc6b2');
    const white = (x0, x1) => { s.slab(x0, x1, 0.4, top - 0.5, 0, 0.22, WHITE); const n = Math.max(2, Math.round((x1 - x0) / 1.5)), w = (x1 - x0) / n; for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) s.pane(x0 + i * w + 0.12, x0 + (i + 1) * w - 0.12, f * lh + 0.95, f * lh + 2.9, 0.24, GLASS); };
    if (l < 21 && !s.inL && !s.inR) white(l / 2 - 4.2, l / 2 + 4.2); else if (l > 30) { white(l / 2 - 1.9, l / 2 + 1.9); if (l > 45) for (const t of [0.2, 0.8]) white(l * t - 1.2, l * t + 1.2); }
  }, (s, M, g) => {
    // The long white porch in the courtyard, and one over the front door.
    let k = 0, best = 0; M.p.forEach((_, i) => { s.wall(M.p, i); if (s.inL && s.inR && s.l > best) { best = s.l; k = i; } }); const [court] = [(() => { s.wall(M.p, k); const [x, z] = s.spot(s.l / 2, 0); return [x, z, s.f[0], s.f[1], Math.max(M.g, heightAt(x + s.f[0] * 3, z + s.f[1] * 3))]; })()]; entry(M, g, { w: 4.4, deep: 3.2, posts: 1, post: 0.22, name: 'POTOMAC HALL', size: 0.55 });
    const D = entry(M, g, { d: court, w: 5, deep: 3.4, over: 1.6, posts: 1, post: 0.24, thick: 0.7, plants: false }); for (const e of [-1, 1]) { D.put(box(7.2, 0.4, 3.0, e * 7.9, 3.2, 1.6, WHITE), box(7.2, 0.4, 3.4, e * 7.9, -0.18, 1.7, PAVER)); for (let i = 0; i < 3; i++) D.put(cyl(0.18, 0.18, 3.1, e * (5 + i * 3), 1.55, 2.9, WHITE, 14)); for (let i = 0; i < 4; i++) bush(['gold', 'round', 'gold', 'low'][i], ...D.at(e * (5.4 + i * 1.8), 4.4), 0.85); }
  });
  hall('Cardinal House', (s, b, { l, top }) => { if (l > 1) cap(s, top, 0.3, 0.3, WHITE); }, (s, M, g) => entry(M, g, { w: 2, deep: 1.8, over: 0.7, posts: 1, post: 0.12 }));

  // ---------- GRACE STREET AND WEST CAMPUS ----------
  hall('Memorial Hall', (s, b, { l, top, up, hid, M }) => {
    if (l < 1) return; const chimney = b.x1 - b.x0 < 5; if (chimney) return cap(s, top + 0.8, 0.8, 0.2, '#cfc7b4'); s.slab(-0.1, l + 0.1, top - 0.1, top + 0.3, 0, 0.55, '#ddd6c5'); s.slab(0, l, top - 1.0, top - 0.5, 0, 0.16, '#cfc7b4'); if (up || hid(l / 2, 2)) return; s.slab(0, l, -2, 0.9, 0, 0.16, '#cfc7b4');
    if (l > 26 && facing(s, M.d) > 0.9) { const n = Math.floor((l - 0.6) / 4.3), w = (l - 0.6) / n; for (let i = 0; i <= n; i++) { const x = 0.3 + i * w; s.slab(x - 0.32, x + 0.32, 0.9, top - 1, 0, 0.3, '#d8d1bf'); s.slab(x - 0.45, x + 0.45, top - 1.5, top - 1, 0, 0.42, '#d8d1bf'); } }
  }, (s, M, g) => { const D = door(M.d, g), c = '#d8d1bf'; D.put(box(5.4, 5.6, 0.7, 0, 2.8, 0.3, c), box(5.9, 0.4, 1.0, 0, 5.75, 0.4, c)); const a = new THREE.Shape().absarc(0, 0, 1.55, 0, Math.PI); D.put(paint(new THREE.ExtrudeGeometry(a, { depth: 0.16, bevelEnabled: false }).translate(0, 2.7, 0.58), GLASS)); leaves(D.put, 2.7, 2.5, 0.62, WHITE); D.add(board(['MEMORIAL HALL'], 4.6, 0.55, '#3a352c', c), 0, 4.95, 0.67); D.put(box(6.4, 0.3, 3.0, 0, -0.12, 1.5, c), box(7, 0.3, 4.0, 0, -0.28, 1.9, '#bfb7a4')); D.put(box(9, 1.3, 0.6, 0, Math.max(...W.buildings.filter(b => b.o === 'Memorial Hall' && b.g === M.g && b.e - b.g < 15).map(b => b.e)) - M.d[4] + 1.1, 0.1, c)); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) bush(i % 2 ? 'gold' : 'round', ...D.at(e * (4.4 + i * 1.7), 1.6), 0.9); });
  hall('Memorial Hall Arts Complex', (s, b, { l, top }) => { if (l > 1) cap(s, top + 0.8, 0.6, 0.3, '#d8d1bf'); }, (s, M, g) => entry(M, g, { w: 3.4, roof: '#d8d1bf' }));
  hall('Hotel Madison', (s, b, { l, top, up, hid, M }) => {
    if (l < 1) return; cap(s, top + 0.8, 0.7, 0.5, '#efe9da'); if (up || hid(l / 2, 2)) return; const tall = top > 20; if (!tall) { s.slab(0, l, -1.5, 0.9, 0, 0.16, STONE); return; } s.slab(0, l, 4.2, 4.6, 0, 0.35, '#efe9da'); s.slab(0, l, -2, 1.0, 0, 0.2, STONE); s.slab(0, l, top - 4.4, top - 4.1, 0, 0.14, '#efe9da'); if (l > 6) { const n = Math.round(l / 5.4), w = l / n; for (let i = 0; i < n; i++) { const m = (i + 0.5) * w; if (hid(m, 2)) continue; glazed(s, m - w * 0.36, m + w * 0.36, 1.0, 3.9, 4, 2, BRONZE, 0.1); } for (let i = 0; i <= n; i++) s.slab(i * w - 0.4, i * w + 0.4, -2, 4.2, 0, 0.3, STONE); }
  }, (s, M, g) => { const D = entry(M, g, { w: 6, h: 3.3, deep: 6.5, over: 2.2, posts: 2, post: 0.32, thick: 0.9, frame: BRONZE, roof: '#efe9da' }); D.add(board(['HOTEL MADISON'], 6.6, 0.7, '#3b342b', '#efe9da'), 0, 4.0, 6.67); units(g, M, [[-10, 8], [6, -6]]); });
  hall('Health and Behavioral Studies', (s, b, { l, top, up, hid, M }) => {
    if (l < 0.8) return; cap(s, top + 0.8, 0.5, 0.3, WHITE); if (up) return; if (hid(l / 2, 2)) return; s.slab(0, l, 4.0, 4.4, 0, 0.5, WHITE); const n = Math.max(1, Math.floor((l - 0.6) / 1.9)); if (l > 3) glazed(s, 0.3, l - 0.3, 0.3, 3.9, n, 2, DARK, 0.1);
    if (l > 26) { const w = l * 0.24, lh = b.lh, F = Math.round((b.e - b.g) / lh); s.slab(0.2, w, 4.4, top, 0, 0.12, '#dcdedd'); for (let f = 1; f < F; f++) { s.slab(0.9, w - 0.6, f * lh + 0.9, f * lh + 3.1, 0.12, 0.2, DARK); const k = Math.round((w - 1.5) / 1.4); for (let i = 0; i < k; i++) s.pane(0.96 + (w - 1.5) * i / k, 0.9 + (w - 1.5) * (i + 1) / k - 0.02, f * lh + 0.98, f * lh + 3.02, 0.22, GLASS); } }
    else if (l > 9 && !s.inL && !s.inR) tower(s, l / 2 - 1.6, l / 2 + 1.6, 4.4, Math.round((b.e - b.g) / b.lh) - 1, b.lh, { frame: '#dcdedd', panel: '#c9cccd' });
  }, (s, M, g) => { entry(M, g, { w: 6, h: 3.2, deep: 4, posts: 1, post: 0.24 }); units(g, M, [[-8, 0], [6, 4]]); });
  hall('Foundation Hall', (s, b, { l, top }) => { if (l < 1) return; s.slab(-0.2, l + 0.2, top - 0.2, top + 0.35, 0, 0.6, WHITE); s.slab(0, l, top - 1.3, top - 0.2, 0, 0.16, WHITE); s.slab(0, l, 3.3, 3.7, 0, 0.14, '#d8d1bf'); s.slab(0, l, -2, 0.7, 0, 0.12, '#cfc7b4'); for (let x = 0.4; x < l; x += 0.7) s.slab(x, x + 0.14, top + 0.75, top + 1.5, 0, 0.14, WHITE); s.slab(0, l, top + 1.5, top + 1.68, 0, 0.24, WHITE); }, (s, M, g) => {
    // Four white columns as tall as the building, with balconies behind them.
    const D = door(M.d, g), H = M.e - M.d[4], w = 13; D.put(box(w + 1.4, 0.5, 4.6, 0, -0.2, 2.2, '#c9c1ae'), box(w + 1.2, 1.5, 4.0, 0, H - 0.75, 2.0, WHITE), box(w + 2, 0.4, 4.6, 0, H + 0.15, 2.2, WHITE), box(w + 1.2, 0.16, 3.9, 0, H + 1.5, 2.0, WHITE)); for (let i = 0; i < 22; i++) D.put(box(0.13, 1.1, 0.13, (i - 10.5) * 0.66, H + 0.9, 3.9, WHITE)); for (const x of [-6.2, -2.5, 2.5, 6.2]) D.post(x, 3.3, 0.55), D.put(cyl(0.42, 0.5, H - 1.9, x, (H - 1.9) / 2 + 0.3, 3.3, WHITE, 22), box(1.3, 0.35, 1.3, x, 0.2, 3.3, WHITE), box(1.25, 0.4, 1.25, x, H - 1.6, 3.3, WHITE));
    leaves(D.put, 3.6, 2.9, 0.06, DARK); for (const y of [3.6, 7.2, 10.8]) { if (y > H - 4) continue; D.put(box(4.4, 0.22, 1.5, 0, y, 0.75, '#d8d1bf'), box(4.4, 0.07, 0.07, 0, y + 1.1, 1.45, DARK), box(2.6, 2.4, 0.16, 0, y + 1.35, 0.06, WHITE), box(1.15, 2.2, 0.2, -0.62, y + 1.3, 0.08, GLASS), box(1.15, 2.2, 0.2, 0.62, y + 1.3, 0.08, GLASS)); for (let i = 0; i < 17; i++) D.put(box(0.03, 1.0, 0.03, (i - 8) * 0.27, y + 0.6, 1.45, DARK)); } D.add(board(['FOUNDATION HALL'], 8.6, 0.85, '#3a352c', WHITE), 0, H - 0.75, 4.02);
  });
  hall('Apartments on Grace', (s, b, { l, top, hid }) => {
    const lh = b.lh, floors = Math.round((b.e - b.g) / lh); if (l < 1) return; cap(s, top + 0.05, 0.5, 0.7, WHITE); s.slab(0, l, -2, 0.5, 0, 0.12, '#cfc7b4'); if (l > 13 && l < 26 && !s.inL && !s.inR) { const w = Math.min(10, l * 0.6), x0 = l / 2 - w / 2; s.slab(x0 - 0.5, x0 + w + 0.5, 0, top + 0.4, 0, 0.3, WHITE); s.slab(x0, x0 + w, lh, top, 0.3, 0.6, '#c9d2cf'); const n = 6; for (let f = 1; f < floors; f++) for (let i = 0; i < n; i++) s.pane(x0 + w * i / n + 0.06, x0 + w * (i + 1) / n - 0.06, f * lh + 0.3, (f + 1) * lh - 0.2, 0.62, f % 2 ? '#4f7f84' : GLASS); glazed(s, x0, x0 + w, 0.2, lh - 0.2, 6, 1, WHITE, 0.4); }
  }, (s, M, g) => entry(M, g, { w: 4, deep: 3, posts: 1, post: 0.22 }));
  hall('Duke Hall', (s, b, { l, top, hid, M }) => { if (l < 1) return; cap(s, top + (b.roof ? 0.05 : 0.8), 0.5, 0.45, WHITE); if (hid(l / 2, 2)) return; s.slab(0, l, -2, 0.6, 0, 0.14, '#b9b5a9'); if (l > 30 && facing(s, M.d) > 0.9) { const m = (M.d[0] - s.o[0]) * s.r[0] + (M.d[1] - s.o[1]) * s.r[1], a = Math.max(1, m - 7), c = Math.min(l - 1, m + 7); glazed(s, a, c, 3.8, top - 0.8, 10, 5, PALE, 0.2); } }, (s, M, g) => entry(M, g, { w: 6.4, h: 3.1, deep: 3.6, posts: 1, post: 0.24, name: 'DUKE HALL', size: 0.55 }));
  hall('Dukes Dining', (s, b, { l, top, up, hid }) => { if (up || l < 1 || b.w !== 'bronzeglass' || hid(l / 2, 2)) return; cap(s, top + 0.8, 0.7, 0.6, BRONZE); for (const y of [4.2, 8.4]) s.slab(0, l, y - 0.2, y + 0.2, 0, 0.35, BRONZE); const n = Math.round(l / 3.1); for (let i = 0; i <= n; i++) s.slab(i * l / n - 0.09, i * l / n + 0.09, 0, top, 0, 0.45, '#6b5a47'); }, (s, M, g) => entry(M, g, { w: 5, h: 3, deep: 3, frame: BRONZE, roof: '#6b5a47' }));
  hall('Anthony Seeger Hall', (s, b, { l, top }) => { if (l < 1) return; cap(s, top + 0.8, 0.9, 0.4, '#cfc9ba'); const n = Math.max(1, Math.round(l / 5.4)); for (let i = 0; i <= n && l > 6; i++) s.slab(i * l / n - 0.3, i * l / n + 0.3, -1, top - 0.1, 0, 0.35, BRICK); }, (s, M, g) => entry(M, g, { w: 5, deep: 3, roof: '#cfc9ba', name: 'ANTHONY-SEEGER HALL', size: 0.5 }));
  hall('Massanutten Hall', (s, b, { l, top, hid }) => {
    const panel = '#cfcabd', frame = '#e6e7e4', style = b.style, tall = style === 'corner' || style === 'entry'; cap(s, top + 0.8, 0.34, 0.14, '#e4e3dc'); if (l < 1.5 || hid(l / 2, top - 1)) return; const land = (x) => heightAt(...s.spot(x, 0.8)) - s.y;
    const pair = (x, y0, w, h) => { s.slab(x - w / 2 - 0.08, x + w / 2 + 0.08, y0 - 0.14, y0 + h + 0.08, 0, 0.09, frame); for (const [a, c] of [[-w / 2 + 0.03, -0.03], [0.03, w / 2 - 0.03]]) { s.pane(x + a, x + c, y0, y0 + h * 0.36, 0.11, GLASS); s.pane(x + a, x + c, y0 + h * 0.36 + 0.06, y0 + h, 0.11, GLASS); } };
    // Great windows: a white grid with a row of blue-green panels now and then.
    const great = (x0, x1, y0, y1, nx, ny, solid = []) => { s.slab(x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, 0, 0.12, frame); const w = (x1 - x0) / nx, h = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) s.pane(x0 + i * w + 0.045, x0 + (i + 1) * w - 0.045, y0 + j * h + 0.045, y0 + (j + 1) * h - 0.045, 0.14, solid.includes(j) ? '#4f8387' : GLASS); };
    if (style === 'corner') { if (l > 7) { const w = l > 9 ? 5.2 : 3.8; great(l / 2 - w / 2, l / 2 + w / 2, 0.9, 8.3, w > 5 ? 4 : 3, 7, [5]); } return; }
    if (style === 'entry') { if (l > 9) great(l / 2 - 2.3, l / 2 + 2.3, 4.5, 8.9, 4, 4, [0]); return; }
    // Pale panels above, brick below, and a white line between them.
    const y0 = style === 'wing' ? 1.9 : 4.2; s.slab(0, l, y0, top + 0.5, 0, 0.07, panel); s.slab(0, l, y0 - 0.12, y0 + 0.04, 0, 0.13, '#e4e3dc'); const n = Math.max(1, Math.round(l / 2.75)), w = l / n; for (let i = 1; i < n; i += 2) s.slab(i * w - 0.015, i * w + 0.015, y0, top + 0.4, 0.07, 0.075, '#a9a598'); s.slab(0, l, y0 + 3.2, y0 + 3.23, 0.07, 0.075, '#a9a598');
    const glassy = style === 'main' && l > 13 && l < 21 && (facing(s, [0, 0, 0.645, -0.764]) > 0.9 || facing(s, [0, 0, 0.764, 0.645]) > 0.9); for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; pair(x, y0 + 1.1, 1.3, 1.75); if (glassy) continue; const low = style === 'wing' ? -1.75 : 0.9; if (low > land(x) + 0.25) pair(x, low, 1.3, 1.8); }
    if (glassy) { const door = facing(s, [0, 0, 0.764, 0.645]) > 0.9; for (const [a, c] of door ? [[0.9, l * 0.5 - 1], [l * 0.5 + 2.6, l - 0.9]] : [[0.9, l - 0.9]]) great(a, c, 1.2, 3.2, Math.max(2, Math.round((c - a) / 1.45)), 2, [1]); }
    if (style === 'wing') for (let x = 4.2; x < l - 1; x += 8.4) s.slab(x - 0.07, x + 0.07, Math.max(-3.2, land(x)), top + 0.3, 0.07, 0.22, frame);      // downpipes
  }, (s, M, g) => {
    const F = W.fronts['Massanutten Hall'], frame = '#e6e7e4', D = door(M.d, g), [a0, a1, b0, b1] = F.step, mid = 27.7, out = b1 - b0;
    // The way in: glass doors under a white box of a roof, on a raised step with brick walls on the downhill side.
    leaves(D.put, 4.4, 3.0, 0.06, frame); D.put(box(6.6, 0.85, 3.6, 0, 3.75, 1.7, frame), box(6.3, 0.04, 3.3, 0, 3.31, 1.7, '#cfccc2')); for (const x of [-1.8, 0, 1.8]) D.put(cyl(0.13, 0.13, 0.05, x, 3.29, 1.8, LAMP, 12)); D.add(board(['MASSANUTTEN HALL'], 5.6, 0.5, '#2b2d30', frame), 0, 3.76, 3.52);
    const X = a => mid - a, low = (xa, za, xb, zb, h) => { const l = Math.hypot(xb - xa, zb - za), t = Math.atan2(-(zb - za), xb - xa), [ax, az] = D.at(xa, za), [bx, bz] = D.at(xb, zb); D.put(box(l + 0.3, h + 3, 0.3, 0, (h - 3) / 2, 0, BRICK).rotateY(t).translate((xa + xb) / 2, 0, (za + zb) / 2), box(l + 0.4, 0.12, 0.42, 0, h + 0.05, 0, '#d8d6cd').rotateY(t).translate((xa + xb) / 2, 0, (za + zb) / 2)); wall(ax, az, bx, bz, h + 0.4, M.d[4]); }, sg = Math.sign(D.at(1, 0)[0] * F.run[0] + D.at(1, 0)[1] * F.run[1] - M.d[0] * F.run[0] - M.d[1] * F.run[1]), at = a => sg * (a - mid);
    low(at(a1), 0.1, at(a1), out, 1.05); low(at(a1), out, at(a0 + 4.2), out, 1.05); { const [xa, xb] = [at(a0 + 4.2), at(a0 + 0.4)]; for (const y of [0.55, 0.95]) D.put(bar([xa, y, out], [xb, y, out], 0.03, frame, 8)); for (let i = 0; i <= 3; i++) D.put(bar([xa + (xb - xa) * i / 3, -0.2, out], [xa + (xb - xa) * i / 3, 0.95, out], 0.03, frame, 8)); }
    // The small door on South Main Street.
    { const d = [...F.side, Math.max(M.g - 0.2, heightAt(F.side[0] + F.side[2] * 1.5, F.side[1] + F.side[3] * 1.5))], S = door(d, g); leaves(S.put, 2.0, 2.6, 0.06, frame); S.put(box(3.0, 0.3, 1.8, 0, 2.95, 0.85, frame)); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) bush(['round', 'low', 'round', 'gold', 'low'][i], ...S.at(e * (2.6 + i * 1.9), 1.8), 1.0); }
    // Two sunken yards for machines on the roof, each with a white rim.
    const turn = Math.atan2(-F.run[1], F.run[0]); for (const [x, z, w, d, h] of F.wells) { const y = M.g + h, put = (...q) => { for (const o of q) g.push(o.rotateY(turn).translate(x, y, z)); }; put(box(w, 0.06, d, 0, 0.04, 0, '#2b2d30')); for (const e of [-1, 1]) put(box(w + 0.4, 0.95, 0.4, 0, 0.47, e * d / 2, '#dddcd5'), box(0.4, 0.95, d, e * w / 2, 0.47, 0, '#dddcd5')); put(box(w * 0.62, 1.5, 2.1, 0.4, 0.78, -0.6, '#c9cac6'), box(w * 0.3, 1.9, 1.7, -w * 0.2, 0.98, 1.6, '#b4b8b8'), box(1.4, 1.1, 1.4, w * 0.32, 0.58, 1.7, '#9ea3a4')); }
    for (const e of [0, 1, 2, 3, 4]) bush(['round', 'low', 'plum', 'low', 'round'][e], ...(([x, z]) => [x, z])([F.mid[0] + F.run[0] * (1 + e * 2.1) - F.run[1] * 2.3, F.mid[1] + F.run[1] * (1 + e * 2.1) + F.run[0] * 2.3]), 1.15);
  });
  for (const name of ['University Services Building', 'University Services Building Annex', 'Studio Center', 'Artworks Gallery']) hall(name, (s, b, { l, top }) => { if (l > 1) { cap(s, top + 0.8, 0.6, 0.35, '#cbc3b1'); s.slab(0, l, -2, 0.5, 0, 0.12, '#a59e8f'); if (top > 7) s.slab(0, l, top / 2 - 0.1, top / 2 + 0.2, 0, 0.1, '#cbc3b1'); } }, (s, M, g) => { entry(M, g, { w: 3.6, deep: 2.4, roof: '#cbc3b1' }); if (M.e - M.g > 6) units(g, M, [[-6, 4], [5, -5]]); });
  for (const name of ['Services Annex', 'Campus Catholic Ministries', 'JMAC 1', 'JMAC 2', 'JMAC 4', 'JMAC 5', 'Edith J. Carrier Arboretum Visitor Center']) hall(name, (s, b, { l, top }) => { if (l > 1) { cap(s, top + 0.05, 0.3, 0.35, WHITE); s.slab(0, l, -2, 0.35, 0, 0.1, '#a59e8f'); } }, (s, M, g) => entry(M, g, { w: 2.0, h: 2.4, deep: 2.0, over: 0.8, posts: 1, post: 0.12, frame: WHITE, thick: 0.24 }));

  group.add(homes(paint, box, cyl)); group.add(plantShrubs(shrubs, true)); return group;
}

// Houses round campus get a front porch and a chimney. They are drawn in 320-metre squares, so the ones behind you cost nothing.
function homes(paint, box, cyl) {
  const group = new THREE.Group(), squares = new Map(), halls = W.halls.map(h => [h.x, h.z]);
  for (const b of W.buildings) { if (b.n || b.o || b.s || !b.d || !b.roof || !['siding', 'brick'].includes(b.w) || (b.x1 - b.x0) * (b.z1 - b.z0) > 420 || !halls.some(([x, z]) => Math.hypot(x - b.x, z - b.z) < 330)) continue; const k = `${Math.floor(b.x / 320)},${Math.floor(b.z / 320)}`; if (!squares.has(k)) squares.set(k, []); squares.get(k).push(b); }
  const join = q => { for (const g of q) if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return mergeGeometries(q); }, mat = stoneWork(), o = new THREE.Object3D(), tone = new THREE.Color();
  const porch = join([box(3.6, 0.5, 1.9, 0, -0.27, 0.95, '#a7a196'), box(3.9, 0.16, 2.2, 0, 2.72, 1.0, '#8c8a86'), box(3.7, 0.24, 0.12, 0, 2.54, 1.9, '#ffffff'), ...[-1.65, 1.65].map(x => box(0.13, 2.5, 0.13, x, 1.25, 1.8, '#ffffff')), ...[-1.05, 1.05].map(x => box(1.2, 0.07, 0.06, x, 0.85, 1.8, '#ffffff')), ...[-1.55, -1.2, -0.85, 0.85, 1.2, 1.55].map(x => box(0.05, 0.8, 0.05, x, 0.42, 1.8, '#ffffff')), box(1.5, 0.3, 0.5, 0, -0.32, 2.1, '#bab4a8')]), stack = join([box(0.75, 2.4, 0.6, 0, -0.2, 0, BRICK), box(0.9, 0.14, 0.75, 0, 1.05, 0, '#b9b3a4')]);
  for (const list of squares.values()) for (const [g, put] of [[porch, b => { const [x, z, nx, nz, y] = b.d; o.position.set(x, y, z); o.rotation.y = Math.atan2(nx, nz); }], [stack, b => { let q = b.roof[0]; for (const v of b.roof) if (v[1] > q[1]) q = v; const k = 0.72; o.position.set(q[0] * k + b.x * (1 - k), q[1] - 0.1, q[2] * k + b.z * (1 - k)); o.rotation.y = b.d ? Math.atan2(b.d[2], b.d[3]) : 0; }]]) { const m = new THREE.InstancedMesh(g, mat, list.length); list.forEach((b, i) => { put(b); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); }
  return group;
}
