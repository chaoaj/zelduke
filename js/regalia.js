// The mace and the chain of office: two treasures in five parts, one from each quest. They are this game's own design, with an oak tree where a seal would go.
// The mace stands on its end at (0, 0, 0) and is 1.3 metres tall. Everything here is in metres.
import * as THREE from 'three';
import { toon } from './materials.js';
import { mergeGeometries } from './merge.js';
import { paint, box, cyl, ball } from './rooms.js';

const WALNUT = '#6a4228', SILVER = '#c3c9ce', SHADE = '#7f888f', GOLD = '#d6a83e', PURPLE = '#4a2380';
/** The parts, in the order they fit together. q: the quest that gives it. from: how it is found. fit: a hint for the work table. */
export const PARTS = [
  { id: 'staff', q: 'quad', n: 'Walnut staff', of: 'mace', from: 'It lay in the chest under the Quad, wrapped in a flag.', fit: 'Start with the part you hold in your hand.' },
  { id: 'neck', q: 'lake', n: 'Silver neck', of: 'mace', from: 'Gerald the goose had been sitting on it.', fit: 'Next comes the part that joins the handle to the head.' },
  { id: 'crown', q: 'stadium', n: 'Eight-sided crown', of: 'mace', from: 'The Turf Titan had swallowed it whole.', fit: 'Now the mace needs its head.' },
  { id: 'links', q: 'commons', n: 'Gold links', of: 'chain', from: 'Rosa found them at the bottom of a flour sack.', fit: 'The mace is whole. For the chain, start with the part that goes round your neck.' },
  { id: 'medal', q: 'village', n: 'Oak medallion', of: 'chain', from: 'The hiders were using it to choose who was “it”.', fit: 'One part is left. It hangs at the front.' },
];

