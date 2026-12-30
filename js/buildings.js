// Empty shells for every building: walls, windows, roofs, front doors and name signs. All built from the outlines in data/world.json.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { rng } from './util.js';

const BLOCK = 320;                                            // buildings are drawn in 320-metre squares, so squares behind you can be skipped
// Wall kinds, in the order the shader knows them, with a few colours each.
const WALLS = { stone: [0, ['#a9aba8', '#a2a5a6', '#b0b0ab']], brick: [1, ['#9a5d48', '#a2654c', '#8f5644', '#a56f57']], dark: [2, ['#93604c', '#8c5a48']], tan: [3, ['#c2ae8b', '#b9a27e', '#cbb999']], pale: [4, ['#cdc6b6', '#c4c1b8', '#d4ccba']], deck: [5, ['#b9b3a7']], stand: [6, ['#a9a7a6']], glass: [8, ['#c3ccd0']], metal: [9, ['#d9dcdc', '#cfd3d6']], buff: [1, ['#b98f5e', '#b48a5a']], white: [3, ['#d9d6cc', '#d2d0c8']], cobrick: [1, ['#9c5d47']], siding: [7, ['#e2dccd', '#c9d0cc', '#d8c9a8', '#a9b7bd', '#c7b7a4', '#eee9df', '#b5bda5']] };
const ROOFS = { tile: ['#b86244', '#ae5a3e'], slate: ['#6d727a', '#787c80', '#62676f', '#7f776d'], brown: ['#75614f', '#7d6855'], flat: ['#a29f98', '#aeaaa2', '#969490'], light: ['#bdb6a8', '#c4beb2'], blue: ['#4a6076'], teal: ['#4c8f8c', '#478683'], grey: ['#76747b'], white: ['#dfe1e0'] };
export const LOOK = { purple: '#450084', gold: '#cbb677' };

function geometry(o) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); if (o.n) g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
  if (o.w) g.setAttribute('aWall', new THREE.Float32BufferAttribute(o.w, 4)); if (o.k) g.setAttribute('aKind', new THREE.Float32BufferAttribute(o.k, 4)); g.setIndex(o.i); if (!o.n) g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

