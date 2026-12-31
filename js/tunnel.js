// Duke Dog Alley, the tunnel under Interstate 81, following photos of the real one: painted concrete walls that spread out and slope down from each
// mouth, a planted bank behind them, a purple and a gold stripe inside, and lights along both edges of the ceiling.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, mouths, wallLine, bankAt, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { plantShrubs } from './shrubs.js';
import { rng } from './util.js';

const PAINT = '#d3dade', EDGE = '#bcc5ca', STEEL = '#e6eaec', THICK = 0.36;
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
const box = (w, h, d, x, y, z, c) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const pipe = (a, b, r, c = STEEL) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), l = d.length(); return tint(new THREE.CylinderGeometry(r, r, l, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), c); };
const mirror = g => { g.scale(-1, 1, 1); const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } const n = g.attributes.normal; return g; };
const flat = (pts, deep, c) => tint(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep), c);

// Painted lettering on a board. ink on ground colours here all have a contrast of 7 to 1 or better.
export function board(lines, w, h, ink, back, edge, face = '"Marcellus", serif') {
  const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 1024; c.height = Math.round(1024 * h / w); k.fillStyle = back; k.fillRect(0, 0, c.width, c.height); if (edge) { k.strokeStyle = edge; k.lineWidth = 12; k.strokeRect(10, 10, c.width - 20, c.height - 20); }
  let size = c.height / lines.length * 0.78; const set = () => { k.font = `700 ${size}px ${face}`; }; set(); while (Math.max(...lines.map(t => k.measureText(t).width)) > c.width - 70) { size *= 0.95; set(); } k.fillStyle = ink; k.textAlign = 'center'; k.textBaseline = 'middle'; lines.forEach((t, i) => k.fillText(t, c.width / 2, c.height * (i + 0.5) / lines.length + size * 0.05));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: t }, { fLight: 'outgoingLight+=diffuseColor.rgb*(.08+.45*uNight);' })); m.receiveShadow = true; return m;
}

export function makeTunnels(L) {
  const group = new THREE.Group(), shrubs = []; for (const t of W.tunnels) if (t.wing) { inside(t, L, group); mouths(t).forEach((m, i) => mouth(t, m, i, group, shrubs)); } group.add(plantShrubs(shrubs)); return group;
}