const lathe = (p, y, c, n = 24) => paint(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n).translate(0, y, 0), c), ring = (r, t, y, c, n = 28) => paint(new THREE.TorusGeometry(r, t, 8, n).rotateX(Math.PI / 2).translate(0, y, 0), c);
const MAKE = {
  staff: () => [cyl(0.021, 0.025, 0.8, 0, 0.42, 0, WALNUT, 18), ball(0.034, 0, 0.015, 0, SILVER), ring(0.027, 0.006, 0.055, SILVER), ring(0.025, 0.005, 0.32, SILVER), ring(0.025, 0.005, 0.35, GOLD), ring(0.0235, 0.005, 0.79, SILVER)],
  // A flared neck, with a ring of oak leaves where it meets the staff.
  neck: () => [lathe([[0.024, 0], [0.036, 0.02], [0.03, 0.045], [0.026, 0.08], [0.031, 0.13], [0.047, 0.175], [0.074, 0.205], [0.078, 0.215], [0, 0.215]], 0.8, SILVER), ring(0.036, 0.006, 0.82, GOLD), ...[...Array(8)].map((_, i) => ball(0.02, 0.031, 0, 0, SHADE, 0.35, 1.25, 0.7).rotateZ(-0.12).translate(0, 0.875, 0).rotateY(i * Math.PI / 4))],
  // Eight arched windows of purple enamel between silver posts, under a dome with a gold acorn.
  crown: () => [cyl(0.088, 0.088, 0.02, 0, 1.025, 0, SILVER, 8), cyl(0.07, 0.07, 0.13, 0, 1.1, 0, PURPLE, 8), cyl(0.09, 0.09, 0.022, 0, 1.175, 0, SILVER, 8), ...[...Array(8)].flatMap((_, i) => { const a = i * Math.PI / 4, post = cyl(0.0095, 0.0095, 0.13, Math.sin(a) * 0.08, 1.1, Math.cos(a) * 0.08, SILVER, 8), arch = paint(new THREE.TorusGeometry(0.021, 0.0045, 6, 12, Math.PI).translate(0, 1.13, 0.0685).rotateY(a + Math.PI / 8), GOLD); return [post, arch, ball(0.0125, Math.sin(a) * 0.087, 1.192, Math.cos(a) * 0.087, GOLD)]; }), lathe([[0.08, 0], [0.074, 0.018], [0.052, 0.042], [0.022, 0.056], [0.014, 0.068], [0, 0.068]], 1.186, SILVER), ball(0.021, 0, 1.272, 0, GOLD, 1, 1.3, 1), lathe([[0.025, 0], [0.024, 0.008], [0.012, 0.016], [0, 0.017]], 1.276, SHADE, 14), cyl(0.003, 0.003, 0.02, 0, 1.3, 0, SHADE, 6)],
};
// One medallion, facing +z: an oak tree on purple, inside a silver ring.
const medal = () => { const flat = g => g.rotateX(Math.PI / 2); return [flat(cyl(0.056, 0.056, 0.012, 0, 0, 0, SILVER, 32)), flat(cyl(0.046, 0.046, 0.015, 0, 0, 0, PURPLE, 32)), paint(new THREE.TorusGeometry(0.053, 0.0048, 8, 32), GOLD), box(0.007, 0.03, 0.006, 0, -0.016, 0.009, GOLD), box(0.026, 0.005, 0.006, 0, -0.031, 0.009, GOLD), ...[[0, 0.018, 0.018], [-0.015, 0.007, 0.0135], [0.015, 0.007, 0.0135], [0, 0.003, 0.012]].map(([x, y, r]) => ball(r, x, y, 0.009, GOLD, 1, 1, 0.32))]; };
/** Gold plates and silver rings along a loop of points. out(p) says which way a plate faces. The medallion hangs at `drop`, if there is one. */
function chain(points, out, drop, closed = true) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed), n = Math.round(curve.getLength() / 0.021), list = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = curve.getPointAt(t); curve.getTangentAt(t, X); Z.set(...out(p)).normalize(); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y); m.makeBasis(X, Y, Z).setPosition(p); list.push(...(i % 4 === 1 ? [cyl(0.0185, 0.0185, 0.007, 0, 0, 0, GOLD, 6).rotateX(Math.PI / 2), ball(0.0085, 0, 0, 0.004, PURPLE, 1, 1, 0.55)] : [paint(new THREE.TorusGeometry(0.0085, 0.0024, 6, 12).scale(1.35, 1, 1), SILVER)]).map(g => g.applyMatrix4(m))); }
  if (drop) { m.makeRotationX(drop[3] || 0).setPosition(...drop.slice(0, 3)); list.push(...medal().map(g => g.applyMatrix4(m))); } return list;
}
const hang = [...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2; return [Math.sin(a) * 0.15, 0.17 * Math.cos(a) + (Math.cos(a) < 0 ? -0.05 * Math.cos(a) ** 2 : 0), 0]; }), front = () => [0, 0, 1];
// Worn over his cape: round the back of the neck, over the shoulders, and down to a point on his chest.
const HALF = [[0.13, 0.535, -0.145], [0.235, 0.508, -0.085], [0.282, 0.487, 0.0], [0.262, 0.452, 0.108], [0.198, 0.412, 0.196], [0.122, 0.366, 0.247], [0.052, 0.318, 0.262]], WORN = [[0, 0.548, -0.165], ...HALF, [0, 0.296, 0.265], ...HALF.map(([x, y, z]) => [-x, y, z]).reverse()];
const LAID = [...Array(18)].map((_, i) => { const a = i / 18 * Math.PI * 2; return [Math.sin(a) * 0.24, 0.006, Math.cos(a) * 0.095]; });

