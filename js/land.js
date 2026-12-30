// The ground you walk on, the water, the hills beyond the map, and the bridges and tunnels.
import * as THREE from 'three';
import { FOG, G, NOISE, toon } from './materials.js';
import { W, X0, X1, Z0, Z1, CELL, NX, NZ, land, ground, heightAt, onSpan } from './world.js';
import { canvas, paint, texture, whole } from './ground.js';
import { clamp, fbm2, lerp, noise2, smooth } from './util.js';
import { mergeGeometries } from './merge.js';

const TILE = 160; let N;                                      // the ground is cut into 160-metre squares, N steps along each side
// Shared by the shaders that need to know the height of the ground or how tall the grass is.
export const L = { uLand: { value: null }, uCover: { value: null }, uLamps: { value: null }, uTA: { value: new THREE.Vector4(1e6, 0, 1e6, 1) }, uTB: { value: new THREE.Vector4(0, 0, 0, 0) }, uLampBox: { value: new THREE.Vector4() } };
const LAND = /* glsl */`
uniform highp sampler2D uLand; uniform sampler2D uCover;
float landAt(vec2 p){ vec2 q=(p-vec2(X0,Z0))/CELL; vec2 i=clamp(floor(q),vec2(0.),vec2(NX-2.,NZ-2.)), f=clamp(q-i,0.,1.); ivec2 k=ivec2(i);
  return mix(mix(texelFetch(uLand,k,0).r,texelFetch(uLand,k+ivec2(1,0),0).r,f.x),mix(texelFetch(uLand,k+ivec2(0,1),0).r,texelFetch(uLand,k+ivec2(1,1),0).r,f.x),f.y); }
float coverAt(vec2 p){ return texture2D(uCover,(p-vec2(X0,Z0))/vec2(SX,SZ)).r; }`;
export const landCode = () => { const f = n => n.toFixed(2); return LAND.replaceAll('NX', f(NX)).replaceAll('NZ', f(NZ)).replaceAll('X0', f(X0)).replaceAll('Z0', f(Z0)).replaceAll('CELL', f(CELL)).replaceAll('SX', f(X1 - X0)).replaceAll('SZ', f(Z1 - Z0)); };
// The colour of grass at a place. The blades and the ground use the same one, so they blend.
export const GRASS = /* glsl */`vec3 lawnCol(vec2 p,float tall){ float n=vnoise(p*.017),m=vnoise(p*.11+9.); vec3 c=mix(vec3(.118,.196,.052),vec3(.215,.275,.082),smoothstep(.2,.8,n)); c=mix(c,vec3(.29,.29,.09),smoothstep(.55,.95,m)*.35*tall); return c*mix(1.16,1.,tall); }`;

// Warm pools of light under the lamps at night. uLamps is a picture of them, painted by props.js.
export const GLOW = 'float glow=texture2D(uLamps,(vW.xz-uLampBox.xy)*uLampBox.zw).r; outgoingLight+=diffuseColor.rgb*vec3(1.5,.98,.50)*glow*smoothstep(.2,.9,uNight);';

