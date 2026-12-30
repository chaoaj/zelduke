// Landmarks from JMU's campus map: rocks, the fountain, and marker stones where other things will go later. The statues are in statues.js.
import * as THREE from 'three';
import { toon, NOISE } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { noise3 } from './util.js';
import { makeStatues } from './statues.js';

const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
// A fountain: drops that rise and fall along simple arcs. size 1 is about two metres tall.
export function spray(x, y, z, size) {
  const n = Math.round(260 * Math.min(4, size)), a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = Math.random(); const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.BufferAttribute(a, 3)); d.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  const p = new THREE.Points(d, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: W.time, col: { value: new THREE.Color('#dff1f6') }, big: { value: size } }, vertexShader: 'uniform float uTime, big; varying float vA, vN; void main(){ float t=fract(uTime*.8/sqrt(big)+position.x), a=position.y*6.283, s=.6+position.z*.9; vec3 p=vec3(cos(a)*s*t*1.9,1.5/big+3.6*t-5.2*t*t,sin(a)*s*t*1.9)*big; p.y+=max(0.,big-1.)*t*1.6; vA=1.-t; vec4 v=modelViewMatrix*vec4(p,1.); vN=-v.z; gl_Position=projectionMatrix*v; gl_PointSize=min(34.*sqrt(big)/max(1.,-v.z),9.); }', fragmentShader: 'uniform vec3 col; varying float vA, vN; void main(){ float fade=.42*smoothstep(1.5,9.,vN); float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(col,(1.-d)*vA*fade); }' })); p.position.set(x, y, z); return p;
}
export function makeMarks() {
  const group = new THREE.Group(), parts = [];
  const statues = W.marks.filter(m => m.k.endsWith('jimmy') || m.k === 'dog'); group.add(makeStatues(statues));
  for (const m of W.marks) {
    if (statues.includes(m) || m.k === 'yard' || m.k === 'tunnel') continue;      // these are built in yard.js and tunnel.js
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
