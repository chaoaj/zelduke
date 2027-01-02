// Draws a house from a short description, F.look, which tools/hoods.py writes. Walls and roofs are already there; this adds what makes each house itself.
//   s shutters   w windows [x, width, bottom, top, z, panes, no shutters]   d doors [x, colour, z, y, glass beside it]   k facing on the lower wall [part, height, colour]
//   r posts and rails [x0, x1, z, top, how many, rail, thickness, colour]   g garage doors [x, width, z, colour]   p carports [x0, x1, z0, z1]   c chimneys [x, z, width, colour]
//   e dormers [x, width, windows, colour]   b shrubs [kind, x, z, size]   t tall evergreens [x, z, height]   m mailbox x   o solar panels [x0, x1]   h hoods over doors [x, z, width]
//   aw awnings [x, width, top, z, colour]   f board fences [x0, x1, z, height, colour]   q stone wall by the street [x0, x1, height, gap x0, gap x1]   v brick or stone fronts [x0, x1, y0, y1, z, colour]
import * as THREE from 'three';
import { GLASS } from './shapes.js';

// Flat red and orange look brighter than the same color on a brick wall, so they are toned down to match.
const calm = c => { const k = new THREE.Color(c), h = k.getHSL({}); return h.h < 0.09 && h.s > 0.2 ? `#${k.setHSL(h.h, h.s * 0.66, h.l * 0.84).getHexString()}` : c; };
const WHITE = '#e8e6df', BLACK = '#25282b', PAVE = '#b5b0a3';

