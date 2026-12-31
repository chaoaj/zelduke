// The insides of buildings. A room is one or more rectangles with walls, a ceiling and furniture. It is only built when a door opens, and campus is hidden while you are in it.
// js/insides.js holds the plans. Here: turning a plan into walls and floors, and what is solid in it. x and z are metres from the room's own middle, set down where the hall stands.
import * as THREE from 'three';
import { toon } from './materials.js';
import { mergeGeometries } from './merge.js';

export const GLASS = '#2f4a68', LAMP = '#fff1cc', PANE = '#bfe3ff', BRICK = '#8a4536';
export const FLOOR = { wood: '#8d7259', tile: '#b9b3a5', slab: '#8b887f', purple: '#4b3470', green: '#3c5f4c', turf: '#3f7d3a', stone: '#7f8588', court: '#ad906c' };
const lin = c => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; }, is = c => `(1.-step(.006,distance(q0,${lin(c)})))`;
const LAMPS = 12, lamps = { value: [...Array(LAMPS)].map(() => new THREE.Vector4(0, -99, 0, 0)) }, lampCol = { value: new THREE.Color('#ffe0b8') };

/** The one material every room uses. Colours from the lists above get a pattern: boards, tiles, bricks, lamps that glow and windows full of sky. */
export const indoor = () => toon({ vertexColors: true, side: THREE.DoubleSide }, {
  uniforms: { uLamps: lamps, uLampCol: lampCol }, fPars: `uniform vec4 uLamps[${LAMPS}]; uniform vec3 uLampCol; float glow, pane, clear1;`,
  fColor: /* glsl */`{ vec3 q0=diffuseColor.rgb; vec2 p=vW.xz; float w=max(fwidth(p.x),fwidth(p.y)), near1=smoothstep(.12,.02,w); glow=${is(LAMP)}; pane=${is(PANE)}; clear1=${is(GLASS)};
    if(${is(FLOOR.wood)}+${is(FLOOR.court)}>.5){ float row=floor(p.x/.16), r=h21(vec2(row,floor(p.y/2.4+h21(vec2(row,1.))*5.))); diffuseColor.rgb*=mix(1.,mix(.80,1.14,r)*mix(.78,1.,smoothstep(0.,.10,fract(p.x/.16))),near1); }
    else if(${is(FLOOR.tile)}+${is(FLOOR.slab)}+${is(FLOOR.stone)}>.5){ vec2 c=p/.8, f=fract(c); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); diffuseColor.rgb*=mix(1.,mix(.72,1.,smoothstep(.0,.03,e))*(mod(floor(c.x)+floor(c.y),2.)<.5?1.05:.93),near1)*(.94+.12*vnoise(p*1.7)); }
    else if(${is(FLOOR.purple)}+${is(FLOOR.green)}+${is(FLOOR.turf)}>.5) diffuseColor.rgb*=.84+.32*vnoise(p*9.)*near1+.1*vnoise(p*1.3);
    else if(${is(BRICK)}>.5){ vec3 nn=cross(dFdx(vW),dFdy(vW)); float u=abs(nn.x)>abs(nn.z)?vW.z:vW.x, row=floor(vW.y/.12), c=u/.30+.5*mod(row,2.), wb=max(fwidth(c),fwidth(vW.y/.12)); vec2 f=vec2(fract(c),fract(vW.y/.12)); float gap=smoothstep(0.,.10+wb,min(f.x,1.-f.x)*2.)*smoothstep(0.,.16+wb,min(f.y,1.-f.y)); diffuseColor.rgb=mix(q0,mix(vec3(.24,.21,.18),q0*mix(.70,1.3,h21(vec2(floor(c),row))),gap),smoothstep(.4,.08,wb)); }
    else if(glow+pane<.5) diffuseColor.rgb*=.96+.07*vnoise(p*2.1+vW.y*1.9); }`,
  fLight: /* glsl */`{ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))), sum=vec3(0.); n*=sign(dot(n,cameraPosition-vW)); for(int i=0;i<${LAMPS};i++){ vec3 d=uLamps[i].xyz-vW; float l=dot(d,d); sum+=uLampCol*uLamps[i].w*(.35+.65*max(0.,dot(n,d/sqrt(l+.01))))/(1.+l*.22); } outgoingLight+=diffuseColor.rgb*sum; }
    if(glow>.5) outgoingLight=vec3(2.0,1.55,.95); if(pane>.5) outgoingLight=mix(uHorizon,uZenith,clamp(vW.y*.12,0.,.6))*1.25+uSunCol*.12; if(clear1>.5) outgoingLight=mix(outgoingLight,uHorizon*.35,.4);`,
});

