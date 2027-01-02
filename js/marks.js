// Landmarks from JMU's campus map: rocks, the fountain, and marker stones where other things will go later. The statues are in statues.js.
import * as THREE from 'three';
import { later } from './regions.js';
import { toon, NOISE } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { noise3 } from './util.js';
import { makeStatues } from './statues.js';
import { stoneWork, STONE } from './shapes.js';

const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
// A fountain: drops that rise and fall along simple arcs. size 1 is about two metres tall.
export function spray(x, y, z, size) {
  const n = Math.round(260 * Math.min(4, size)), a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = Math.random(); const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.BufferAttribute(a, 3)); d.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  const p = new THREE.Points(d, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: W.time, col: { value: new THREE.Color('#dff1f6') }, big: { value: size } }, vertexShader: 'uniform float uTime, big; varying float vA, vN; void main(){ float t=fract(uTime*.8/sqrt(big)+position.x), a=position.y*6.283, s=.6+position.z*.9; vec3 p=vec3(cos(a)*s*t*1.9,1.5/big+3.6*t-5.2*t*t,sin(a)*s*t*1.9)*big; p.y+=max(0.,big-1.)*t*1.6; vA=1.-t; vec4 v=modelViewMatrix*vec4(p,1.); vN=-v.z; gl_Position=projectionMatrix*v; gl_PointSize=min(34.*sqrt(big)/max(1.,-v.z),9.); }', fragmentShader: 'uniform vec3 col; varying float vA, vN; void main(){ float fade=.42*smoothstep(1.5,9.,vN); float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(col,(1.-d)*vA*fade); }' })); p.position.set(x, y, z); return p;
}
// The round brick court at the tunnel end of the Quad: rings of brick, a red band and a pale border, four low curved stone walls, and a bronze medallion in the
// middle. The medallion is an original design: a compass over a ridge line, not the university's own seal.
function court() {
  const [X, Z, R] = W.court, y = heightAt(X, Z), group = new THREE.Group(), g = []; group.position.set(X, y, Z);
  const disc = (size, draw, r, h, sharp) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.translate(size / 2, size / 2); x.scale(size / 2 / r, size / 2 / r); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = new THREE.Mesh(new THREE.CircleGeometry(r, 72).rotateX(-Math.PI / 2).translate(0, h, 0), toon({ map: t }, sharp ? { shine: 0.35, fLight: 'outgoingLight+=diffuseColor.rgb*.10;' } : {})); o.receiveShadow = true; group.add(o); };
  disc(2048, x => {
    let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, tones = ['#6d5750', '#7a5f56', '#645451', '#83675c', '#5c4f4e'], reds = ['#8f4a3c', '#9a5545', '#84443a']; x.fillStyle = '#4c423f'; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
    for (let r = 1.75; r < 5.55; r += 0.125) { const n = Math.round(2 * Math.PI * r / 0.24), off = rnd(); for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2, b = (i + 1 + off) / n * Math.PI * 2 - 0.012 / r; x.fillStyle = (r > 4.85 ? reds : tones)[Math.floor(rnd() * (r > 4.85 ? 3 : 5))]; x.beginPath(); x.arc(0, 0, r + 0.113, a, b); x.arc(0, 0, r, b, a, true); x.fill(); } }
    x.lineWidth = R - 5.56; x.strokeStyle = '#c3bcad'; x.beginPath(); x.arc(0, 0, (R + 5.56) / 2, 0, 7); x.stroke(); x.lineWidth = 0.02; x.strokeStyle = '#8f897c'; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; x.beginPath(); x.moveTo(Math.cos(a) * 5.56, Math.sin(a) * 5.56); x.lineTo(Math.cos(a) * R, Math.sin(a) * R); x.stroke(); }
    x.lineWidth = 0.16; x.strokeStyle = '#c3bcad'; x.beginPath(); x.arc(0, 0, 1.68, 0, 7); x.stroke(); }, R, 0.035);
  disc(1024, x => {
    const BRONZE = '#d3ad62', DARK = '#2a2333', ring = (r, w, c) => { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }; x.fillStyle = DARK; x.beginPath(); x.arc(0, 0, 1.6, 0, 7); x.fill(); ring(1.55, 0.07, BRONZE); ring(1.12, 0.035, BRONZE);
    x.save(); x.beginPath(); x.arc(0, 0, 1.08, 0, 7); x.clip(); x.fillStyle = '#5b4a72'; for (const [h, c] of [[0.30, '#4b3f63'], [0.52, '#6a5a3a']]) { x.fillStyle = c; x.beginPath(); x.moveTo(-1.2, 1.2); for (let i = 0; i <= 24; i++) x.lineTo(-1.2 + i * 0.1, h + 0.10 * Math.sin(i * 0.9 + h * 9) + 0.06 * Math.sin(i * 2.1)); x.lineTo(1.2, 1.2); x.fill(); } x.restore();
    for (let i = 0; i < 16; i++) { const long = i % 4 === 0 ? 1.0 : i % 2 === 0 ? 0.72 : 0.46, w = i % 4 === 0 ? 0.15 : 0.10; x.save(); x.rotate(i * Math.PI / 8); for (const s of [-1, 1]) { x.fillStyle = s > 0 ? BRONZE : '#8a6a34'; x.beginPath(); x.moveTo(0, -long); x.lineTo(s * w, -w); x.lineTo(0, 0); x.fill(); } x.restore(); } x.fillStyle = DARK; x.beginPath(); x.arc(0, 0, 0.13, 0, 7); x.fill(); ring(0.13, 0.03, BRONZE);
    const words = 'MEET ME ON THE QUAD  \u2022  FOLLOW THE BRICK HOME  \u2022  '; x.fillStyle = '#f0d9a0'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...words].forEach((c, i) => { x.save(); x.rotate((i / words.length) * Math.PI * 2 - 1.05); x.translate(0, -1.335); x.scale(0.01, 0.01); x.font = '700 24px "Marcellus", serif'; x.fillText(c, 0, 0); x.restore(); }); }, 1.6, 0.05, true);
  for (const [a, b] of W.arcs) for (const [r0, r1, y0, y1, c] of [[R + 0.06, R + 0.56, -0.7, 0.5, STONE], [R - 0.02, R + 0.64, 0.5, 0.63, '#e2dccd']]) { const s = new THREE.Shape(); s.absarc(0, 0, r1, -b, -a); s.absarc(0, 0, r0, -a, -b, true); g.push(paint(new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 18 }).rotateX(-Math.PI / 2).translate(0, y0, 0), c)); }
  const o = new THREE.Mesh(mergeGeometries(g), stoneWork()); o.castShadow = o.receiveShadow = true; group.add(o); return group;
}

