// Trees and grass, grown from the ones in Hunt the Wumpus 3D and changed to cover a whole campus.
import * as THREE from 'three';
import { NOISE, toon } from './materials.js';
import { W, heightAt } from './world.js';
import { GLOW, GRASS, L, landCode } from './land.js';
import { mergeGeometries } from './merge.js';
import { clamp, rng } from './util.js';

const V3 = THREE.Vector3;
const geo = (p, n, idx, more = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); for (const [k, [a, s]] of Object.entries(more)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); return g; };

// ---------- ONLY DRAW WHAT CAN BE SEEN ----------
const view = new THREE.Matrix4(), frustum = new THREE.Frustum(), ball = new THREE.Sphere(), jobs = [];
const last = { x: 1e9, z: 0, a: 0, p: 0 };
// Trees are sorted again only after the camera has moved or turned a little. A slightly wider view hides the wait.
export function sortTrees(camera, force) {
  const e = camera.matrixWorld.elements, yaw = Math.atan2(e[8], e[10]), pitch = e[9]; if (!force && Math.hypot(e[12] - last.x, e[14] - last.z) < 2.5 && Math.abs(Math.atan2(Math.sin(yaw - last.a), Math.cos(yaw - last.a))) < 0.07 && Math.abs(pitch - last.p) < 0.07) return;
  Object.assign(last, { x: e[12], z: e[14], a: yaw, p: pitch }); const f = camera.fov, asp = camera.aspect; camera.fov = Math.min(110, f * 1.16 + 5); camera.updateProjectionMatrix(); view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(view); camera.fov = f; camera.aspect = asp; camera.updateProjectionMatrix();
  for (const j of jobs) j(e[12], e[14]);
}
// tiers: how far each level of detail reaches. parts: [{ geos: one shape per tier (or null), mat, tint, shadow }]
function crowd(parts, spots, tiers) {
  const group = new THREE.Group(), n = spots.length, col = new THREE.Color();
  for (const p of parts) { if (p.tint) { p.colors = new Float32Array(n * 3); spots.forEach((s, i) => p.tint(col, s).toArray(p.colors, i * 3)); } p.meshes = p.geos.map((g, k) => { if (!g) return null; const m = new THREE.InstancedMesh(g, p.mat, n); if (p.tint) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.castShadow = k === 0; m.receiveShadow = k < 2; m.frustumCulled = false; m.count = 0; group.add(m); return m; }); }
  jobs.push((x, z) => {
    const count = tiers.map(() => 0);
    for (let i = 0; i < n; i++) {
      const s = spots[i], d = Math.hypot(s.x - x, s.z - z); let k = 0; if (d > tiers[0]) { ball.center.set(s.x, s.y, s.z); ball.radius = s.r; if (!frustum.intersectsSphere(ball)) continue; k = 1; while (k < tiers.length && d > tiers[k]) k++; if (k === tiers.length) continue; }
      const c = count[k]++; for (const p of parts) { const m = p.meshes[k]; if (!m) continue; m.instanceMatrix.array.set(s.matrix, c * 16); if (p.colors) { const C = m.instanceColor.array; C[c * 3] = p.colors[i * 3]; C[c * 3 + 1] = p.colors[i * 3 + 1]; C[c * 3 + 2] = p.colors[i * 3 + 2]; } }
    }
    for (const p of parts) p.meshes.forEach((m, k) => { if (!m) return; m.count = count[k]; m.visible = count[k] > 0; if (!count[k]) return; for (const a of [m.instanceMatrix, m.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, count[k] * a.itemSize); a.needsUpdate = true; } });
  });
  return group;
}