let metal; const mesh = list => { metal ||= toon({ vertexColors: true }, { shine: 0.9, fLight: 'outgoingLight+=diffuseColor.rgb*.14;' }); for (const g of list) if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const m = new THREE.Mesh(mergeGeometries(list), metal); m.castShadow = m.receiveShadow = true; return m; };
/** One part on its own, with its middle at (0, 0, 0). */
export function part(id) { const list = id === 'links' ? chain(hang, front) : id === 'medal' ? medal() : MAKE[id](), m = mesh(list); m.geometry.center(); if (id === 'medal') m.geometry.scale(2, 2, 2); return m; }
/** The first n parts, laid out on a table: the mace along x, and the chain in front of it. */
export function laid(n) { const list = []; for (const p of PARTS.slice(0, Math.min(n, 3))) list.push(...MAKE[p.id]().map(g => g.rotateZ(-Math.PI / 2).translate(-0.65, 0.09, -0.12))); if (n > 3) list.push(...chain(LAID, () => [0, 1, 0], n > 4 ? [0, 0.012, 0.155, -Math.PI / 2] : null).map(g => g.translate(0, 0, 0.17))); return list.length ? mesh(list) : null; }
/** Dress Bowers. Puts the chain round his neck and the mace in his sword hand. Returns show(on). */
export function dress(hero) {
  const worn = mesh(chain(WORN, p => [p.x * 1.2, Math.max(0.05, p.y - 0.28) * 2.2, p.z], [0, 0.236, 0.264, -0.05])), mace = mesh(Object.values(MAKE).flatMap(f => f())), blade = [...hero.sword.children]; hero.torso.add(worn); mace.scale.setScalar(0.76); mace.position.y = -0.17; hero.sword.add(mace);
  return on => { worn.visible = mace.visible = on; for (const c of blade) c.visible = !on; };
}

// ---------- THE PICTURE IN THE JOURNAL ----------
/** Both treasures as a drawing. Parts you have are in colour, and the rest are dashed outlines. have: a list of ids. */
export function picture(have) {
  const g = (id, on, off = on) => have.includes(id) ? `<g stroke="#1a0a2e" stroke-width="1.5" stroke-linejoin="round">${on}</g>` : `<g fill="none" stroke="#d9cce8" stroke-width="1.6" stroke-dasharray="4 3">${off.replace(/ (fill|stroke|stroke-width|stroke-dasharray)="[^"]*"/g, '')}</g>`, name = PARTS.filter(p => have.includes(p.id)).map(p => p.n.toLowerCase());
  const plates = [...Array(11)].map((_, i) => { const a = Math.PI * 2 * (i + 1) / 12 + Math.PI, x = 262 + Math.sin(a) * 58, y = 62 - Math.cos(a) * 44; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#e0b64c"/>`; }).join('');
  return `<svg viewBox="-14 -4 344 164" role="img" aria-label="${name.length ? `A drawing of the mace and the chain. In color: ${name.join(', ')}.` : 'A drawing of the mace and the chain, all in dashed outline.'}${name.length && name.length < 5 ? ' The rest is a dashed outline.' : ''}"><g transform="rotate(62 78 80) translate(0 -12)">
    ${g('staff', '<rect x="73" y="86" width="10" height="92" rx="4" fill="#9a6640"/><rect x="71" y="140" width="14" height="5" fill="#d5dade"/><circle cx="78" cy="180" r="8" fill="#d5dade"/>')}${g('neck', '<path d="M73 88h10l3-14c1-8 8-14 14-20H56c6 6 13 12 14 20z" fill="#d5dade"/><path d="M69 80h18" fill="none"/>')}
    ${g('crown', '<rect x="54" y="18" width="48" height="36" fill="#7a4bc0"/><path d="M54 18v36M66 18v36M78 18v36M90 18v36M102 18v36" fill="none"/><rect x="50" y="50" width="56" height="7" rx="2" fill="#d5dade"/><path d="M50 18h56c-3-10-12-15-21-16H71c-9 1-18 6-21 16z" fill="#d5dade"/><ellipse cx="78" cy="-6" rx="7" ry="9" fill="#e0b64c"/>')}</g>
    ${g('links', `<ellipse cx="262" cy="62" rx="58" ry="44" fill="none" stroke="#1a0a2e" stroke-width="5"/><ellipse cx="262" cy="62" rx="58" ry="44" fill="none" stroke="#d5dade" stroke-width="2.5" stroke-dasharray="5 2"/>${plates}`)}${g('medal', '<circle cx="262" cy="126" r="21" fill="#d5dade"/><circle cx="262" cy="126" r="16" fill="#7a4bc0"/><path d="M260 137v-9h4v9zM252 126a5.500 5.500 0 0 1 4-8 6.500 6.500 0 0 1 12 0 5.500 5.500 0 0 1 4 8 5 5 0 0 1-5 3h-10a5 5 0 0 1-5-3z" fill="#e0b64c"/>')}</svg>`;
}