// Kissing Rock, from photos: a long limestone outcrop, about 8 metres by 3. Its layers lean, so it rises out of the grass at one end and breaks off
// steeply at the other. Deep cracks split it into blocks, and a smaller boulder sits in front. x runs along it, and z faces the open lawn.
function kissingRock(m) {
  const NX = 150, NZ = 70, P = [], I = [], group = new THREE.Group(), bump = (a, b) => 1 / (1 + ((a - b) * 9) ** 2);
  const tall = x => { const t = (x + 4.0) / 7.7; return t < 0 || t > 1 ? -1 : 1.95 * Math.min(1, 0.10 + 1.22 * t ** 0.85) * (1 - Math.max(0, (t - 0.93) / 0.07) ** 2) * (1 - 0.10 * Math.max(0, t - 0.75) * 4); };
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
    let x = -4.3 + 8.4 * i / NX, z = -2.1 + 4.2 * j / NZ; const wide = 0.75 + 1.15 * Math.sin(Math.min(1, Math.max(0, (x + 4.2) / 6)) * 1.5) + 0.18 * noise3(x * 0.9, 2, 7), h = tall(x), e = Math.min(1, Math.abs(z + 0.1) / wide);
    let y = h < 0 ? -0.6 : h * (1 - e ** 3.2) ** 0.55 * (z > 0 ? 1 - 0.22 * e : 1); if (y > 0.02) {
      const lean = y * 0.92 - x * 0.36 + z * 0.22 + 0.10 * noise3(x * 0.8, y, z * 0.8), k = lean / 0.23, f = k - Math.floor(k), rough = 0.5 + 0.5 * noise3(Math.floor(k) * 3.1, 1.7, 4.2);      // the leaning layers
      y -= (f < 0.25 ? 0.25 - f : 0) * 0.34 * rough; y += 0.16 * noise3(x * 1.3, z * 1.3, 3) + 0.05 * noise3(x * 4.2, z * 4.2, 9);
      const c1 = x - 1.55 - 0.34 * z, c2 = x - 2.75 + 0.22 * z, c3 = x + 0.7 - 0.8 * z; y -= 0.55 * bump(c1, 0) * (0.5 + e) + 0.42 * bump(c2, 0) * (0.4 + e) + 0.2 * bump(c3, 0); }
    P.push(x, Math.max(-0.6, y), z); if (i < NX && j < NZ) { const a = i * (NZ + 1) + j; I.push(a, a + 1, a + NZ + 1, a + 1, a + NZ + 2, a + NZ + 1); } }
  const outcrop = new THREE.BufferGeometry(); outcrop.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); outcrop.setIndex(I); outcrop.computeVertexNormals();
  const lump = (x, z, r, sx, sy, sz, seed) => { const g = new THREE.IcosahedronGeometry(1, 9), p = g.attributes.position; g.deleteAttribute('uv'); g.deleteAttribute('normal'); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), q = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)), n = r * (1 + (1 / q - 1) * 0.45 + noise3(a * 1.6 + seed, b * 1.6, c * 1.6) * 0.22 + noise3(a * 4, b * 4 + seed, c * 4) * 0.07); p.setXYZ(i, x + a * n * sx, b * n * sy + r * 0.12, z + c * n * sz); } g.computeVertexNormals(); return g; };
  const mat = toon({ color: '#7f868d' }, { relief: 'world', vPars: 'varying vec3 vN2, vP2;', vPos: 'vN2=normal; vP2=position;', fPars: 'varying vec3 vN2, vP2;', fColor: 'vec2 r=rockTx(vW,normalize(vN2),.30,1.); float la=(vP2.y*.92-vP2.x*.36+vP2.z*.22+.10*vnoise(vP2.xz*.9))/.23, line=smoothstep(.16,.0,abs(fract(la)-.12))*(.35+.65*vnoise(vec2(floor(la),vP2.x*1.1))); vec3 c=diffuseColor.rgb*r.y*1.2; c=mix(c,vec3(.40,.35,.27)*r.y,.55*smoothstep(.52,.8,vnoise(vP2.xz*1.1+vP2.y*1.7))); c=mix(c,vec3(.62,.62,.58)*r.y,.45*smoothstep(.55,.75,vnoise(vP2.xz*3.1+7.))*smoothstep(.2,.8,vN2.y)); diffuseColor.rgb=c*(1.-.62*line)*mix(.62,1.,smoothstep(-.05,.35,vP2.y));' });
  group.position.set(m.x, heightAt(m.x, m.z) - 0.04, m.z); group.rotation.y = Math.atan2(-0.998, -0.06); for (const g of [outcrop, lump(3.55, 1.5, 0.62, 1.15, 0.8, 0.85, 3), lump(4.2, 0.7, 0.5, 0.9, 0.9, 0.9, 8), lump(-3.6, 1.5, 0.3, 1.4, 0.5, 0.8, 12)]) { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; group.add(o); } return group;
}

