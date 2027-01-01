// Works out floors for the big buildings on campus: halls, rooms, doors, stairs, a key, a locked room and who lives there.
// The size comes from the real building. The rooms are made up, because JMU doesn't publish plans of most halls. King Hall, EnGeo and Physics/Chemistry are the exception: see js/kingplans.js.
// A floor is written the same way as in js/kingplans.js. The same building always gets the same floors.
import { W } from './world.js';
import { rng } from './util.js';

const K = 7.65, X = x => Math.round((x * K + 600) * 10) / 10, Y = z => Math.round((z * K + 500) * 10) / 10;
export const BIG = 600;                                       // square metres of ground. Smaller buildings stay shut
const DORM = /^(Eagle|Shorts|Cleveland|Logan|Converse|Wampler|Gifford|Wayland|Hoffman|Bell|McGraw-Long|Hillside|Huffman|Frederikson|Dingledine|Chappelear|White|Garber|Weaver|Hanson|Potomac|Chesapeake|Chandler|Shenandoah|Paul Jennings|Hotel Madison|Apartments)/, KINDS = {
  dorm: { rooms: ['bed', 'bed', 'bed', 'bed', 'study', 'bath', 'laundry'], big: ['lounge', 'dining'], wide: [4.6, 6.4], foe: ['A dust bunny', '#a9a39a'], boss: ['The Sock King', '#c9713a'], look: ['#e9e0cc', '#a08a68', '#5a3c8c'] },
  class: { rooms: ['class', 'class', 'comp', 'office', 'lab', 'meet', 'store'], big: ['aud', 'comp'], wide: [6.4, 9.6], foe: ['A chalk beetle', '#d9d2c0'], boss: ['The Final Exam', '#a8433a'], look: ['#e9e2d2', '#bdb7ab', '#6a4a9c'] },
  book: { rooms: ['stacks', 'stacks', 'study', 'comp', 'meet', 'office'], big: ['stacks'], wide: [7.5, 11], foe: ['A bookworm', '#6f8f4a'], boss: ['The Overdue Notice', '#8a5a2a'], look: ['#e3dac6', '#7d5a3b', '#6d4a2f'] },
  food: { rooms: ['dining', 'kitchen', 'store', 'office'], big: ['dining'], wide: [7, 11], foe: ['A crumb beetle', '#c99a4a'], boss: ['The Leftover', '#5f8a3f'], look: ['#efe2c8', '#a4573a', '#7c5638'] },
  gym: { rooms: ['weights', 'locker', 'weights', 'office', 'store'], big: ['gym'], wide: [8, 12], foe: ['A lost shuttlecock', '#e6e3da'], boss: ['The Personal Trainer', '#3f6fae'], look: ['#e4e2dc', '#4a2480', '#c9a84a'] },
  art: { rooms: ['studio', 'gallery', 'studio', 'store', 'office', 'meet'], big: ['aud', 'gallery'], wide: [7, 11], foe: ['A paint beetle', '#c04f8a'], boss: ['The Harshest Critic', '#23262b'], look: ['#ece8e0', '#8f5a44', '#c9713a'] },
  health: { rooms: ['clinic', 'clinic', 'class', 'lab', 'office', 'store'], big: ['aud', 'lounge'], wide: [6.4, 9], foe: ['A tickle bug', '#6fb7a8'], boss: ['The Common Cold', '#4a8fb0'], look: ['#e6ecea', '#9fbfba', '#2f6f6a'] },
  office: { rooms: ['office', 'office', 'meet', 'copy', 'store', 'lounge'], big: ['meet', 'lounge'], wide: [5.4, 8.4], foe: ['A paper jam', '#dfe3e6'], boss: ['The Form in Triplicate', '#7a6a4a'], look: ['#e6e0d4', '#a9a08e', '#4a6a8a'] },
  plant: { rooms: ['mech', 'mech', 'store', 'office'], big: ['mech'], wide: [8, 12], foe: ['A boiler beetle', '#b07a35'], boss: ['The Pressure Gauge', '#8c4a2c'], look: ['#b9b4a8', '#8a857a', '#a8733f'] },
};
const TYPE = [[/Library/, 'book'], [/Dining|D-Hall|Festival|The Hub/, 'food'], [/Recreation|Godwin|Convocation|Bank Center|Memorial Hall$/, 'gym'], [/Forbes|Duke Hall|Artworks|Studio|Theatre|Music|Wilson|Taylor|Arts/, 'art'], [/Health|Bioscience/, 'health'], [/Services|Alumni|Sonner|Foundation|Student Success|Warren|Massanutten|Lakeview|Bookstore|Hub|Wine-Price|Alumnae/, 'office'], [/Power Plant/, 'plant']];
const FLOOR = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];
/** Story rooms that are the ground floor of a hall. */
export const GROUND = { 'Wilson Hall': 'wilson', 'Carrier Library': 'library', 'Music Building': 'music', 'Hartman Hall': 'hartman', 'Godwin Hall': 'godwin', 'D-Hall': 'dhall', 'Warren Hall': 'union', 'Taylor Hall': 'taylor', ...Object.fromEntries(['Frederikson', 'Hanson', 'Chappelear', 'Weaver', 'White', 'Huffman', 'Garber', 'Dingledine'].map(n => [`${n} Hall`, 'village'])) };
const DONE = new Set(['King Hall', 'Engineering/Geosciences Building', 'Physics/Chemistry Building']);
const area = p => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2, blocks = b => W.buildings.filter(o => o === b || o.o === b.n);
/** Every hall that is big enough to go into, apart from King Hall and its neighbours. */
export const bigHalls = () => W.halls.filter(b => b.d && !b.k && b.w !== 'stand' && !DONE.has(b.n) && (GROUND[b.n] || blocks(b).filter(o => o.g - b.g < 3 && !o.u).reduce((t, o) => t + area(o.p), 0) >= BIG));
export const slug = n => n.replace(/[^A-Za-z]/g, '').slice(0, 17);