// ---------- TREES ----------
function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = rng(3); x.scale(4, 4); x.lineCap = 'round';
  x.strokeStyle = '#50483c'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * 0.4; x.lineWidth = 1.3; x.beginPath(); x.moveTo(64, 64); x.quadraticCurveTo(64 + Math.cos(a) * 24, 64 + Math.sin(a) * 24, 64 + Math.cos(a + 0.3) * 46, 64 + Math.sin(a + 0.3) * 46); x.stroke(); }
  for (let i = 0; i < 88; i++) {                              // back leaves dark, front leaves light
    const light = 96 + i * 1.35 + r() * 26, a = r() * 6.283, d = Math.sqrt(r()) * 47, s = 6 + r() * 3.6, side = t => { x.moveTo(-s * 1.25, 0); x.bezierCurveTo(-s * 0.7, -s * 0.85 * t, s * 0.45, -s * 0.72 * t, s * 1.4, 0); };
    x.save(); x.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); x.rotate(a + (r() - 0.5) * 1.9);
    for (const t of [1, -1]) { const g = Math.min(255, light * (t > 0 ? 1.06 : 0.86)); x.fillStyle = `rgb(${g},${g},${g})`; x.beginPath(); side(t); x.closePath(); x.fill(); }
    x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 0.55; x.beginPath(); x.moveTo(-s * 1.7, 0); x.lineTo(s * 1.25, 0); x.stroke(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.anisotropy = 4; return t;
}
// A cloud of leaf cards. Normals point out from the middle, which makes it shade like one soft ball.
function leafCloud(blobs, cards, size, r) {
  const p = [], n = [], uv = [], idx = [], shade = [], mid = [], a = new V3(), b = new V3(), d = new V3();
  for (const [bx, by, bz, br] of blobs) for (let i = 0; i < cards * br; i++) {
    d.set(r() * 2 - 1, r() * 2 - 0.8, r() * 2 - 1).normalize(); const q = br * (0.72 + r() * 0.28), s = size * (0.75 + r() * 0.5);
    a.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(d).normalize(); b.crossVectors(d, a); a.addScaledVector(d, (r() - 0.5) * 1.1).normalize(); b.crossVectors(d, a).normalize().addScaledVector(d, (r() - 0.5) * 0.9); b.addScaledVector(a, -a.dot(b)).normalize();
    const k = p.length / 3;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = d.x * q + (a.x * sx + b.x * sy) * s, y = d.y * q * 0.86 + (a.y * sx + b.y * sy) * s, z = d.z * q + (a.z * sx + b.z * sy) * s, l = Math.hypot(x, y + 0.15 * br, z); p.push(bx + x, by + y, bz + z); n.push(x / l, (y + 0.15 * br) / l, z / l); uv.push((sx + 1) / 2, (sy + 1) / 2); mid.push(bx + d.x * q, by + d.y * q * 0.86, bz + d.z * q); shade.push(clamp(0.5 + 0.5 * y / br + (r() - 0.5) * 0.25)); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return geo(p, n, idx, { uv: [uv, 2], aShade: [shade, 1], aMid: [mid, 3] });
}
function tube(pts, radii, sides = 7) {
  const p = [], n = [], idx = [], t = new V3(), u = new V3(), v = new V3();
  pts.forEach((q, i) => { t.subVectors(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); u.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); v.crossVectors(t, u); for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832, c = Math.cos(a), s = Math.sin(a), x = u.x * c + v.x * s, y = u.y * c + v.y * s, z = u.z * c + v.z * s; p.push(q.x + x * radii[i], q.y + y * radii[i], q.z + z * radii[i]); n.push(x, y, z); } });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k; idx.push(a, a + 1, a + sides + 1, a + 1, a + sides + 2, a + sides + 1); } return geo(p, n, idx);
}
const CUT = 'float cov=diffuseColor.a; diffuseColor.rgb/=max(cov,.2); vec2 tw=fwidth(vMapUv)*512.; vec3 flat3=normalize(cross(dFdx(vW),dFdy(vW))); diffuseColor.a=cov*(1.+.22*max(0.,log2(min(tw.x,tw.y)+1e-4)))*smoothstep(.06,.30,abs(dot(flat3,normalize(cameraPosition-vW))));';