// The JMU Letters in front of the Union: three block letters about 2 metres tall, purple on the front and back and gold on the sides, on a low base of
// pebbled concrete. The shapes are this game's own plain capitals, not the university's wordmark. x runs along them, and z comes out of the front.
function jmuLetters(m) {
  const H = 2.05, D = 0.6, EDGE = 0.02, group = new THREE.Group(), g = [], L = [
    [1.65, s => { s.moveTo(0.93, H); s.lineTo(1.65, H); s.lineTo(1.65, 0.42); s.quadraticCurveTo(1.65, 0, 1.23, 0); s.lineTo(0.42, 0); s.quadraticCurveTo(0, 0, 0, 0.42); s.lineTo(0, 0.9); s.lineTo(0.66, 0.9); s.lineTo(0.66, 0.6); s.lineTo(0.93, 0.6); }],
    [2.35, s => { for (const [i, p] of [[0, 0], [0.66, 0], [0.66, 1.08], [1, 0.3], [1.35, 0.3], [1.69, 1.08], [1.69, 0], [2.35, 0], [2.35, H], [1.66, H], [1.175, 1.02], [0.69, H], [0, H]].entries()) s[i ? 'lineTo' : 'moveTo'](...p); }],
    [1.95, s => { s.moveTo(0, H); s.lineTo(0, 0.46); s.quadraticCurveTo(0, 0, 0.46, 0); s.lineTo(1.49, 0); s.quadraticCurveTo(1.95, 0, 1.95, 0.46); s.lineTo(1.95, H); s.lineTo(1.29, H); s.lineTo(1.29, 0.6); s.lineTo(0.66, 0.6); s.lineTo(0.66, H); }]];
  const purple = new THREE.Color('#450084'), gold = new THREE.Color('#cbb677'); let x = -(1.65 + 2.35 + 1.95 + 0.28) / 2;
  for (const [w, draw] of L) { const s = new THREE.Shape(); draw(s); const e = new THREE.ExtrudeGeometry(s, { depth: D - EDGE * 2, bevelThickness: EDGE, bevelSize: 0, bevelOffset: 0, bevelSegments: 1, curveSegments: 8 }).translate(x, 0.2, -D / 2 + EDGE), n = e.attributes.normal, a = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) (Math.abs(n.getZ(i)) > 0.9 ? purple : gold).toArray(a, i * 3); e.setAttribute('color', new THREE.BufferAttribute(a, 3)); e.deleteAttribute('uv'); e.setIndex([...Array(n.count).keys()]); g.push(e); x += w + 0.14; }
  const o = new THREE.Mesh(mergeGeometries(g), toon({ vertexColors: true }, { shine: 0.35 })), base = new THREE.Mesh(paint(new THREE.BoxGeometry(6.75, 0.6, 1.05).translate(0, -0.1, 0), '#a8957c'), stoneWork());
  group.position.set(m.x, heightAt(m.x, m.z), m.z); group.rotation.y = m.turn; for (const q of [o, base]) { q.castShadow = q.receiveShadow = true; group.add(q); } return group;
}