function mouth(t, m, which, group, shrubs) {
  const [start, out, lean, top, end] = t.wing, w = t.w / 2, e = w + start, turn = Math.atan(lean), len = out / Math.cos(turn), g = [], here = new THREE.Group(); here.position.set(m.x, m.y, m.z); here.rotation.y = Math.atan2(m.ox, m.oz); group.add(here);
  // The front wall, with a slanted corner at each side of the opening.
  const front = new THREE.Shape([[-e, -0.7], [-w, -0.7], [-w, t.h - 0.42], [-w + 0.42, t.h], [w - 0.42, t.h], [w, t.h - 0.42], [w, -0.7], [e, -0.7], [e, top], [-e, top]].map(q => new THREE.Vector2(...q)));
  g.push(tint(new THREE.ExtrudeGeometry(front, { depth: THICK, bevelEnabled: false }).translate(0, 0, -THICK), PAINT), box(e * 2 + 0.3, 0.16, THICK + 0.22, 0, top + 0.06, -THICK / 2 + 0.05, EDGE));
  g.push(box(t.w + 0.5, 0.10, 0.10, 0, t.h + 0.12, 0.04, EDGE), ...[-1, 1].map(s => box(0.10, t.h + 0.7, 0.10, s * (w + 0.2), t.h / 2 - 0.2, 0.04, EDGE)));
  // The wings: they turn 37 degrees towards you, and slope down to knee height.
  for (const s of [-1, 1]) {
    const wing = [flat([[-0.1, -0.7], [len, -0.7], [len, end], [0, top], [-0.1, top]], THICK, PAINT), flat([[-0.1, top - 0.03], [0, top - 0.03], [len + 0.05, end - 0.03], [len + 0.05, end + 0.11], [0, top + 0.14], [-0.1, top + 0.14]], THICK + 0.18, EDGE).translate(0, 0, 0.09), box(0.34, end + 0.9, 0.5, len, (end - 0.7) / 2 + 0.1, -THICK / 2, PAINT)];
    // A handrail, on brackets.
    const rail = [[0.5, 1.02], [len - 0.35, 0.92]]; wing.push(pipe([rail[0][0], rail[0][1], 0.12], [rail[1][0], rail[1][1], 0.12], 0.028)); for (let k = 0; k < 4; k++) { const x = 0.7 + k * (len - 1.4) / 3; wing.push(pipe([x, 0.99 - 0.015 * k, 0], [x, 1.0 - 0.02 * k, 0.12], 0.018)); } wing.push(pipe([rail[1][0], rail[1][1], 0.12], [rail[1][0], 0.62, 0.12], 0.028));
    for (const q of wing) { q.rotateY(-turn).translate(e, 0, 0); if (s < 0) mirror(q); g.push(q); }
  }
  // Boxes and pipes, a flood light, and a drain in a concrete square on the path.
  g.push(box(0.34, 0.5, 0.2, -w - 0.52, 2.75, 0.1, '#c5cdd2'), pipe([-w - 0.52, 2.5, 0.07], [-w - 0.52, 0.9, 0.07], 0.022, EDGE), box(0.30, 0.55, 0.30, -w - 0.08, 2.65, 0.2, '#4a4e53'), box(0.24, 0.40, 0.04, -w - 0.08, 2.62, 0.36, '#fff3cf'));
  const solid = new THREE.Mesh(mergeGeometries(g), toon({ vertexColors: true }, { fColor: 'float wet=vnoise(vec2(vW.x*1.4+vW.z*1.4,vW.y*.35)); diffuseColor.rgb*=.93+.10*vnoise(vW.xz*2.+vW.y*3.)-.16*smoothstep(.62,.95,wet);' })); solid.castShadow = solid.receiveShadow = true; here.add(solid);
  const put = (o, x, y, z, yaw = 0) => { o.position.set(x, y, z); o.rotation.y = yaw; here.add(o); };
  put(board(['DUKE DOG ALLEY'], 3.7, 0.58, '#3a1466', '#ece9df', '#8d8f94'), 0, t.h + 0.62, 0.03);
  const side = (o, s, along, y) => put(o, s * (e + Math.cos(turn) * along - Math.sin(turn) * 0.02), y, Math.sin(turn) * along + Math.cos(turn) * 0.02, -s * turn), sans = '"Atkinson Hyperlegible", system-ui, sans-serif';
  side(board(['NO MOTOR', 'VEHICLES', 'ALLOWED', 'IN TUNNEL'], 0.72, 0.9, '#8f1d1d', '#fbfaf5', '#8f1d1d', sans), -1, 0.75, 1.95); side(board(['TUNNEL', 'SUBJECT TO', 'FLASH', 'FLOODING'], 0.42, 0.6, '#ffffff', '#1d3f8f', '#ffffff', sans), -1, 1.5, 1.85); side(board(['CYCLISTS', 'SLOW DOWN AND', 'WATCH FOR', 'PEDESTRIANS'], 0.8, 0.85, '#8f1d1d', '#fbfaf5', '#8f1d1d', sans), 1, 0.85, 1.9);

  // The planted bank: a strip of ground from the top of the wall back to the hillside.
  const N = 44, K = 10, half = e + out, deep = t.wing[5], P = [], C = [], I = [], mulch = new THREE.Color('#4b3728'), grass = new THREE.Color('#58752f'), c = new THREE.Color(), spot = (d, q) => { const [f] = wallLine(t, d), p = f - q; return [m.x + m.ox * p + m.oz * d, m.z + m.oz * p - m.ox * d]; };
  for (let i = 0; i <= N; i++) for (let k = 0; k <= K; k++) { const d = -half + half * 2 * i / N, q = 0.02 + (deep - 0.04) * k / K, [x, z] = spot(d * 0.9999, q); P.push(x, Math.max(bankAt(x, z), heightAt(x, z)) + 0.035 * (1 - k / K), z); c.copy(mulch).lerp(grass, Math.max(0, (k / K - 0.72) / 0.28)); C.push(c.r, c.g, c.b); if (i < N && k < K) { const a = i * (K + 1) + k; I.push(a, a + K + 1, a + 1, a + 1, a + K + 1, a + K + 2); } }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); b.setIndex(I); b.computeVertexNormals(); const nn = b.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
  const bed = new THREE.Mesh(b, toon({ vertexColors: true, side: THREE.DoubleSide }, { up: true, fColor: 'diffuseColor.rgb*=.66+.68*vnoise(vW.xz*7.)*vnoise(vW.xz*2.3+4.)+.2*vnoise(vW.xz*19.);' })); bed.receiveShadow = true; group.add(bed);
  const r = rng(40 + which); for (let i = 0; i < 46; i++) { const d = (r() * 2 - 1) * (half - 0.7), q = 0.8 + r() * (deep - 1.6), [x, z] = spot(d, q), tall = !which && Math.abs(d) < 6.5 && q > 1.6, kind = tall ? 'juniper' : r() < 0.4 ? 'white' : r() < 0.45 ? 'gold' : 'low'; if (tall && r() < 0.35) continue; shrubs.push([kind, x, bankAt(x, z) - 0.06, z, tall ? 0.95 + r() * 0.5 : 0.6 + r() * 0.55]); }
}

