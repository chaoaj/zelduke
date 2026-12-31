// People. Everyone on campus is drawn in one go: one body with several kinds of hair, clothes and gear, and each person shows only their own.
// Arms and legs swing in the vertex shader. js/story.js says who stands where and what they say. The rest stroll along the walks near you.
import * as THREE from 'three';
import { toon, RIM } from './materials.js';
import { W, here, floorAt, heightAt, lakeAt, buildingsNear, inBuilding } from './world.js';
import { mergeGeometries } from './merge.js';
import { dampAngle, rng } from './util.js';

const MAX = 48, HIP = 0.88, SHOULDER = 1.38;
const HAIR = { bald: 0, short: 1, long: 2, bun: 3, curls: 4, scarf: 5, cap: 6 }, GEAR = { none: 0, pack: 1, apron: 2, vest: 3, scroll: 4 };
const SKIN = ['#f1cfb0', '#e0ac82', '#c68a5c', '#9c6440', '#6e4429', '#4a2d1c'], HAIRS = ['#1d1613', '#3a2417', '#6b4226', '#a8763e', '#d3b06a', '#8c8a88', '#7c2f22'], TOPS = ['#5a2a9c', '#d8b64a', '#2f6f8f', '#a8433a', '#3f7d56', '#e8e2d2', '#3a3f4c', '#c9713a', '#7f9fc0', '#8c3b67'], LEGS = ['#2c3550', '#3d3a36', '#6b5a43', '#4d5a66', '#7a6f5d', '#23262b'];