export function makeMarks() {
  const group = new THREE.Group(), parts = [];
  const statues = W.marks.filter(m => m.k.endsWith('jimmy') || m.k === 'dog' || m.k === 'bulldog'); for (const m of statues) later(m.n, m.x, m.z, 8, () => makeStatues([m]));
  for (const m of W.marks) {
    if (statues.includes(m) || m.k === 'yard' || m.k === 'tunnel' || m.k === 'castle' || m.k === 'cubes' || m.k === 'golf') continue;      // these are built in yard.js, tunnel.js, castle.js, cubes.js and course.js
    if (m.k === 'rock') { later(m.n, m.x, m.z, 12, () => kissingRock(m)); continue; }
    if (m.k === 'letters') { later(m.n, m.x, m.z, 8, () => jmuLetters(m)); continue; }
    if (m.k === 'seal') { later(m.n, m.x, m.z, 40, court); continue; }
    const y = heightAt(m.x, m.z);
    if (m.k === 'rock' || m.k === 'spirit') {
      const big = m.k === 'spirit' ? 1.75 : 1.25, g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position; g.deleteAttribute('uv'); g.deleteAttribute('normal');
      for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), n = 1 + noise3(a * 1.3 + 4, b * 1.3, c * 1.3) * 0.32 + noise3(a * 3.1, b * 3.1 + 7, c * 3.1) * 0.10; p.setXYZ(i, a * n * big * 1.1, Math.max(-0.4, b * n * big * 0.72), c * n * big * 0.9); } g.computeVertexNormals();
      const spirit = m.k === 'spirit' ? 'float n1=vnoise(vW.xz*1.9+vW.y*1.6), n2=vnoise(vW.zx*2.7-vW.y*2.1+30.); vec3 k=mix(vec3(.13,.03,.32),vec3(.62,.47,.12),smoothstep(.46,.5,n1)); k=mix(k,vec3(.78,.76,.72),smoothstep(.62,.65,n2)); k=mix(k,vec3(.05,.30,.36),smoothstep(.70,.73,n1)); diffuseColor.rgb=k*(.7+.5*r.y);' : '';
      const o = new THREE.Mesh(g, toon({ color: '#868d94' }, { relief: 'world', vPars: 'varying vec3 vN2;', vPos: 'vN2=normal;', fPars: 'varying vec3 vN2;', fColor: `vec2 r=rockTx(vW,normalize(vN2),.35,.9); diffuseColor.rgb*=r.y*1.15; ${spirit}` })); o.position.set(m.x, y + big * 0.25, m.z); o.castShadow = o.receiveShadow = true; group.add(o);
    } else if (m.k === 'fountain') {
      const ring = (r0, r1, h, at, c) => paint(new THREE.LatheGeometry([[r0, 0], [r1, 0], [r1, h], [r0, h], [r0, 0]].map(q => new THREE.Vector2(...q)), 48), c).translate(m.x, y + at, m.z); parts.push(ring(3.5, 4.1, 0.6, -0.1, '#b9b2a4'), ring(0.01, 3.6, 0.12, -0.1, '#7d8a8c'), ring(0.01, 0.35, 1.5, 0, '#a49c8d'), ring(0.2, 1.3, 0.16, 1.4, '#b9b2a4'));
      const water = new THREE.Mesh(new THREE.CircleGeometry(3.5, 40).rotateX(-Math.PI / 2), toon({ color: '#2f7285', transparent: true, opacity: 0.85 }, { shine: 0.9, relief: 'world', fColor: 'float rr=distance(vW.xz,vec2(' + m.x.toFixed(1) + ',' + m.z.toFixed(1) + ')); relief=vec3(cos(rr*9.-uTime*5.),0.,sin(rr*9.-uTime*5.))*.12;' })); water.position.set(m.x, y + 0.36, m.z); group.add(water);
      group.add(spray(m.x, y, m.z, 1));
    } else {
      parts.push(paint(new THREE.CylinderGeometry(0.42, 0.52, 0.18, 6), '#a7a196').translate(m.x, y + 0.05, m.z), paint(new THREE.CylinderGeometry(0.24, 0.34, 1.15, 6), '#8d9398').translate(m.x, y + 0.7, m.z), paint(new THREE.CylinderGeometry(0.30, 0.26, 0.14, 6), '#cbb677').translate(m.x, y + 1.33, m.z), paint(new THREE.OctahedronGeometry(0.2), '#6b35b0').translate(m.x, y + 1.62, m.z));
    }
  }
  const o = new THREE.Mesh(mergeGeometries(parts), toon({ vertexColors: true })); o.castShadow = o.receiveShadow = true; group.add(o); return group;
}
