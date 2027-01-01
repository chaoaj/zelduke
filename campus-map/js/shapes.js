// Shapes shared by the close-up modules: strips that follow the ground, walls with arches in them, chain-link, and bluestone.
import * as THREE from 'three';
import { toon } from './materials.js';
import { heightAt } from './world.js';

const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
// The same line, moved d metres to its right.
export const beside = (p, d) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; });
// Points along a line, one every so many metres, each with the way the line runs there.
export function along(p, every, from = 0) {
  const out = []; let left = from; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, l = Math.hypot(dx, dz); while (left <= l) { out.push([ax + dx * left / l, az + dz * left / l, Math.atan2(dx, dz)]); left += every; } left -= l; } return out;
}
/** A strip that follows a line over the ground: w wide, from h0 to h1 above it. Kerbs, rails and low walls. */
export function strip(line, w, h0, h1, c, y = heightAt) {
  const p = []; for (let i = 0; i < line.length; i++) { if (i) { const [ax, az] = line[i - 1], [bx, bz] = line[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2); for (let k = 1; k < n; k++) p.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); } p.push(line[i]); }
  const L = beside(p, -w / 2), R = beside(p, w / 2), V = [], quad = (a, b, d, e) => V.push(...a, ...b, ...d, ...a, ...d, ...e);
  for (let i = 1; i < p.length; i++) { const ya = y(...p[i - 1]), yb = y(...p[i]), a = [L[i - 1][0], ya + h1, L[i - 1][1]], b = [R[i - 1][0], ya + h1, R[i - 1][1]], d = [R[i][0], yb + h1, R[i][1]], e = [L[i][0], yb + h1, L[i][1]], f = (q, yy) => [q[0], yy + h0, q[2]]; quad(a, b, d, e); quad(b, f(b, ya), f(d, yb), d); quad(e, f(e, yb), f(a, ya), a); }
  const ends = [[0, 1], [p.length - 1, -1]]; for (const [i, s] of ends) { const yy = y(...p[i]), a = [L[i][0], yy + h1, L[i][1]], b = [R[i][0], yy + h1, R[i][1]], a0 = [a[0], yy + h0, a[2]], b0 = [b[0], yy + h0, b[2]]; s > 0 ? quad(a, a0, b0, b) : quad(b, b0, a0, a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V.map((v, i) => V[i]), 3)); const q = g.attributes.position; for (let i = 0; i < q.count; i += 3) { const x = [q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)]; q.setXYZ(i + 1, q.getX(i + 2), q.getY(i + 2), q.getZ(i + 2)); q.setXYZ(i + 2, ...x); } g.computeVertexNormals(); return tint(g, c);
}
/** A flat wall, w wide and h tall, with one arched opening. It faces +z. open: half the opening's width. spring: where the arch begins. flat: under 1 for a flatter arch. */
export function archWall(w, h, open, spring, deep, c, flat = 1) {
  const s = new THREE.Shape([[-w / 2, 0], [-open, 0], ...arc(open, spring, flat).reverse(), [open, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(q => new THREE.Vector2(...q))); return tint(new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false }), c);
}
const arc = (r, y, flat, n = 18) => [...Array(n + 1).keys()].map(i => [Math.cos(i / n * Math.PI) * r, y + Math.sin(i / n * Math.PI) * r * flat]);
/** The ring of stones round an arch. */
export function archRing(open, spring, wide, deep, c, flat = 1) { return tint(new THREE.ExtrudeGeometry(new THREE.Shape([...arc(open + wide, spring, flat), ...arc(open, spring, flat).reverse()].map(q => new THREE.Vector2(...q))), { depth: deep, bevelEnabled: false }), c); }
/** A filled arch: glass, or a dark way in. */
export function archPane(open, spring, deep, c, flat = 1, foot = 0) { return tint(new THREE.ExtrudeGeometry(new THREE.Shape([[open, foot], ...arc(open, spring, flat), [-open, foot]].map(q => new THREE.Vector2(...q))), { depth: deep, bevelEnabled: false }), c); }
/** A hip roof over a rectangle, x0 to x1 and z0 to z1. cap: how far in the ridge starts. */
export function hip(x0, x1, z0, z1, y0, y1, c) {
  const wide = x1 - x0 > z1 - z0, k = Math.min(x1 - x0, z1 - z0) / 2, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, A = wide ? [x0 + k, y1, mz] : [mx, y1, z0 + k], B = wide ? [x1 - k, y1, mz] : [mx, y1, z1 - k], a = [x0, y0, z0], b = [x1, y0, z0], d = [x1, y0, z1], e = [x0, y0, z1];
  const V = wide ? [a, A, B, a, B, b, d, B, A, d, A, e, e, A, a, b, B, d] : [a, e, A, e, B, A, e, d, B, d, b, A, d, A, B, a, A, b], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...V.flat(), ...[a, b, d, a, d, e].flat()], 3)); g.computeVertexNormals(); return tint(g, c);
}
export const chainLink = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = '#8d9c95'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return toon({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false }); };
// Bluestone: rough blocks, blue-grey with a little tan. Only the stone-coloured parts of a mesh get the pattern.
export const STONE = '#8f989b';
// The same stone in the lighter grey of the Quad halls' walls.
export const ASHLAR = '#a5a7a1';
// Glass parts mirror the sky by day, and some of the rooms behind them are lit at night.
export const GLASS = '#2f4a68';
// Brick parts get rows of bricks.
export const BRICK = '#8a4536';
// The same rows in a warmer, browner brick.
export const WARM = '#9d5f46';
export const stoneWork = () => toon({ vertexColors: true }, {
  fPars: 'float pane1;',
  fColor: /* glsl */`
    { vec3 q=diffuseColor.rgb; pane1=step(abs(q.r-.0284),.004)*step(abs(q.g-.0685),.004)*step(abs(q.b-.1384),.005);
      if(pane1>.5){ vec3 dir=normalize(vW-cameraPosition), r=reflect(dir,normalize(cross(dFdx(vW),dFdy(vW)))); r.y=abs(r.y)*.8+.12; diffuseColor.rgb=mix(vec3(.035,.045,.06),skyColor(normalize(r))*.55,.34)*(.85+.3*h31(floor(vW*.45))); } }
    { vec3 q=diffuseColor.rgb; float is=step(abs(q.r-.275),.02)*step(abs(q.g-.314),.02)*step(abs(q.b-.328),.02); is=max(is,step(abs(q.r-.3763),.003)*step(abs(q.g-.3864),.003)*step(abs(q.b-.3564),.003));
      if(is>.5){ float u=dot(vW.xz,vec2(.985,.17)), v=vW.y, row=floor(v/.34), h=h21(vec2(row,3.)), cu=u/(.55+.5*h)+h*7., id=floor(cu), r=h21(vec2(id,row)); vec2 f=vec2(fract(cu),fract(v/.34)); vec3 st=q*mix(.70,1.30,r); st=mix(st,q*vec3(1.35,1.15,.86),step(.80,h21(vec2(row,id)))*.7);
        float w=max(fwidth(u),fwidth(v)), gap=smoothstep(0.,.08,min(min(f.x,1.-f.x)*(.55+.5*h)/.34,min(f.y,1.-f.y))); diffuseColor.rgb=mix(q,st*mix(.62,1.,gap),smoothstep(.20,.04,w)); }
      float warm=step(abs(q.r-.3372),.004)*step(abs(q.g-.1144),.004)*step(abs(q.b-.0612),.004);
      if(is>.5){} else if(warm+step(abs(q.r-.2542),.004)*step(abs(q.g-.0595),.004)*step(abs(q.b-.0369),.004)>.5){ q=mix(vec3(.232,.103,.074),vec3(.300,.140,.092),warm); vec3 nn=cross(dFdx(vW),dFdy(vW)); float row=floor(vW.y/.105), c=(abs(nn.x+nn.z)>abs(nn.x-nn.z)*1.7?vW.x-vW.z:vW.x+vW.z)*.71/.24+.5*mod(row,2.), r=h21(vec2(floor(c),row)); vec2 f=vec2(fract(c),fract(vW.y/.105)); float w=max(fwidth(c),fwidth(vW.y/.105)), gap=smoothstep(0.,.10+w,min(f.x,1.-f.x)*2.)*smoothstep(0.,.16+w,min(f.y,1.-f.y)); diffuseColor.rgb=mix(q*1.12,mix(vec3(.42,.38,.33),q*mix(.72,1.35,r),gap),smoothstep(.34,.07,w)); }
      else diffuseColor.rgb*=.95+.09*vnoise(vW.xz*2.3+vW.y*1.7); }`,
  fLight: 'outgoingLight=mix(outgoingLight,diffuseColor.rgb*(uSunCol*.25+uHorizon*.55),pane1*.55)+vec3(1.5,.92,.42)*pane1*step(.5,h31(floor(vW*.45)+3.))*smoothstep(.25,.9,uNight)*.8; if(diffuseColor.r>.90&&diffuseColor.b>.45&&diffuseColor.b<.70) outgoingLight=mix(outgoingLight,vec3(2.4,1.75,.95),smoothstep(.2,.8,uNight)); outgoingLight+=diffuseColor.rgb*uHorizon*.10;',
});