const wallMaterial = () => toon({ vertexColors: true, side: THREE.DoubleSide }, {
  relief: 'world', shine: 0.05,
  vPars: 'attribute vec4 aWall, aKind; varying vec4 vA, vB; varying vec3 vN2;', vPos: 'vA=aWall; vB=aKind; vN2=normal;',
  fPars: 'varying vec4 vA, vB; varying vec3 vN2; float glass; float lamp;',
  // vA: metres along the wall, metres above the ground floor, length of the wall, height of the eaves. vB: kind, height of a storey, a number of its own, 1 on the inside of a parapet
  fColor: /* glsl */`
    float kind=floor(vB.x+.5), u=vA.x, v=vA.y, fu=fwidth(u)+1e-4, fv=fwidth(v)+1e-4; glass=0.; lamp=0.;
    vec3 base=diffuseColor.rgb; float close1=smoothstep(.16,.03,max(fu,fv));
    vec3 sd=normalize(vec3(-vN2.z,0.,vN2.x)+1e-5);
    if(kind<.5){           // bluestone: rough blocks of different sizes, blue-grey with a little tan
      float row=floor(v/.34), h=h21(vec2(row,3.)), cu=u/(.55+.5*h)+h*7., id=floor(cu); vec2 q=vec2(fract(cu),fract(v/.34)); float r=h21(vec2(id,row)+floor(vB.z+.5));
      vec3 st=base*mix(.78,1.20,r); st=mix(st,base*vec3(1.18,1.04,.84),step(.80,h21(vec2(row,id)))*.7); float gap=smoothstep(0.,.07,min(min(q.x,1.-q.x)*(.55+.5*h)/.34,min(q.y,1.-q.y))); base=mix(base,st*mix(.72,1.,gap),mix(.35,1.,close1));
      relief+=(vec3(0.,1.,0.)*(smoothstep(.12,.0,q.y)-smoothstep(.88,1.,q.y))*-.5+sd*(vnoise(vec2(u,v)*6.)-.5)*.6)*close1;
    } else if(kind<2.5){   // brick
      float row=floor(v/.075), cu=u/.23+mod(row,2.)*.5; vec2 q=vec2(fract(cu),fract(v/.075)); float r=h21(vec2(floor(cu),row)), m=smoothstep(0.,.09,q.x)*smoothstep(0.,.18,q.y), c2=smoothstep(.030,.008,max(fu,fv)); base*=mix(1.,mix(.80,1.16,r),max(c2,.0)); base=mix(base,vec3(.55,.50,.44),(1.-m)*c2*.65); base*=.93+.14*vnoise(vec2(u*.35,v*.5)+floor(vB.z+.5));
    } else if(kind<4.5){   // block and panels
      vec2 s=kind<3.5?vec2(.8,.4):vec2(3.6,vB.y*.5), q=fract(vec2(u,v)/s), w=vec2(fu,fv)/s; vec2 e=smoothstep(vec2(0.),vec2(.02)/s+w,min(q,1.-q)); base*=mix(.80,1.,mix(1.,e.x*e.y,smoothstep(.4,.1,max(w.x,w.y))))*(.95+.10*h21(floor(vec2(u,v)/s)));
    } else if(kind>8.5){ float q=abs(fract(u/.6)-.5), c=smoothstep(.35,.1,fu); base*=mix(1.,mix(.80,1.04,smoothstep(.02,.14,q)),c); relief+=sd*(smoothstep(.0,.08,q-.02)-smoothstep(.10,.18,q))*.35*c;      // ribbed metal
    } else if(kind>7.5){                         // glass walls: tall panes in a pale frame, with a darker band at each floor
      vec2 s=vec2(1.55,vB.y*.5), q=abs(fract(vec2(u,v)/s)-.5)*s, id=floor(vec2(u,v)/s); float frame=max(1.-smoothstep(s.x*.5-.05-fu,s.x*.5-.05,s.x*.5-q.x+s.x*.5-.10),0.); vec2 e=s*.5-q; frame=max(1.-smoothstep(.045,.045+fu,e.x),1.-smoothstep(.045,.045+fv,e.y)); float band=1.-smoothstep(.16,.16+fv,abs(fract(v/vB.y+.5)-.5)*vB.y);
      vec3 dir=normalize(vW-cameraPosition), r=reflect(dir,normalize(vN2*sign(dot(vN2,-dir)+1e-4))); r.y=abs(r.y)*.8+.12; float one=h21(id+floor(vB.z+.5)*3.); vec3 pane=mix(vec3(.045,.10,.15),skyColor(normalize(r))*.60,.35+.5*pow(1.-abs(dot(dir,vN2)),2.))*(.86+.24*one);
      float far1=smoothstep(.25,.7,max(fu,fv)); base=mix(pane,base*.85,mix(max(frame,band*.8),.22,far1)); glass=(1.-max(frame,band))*(1.-far1*.4); lamp=glass*step(.45,one)*.55;
    } else if(kind>6.5){ float q=fract(v/.18); base*=mix(1.,mix(.72,1.02,smoothstep(0.,.25,q)),close1); }      // lap siding
    float top=vA.w, storeys=max(1.,floor(top/vB.y+.35)), lv=floor(v/vB.y), f=fract(v/vB.y);
    if(kind>4.5&&kind<5.5){                     // parking deck: open strips between the floors
      float open=smoothstep(.36,.36+fv*.6,f)*smoothstep(.93,.93-fv*.6,f)*step(0.,v)*step(lv,storeys-1.5+.6), col=smoothstep(.35,.35+fu,abs(fract(u/8.)-.5)*8.); col=1.-smoothstep(3.65,3.65+fu,abs(fract(u/8.)-.5)*8.);
      base=mix(base,vec3(.045,.045,.05)+vec3(.05)*smoothstep(.93,.5,f),open*col); lamp=open*col*.25;
    } else if(kind>5.5&&kind<6.5){ base*=mix(.86,1.,step(.12,fract(v/1.7))); base=mix(base,vec3(.085,.02,.21),smoothstep(top-1.3,top-1.25,v)); }
    else if(kind<7.5&&vA.z>2.4&&v>0.&&lv<storeys&&vB.w<.5){
      // Windows: an even number of bays along each wall.
      float bay=kind<2.5?3.1:kind<3.5?3.4:kind<4.5?3.6:3.0, wide=kind<2.5?.40:kind<3.5?.46:kind<4.5?.78:.34, lo=kind<.5?.26:.28, hi=kind<4.5&&kind>3.5?.80:.80, n=max(1.,floor((vA.z-.6)/bay)), s=(vA.z-.6)/n, cu=(u-.3)/s, id=floor(cu), q=abs(fract(cu)-.5)*s, half1=wide*bay*.5;
      if(cu>0.&&cu<n){
        float ax=1.-smoothstep(half1-fu*.6,half1+fu*.6,q), ay=smoothstep(lo-fv*.5/vB.y,lo+fv*.5/vB.y,f)*(1.-smoothstep(hi-fv*.5/vB.y,hi+fv*.5/vB.y,f)), tx1=1.-smoothstep(half1+.13,half1+.13+fu,q), ty=smoothstep(lo-.055-fv/vB.y,lo-.055,f)*(1.-smoothstep(hi+.045,hi+.045+fv/vB.y,f));
        float in1=ax*ay, trim=max(0.,tx1*ty-in1); base=mix(base,kind<4.5&&kind>2.5?base*.72:vec3(.70,.67,.59),trim*.9);
        float bars=max(1.-smoothstep(.022,.022+fu,q),1.-smoothstep(.022,.022+fv,abs(f-(lo+hi)*.5)*vB.y)); if(kind>3.5&&kind<4.5) bars=max(bars,1.-smoothstep(.03,.03+fu,abs(q-half1*.5)));
        vec3 dir=normalize(vW-cameraPosition), r=reflect(dir,normalize(vN2*sign(dot(vN2,-dir)+1e-4))); r.y=abs(r.y)*.8+.12; vec3 sky=skyColor(normalize(r)); float one=h21(vec2(id,lv)+floor(vB.z+.5)*3.);
        vec3 pane=mix(vec3(.035,.045,.06),sky*.55,.30+.5*pow(1.-abs(dot(dir,vN2)),2.))*(.8+.35*one); pane=mix(pane,vec3(.62,.60,.54),bars*.85); base=mix(base,pane,in1); glass=in1*(1.-bars); lamp=in1*(1.-bars)*step(.52,one)*(.5+.6*fract(one*17.));
      }
    }
    base*=mix(.70,1.,smoothstep(-.2,.9,v)); base=mix(base,mix(vec3(.62,.59,.52),base,step(6.5,kind)*.4),smoothstep(top-.42,top-.40,v)*step(kind,4.6)*step(vB.w,.5));      // damp at the foot, a pale band under the roof
    diffuseColor.rgb=base;`,
  fLight: 'outgoingLight=mix(outgoingLight,diffuseColor.rgb*(uSunCol*.25+uHorizon*.55),glass*.55); outgoingLight+=diffuseColor.rgb*uHorizon*vec3(.30,.26,.21)*(1.-glass); outgoingLight+=vec3(1.5,.92,.42)*lamp*smoothstep(.25,.9,uNight)*1.1;',
});
const roofMaterial = () => toon({ vertexColors: true, side: THREE.DoubleSide }, {
  relief: 'world', vPars: 'varying vec3 vN2; attribute vec4 aKind; varying float vK;', vPos: 'vN2=normal; vK=aKind.x;', fPars: 'varying vec3 vN2; varying float vK;',
  fColor: /* glsl */`
    vec3 n=normalize(vN2); n*=sign(n.y+1e-4); float steep=length(n.xz); vec2 dn=steep>.05?n.xz/steep:vec2(1.,0.); float across=dot(vW.xz,vec2(-dn.y,dn.x)), down=vW.y/max(.2,steep), w=fwidth(across), wd=fwidth(down);
    if(vK<.5){ float q=fract(across/.30), c=smoothstep(.14,.03,w); relief+=vec3(-dn.y,0.,dn.x)*cos(q*6.283)*.75*c; float row=fract(down/.42); diffuseColor.rgb*=mix(1.,mix(.60,1.12,sin(q*3.1416))*mix(.74,1.04,smoothstep(0.,.22,row)),c)*(.84+.32*h21(floor(vec2(across/.30,down/.42)))*c+.16*(1.-c)); }
    else if(vK<1.5){ float row=floor(down/.18), c=smoothstep(.12,.03,max(w,wd)); diffuseColor.rgb*=mix(1.,mix(.76,1.05,smoothstep(0.,.25,fract(down/.18)))*(.86+.26*h21(vec2(floor(across/.32+mod(row,2.)*.5),row))),c); }
    else if(vK>3.5){ float q=fract(across/.45), c=smoothstep(.2,.05,w); diffuseColor.rgb*=mix(1.,mix(1.22,.94,smoothstep(.0,.12,min(q,1.-q))),c)*(.95+.08*vnoise(vW.xz*.3)); }      // standing-seam metal
    else if(vK>2.5){ float q=vW.y/.42, w3=fwidth(q); diffuseColor.rgb*=mix(1.,mix(.74,1.14,smoothstep(.0,.35,fract(q))),smoothstep(.6,.2,w3)); }      // rows of seats
    else diffuseColor.rgb*=.88+.20*vnoise(vW.xz*.45)+.05*vnoise(vW.xz*3.);`,
  fLight: 'outgoingLight+=diffuseColor.rgb*uHorizon*vec3(.26,.22,.18);',
});