// The tunnel itself. s: along, d: across, h: up from the floor.
function inside(t, L, group) {
  const g = [], w = t.w / 2, k = 0.35, place = (s0, s1, d0, d1, h0, h1, c) => { const o = box(d1 - d0, h1 - h0, s1 - s0, (d0 + d1) / 2, (h0 + h1) / 2, (s0 + s1) / 2, c), p = o.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (t.yb - t.ya) * p.getZ(i) / t.l); g.push(o); };
  place(0, t.l, -w, w, -0.3, 0.005, '#8c8d8e'); for (const s of [-1, 1]) { const a = Math.min(s * w, s * (w + k)), b = Math.max(s * w, s * (w + k)), q = (h0, h1, c) => place(0.02, t.l - 0.02, Math.min(s * w, s * (w - 0.012)), Math.max(s * w, s * (w - 0.012)), h0, h1, c); place(0, t.l, a, b, -0.6, t.h + k, '#dcdcd2'); q(1.72, 2.08, '#4a2480'); q(1.40, 1.72, '#d3a02f'); q(0, 0.12, '#6f706f'); }
  place(0, t.l, -w - k, w + k, t.h, t.h + k, '#b9b7ae');
  for (const s of [-1, 1]) for (let a = 1.1; a < t.l - 0.6; a += 1.5) { place(a - 0.6, a + 0.6, s * (w - 0.27) - 0.13, s * (w - 0.27) + 0.13, t.h - 0.15, t.h, '#6d6e70'); place(a - 0.54, a + 0.54, s * (w - 0.29) - 0.08, s * (w - 0.29) + 0.08, t.h - 0.175, t.h - 0.15, '#fff3cf'); }
  for (let a = 5; a < t.l - 2; a += 6.5) place(a - 0.16, a + 0.16, -0.55, 0.55, 0, 0.014, '#3b3c3e'); const hole = tint(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 24).translate(0.35, 0.006 + (t.yb - t.ya) * 9 / t.l, 9), '#6a6b6e'); g.push(hole);
  const o = new THREE.Mesh(mergeGeometries(g), toon({ vertexColors: true }, { uniforms: { uTa: { value: new THREE.Vector4(...t.a, ...t.b) }, uTb: { value: new THREE.Vector4(t.ya, t.yb, t.w, t.h) } }, fPars: 'uniform vec4 uTa,uTb;',
    fColor: 'vec2 ab0=uTa.zw-uTa.xy; float s0=dot(vW.xz-uTa.xy,ab0/length(ab0)), j=abs(fract(s0/1.22)-.5)*1.22; diffuseColor.rgb*=mix(1.,.84,smoothstep(.595,.605,j)*step(.6,diffuseColor.r))*(.90+.16*vnoise(vec2(s0*1.3,vW.y*2.)));',
    fLight: 'float ln=length(ab0), y0=mix(uTb.x,uTb.y,s0/ln), in1=smoothstep(-1.,8.,s0)*smoothstep(-1.,8.,ln-s0); outgoingLight*=mix(1.,.30,in1); outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.60)*in1*(.34+.34*smoothstep(0.,uTb.w,vW.y-y0)); if(diffuseColor.r>.9&&diffuseColor.b<.78) outgoingLight=vec3(2.3,2.,1.4);' }));
  o.position.set(t.a[0], t.ya, t.a[1]); o.rotation.y = Math.atan2(t.ux, t.uz); o.castShadow = o.receiveShadow = true; group.add(o);
}
