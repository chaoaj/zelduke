// The small map in the corner, the big map, and the list of places you can travel to.
import { W, X0, X1, Z0, Z1, CELL, NX, NZ, land, heightAt, lakeAt, buildingsNear, inBuilding, kindAt, compass, feet } from './world.js';
import { clamp } from './util.js';

const $ = id => document.getElementById(id), SCALE = 0.8;     // map sheet: pixels per metre
let sheet;
// Draw the whole map once: green land shaded by its slopes, then streets, then buildings. JMU halls are gold.
function drawSheet(streets) {
  const w = (X1 - X0) * SCALE, h = (Z1 - Z0) * SCALE; sheet = document.createElement('canvas'); sheet.width = w; sheet.height = h; const x = sheet.getContext('2d');
  const s = document.createElement('canvas'); s.width = NX; s.height = NZ; const sx = s.getContext('2d'), im = sx.createImageData(NX, NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, gx = land[k + (i < NX - 1 ? 1 : 0)] - land[k - (i ? 1 : 0)], gz = land[k + (j < NZ - 1 ? NX : 0)] - land[k - (j ? NX : 0)], l = clamp(0.9 + (gx + gz) / CELL * 0.55, 0.45, 1.35), e = land[k] / 110; im.data.set([(84 + e * 60) * l, (118 + e * 36) * l, (66 + e * 26) * l, 255], k * 4); }
  sx.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(s, 0, 0, w, h); x.drawImage(streets, 0, 0, w, h);
  x.setTransform(SCALE, 0, 0, SCALE, -X0 * SCALE, -Z0 * SCALE); const poly = (p, f, l) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fillStyle = f; x.fill(); if (l) { x.strokeStyle = l; x.lineWidth = 1.6; x.stroke(); } };
  for (const l of W.lakes) poly(l.p, '#3d7f9c'); const jmu = b => b.s || W.halls.some(h => h.n === b.o); for (const b of W.buildings) if (!jmu(b)) poly(b.p, b.patio ? '#cdbfae' : '#a89a88'); for (const b of W.buildings) if (jmu(b)) poly(b.p, '#e8c86a', '#3a1466');
  x.lineCap = 'round'; for (const o of [...W.bridges.filter(b => b.k !== 'castle'), ...W.tunnels]) { x.beginPath(); x.moveTo(...o.a); x.lineTo(...o.b); x.strokeStyle = o.h ? '#f3e9d2' : '#54565a'; x.setLineDash(o.h ? [4, 5] : []); x.lineWidth = o.w; x.stroke(); if (o.walk) { const d = (o.walk[0] + o.walk[1]) / 2; x.beginPath(); x.moveTo(o.a[0] - o.uz * d, o.a[1] + o.ux * d); x.lineTo(o.b[0] - o.uz * d, o.b[1] + o.ux * d); x.strokeStyle = '#d8d0bf'; x.lineWidth = o.walk[1] - o.walk[0]; x.stroke(); } } x.setLineDash([]);
}