export function makeMaps() {
  const h = new THREE.DataTexture(land, NX, NZ, THREE.RedFormat, THREE.FloatType); h.needsUpdate = true; L.uLand.value = h;
  // Grass height, one spot per metre: long in rough ground, short on lawns, none on anything hard.
  const tall = [150, 62, 96, 0, 0, 0, 0, 0, 0, 0], c = new Uint8Array(ground.length); for (let i = 0; i < c.length; i++) c[i] = tall[ground[i]];
  const t = new THREE.DataTexture(c, X1 - X0, Z1 - Z0, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; L.uCover.value = t;
  const u = W.tunnels[0]; if (u) { L.uTA.value.set(...u.a, ...u.b); L.uTB.value.set(u.ya, u.yb, u.w, u.h); }
}

// ---------- GROUND ----------
export class Ground {
  constructor(scene, { sharp = 1024, keep = 14, detail = 1, aniso = 8 } = {}) {
    N = TILE / CELL; Object.assign(this, { sharp, keep, detail, aniso, tiles: [], fine: [] }); this.group = new THREE.Group(); scene.add(this.group);
    this.sheet = whole(2048); this.wide = texture(this.sheet, aniso);
    this.index = [0, 1, 2, 3].map(l => this.weave(1 << l));
    for (let z = Z0; z < Z1; z += TILE) for (let x = X0; x < X1; x += TILE) {
      const mat = this.material(), m = new THREE.Mesh(undefined, mat); m.receiveShadow = true; this.group.add(m);
      const far = this.wide.clone(); far.repeat.set(TILE / (X1 - X0), TILE / (Z1 - Z0)); far.offset.set((x - X0) / (X1 - X0), (z - Z0) / (Z1 - Z0)); mat.map = far;
      this.tiles.push({ x, z, m, far, geo: [], lod: -1, sharp: null });
    }
  }
  material() {
    return toon({ map: null }, { relief: 'world', uniforms: L,
      fPars: `${GRASS} uniform vec4 uTA,uTB,uLampBox; uniform sampler2D uLamps; varying vec2 vG;`, vPars: 'attribute vec2 aG; varying vec2 vG;', vPos: 'vG=aG;',
      fColor: /* glsl */`
        // Cut the ground open where a tunnel runs through it.
        { vec2 ab=uTA.zw-uTA.xy; float l=length(ab); vec2 u=ab/l, q=vW.xz-uTA.xy; float t=dot(q,u), s=abs(dot(q,vec2(-u.y,u.x))), y=mix(uTB.x,uTB.y,clamp(t/l,0.,1.)); if(t>-.05&&t<l+.05&&s<uTB.z*.5+.02&&vW.y<y+uTB.w+.1&&vW.y>y-.6) discard; }
        vec4 on=diffuseColor; float slope=1.-normalize(vec3(vG.x,1.,vG.y)).y, near=smoothstep(130.,20.,length(vW-cameraPosition));
        vec3 g=lawnCol(vW.xz,.45);
        vec4 a=flatTx(vW.xz,.34,2.), b=flatTx(vW.zx+4.,.063,2.);
        g*=mix(1.,a.w*1.10,.75*near)*mix(1.,b.w*1.12,.6);
        vec3 dirt=vec3(.235,.170,.100); vec4 d=flatTx(vW.xz,.30,1.); float bare=smoothstep(.20,.40,slope+(vnoise(vW.xz*.4)-.5)*.10+(a.z-.5)*.06); g=mix(g,dirt*d.w*1.1,bare*.8);
        // Streets and paths: a little grit up close, and a few worn patches.
        vec4 e=flatTx(vW.xz,.9,1.); vec3 hard=on.rgb*mix(1.,mix(.84,1.14,e.w),near*.8)*(.93+.14*vnoise(vW.xz*.23));
        relief=vec3(a.x,0.,a.y)*mix(.9,.0,on.a)*near+vec3(e.x,0.,e.y)*.22*on.a*near;
        diffuseColor=vec4(g*(1.-on.a)+hard,1.);`,
      fLight: GLOW,
    });
  }
  weave(step) {                                               // which corners make which triangles, with a skirt to hide gaps between squares
    const n = N / step, r = n + 1, I = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * r + i; I.push(k, k + r, k + 1, k + 1, k + r, k + r + 1); }
    const s = r * r, rim = this.rim(n); rim.forEach((k, i) => { const q = (i + 1) % rim.length; I.push(k, rim[q], s + i, rim[q], s + q, s + i); }); return I;
  }
  rim(n) { const r = n + 1, o = []; for (let i = 0; i < n; i++) o.push(i); for (let j = 0; j < n; j++) o.push(j * r + n); for (let i = n; i > 0; i--) o.push(n * r + i); for (let j = n; j > 0; j--) o.push(j * r); return o; }
  shape(t, l) {
    if (t.geo[l]) return t.geo[l];
    const step = 1 << l, n = N / step, i0 = (t.x - X0) / CELL, j0 = (t.z - Z0) / CELL, P = [], U = [], S = [], M = [];
    const h = (i, j) => land[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
    const add = (i, j, drop) => { const a = i0 + i * step, b = j0 + j * step, gx = (h(a - 1, b) - h(a + 1, b)) / (2 * CELL), gz = (h(a, b - 1) - h(a, b + 1)) / (2 * CELL), k = Math.hypot(gx, 1, gz); P.push(t.x + i * step * CELL, h(a, b) - drop, t.z + j * step * CELL); M.push(gx / k, 1 / k, gz / k); U.push(i / n, j / n); S.push(gx, gz); };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) add(i, j, 0); for (const k of this.rim(n)) add(k % (n + 1), Math.floor(k / (n + 1)), 1.2 * step);
    const g = new THREE.BufferGeometry(); for (const [k, a, c] of [['position', P, 3], ['normal', M, 3], ['uv', U, 2], ['aG', S, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, c)); g.setIndex(this.index[l]); g.computeBoundingSphere(); return t.geo[l] = g;
  }
  // Pick a level of detail for each square, and paint at most one sharp picture a frame.
  update(x, z, hurry = false) {
    let want = null, wd = hurry ? 200 : 170; const D = this.detail;
    for (const t of this.tiles) {
      const d = t.d = Math.hypot(Math.max(t.x - x, 0, x - t.x - TILE), Math.max(t.z - z, 0, z - t.z - TILE)), l = d < 150 * D ? 0 : d < 420 * D ? 1 : d < 900 * D ? 2 : 3;
      if (l !== t.lod) { t.lod = l; t.m.geometry = this.shape(t, l); }
      if (!t.sharp && d < wd) { wd = d; want = t; }
    }
    if (!want) return false;
    let cv; if (this.fine.length >= this.keep) { const o = this.fine.reduce((a, b) => a.d > b.d ? a : b); if (o.d <= want.d) return false; this.fine.splice(this.fine.indexOf(o), 1); cv = o.sharp; o.sharp = null; o.m.material.map = o.far; } else cv = texture(canvas(this.sharp), this.aniso);
    paint(cv.image, want.x, want.z, TILE, TILE, true); cv.needsUpdate = true; want.sharp = cv; want.m.material.map = cv; this.fine.push(want); return true;
  }
}

// ---------- THE HILLS BEYOND ----------
// The real ground ends at the edge of the map. Past it, gentle made-up hills run out to the ridges you can see from Harrisonburg:
// Massanutten to the east, and the long line of Shenandoah Mountain in the west.
export function makeBeyond() {
  const A = 180, rings = [1, 1.02, 1.10, 1.22, 1.4, 1.65, 2, 2.5, 3.1, 3.7, 4.3], P = [], I = [], C = [], c = new THREE.Color(), HX = (X1 - X0) / 2, HZ = (Z1 - Z0) / 2, OZ = (Z0 + Z1) / 2;
  const ridge = (px, pz) => {
    let h = 0; const wall = (x0, z0, x1, z1, top, wide, rough) => { const ex = x1 - x0, ez = z1 - z0, u = clamp(((px - x0) * ex + (pz - z0) * ez) / (ex * ex + ez * ez)), d = Math.hypot(px - x0 - ex * u, pz - z0 - ez * u); h = Math.max(h, top * (1 - u * 0.15) * Math.exp(-((d / wide) ** 2)) * (1 + rough * noise2(u * 9 + top, 3))); };
    wall(4300, 2650, 6200, -3600, 255, 560, 0.16); wall(-5200, 4200, -4300, -5200, 175, 620, 0.25); return h; };
  for (const s of rings) for (let i = 0; i < A; i++) {
    const a = i / A * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), m = 1 / Math.max(Math.abs(dx) / HX, Math.abs(dz) / HZ), ex = dx * m, ez = dz * m, x = ex * s, z = ez * s + OZ, e = heightAt(ex * 0.999, ez * 0.999 + OZ), t = smooth(1, 1.6, s);
    const y = (s === 1 ? e - 0.6 : lerp(e, 28 + fbm2(x * 0.0011, z * 0.0011) * 70, t)) + ridge(x, z) * smooth(1.2, 2.2, s); P.push(x, y, z);
    const wood = smooth(-0.1, 0.25, noise2(x * 0.006, z * 0.006)) * smooth(1.0, 1.3, s), high = smooth(70, 130, y); c.setRGB(lerp(0.15, 0.055, Math.max(wood, high)), lerp(0.235, 0.115, Math.max(wood, high)), lerp(0.06, 0.05, Math.max(wood, high))); C.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A; I.push(a, b, a + A, b, b + A, a + A); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, toon({ vertexColors: true, side: THREE.DoubleSide }, { fColor: 'diffuseColor.rgb*=.72+.5*vnoise(vW.xz*.03)*(.5+vnoise(vW.xz*.11));' })); m.frustumCulled = false; return m;
}