export function looks({ box, cyl, bar, window, leaf, slope }) {
  return { any: t => {
    const { F, P, put, side, post, fence, land, bush, garage, chimney, mailbox, dormer } = t, o = F.look, ends = F.parts.filter(p => !p[11]);
    for (const [x, w, y0, y1, z = 0, n = 0, bare] of o.w || []) window(P(0, z), x, w, y0, y1, { nx: n || (w > 2.1 ? 3 : w > 0.8 ? 2 : 1), ny: y1 - y0 < 0.85 ? 1 : 2, shut: bare ? undefined : o.s });
    for (const [x, c, z = 0, y = 0, lite] of o.d || []) { const Q = (...q) => P(0, z)(...q.map(g => g.translate(0, y, 0))); leaf(Q, x, 0.95, 2.1, c); if (lite) for (const e of lite > 1 ? [-1, 1] : [1]) Q(box(0.3, 1.9, 0.14, x + 0.8 * e, 1.15, 0.07, GLASS)); }
    for (const [i, h, c0] of o.k || []) { const c = calm(c0), [a0, a1, b0, b1] = F.parts[i], w = a1 - a0, d = b1 - b0, low = -1.8, y = (h + low) / 2, H = h - low; put(box(w + 0.1, H, 0.06, (a0 + a1) / 2, y, b1 + 0.02, c), box(w + 0.1, H, 0.06, (a0 + a1) / 2, y, b0 - 0.02, c), box(0.06, H, d + 0.1, a0 - 0.02, y, (b0 + b1) / 2, c), box(0.06, H, d + 0.1, a1 + 0.02, y, (b0 + b1) / 2, c), box(w + 0.16, 0.14, 0.12, (a0 + a1) / 2, h + 0.03, b1 + 0.03, WHITE)); }
    for (const [x0, x1, y0, y1, z, c] of o.v || []) put(box(x1 - x0, y1 - y0, 0.07, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.02, calm(c)));
    for (const [x0, x1, z, top, n, rail, w = 0.16, c0] of o.r || []) { const PC = c0 ? calm(c0) : WHITE;
      for (let i = 0; i < n; i++) { const x = n > 1 ? x0 + (x1 - x0) * i / (n - 1) : (x0 + x1) / 2; put(box(w, top, w, x, top / 2, z, PC), box(w + 0.1, 0.14, w + 0.1, x, 0.07, z, PC), box(w + 0.1, 0.1, w + 0.1, x, top - 0.05, z, WHITE)); post(x, z, w / 2 + 0.06, top); }
      put(box(x1 - x0 + 0.2, 0.2, 0.2, (x0 + x1) / 2, top + 0.02, z, WHITE)); const gap = F.steps.map(s => [s[0] - s[2] / 2, s[0] + s[2] / 2]);
      if (rail) for (let x = x0, run = null; x <= x1 + 0.1; x += 0.2) { const open = gap.some(([p, q]) => x > p && x < q) || x > x1; if (open) { if (run !== null && x - run > 0.4) { put(box(x - run, 0.07, 0.08, (x + run) / 2, 0.9, z, WHITE)); fence(run, z, x - 0.2, z); } run = null; } else { run ??= x; put(box(0.04, 0.8, 0.04, x, 0.5, z, WHITE)); } }
    }
    for (const [x, w, z = 0, c] of o.g || []) { garage(P(0, z), x, w, 2.15); if (c) P(0, z)(box(w, 2.15, 0.02, x, 1.08, 0.135, c)); }
    for (const [x0, x1, z0, z1] of o.p || []) for (const x of [x0 + 0.15, x1 - 0.15]) for (const z of [z0 + 0.2, z1 - 0.2]) { if (o.w && ends.some(p => x > p[0] - 0.3 && x < p[1] + 0.3 && z > p[2] && z < p[3])) continue; const y = Math.min(0, land(x, z)) - 0.1; put(box(0.15, 2.45 - y, 0.15, x, (2.45 + y) / 2, z, WHITE)); post(x, z, 0.14, 3); }
    for (const [x, z, w, c] of o.c || []) { let y = 0; for (const [a0, a1, b0, b1, e, k, r] of [...F.parts, ...F.roofs]) if (x > a0 - 0.7 && x < a1 + 0.7 && z > b0 && z < b1) y = Math.max(y, e + k * (r === 'b' ? Math.max(0, Math.min(x - a0, a1 - x)) : r === 'a' ? Math.min(z - b0, b1 - z) : Math.max(0, Math.min(z - b0, b1 - z, x - a0, a1 - x)))); const edge = x <= Math.min(...F.parts.map(p => p[0])) || x >= Math.max(...F.parts.map(p => p[1])); chimney(x, z, edge ? -1.5 : y - 0.9, y + 1.2, w, w * 0.8, calm(c)); }
    for (const [x, w, n, c] of o.e || []) dormer(x, w, 1.2, n, { back: 4.6, z: F.roofs[0][3] - 1.4, roof: c || F.roofs[0][9] });
    for (const [x, z, w] of o.h || []) { for (const e of [-1, 1]) { put(box(0.13, 2.4, 0.13, x + e * (w / 2 - 0.1), 1.2, z - 0.15, WHITE)); post(x + e * (w / 2 - 0.1), z - 0.15, 0.12, 3); } const y = 2.4, q = w / 2 + 0.25, up = y + q * 0.55, c = (F.roofs[0] || F.parts[0])[9]; for (const e of [-1, 1]) { const s = [[x, up, z + 0.2], [x + e * q, y, z + 0.2], [x + e * q, y, z - 2.2], [x, up, z - 2.2]]; put(slope(e > 0 ? s : [...s].reverse(), c)); } put(slope([[x - q, y, z + 0.16], [x + q, y, z + 0.16], [x, up, z + 0.16]], WHITE), box(w + 0.3, 0.16, 0.14, x, y, z, WHITE)); }
    for (const [a0, a1, b, h, c] of o.f || []) { for (let x = a0; x < a1; x += 0.3) put(box(0.29, h, 0.05, x, land(x, b) + h / 2, b, c)); fence(a0, b, a1, b, h); }
    if (o.q) { const [a0, a1, h, g0, g1] = o.q; t.wallAlong(a0, a1, F.reach - 2.2, h, [[g0, g1]]); }
    for (const [x, w, y, z, c] of o.aw || []) put(slope([[x - w / 2, y - 0.55, z + 1], [x + w / 2, y - 0.55, z + 1], [x + w / 2, y, z + 0.05], [x - w / 2, y, z + 0.05]], c));
    for (const [x0, x1] of o.o || []) { const [, , b0, b1, e, k] = F.roofs[0] || F.parts[0], n = Math.round((x1 - x0) / 1.05), m = (b1 - b0) / 2; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n, p = (q, d) => [x + d * 0.49, e + k * q + 0.12, b1 - q]; put(slope([p(m * 0.35, -1), p(m * 0.35, 1), p(m * 0.92, 1), p(m * 0.92, -1)], '#232a38')); } }
    for (const [k, a, b, s] of o.b || []) bush(k, a, b, s);
    for (const [a, b, h] of o.t || []) { const y = land(a, b); put(cyl(0.03, h * 0.075, h * 0.3, a, y + h * 0.85, b, '#4d7a48', 10), cyl(h * 0.075, h * 0.115, h * 0.3, a, y + h * 0.55, b, '#48754a', 10), cyl(h * 0.115, h * 0.1, h * 0.42, a, y + h * 0.2, b, '#416c44', 10)); post(a, b, h * 0.13, h); }
    if (o.m !== undefined) mailbox(o.m, F.reach - 0.8, BLACK);
    // Plain windows along the sides and the back, one row for each floor, so no wall is blank.
    const first = ends.reduce((p, q) => q[0] < p[0] ? q : p), last = ends.reduce((p, q) => q[1] > p[1] ? q : p), rows = p => o.rows?.[F.parts.indexOf(p)] || (p[4] > 5 ? [[0.9, 2.2], [3.6, 4.85]] : p[4] > 3.3 ? [[0.25, 1.0], [2.4, 3.55]] : [[0.95, 2.1]]);
    for (const [p, x0, z0, turn] of [[first, first[0], first[2], -Math.PI / 2], [last, last[1], last[3], Math.PI / 2]]) { const Q = side(x0, z0, turn), d = p[3] - p[2]; for (const [y0, y1] of rows(p)) for (const u of d > 11 ? [0.2, 0.5, 0.8] : [0.28, 0.72]) window(Q, d * u, 1.0, y0, y1, { ny: y1 - y0 < 0.85 ? 1 : 2 }); }
    for (const p of ends) { const w = p[1] - p[0]; if (w < 2.4) continue; const Q = side(p[1], p[2], Math.PI), n = Math.max(1, Math.round(w / 3.6)); for (const [y0, y1] of rows(p)) for (let i = 0; i < n; i++) window(Q, (i + 0.5) * w / n, 1.1, y0, y1, { ny: y1 - y0 < 0.85 ? 1 : 2 }); }
  } };
}