export const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const q of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(q)) g.deleteAttribute(q); if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
export const box = (w, h, d, x, y, z, c, turn = 0) => paint((turn ? new THREE.BoxGeometry(w, h, d).rotateY(turn) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z), c);
export const cyl = (r0, r1, h, x, y, z, c, n = 12) => paint(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z), c);
export const ball = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => paint(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z), c);

export class Room {
  // plan: see insides.js. at: where in the world its middle goes.
  constructor(plan, at) {
    Object.assign(this, { plan, ox: at[0], oz: at[1], solids: [], lamps: [], prev: null, y: 0 }); const walls = [], stuff = this.stuff = [], wall = plan.wall || '#d8cfbd', low = plan.low || '#8f7a5c', top = plan.ceiling || '#e6e0d2';
    this.spaces = plan.spaces.map(([x0, x1, z0, z1, h = 4.6, floor = 'wood', more = {}]) => ({ x0, x1, z0, z1, h, floor, ...more })); this.lifts = plan.lifts || []; this.ramps = plan.ramps || [];
    const quad = (ax, az, bx, bz, y0, y1, c) => { const l = Math.hypot(bx - ax, bz - az); if (l < 0.01 || y1 - y0 < 0.01) return; walls.push(paint(new THREE.PlaneGeometry(l, y1 - y0).rotateY(Math.atan2(-(bz - az), bx - ax)).translate((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2), c)); };
    for (const s of this.spaces) {
      const near = this.spaces.filter(o => o !== s && o.x0 < s.x1 + 0.1 && o.x1 > s.x0 - 0.1 && o.z0 < s.z1 + 0.1 && o.z1 > s.z0 - 0.1), w = s.x1 - s.x0, d = s.z1 - s.z0, x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, c = s.wall || wall, under = s.low || low; walls.push(paint(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, s.lay || 0, z), FLOOR[s.floor] || s.floor), paint(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(x, s.h, z), s.ceiling || top));
      const side = (at, a0, a1, point, end) => {      // one wall, cut where another space opens on to it
        const cuts = [a0, a1]; for (const o of near) cuts.push(...end(o).filter(v => v > a0 && v < a1)); cuts.sort((p, q) => p - q);
        for (let i = 1; i < cuts.length; i++) { const p = cuts[i - 1], q = cuts[i]; if (q - p < 0.01) continue; const [mx, mz] = point((p + q) / 2, at), o = near.find(o => mx > o.x0 && mx < o.x1 && mz > o.z0 && mz < o.z1), [ax, az] = point(p, 0), [bx, bz] = point(q, 0); if (o) { if (o.h < s.h) quad(ax, az, bx, bz, o.h, s.h, c); continue; } if (c === BRICK || s.plain) quad(ax, az, bx, bz, 0, s.h, c); else { quad(ax, az, bx, bz, 0, 1.0, under); quad(ax, az, bx, bz, 1.0, s.h, c); walls.push(box(Math.abs(bx - ax) || 0.09, 0.09, Math.abs(bz - az) || 0.09, (ax + bx) / 2, 1.0, (az + bz) / 2, s.rail || '#6d5638')); } }
      };
      const e = 0.05, ends = k => o => k === 'x' ? [o.x0, o.x1] : [o.z0, o.z1]; side(-e, s.x0, s.x1, (a, o) => [a, s.z0 + o], ends('x')); side(e, s.x0, s.x1, (a, o) => [a, s.z1 + o], ends('x')); side(-e, s.z0, s.z1, (a, o) => [s.x0 + o, a], ends('z')); side(e, s.z0, s.z1, (a, o) => [s.x1 + o, a], ends('z'));
    }
    for (const [x0, x1, z0, z1, y, c = '#94785c'] of this.lifts) stuff.push(box(x1 - x0, y, z1 - z0, (x0 + x1) / 2, y / 2, (z0 + z1) / 2, c));
    for (const [x0, x1, z0, z1, y0, y1, way, c = '#94785c'] of this.ramps) { const along = way === 'x', l = along ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(Math.abs(y1 - y0) / 0.17)); for (let i = 0; i < n; i++) { const h = Math.max(0.04, y0 + (y1 - y0) * (i + 0.5) / n + 0.08); stuff.push(along ? box(l / n, h, z1 - z0, x0 + l * (i + 0.5) / n, h / 2, (z0 + z1) / 2, i % 2 ? c : '#86694e') : box(x1 - x0, h, l / n, (x0 + x1) / 2, h / 2, z0 + l * (i + 0.5) / n, i % 2 ? c : '#86694e')); } }
    this.wall = walls; plan.build?.(this);
    const g = this.group = new THREE.Group(), mat = indoor(), shell = new THREE.Mesh(mergeGeometries(walls), mat); shell.receiveShadow = true; g.add(shell); if (stuff.length) { const m = new THREE.Mesh(mergeGeometries(stuff), mat); m.castShadow = m.receiveShadow = true; g.add(m); }
    g.position.set(this.ox, 0, this.oz); g.userData.inside = true;
  }
  // Light the lamps nearest to someone. For floors with more lamps than can burn at once.
  shine(x, z) { x -= this.ox; z -= this.oz; const d = l => (l[0] - x) ** 2 + (l[2] - z) ** 2; this.lamps.sort((a, b) => d(a) - d(b)); this.light(); }
  light() { for (let i = 0; i < LAMPS; i++) { const l = this.lamps[i]; l ? lamps.value[i].set(this.ox + l[0], l[1], this.oz + l[2], l[3] ?? 0.9) : lamps.value[i].set(0, -99, 0, 0); } lampCol.value.set(this.plan.glow || '#ffe0b8'); }
  add(...q) { this.stuff.push(...q); }
  // A block nobody can walk through. h: how tall, so low ones can be jumped on.
  solid(x0, x1, z0, z1, h = 3) { const o = { x0, x1, z0, z1, h }; this.solids.push(o); return o; }
  post(x, z, r, h = 3) { return this.solid(x - r, x + r, z - r, z + r, h); }
  dispose() { this.group.traverse(o => { o.geometry?.dispose(); }); }

  // ---------- WHAT IS SOLID ----------
  in(x, z) { for (const s of this.spaces) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return s; return null; }
  floorAt(x, y, z) {
    x -= this.ox; z -= this.oz; let f = 0; for (const [x0, x1, z0, z1, h] of this.lifts) if (x > x0 && x < x1 && z > z0 && z < z1 && y > h - 0.7) f = Math.max(f, h);
    for (const [x0, x1, z0, z1, y0, y1, way] of this.ramps) if (x > x0 && x < x1 && z > z0 && z < z1) { const h = y0 + (y1 - y0) * (way === 'x' ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0)); if (y > h - 0.9) f = Math.max(f, h); }
    for (const o of this.solids) if (o.h < 1.7 && !o.off && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && y > o.h - 0.35) f = Math.max(f, o.h); return f;
  }
  blocked(x, y, z) {      // in the room's own directions
    if (!this.in(x, z)) return true; for (const o of this.solids) if (!o.off && y < o.h - 0.32 && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) return true;
    for (const [x0, x1, z0, z1, h] of this.lifts) if (y < h - 0.62 && x > x0 && x < x1 && z > z0 && z < z1) return true; return false;
  }
  free(x, y, z, r) { if (this.blocked(x, y, z)) return false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (this.blocked(x + Math.cos(a) * r, y, z + Math.sin(a) * r)) return false; } return true; }
  // from: where the walker was. Slide along whatever is in the way.
  slide(x, y, z, r, from) {
    const X = x - this.ox, Z = z - this.oz, out = { x, z, hit: null }; if (this.free(X, y, Z, r)) return out; out.hit = 'wall'; const a = from ? from.x - this.ox : X, b = from ? from.z - this.oz : Z;
    if (this.free(X, y, b, r)) { out.z = b + this.oz; return out; } if (this.free(a, y, Z, r)) { out.x = a + this.ox; return out; } if (this.free(a, y, b, r)) { out.x = a + this.ox; out.z = b + this.oz; return out; }
    for (let k = 1; k < 40; k++) for (let j = 0; j < 12; j++) { const t = j * 0.5236, px = X + Math.cos(t) * k * 0.12, pz = Z + Math.sin(t) * k * 0.12; if (this.free(px, y, pz, r)) { out.x = px + this.ox; out.z = pz + this.oz; return out; } } return out;
  }
  hitAt(x, y, z) { x -= this.ox; z -= this.oz; if (y < this.floorAt(x + this.ox, y, z + this.oz) - 0.0 && y < 0.02) return 'ground'; const s = this.in(x, z); if (!s || y > s.h) return 'wall'; for (const o of this.solids) if (!o.off && !o.soft && y < o.h && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) return 'wall'; for (const [x0, x1, z0, z1, h] of this.lifts) if (y < h && x > x0 && x < x1 && z > z0 && z < z1) return 'wall'; return null; }
  openAt(x, y, z) { x -= this.ox; z -= this.oz; for (const [e, f] of [[0, 0], [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]]) { const s = this.in(x + e, z + f); if (!s || y > s.h - 0.2) return false; } if (y < 0.2) return false; for (const o of this.solids) if (!o.off && !o.soft && o.h > 1.9 && y < o.h + 0.1 && x > o.x0 - 0.15 && x < o.x1 + 0.15 && z > o.z0 - 0.15 && z < o.z1 + 0.15) return false; return true; }
}