// Each piece knows which colour it takes (tint), which limb it hangs on (1, 2 legs, 3, 4 arms), and which look it belongs to.
// lite: fewer corners, for phones.
function body(lite) {
  const parts = [], add = (g, tint, limb = 0, slot = 0, value = 0, fixed = '#ffffff') => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const n = g.attributes.position.count, a = new Float32Array(n * 4), c = new Float32Array(n * 3), k = new THREE.Color(fixed); for (let i = 0; i < n; i++) { a.set([tint, limb, slot, value], i * 4); k.toArray(c, i * 3); } g.setAttribute('aPart', new THREE.BufferAttribute(a, 4)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (!g.index) g.setIndex([...Array(n).keys()]); parts.push(g); };
  const few = n => lite ? Math.max(5, Math.round(n * 0.66)) : n, ring = (R, r, a, b, c) => new THREE.TorusGeometry(R, r, lite ? 4 : a, lite ? Math.round(b * 0.6) : b, c), S = (r, x, y, z, a = 1, b = 1, c = 1, w = 12, h = 9) => new THREE.SphereGeometry(r, few(w), Math.max(4, few(h))).scale(a, b, c).translate(x, y, z), T = (r0, r1, l, x, y, z, n = 10) => new THREE.CylinderGeometry(r0, r1, l, few(n)).translate(x, y, z), B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const SK = 0, TOP = 1, LEG = 2, HR = 3, FIX = 4;
  // torso, neck and head
  add(new THREE.LatheGeometry([[0.001, 0.82], [0.150, 0.825], [0.192, 0.85], [0.188, 0.98], [0.158, 1.10], [0.195, 1.26], [0.205, 1.36], [0.13, 1.45], [0.062, 1.475], [0.001, 1.48]].map(q => new THREE.Vector2(...q)), 20).scale(1, 1, 0.68), TOP); add(T(0.052, 0.058, 0.12, 0, 1.50, 0.005), SK); add(S(0.128, 0, 1.66, 0.012, 0.86, 1.06, 0.94, 14, 12), SK); add(S(0.022, 0, 1.645, 0.136, 0.8, 1, 1, 6, 5), SK); for (const s of [-1, 1]) { add(S(0.026, s * 0.112, 1.65, 0.0, 0.6, 1.1, 0.9, 6, 5), SK); add(S(0.0165, s * 0.042, 1.678, 0.119, 0.9, 1.25, 0.6, 8, 6), FIX, 0, 0, 0, '#17110e'); add(S(0.005, s * 0.042 + 0.006, 1.685, 0.130, 1, 1, 1, 5, 4), FIX, 0, 0, 0, '#ffffff'); add(B(0.042, 0.009, 0.012, s * 0.043, 1.715, 0.121), HR); }
  { const m = new THREE.TorusGeometry(0.030, 0.0055, 4, 10, Math.PI).rotateZ(Math.PI).scale(1, 0.55, 1).translate(0, 1.612, 0.122); add(m, FIX, 0, 0, 0, '#8c4038'); }
  // legs and shoes, arms and hands
  for (const s of [-1, 1]) { const l = s < 0 ? 1 : 2, a = s < 0 ? 3 : 4; add(T(0.085, 0.062, 0.44, s * 0.088, 0.68, 0), LEG, l); add(T(0.062, 0.050, 0.40, s * 0.088, 0.27, 0), LEG, l); add(S(0.062, s * 0.088, 0.46, 0), LEG, l); add(S(0.058, s * 0.088, 0.055, 0.035, 0.85, 0.8, 1.9, 10, 7), FIX, l, 0, 0, '#2b2726'); add(S(0.068, s * 0.205, SHOULDER, 0), TOP, a); add(T(0.058, 0.048, 0.27, s * 0.225, 1.235, 0), TOP, a); add(S(0.046, s * 0.228, 1.10, 0.004), TOP, a); add(T(0.040, 0.033, 0.22, s * 0.232, 0.99, 0.014), SK, a); add(S(0.042, s * 0.234, 0.865, 0.022, 0.75, 1.15, 0.95), SK, a); }
  // hair and hats
  const dome = (r, y, z, a, b, c, cut = 0.5, tip = 0.5) => new THREE.SphereGeometry(r, few(16), few(9), 0, 6.2832, 0, Math.PI * cut).rotateX(-tip).scale(a, b, c).translate(0, y, z);
  add(dome(0.138, 1.672, -0.004, 0.90, 1.10, 1.0), HR, 0, 1, 1); add(S(0.118, 0, 1.655, -0.045, 0.98, 1.0, 0.85), HR, 0, 1, 1); add(dome(0.140, 1.672, -0.004, 0.92, 1.12, 1.0), HR, 0, 1, 2); add(S(0.13, 0, 1.55, -0.062, 0.98, 1.65, 0.62), HR, 0, 1, 2); add(dome(0.138, 1.672, -0.004, 0.90, 1.08, 1.0), HR, 0, 1, 3); add(S(0.115, 0, 1.66, -0.045, 1, 1, 0.85), HR, 0, 1, 3); add(S(0.066, 0, 1.80, -0.075), HR, 0, 1, 3);
  add(S(0.130, 0, 1.672, -0.030, 0.96, 1.02, 0.86), HR, 0, 1, 4);
  for (let i = 0; i < 16; i++) { const t = i * 2.4, k = 0.2 + 0.8 * i / 16, r = 0.125 * Math.sqrt(1 - (1 - k) ** 2 * 0.8); add(S(0.060, Math.cos(t) * r, 1.665 + (1 - k) * 0.135, -0.022 + Math.sin(t) * r * 0.9 * (Math.sin(t) > 0.5 ? 0.72 : 1), 1, 1, 1, 7, 5), HR, 0, 1, 4); }
  add(dome(0.147, 1.665, -0.006, 0.92, 1.10, 1.0, 0.5, 0.42), HR, 0, 1, 5); add(S(0.134, 0, 1.625, -0.035, 0.98, 1.15, 0.92), HR, 0, 1, 5); add(new THREE.LatheGeometry([[0.10, 1.56], [0.135, 1.48], [0.20, 1.38], [0.17, 1.36]].map(q => new THREE.Vector2(...q)), 14).scale(1, 1, 0.78), HR, 0, 1, 5);
  add(dome(0.143, 1.69, -0.004, 0.92, 0.95, 1.0, 0.5, 0.22), HR, 0, 1, 6); add(T(0.09, 0.09, 0.014, 0, 1.728, 0.135, 14).scale(1, 1, 1), HR, 0, 1, 6);
  // things people carry or wear
  add(B(0.29, 0.38, 0.14, 0, 1.21, -0.20), FIX, 0, 2, 1, '#3b4a6b'); add(B(0.20, 0.16, 0.05, 0, 1.12, -0.285), FIX, 0, 2, 1, '#2d3850'); for (const s of [-1, 1]) add(B(0.035, 0.36, 0.02, s * 0.105, 1.26, 0.135), FIX, 0, 2, 1, '#2d3850');
  for (const [q, w] of [[[[0.215, 0.66], [0.205, 0.86], [0.180, 1.10], [0.204, 1.22]], 1.05], [[[0.204, 1.22], [0.214, 1.30], [0.212, 1.37]], 0.5]]) add(new THREE.LatheGeometry(q.map(q => new THREE.Vector2(...q)), 10, -w, w * 2).scale(1, 1, 0.70), FIX, 0, 2, 2, '#f0eadb'); add(new THREE.LatheGeometry([[0.200, 0.90], [0.176, 1.10], [0.206, 1.27], [0.213, 1.36], [0.15, 1.44]].map(q => new THREE.Vector2(...q)), 14).scale(1, 1, 0.70), FIX, 0, 2, 3, '#e0b93a'); add(T(0.012, 0.012, 0.3, 0.234, 0.88, 0.05).rotateX(0), FIX, 4, 2, 4, '#f4ecd6');
  // a wheelchair
  for (const s of [-1, 1]) { add(ring(0.29, 0.022, 6, 24).rotateY(Math.PI / 2).translate(s * 0.285, 0.69, -0.02), FIX, 0, 3, 1, '#23262b'); for (let i = 0; i < 4; i++) add(B(0.008, 0.56, 0.008, 0, 0, 0).rotateX(i * Math.PI / 4).translate(s * 0.285, 0.69, -0.02), FIX, 0, 3, 1, '#b8bcc0'); add(ring(0.075, 0.02, 5, 12).rotateY(Math.PI / 2).translate(s * 0.2, 0.475, 0.42), FIX, 0, 3, 1, '#23262b'); add(B(0.03, 0.03, 0.42, s * 0.25, 1.03, 0.02), FIX, 0, 3, 1, '#5a2a9c'); add(B(0.03, 0.42, 0.03, s * 0.22, 1.18, -0.20), FIX, 0, 3, 1, '#5a2a9c'); } add(B(0.46, 0.06, 0.44, 0, 0.80, 0.04), FIX, 0, 3, 1, '#2c2f36'); add(B(0.44, 0.36, 0.04, 0, 1.16, -0.19), FIX, 0, 3, 1, '#2c2f36'); add(B(0.36, 0.03, 0.14, 0, 0.47, 0.50), FIX, 0, 3, 1, '#5a2a9c');
  return mergeGeometries(parts);
}
const PARS = /* glsl */`attribute vec4 aPart; attribute vec4 iMove; attribute vec3 iLook, iSkin, iTop, iLegs, iHair; varying vec3 vTint;
  mat3 rx(float a){ float c=cos(a),s=sin(a); return mat3(1.,0.,0.,0.,c,s,0.,-s,c); } mat3 rz(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0.,-s,c,0.,0.,0.,1.); }
  float limbTurn(){ float l=aPart.y, sw=sin(iMove.x)*iMove.y; if(l<.5) return 0.; if(iLook.z>.5&&l<2.5) return -1.42; if(l<1.5) return sw*.62; if(l<2.5) return -sw*.62; if(iLook.z>.5) return -.55; if(l<3.5) return -sw*.5-.04; return iMove.z>.5?-2.75:(iLook.y>3.5?-.9:sw*.5-.04); }`;