// ---------- WATER ----------
export function makeWater() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...G, ...L },
    vertexShader: 'varying vec3 vFogWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.); vFogWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`
      #define USE_FOG
      ${NOISE} ${landCode()}
      uniform float uTime;
      ${FOG.fog_pars_fragment}
      void main(){
        vec3 w=vFogWorld; vec2 p=w.xz; float depth=w.y-landAt(p); if(depth<-.05) discard;
        float t=uTime*.32; vec2 e=vec2(.12,0.);
        #define WAVE(q) (vfbm((q)*.55+vec2(t,t*.6))+vfbm((q)*1.3-vec2(t*.8,-t*.5))*.45)
        float a=WAVE(p); vec3 n=normalize(vec3(a-WAVE(p+e.xy),.85,a-WAVE(p+e.yx)));
        vec3 v=normalize(w-cameraPosition), r=reflect(v,normalize(mix(vec3(0,1,0),n,.36))); r.y=abs(r.y)+.02;
        // Follow the reflected ray over the land, so the banks show in the water.
        vec3 sky=skyColor(r); float s=2.; for(int i=0;i<13;i++){ vec3 q=w+r*s; if(landAt(q.xz)+5.*step(.2,coverAt(q.xz))*step(9.,s)>q.y){ sky=vec3(.08,.14,.05)*(uSunCol*.8+.25); break; } s*=1.42; }
        float f=.04+.96*pow(1.-max(dot(-v,n),0.),4.);
        vec3 deep=mix(vec3(.13,.30,.22),vec3(.025,.095,.10),smoothstep(.1,2.2,depth))*(uSunCol*.5+uHorizon*.35), c=mix(deep,sky,f);
        c+=uSunCol*pow(max(dot(r,uSun),0.),380.)*5.;
        float foam=smoothstep(.22,.02,depth+vnoise(p*2.+t)*.12); c=mix(c,vec3(.9,.95,.95)*(uSunCol*.5+uHorizon*.4),foam*.55);
        gl_FragColor=vec4(haze(c,w),clamp(.55+depth*.6+foam,0.,.97)*smoothstep(-.05,.05,depth));
      }`,
  });
  const g = new THREE.Group();
  for (const l of W.lakes) { const s = new THREE.Shape(l.p.map(q => new THREE.Vector2(q[0], -q[1]))), m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), mat); m.position.y = l.y; m.renderOrder = 2; g.add(m); }
  return g;
}

// ---------- BRIDGES AND TUNNELS ----------
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.index) g.setIndex([...Array(n).keys()]); g.deleteAttribute('uv'); return g; };
export function makeSpans() {
  const parts = [];
  // A box in the bridge's own space: s along, d across, h up from the walking surface.
  const box = (o, s0, s1, d0, d1, h0, h1, c) => {
    const g = new THREE.BoxGeometry(d1 - d0, h1 - h0, s1 - s0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const s = p.getZ(i) + (s0 + s1) / 2, d = p.getX(i) + (d0 + d1) / 2, h = p.getY(i) + (h0 + h1) / 2, y = o.ya + (o.yb - o.ya) * s / o.l; p.setXYZ(i, o.a[0] + o.ux * s - o.uz * d, y + h, o.a[1] + o.uz * s + o.ux * d); }
    g.computeVertexNormals(); g.scale(1, 1, 1); if (true) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } g.computeVertexNormals(); } parts.push(tint(g, c));
  };
  for (const b of W.bridges) {
    const w = b.w / 2, top = b.k === 'road' ? '#54565a' : b.k === 'rail' ? '#7b746b' : '#b9b2a4', deck = b.k === 'walk' ? 0.35 : 0.95;
    box(b, 0, b.l, -w, w, -deck, 0, '#a7a196'); box(b, 0, b.l, -w + 0.3, w - 0.3, -0.05, 0.02, top);
    if (b.k === 'road' && b.w > 13) for (const d of [-0.14, 0.14]) box(b, 0, b.l, d - 0.05, d + 0.05, 0, 0.03, '#d9a92e');
    for (const s of [-1, 1]) { if (b.k === 'road') box(b, 0, b.l, s * w - (s > 0 ? 0.3 : 0), s * w + (s < 0 ? 0.3 : 0), 0, 0.85, '#bdb7aa'); box(b, 0, b.l, s * w - 0.04 - s * 0.1, s * w + 0.04 - s * 0.1, 1.08, 1.16, '#3c4046'); for (let k = 0.5; k < b.l; k += 2) box(b, k - 0.03, k + 0.03, s * w - 0.03 - s * 0.1, s * w + 0.03 - s * 0.1, 0, 1.1, '#3c4046'); }
    if (b.l > 34) for (let k = 1, n = Math.round(b.l / 26); k < n; k++) { const s = b.l * k / n, q = onSpan(b, b.a[0] + b.ux * s, b.a[1] + b.uz * s), deep = q.y - heightAt(b.a[0] + b.ux * s, b.a[1] + b.uz * s) + 1; if (deep > 2.5) for (const d of b.w > 6 ? [-w * 0.6, 0, w * 0.6] : [0]) box(b, s - 0.45, s + 0.45, d - 0.45, d + 0.45, -deep, -deck, '#9d978b'); }
  }
  const group = new THREE.Group(), solid = new THREE.Mesh(mergeGeometries(parts), toon({ vertexColors: true }, { fColor: 'diffuseColor.rgb*=.90+.16*vnoise(vW.xz*1.7+vW.y*2.);' })); solid.castShadow = solid.receiveShadow = true; group.add(solid);
  parts.length = 0;
  for (const t of W.tunnels) {
    const w = t.w / 2, k = 0.35; box(t, -0.6, t.l + 0.6, -w, w, -0.3, 0, '#8f897d'); box(t, -0.6, t.l + 0.6, -w - k, -w, -0.6, t.h + k, '#b5a48c'); box(t, -0.6, t.l + 0.6, w, w + k, -0.6, t.h + k, '#b5a48c'); box(t, -0.6, t.l + 0.6, -w - k, w + k, t.h, t.h + k, '#a99d8b');
    for (const [a, b] of [[-0.9, -0.5], [t.l + 0.5, t.l + 0.9]]) { box(t, a, b, -w - 1.1, -w, -0.6, t.h + 0.9, '#8d929a'); box(t, a, b, w, w + 1.1, -0.6, t.h + 0.9, '#8d929a'); box(t, a, b, -w - 1.1, w + 1.1, t.h, t.h + 1.0, '#7d828b'); }
    box(t, 0.5, t.l - 0.5, -w, -w + 0.03, 0.9, 1.25, '#4a2480'); box(t, 0.5, t.l - 0.5, w - 0.03, w, 0.9, 1.25, '#4a2480'); for (let s = 4; s < t.l; s += 7) box(t, s - 1, s + 1, -0.12, 0.12, t.h - 0.08, t.h - 0.01, '#fff3cf');
  }
  if (parts.length) {
    const tube = new THREE.Mesh(mergeGeometries(parts), toon({ vertexColors: true }, { uniforms: L, fPars: 'uniform vec4 uTA,uTB;', fLight: `{ vec2 ab=uTA.zw-uTA.xy; float l=length(ab), s=dot(vW.xz-uTA.xy,ab/l), y=mix(uTB.x,uTB.y,s/l), in1=smoothstep(-1.,9.,s)*smoothstep(-1.,9.,l-s)*step(vW.y,y+uTB.w+.05); float lamp=.55+.45*cos((s-4.)/7.*6.283); outgoingLight*=mix(1.,.30,in1); outgoingLight+=diffuseColor.rgb*vec3(1.,.82,.52)*in1*lamp*.55; if(diffuseColor.r>.95) outgoingLight=vec3(2.2,1.9,1.3); }` }));
    tube.castShadow = tube.receiveShadow = true; group.add(tube);
  }
  return group;
}