function build(b, wall, roof, r) {
  const [kind, cols] = WALLS[b.w], c = new THREE.Color(cols[Math.floor(r() * cols.length)]), rc = new THREE.Color(ROOFS[b.r][Math.floor(r() * ROOFS[b.r].length)]), seed = Math.floor(r() * 97), flat = !b.roof, stand = b.w === 'stand', blank = b.o && b.g - heightAt(b.x, b.z) > 4 ? 2 : 0, rim = flat ? 0.75 : 0.05, P = b.p, n = P.length;
  const quad = (o, a, d, ya, yb, u0, u1, tops, nx, nz, inner) => { const k = o.p.length / 3, l = u1 - u0; o.p.push(a[0], ya[0], a[1], d[0], ya[1], d[1], d[0], yb[1], d[1], a[0], yb[0], a[1]); for (let i = 0; i < 4; i++) { o.n.push(nx, 0, nz); o.c.push(c.r, c.g, c.b); o.k.push(kind, b.lh, seed, inner ? 1 : blank); } o.w.push(u0, ya[0] - b.g, l, tops, u1, ya[1] - b.g, l, tops, u1, yb[1] - b.g, l, tops, u0, yb[0] - b.g, l, tops); o.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i < n; i++) {
    const a = P[i], d = P[(i + 1) % n], l = Math.hypot(d[0] - a[0], d[1] - a[1]); if (l < 0.02) continue; const nx = (d[1] - a[1]) / l, nz = -(d[0] - a[0]) / l, ta = b.t ? b.t[i] : b.e + rim, td = b.t ? b.t[(i + 1) % n] : b.e + rim;
    quad(wall, a, d, [b.b, b.b], [ta, td], 0, l, (stand ? Math.max(ta, td) : b.e + rim) - b.g, nx, nz, false);
    if (flat) quad(wall, [a[0] - nx * 0.3, a[1] - nz * 0.3], [d[0] - nx * 0.3, d[1] - nz * 0.3], [b.e - 0.05, b.e - 0.05], [ta, td], 0, l, b.e + 9 - b.g, -nx, -nz, true);
  }
  const V = b.roof || P.map(q => [q[0], b.e, q[1]]), k0 = roof.p.length / 3, rk = stand ? 3 : b.r === 'tile' ? 0 : flat ? 2 : ['blue', 'teal', 'light', 'white'].includes(b.r) ? 4 : 1; if (stand) rc.set('#c9c7ca');
  // Give every triangle its own corners, so each face of the roof stays crisp.
  for (let i = 0; i < b.ri.length; i++) { const q = V[b.ri[i]]; roof.p.push(...q); roof.c.push(rc.r, rc.g, rc.b); roof.k.push(rk, 0, 0, 0); roof.i.push(k0 + i); }
}