const BEND = 'float lt=limbTurn(); float py=aPart.y<2.5?0.88:1.38; float sit=iLook.z>.5&&aPart.z<2.5?1.:0.;';
const MOVE = /* glsl */`bool seen=aPart.z<.5||(aPart.z<1.5?abs(iLook.x-aPart.w)<.5:aPart.z<2.5?abs(iLook.y-aPart.w)<.5:abs(iLook.z-aPart.w)<.5); if(!seen) transformed=vec3(0.,-9.,0.);
  else { if(aPart.y>.5){ vec3 q=transformed-vec3(0.,py,0.); q=rx(lt)*q; if(aPart.y>3.5&&iMove.z>.5) q=rz(-.25+sin(uTime*7.)*.22)*q; if(iLook.z>.5&&aPart.y<2.5&&position.y<.46){ q=q; vec3 knee=rx(lt)*vec3(position.x,-.42,0.); q=knee+rx(0.)*vec3(position.x-knee.x,position.y-.46,position.z); } transformed=q+vec3(0.,py,0.); } transformed.y+=abs(sin(iMove.x))*iMove.y*.035-sit*.0+iMove.w; }`;

export class People {
  constructor(scene, lite) {
    const g = body(lite), im = n => new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n); this.at = { iMove: im(4), iLook: im(3), iSkin: im(3), iTop: im(3), iLegs: im(3), iHair: im(3) }; for (const [k, a] of Object.entries(this.at)) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    const mat = toon({ vertexColors: true }, { vPars: PARS, vNormal: `${BEND} objectNormal=aPart.y>.5?rx(lt)*objectNormal:objectNormal;`, vPos: `vTint=aPart.x<.5?iSkin:aPart.x<1.5?iTop:aPart.x<2.5?iLegs:aPart.x<3.5?iHair:vec3(1.); ${MOVE}`, fPars: 'varying vec3 vTint;', fColor: 'diffuseColor.rgb*=vTint;', fLight: RIM });
    const o = this.mesh = new THREE.InstancedMesh(g, mat, MAX); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; o.count = 0; o.userData.inside = true;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = s => { s.uniforms.uTime = W.time; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime;\n${PARS}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${BEND}${MOVE}`); }; o.customDepthMaterial = depth; scene.add(o);
    this.cast = []; this.strollers = []; this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.r = rng(811); this.clock = 0; this.crowd = PEOPLE_NEAR;
    this.walks = W.roads.filter(r => ['walk', 'trail'].includes(r.k)).map(r => { let l = 0; const s = [0]; for (let i = 1; i < r.p.length; i++) s.push(l += Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1])); return { p: r.p, s, l, w: r.w }; }).filter(r => r.l > 24);
  }
  look(r = this.r) { const any = a => a[Math.floor(r() * a.length)]; return { skin: any(SKIN), hair: any(HAIRS), style: ['short', 'long', 'bun', 'curls', 'short', 'scarf', 'cap', 'long'][Math.floor(r() * 8)], top: any(TOPS), legs: any(LEGS), gear: r() < 0.55 ? 'pack' : 'none', chair: r() < 0.07, tall: 0.94 + r() * 0.14 }; }
  // Someone with a name. at: { x, z, yaw, room }.
  cameo(q) { const p = { ...this.look(), gear: 'none', chair: false, ...q.look, ...q, phase: this.r() * 6, amp: 0, wave: 0, y: 0, yaw: q.yaw || 0, home: q.yaw || 0 }; this.cast.push(p); return p; }
  spot(w, t) { let i = 1; while (i < w.s.length - 1 && w.s[i] < t) i++; const k = (t - w.s[i - 1]) / (w.s[i] - w.s[i - 1] || 1), a = w.p[i - 1], b = w.p[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])]; }
  // Passers-by: they appear out of sight on a walk near you, and leave when you are far away. Fewer are out at night.
  stroll(dt, player, night) {
    const P = player.pos, L = this.strollers; if ((this.clock -= dt) < 0) {
      this.clock = 0.5; for (let i = L.length - 1; i >= 0; i--) if (Math.hypot(L[i].x - P.x, L[i].z - P.z) > 95) L.splice(i, 1);
      if (L.length < this.crowd * (night > 0.5 ? 0.35 : 1)) for (let k = 0; k < 24; k++) {
        const w = this.walks[Math.floor(this.r() * this.walks.length)], t = this.r() * w.l, [x, z] = this.spot(w, t), d = Math.hypot(x - P.x, z - P.z); if (d > 85 || d < (L.length < 3 && !this.met ? 14 : 38) || lakeAt(x, z) || buildingsNear(x, z).some(b => inBuilding(b, x, z))) continue;
        const s = this.r() < 0.5 ? 1 : -1; L.push({ ...this.look(), w, t, way: s, side: s * Math.min(0.75, w.w * 0.28), pace: 1.15 + this.r() * 0.5, x, z, y: 0, yaw: 0, phase: this.r() * 6, amp: 1, wave: 0 }); if (L.length > 8) this.met = true; break;
      }
    }
    for (const p of L) {
      const d = Math.hypot(p.x - P.x, p.z - P.z), stop = d < 1.7; p.pause = stop ? 1.2 : Math.max(0, (p.pause || 0) - dt); const go = p.pause > 0 ? 0 : p.pace; p.amp += ((go ? 1 : 0) - p.amp) * Math.min(1, dt * 7); p.wave = p.pause > 0 && d < 2.6 && !p.chair ? 1 : 0;
      p.t += p.way * go * dt; if (p.t > p.w.l || p.t < 0) { p.way *= -1; p.side *= -1; p.t = Math.max(0, Math.min(p.w.l, p.t)); } const [x, z, a] = this.spot(p.w, p.t), yaw = p.pause > 0 ? Math.atan2(P.x - p.x, P.z - p.z) : p.way > 0 ? a : a + Math.PI; p.x = x - Math.cos(a) * p.side; p.z = z + Math.sin(a) * p.side; p.y = floorAt(p.x, heightAt(p.x, p.z) + 1.2, p.z); p.yaw = dampAngle(p.yaw, yaw, 6, dt); p.phase += dt * go * 4.4;
    }
  }
  update(dt, player, night, room) {
    const out = [], P = player.pos; if (!room) { this.stroll(dt, player, night); }
    for (const p of this.cast) { if ((p.room || null) !== (room?.plan.id || null) || (room?.hall && p.hall && p.hall !== room.hall) || p.gone?.()) continue; const x = room ? p.x + room.ox : p.x, z = room ? p.z + room.oz : p.z, d = Math.hypot(x - P.x, z - P.z); if (d > 110) continue; if (p.act) p.act(dt, p); p.wx = x; p.wz = z; p.y = (p.up ?? floorAt(x, room ? 0.6 : heightAt(x, z) + 1.5, z)); p.yaw = dampAngle(p.yaw, d < 5 && !p.fixed ? Math.atan2(P.x - x, P.z - z) : p.home, 5, dt); p.wave = d < 9 && d > 3.2 && p.hail?.() && !p.chair ? 1 : 0; out.push(p); }
    if (!room) out.push(...this.strollers); const n = Math.min(out.length, MAX), A = this.at, o = this.o, c = this.c; this.mesh.count = n;
    for (let i = 0; i < n; i++) { const p = out[i], s = (p.tall || 1) * 1.02; o.position.set(p.wx ?? p.x, p.y - (p.chair ? 0.40 * s : 0), p.wz ?? p.z); o.rotation.set(0, p.yaw, 0); o.scale.setScalar(s); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); A.iMove.setXYZW(i, p.phase, p.amp, p.wave, player.calm || p.amp > 0.1 ? 0 : 0); A.iLook.setXYZ(i, HAIR[p.style] ?? 1, GEAR[p.gear] ?? 0, p.chair ? 1 : 0); for (const [k, v] of [['iSkin', p.skin], ['iTop', p.top], ['iLegs', p.legs], ['iHair', p.style === 'scarf' || p.style === 'cap' ? p.cloth || p.top : p.hair]]) { c.set(v); A[k].setXYZ(i, c.r, c.g, c.b); } }
    this.mesh.instanceMatrix.needsUpdate = true; for (const a of Object.values(A)) a.needsUpdate = true;
  }
}
export let PEOPLE_NEAR = 16;
export const fewer = n => { PEOPLE_NEAR = n; };