export function makeTrees(phone) {
  const group = new THREE.Group(), r = rng(21), o = new THREE.Object3D(), up = [], reach = phone ? [34, 130, 900] : [60, 210, 1500];
  for (const t of W.trees) { t.yaw = r() * 6.283; t.h = heightAt(t.x, t.z); }
  const stand = (list, y, rad) => list.map(t => { o.position.set(t.x, t.h - 0.25, t.z); o.rotation.set(0, t.yaw, 0); o.scale.setScalar(t.s); o.updateMatrix(); return { x: t.x, z: t.z, y: t.h + y * t.s, r: rad * t.s, s: t.s, yaw: t.yaw, matrix: o.matrix.toArray() }; });
  const leafMat = toon({ map: leafTexture(), alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide }, {
    up: true, vPars: 'attribute float aShade; attribute vec3 aMid; varying float vS;',
    // Every corner of a card gets the same push, worked out at its middle, so leaves sway without tearing.
    vPos: `vS=aShade; vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float fl=vnoise(ip.xz*.05-uTime*.4+aMid.xy*.25);
      transformed+=(vec3(.5,.1,.3)*(fl-.4)*.55+normalize(aMid-vec3(0.,4.,0.))*sin(uTime*2.6+aMid.x*3.+aMid.z*2.+ip.x)*.035)*uWind*smoothstep(1.,6.,aMid.y);`,
    fPars: 'varying float vS;', fColor: `${CUT} diffuseColor.rgb*=mix(.50,1.75,vS);`,
    fLight: 'float back=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),4.); outgoingLight+=diffuseColor.rgb*uSunCol*back*.55*clamp(vS,0.,1.);',
  });
  const VN = 'vN=objectNormal;\n#ifdef USE_INSTANCING\nvN=mat3(instanceMatrix)*vN;\n#endif\nvN=normalize(vN);', bark = c => toon({ color: c }, { relief: 'world', vPars: 'varying vec3 vN;', vNormal: VN, fPars: 'varying vec3 vN;', fColor: 'vec3 a; vec2 q=tri(vW,normalize(vN),.72,3.,a); relief=a*1.5; diffuseColor.rgb*=q.y*1.35;' });
  for (const kind of [0, 2]) for (const v of [0, 1]) {
    const list = W.trees.filter((t, i) => t.k === kind && i % 2 === v), gold = kind === 2, h = gold ? 6.6 : 5.6, top = new V3(v ? 0.6 : -0.4, h, 0.3), parts = [tube([new V3(0, -0.4, 0), new V3(0.05, 0.4, 0), new V3(0.25, h * 0.5, 0.1), top], gold ? [0.32, 0.2, 0.16, 0.1] : [0.62, 0.34, 0.28, 0.18])];
    const blobs = gold ? [[top.x, h, 0.3, 1.9], [0.2, h + 1.7, 0.2, 1.5], [-0.7, h - 1.3, -0.4, 1.45], [1.3, h - 0.9, 0.8, 1.35]] : [[top.x, h + 1.3, 0.3, 2.7], [2.2, h + 0.1, 0.4, 1.95], [-2.0, h + 0.2, -0.5, 2.05], [0.3, h - 0.1, 2.1, 1.85], [0.2, h + 0.1, -2.1, 1.9]];
    for (const b of blobs.slice(1)) parts.push(tube([new V3(0.2, h * 0.48, 0.1), new V3(b[0] * 0.6, h * 0.72, b[2] * 0.6), new V3(b[0], b[1], b[2])], [gold ? 0.09 : 0.18, gold ? 0.07 : 0.13, 0.05], 5));
    const trunk = mergeGeometries(parts), slim = tube([new V3(0, -0.4, 0), new V3(0.2, h * 0.5, 0.1), top], gold ? [0.3, 0.18, 0.1] : [0.5, 0.3, 0.15], 4);
    group.add(crowd([{ geos: [trunk, slim, null], mat: bark(gold ? '#a39a8b' : '#6f5340') }, { geos: [leafCloud(blobs, phone ? 16 : 27, phone ? 0.98 : 0.80, r), leafCloud(blobs, 9, 1.35, rng(7 + v)), leafCloud(blobs.map(b => [b[0], b[1], b[2], b[3]]), 1.7, 2.7, rng(17 + v))], mat: leafMat, tint: (c, t) => gold ? c.setHSL(0.10 + (t.yaw % 1) * 0.05, 0.72, 0.36 + (t.s - 1) * 0.1) : c.setHSL(0.235 + (t.yaw % 1) * 0.055, 0.52, 0.245 + (t.s - 1) * 0.08) }], stand(list, h, 6.5), reach));
  }
  // The maple beside Kissing Rock: one big old tree, 19 metres tall and 12 across, with a straight trunk and a crown that narrows to the top.
  { const list = W.trees.filter(t => t.k === 3), q = rng(33), blobs = [[0.1, 7.0, 0, 2.9], [0.2, 10.2, 0, 3.1], [0, 13.2, 0.1, 2.6], [0.2, 15.9, 0, 1.8], [0.1, 17.5, 0, 1.15], [1.9, 8.7, 1.3, 2.3], [-2.0, 8.9, 0.6, 2.3], [0.5, 8.6, -2.1, 2.3], [1.2, 12.2, -0.9, 2.0], [-1.3, 12.4, 0.3, 2.0], [0.4, 12.0, 1.5, 1.9], [0.5, 15.0, 0.6, 1.6], [-0.5, 15.1, -0.5, 1.6]], limbs = [];
    for (const [n, y, out, size, turn] of [[5, 6.9, 3.7, 2.2, 0.3], [4, 10.5, 2.9, 2.0, 0.9], [3, 13.9, 1.6, 1.5, 0.1]]) for (let i = 0; i < n; i++) { const a = turn + i / n * 6.283, d = out * (0.92 + q() * 0.16), b = [Math.cos(a) * d, y + (q() - 0.5) * 0.9, Math.sin(a) * d, size]; blobs.push(b); limbs.push(tube([new V3(0.05, y - out * 0.75, 0), new V3(b[0] * 0.5, y - out * 0.3, b[2] * 0.5), new V3(b[0], b[1], b[2])], [0.13, 0.09, 0.03], 5)); }
    const line = [new V3(0, -0.4, 0), new V3(0, 0.5, 0), new V3(0.04, 4, 0), new V3(0.12, 10, 0.04), new V3(0.1, 17, 0)], trunk = mergeGeometries([tube(line, [0.58, 0.38, 0.33, 0.2, 0.05], 9), ...limbs]), slim = tube(line, [0.45, 0.38, 0.33, 0.2, 0.05], 5);
    group.add(crowd([{ geos: [trunk, slim, null], mat: bark('#77685a') }, { geos: [leafCloud(blobs, phone ? 26 : 44, phone ? 1.0 : 0.82, rng(34)), leafCloud(blobs, 12, 1.4, rng(35)), leafCloud(blobs, 2.4, 2.7, rng(36))], mat: leafMat, tint: c => c.setHSL(0.225, 0.52, 0.235) }], stand(list, 10, 11), reach)); }
  // Pines: rings of drooping leaf cards, narrow at the top.
  for (const v of [0, 1]) {
    const pine = (whorls, per, size, q) => { const p = [], n = [], uv = [], sh = [], md = [], ix = []; for (let k = 0; k < whorls; k++) { const t = k / (whorls - 1), y = 1.6 + t * 8.4, R = 2.7 * (1 - t) ** 0.85 + 0.35, c = Math.max(3, Math.round(per * (1 - t * 0.6))); for (let i = 0; i < c; i++) { const a = (i + (k % 2) * 0.5 + (q() - 0.5) * 0.4) / c * 6.283, ca = Math.cos(a), sa = Math.sin(a), w = R * size * 0.55, b = p.length / 3; for (const [e, s] of [[0.05, -1], [1, -1], [1, 1], [0.05, 1]]) { p.push(ca * R * e - sa * s * w, y + 0.55 - e * R * 0.42 - Math.abs(s) * 0.1, sa * R * e + ca * s * w); n.push(ca * 0.6, 0.75, sa * 0.6); uv.push(e, (s + 1) / 2); sh.push(0.10 + e * 0.38 + t * 0.12); md.push(ca * R * 0.5, y, sa * R * 0.5); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } } return geo(p, n, ix, { uv: [uv, 2], aShade: [sh, 1], aMid: [md, 3] }); };
    const trunk = tube([new V3(0, -0.4, 0), new V3(0, 0.4, 0), new V3(0.05, 3, 0.02), new V3(0, 9.6, 0)], [0.42, 0.3, 0.22, 0.04], 7), slim = tube([new V3(0, -0.4, 0), new V3(0, 9.4, 0)], [0.32, 0.05], 4);
    group.add(crowd([{ geos: [trunk, slim, null], mat: bark('#5d4433') }, { geos: [pine(phone ? 11 : 15, phone ? 9 : 12, 0.85, rng(4 + v)), pine(8, 7, 1.15, rng(5 + v)), pine(4, 4, 1.7, rng(6 + v))], mat: leafMat, tint: (c, t) => c.setHSL(0.34 + (t.yaw % 1) * 0.05, 0.36, 0.20 + (t.s - 1) * 0.05) }], stand(W.trees.filter((t, i) => t.k === 1 && i % 2 === v), 5, 6), reach));
  }
  return group;
}

// ---------- GRASS ----------
// Blades are placed by the graphics card. Each has a spot in a square that wraps around the camera, so a fixed number of blades covers the whole map as you walk.
export function makeGrass() {
  const blade = segs => { const p = [], n = [], idx = []; for (let i = 0; i <= segs; i++) { const t = i / segs, w = 0.5 * (1 - t ** 1.6); if (i === segs) { p.push(0, 1, 0); n.push(0, 1, 0); } else { p.push(-w, t, 0, w, t, 0); n.push(0, 1, 0, 0, 1, 0); } if (i < segs - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } else if (i === segs - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2); } return geo(p, n, idx); };
  const mat = (span, from, width) => toon({ side: THREE.DoubleSide }, {
    up: true, uniforms: L,
    vPars: `attribute vec2 aOff; attribute vec4 aRnd; uniform vec4 uTA[2],uTB[2]; varying vec3 vC; varying float vT, vX; ${landCode()} ${GRASS}`,
    vNormal: `vec2 cam=cameraPosition.xz+vec2(-viewMatrix[0][2],-viewMatrix[2][2])*${(span * 0.36).toFixed(1)}, wp=mod(aOff-cam+${(span / 2).toFixed(1)},${span.toFixed(1)})-${(span / 2).toFixed(1)}+cam;
      float ground1=landAt(wp), dc=distance(wp,cameraPosition.xz), k=coverAt(wp)*1.0; vec2 sl=vec2(landAt(wp-vec2(1.5,0.))-landAt(wp+vec2(1.5,0.)),landAt(wp-vec2(0.,1.5))-landAt(wp+vec2(0.,1.5)))/3.;
      k*=smoothstep(${(span * 0.86).toFixed(1)},${(span * 0.62).toFixed(1)},dc)${from ? `*smoothstep(${from[0].toFixed(1)},${from[1].toFixed(1)},dc)*step(.33,coverAt(wp))` : ''}*smoothstep(.75,.45,length(sl)); k*=step(.09,k)*smoothstep(${from ? '.22,.45' : '.08,.26'},edgeAt(wp));      // nothing grows on a path, or so close that it leans over one
      // No blades on the ground just over a tunnel. They would hang down through its ceiling.
      for(int i=0;i<2;i++){ vec4 A=uTA[i], B=uTB[i]; vec2 ab=A.zw-A.xy; float l=length(ab); vec2 u=ab/l, q=wp-A.xy; float s=dot(q,u), d=abs(dot(q,vec2(-u.y,u.x))); if(s>-1.6&&s<l+1.6&&d<B.z*.5+1.3&&ground1<mix(B.x,B.y,clamp(s/l,0.,1.))+B.w+1.3) k=0.; }
      float gust=smoothstep(.45,.85,vnoise(wp*.055-vec2(uTime*.55,uTime*.3)))*uWind, sway=(vnoise(wp*.35+uTime*.9)-.5)*uWind; objectNormal=normalize(vec3(sl.x,1.,sl.y)+vec3(aRnd.x-.5,0.,aRnd.y-.5)*.22);`,
    vPos: /* glsl */`
      float t=position.y, a=aRnd.x*6.283, rough=smoothstep(.26,.5,k), tall=k*(.55+.75*aRnd.y); tall*=.62+.7*vnoise(wp*.09)*rough;
      vec2 side=vec2(cos(a),sin(a)), lean=vec2(-side.y,side.x)*(.12+.3*aRnd.z); lean+=vec2(.8,.45)*(gust*.75+sway*.55)*(.35+.65*rough);
      vec2 away=wp-uPlayer.xz; float pd=length(away), push=smoothstep(.9,.15,pd)*step(abs(ground1-uPlayer.y),1.2); lean+=away/max(pd,.05)*push*1.2;
      transformed=vec3(wp.x,ground1-.03,wp.y); transformed.xz+=side*position.x*${width.toFixed(3)}*(.7+.6*aRnd.w)*step(.01,k)*(1.+dc*.014)+lean*t*t*tall; transformed.y+=t*tall*(1.-.28*min(dot(lean,lean),1.6)*t)*(1.-push*.45);
      vec3 base=lawnCol(wp,.45+.55*rough); vC=mix(base*.66,mix(base*1.16,vec3(.44,.50,.14),.14+.28*gust*aRnd.w*rough),pow(t,.8))*(.88+.24*aRnd.z); vC=mix(vC,base,smoothstep(${(span * 0.3).toFixed(1)},${(span * 0.7).toFixed(1)},dc)*.8); vT=t; vX=position.x;`,
    fPars: 'varying vec3 vC; varying float vT, vX; uniform sampler2D uLamps; uniform vec4 uLampBox;', fColor: 'float up=clamp(vT,0.,1.), fold=smoothstep(-.10,.06,vX/max(.15,1.-pow(up,1.6))); diffuseColor.rgb=vC*mix(.76,1.12,fold)*(1.-.28*exp(-up*7.));',
    fLight: 'float back=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),6.), tipK=clamp(vT,0.,1.); outgoingLight+=diffuseColor.rgb*uSunCol*back*tipK*tipK*.45; ' + GLOW,
  });
  const field = (count, span, shape, seed, m, tiles, to) => {
    const group = new THREE.Group(), r = rng(seed), size = span / tiles, each = Math.round(count / tiles / tiles), list = [];
    for (let j = 0; j < tiles; j++) for (let i = 0; i < tiles; i++) { const g = new THREE.InstancedBufferGeometry(), off = new Float32Array(each * 2), rnd = new Float32Array(each * 4); g.setIndex(shape.index); for (const k of Object.keys(shape.attributes)) g.setAttribute(k, shape.attributes[k]); for (let n = 0; n < each; n++) { off[n * 2] = (i + r()) * size; off[n * 2 + 1] = (j + r()) * size; for (let k = 0; k < 4; k++) rnd[n * 4 + k] = r(); } g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 4)); g.instanceCount = each; const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.receiveShadow = true; group.add(q); list.push({ q, x: (i + 0.5) * size, z: (j + 0.5) * size }); }
    // Each small square of blades wraps around the camera. Skip it when it lands behind you.
    group.userData.cull = (x, z, dx, dz, l) => { const cx = x + dx * l * span * 0.36, cz = z + dz * l * span * 0.36, wrap = v => ((v + span / 2) % span + span) % span - span / 2; for (const t of list) { const ax = wrap(t.x - cx), az = wrap(t.z - cz), px = ax + cx - x, pz = az + cz - z, edge = Math.max(Math.abs(ax), Math.abs(az)) > span / 2 - size / 2; t.q.visible = t.q.geometry.instanceCount > 0 && (edge || (px * dx + pz * dz > -size && Math.hypot(px, pz) < to + size)); } };
    group.userData.set = k => { for (const t of list) t.q.geometry.instanceCount = Math.round(each * k); }; return group;
  };
  const near = field(210000, 40, blade(3), 5, mat(40, null, 0.026), 6, 35), far = field(90000, 150, blade(2), 6, mat(150, [12, 22], 0.15), 6, 128), group = new THREE.Group(); group.add(near, far);
  group.userData.set = k => { near.userData.set(k); far.userData.set(k); }; group.userData.cull = c => { const e = c.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; for (const g of [near, far]) g.userData.cull(e[12], e[14], -e[8] / l, -e[10] / l, l); }; return group;
}