export class Atlas {
  constructor(streets, player, on) {
    drawSheet(streets); Object.assign(this, { player, on, zoom: 1.2, x: 0, z: 0, goal: null, picked: null, clock: 0, dpr: 1, text: 1 }); this.big = $('bigmap'); this.mini = $('mini');
    // Everywhere you can go: halls and landmarks, sorted into their sections.
    this.places = [...W.halls.map(b => ({ n: b.n, s: b.s, x: b.d ? b.d[0] : b.x, z: b.d ? b.d[1] : b.z, b, t: '' })), ...W.marks.filter(m => !m.hide).map(m => ({ n: m.n, s: m.s, x: m.x, z: m.z, m, t: m.t }))].sort((a, b) => a.n.localeCompare(b.n));
    this.fill(); this.wire();
  }
  fill() {
    $('places').innerHTML = ''; for (const s of W.sections) {
      const list = this.places.filter(p => p.s === s.n); if (!list.length) continue; const d = document.createElement('details'), m = document.createElement('summary'), u = document.createElement('ul'); m.textContent = `${s.n} (${list.length})`; d.append(m); const t = document.createElement('p'); t.className = 'about'; t.textContent = s.t; d.append(t, u);
      for (const p of list) { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = p.n; b.addEventListener('click', () => this.pick(p)); li.append(b); u.append(li); p.li = li; p.d = d; } $('places').append(d);
    }
  }
  wire() {
    const c = this.big, box = () => c.getBoundingClientRect(); let drag = null;
    c.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, far: 0 }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!drag) return; const k = c.width / box().width / this.zoom, dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); this.x -= dx * k; this.z -= dy * k; drag.x = e.clientX; drag.y = e.clientY; this.draw(); });
    c.addEventListener('pointerup', e => { if (drag && drag.far < 8) { const r = box(), px = this.x + ((e.clientX - r.left) / r.width - 0.5) * c.width / this.zoom, pz = this.z + ((e.clientY - r.top) / r.height - 0.5) * c.height / this.zoom, near = this.places.map(p => [Math.hypot(p.x - px, p.z - pz) - (p.b && inBuilding(p.b, px, pz) ? 999 : 0), p]).sort((a, b) => a[0] - b[0])[0]; if (near[0] < 40 / this.zoom + 14) this.pick(near[1]); } drag = null; });
    c.addEventListener('wheel', e => { e.preventDefault(); this.scale(e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
    c.addEventListener('keydown', e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { e.preventDefault(); this.x += m[0] * 90 / this.zoom; this.z += m[1] * 90 / this.zoom; this.draw(); } else if (e.key === '+' || e.key === '=') this.scale(1.3); else if (e.key === '-') this.scale(1 / 1.3); });
    $('zoomin').onclick = () => this.scale(1.4); $('zoomout').onclick = () => this.scale(1 / 1.4); $('zoomme').onclick = () => { this.centre(); this.draw(); };
    $('find').addEventListener('input', () => { const q = $('find').value.trim().toLowerCase(); let n = 0; for (const p of this.places) { const on = !q || p.n.toLowerCase().includes(q) || p.s.toLowerCase().includes(q); p.li.hidden = !on; if (on) n++; } for (const d of $('places').children) { const any = [...d.querySelectorAll('li')].some(l => !l.hidden); d.hidden = !any; d.open = !!q && any; } $('found').textContent = q ? `${n} ${n === 1 ? 'place' : 'places'} found` : ''; });
  }
  pick(p) { this.picked = p; const d = Math.hypot(p.x - this.player.pos.x, p.z - this.player.pos.z); $('placeh').textContent = p.n; $('placetext').textContent = `${p.s}. ${p.t ? p.t + ' ' : ''}${feet(d)} ${compass(p.x - this.player.pos.x, p.z - this.player.pos.z)} of you.`; $('guide').textContent = this.goal === p ? 'Stop pointing the way' : 'Point the way'; this.on.pick(p); }
  // A clear spot to stand in front of a place, and which way to face.
  arrive(p) {
    if (['bulldog', 'cubes', 'letters'].includes(p.m?.k)) { const t = p.m.turn, [a, b] = { bulldog: [3, 8.5], cubes: [2, 12], letters: [-1.2, 6.5] }[p.m.k]; return [p.x + Math.sin(t) * b + Math.cos(t) * a, p.z + Math.cos(t) * b - Math.sin(t) * a, t + Math.PI]; }      // stand to one side, or Bowers would hide him
    let sx = p.x, sz = p.z; if (p.b?.d) { const out = p.n.includes('UREC)') ? 21 : 11; sx += p.b.d[2] * out; sz += p.b.d[3] * out; } else if (p.m) { sz += p.m.k === 'tunnel' ? -9 : 6; }
    const ok = (x, z) => x > X0 + 30 && x < X1 - 30 && z > Z0 + 30 && z < Z1 - 30 && !lakeAt(x, z) && kindAt(x, z) !== 7 && !buildingsNear(x, z).some(b => inBuilding(b, x, z)) && Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) < 1.1;
    for (let k = 0; k < 160; k++) { const a = k * 2.4, r = k * 0.45, x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r; if (ok(x, z) && (k < 1 || Math.hypot(x - p.x, z - p.z) > 3.5)) return [x, z, Math.atan2(p.x - x, p.z - z)]; } return [sx, sz, 0];
  }
  // Zoom out until the whole map shows, whatever the window's shape.
  scale(k) { const c = this.big; this.zoom = clamp(this.zoom * k, Math.min(c.width / (X1 - X0), c.height / (Z1 - Z0)), 6 * this.dpr); this.draw(); }
  centre() { this.x = this.player.pos.x; this.z = this.player.pos.z; }
  // Match both maps to their size on screen, so they stay sharp. Text on them follows the page's text size.
  size() { const d = this.dpr = Math.min(2, devicePixelRatio || 1); this.text = parseFloat(getComputedStyle(document.documentElement).fontSize) / 17; for (const c of [this.big, this.mini]) { const w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (w && h && (c.width !== w || c.height !== h)) { if (c === this.big && this.zoom) this.zoom *= w / c.width; c.width = w; c.height = h; } } this.clock = 0; }
  open() { this.size(); const c = this.big; this.zoom = Math.max(0.4 * this.dpr, Math.min(c.width / 900, c.height / 760)); this.centre(); this.draw(); }
  arrow(x, px, py, yaw, s) { x.save(); x.translate(px, py); x.rotate(Math.PI - yaw); x.beginPath(); x.moveTo(0, -s); x.lineTo(s * 0.72, s * 0.8); x.lineTo(0, s * 0.42); x.lineTo(-s * 0.72, s * 0.8); x.closePath(); x.lineWidth = s * 0.34; x.strokeStyle = '#1a0a2e'; x.stroke(); x.fillStyle = '#ffffff'; x.fill(); x.restore(); }
  view(c, cx, cz, zoom) { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#1a0a2e'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = true; const w = c.width / zoom, h = c.height / zoom, k = SCALE; x.drawImage(sheet, (cx - w / 2 - X0) * k, (cz - h / 2 - Z0) * k, w * k, h * k, 0, 0, c.width, c.height); return x; }
  pin(x, px, py, s) { x.beginPath(); x.arc(px, py, s, 0, 7); x.fillStyle = '#ffd24a'; x.fill(); x.lineWidth = s * 0.45; x.strokeStyle = '#1a0a2e'; x.stroke(); x.beginPath(); x.arc(px, py, s * 0.35, 0, 7); x.fillStyle = '#1a0a2e'; x.fill(); }
  draw() {
    const c = this.big, d = this.dpr, hold = (v, a, b, half) => b - a > half * 2 ? clamp(v, a + half, b - half) : (a + b) / 2;      // keep the sheet filling the window
    this.x = hold(this.x, X0, X1, c.width / this.zoom / 2); this.z = hold(this.z, Z0, Z1, c.height / this.zoom / 2); const x = this.view(c, this.x, this.z, this.zoom), at = (a, b) => [(a - this.x) * this.zoom + c.width / 2, (b - this.z) * this.zoom + c.height / 2], q = $('zoomin').parentElement.getBoundingClientRect(), e0 = c.getBoundingClientRect(), used = [[(q.left - e0.left) * d, (q.top - e0.top) * d, (q.right - e0.left) * d, (q.bottom - e0.top) * d]];      // names keep clear of the buttons
    const label = (t, a, b, size, col, bold) => { let [px, py] = at(a, b); const f = size * d * this.text; x.font = `${bold ? 700 : 400} ${f}px "Atkinson Hyperlegible", system-ui, sans-serif`; const w = x.measureText(t).width; if (px < 0 || px > c.width || py < 0 || py > c.height) return; const e = 6 * d; px = clamp(px, w / 2 + e, c.width - w / 2 - e); py = clamp(py, f * 0.8 + e, c.height - f * 0.8 - e); const r = [px - w / 2 - 5 * d, py - f * 0.9, px + w / 2 + 5 * d, py + f * 0.9]; if (used.some(q => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) return; used.push(r); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = f * 0.32; x.strokeStyle = '#1a0a2e'; x.strokeText(t, px, py); x.fillStyle = col; x.fillText(t, px, py); };
    if (this.zoom / d < 1.1) for (const s of W.sections) if (s.mid) label(s.n, ...s.mid, 17, '#ffe39a', true);
    for (const m of W.marks) if (!m.hide) { const [px, py] = at(m.x, m.z); x.beginPath(); x.arc(px, py, 4 * d, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 2 * d; x.strokeStyle = '#5b1fa0'; x.stroke(); }
    if (this.zoom / d > 0.75) { for (const b of W.halls) label(b.n, b.x, b.z, 14, '#fff'); if (this.zoom / d > 1.1) for (const m of W.marks) if (!m.hide) label(m.n, m.x, m.z + 12 / this.zoom * d, 13, '#e3cbff'); }
    if (this.goal) this.pin(x, ...at(this.goal.x, this.goal.z), 9 * d); this.arrow(x, ...at(this.player.pos.x, this.player.pos.z), this.player.yaw, 13 * d);
  }
  drawMini(dt) {
    if ((this.clock -= dt) > 0) return; this.clock = 0.08; const c = this.mini, p = this.player.pos, z = c.width / 230, q = c.width / 420, x = this.view(c, p.x, p.z, z);
    if (this.goal) { let dx = (this.goal.x - p.x) * z, dz = (this.goal.z - p.z) * z; const l = Math.hypot(dx, dz), m = c.width / 2 - 26 * q; if (l > m) { dx *= m / l; dz *= m / l; } this.pin(x, c.width / 2 + dx, c.height / 2 + dz, 13 * q); }
    this.arrow(x, c.width / 2, c.height / 2, this.player.yaw, 19 * q); x.font = `700 ${34 * q}px "Atkinson Hyperlegible", system-ui, sans-serif`; x.textAlign = 'center'; x.lineWidth = 8 * q; x.strokeStyle = '#1a0a2e'; x.strokeText('N', c.width / 2, 40 * q); x.fillStyle = '#fff'; x.fillText('N', c.width / 2, 40 * q);
  }
}