/** The floors of a hall: { key, name, hall, type, ground, ids, plans, names, key: where the key is, ... } */
export function planHall(b) {
  const seed = [...b.n].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 99991, 7), r = rng(seed), type = DORM.test(b.n) ? 'dorm' : (TYPE.find(([q]) => q.test(b.n)) || [0, 'class'])[1], T = KINDS[type], id = `b${slug(b.n)}`, ground = GROUND[b.n] || null, pick = L => L[Math.floor(r() * L.length)];
  // How long and deep the building is, seen from its door.
  const [dx, dz, nx, nz] = b.d, all = blocks(b).filter(o => o.g - b.g < 3).flatMap(o => o.p), A = all.map(([x, z]) => (x - dx) * nz - (z - dz) * nx), B = all.map(([x, z]) => -(x - dx) * nx - (z - dz) * nz), wide = Math.max(...A) - Math.min(...A), deep = Math.max(...B) - Math.min(...B), full = area(b.p) || wide * deep;
  const w = Math.min(58, Math.max(24, wide * 0.92)), d = Math.min(32, Math.max(17, Math.min(deep, full * 1.5 / wide) * 0.95)), high = Math.max(...blocks(b).filter(o => o.g - b.g < 3).map(o => o.e)) - b.g, lh = b.lh > 6 ? 3.8 : Math.max(3, b.lh), n = Math.min(4, Math.max(ground ? 2 : 1, Math.round(high / lh))), ring = d > 25 && w > 34, first = ground ? 1 : 0, ids = [], plans = {}, names = {};
  const H = 1.45, c = ring ? 5.6 : 0, x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, vault = { floor: n - 1 };
  for (let f = first; f < n; f++) {
    const F = { halls: [], rooms: [], doors: [], shut: [], ups: [], outs: [], glass: [], posts: [], wells: [], pane: 2.95 }, me = `${id}${f}`, top = f === n - 1; let num = (f + 1) * 100; ids.push(me); plans[me] = F; names[me] = `${FLOOR[f]} floor`;
    const hall = (a, e, g, h, up, floor = type === 'plant' ? 'slab' : 'tile') => F.halls.push([X(a), X(e), Y(g), Y(h), up, floor]), room = (a, e, g, h, kind, front, name) => { F.rooms.push([X(a), X(e), Y(g), Y(h), name || String(++num), kind, front]); return F.rooms.length - 1; };
    for (const s of ring ? [-1, 1] : [0]) hall(x0, x1, s * c - H, s * c + H, 3.1); if (ring) for (const [a, e] of [[x0, x0 + 2 * H], [x1 - 2 * H, x1]]) hall(a, e, -c + H - 0.13, c - H + 0.13, 3.1);
    const G = 0.13, back = -c - H, front = c + H;      // G: how thick a wall is
    // The way in, on the first floor. Above it, a place to sit by the big window.
    const open = f ? 3.6 : 5.2; hall(-open, open, front - G, z1, f ? 3.1 : 4.2, f ? 'green' : 'tile'); F.glass.push(...(f ? [[X(-open + 0.3), Y(z1), X(open - 0.3), Y(z1)]] : [[X(-open + 0.3), Y(z1), X(-1.6), Y(z1)], [X(1.6), Y(z1), X(open - 0.3), Y(z1)]])); if (!f) F.outs.push([X(0), Y(z1 - 1), 'main']);
    // A strip of rooms between a and e. at: the hall's side of it. far: its other side. Some spots are taken by one big room.
    const strip = (a, e, at, far, side, keep) => {
      const L = []; if (keep && e - a > keep.w + 1) { const m = Math.max(a + keep.w / 2, Math.min(e - keep.w / 2, keep.x)); if (m - keep.w / 2 - a > 3.6) L.push([a, m - keep.w / 2]); else keep.w += 2 * (m - keep.w / 2 - a), a = m - keep.w / 2 - (m - keep.w / 2 - a); const k0 = L.length ? m - keep.w / 2 : a, k1 = e - (k0 + keep.w) > 3.6 ? k0 + keep.w : e; L.push([k0, k1, keep]); if (k1 < e) L.push([k1, e]); } else L.push([a, e]);
      for (const [p, q, big] of L) { const count = big ? 1 : Math.max(1, Math.round((q - p) / (T.wide[0] + r() * (T.wide[1] - T.wide[0])))), s = (q - p) / count; for (let i = 0; i < count; i++) { const u = p + i * s, v = u + s, kind = big ? big.kind : pick(T.rooms), z = side < 0 ? [far, at] : [at, far], k = room(u + G / 2, v - G / 2, z[0] + (side < 0 ? 0 : G), z[1] - (side < 0 ? G : 0), kind, side < 0 ? 'n' : 's', big?.name), m = big ? (u + v) / 2 : u + s * (0.35 + r() * 0.3); F.doors.push([X(m), Y(at), 'z', big ? 1 : 0]); if (big) big.k = k; } }
    };
    const keep = top ? { w: Math.min(15, Math.max(11, w * 0.32)), x: 0, kind: 'boss', name: 'Vault' } : { w: Math.min(18, Math.max(11, w * 0.36)), x: (r() - 0.5) * w * 0.3, kind: pick(T.big) }; const e0 = 2.4;      // the ends of the hall are for the stairs
    strip(x0 + (ring ? 0 : e0), x1 - (ring ? 0 : e0), back, z0, -1, keep); strip(x0 + (ring ? 0 : e0), -open - G, front, z1, 1); strip(open + G, x1 - (ring ? 0 : e0), front, z1, 1); if (ring) { const a = x0 + 2 * H, e = x1 - 2 * H, g = -c + H, h = c - H, mid = Math.round((e - a) / 9); for (let i = 0; i < mid; i++) { const u = a + (e - a) * i / mid, v = a + (e - a) * (i + 1) / mid, up = i % 2; room(u + G, v - G, g + G, h - G, pick(['meet', 'office', 'store', 'study', 'copy']), up ? 's' : 'n'); F.doors.push([X((u + v) / 2), Y(up ? g : h), 'z', 0]); } }
    if (top) vault.k = keep.k, vault.id = me, vault.door = F.doors[F.rooms.indexOf(F.rooms[keep.k])];
    F.end = [x0, x1, c]; F.look = T.look;
  }
  // Stairs at both ends of the hall, and an elevator by the way in, on every floor. A hall whose first floor is a story room has only the west stairs down to it.
  const stops = [...(ground ? [ground] : []), ...ids]; ids.forEach((me, i) => { const F = plans[me], z = F.end[2]; for (const [n1, x, zz] of [['the west stairs', x0 + 0.95, z], ['the east stairs', x1 - 0.95, z], ['the elevator', me === `${id}0` ? 4.2 : 2.7, z + H + 1.4]]) { const to = stops.filter(s => s !== me && (s !== ground || n1 === 'the west stairs')); if (to.length) F.ups.push([X(x), Y(zz), n1, to]); } });
  // The key is on another floor from the locked room, if there is one, and as far from it as can be.
  const other = ids.length > 1 ? ids[Math.floor(r() * (ids.length - 1))] : ids[0], R = plans[other].rooms, ok = R.map((q, i) => [i, q]).filter(([, q]) => q[5] !== 'boss' && q[5] !== 'aud' && q[5] !== 'mech' && q[1] - q[0] > 26), [ki] = ok[Math.floor(r() * ok.length)] || [0];
  return { key: id, name: b.n, hall: b.n, type, T, ground, ids, plans, names, vault, keyAt: { id: other, k: ki }, seed, won: `w${slug(b.n)}`, got: `k${slug(b.n)}` };
}