export function makeBuildings() {
  const group = new THREE.Group(), blocks = new Map(), r = rng(77), wm = wallMaterial(), rm = roofMaterial();
  for (const b of W.buildings) { const k = `${Math.floor(b.x / BLOCK)},${Math.floor(b.z / BLOCK)}`; if (!blocks.has(k)) blocks.set(k, [{ p: [], n: [], c: [], w: [], k: [], i: [] }, { p: [], c: [], k: [], i: [] }]); build(b, ...blocks.get(k), r); }
  for (const [w, t] of blocks.values()) {
    const g = geometry(t), n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));      // roofs always face the sky
    for (const m of [new THREE.Mesh(geometry(w), wm), new THREE.Mesh(g, rm)]) { m.castShadow = m.receiveShadow = true; group.add(m); }
  }
  group.add(makeDoors(), makeSigns(), makeCupola()); return group;
}

// ---------- FRONT DOORS ----------
const coloured = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const box = (w, h, d, x, y, z, c) => coloured(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
function makeDoors() {
  const group = new THREE.Group(), mat = toon({ vertexColors: true }, { shine: 0.2 });
  const kinds = [
    [b => b.d && !b.s, mergeGeometries([box(1.3, 2.35, 0.16, 0, 1.17, 0, '#e9e4d8'), box(0.96, 2.08, 0.2, 0, 1.06, 0.02, '#5b2f28'), box(0.07, 0.07, 0.3, 0.36, 1.05, 0.03, '#d2ab5c'), box(1.7, 0.4, 1.3, 0, -0.2, 0.55, '#a7a196')])],
    [b => b.d && b.s, mergeGeometries([box(3.1, 3.1, 0.22, 0, 1.55, 0, '#e6e0d2'), box(2.5, 2.7, 0.27, 0, 1.36, 0.02, '#2c3138'), ...[-0.62, 0.62].map(x => box(1.08, 2.2, 0.31, x, 1.18, 0.02, '#3f5561')), box(0.07, 0.9, 0.45, -0.12, 1.15, 0.03, '#d2ab5c'), box(0.07, 0.9, 0.45, 0.12, 1.15, 0.03, '#d2ab5c'), box(4.2, 0.22, 1.9, 0, 3.22, 0.8, '#6d6a72'), box(4.4, 0.6, 2.2, 0, -0.3, 0.9, '#b0a99b')])],
  ];
  const o = new THREE.Object3D();
  for (const [pick, g] of kinds) { const list = W.buildings.filter(pick), m = new THREE.InstancedMesh(g, mat, list.length); list.forEach((b, i) => { const [x, z, nx, nz, y] = b.d; o.position.set(x, y, z); o.rotation.y = Math.atan2(nx, nz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); }
  return group;
}

// ---------- NAME SIGNS ----------
// White on JMU purple: a contrast of 13 to 1.
function makeSigns() {
  const halls = W.halls, cols = 4, rows = Math.ceil(halls.length / cols), cw = 512, ch = 64, c = document.createElement('canvas'); c.width = cw * cols; c.height = 2048; const x = c.getContext('2d'), P = [], U = [], N = [], I = [], posts = [];
  x.fillStyle = LOOK.purple; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle';
  halls.forEach((b, i) => {
    const cx = i % cols * cw, cy = Math.floor(i / cols) * ch; let size = 40; do x.font = `700 ${size--}px "Atkinson Hyperlegible", system-ui, sans-serif`; while (x.measureText(b.n).width > cw - 48);
    x.fillStyle = LOOK.gold; x.fillRect(cx + 4, cy + 4, cw - 8, 3); x.fillRect(cx + 4, cy + ch - 7, cw - 8, 3); x.fillStyle = '#fff'; x.fillText(b.n, cx + cw / 2, cy + ch / 2 + 2);
    const at = b.d || [b.x, b.z1, 0, 1, heightAt(b.x, b.z1)], [dx, dz, nx, nz] = at, tx = nz, tz = -nx, sx = dx + nx * 3.4 + tx * 4.2, sz = dz + nz * 3.4 + tz * 4.2, y = heightAt(sx, sz), w = 2, h = 0.25; b.sign = [sx, sz];
    for (const s of [1, -1]) { const k = P.length / 3; for (const [a, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(sx + tx * a * w * s + nx * 0.06 * s, y + 1.05 + v * h * 2, sz + tz * a * w * s + nz * 0.06 * s); N.push(nx * s, 0, nz * s); U.push((cx + (a + 1) / 2 * cw) / c.width, 1 - (cy + (1 - v) * ch) / c.height); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const turn = Math.atan2(nx, nz); posts.push(box(2 * w + 0.1, 2 * h + 0.1, 0.1, 0, 1.3, 0, '#2b0a52').rotateY(turn).translate(sx, y, sz)); for (const s of [-1, 1]) posts.push(box(0.12, 2.0, 0.12, s * (w - 0.3), 0.6, 0, '#4a4b50').rotateY(turn).translate(sx, y, sz));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const group = new THREE.Group(), face = new THREE.Mesh(g, toon({ map: t }, { fLight: 'outgoingLight+=diffuseColor.rgb*(.10+.35*uNight);' })), back = new THREE.Mesh(mergeGeometries(posts), toon({ vertexColors: true })); back.castShadow = true; face.frustumCulled = false; group.add(face, back); return group;
}

// The white lantern on top of Wilson Hall, so you can find the Quad from far away.
function makeCupola() {
  const g = new THREE.Group(), b = W.buildings.find(q => q.n === 'Wilson Hall'); if (!b) return g;
  let hi = [b.x, b.top, b.z]; const mid = b.p.reduce((s, q) => [s[0] + q[0] / b.p.length, s[1] + q[1] / b.p.length], [0, 0]); let bd = 1e9; for (const q of b.roof) if (q[1] > b.top - 0.6) { const d = Math.hypot(q[0] - mid[0], q[2] - mid[1]); if (d < bd) { bd = d; hi = q; } }
  const cyl = (r0, r1, h, y, c, n = 8) => coloured(new THREE.CylinderGeometry(r0, r1, h, n).translate(0, y, 0), c), parts = [cyl(2.3, 2.5, 2.6, 0.2, '#efeade'), cyl(2.7, 2.7, 0.3, 1.6, '#f6f2e8'), cyl(1.6, 1.6, 2.6, 3.0, '#39424c'), cyl(2.0, 2.0, 0.3, 4.4, '#f6f2e8'), coloured(new THREE.SphereGeometry(1.75, 16, 8, 0, 6.3, 0, 1.571).scale(1, 1.15, 1).translate(0, 4.5, 0), '#7f8f86'), cyl(0.06, 0.1, 1.8, 7.2, '#d2ab5c', 6)];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; parts.push(cyl(0.16, 0.16, 2.6, 3.0, '#f6f2e8', 6).translate(Math.cos(a) * 1.72, 0, Math.sin(a) * 1.72)); }
  const m = new THREE.Mesh(mergeGeometries(parts), toon({ vertexColors: true })); m.position.set(...hi); m.castShadow = true; g.add(m); return g;
}
