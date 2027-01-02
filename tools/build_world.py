#!/usr/bin/env python3
"""Turn map data into the game's world. Run it again after changing places.py or the source files.

    pip install numpy scipy shapely mapbox_earcut pillow
    python3 tools/build_world.py

Reads   tools/source/osm.json.gz   streets, paths, buildings, water (OpenStreetMap, ODbL)
        tools/source/dem.dat       ground heights every 5 m, gzipped (USGS 3D Elevation Program, via Terrain Tiles)
Writes  data/world.json, data/terrain.dat, data/ground.dat, data/trees.dat

Everything is in metres. x runs east, z runs south, and (0, 0) is 38.43425 N, 78.8685 W, beside I-81.
"""
import gzip, json, math, random, re
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from shapely.geometry import Polygon, Point, LineString, MultiPolygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union, linemerge, substring
from shapely.strtree import STRtree
from shapely import set_precision
import mapbox_earcut as earcut
from places import RENAME, NAME_BY_ID, SECTIONS, GROUNDS, LANDMARKS, HIDDEN
import massing as M
import avenue as AV
import hoods as HO
HOUSES = {**AV.AVENUE, **HO.HOUSES}
import course as CG

HERE = Path(__file__).parent; OUT = HERE.parent / 'data'; OUT.mkdir(exist_ok=True)
X0, X1, Z0, Z1, CELL, SEA = -1280, 1280, -1520, 1900, 2.5, 380.0; ZT = 1840      # ZT: where the map ended when the trees were first scattered, so the old ones keep their places. SEA: metres above sea level that the game calls y = 0
random.seed(1908)

src = json.loads(gzip.open(HERE / 'source/osm.json.gz').read()); KX, KY, L0 = src['kx'], src['ky'], src['L0']
def unpack(a):
    x = y = 0; out = []
    for i in range(0, len(a), 2):
        x += a[i]; y += a[i + 1]; out.append((x / 10, y / 10))
    return out
place = lambda lat, lon: ((lon - L0['lon']) * KX, -(lat - L0['lat']) * KY)
ways = [(i, t, unpack(g)) for i, t, g in src['W']]

# ---------- THE LAND ----------
dem = np.cumsum(np.frombuffer(gzip.open(HERE / 'source/dem.dat').read(), dtype='<i2').reshape(697, 521).astype(np.int64), axis=1) / 20.0 - SEA
dem = gaussian_filter(dem, 0.55)
NX, NZ = int((X1 - X0) / CELL) + 1, int((Z1 - Z0) / CELL) + 1
gx, gz = np.meshgrid(X0 + np.arange(NX) * CELL, Z0 + np.arange(NZ) * CELL)
land = map_coordinates(dem, [(gz + 1580) / 5, (gx + 1300) / 5], order=3, mode='nearest')
def height(x, z):
    i = min(max((x - X0) / CELL, 0), NX - 1.001); j = min(max((z - Z0) / CELL, 0), NZ - 1.001); a, b = int(i), int(j); u, v = i - a, j - b
    return float((land[b, a] * (1 - u) + land[b, a + 1] * u) * (1 - v) + (land[b + 1, a] * (1 - u) + land[b + 1, a + 1] * u) * v)

def to_mask(polys, scale=1 / CELL):
    im = Image.new('L', (NX, NZ)); d = ImageDraw.Draw(im)
    for p in polys:
        d.polygon([((x - X0) * scale, (z - Z0) * scale) for x, z in p.exterior.coords], fill=1)
        for h in p.interiors: d.polygon([((x - X0) * scale, (z - Z0) * scale) for x, z in h.coords], fill=0)
    return np.array(im) > 0

def clean(p):
    p = Polygon(p) if not isinstance(p, (Polygon, MultiPolygon)) else p
    if not p.is_valid: p = p.buffer(0)
    if isinstance(p, MultiPolygon): p = max(p.geoms, key=lambda g: g.area)
    return p

# Water: ponds are flat in the elevation data, so find the level, then scoop out a bed.
lakes = []
ponds = [clean(p) for i, t, p in ways if t.get('natural') == 'water' and len(p) > 3]
for r in src['RR']:
    if r[1].get('natural') == 'water' and r[1].get('name'):
        ring = linemerge([LineString(unpack(m[2])) for m in r[2] if m[2]]); ponds.append(clean(Polygon(ring.coords)))
for p in ponds:
    m = to_mask([p]);
    if m.sum() < 6: continue
    level = float(np.percentile(land[m], 30)); shore = distance_transform_edt(m) * CELL; near = distance_transform_edt(~m) * CELL
    land[:] = np.where(m, np.minimum(land, level - np.minimum(0.25 + shore * 0.16, 2.4)), np.where(near < 7, np.maximum(land, level + 0.12), land))
    q = p.buffer(1.6); lakes.append({'y': round(level, 2), 'p': q, 'area': p.area}); print(f'lake  {p.area:7.0f} m2 at y {level:.1f}')

# Tunnels. a, b: the two mouths, where the concrete front walls stand. The land above stays, and the game cuts openings where the tunnel meets it.
tunnels = []; beds = []
def along(a, b, d): l = math.dist(a, b); return (a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l)
A, B = (-62.7, -0.6), (-46.1, 31.6); tunnels.append({'n': 'Duke Dog Alley', 'a': along(A, B, 1.5), 'b': along(A, B, 46.5), 'w': 4.2, 'h': 3.0})
WING = dict(start=0.9, out=5.2, lean=0.75, top=4.15, end=0.75, deep=6.5)      # the walls beside each mouth: see js/tunnel.js, which draws them
for t in tunnels:
    t['ya'], t['yb'] = height(*along(t['a'], t['b'], -5.5)), height(*along(t['b'], t['a'], -5.5)); t['wing'] = list(WING.values()); ease = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
    # Shape the land to the walls: level and paved in front, banked up behind, and easing back into the natural slope all round.
    for c, y, away in ((t['a'], t['ya'], t['b']), (t['b'], t['yb'], t['a'])):
        l = math.dist(c, away); ox, oz = (c[0] - away[0]) / l, (c[1] - away[1]) / l; p = (gx - c[0]) * ox + (gz - c[1]) * oz; lat = (gx - c[0]) * oz - (gz - c[1]) * ox; D = abs(lat); d0 = t['w'] / 2 + WING['start']; far = np.clip(D - d0, 0, WING['out'])
        q = far * WING['lean'] - p; top = y + WING['top'] + (WING['end'] - WING['top']) * far / WING['out']; nat = land.copy()
        bank = (top - .25) * (1 - ease(1, 12, q)) + nat * ease(1, 12, q); bank = np.where(D < d0 + .6, np.maximum(bank, y + t['h'] + .75), bank)
        w = np.where(q > CELL * 1.15, (1 - ease(d0 + WING['out'], d0 + WING['out'] + 6, D)) * (1 - ease(9, 13, q)), (1 - ease(6, 13, p)) * (1 - ease(7.5, 13, D))); land[:] = nat + (np.where(q > CELL * 1.15, bank, y) - nat) * w
        at = lambda a, b: (c[0] + ox * b + oz * a, c[1] + oz * b - ox * a); e = d0 + WING['out']; f = WING['out'] * WING['lean']
        t.setdefault('aprons', []).append([at(-e + .4, f), at(-d0, .1), at(d0, .1), at(e - .4, f), at(4.4, 8.5), at(-4.4, 8.5)]); beds.append([at(-e, f), at(-d0, 0), at(d0, 0), at(e, f), at(e, f - WING['deep']), at(d0, -WING['deep']), at(-d0, -WING['deep']), at(-e, f - WING['deep'])])

# The tunnel under South Main Street. The street is made level over it, and a court is dug out at each end.
main_floors, main_paved = [], []; T1 = M.MAIN; (mx0, mz0), (mux, muz) = T1['mid'], T1['axis']; m_at = lambda a, b: (mx0 + mux * a - muz * b, mz0 + muz * a + mux * b); A1, B1 = (gx - mx0) * mux + (gz - mz0) * muz, -(gx - mx0) * muz + (gz - mz0) * mux
(wa, wb, wy), (ea, eb, ey), top1 = T1['west'], T1['east'], T1['street']; p0, p1, p2 = T1['plaza']; c0, c1, c2 = T1['court']; ez = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
k = (1 - ez(19, 27, abs(A1 - 3))) * ((B1 > wb + 2.9) & (B1 < eb - 2.9)); land += (np.maximum(land, top1) - land) * k
cut1 = (A1 > p0 - 2.6) & (A1 < p1 + 2.6) & (B1 > p2 - 2.6) & (B1 < wb + 2.9); land[cut1] = wy - .06; hall1 = (abs(A1 - (3.7 - (B1 + 12) * .1)) < 6.2) & (B1 <= p2 - 2.6) & (B1 > -66); land[hall1] = np.minimum(land, wy - .06 + np.clip((-20 - B1) / 46, 0, 1) * .35)[hall1]
pit1 = (A1 > c0 - 2.4) & (A1 < c1 + 2.4) & (B1 > eb - 2.9) & (B1 < c2); land[pit1] = ey - .06; k = ((B1 >= c2) & (B1 < 60)) * (1 - ez(8, 17, abs(A1 - 2.4))) * (1 - ez(c2 + 4, 60, B1)); land += (np.minimum(land, ey) - land) * k
for q in T1['stairs']:
    (a, b), (da, db), run, rise = q['top'], q['way'], q['run'], q['risers'] * .155; along1 = (A1 - a) * da + (B1 - b) * db; side1 = abs((A1 - a) * db - (B1 - b) * da); k = (side1 < q['w'] / 2 + (2.6 if db == 0 else 1.2)) & (along1 > -.4) & (along1 < run + 1.5); land[k] = np.minimum(land, q['foot'] + rise * (1 - np.clip((along1 + 1.6) / run, 0, 1)) - .45)[k]
    n1 = (mux * da - muz * db, muz * da + mux * db); main_floors.append(['stairs1', *(round(v, 2) for v in m_at(a, b)), round(n1[0], 4), round(n1[1], 4), q['w'], .5, round(q['foot'] + rise, 2), run, q['risers'], 0])
for a0, a1, b0, b1 in ((-16.6, 20.8, wb, wb + 5.2), (p0 - 3, p0, -4, wb), (p1, p1 + 3.2, -2.2, wb), (-18.6, 21.6, eb - 5.2, eb)):      # the sidewalks along the edges, as floors of their own
    main_floors.append(['walk1', *(round(v, 2) for v in m_at((a0 + a1) / 2, b0)), round(-muz, 4), round(mux, 4), round(a1 - a0, 2), round(b1 - b0, 2), top1 + .02, .01, 0, 0])
for q in ([(p0, p2), (p1, p2), (p1, wb + .2), (p0, wb + .2)], [(c0, eb), (c1, eb), (c1, c2), (c0, c2)], [(-16.6, wb), (20.8, wb), (20.8, wb + 9), (-16.6, wb + 9)], [(-18.6, eb - 7), (21.6, eb - 7), (21.6, eb), (-18.6, eb)], [(1.5, -13), (5.9, -13), (11.6, -69), (6.6, -69)]): main_paved.append(Polygon([m_at(*v) for v in q]))
tunnels.append({'n': 'Main Street', 'a': m_at(ea, eb), 'b': m_at(wa, wb), 'ya': ey, 'yb': wy, 'w': T1['w'], 'h': T1['h'], 'k': 'main', 'aprons': [list(g.exterior.coords) for g in main_paved]})

# The round court with the seal, made level.
q0x, q0z, q0r = M.COURT; land += (height(q0x, q0z) - land) * (1 - ez(q0r + .6, q0r + 5, np.hypot(gx - q0x, gz - q0z))); main_paved.append(Point(q0x, q0z).buffer(q0r + .1, quad_segs=16)); tunnels[-1]['aprons'].append(list(main_paved[-1].exterior.coords))
# Kids Castle stands on level ground. Its raised walks are bridges, so you can go over and under them.
K0 = M.CASTLE; (kx0, kz0), ky, (ka, kb) = K0['at'], K0['y'], K0['size']; k = 1 - ez(1, 1.35, np.hypot((gx - kx0) / ka, (gz - kz0) / kb)); land += (ky - land) * k; castle_floor = Point(0, 0).buffer(1, quad_segs=16); castle_floor = Polygon([(kx0 + x * ka, kz0 + z * kb) for x, z in castle_floor.exterior.coords]); main_paved.append(castle_floor)
gate = (kx0 + K0['gate'][0], kz0 + K0['gate'][1]); main_paved.append(LineString([(kx0 + 4, kz0 + 17), gate, (-1089.7, 611.5), (-1089, 616)]).buffer(1.6))
castle_walks = [{'n': 'Kids Castle', 'a': (kx0 + a[0], kz0 + a[1]), 'b': (kx0 + b[0], kz0 + b[1]), 'ya': ky + a[2], 'yb': ky + b[2], 'w': w, 'k': 'castle', 'id': 0} for a, b, w in K0['walks']]

M.VILLAGE['squares'] = [list(Polygon(q).buffer(-2.6).buffer(2.6).exterior.coords) for q in M.VILLAGE['squares']]      # rounded corners

# ---------- BRIDGES ----------
ROAD_W = {'motorway': 11.5, 'motorway_link': 6, 'trunk': 13, 'trunk_link': 6, 'primary': 13.5, 'primary_link': 6, 'secondary': 12, 'secondary_link': 6, 'tertiary': 10.5, 'tertiary_link': 6, 'residential': 8.2, 'unclassified': 8, 'service': 5.6, 'track': 3.2,
          'footway': 2.4, 'path': 1.7, 'cycleway': 3, 'pedestrian': 5, 'steps': 2.6}
WALKS = {'footway', 'path', 'cycleway', 'pedestrian', 'steps', 'track'}
bridges = list(castle_walks)
for i, t, p in ways:
    if not t.get('bridge') or not (t.get('highway') or t.get('railway')) or i in M.CARRIER['ways']: continue
    if i == M.LAKE['road']['id']: continue      # a road on fill, not a bridge
    if i == M.LAKE['foot']['id']: L1 = M.LAKE['foot']; bridges.append({'n': 'Newman Lake footbridge', 'a': L1['a'][:2], 'b': L1['b'][:2], 'ya': L1['a'][2], 'yb': L1['b'][2], 'up': L1['up'], 'w': L1['w'], 'k': 'lake', 'id': i}); continue
    a, b = p[0], p[-1]
    if not all(X0 + 5 < q[0] < X1 - 5 and Z0 + 5 < q[1] < Z1 - 5 for q in p): continue
    a2, b2 = along(a, b, -3), along(b, a, -3); ya, yb = height(*a2), height(*b2); n = 14
    dip = max(ya + (yb - ya) * k / n - height(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n + 1))
    if dip < 1.3: continue
    w = ROAD_W.get(t.get('highway'), 4.5) + (3 if t.get('highway') in ('primary', 'secondary', 'tertiary') else 0.8)
    bridges.append({'n': t.get('name', 'Footbridge'), 'a': a2, 'b': b2, 'ya': ya, 'yb': yb, 'w': w, 'k': 'rail' if t.get('railway') else 'walk' if t.get('highway') in WALKS else 'road', 'id': i}); print(f"bridge {t.get('name', t.get('highway') or 'rail'):28s} drop {dip:.1f} m")

# Carrier Drive over I-81: a road and a raised sidewalk on one deck. s: metres along it, heading east. d: metres to the south of the road's centre line.
ease = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
C = M.CARRIER; (cx0, cz0), (cux, cuz) = C['start'], C['axis']; over = lambda s, d: (cx0 + cux * s - cuz * d, cz0 + cuz * s + cux * d); s0, s1 = C['deck']; d0, d1 = C['edges']; mid = (d0 + d1) / 2
ya, yb = height(*over(s0, 0)), height(*over(s1, 0)); deck_y = lambda s: ya + (yb - ya) * (s - s0) / (s1 - s0)
S, D = (gx - cx0) * cux + (gz - cz0) * cuz, (gz - cz0) * cux - (gx - cx0) * cuz; T = S + C['skew'] * D; nat = land.copy()
for line1 in (C['west'], C['east']):      # the ways up to the bridge: level from side to side, so the sidewalk and the road meet
    l = LineString(line1); near = np.argwhere((gx > min(q[0] for q in line1) - 30) & (gx < max(q[0] for q in line1) + 30) & (gz > min(q[1] for q in line1) - 30) & (gz < max(q[1] for q in line1) + 30)); samples = np.array([height(*l.interpolate(m).coords[0]) for m in np.arange(0, l.length, 1)]); samples = gaussian_filter(samples, 3, mode='nearest')
    for j, i in near:
        m = l.project(Point(gx[j, i], gz[j, i])); q, e = l.interpolate(max(m - .5, 0)), l.interpolate(min(m + .5, l.length)); side = ((e.x - q.x) * (gz[j, i] - q.y) - (e.y - q.y) * (gx[j, i] - q.x)) / max(math.dist((q.x, q.y), (e.x, e.y)), .01)
        if s0 < S[j, i] < s1 or (m <= 0 or m >= l.length) and l.distance(Point(gx[j, i], gz[j, i])) > 12: continue
        w = 1 - float(ease(11, 21, side)) if side > 0 else 1 - float(ease(8.6, 17, -side)); land[j, i] += (samples[int(min(m, len(samples) - 1))] - land[j, i]) * w * float(ease(0, 14, min(m if line1 is C['west'] else l.length - m, 14)))
on = (S >= s0) & (S <= s1); inn = (D > d0 - 1.6) & (D < d1 + 1.6); flat = deck_y(S) - .05 - .25 * ease(s0, s0 + 7, S) * (1 - ease(s1 - 7, s1, S)); far = np.maximum(d0 - 1.6 - D, D - d1 - 1.6)
bank = np.maximum(flat - np.maximum(far, 0) * .55, nat); ground1 = np.where(inn, flat, np.where(far < 12, np.minimum(bank, np.maximum(flat, nat)), nat)); span_in = (T > 1.2) & (T < C['length'] - 1.2)
land[:] = np.where(on & ~span_in & (far < 14), ground1, land); land[:] = np.where(on & span_in & (far < 3), np.minimum(nat, deck_y(S) - 2.7), land)
a, b = over(s0, mid), over(s1, mid); bridges.append({'n': 'Carrier Drive', 'a': a, 'b': b, 'ya': deck_y(s0), 'yb': deck_y(s1), 'w': d1 - d0, 'k': 'carrier', 'id': C['ways'][0], 'walk': [round(C['walk'][0] - mid, 2), round(d1 - mid, 2), .15]}); print(f"bridge Carrier Drive                clear by {min(deck_y(s) - height(*over(s, 0)) for s in (30, 50, 70)):.1f} m")
overpass = {'start': [cx0, cz0], 'axis': [cux, cuz], 'deck': [s0, s1], 'edges': [d0, d1], 'walk': C['walk'], 'skew': C['skew'], 'length': C['length'], 'pier': C['pier'], 'y': [round(deck_y(s0), 3), round(deck_y(s1), 3)], 'west': C['west'], 'east': C['east'], 'signal': C['signal']}

def level(poly, y, out):      # flatten the land inside an outline, and ease back to the natural slope over the next few metres
    x0, z0, x1, z1 = poly.bounds; global land
    for j, i in np.argwhere((gx > x0 - out - 3) & (gx < x1 + out + 3) & (gz > z0 - out - 3) & (gz < z1 + out + 3)): land[j, i] += (y - land[j, i]) * (1 - float(ease(1.3, 1.3 + out, poly.distance(Point(gx[j, i], gz[j, i])))))
def carve(poly, y):      # take land away until none of it stands above y
    x0, z0, x1, z1 = poly.bounds
    for j, i in np.argwhere((gx > x0 - 3) & (gx < x1 + 3) & (gz > z0 - 3) & (gz < z1 + 3)): land[j, i] = min(land[j, i], y + .55 * poly.distance(Point(gx[j, i], gz[j, i])))
def slope_to(path, out=4.5, half=1.6):      # shape the land along a path: [(x, z, y)], with y None to keep the natural height
    pts = [(x, z, height(x, z) if y is None else y) for x, z, y in path]; l = LineString([q[:2] for q in pts]); at = [0]
    for a, b in zip(pts, pts[1:]): at.append(at[-1] + math.dist(a[:2], b[:2]))
    x0, z0, x1, z1 = l.bounds
    for j, i in np.argwhere((gx > x0 - out - 3) & (gx < x1 + out + 3) & (gz > z0 - out - 3) & (gz < z1 + out + 3)):
        q = Point(gx[j, i], gz[j, i]); land[j, i] += (np.interp(l.project(q), at, [p[2] for p in pts]) - land[j, i]) * (1 - float(ease(half, half + out, l.distance(q))))
for _k, _n in (('bridge', 'Plecker Pond bridge'), ('boardwalk', 'the wetland boardwalk')):
    _a, _b, _up, _w = M.ARBOR[_k]; _ys = [round(max(height(*q) + .06, 37.5 if _k == 'bridge' else 37.35), 2) for q in (_a, _b)]; bridges.append({'n': _n, 'a': list(_a), 'b': list(_b), 'ya': _ys[0], 'yb': _ys[1], 'up': _up, 'w': _w, 'k': 'arbor', 'id': None})
# Newman Lake's two crossings: banks brought level with the footbridge, and fill under the road that stops at a wall by the water.
def lake_banks():
    L1 = M.LAKE['foot']; (ax, az, ay), (bx, bz, by) = L1['a'], L1['b']
    slope_to([(-556, -110.4, None), (-547, -109.2, ay + .25), (ax + .4, az, ay - .03)], out=5, half=2.2); slope_to([(bx - .4, bz, by - .03), (-514.2, -111.4, by), (-509.8, -125.5, None)], out=3.4, half=2.0); slope_to([(-514.2, -111.4, by), (-511.4, -96, None)], out=3.4, half=1.8)
    R1 = M.LAKE['road']['path']; water = [(j, i, land[j, i]) for j, i in np.argwhere((gx > -522) & (gx < -488) & (gz > -186) & (gz < -140))]; slope_to(R1, out=7, half=3.6)
    (x0, z0), (x1, z1) = M.LAKE['wall']; l = math.dist((x0, z0), (x1, z1)); ux, uz = (x1 - x0) / l, (z1 - z0) / l
    for j, i, was in water:
        s1, d1 = (gx[j, i] - x0) * ux + (gz[j, i] - z0) * uz, -(gx[j, i] - x0) * uz + (gz[j, i] - z0) * ux      # d1: towards the lake
        if -4 < s1 < l + 1.5 and d1 > -2.7: land[j, i] = was if d1 < 12 else land[j, i]
        elif -4 < s1 < l + 3 and d1 > -9: land[j, i] = max(land[j, i], M.LAKE['top'] - .05)
    main_floors.append(['bank1', round((x0 + x1) / 2, 2), round((z0 + z1) / 2, 2), round(uz, 4), round(-ux, 4), round(l, 2), 3.4, M.LAKE['top'], .01, 0, 0])
lake_banks()
slope_to(M.TRACK_STAIRS['profile']); level(Polygon(M.TRACK_STAIRS['landing']), M.TRACK_STAIRS['level'], 3)
# Sand volleyball. Each court: the middle, which way it runs, its length and width. The map data has some, and the aerial photos show more.
sand = []
for i, t, p in ways:
    if 'volleyball' in t.get('sport', '') and t.get('leisure') == 'pitch' and len(p) > 3:
        q = list(orient(clean(p).minimum_rotated_rectangle, 1.0).exterior.coords)[:-1]; q = q if math.dist(q[0], q[1]) >= math.dist(q[1], q[2]) else q[1:] + q[:1]; L, B = math.dist(q[0], q[1]), math.dist(q[1], q[2]); u = ((q[1][0] - q[0][0]) / L, (q[1][1] - q[0][1]) / L); c = Polygon(q).centroid
        if B > 22: sand += [(c.x - u[1] * k * B / 4, c.y + u[0] * k * B / 4, *u, L, B / 2) for k in (-1, 1)]      # two courts side by side
        else: sand.append((c.x, c.y, *u, L, B))
sand += M.SAND; sand = [q for q in sand if X0 + 30 < q[0] < X1 - 30 and Z0 + 30 < q[1] < Z1 - 30]
sand_box = lambda q, m=0: Polygon([(q[0] + q[2] * a * (q[4] / 2 + m) - q[3] * b * (q[5] / 2 + m), q[1] + q[3] * a * (q[4] / 2 + m) + q[2] * b * (q[5] / 2 + m)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
for q in sand: level(sand_box(q), round(height(q[0], q[1]), 2), 5)
colonnade = M.HOLLAND['colonnade']; level(LineString([colonnade['from'], colonnade['to']]).buffer(4.2), colonnade['y'], 5)

def parts1(g): return [q for q in getattr(g, 'geoms', [g]) if isinstance(q, Polygon)]
# ---------- ROADS AND GROUND ----------
roads, areas, sports = [], [], []
beds += M.BEDS
for t in tunnels: areas += [('plaza', q) for q in t.pop('aprons')]
span = {b['id'] for b in bridges} | set(M.CARRIER['ways']); inside = Polygon([(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)])
village = Polygon(M.VILLAGE['bounds']); is_near = lambda a, b: math.dist(a, b) < .6
for i, t, p in ways:
    if len(p) < 2: continue
    p = [M.NUDGE.get((round(x, 1), round(z, 1)), (x, z)) for x, z in M.REROUTE.get(i, p)]
    if not p: continue
    h = t.get('highway'); under = t.get('tunnel')
    if h and i not in span and i != 336018026 and not (under == 'yes' and h in WALKS):
        w = ROAD_W.get(h)
        if not w: continue
        if t.get('service') == 'parking_aisle': w = 6
        if t.get('oneway') == 'yes' and h in ('residential', 'service', 'tertiary'): w *= 0.75
        kind = 'steps' if h == 'steps' else 'walk' if h in ('footway', 'cycleway', 'pedestrian') and t.get('surface') not in ('dirt', 'ground', 'gravel', 'fine_gravel') else 'trail' if h in WALKS else 'aisle' if t.get('service') == 'parking_aisle' else 'lane' if h == 'service' else 'freeway' if h == 'motorway' else 'street'
        if h in WALKS and len(p) > 3 and p[0] == p[-1] and t.get('amenity') is None and h == 'pedestrian': areas.append(('plaza', p))
        lane1 = kind == 'walk' and any(is_near(p[0], a) and is_near(p[-1], b) for a, b in M.VILLAGE['main']); w = i in M.WIDER and M.WIDER[i] or (3.8 if lane1 else 2.9 if kind == 'walk' and village.contains(LineString(p)) else w)
        roads.append({**({'m': 1} if lane1 else {}), **({'d': 1} if t.get('service') == 'driveway' and kind == 'lane' else {}), 'k': kind, 'w': w, 'n': t.get('name') if h not in ('service',) else None, 'p': p, 'two': h in ('primary', 'secondary', 'tertiary', 'trunk') and t.get('oneway') != 'yes', 's': t.get('surface', '')})
        for q in tunnels if h in WALKS else []:      # the path runs through the tunnel, so don't paint it on the hill above
            cut = LineString(p).difference(LineString([along(q['a'], q['b'], .3), along(q['b'], q['a'], .3)]).buffer(3.4, cap_style='flat')); bits = [list(g.coords) for g in getattr(cut, 'geoms', [cut]) if g.length > .5]
            if len(bits) != 1 or bits[0] != p: roads[-1]['p'] = bits[0]; roads += [{**roads[-1], 'p': b} for b in bits[1:]]
    elif t.get('railway') == 'rail' and i not in span: roads.append({'k': 'rail', 'w': 4, 'n': None, 'p': p, 'two': False, 's': ''})
    elif t.get('waterway') in ('stream', 'canal', 'ditch', 'drain') and not under: roads.append({'k': 'stream', 'w': 3.4 if 'Run' in t.get('name', '') else 1.8, 'n': None, 'p': p, 'two': False, 's': ''})
    if len(p) > 3 and p[0] == p[-1] and 'building' not in t:
        k = None; sport = t.get('sport', '')
        if sport == 'field_hockey' and p[0][1] > 1400: sport = 'soccer'      # the field inside the track at Sentara Park
        if t.get('amenity') == 'parking' and t.get('parking', 'surface') == 'surface': k = 'parking'
        elif t.get('leisure') == 'pitch': k = {'tennis': 'court', 'basketball': 'court', 'volleyball': 'sand', 'beachvolleyball': 'sand', 'american_football': 'football', 'baseball': 'diamond', 'softball': 'diamond'}.get(sport, 'pitch')
        elif t.get('leisure') == 'track': k = 'track'
        elif t.get('leisure') == 'swimming_pool': k = 'pool'
        elif t.get('natural') == 'wood': k = 'wood'
        elif t.get('natural') == 'sand': k = 'sand'
        elif t.get('landuse') in ('grass', 'recreation_ground', 'cemetery') or t.get('leisure') in ('park', 'golf_course', 'dog_park') or t.get('golf'): k = 'lawn'
        elif t.get('name') == 'Edith J. Carrier Arboretum': k = 'wood'
        if k == 'football' and t.get('name') != 'Zane Showker Field': k = 'practice'
        if k in ('pitch', 'practice') and (sport == 'field_hockey' or 'turf' in t.get('surface', '') or any((sum(q[0] for q in p) / len(p) - a) ** 2 + (sum(q[1] for q in p) / len(p) - b) ** 2 < 95 ** 2 for a, b in [(96, 275)])): k = 'turf'
        if k == 'sand' and 'volleyball' in sport: k = None      # drawn from the list of sand courts
        if k: areas.append((k, p)); sports.append((sport, p)) if t.get('leisure') == 'pitch' else None
for r in src['RR']:
    if r[1].get('leisure') == 'track':
        outer = [unpack(m[2]) for m in r[2] if m[2] and m[0] == 'outer']; inner = [unpack(m[2]) for m in r[2] if m[2] and m[0] == 'inner']
        for p in outer: areas.append(('track', p))
        for p in inner: areas.append(('infield', p))
# Where a path crosses a street, paint a crossing.
streets = [(LineString(r['p']).buffer(r['w'] / 2 + 0.3, cap_style='flat'), r['w']) for r in roads if r['k'] == 'street']; st_idx = STRtree([s for s, _ in streets]); crossings = []
for r in roads:
    if r['k'] != 'walk': continue
    l = LineString(r['p'])
    for j in st_idx.query(l):
        c = l.intersection(streets[j][0])
        for g in getattr(c, 'geoms', [c]):
            if g.geom_type == 'LineString' and streets[j][1] * 0.8 < g.length < streets[j][1] * 1.7: q = list(g.coords); crossings.append([q[0], q[-1]])
print('crossings', len(crossings))
for q in sand: areas.append(('sand', list(sand_box(q).exterior.coords)))
Box = lambda x0, z0, x1, z1: Polygon([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
def level_fields():
    """Every athletic field is flat. Fields that touch or nearly touch at about the same height share one level. Round the outside, a bank eases back to the natural
    slope. It is as wide as it needs to be for a gentle grade, but it stops short of streets, tracks, ponds and buildings, which keep the height they had."""
    global land; SPORT = ('pitch', 'turf', 'practice', 'diamond', 'track', 'court', 'sand', 'football', 'infield'); inside1 = Box(X0 + 3, Z0 + 3, X1 - 3, Z1 - 3); fs = []
    for k, p in areas:
        if k not in SPORT: continue
        g = clean(p).intersection(inside1)
        if g.area < 60: continue
        g = max(parts1(g), key=lambda q: q.area); m = to_mask([g]); hs1 = land[m] if m.sum() > 3 else np.array([height(*q) for q in list(g.exterior.coords)[:-1]]); fs.append([g, float(np.median(hs1)), float(hs1.max() - hs1.min()), m.sum()])
    for x, z, ux, uz, L, B in M.COURTS: g = Polygon([(x + ux * a * L / 2 - uz * b * B / 2, z + uz * a * L / 2 + ux * b * B / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); hs1 = land[to_mask([g])]; fs.append([g, float(np.median(hs1)), float(hs1.max() - hs1.min()), 1])
    groups = []
    for f in sorted(fs, key=lambda f: -f[0].area):
        home = next((G for G in groups if any(f[0].distance(q[0]) < 1 or f[0].distance(q[0]) < 16 and abs(f[1] - G[0][1]) < 1.0 for q in G)), None)
        if home: home.append(f)
        else: groups.append([f])
    shapes = [s1 for s1 in (clean(p) for i, t, p in ways if 'building' in t and len(p) > 3) if s1.area > 25]; idx = STRtree(shapes); fixed_lines = [LineString(r['p']).buffer(r['w'] / 2 + 1.5) for r in roads if r['k'] in ('street', 'freeway', 'rail', 'lane', 'aisle', 'steps', 'stream')]; lidx = STRtree(fixed_lines); was = land.copy(); moved = []
    for G in groups:
        y = round(float(np.average([f[1] for f in G], weights=[f[0].area for f in G])), 2); body = unary_union([f[0] for f in G]).buffer(2.2, join_style='mitre'); drop = max(f[2] for f in G)
        if drop < .12: continue
        x0, z0, x1, z1 = body.bounds; pad = 46; i0, i1 = max(0, int((x0 - pad - X0) / CELL)), min(NX - 1, int((x1 + pad - X0) / CELL)); j0, j1 = max(0, int((z0 - pad - Z0) / CELL)), min(NZ - 1, int((z1 + pad - Z0) / CELL)); win = (slice(j0, j1 + 1), slice(i0, i1 + 1)); zone = Box(X0 + i0 * CELL, Z0 + j0 * CELL, X0 + i1 * CELL, Z0 + j1 * CELL)
        K = 4; w, h1 = (i1 - i0) * K + 1, (j1 - j0) * K + 1      # worked out on a grid four times as fine
        def draw(gs):
            im = Image.new('1', (w, h1)); d = ImageDraw.Draw(im)
            for g in gs:
                for q in parts1(g): d.polygon([((x - X0 - i0 * CELL) * K / CELL, (z - Z0 - j0 * CELL) * K / CELL) for x, z in q.exterior.coords], fill=1)
            return np.array(im) > 0
        inn = draw([body]); others = [q[0].buffer(2.2) for H1 in groups if H1 is not G for q in H1 if q[0].distance(body) < pad]
        keep = [shapes[q].buffer(1.5) for q in idx.query(zone)] + [fixed_lines[q] for q in lidx.query(zone)] + [l['p'].buffer(2) for l in lakes if l['p'].distance(body) < pad] + others
        keep = [g for g in (q.difference(body.buffer(.1)) for q in keep if q.intersects(zone)) if not g.is_empty and g.geom_type in ('Polygon', 'MultiPolygon')]; prot = draw(keep); sc = CELL / K
        dist_in = distance_transform_edt(~inn) * sc; dist_keep = distance_transform_edt(~prot) * sc if prot.any() else np.full(inn.shape, 1e3); dist_in, dist_keep = dist_in[::K, ::K], dist_keep[::K, ::K]; old = land[win]
        rim = np.abs(old - y); reach = np.clip(3.5 + 2.4 * rim, 4, 40); reach = np.minimum(reach, np.maximum(dist_in + dist_keep, .01)); u = np.clip(dist_in / reach, 0, 1); k = 1 - u * u * (3 - 2 * u); k[dist_keep <= 0] = np.where(dist_in[dist_keep <= 0] <= CELL * 1.5, k[dist_keep <= 0], 0); land[win] = old + (y - old) * k; moved.append((round(body.centroid.x), round(body.centroid.y), len(G), round(drop, 1), y))
    print('level fields', len(moved), 'of', len(groups), 'groups; the most uneven:', sorted(moved, key=lambda q: -q[3])[:12])
level_fields()
for q in M.VILLAGE['squares'] + [M.TRACK_STAIRS['landing']] + M.HOLLAND['paving']: areas.append(('plaza', q))
for k, w, *p in M.PATHS: roads.append({'k': k, 'w': w, 'n': None, 'p': p, 'two': False, 's': ''})
# Handrails run round the outside of each flight of steps and its landings, with gaps where you walk in.
flights = [r for r in roads if r['k'] == 'steps']; rail_shape = unary_union([LineString(r['p']).buffer(r['w'] / 2, cap_style='flat', join_style='mitre') for r in flights] + [Polygon(M.TRACK_STAIRS['landing'])]); ends = []
for r in flights:
    for a, b in ((r['p'][0], r['p'][1]), (r['p'][-1], r['p'][-2])): l = math.dist(a, b) or 1; nx, nz = -(b[1] - a[1]) / l, (b[0] - a[0]) / l; o = r['w'] / 2 - .06; ends.append(LineString([(a[0] - nx * o, a[1] - nz * o), (a[0] + nx * o, a[1] + nz * o)]).buffer(.35, cap_style='flat'))
def lines_of(g): g = linemerge(g) if g.geom_type == 'MultiLineString' else g; return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > .6]
handrails = [list(q.coords) for q in lines_of(rail_shape.boundary.difference(unary_union(ends + [LineString(r['p']).buffer(r['w'] / 2 - .1) for r in roads if r['k'] in ('walk', 'rail', 'pad')])))]
# Kerbs along the main walk through the Village, open wherever another path joins it.
main_walk = unary_union([LineString(r['p']).buffer(r['w'] / 2, cap_style='flat') for r in roads if r.get('m')] + [Polygon(q) for q in M.VILLAGE['squares']]).buffer(.4).buffer(-.4); joins = unary_union([LineString(r['p']).buffer(r['w'] / 2 + .1) for r in roads if r['k'] in ('walk', 'street', 'lane', 'steps') and not r.get('m') and LineString(r['p']).distance(main_walk) < 1])
kerbs = [list(q.simplify(.05).coords) for q in lines_of(main_walk.boundary.difference(joins))]; islands = [Polygon(h) for g in parts1(main_walk) for h in g.interiors if 12 < Polygon(h).area < 420]
for w in M.WOODS: areas.append(('wood', w))
campus = [clean(Polygon(linemerge([LineString(unpack(m[2]))]).coords)) for r in src['RR'] if r[1].get('name') == 'James Madison University' for m in r[2] if m[2] and len(m[2]) > 6 and unpack(m[2])[0] == unpack(m[2])[-1]]

# ---------- BUILDINGS ----------
def tri(poly, y):                                   # triangles for a polygon with holes. y: height of each ring
    rings = [list(poly.exterior.coords)[:-1]] + [list(h.coords)[:-1] for h in poly.interiors]; pts = [q for r in rings for q in r]; ends = np.cumsum([len(r) for r in rings]).astype(np.uint32)
    ix = earcut.triangulate_float64(np.array(pts), ends).tolist(); return [(q[0], y[k], q[1]) for k, r in enumerate(rings) for q in r], ix
def parts(g): return [g] if isinstance(g, Polygon) else [q for q in getattr(g, 'geoms', []) if isinstance(q, Polygon)]
def shrink(p, d): return [q.simplify(0.04) for q in parts(p.buffer(-d, join_style='mitre', mitre_limit=6)) if q.area > 0.05]

def hip_roof(foot, slope, top):
    """A hip roof: shrink the outline step by step and lift each ring. Only keep the steps where the outline changes shape."""
    over = 0.55; base = foot.buffer(over, join_style='mitre', mitre_limit=3); V, I = [], []
    def level(d): return shrink(base, d) if d else [base]
    step, d, keep = 0.35, 0.0, [0.0]; prev = level(0)
    sig = lambda ps: sorted(len(q.exterior.coords) + 100 * len(q.interiors) for q in ps)
    while (d + step) * slope < top + over * slope:
        nxt = level(d + step)
        if not nxt: break
        if sig(nxt) != sig(prev) and d not in keep: keep.append(d); keep.append(round(d + step, 3))
        elif sig(nxt) != sig(prev): keep.append(round(d + step, 3))
        prev = nxt; d = round(d + step, 3)
    if d not in keep: keep.append(d)
    keep = sorted(set(keep))
    for k, d in enumerate(keep):
        here, y = level(d), d * slope - over * slope
        up = level(keep[k + 1]) if k + 1 < len(keep) else []; y2 = keep[k + 1] * slope - over * slope if up else y
        for q in here:
            holes = [u for u in up if q.contains(u.representative_point())]
            ring = Polygon(q.exterior, [h for h in q.interiors] + [u.exterior for u in holes]); ys = [y] + [y] * len(q.interiors) + [y2] * len(holes)
            if len(holes) == 1 and not q.interiors and not holes[0].interiors and len(holes[0].exterior.coords) == len(q.exterior.coords):
                # Same number of corners: join each corner to the one above it, so every face of the roof is flat.
                a, b = list(orient(q, 1.0).exterior.coords)[:-1], list(orient(holes[0], 1.0).exterior.coords)[:-1]; m = len(a)
                r0 = min(range(m), key=lambda r: sum(math.dist(a[j], b[(j + r) % m]) for j in range(m))); n = len(V)
                V += [(x, y, z) for x, z in a] + [(*(lambda c: (c[0], y2, c[1]))(b[(j + r0) % m]),) for j in range(m)]
                for j in range(m): j2 = (j + 1) % m; I += [n + j, n + j2, n + m + j2, n + j, n + m + j2, n + m + j]
                continue
            if not ring.is_valid:
                ring, ys = q, [y] * (1 + len(q.interiors))
            v, ix = tri(ring, ys); n = len(V); V += v; I += [n + j for j in ix]
    return V, I

def gable_roof(ring, eave, slope):
    """A gable roof on four corners. The ridge runs the way the first side runs. Returns the roof, and a wall outline whose ends rise to the ridge."""
    c = [np.array(q) for q in ring]; along1 = c[1] - c[0]; L1 = np.linalg.norm(along1); u = along1 / L1; wide = np.linalg.norm(c[2] - c[1]); v = (c[2] - c[1]) / wide; rise = min(wide / 2 * slope, 7.5); o = 0.5; d = slope * o
    m1, m2 = (c[1] + c[2]) / 2, (c[3] + c[0]) / 2; P = lambda q, y: (float(q[0]), y, float(q[1]))
    V = [P(c[0] - u * o - v * o, -d), P(c[1] + u * o - v * o, -d), P(m1 + u * o, rise), P(m2 - u * o, rise), P(c[2] + u * o + v * o, -d), P(c[3] - u * o + v * o, -d)]
    return V, [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5], [tuple(c[0]), tuple(c[1]), tuple(m1), tuple(c[2]), tuple(c[3]), tuple(m2)], [eave, eave, eave + rise, eave, eave, eave + rise]
def as_box(f):                                      # the four corners of a nearly square-cornered shape, longest side first. None if it isn't one
    r = f.minimum_rotated_rectangle
    if f.area < 0.86 * r.area: return None
    q = list(orient(r, 1.0).exterior.coords)[:-1]; return q if math.dist(q[0], q[1]) >= math.dist(q[1], q[2]) else q[1:] + q[:1]

used_names = {}; blds = []; doors_to = [(LineString(r['p']), 1 if r['k'] in ('walk', 'plaza', 'steps') else 1.6) for r in roads if r['k'] in ('walk', 'steps', 'street', 'lane', 'aisle', 'trail')]
tree_idx = STRtree([l for l, _ in doors_to])
look = {n: (s, *v) for s, (_, m) in SECTIONS.items() for n, v in m.items()}
raw = [(i, t, p) for i, t, p in ways if 'building' in t and len(p) > 3 and t['building'] not in ('roof', 'construction')]
for r in src['RR']:
    if 'building' in r[1]: raw += [(r[0], r[1], unpack(m[2])) for m in r[2] if m[2] and m[0] == 'outer']
field = clean(next(p for i, t, p in ways if t.get('name') == 'Zane Showker Field'))
taken = []
def emit(f, ref, bottom, eave, lh, wall, roof, shape, name=None, sec=None, owner=None, door=None, under=False, sides=None, blank=False, cap=None, pitch=None):
    """Write down one block: an outline with one roof. Returns its record."""
    f = orient(f, 1.0); ring = list(f.exterior.coords)[:-1]; rec = {'g': round(ref, 2), 'e': round(eave, 2), 'b': round(bottom, 2), 'lh': round(lh, 2), 'w': wall, 'r': roof}
    if name: rec['n'] = name
    if sec: rec['s'] = sec
    if owner: rec['o'] = owner
    if door: rec['d'] = [round(v, 2) for v in door]
    if under: rec['u'] = 1
    if blank: rec['q'] = 1      # no windows
    slope = pitch or (0.62 if roof == 'tile' else 0.32 if roof in ('white', 'light') else 0.5)
    if shape == 'gable':
        q = sides or as_box(f)
        if q: rec['rv'], rec['ri'], ring, tops = gable_roof(q, eave, slope if pitch or roof in ('white', 'light') else 0.62); rec['t'] = [round(v, 2) for v in tops]
        else: shape = 'hip'
    if shape == 'hip': rec['rv'], rec['ri'] = hip_roof(f, slope, cap or 8.5 if cap or roof in ('grey', 'slate') and f.area > 1200 else 6.4 if roof in ('tile', 'blue') else 5.2)
    if shape == 'level': _, rec['ri'] = tri(f, [0] * (1 + len(f.interiors))); rec['f'] = 1
    rec['p'] = ring; blds.append(rec); return rec
def seats(f, dist, low, high, slope, ref, rise=None, bottom=None, roof='flat', **more):
    """Rows of seats that climb away from something. dist says how far each point is from the front row."""
    f = orient(f, 1.0); ring = list(f.exterior.coords)[:-1]; V, I = [], []; top = (lambda x, z: ref + rise(max(dist(x, z), 0))) if rise else lambda x, z: max(ref + min(low + max(dist(x, z), 0) * slope, high), height(x, z) + 0.15); bx0, bz0, bx1, bz1 = f.bounds; G = 3.0; eave = ref + high
    for ix0 in np.arange(bx0, bx1, G):                                   # cut into small squares, so the seats curve smoothly
        for iz0 in np.arange(bz0, bz1, G):
            for q in parts(f.intersection(Polygon([(ix0, iz0), (ix0 + G, iz0), (ix0 + G, iz0 + G), (ix0, iz0 + G)]))):
                if q.area < 0.02: continue
                v, ix = tri(orient(q, 1.0), [0] * (1 + len(q.interiors))); m = len(V); V += [(x, top(x, z) - eave, z) for x, _, z in v]; I += [m + j for j in ix]
    blds.append({'p': ring, 'g': round(ref, 2), 'e': round(eave, 2), 'b': round(bottom if bottom is not None else min(height(*q) for q in ring) - 1.2, 2), 'lh': 3.4, 'w': 'stand', 'r': roof, 'rv': V, 'ri': I, 't': [round(top(*q), 2) for q in ring], **more}); taken.append(f)
drawn = lambda pts, h: clean(Polygon([(x, z + 0.75 * h) for x, z in pts]))    # from JMU's map to the ground. See massing.py
def front_door(f, hs):
    """The long wall nearest a path, facing outwards."""
    best = None; ring = list(f.exterior.coords)[:-1]
    for k in range(len(ring)):
        a, c = ring[k], ring[(k + 1) % len(ring)]; l = math.dist(a, c)
        if l < 2.6: continue
        mx, mz = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2; nx, nz = (c[1] - a[1]) / l, -(c[0] - a[0]) / l; q = Point(mx + nx * 2, mz + nz * 2)
        if f.contains(q): continue
        j = tree_idx.nearest(q); score = doors_to[j][0].distance(q) * doors_to[j][1] - min(l, 14) * 0.45 + abs(height(q.x, q.y) - np.median(hs)) * 1.2
        if best is None or score < best[0]: best = (score, mx, mz, nx, nz, height(mx + nx * .6, mz + nz * .6))
    return best[1:] if best else None
def turned(f, angle, mid): c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle)); return [((x - mid[0]) * c + (z - mid[1]) * s, -(x - mid[0]) * s + (z - mid[1]) * c) for x, z in list(f.exterior.coords)[:-1]]
def back(pts, angle, mid): c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle)); return [(mid[0] + a * c - b * s, mid[1] + a * s + b * c) for a, b in pts]
def gabled(f, ref, low, angle, mid, blocks, name, sec, wall, roof, lh, door, pitch=None):
    for k, (x0, x1, z0, z1, lv) in enumerate(blocks):
        q = back([(x1, z0), (x1, z1), (x0, z1), (x0, z0)], angle, mid); g = clean(Polygon(q)); q = q if Polygon(q).exterior.is_ccw else [q[1], q[0], q[3], q[2]]
        emit(g, ref, low, ref + lv * lh, lh, wall, roof, 'gable', sides=q, pitch=pitch, **({'name': name, 'sec': sec, 'door': door} if k == 0 else {'owner': name}))

porches = list(main_floors); paved = list(main_paved)
def porch(n, f, ref, eave, bottom, lh):
    """Take the porch out of the hall's outline, write down its floor and steps, and hang a gable over it. Returns the new outline and door."""
    o = M.PORCH[n]; (a, b), (c, e) = o['front'], o['back']; w = math.dist(a, b); u = ((b[0] - a[0]) / w, (b[1] - a[1]) / w); nx, nz = -u[1], u[0]
    mx, mz = (c[0] + e[0]) / 2, (c[1] + e[1]) / 2; d = ((a[0] + b[0]) / 2 - mx) * nx + ((a[1] + b[1]) / 2 - mz) * nz
    if d < 0: nx, nz, d = -nx, -nz, -d
    y, run, top = ref + o['rise'], o['risers'] * o['tread'], eave - 1.5; at = lambda s, t: (mx + nx * s + u[0] * t, mz + nz * s + u[1] * t)
    porches.append([n, *(round(v, 2) for v in (mx, mz)), round(nx, 4), round(nz, 4), *(round(v, 2) for v in (w, d, y, run)), o['risers'], round(top, 2)]); paved.append(Polygon([at(0, -w / 2 - .5), at(d + run + 1, -w / 2 - .5), at(d + run + 1, w / 2 + .5), at(0, w / 2 + .5)]))
    q = [at(d + .3, -w / 2), at(-9, -w / 2), at(-9, w / 2), at(d + .3, w / 2)]; q = q if Polygon(q).exterior.is_ccw else [q[1], q[0], q[3], q[2]]
    emit(clean(Polygon(q)), top, top, eave, 1.5, 'white', 'tile', 'gable', owner=n, under=True, sides=q)
    return clean(f.difference(Polygon([c, a, b, e]).buffer(0.06, join_style='mitre'))).simplify(0.25), (mx, mz, nx, nz, y)
stadium = {}
def bridgeforth(f, n, sec):
    """The football stadium: its decks, concourse, stairs and gates. See massing.py for the plan it follows."""
    l = math.hypot(*M.STADIUM_AXIS); ux, uz = M.STADIUM_AXIS[0] / l, M.STADIUM_AXIS[1] / l; vx, vz = -uz, ux; at = lambda s, t: (M.STADIUM_MID[0] + ux * s + vx * t, M.STADIUM_MID[1] + uz * s + vz * t)
    box = lambda t0, t1, s0, s1: Polygon([at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)]); ref = min(height(*q) for q in field.exterior.coords); C, S = M.CONCOURSE, M.SOFFIT; big = lambda g, a=20: [clean(q) for q in parts(g) if q.area > a]
    west_front, north_front = LineString([at(*q) for q in M.WEST_FRONT]), LineString([at(*q) for q in M.NORTH_FRONT]); dw, dn = (lambda x, z: west_front.distance(Point(x, z))), (lambda x, z: north_front.distance(Point(x, z)))
    # Split the outline into the two stands, and leave the south-west corner open.
    (s0, t0), (s1, t1) = M.NORTH_WEST_SPLIT; ds, dt = s1 - s0, t1 - t0; cut = Polygon([at(s0 - ds * 9, t0 - dt * 9), at(s1 + ds * .6, t1 + dt * .6), at(s1 + ds * .6, 0), at(60, 0), at(60, 140), at(s0 - ds * 9, 140)])
    west = f.intersection(cut).intersection(box(20, 87, -140, M.WEST_END)); north = f.difference(cut).intersection(box(-70, 60, -140, -50)); ring = lambda d0, d1: west_front.buffer(d1, resolution=24).difference(west_front.buffer(d0, resolution=24)) if d0 else west_front.buffer(d1, resolution=24)
    h0, h1 = M.GATE_E['hall']; hall = box(56, 96, h0, h1)
    lower = lambda d: min(1.1 + d * (C - 1.1) / M.LOWER, C)
    for k, g in enumerate(big(west.intersection(ring(0, M.BACK)))): seats(g, dw, 0, C, 0, ref, rise=lower, roof='purple', **({'n': n, 's': sec, 'd': [round(q, 2) for q in (*at(M.GATE_A['posts'][2][0], 53.4), ux, uz, height(*at(78, 53.4)))]} if not k else {'o': n}))
    for g in big(west.difference(ring(0, M.BACK - .05)).difference(hall)): emit(g, ref, ref - 3, ref + S, 4.1, 'pale', 'flat', 'level', owner=n)
    seats(clean(hall.difference(ring(0, M.BACK - .3))), lambda x, z: 0, C, C, 0, ref, rise=lambda d: C, bottom=ref - 6, roof='grey', o=n)
    slots = []; stairs = []
    for a, b, off, way in M.UPPER_STAIRS:      # stairs from the concourse up through a gap in the upper deck
        a, b = at(*a), at(*b); L = math.dist(a, b); e = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); o = (e[1], -e[0]); o = o if o[0] * vx + o[1] * vz > 0 else (-o[0], -o[1]); q = lambda m, d: (a[0] + e[0] * m + o[0] * d, a[1] + e[1] * m + o[1] * d); d0 = M.UPPER
        slots.append(Polygon([q(off, d0 - .2), q(off + 15, d0 - .2), q(off + 15, d0 + 3.4), q(off, d0 + 3.4)])); top = S + 0.6 + 3.4 * 0.45; m = q(off, d0 + 1.7); stairs.append((*m, *e, 3.1, 1.6, ref + top, 13.0, round((top - C) / .155)))
    for g in big(west.difference(ring(0, M.UPPER)).difference(unary_union(slots))): seats(g, lambda x, z: dw(x, z) - M.UPPER, 0, 25, 0, ref, rise=lambda d: min(S + 0.6 + d * 0.45, 25), bottom=ref + S, roof='purple', u=1, o=n)
    for g in big(north): seats(g, dn, 0, 17, 0, ref, rise=lambda d: 1.1 + d * .42 if d < 10 else 5.3 if d < 12.5 else min(7.3 + (d - 12.5) * .46, 17), roof='purple', o=n)
    for g in big(f.intersection(box(86.5, 95, -53, -40)), 8): emit(g, ref, ref - 3, ref + 14, 4, 'pale', 'flat', 'level', owner=n)
    t0, t1, s0, s1, lo, hi = M.PRESS_BOX; emit(clean(box(t0, t1, s0, s1)), ref + lo, ref + lo - 1, ref + hi, 4, 'pale', 'flat', 'level', owner=n)
    t0, t1, s0, s1, hi = M.TOWER; tower = clean(box(t0, t1, s0, s1)); emit(tower, ref, ref - 3, ref + hi, 4.6, 'brick', 'flat', 'level', owner=n)
    t0, t1, s0, s1, hi = M.LOBBY; emit(clean(box(t0, t1, s0, s1).difference(tower.buffer(.02))), ref, ref - 3, ref + hi, 4.5, 'glass', 'flat', 'level', owner=n)
    # Plecker: a brick block with a glass spine, and a low curved front.
    main = clean(Polygon(M.PLECKER_MAIN)); whole = f.intersection(Polygon(M.PLECKER)); y = float(np.median([height(*q) for q in main.exterior.coords])); emit(main, y, y - 4, y + 10, 5, 'brick', 'flat', 'level', owner=n)
    for pts, a, b, *k in M.PLECKER_TOP: spine = drawn(pts, b); emit(spine, y, y - 4, y + b, b / 3, *k, owner=n)
    front = whole.intersection(box(-70, 46, 62.2, 110)).difference(main.buffer(.05)).difference(spine.buffer(.05)); curve = []
    for g in big(front): emit(g, y, y - 4, y + 5.4, 5.4, 'glass', 'flat', 'level', owner=n)
    edge = [q for q in f.exterior.coords if q[0] > -411 and q[1] > -46]; edge = LineString(edge)
    for m in np.arange(1.5, edge.length, 4.2): a, b = edge.interpolate(m), edge.interpolate(m + .1); curve.append([a.x, a.y, math.atan2(-(b.y - a.y), b.x - a.x)]) if not spine.buffer(1.5).contains(a) else None
    # Stairs. The first two numbers are the top landing, and the next two say which way they go down.
    c, w = M.GATE_A['stairs']; g = height(*at(M.WEST_END + 18, c)); r = round((ref + C - g) / .155); stairs.append((*at(M.WEST_END - .3, c), ux, uz, w, 2.3, ref + C, r * .31, r))
    c, w = M.GATE_E['stairs']; g = height(*at(h1 + 17, c)); r = round((ref + C - g) / .155); stairs.append((*at(h1 - .3, c), ux, uz, w, .5, ref + C, r * .305, r))
    for x, z, nx, nz, w, d, top, run, r in stairs: porches.append(['stairs', round(x, 2), round(z, 2), round(nx, 4), round(nz, 4), w, d, round(top, 2), round(run, 2), r, 0])
    paved.append(Polygon([at(M.WEST_END, 28), at(M.WEST_END, 61), at(84, 61), at(92, 58), at(92, 40), at(80, 44), at(61, 44.5), at(61, 28)])); paved.append(Polygon([at(-46, 89), at(-37, 89), at(-37, 119), at(-43, 119), at(-46, 104)]))
    for g in paved[-2:]: areas.append(('plaza', list(g.exterior.coords)))
    # Railings and aisles follow the rows.
    rails = []; line = lambda d, y0, clip, gap=9.0, hole=1.8: [rails.append([[round(v, 1) for q in g.coords for v in q], round(ref + y0, 2)]) for part in [west_front.buffer(d, resolution=24).exterior.intersection(clip)] for piece in (getattr(part, 'geoms', [part])) if piece.length > 4 for m in np.arange(0, piece.length, gap) for g in [substring(piece, m, min(m + gap - hole, piece.length))] if g.length > 1.2]
    line(.25, 1.1, west); line(M.LOWER - .2, C, west); line(M.UPPER + .12, S + .6, west.difference(unary_union(slots)), hole=0)
    aisles = []; L = west_front.length
    for m in np.arange(5, L - 4, 13.5):
        p, q = west_front.interpolate(m), west_front.interpolate(m + .1); ex, ez = (q.x - p.x) / .1, (q.y - p.y) / .1; ox, oz = (ez, -ex) if ez * vx - ex * vz > 0 else (-ez, ex)
        for a, b, fn in ((.3, M.LOWER, lower), (M.UPPER + .3, 47.5, lambda d: min(S + .6 + (d - M.UPPER) * .45, 25))):
            pt = lambda d: (p.x + ox * d, p.y + oz * d)
            if west.buffer(-.15).contains(LineString([pt(a), pt(b)])) and not any(s.buffer(1).intersects(LineString([pt(a), pt(b)])) for s in slots): aisles.append([round(v, 2) for v in (*pt(a), ref + fn(a), *pt(b), ref + fn(b))])
    r1 = lambda q: [round(v, 2) for v in q]; kiosks = []
    for m in np.arange(16, L - 8, 17):
        p, q = west_front.interpolate(m), west_front.interpolate(m + .1); ex, ez = (q.x - p.x) / .1, (q.y - p.y) / .1; ox, oz = (ez, -ex) if ez * vx - ex * vz > 0 else (-ez, ex); k = (p.x + ox * (M.BACK - .1), p.y + oz * (M.BACK - .1))
        if not hall.buffer(4).contains(Point(k)) and west.buffer(-4).contains(Point(k)): kiosks.append(r1((*k, math.atan2(-ox, -oz), ref + C)))
    stadium.update(press=[*r1((*at(M.PRESS_BOX[2], M.PRESS_BOX[0]), *at(M.PRESS_BOX[3], M.PRESS_BOX[0]))), round(ref + M.PRESS_BOX[4], 2)], booth=r1(at(80, 67.5)), kiosks=kiosks, ref=round(ref, 2), axis=[round(ux, 4), round(uz, 4)], rails=rails, aisles=aisles, columns=[r1(q) for q in curve], base=round(y, 2),
                   gates=[['Gate A', [r1(at(*q)) for q in M.GATE_A['posts']]], ['Gate E', [r1(at(*q)) for q in M.GATE_E['posts']]]], lights=[r1((*at(s, 80), ref + 30)) for s in (-36, -9, 18)], door=r1((-365.6, -19.6)), tower=r1((*at(70, 63.4), ref + 23)))
    # The rows of Gate E's landing need a wall to lean on.
    stadium['landing'] = [r1((*at(h0, 96), *at(h1, 96), ref + C)), r1((*at(h0, 84), *at(h0, 96), ref + C))]
fronts = {}
def framed(mid, axis):      # a hall's own directions: a runs along its front, b comes out of it
    (cx, cz), (ux, uz) = mid, axis; at = lambda a, b: (cx + ux * a - uz * b, cz + uz * a + ux * b); return at, lambda a0, a1, b0, b1: orient(Polygon([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]), 1.0)
def note(n, mid, axis, y, **more): fronts[n] = {'mid': [round(v, 2) for v in mid], 'yaw': round(math.atan2(-axis[1], axis[0]), 5), 'y': round(y, 2), **more}
def warren(f, n, sec, ref, bottom, door):
    """The Union's west half: a glass floor level with the patio, a concrete floor that hangs out over it on every side, and a brick tower at each end."""
    H = M.WARREN; at, box = framed(H['mid'], H['axis']); (a, b), (c, d), ref = H['half'], H['core'], M.PATIO['y']; bottom = ref - 1; x = H['door']; door = (*at(x, -d), *(round(at(0, -1)[i] - H['mid'][i], 4) for i in (0, 1)), ref)
    emit(box(-c, c, -d, d), ref, bottom, ref + H['glass'], H['glass'] / 2, 'glass', 'flat', 'level', name=n, sec=sec, door=door)
    for s in (-1, 1): emit(box(min(s * c, s * (a - 1.6)), max(s * c, s * (a - 1.6)), -d, d), ref, bottom, ref + H['glass'], 9, 'brick', 'light', 'level', owner=n, blank=True)
    emit(box(-a, a, -b, b), ref + H['glass'], ref + H['glass'], ref + H['top'], 9, 'cream', 'light', 'level', owner=n, under=True, blank=True)
    emit(box(-a + 1.4, a - 1.4, -b + 1.4, b - 1.4), ref + H['top'], ref + H['top'] - .3, ref + H['top'] + .7, 9, 'cream', 'teal', 'hip', owner=n, blank=True, cap=3.0)
    for a0, a1, b0, b1, h in H['towers']: emit(box(a0, a1, b0, b1), ref, bottom if a0 > 0 else bottom - 4, ref + h, 9, 'brick', 'flat', 'level', owner=n, blank=True)
    note(n, H['mid'], H['axis'], ref, half=[a, b], core=[c, d], glass=H['glass'], top=H['top'], door=x)
def union_patio():
    """The level patio round the Union. Its floor is the flat roof of one wide low block with brick sides, so it can stand well above the lawns below it. js/patio.js draws its edges."""
    H = M.PATIO; W1, T1 = framed(M.WARREN['mid'], M.WARREN['axis'])[0], framed(M.TAYLOR['mid'], M.TAYLOR['axis'])[0]; G1 = framed((-190.9, -420.16), (.7715, .6363))[0]
    spot = lambda q: tuple(round(v, 2) for v in ({'w': W1, 't': T1, 'g': G1}[q[0]](*q[1:]) if isinstance(q[0], str) else q)); line = lambda k: [spot(q) for q in H[k]]
    level(Polygon(line('bank')), H['y'] - .08, 9)
    for q in H['flat']: level(Polygon([spot(c) for c in q]), H['y'] - .08, H['ease'])
    g = clean(Polygon(line('south') + line('north') + line('edge'))); rec = emit(g, 21.0, 20.0, H['y'], 9, 'brick', 'patio', 'level', blank=True); rec['patio'] = 1; rim = {k: line(k) for k in ('south', 'north')}
    c = (-183, -398); fronts['Union Patio'] = {'mid': list(c), 'yaw': 0, 'y': H['y'], 'rim': rim, 'door': H['way in'], **{k: H[k] for k in ('pergola', 'beds', 'tables', 'chairs', 'rounds')}, 'cols': [[round(W1(a, -23.1)[0] - c[0], 2), round(W1(a, -23.1)[1] - c[1], 2), 1.0, .8] for a in H['tables']], 'walls': [[round(v, 2) for v in (p[0] - c[0], p[1] - c[1], q[0] - c[0], q[1] - c[1])] + [H['y'], 1.25] for r in rim.values() for p, q in zip(r, r[1:])] + [[round(v, 2) for v in (W1(a0, -17.35)[0] - c[0], W1(a0, -17.35)[1] - c[1], W1(a1, -17.35)[0] - c[0], W1(a1, -17.35)[1] - c[1])] + [H['y'], .7] for a0, a1 in H['beds']]}
    return g
def taylor(f, n, sec, ref, bottom, door):
    """The Union's east half: plain brick walls, tall windows in a concrete frame, and a deep concrete crown."""
    H = M.TAYLOR; at, box = framed(H['mid'], H['axis']); a, b = H['half']; whole = box(-a, a, -b, b); ref = height(*at(a + 1, 0)); door = (*at(a, 0), *H['axis'], ref)
    emit(whole, ref, bottom, ref + H['crown'], 9, 'brick', 'flat', 'level', name=n, sec=sec, door=door, blank=True)
    emit(orient(whole.buffer(.75, join_style='mitre'), 1.0), ref + H['crown'], ref + H['crown'], ref + H['top'], 9, 'cream', 'light', 'level', owner=n, under=True, blank=True)
    emit(orient(whole.buffer(-1.4, join_style='mitre'), 1.0), ref + H['top'], ref + H['top'] - .3, ref + H['top'] + .6, 9, 'cream', 'slate', 'hip', owner=n, blank=True, cap=2.6)
    note(n, H['mid'], H['axis'], ref, half=[a, b], crown=H['crown'], top=H['top'])
def dhall(f, n, sec, ref, bottom, door):
    """D-Hall: a stone ground floor behind an open arcade, a glass dining room that stands on the arches, a loggia on two sides, and a clock tower. js/dhall.js draws the walls."""
    H = M.DHALL; at, box = framed(H['mid'], H['axis']); y, F2, F3, E = H['y'], H['floor'], H['flat'], H['eave']; P = lambda q: clean(Polygon([at(*c) for c in q]))
    for q, h, out in H['pads']: level(box(*q), y + h, out)
    low = min(height(*q) for q in f.exterior.coords) - 1.5; put = lambda g, h0, h1, wall, roof, shape='level', hang=False, lh=9, **k: emit(g, y + h0, y + h0 if h0 else low, y + h1, lh, wall, roof, shape, owner=n, blank=wall != 'glass', under=hang, **k)
    dx, dz = at(*H['door']); emit(P(H['ground']), y, low, y + F2, F2, 'stone', 'light', 'level', name=n, sec=sec, door=(dx, dz, *(round(at(0, 1)[i] - H['mid'][i], 4) for i in (0, 1)), y + H['pads'][0][1]), blank=True)
    put(P(H['upper']), F2 - .1, F3, 'stone', 'brown', hang=True); put(box(*H['front']), H['beam'], F3, 'glass', 'light', hang=True, lh=3.2)      # the dining floor, and the glass front on its arches
    for q in H['terraces']: put(P(q), H['beam'], F2 + .15, 'white', 'light', hang=True)
    a0, a1, b0, b1 = H['top']; l0, l1, c0, c1 = H['loggia']; put(P([(a0, b0), (a1, b0), (a1, b1), (l1, b1), (l1, c0), (a0, c0)]), F3 - .1, E, 'glass', 'light', hang=True, lh=E - F3)
    for q in H['clad']: put(box(*q), F3 - .1, E, 'stone', 'light', hang=True)      # stone over part of the top floor
    put(box(*H['roof']), E - .25, E + .1, 'white', 'rust', 'hip', hang=True, cap=3.4); put(box(*H['well']), E + 1, E + 3.9, 'metal', 'white', hang=True)
    put(box(*H['stair']), 0, E, 'stone', 'light'); a0, a1, b0, b1 = H['stair']; put(box(a0 - 1.3, a1 + 3, b0 - 1.3, b1 + 1.3), E - .25, E + .1, 'white', 'rust', 'hip', hang=True)
    put(box(*H['tower']), 0, H['clock'], 'stone', 'light'); put(box(*H['side roof']), F3 - .9, F3 - .1, 'white', 'light', hang=True)
    for q in H['porches']: put(box(*q), 0, H['porch'], 'glass', 'light', lh=3.6)
    a, b, w, d, run, r = H['steps']; (px, pz), (qx, qz) = at(a, b), at(a, b - 1); top = round(height(*at(a, b - d - run)) + r * .155, 2); porches.append(['dhall', round(px, 2), round(pz, 2), round(qx - px, 4), round(qz - pz, 4), w, d, top, run, r, 0])
    for q in H['paved']: apron(box(*q))
    note(n, H['mid'], H['axis'], y, half=H['half'], floor=F2, flat=F3, eave=E, beam=H['beam'], clock=H['clock'], ground=H['pads'][0][1], tower=H['tower'], stair=H['stair'], steps=[*H['steps'], round(top - y, 2)], tables=H['tables'],
         cols=[*([-15 + .75 + i * 38.1 / 5, -.55, .72, 5] for i in range(6)), *([a, b, .42, 5] for a, b in H['posts']), *([a, b, .62, .8] for a, b in H['tables'])], walls=[[*q, h + y, 1.0] for *q, h in H['walls']])
def holland(f, n, sec, ref, bottom, door):
    """Holland Yates Hall: blue glass wings on each side of a brick spine with stepped gables, over a low bluestone floor. The colonnade and towers in front are in js/holland.js."""
    H = M.HOLLAND; at, box = framed(H['mid'], H['axis']); y = H['y']; c = H['colonnade']; l = math.dist(c['from'], c['to']); u = ((c['to'][0] - c['from'][0]) / l, (c['to'][1] - c['from'][1]) / l); door = (c['from'][0] + u[0] * c['portico'] + u[1] * c['wall'], c['from'][1] + u[1] * c['portico'] - u[0] * c['wall'], -u[1], u[0], y); a, back1 = H['half'], H['deep']; s, t = H['spine'], H['top']; big = lambda g: [clean(q) for q in parts(g) if q.area > 8]
    main = box(-a, a, -back1, 0); spine = box(-s, s, -back1 - .9, .9)
    for k, g in enumerate(sorted(big(f.difference(main.union(spine).buffer(.02))), key=lambda g: -g.area)): emit(g, y, bottom, y + H['low'], H['low'], 'stone' if k != H['brick part'] else 'brick', 'light', 'level', **({'name': n, 'sec': sec, 'door': door} if not k else {'owner': n}))
    for x0, x1 in ((-a, -s), (s, a)): emit(box(x0, x1, -back1, 0), y, bottom, y + t, t / 5, 'blueglass', 'flat', 'level', owner=n)
    q = [at(-s, .9), at(-s, -back1 - .9), at(s, -back1 - .9), at(s, .9)]; q = q if Polygon(q).exterior.is_ccw else [q[1], q[0], q[3], q[2]]
    emit(clean(Polygon(q)), y, bottom, y + t + .8, 9, 'brick', 'cobalt', 'gable', sides=q, owner=n, blank=True)
    for x0, x1 in ((-s - 3.6, -s), (s, s + 3.6)): emit(box(x0, x1, .02, .9), y, bottom, y + H['shoulder'], 9, 'brick', 'light', 'level', owner=n, blank=True)
    emit(orient(Polygon([at(-3.7, .85), at(-2.3, 2.5), at(2.3, 2.5), at(3.7, .85)]), 1.0), y + 5.2, y + 5.2, y + 15.2, 2.5, 'blueglass', 'light', 'level', owner=n, under=True)
    c = H['colonnade']; note(n, H['mid'], H['axis'], y, half=a, deep=back1, spine=s, top=t, shoulder=H['shoulder'], colonnade=c)
deck_shapes = []
def deck(f, n, sec):
    """A parking deck you can walk through: floors, one ramp up the middle, and ways in. js/decks.js draws it, and js/world.js knows its floors."""
    D = M.DECKS[n]; f = orient(clean(f.simplify(1.0)), 1.0); deck_shapes.append(f.buffer(-.1)); taken.append(f); ring = list(f.exterior.coords)[:-1]; m = len(ring); k = max(range(m), key=lambda i: math.dist(ring[i], ring[(i + 1) % m])); a, b = ring[k], ring[(k + 1) % m]; l = math.dist(a, b); u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
    A, B = [x * u[0] + z * u[1] for x, z in ring], [-x * u[1] + z * u[0] for x, z in ring]; ca, cb = (min(A) + max(A)) / 2, (min(B) + max(B)) / 2; c = (ca * u[0] - cb * u[1], ca * u[1] + cb * u[0]); hx, hz = (max(A) - min(A)) / 2, (max(B) - min(B)) / 2
    y0, H, N = D['y'], D['h'], D['n']; low = min(y0, min(height(*q) for q in ring)) - 1.5; ins = []; door = None
    for x, z, w, *lev in D['ins']:
        e = min(range(m), key=lambda i: LineString([ring[i], ring[(i + 1) % m]]).distance(Point(x, z))); p, q = ring[e], ring[(e + 1) % m]; l = math.dist(p, q); t = min(max((x - p[0]) * (q[0] - p[0]) / l + (z - p[1]) * (q[1] - p[1]) / l, w / 2 + .8), l - w / 2 - .8)
        px, pz = p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l; nx, nz = (q[1] - p[1]) / l, -(q[0] - p[0]) / l; gy = height(px + nx * 7, pz + nz * 7); lv = lev[0] if lev else min(max(round((gy - y0) / H), 0), N - 1); y = y0 + lv * H; far = max(8, 3 + abs(gy - y) / .13)
        slope_to([(px + nx * 1.2, pz + nz * 1.2, y - .06), (px + nx * 3.4, pz + nz * 3.4, y - .02), (px + nx * far, pz + nz * far, None)], out=3.0, half=w / 2 + .4); porches.append(['deck', round(px, 2), round(pz, 2), round(nx, 4), round(nz, 4), w, 3.0, round(y, 2), .01, 0, 0])
        ins.append([e, round(t, 2), w, lv]); door = door or (px, pz, nx, nz, y); paved.append(LineString([(px, pz), (px + nx * far, pz + nz * far)]).buffer(w / 2, cap_style='flat')); print(f'  {n}: way in at level {lv}, ground {gy:.1f} for floor {y:.1f}')
    top = y0 + (N - 1) * H; rec = emit(f, y0, low, top + 1.05, H, 'deck', 'flat', 'level', name=n, sec=sec, door=door, blank=True); rec['k'] = {'u': [round(v, 5) for v in u], 'c': [round(v, 2) for v in c], 'y': y0, 'h': H, 'n': N, 'r': round(min(hx - 9.5, 22), 2), 'w': 3.6, 'hx': round(hx, 2), 'hz': round(hz, 2), 'in': ins, 'style': D['style']}
    for x, z, w, d, up, wall, roof, shape in D.get('towers', []):
        g = clean(Polygon([(x + p * u[0] - q * u[1], z + p * u[1] + q * u[0]) for p, q in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))])); emit(g, y0, low, top + up, H, wall, roof, shape, owner=n, blank=wall in ('dark', 'stone')); taken.append(g)
def frame_of(f, face):
    """A hall's own directions, from its outline and the way its front looks. Returns the middle of the front, and the way along it."""
    n0 = M.FACES[face]; u0 = (n0[1], -n0[0]); sx = sz = 0; q = list(orient(f, 1.0).exterior.coords)
    for (ax, az), (bx, bz) in zip(q, q[1:]):
        dx, dz = bx - ax, bz - az; l = math.hypot(dx, dz)
        for c in ((dx, dz), (-dx, -dz), (-dz, dx), (dz, -dx)):
            if l > 3 and (c[0] * u0[0] + c[1] * u0[1]) / l > .9: sx += c[0] * l; sz += c[1] * l
    l = math.hypot(sx, sz); u = (sx / l, sz / l); v = (-u[1], u[0]); A = [x * u[0] + z * u[1] for x, z in q]; m = (min(A) + max(A)) / 2; b = max(x * v[0] + z * v[1] for x, z in q); return (m * u[0] + b * v[0], m * u[1] + b * v[1]), u
def quad(f, n, sec, ref, bottom, door):
    """One hall on the Quad, from its entry in M.QUADS. Walls have no windows here: js/quad.js adds windows, porches, doors and trim."""
    H = M.QUADS[n]; f = clean(f.simplify(.18)); mid, u = frame_of(f, H['face']); at, box = framed(mid, u); v = (-u[1], u[0]); big = lambda g: [clean(q) for q in parts(g) if q.area > 5]; wall, roof = H.get('wall', 'stone'), H.get('roof', 'tile')
    if n in M.PORCH: y = ref; f, door = porch(n, f, ref, ref + 11.7, bottom, 3.9)
    elif 'y' in H: y = H['y']
    else: F0 = H['fronts'][0]; y = round(height(*at(F0['a'], F0['b'] + F0['d'] + 1.2)) + H['base'], 2)
    top = y + (H.get('top') or H['floors'] * H['lh'] + .3); fronts1, walls = [], [[a0, b0, a1, b1, round(y + low1, 2), h1] for a0, b0, a1, b1, low1, h1 in H.get('rails', [])]; cols = [list(q) for q in H.get('posts', [])]
    for (a0, a1, b0, b1), h, out in H.get('flats', []): level(box(a0, a1, b0, b1), y + h, out)
    for a, b, na, nb, w, d, run, r, h in H.get('stairs', []): porches.append(['back', *(round(c, 2) for c in at(a, b)), round(u[0] * na + v[0] * nb, 4), round(u[1] * na + v[1] * nb, 4), w, d, round(y + h, 2), run, r, 0])      # steps at the back, drawn by js/quad.js
    pg = lambda p: clean(Polygon(p['world'])) if p.get('world') else clean(Polygon([at(*q) for q in p['poly']])) if p.get('poly') else box(*p['at'])
    for F in H['fronts']:
        if F.get('flat'): fronts1.append({**F, 'r': 0, 'flights': [], 'end': F['b'] + 1}); door = door if len(fronts1) > 1 else (*at(F['a'], F['b']), *v, y); continue
        a, b, d, k = F['a'], F['b'], F['d'], F['k']; sa = F.get('sa', a); w = F.get('w') or F['a1'] - F['a0']; out = b + d; sw = F['sw']; half0 = w / 2 + .4; flights = []; have = lambda s: height(*at(sa, s))
        r = max(1, round((y - have(out + 1.5)) / .155)); r = max(1, round((y - have(out + r * .36 + .3)) / .155)); r = max(1, round((y - have(out + r * .36 + (1.6 if r > 11 else 0) + .3)) / .155)); foot = y - r * .155; end = out + r * .36 + (1.6 if r > 11 else 0)
        level(box(a - w / 2, a + w / 2, b, end + .5), foot, 2.6); q = lambda s, w1, d1, y1, run, r1: porches.append(['quad', *(round(c, 2) for c in at(sa if r1 else a, s)), round(v[0], 4), round(v[1], 4), round(w1, 2), round(d1, 2), round(y1, 2), round(run, 2), r1, 0])
        if k == 'gallery':      # the porch runs the whole length of the front, and passes before the stone bay in the middle
            for x0, x1, deep in ((F['a0'], a - F['bay'], F['deep']), (a - F['bay'], a + F['bay'], F['set']), (a + F['bay'], F['a1'], F['deep'])): carve(box(x0, x1, b - deep, b), y - .3); porches.append(['quad', *(round(c, 2) for c in at((x0 + x1) / 2, b - deep)), round(v[0], 4), round(v[1], 4), round(x1 - x0, 2), deep, y, .01, 0, 0])
            for x0, x1 in ((F['a0'], a - half0), (a + half0, F['a1'])): beds.append([at(x0, b + .1), at(x1, b + .1), at(x1, b + 1.9), at(x0, b + 1.9)])
        if d: q(b, w, d, y, .01, 0)
        s, y1, left = out, y, r
        for m in ([r] if r <= 11 else [r // 2, r - r // 2]):
            q(s, sw, .01, y1, m * .36, m); flights.append([round(s, 2), round(y1 - y, 3), m]); y0 = y1 - m * .155
            for e in (-1, 1): walls.append([sa + e * (sw / 2 + .25), s, sa + e * (sw / 2 + .25), s + m * .36, round(y0, 2), round(y1 - y0 + .45, 2)])
            s += m * .36; y1 = y0; left -= m
            if left: q(s, sw, 1.6, y1, .01, 0); s += 1.6
        half = w / 2
        if k == 'arcade':
            step = w / F['n']; cols += [[F['a0'] + step * i, out - .55, .5, 5 + r * .2] for i in range(F['n'] + 1)]; walls += [[x, b, x, out - .9, y, 1.1] for x in (F['a0'] + .2, F['a1'] - .2)]
        elif k == 'stone': cols += [[a + e * (half - .5), out - .5, .55, 6] for e in (-1, 1)]; walls += [[a + e * (half - .4), b, a + e * (half - .4), out, y, 1.1] for e in (-1, 1)]
        elif k == 'pergola': cols += [[a + (i / 3 - .5) * (w - 1.0), q, .32, 7] for i in range(4) for q in (out - .5, b + .9) if q > b + 2 or i in (0, 3)]
        elif k == 'portal': cols += [[a + e * (half - .35), out - .35, .4, 5] for e in (-1, 1)]
        elif k == 'temple': cols += [[a + (i / 3 - .5) * (w - 1.7), out - .8, .55, 13] for i in range(4)]
        elif k == 'columns': cols += [[a + (i / (F['n'] - 1) - .5) * (w - .7), out - .4, .26, 5] for i in range(F['n'])]
        elif k == 'gallery':
            # White columns in pairs, with a third behind at each corner, and an iron rail between the pairs.
            post, rail = [], []; c0 = half - .35
            for e in (-1, 1): post += [[a + e * c0, out - .4], [a + e * (c0 - .62), out - .4], [a + e * c0, out - 1.02]]; rail += [[a + e * c0, out - 1.02, a + e * c0, b - .4], [a + e * (c0 - .62), out - .4, a + e * (sw / 2 + .1), out - .4]]
            for e, far in ((-1, F['a0'] + .3), (1, F['a1'] - .3)):
                near = a + e * (half + .1); m = max(2, round(abs(far - near) / 4.3)); last = near
                for i in range(1, m + 1): c = near + (far - near) * i / m - (e * .31 if i == m else 0); post += [[c - .31, b - .4], [c + .31, b - .4]]; rail.append([last, b - .4, c - e * .31, b - .4]); last = c + e * .31
                post += [[far, b - 1.02]]; rail.append([far, b - 1.02, far, b - F['deep']])
            F = {**F, 'pillars': [[round(c, 2) for c in q] for q in post], 'irons': [[round(c, 2) for c in q] for q in rail] if F.get('iron') else []}; cols += [[*q, .22, 5] for q in post]; walls += [[*q, y, 1.0] for q in F['irons']]
        fronts1.append({**F, 'w': round(w, 2), 'r': r, 'flights': flights, 'end': round(end, 2)}); paved.append(box(a - sw / 2 - .4, a + sw / 2 + .4, out, end + 1.4))
        if F is H['fronts'][0] or len(fronts1) == 1: door = (*at(a, b - F.get('set', 0)), *v, y)
    if H.get('only'): body = Polygon()
    else:
        body = f
        for g in H.get('grow', []): body = body.union(box(*g).buffer(.02))
        for g in H.get('void', []): body = body.difference(Polygon([at(*q) for q in g]) if isinstance(g, list) else box(*g))
        for F in H['fronts']:
            if F['k'] == 'arcade': body = body.difference(box(F['a0'] - .3, F['a1'] + .3, F['b'], 3))
            if F['k'] == 'gallery': body = body.difference(box(F['a0'] - 1, F['a1'] + 1, F['b'] - F['deep'], 3))
    cut = clean(Polygon(H['cut'])) if 'cut' in H else None; body = body.difference(cut) if cut else body
    bits = []
    for p in H.get('parts', []): bits += [(g, p) for g in big(body.intersection(pg(p)))]; body = body.difference(pg(p).buffer(.02))
    low = min(height(*q) for q in f.exterior.coords) - 1.4; named = False
    def tag(plain=0): nonlocal named; first = not named and not H.get('nameless'); named = True; return {'name': n, 'sec': sec, 'door': door} if first else {'owner': n}
    for g in sorted(big(body), key=lambda g: -g.area): emit(g, y, low, top, H['lh'], wall, roof, 'level' if H.get('level') or roof in ('light', 'slate') else 'hip', blank=True, cap=H.get('cap'), pitch=H.get('pitch'), **tag())
    if n in M.HAS_BAY: x0 = H['fronts'][0]; emit(box(x0['a'] - x0['bay'], x0['a'] + x0['bay'], -8, -x0['set']), y, low, top + 1.35, H['lh'], wall, roof, 'hip', blank=True, **tag())
    for g, p in bits + [(q, p) for p in H.get('add', []) for q in ([pg(p)] if not cut or p.get('plain') else big(pg(p).difference(cut)))]:
        t = y + p['top'] if p['top'] else top; sides = None; under = 'foot' in p
        if p['shape'] == 'gable':
            a0, a1, b0, b1 = p['at']; c = [(a0, b0), (a1, b0), (a1, b1), (a0, b1)] if a1 - a0 >= b1 - b0 and not p.get('turn') else [(a0, b1), (a0, b0), (a1, b0), (a1, b1)]; sides = [at(*q) for q in c]; sides = sides if Polygon(sides).exterior.is_ccw else [sides[1], sides[0], sides[3], sides[2]]
        rec = emit(g, y, y + p['foot'] if under else low, t, H['lh'], p['wall'], p['roof'], p['shape'], sides=sides, blank=True, under=under, cap=p['cap'], pitch=p.get('pitch') or H.get('pitch'), **tag())
        if p.get('plain'): rec['q'] = 2
        if p.get('tint'): rec['tint'] = p['tint']
    if 'round' in H: x, z, r, h = H['round']; emit(orient(Polygon([at(x + r * math.cos(k * math.pi / 4 + .39), z + r * math.sin(k * math.pi / 4 + .39)) for k in range(8)]), 1.0), y, low, y + h, 9, 'panel', 'white', 'hip', blank=True, owner=n)['q'] = 2
    for q in H.get('paved', []): apron(box(*q))
    if n == M.HOUSE: paved.append(box(3.4, 6.6, -9.4, 13)); areas.append(('plaza', list(paved[-1].exterior.coords)))
    note(n, mid, u, y, face=H['face'], floors=H['floors'], lh=H['lh'], top=round(top - y, 2), fronts=fronts1, cols=[[round(c, 2) for c in q] for q in cols], walls=[[round(c, 2) for c in q] for q in walls], **{k: H[k] for k in ('dome', 'cap') if k in H})
def door_on(a, c, t, y): l = math.dist(a, c); return (a[0] + (c[0] - a[0]) * t / l, a[1] + (c[1] - a[1]) * t / l, (c[1] - a[1]) / l, -(c[0] - a[0]) / l, y)      # a door t metres along a wall
def low_of(f): return min(height(*q) for q in f.exterior.coords) - 1.4
def showker(f, n, sec, ref, bottom, door):
    """Showker Hall: a tall brick cross, a three-storey block, and low floors between them."""
    H = M.SHOWKER; at, box = framed(H['mid'], H['axis']); y = H['y']; low = low_of(f); a, b = H['door']; door = (*at(a, b), *H['axis'], y)
    level(box(a, a + 12, b - 8, b + 7), y - .03, 5); pave(box(a, a + 14, b - 7.5, b + 6.5)); pave(LineString([at(a + 12, b), at(a + 26, b + 1)]).buffer(2.6, cap_style='flat'))
    for k, (pts, up, style) in enumerate(H['blocks']): emit(clean(Polygon([at(*q) for q in pts])), y, low, y + up, 4, 'brick', 'white', 'level', blank=True, **({'name': n, 'sec': sec, 'door': door} if not k else {'owner': n}))['style'] = style
def apron(g, kind='apron'): paved.append(g); areas.append((kind, list(g.exterior.coords)))      # a walk or gravel laid over a parking lot
def pave(g): paved.append(g); areas.append(('plaza', list(g.exterior.coords)))
for _q in M.PAVED['dock']: apron(Polygon(_q), 'drive')
for _q in M.PAVED['park']: apron(Polygon(_q), 'parking')
for _q in M.PAVED['plaza']: pave(Polygon(_q))
def jmu_letters():
    H = M.LETTERS; (x, z), t = H['mid'], H['turn']; at = lambda a, b: (x + math.cos(t) * a + math.sin(t) * b, z - math.sin(t) * a + math.cos(t) * b); a0, a1, b0, b1 = H['slab']
    slab = Polygon([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]); level(slab, height(x, z) + .03, 4); pave(slab); pave(Polygon([at(*q) for q in H['walk']]))
jmu_letters()
beds += [list(_q) for _q in M.PAVED['beds']]
def tower_hall(f, n, sec, ref, bottom, door):
    """Eagle and Shorts: brick piers with strips of windows between them. The way in is at an inside corner."""
    H = M.TOWERS[n]; f = orient(clean(f), 1.0); q = list(f.exterior.coords)[:-1]; m = len(q); turn = lambda i: (q[i][0] - q[i - 1][0]) * (q[(i + 1) % m][1] - q[i][1]) - (q[i][1] - q[i - 1][1]) * (q[(i + 1) % m][0] - q[i][0]); inner = [i for i in range(m) if turn(i) < 0]
    i = min(inner, key=lambda i: math.dist(q[i], H['door'])); door = door_on(q[i], q[(i + 1) % m], 2.1, 0); y = round(height(door[0] + door[2] * 2, door[1] + door[3] * 2) + .05, 2); door = (*door[:4], y); pave(LineString([door[:2], (door[0] + door[2] * 6, door[1] + door[3] * 6)]).buffer(2, cap_style='flat'))
    emit(f, y, low_of(f), y + H['floors'] * H['lh'] + .6, H['lh'], 'brick', 'white', 'level', name=n, sec=sec, door=door, blank=True)['style'] = 'piers'; emit(clean(f.centroid.buffer(3.4, quad_segs=1)), y, y + H['floors'] * H['lh'], y + H['floors'] * H['lh'] + 3.4, 9, 'limestone', 'white', 'level', owner=n)['q'] = 2
def massanutten(f, n, sec, ref, bottom, door):
    """Massanutten Hall: two storeys of brick and pale panels, a lower wing down the slope, and two taller brick blocks with great windows."""
    H = M.MASSANUTTEN; at, box = framed(H['mid'], H['axis']); y = H['y']; low = low_of(f); nx, nz = -H['axis'][1], H['axis'][0]; door = (*at(*H['door']), nx, nz, y); a0, a1, b0, b1 = H['step']
    level(box(a0, a1 - 1, b0 - 1, b1 - 1.7), y - .05, 1.2); pave(box(a0, a1, b0, b1)); pave(LineString([at(a0 + 1, (b0 + b1) / 2), at(a0 - 6, (b0 + b1) / 2 + .8)]).buffer(1.6, cap_style='flat')); big = unary_union([box(*b[:4]) for b in H['blocks'][2:]])
    for k, (p, q, r, s, up, style) in enumerate(H['blocks']): g = box(p, q, r, s); emit(clean(g.difference(big.buffer(.02)) if k < 2 else g), y, low, y + up, 4.2, 'brick', 'flat', 'level', blank=True, **({'name': n, 'sec': sec, 'door': door} if not k else {'owner': n}))['style'] = style
    areas.append(('parking', list(box(53.4, 60.5, -15, -3).exterior.coords))); apron(box(51.6, 53.4, -26, .5)); apron(box(60.5, 62.2, -15, 1)); apron(box(53.4, 61.5, -25.5, -15), 'gravel')      # behind the back door: a walk, two parking spaces and a patch of gravel
    note(n, H['mid'], H['axis'], y, wells=[[*(round(v, 2) for v in at(a, b)), w, d, h] for a, b, w, d, h in H['wells']], step=list(H['step']), side=[round(v, 2) for v in (*at(*H['side']), -H['axis'][0], -H['axis'][1])], run=list(H['axis']))
def low_shingled(H, n, sec, f):
    """JMAC 2 and JMAC 4: one brick storey under a tall shingled edge. js/facades.js adds the roof, the white panels and the ramps."""
    at, box = framed(H['mid'], H['axis']); h, d = H['half'], H['deep']; y = round(max(height(*at(a, 1)) for a in (-h, 0, h)) + .12, 2); nx, nz = -H['axis'][1], H['axis'][0]; b0, b1 = H['walk']
    emit(box(-h, h, -d, 0), y, low_of(f), y + 2.4, 9, 'brick', 'flat', 'level', name=n, sec=sec, door=(*at(H['door'], 0), nx, nz, y), blank=True).update(style='low', q=1)
    apron(box(-h, h + 3.2, b0, b1)); apron(box(h + .05, h + 3.2, -d - 1, b0 + .1)); beds.append([at(-h, 0), at(h, 0), at(h, b0 - .1), at(-h, b0 - .1)]); note(n, H['mid'], H['axis'], y, run=list(H['axis']), half=h, deep=d, way=H['door'])
def jmac4(f, n, sec, ref, bottom, door): low_shingled(M.JMAC4, n, sec, f)
def jmac2(f, n, sec, ref, bottom, door): low_shingled(M.JMAC2, n, sec, f)
def jmac5(f, n, sec, ref, bottom, door):
    """JMAC 5: one brick storey under a low gable that faces the street, with a glass corner."""
    H = M.JMAC5; at, box = framed(H['mid'], H['axis']); h, d = H['half'], H['deep']; nx, nz = -H['axis'][1], H['axis'][0]; y = round(height(*at(h, 2)) + .1, 2); c = [at(-h, 0), at(-h, -d), at(h, -d), at(h, 0)]; c = c if Polygon(c).exterior.is_ccw else [c[1], c[0], c[3], c[2]]
    emit(clean(Polygon(c)), y, low_of(f), y + 2.75, 9, 'brick', 'slate', 'gable', sides=c, pitch=.24, blank=True, name=n, sec=sec, door=(*at(h - 1.4, 0), nx, nz, y)).update(style='low', q=1); pave(LineString([at(h - 1.4, 0), at(h - .4, 5)]).buffer(1.3, cap_style='flat')); note(n, H['mid'], H['axis'], y, run=list(H['axis']), half=h, deep=d)
def taaza(f, n, sec, ref, bottom, door):
    """Taaza 2.0: a long low brick front with a round drum near each end."""
    H = M.TAAZA; at, box = framed(H['mid'], H['axis']); nx, nz = -H['axis'][1], H['axis'][0]; y = round(height(*at(0, 2)) + .1, 2); low = low_of(f); door = (*at(-1.5, 0), nx, nz, y)
    emit(clean(f), y, low, y + 3.5, 9, 'brick', 'flat', 'level', name=n, sec=sec, door=door, blank=True).update(style='front', q=1); note(n, H['mid'], H['axis'], y, run=list(H['axis']), drums=[list(q) for q in H['drums']])
    for a, b, r, up, k in H['drums']: emit(clean(Point(at(a, b)).buffer(r, 6)), y, low, y + up - .7, 9, 'brick', 'flat', 'level', owner=n, blank=True).update(style=k, q=1)
    areas.append(('parking', list(box(-13, 3, 1.4, 11).exterior.coords))); apron(box(-12, 12.6, 0, 1.5))
def home(f, n, sec, ref, bottom, door):
    """A house on South Main Street, in one or two blocks. js/westside.js draws the rest."""
    H = M.HOMES[n]; at0, _ = framed(H['at'], H['axis']); ux, uz = H['axis']; q = [((x - H['at'][0]) * ux + (z - H['at'][1]) * uz, -(x - H['at'][0]) * uz + (z - H['at'][1]) * ux) for x, z in list(f.exterior.coords)[:-1]]; a0, a1, b1 = min(c[0] for c in q), max(c[0] for c in q), max(c[1] for c in q); b0 = min(c[1] for c in q)
    mid = at0((a0 + a1) / 2, b1); at, box = framed(mid, H['axis']); half = (a1 - a0) / 2; nx, nz = -uz, ux; y = round(max(height(*at(0, 2)), height(*at(half * .8, 1)) - .3) + (1.15 if H['like'] == 'foursquare' else .35), 2); low = low_of(f); m0, m1 = -half + H['main'][0], min(half, -half + H['main'][1]); deep = min(H['deep'], b1 - b0); tag = {'owner': n} if H.get('private') else {'name': n, 'sec': sec}
    dr = (*at((m0 + m1) / 2, 0), nx, nz, y); ring = lambda a, b, c, d: (lambda p: p if Polygon(p).exterior.is_ccw else [p[1], p[0], p[3], p[2]])([at(a, c), at(b, c), at(b, d), at(a, d)])
    if H['like'] == 'foursquare':
        emit(box(-half, half, -deep, 0), y, low, y + H['eave'], 9, 'brick', 'slate', 'hip', pitch=.3, blank=True, door=(*at(-half + 4.6, 0), nx, nz, y), **tag).update(q=1); emit(box(-half + .8, -half + 9.6, -9.6, -1.4), y, y + H['eave'] - .5, y + 6.7, 9, 'white', 'light', 'hip', pitch=.55, owner=n, under=True, blank=True).update(q=1, style='upper')
    else:
        emit(clean(Polygon(ring(m0, m1, -deep, 0))), y, low, y + H['eave'], 9, 'brick', 'slate' if H['like'] == 'cape' else 'light', 'gable', sides=ring(m0, m1, -deep, 0), pitch=H['pitch'], blank=True, **({**tag, 'door': dr} if 'name' in tag else tag)).update(q=1, style='main')
        for s0, s1 in ((-half, m0), (m1, half)):
            if s1 - s0 > 1.5: emit(box(s0, s1 + .0, -min(deep, 6.6), -1.2), y, low, y + 2.4, 9, 'brick', 'slate', 'hip', pitch=.6, owner=n, blank=True).update(q=1, style='side')
        if b1 - b0 > deep + 2: emit(box(m0 + 1.5, m1 - 1.5, b0 - b1, -deep + .1), y, low, y + 3, 9, 'brick', 'slate', 'hip', pitch=.4, owner=n, blank=True).update(q=1, style='rear')
    note(n, mid, H['axis'], y, run=list(H['axis']), half=round(half, 2), main=[round(m0, 2), round(m1, 2)], deep=round(deep, 2), like=H['like'], eave=H['eave'], pitch=H['pitch']); dx = -half + 4.6 if H['like'] == 'foursquare' else (m0 + m1) / 2; pave(LineString([at(dx, 0), at(dx, 9)]).buffer(.75, cap_style='flat'))
STREETS = []
def clear_of_streets(t):      # a yard tree that would stand in a street is left out
    if not STREETS: named = [r for r in roads if r.get('n') and r['k'] not in ('walk', 'steps', 'trail') and len(r['p']) > 1]; lines = [LineString(r['p']) for r in named]; STREETS.extend((STRtree(lines), lines, [r['w'] / 2 + 1.4 for r in named]))
    p = Point(t[:2]); return all(STREETS[1][i].distance(p) > STREETS[2][i] for i in STREETS[0].query(p.buffer(9)))
curb_shapes = [LineString(r['p']).buffer(r['w'] / 2 + .35) for r in roads if r['k'] in ('street', 'freeway')]; curb_idx = STRtree(curb_shapes)
def curbs(p): return unary_union([curb_shapes[j] for j in curb_idx.query(Point(p).buffer(70))])      # the streets near a house, out to the back of the curb
def avenue_house(f, n, sec, ref, bottom, door):
    """A private house, from the tables in tools/avenue.py and tools/hoods.py. js/houses.js draws what goes on it."""
    H = HOUSES[n]; ux, uz = H['axis']; nx, nz = -uz, ux; at0, _ = framed(H['at'], H['axis'])
    if 'size' in H: mid, (wide, deep) = H['at'], H['size']
    else: q = [((x - H['at'][0]) * ux + (z - H['at'][1]) * uz, -(x - H['at'][0]) * uz + (z - H['at'][1]) * ux) for x, z in list(f.exterior.coords)[:-1]]; a0, a1, b0, b1 = min(c[0] for c in q), max(c[0] for c in q), min(c[1] for c in q), max(c[1] for c in q); mid, wide, deep = at0((a0 + a1) / 2, b1), a1 - a0, b1 - b0
    at, box = framed(mid, H['axis']); y = round(max(height(*at(a, 1.2)) for a in (-wide * .4, 0, wide * .4)) + H['rise'], 2); up = H.get('floor', 0)
    low = min(height(*at(a, b)) for a in (-wide / 2, 0, wide / 2) for b in (-deep, -deep / 2, 0)) - 1.2; ring = lambda a, b, c, d, r: (lambda p: p if Polygon(p).exterior.is_ccw else [p[1], p[0], p[3], p[2]])([at(a, c), at(b, c), at(b, d), at(a, d)] if r != 'b' else [at(a, c), at(a, d), at(b, d), at(b, c)])
    def block(p, over):
        a, b, c, d, eave, pitch, ridge, wall, tint, roof = p[:10]; sides = ring(a, b, c, d, ridge); foot = p[10] if len(p) > 10 else eave - .24
        emit(clean(Polygon(sides)), y + (foot if over else 0), y + foot if over else low, y + eave, 9, wall, 'light' if roof in (AV.SILVER, '#b3b8bc') else 'slate', 'hip' if ridge == 'hip' else 'gable', owner=n, under=over, blank=True, sides=None if ridge == 'hip' else sides, pitch=pitch).update(q=1, tint=tint, rtint=roof)
    for p in H['parts']: block(p, False)
    for p in H.get('roofs', []): block(p, True)
    for a, b, c, d in H.get('floors', []): porches.append(['home', *(round(v, 2) for v in at((a + b) / 2, c)), round(nx, 4), round(nz, 4), round(b - a, 2), round(d - c, 2), round(y + up, 2), .01, 0, 0])
    steps = []
    M.TREES += [t for t in ((*at(a, b), k, s) for a, b, k, s in H.get('trees', [])) if clear_of_streets(t)]
    for a, b, w in H.get('steps', []):
        r = max(1, round((y + up - height(*at(a, b + (1 if not up else 5)))) / .155)); run = round(r * .3, 2); steps.append([a, b, w, r, run]); porches.append(['home', *(round(v, 2) for v in at(a, b)), round(nx, 4), round(nz, 4), w, .01, round(y + up, 2), run, r, 0])
    street = min((LineString(r['p']) for r in roads if r.get('n') == H.get('street', 'Monument Avenue')), key=lambda l: l.distance(Point(mid))); reach = street.distance(Point(mid)) - 4.2
    for i, (a, b) in enumerate(H.get('walk', [])): b = max(b, steps[i][1] + steps[i][4] - .2) if i < len(steps) and 'link' not in H else b; g = box(a - .65, a + .65, b, reach + 4).difference(curbs(mid)); apron(min(parts(g), key=lambda q: q.distance(Point(mid))))
    if 'link' in H: apron(box(*H['link']))
    if 'drive' in H: a, b, c, k = H['drive']; g = box(a, b, c, reach + 5).difference(curbs(mid)); g = [q for q in parts(g) if q.area > 1]; apron(min(g, key=lambda q: q.distance(Point(mid))), k) if g else None
    note(n, mid, H['axis'], y, run=list(H['axis']), house=1, wide=round(wide, 2), deep=round(deep, 2), reach=round(reach, 2), parts=[list(p) for p in H['parts']], roofs=[list(p) for p in H.get('roofs', [])], floors=[list(p) for p in H.get('floors', [])], steps=steps, up=up, **({'look': H['look']} if 'look' in H else {}))
def studio(f, n, sec, ref, bottom, door):
    """The Studio Center: a tall plain brick hall with one low storey on the street."""
    H = M.STUDIO; at, box = framed(H['mid'], H['axis']); h, d, k = H['half'], H['deep'], H['annex']; nx, nz = -H['axis'][1], H['axis'][0]; y = round(height(*at(0, 2)) + .5, 2); low = low_of(f); c = [at(-h, -d), at(-h, -k), at(h, -k), at(h, -d)]; c = c if Polygon(c).exterior.is_ccw else [c[1], c[0], c[3], c[2]]
    emit(box(-h, h, -k, 0), y, low, y + 3.0, 9, 'brick', 'flat', 'level', name=n, sec=sec, door=(*at(-6.5, 0), nx, nz, y), blank=True).update(style='annex', q=1); emit(clean(Polygon(c)), y, low, y + 7.6, 9, 'brick', 'slate', 'gable', sides=c, pitch=.16, owner=n, blank=True).update(style='hall', q=1); note(n, H['mid'], H['axis'], y, run=list(H['axis']), half=h, deep=d, annex=k)
def whitesel(f, n, sec, ref, bottom, door):
    """The Artworks Gallery: a two-storey brick warehouse on the corner, with a low stucco wing behind."""
    H = M.WHITESEL; at, box = framed(H['mid'], H['axis']); h, d = H['half'], H['deep']; nx, nz = -H['axis'][1], H['axis'][0]; y = round(height(*at(0, 2)) + .12, 2); low = low_of(f); big = box(-h, h, -d, 0); e = box(-h, -h + 6.5, -d, -d + 6.2)
    emit(clean(big.difference(box(-h - 1, -h + 6.5, -d - 1, -d + 6.2))), y, low, y + 7.0, 9, 'brick', 'flat', 'level', name=n, sec=sec, door=(*at(-.4, 0), nx, nz, y), blank=True).update(style='hall', q=1); emit(e, y, low, y + 8.6, 9, 'brick', 'flat', 'level', owner=n, blank=True).update(style='tower', q=1)
    for g in parts(f.intersection(box(-30, 30, -90, -d - .03))):
        if g.area > 9: emit(clean(g), y, low, y + 3.3, 9, 'pale', 'light', 'level', owner=n, blank=True).update(style='low', q=1)
    note(n, H['mid'], H['axis'], y, run=list(H['axis']), half=h, deep=d); apron(box(-h, h, 0, 2.2))
def usb(f, n, sec, ref, bottom, door):
    """University Services: a curved building, with a low brick front round the turning circle and tall pale walls behind."""
    H = M.USB; arc = LineString(H['arc']); x, z = H['way']; y = round(height(x, z + 3) + .1, 2); low = low_of(f); f = clean(f); front = f.intersection(arc.buffer(9.5)); rest = f.difference(front.buffer(.03)); big = lambda g: sorted((clean(q) for q in parts(g) if q.area > 9), key=lambda q: -q.area)
    for k, g in enumerate(big(front)): emit(g, y, low, y + 4.3, 9, 'brick', 'light', 'level', **({'name': n, 'sec': sec, 'door': (x, z, 0, 1, y)} if not k else {'owner': n}), blank=True).update(style='front', q=1)
    for g in big(rest): emit(g, y, low, y + 6.4, 9, 'pale', 'light', 'level', owner=n, blank=True).update(style='rear', q=1)
    note(n, (-733, -735), (1, 0), y, arc=[list(q) for q in H['arc']], way=[x, z])
def sonner(f, n, sec, ref, bottom, door):
    H = M.SONNER; y = H['y']; low = low_of(f); h = [tuple(q) for q in H['hall']]; h = h if Polygon(h).exterior.is_ccw else [h[1], h[0], h[3], h[2]]; hall = clean(Polygon(h)); e = min((((h[i], h[(i + 1) % 4])) for i in range(4)), key=lambda s: -(s[0][0] + s[1][0])); door = door_on(*e, math.dist(*e) / 2, y)
    level(Polygon([(door[0] + door[2] * a - door[3] * b, door[1] + door[3] * a + door[2] * b) for a, b in ((0, -7), (4.6, -7), (4.6, 7), (0, 7))]), y - .03, 3); pave(LineString([door[:2], (door[0] + door[2] * 6.4, door[1] + door[3] * 6.4)]).buffer(5.4, cap_style='flat'))
    M.TREES += [(door[0] + door[2] * 2.4 - door[3] * e, door[1] + door[3] * 2.4 + door[2] * e, 1, .55) for e in (-8.6, 8.6)]      # an evergreen on each side of the doors
    emit(hall, y, low, y + H['eave'], 9, 'stucco', 'bronze', 'gable', sides=h, name=n, sec=sec, door=door, blank=True, pitch=H['pitch']).update(style='gable', q=2)
    for w in H['wings']: g = clean(Polygon(w)).difference(hall.buffer(.05)); emit(clean(g), y, low, y + 4.3, 9, 'umber', 'bronze', 'hip', owner=n, blank=True, pitch=.5, cap=1.5).update(style='wing', q=2)
def lakeview(f, n, sec, ref, bottom, door):
    H = M.LAKEVIEW; y = H['y']; low = low_of(f); big = lambda g: sorted((clean(q) for q in parts(g) if q.area > 6), key=lambda q: -q.area); P = {k: clean(Polygon(H[k])) for k in ('tall', 'tower', 'front', 'porch')}
    rest = f.difference(P['front'].union(P['porch']).buffer(.05)); d = H['door']; front = P['front'].difference(P['porch']); r = list(orient(front, 1.0).exterior.coords); e = min(zip(r, r[1:]), key=lambda s: LineString(s).distance(Point(d)) - (math.dist(*s) > 4) * 1); door = door_on(*e, LineString(e).project(Point(d)), y); level(P['porch'].buffer(2), y - .04, 3); pave(P['porch'].buffer(1.2))
    for k, g in enumerate(big(rest)): emit(g, y, low, y + 2.35, 9, 'brick', 'flat', 'level', **({'name': n, 'sec': sec, 'door': door} if not k else {'owner': n}), blank=True).update(style='base', q=2)
    for g in big(rest.difference(P['tall'].union(P['tower']).buffer(.05))): emit(g, y, y + 3.1, y + 4.9, 9, 'creamrib', 'flat', 'level', owner=n, under=True).update(q=2)
    for g in big(rest.intersection(P['tall'])): emit(g, y, y + 3.1, y + 8.2, 9, 'creamrib', 'flat', 'level', owner=n, under=True).update(q=2)
    emit(P['tower'], y, low, y + 10.4, 9, 'tanrib', 'flat', 'level', owner=n).update(q=2)
    for g in big(front): emit(g, y, low, y + 5.0, 9, 'brick', 'light', 'level', owner=n).update(style='front', q=2)
    emit(P['porch'], y, y + 3.3, y + 5.0, 9, 'brick', 'light', 'level', owner=n, under=True).update(style='lintel', q=2); note(n, (0, 0), (1, 0), y, cols=[[x, z, .3, 4] for x, z in H['posts']], walls=[])
def row_house(f, n, sec, ref, bottom, door):
    """A Tree House or a house on Greek Row: units side by side, each with a steep roof between two brick walls."""
    r = f.minimum_rotated_rectangle; q = list(r.exterior.coords); i = 0 if math.dist(q[0], q[1]) >= math.dist(q[1], q[2]) else 1; ang = math.degrees(math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0])); mid = f.centroid.coords[0]; w = turned(f, ang, mid); F = Polygon(w).buffer(0); low = low_of(f); xs = sorted(x for x, _ in w); cuts = [xs[0]]; back1 = lambda b: [back([c], ang, mid)[0] for c in b]; big = lambda g: [k for k in parts(g) if k.area > 7]
    for x in xs[1:]:
        if x - cuts[-1] > 4.6: cuts.append(x)
    if xs[-1] - cuts[-1] > 2.4: cuts.append(xs[-1])
    else: cuts[-1] = xs[-1]
    more = [cuts[0]]
    for a, b in zip(cuts, cuts[1:]): m = max(1, round((b - a) / 8.2)); more += [a + (b - a) * k / m for k in range(1, m + 1)]
    named = False; tag = lambda: {'owner': n} if named else {'name': n, 'sec': sec, 'door': door}
    for k, (a, b) in enumerate(zip(more, more[1:])):
        for g in big(F.intersection(Polygon([(a, -90), (b, -90), (b, 90), (a, 90)]))):
            z0, z1 = g.bounds[1], g.bounds[3]; box1 = Polygon([(a, z0), (b, z0), (b, z1), (a, z1)])
            if g.area < .8 * box1.area:      # not square: keep the biggest square part, and give the rest a flat roof
                zs = sorted({round(c[1], 1) for c in g.exterior.coords}); z0, z1 = max(((c, d) for c in zs for d in zs if d - c > 3), key=lambda s: (s[1] - s[0]) * (g.intersection(Polygon([(a, s[0]), (b, s[0]), (b, s[1]), (a, s[1])])).area > .93 * (b - a) * (s[1] - s[0])))
                for h in big(g.difference(Polygon([(a - 1, z0), (b + 1, z0), (b + 1, z1), (a - 1, z1)]))): emit(clean(Polygon(back1(list(h.exterior.coords)))), ref, low, ref + 5.4, 2.7, 'brick', 'flat', 'level', owner=n, blank=True).update(style='flat', q=2)
            if z1 - z0 < 3: continue
            c = back1([(a, z0), (b, z0), (b, z1), (a, z1)]); c = c if Polygon(c).exterior.is_ccw else [c[1], c[0], c[3], c[2]]; up = 5.6 + 1.2 * ((k * 2 + len(n)) % 3); emit(clean(Polygon(c)), ref, low, ref + up, 2.8, 'stucco', 'grey', 'gable', sides=c, blank=True, pitch=.62, **tag()).update(style='unit', q=2); named = True
def hartman():
    """Hartman Hall isn't in the map data, so all of it comes from HARTMAN in tools/massing.py."""
    H = M.HARTMAN; n, sec, y = 'Hartman Hall', 'The Lake Area', H['y']; lx, lz = H['lean']; W1 = lambda q, k=1.0: (-480 + (q[0] - 151) * .1762 + lx * k, 30 + q[1] * .1762 + lz * k)
    def smooth(ps, k=1.0, m=4):
        p = [np.array(W1(q, k)) for q in ps]; p = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]; out = []
        for i in range(1, len(p) - 2):
            for t in np.arange(m) / m: a, b, c, d = p[i - 1:i + 3]; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
        return out + [tuple(p[-2])]
    C = {k: smooth(v) for k, v in H['curves'].items()}; core = clean(Polygon(C['NE'] + C['SE'] + C['SW'] + C['NW'])); near = unary_union([Polygon(b['p']) for b in blds if b.get('n') == 'Showker Hall' or b.get('o') == 'Showker Hall']); core = max(parts(core.difference(near.buffer(.4))), key=lambda g: g.area)
    outer = {k: smooth(v, .8) for k, v in H['wings'].items()}; wings = {k: max(parts(clean(Polygon(outer[k] + C[k][::-1])).difference(core.buffer(.02))), key=lambda g: g.area) for k in outer}; everything = unary_union([q.buffer(.05, join_style="mitre") for q in (core, *wings.values())]); everything = everything if isinstance(everything, Polygon) else everything.convex_hull
    line = {k: LineString(v) for k, v in outer.items()}; mid = lambda k, t=.5: (lambda p, q: door_on((p.x, p.y), (q.x, q.y), .05, y))(line[k].interpolate(t, normalized=True), line[k].interpolate(t + .004, normalized=True))
    def out_from(d): return d if not everything.contains(Point(d[0] + d[2], d[1] + d[3])) else (d[0], d[1], -d[2], -d[3], d[4])
    front, west = out_from(mid('SE', .52)), out_from(mid('SW', .5)); west = (*west[:4], H['lake'])
    walk1 = clean(line['SE'].buffer(5.2, cap_style='flat')).difference(everything.buffer(.01)); walk1 = max(parts(walk1), key=lambda g: g.area); level(walk1.buffer(-1).simplify(.5), y - .03, 6); pave(clean(walk1))
    terrace = max(parts(clean(line['SW'].buffer(6, cap_style='flat')).difference(core)), key=lambda g: g.area); level(terrace.simplify(.5), H['lake'] - .03, 7)
    x, z, r = H['plaza']; level(Point(x, z).buffer(r + 2), round(height(x, z), 2), 4); low = min(low_of(everything), H['lake'] - 1.5); taken.append(everything)
    emit(core, y, low, y + H['top'], 4.05, 'cobrick', 'white', 'level', name=n, sec=sec, door=front, blank=True)['style'] = 'core'; used_names[n] = 1; refs[n] = y
    for k, g in wings.items():
        lower = clean(g) if k != 'SW' else max(parts(g.difference(line[k].buffer(2.9))), key=lambda q: q.area); emit(clean(lower), y, low, y + H['base'] - .75, 4.05, 'limestone' if k == 'SE' else 'curtain', 'white', 'level', owner=n).update(style='foot ' + k, q=2)
        emit(clean(g), y, y + H['base'], y + H['wing'], 4.05, 'curtain', 'white', 'level', owner=n, under=True).update(style='glass ' + k, q=2)
    q, rx, rz, t, top = H['drum']; c = W1(q, 1.15); oval = lambda rx, rz: clean(Polygon(M.ring(*c, rx, rz, 44, t))); emit(oval(rx, rz), y, y + H['top'] - 1, y + top, 9, 'zinc', 'white', 'level', owner=n, under=True).update(style='drum', q=2); a, b, h = H['eye']; emit(oval(a, b), y, y + top - .2, y + h, 9, 'curtain', 'white', 'level', owner=n, under=True).update(style='eye', q=2)
    for pts, h in H['link']:
        for g in parts(clean(Polygon(pts)).difference(unary_union([core.buffer(.05), wings['NW'].buffer(.05), near.buffer(.05)]))):
            if g.area > 8: emit(clean(g), y, low, y + h, 4.05, 'curtain', 'white', 'level', owner=n).update(style='link', q=2); taken.append(g)
    # Grounds: a pale terrace round an oval lawn towards the lake, a planted oval by the front door, and a round brick plaza to the north.
    X, Z, a, b = H['lawn']; lawn = Polygon(M.ring(X, Z, a, b, 40)); west1 = clean(Polygon(H['west'])).difference(everything.buffer(.01)).difference(lawn)
    for g in parts(west1.difference(LineString([(X, Z - 40), (X, Z + 60)]).buffer(.01))):
        if g.area > 5: pave(g)
    pave(Polygon(M.ring(*H['plaza'][:2], H['plaza'][2] + .6, H['plaza'][2] + .6, 40))); X, Z, a, b, t = H['garden']; oval1 = M.ring(X, Z, a, b, 32, t); beds.append(oval1); u = [front[0] + front[2] * 4, front[1] + front[3] * 4]
    for p, q1 in (((-382.6, 151.2), (-375.5, 164.5)), ((-418.5, 162.5), (-408.5, 178.5))): pave(LineString([p, q1]).buffer(2, cap_style='flat'))
    cols = [[round(p.x, 2), round(p.y, 2), .34, 7] for p in (line['SW'].buffer(.01).exterior.interpolate(0) and line['SW'].interpolate(d) for d in np.arange(2.2, line['SW'].length, 4.6))]; cols = [[round(q.x, 2), round(q.y, 2), .34, 7] for q in (min((Point(c[0] + dx, c[1] + dz) for dx in (-.7, 0, .7) for dz in (-.7, 0, .7)), key=lambda p: core.distance(p)) for c in cols)]
    X, Z, r = H['plaza']; arc = [(X + (r + .9) * math.cos(a), Z + (r + .9) * math.sin(a)) for a in np.linspace(3.5, 6.0, 15)]; yp = round(height(X, Z), 2)
    note(n, (0, 0), (1, 0), y, cols=cols, walls=[[*map(lambda v: round(v, 2), (*p, *q)), yp, .55] for p, q in zip(arc, arc[1:])], west=[round(v, 3) for v in west], lake=H['lake'], top=H['top'], wing=H['wing'], base=H['base'], plaza=[X, Z, r, yp], garden=list(H['garden']), lawn=list(H['lawn']))
def king(f, n, sec, ref, bottom, door):
    """King Hall: four storeys, with a three-storey wing, an open tower on four legs, a glass lobby and a portico along the front."""
    H = M.KING; at, box = framed(H['mid'], H['axis']); nx, nz = -H['axis'][1], H['axis'][0]; y, h, legs, up, low, back = H['y'], H['half'], H['legs'], H['open'], low_of(f), H['back']; level(Polygon(H['plaza']).buffer(-1), y - .03, 5)
    a0, a1, b, wing = H['wing']; l0, l1, lb, top = H['lobby']; b0, b1 = H['beam']; c0, c1 = H['cols']; body = clean(sorted(parts(f.difference(box(-60, 60, back, 30))), key=lambda g: -g.area)[0])
    lobby = clean(sorted(parts(box(l0, l1, -30, lb).difference(body.buffer(.02))), key=lambda g: -g.area)[0]); side = [*door[:4], round(height(door[0] + door[2] * 2, door[1] + door[3] * 2) + .05, 2)]
    put = lambda g, y0, y1, style, **k: emit(clean(g), y, y0, y1, 5, 'tan', 'flat', 'level', blank=True, **{'owner': n, **k}).update(style=style)
    emit(body, y, low, y + 17, 4.25, 'tan', 'flat', 'level', name=n, sec=sec, door=(*at(0, lb + 1.7), nx, nz, y)); put(box(a0, a1, back + .02, b), low, y + wing, 'wing'); put(lobby, low, y + top, 'lobby')
    put(box(c0 - .9, c1 - .1, b1, b0), y + up, y + top, 'beam', under=True); put(box(c1 - .1, -h, lb, b0), y + up, y + top, 'beam', under=True); put(box(h, a0, lb, b0), y + up, y + top, 'beam', under=True); put(box(-h, h, lb, -2 * h), y + up, y + top, 'beam', under=True)
    for a in (c0, c1 - 1): put(box(a - .9, a + .9, b1, b0), y - 1.5, y + up, 'column')
    for s, t in ((-1, 0), (1, 0), (-1, 1), (1, 1)): put(box(*sorted((s * h, s * (h - 1.35))), *sorted((-t * 2 * h, -t * 2 * h + (1.35 if t else -1.35)))), y - 1.5, y + legs, 'leg')
    put(box(-h, h, -2 * h, 0), y + legs, y + H['tower'], 'tower', under=True); king_late.update(blocks=[body, clean(box(a0, a1, back, b)), lobby], old=f, ghost=drawn([(431, -10), (438, -10), (438, -3), (431, -3)], 24), bed=clean(box(a0 + 1.2, a1 + .4, b, b + 2.6)))
    taken.append(king_late['ghost']); note(n, H['mid'], H['axis'], y, run=list(H['axis']), half=h, legs=legs, tower=H['tower'], lobby=list(H['lobby']), wing=list(H['wing']), side=[round(v, 2) for v in side], edge=H['edge'], seat=H['seat'])
king_late = {}
lib_ghosts = []
def library(f, n, sec, ref, bottom, door):
    """Carrier Library: the hall of 1939, and the wings that opened around and behind it in 2026. js/carrier.js draws their walls."""
    H = M.LIBRARY; lib_ghosts.append(f); quad(clean(Polygon(H['old'])), n, sec, ref, bottom, door); y = next(b['g'] for b in blds if b.get('n') == n); at, box = framed(H['mid'], H['axis']); r = H['r']; P = lambda q: [M.lib(*c) for c in q]
    low = min(height(*M.lib(s, t)) for s in range(34, 95, 6) for t in range(0, 89, 8)) - 2; put = lambda g, top, wall, roof, shape='level', **k: emit(clean(g), y, low, y + top, 4.5, wall, roof, shape, owner=n, blank=True, **k).update(q=2); T = H['tops']
    curve = [at(r * math.sin(a), r * math.cos(a)) for a in np.linspace(*H['arc'], 25)]; drum = Polygon(curve + P([(86, 27.3), (86, 30), (60.6, 30)]))
    put(drum, T['core'], 'cream', 'light'); put(Polygon(P(H['core'])), T['core'], 'cream', 'light'); put(Polygon(P(H['link'])), T['link'], 'cream', 'light'); [put(Polygon(P(q)), T['tower'], 'stone', 'light') for q in H['towers']]; put(Polygon(P(H['jones'])), T['jones'], 'stone', 'tile', 'hip', cap=9.5)
    lib_ghosts.append(unary_union([Polygon(P(q)).buffer(.05) for q in (H['core'], H['link'], *H['towers'], H['jones'])] + [drum.buffer(.05)]))
HALLS = {**{n: quad for n in M.QUADS}, 'Carrier Library': library, 'Warren Hall': warren, 'Taylor Hall': taylor, 'D-Hall': dhall, 'Holland Yates Hall': holland, 'Showker Hall': showker, 'Sonner Admissions Hall': sonner, 'Lakeview Hall': lakeview, 'Massanutten Hall': massanutten, 'King Hall': king, 'JMAC 4': jmac4, 'JMAC 2': jmac2, 'JMAC 5': jmac5, 'Taaza 2.0': taaza, 'Studio Center': studio, 'Artworks Gallery': whitesel, 'University Services Building': usb, **{n: home for n in M.HOMES}, **{n: tower_hall for n in M.TOWERS}, **{n: row_house for n in M.ROW_HOUSES}}
HALLS.update({n: avenue_house for n in HOUSES})
small = [(Point(x, z), *rest) for x, z, *rest in M.SMALL]
urec_front = {}
def urec(f, n, sec, back_ref):
    """The recreation center: a low front with a tall glass bay over the doors, and the big gyms behind it. a runs along the front, b comes out towards the visitor."""
    U = M.UREC; (cx, cz), (ux, uz) = U['mid'], U['axis']; nx, nz = uz, -ux; at = lambda a, b: (cx + ux * a + nx * b, cz + uz * a + nz * b); box = lambda a0, a1, b0, b1: Polygon([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)])
    y = round(height(*at(0, 9)) + U['risers'] * .155, 2); low = min(height(*q) for q in f.exterior.coords) - 1.2; big = lambda g, k=6: [clean(q) for q in parts(g) if q.area > k]
    front = f.intersection(box(-90, 90, U['depth'], 5)); rear = f.difference(front.buffer(.02)); bay = box(-7.05, 7.05, -11, .05); recess = box(-U['recess'][0], U['recess'][0], U['recess'][1], 1)
    for k, g in enumerate(sorted(big(front.difference(recess).difference(box(-8, 8, -5.9, 1))), key=lambda g: -g.area)): emit(g, y, low, y + U['eave'], 4.1, 'tan', 'brown', 'level', **({'name': n, 'sec': sec, 'door': (*at(0, U['recess'][1]), nx, nz, y)} if not k else {'owner': n}))
    for g in big(front.intersection(box(-7.02, 7.02, -5.9, 1)).difference(recess)): emit(g, y, low, y + U['frieze'], 4.4, 'tan', 'flat', 'level', owner=n)
    emit(clean(bay), y + U['frieze'], y + U['frieze'], y + U['bay'], (U['bay'] - U['frieze']) / 2, 'glass', 'brown', 'level', owner=n, under=True)
    emit(clean(bay.buffer(1.35, join_style='mitre')), y + U['bay'], y + U['bay'], y + U['bay'] + .4, 9, 'bronze', 'brown', 'hip', owner=n, under=True)
    for a0, a1 in U['ribbon']: emit(clean(box(a0, a1, -8, -5.42)), y + 5.2, y + 5.2, y + 7.95, 2.75, 'glass', 'flat', 'level', owner=n, under=True)
    for g in big(front.difference(box(-8, 8, -5.7, 1)).buffer(1.3, join_style='mitre').difference(rear.buffer(.3)).difference(box(-7.06, 7.06, -11, 2))): emit(g.simplify(.1), y + U['eave'] - .3, y + U['eave'] - .3, y + U['eave'] + .15, 9, 'bronze', 'brown', 'level', owner=n, under=True)
    for g in big(rear): emit(g, back_ref, low, back_ref + U['rear'], 4.2, 'tan', 'brown', 'level', owner=n)
    for x, z, nx1, nz1, w, d, top, run, r in ((*at(0, U['recess'][1]), nx, nz, 18, 6.5 - U['recess'][1], y, .01, 0), *((*at(s * 6.75, 6.5), nx, nz, 4.5, .01, y, U['risers'] * .36, U['risers']) for s in (-1, 1)), (*at(-9, -2.9), -ux, -uz, 2.2, .01, y, 13.5, U['ramp'] / .155)):
        porches.append(['urec', round(x, 2), round(z, 2), round(nx1, 4), round(nz1, 4), w, round(d, 2), y, round(run, 2), round(r, 2), 0])
    for g in (box(-9.4, -4.1, 6, 12.6), box(4.1, 9.4, 6, 12.6), box(-9.3, 9.3, -4, 7), box(-26, -9, -4, -1.8), box(-26, -23.4, -4, 12.6)): paved.append(g); areas.append(('plaza', list(g.exterior.coords)))
    beds.append([at(-4.1, 6.6), at(4.1, 6.6), at(4.1, 11), at(-4.1, 11)]); urec_front.update({'mid': [cx, cz], 'yaw': round(math.atan2(nx, nz), 5), 'y': y, 'recess': U['recess'], 'eave': U['eave'], 'frieze': U['frieze'], 'bay': U['bay'], 'risers': U['risers'], 'ramp': U['ramp']})
quads = [clean(p) for i, t, p in raw if RENAME.get(t.get('name'), t.get('name')) in M.QUADS]
D = M.DUKE_LIGHTS; d_at, d_box = framed(D['at'], D['axis']); s = D['half']; duke_y = round(height(*D['at']) + .05, 2); level(d_box(-s, s, -s, s), duke_y - .04, 3); pave(d_box(-s, s, -s, s)); pave(LineString([D['at'], D['steps']]).buffer(3.4, cap_style='flat'))      # the paved square outside Duke Hall where the light sculpture stands
C = M.COURTYARD; c_at, c_box = framed(C['mid'], C['axis']); cy = C['y']; level(c_box(-13.8, -5, -22, -15), cy - .04, 1.5); level(c_box(-19, 17, -15.5, 12), cy - .04, 5); level(c_box(-30, -24.5, -15, 12.5), cy + .42, 2.5)
for g, k in ((c_box(-31, 20, -16.2, -6.4), 'pavers'), (c_box(-31, -16.8, -6.5, 13.4), 'pavers'), (c_box(-14, -5, -22, -16), 'pavers'), (c_box(17, 34, -.6, 5), 'pavers'), (c_box(-16.8, 17, -6.5, 11.4), 'apron')): apron(g, k)
greens = [c_box(-13.4, 12.4, -6, 6.7).difference(unary_union([Point(C['mid']).buffer(5, 12), c_box(-.7, .7, -7, 8)]))]; [areas.append(('green', list(g.exterior.coords))) for g in parts(greens[0])]; circle = Point(C['mid']).buffer(3.7, 12); areas.append(('gravel', list(circle.exterior.coords)))
for q in ((-17, 17, 11.5, 14.9), (-20.2, -17.1, -4.6, 14.9), (-24, -15, -17.4, -16.2), (19, 33, -8.6, -1.2), (19, 33, 5.6, 12.6)): beds.append(list(c_box(*q).exterior.coords)[:-1])
D1 = C['deck']; porch1 = lambda a, b, na, nb, w, d, run, r: porches.append(['court', *(round(v, 2) for v in c_at(a, b)), round(C['axis'][0] * na - C['axis'][1] * nb, 4), round(C['axis'][1] * na + C['axis'][0] * nb, 4), w, d, round(cy + D1, 2), run, r, 0])
porch1(7.4, -30, 0, 1, 24.8, 13, .01, 0); porch1(12.4, -18, 0, 1, 14.8, 5.6, .01, 0); porch1(-5, -19.6, -1, 0, 3.0, .01, 8.64, 24); fronts['the courtyard'] = dict(mid=list(C['mid']), yaw=round(math.atan2(-C['axis'][1], C['axis'][0]), 5), y=cy, run=list(C['axis']), deck=D1, trees=[list(q) for q in C['trees']], cols=[[a, b, 1.35, .95] for a, b in C['trees']],
    walls=[[-17, 15, 17, 15, cy - 2, 2.9], [-17, 11.4, 17, 11.4, cy, .8], [-17, 11.4, -17, -4.7, cy, .8], [-20.3, -4.7, -20.3, 15, cy - .4, 1.3], [-20.3, -4.7, -17, -4.7, cy, .8], [-24, -17.6, -14.6, -17.6, cy, 3.4], [-14.6, -17.6, -14.6, -29.5, cy, 3.4], [-24, -17.6, -24, -16, cy, .8], [17, 11.4, 17, 6, cy - 2, 2.9], [19, -1.1, 33, -1.1, cy - 3, 3.2], [19, 5.5, 33, 5.5, cy - 3, 3.2], [-5, -18, -5, -16.8, cy, 5], [-5, -16.8, 4.9, -16.8, cy, 5], [5, -16.8, 5, -12.4, cy, 5], [5, -12.4, 19.8, -12.4, cy, 5]])
patio = union_patio(); pave(patio); pave(framed(M.WARREN['mid'], M.WARREN['axis'])[1](-22, 21, -25.5, -17))
foot = patio.buffer(6, join_style='mitre').intersection(Polygon([framed(M.WARREN['mid'], M.WARREN['axis'])[0](*q) for q in ((4, 12), (4, 30), (70, 60), (70, -30), (20, 0))])).difference(unary_union([patio, framed(M.TAYLOR['mid'], M.TAYLOR['axis'])[1](17, 40, -60, 60), LineString([(-133.0, -428.0), (-132.3, -419.9)]).buffer(3)]))
foot = foot.intersection(Polygon([(-230, -404), (-100, -404), (-100, -340), (-230, -340)]))
for _i, (_k, _q) in enumerate(areas):      # the map data has paving there, but photos show grass
    if _k == 'plaza' and Polygon(_q).is_valid and Polygon(_q).intersects(foot): _p = max(parts(clean(Polygon(_q).difference(foot))), key=lambda g: g.area); areas[_i] = (_k, list(_p.exterior.coords))
for _r in roads:
    if _r.get('w') == 5 and _r['k'] == 'walk' and (-133.0, -428.0) in [(round(a), round(b)) for a, b in _r['p']]: _r['p'] = _r['p'][:2]
def off_patio(t): return patio.buffer(1.4).distance(Point(t[0], t[1])) > 0
beds.append([(-202.6, -420.3), (-201.7, -420.3), (-202.8, -411.5), (-205.6, -413.4), (-205.2, -420.3)])
beds += [[framed(M.WARREN['mid'], M.WARREN['axis'])[0](*q) for q in ((a0, -21), (a1, -21), (a1, -17.4), (a0, -17.4))] for a0, a1 in M.PATIO['beds']]
for i, t, p in raw:
    f = clean(p).simplify(0.18)
    if f.area < 14 or not inside.buffer(-12).contains(f): continue
    n = t.get('name'); n = NAME_BY_ID.get(i, RENAME.get(n, n)); b = t['building']
    if n and n.isdigit(): n = None
    if any(f.contains(Point(q[:2])) for q in M.SHELTERS): continue      # js/castle.js draws these
    if not n and f.area < 60 and any(f.distance(g) < 1.5 for g in quads): continue      # porches that js/quad.js draws
    if n == 'Harrison Hall' and f.area < 60: n = None
    s = look.get(n); lv = int(float(t.get('building:levels', 0) or 0)); area = f.area; f = orient(f, 1.0); hs = [height(x, z) for x, z in list(f.exterior.coords)[:-1]]; low, high = min(hs), max(hs); eave = shape = None
    if s:
        sec, lv, wall, roof = s; shape = 'level' if roof == 'flat' else 'hip'
        if n in M.BASE: lv, eave, wall, roof, shape = M.BASE[n]
    else:
        sec = None; home = b in ('house', 'detached', 'residential', 'terrace', 'shed', 'garage', 'static_caravan') or (b == 'yes' and area < 330) or b == 'dormitory'
        if n in M.BASE: lv, eave, wall, roof, shape = M.BASE[n]
        elif b == 'shed' or area < 45: lv, wall, roof = 1, 'siding', 'slate'
        elif home: lv, wall, roof = lv or 2, random.choice(['siding', 'siding', 'brick', 'siding']), random.choice(['slate', 'slate', 'brown'])
        elif b == 'apartments': lv, wall, roof = lv or 3, random.choice(['siding', 'brick']), 'slate' if area < 1500 else 'flat'
        elif b == 'church': lv, wall, roof = 2, 'brick', 'slate'
        elif 'arking' in (n or '') or b in ('parking', 'garage'): lv, wall, roof = lv or 4, 'deck', 'flat'
        else: lv, wall, roof = lv or (1 if area > 900 else 2), random.choice(['brick', 'tan', 'pale']), 'flat'
        for at, *fix in small:
            if f.buffer(5).contains(at): lv, eave, wall, roof, shape, n = fix
        shape = shape or ('level' if roof == 'flat' else 'gable' if home and as_box(f) and random.random() < 0.8 else 'hip')
    lh = {'stone': 3.9, 'pale': 4.0, 'tan': 3.6, 'deck': 3.1, 'siding': 2.9, 'stand': 3.4}.get(wall, 3.6 if sec else 3.2)
    if wall in ('brick', 'pale', 'tan') and lv == 1 and not sec: lh = 5.0
    if eave: lh = eave / lv
    door = (*M.DOORS[n], round(height(M.DOORS[n][0] + M.DOORS[n][2] * .6, M.DOORS[n][1] + M.DOORS[n][3] * .6), 2)) if n in M.DOORS else front_door(f, hs); ref = door[4] if door else float(np.median(hs)); top = max(ref + lv * lh, high + max(1, lv - 1) * lh * 0.8); taken.append(f); bottom = low - 1.2
    if n == M.SCIENCE['front'][0]: door = (*M.SCIENCE['front'][1], round(height(550.9, 35) + .05, 2))
    if n in M.PORCH and n not in M.QUADS: f, door = porch(n, f, ref, top, bottom, lh)
    if n: used_names[n] = used_names.get(n, 0) + 1
    if wall == 'stand':
        if n != 'Bridgeforth Stadium': seats(f, lambda x, z: field.distance(Point(x, z)) - 4, 1.1, 19, 0.46, min(height(*q) for q in field.exterior.coords), n=n, s=sec); continue
        bridgeforth(f, n, sec); continue
    if n in M.PINWHEELS:
        q = as_box(f.minimum_rotated_rectangle); ang = 27.5; mid = (f.centroid.x, f.centroid.y); w = turned(f, ang, mid); xs, zs = [a for a, _ in w], [b for _, b in w]; near = lambda axis, v: [q for q in w if abs(q[axis] - v) < 2.2]
        T, B, R, L = near(1, min(zs)), near(1, max(zs)), near(0, max(xs)), near(0, min(xs)); lo, hi = lambda q, a: min(c[a] for c in q), lambda q, a: max(c[a] for c in q)
        blocks = [(lo(B, 0), hi(B, 0), max(zs) - 27, max(zs), 3), (lo(T, 0), hi(T, 0), min(zs), min(zs) + 25, 3), (max(xs) - 19, max(xs), lo(R, 1), hi(R, 1), 3), (min(xs), min(xs) + 15, lo(L, 1), hi(L, 1), 1.05)]
        gabled(f, ref, bottom, ang, mid, blocks, n, sec, 'dark', 'slate', 2.9, door, .27); continue
    if n in M.GABLES: ang, mid, wall, roof, blocks = M.GABLES[n]; door = front_door(orient(clean(unary_union([Polygon(back([(x1, z0), (x1, z1), (x0, z1), (x0, z0)], ang, mid)) for x0, x1, z0, z1, _ in blocks]).buffer(.3).buffer(-.3)), 1.0), hs) or door if n not in M.DOORS else door; gabled(f, ref, bottom, ang, mid, blocks, n, sec, wall, roof, 3.1, door); continue
    if n in M.DECKS: deck(f, n, sec); f = Polygon()
    if i == M.STAR_HOUSE: n, sec = M.HOUSE, None
    if i in HO.BY_ID: n, sec = HO.BY_ID[i], None
    if i in HO.GONE: continue      # no longer there
    for m, H in M.HOMES.items():      # houses without a name in the map data
        if not n and f.area and f.contains(Point(H['at'])): n, sec = m, None if H.get('private') else 'West Campus'
    for m, H in AV.AVENUE.items():
        if not n and f.area and 'size' not in H and f.contains(Point(H['at'])): n, sec = m, None
    if not n and f.area and f.contains(Point(-701, -909)): n, sec, wall, eave, shape, roof = 'Grace Street Modular', 'Grace Street', 'pale', None, 'level', 'flat'; top = ref + 3.2
    if n in HALLS: HALLS[n](f, n, sec, ref, bottom, door); f = Polygon()
    # Cut out the wings that differ, then build what is left. The biggest piece carries the name.
    rest = f
    if n == 'University Recreation Center (UREC)': urec(f, n, sec, ref); rest = Polygon()
    for pts, lv2, h2, *k in M.CUT.get(n, []):
        c = clean(Polygon(pts))
        for g in parts(rest.intersection(c)):
            if g.area > 6: emit(clean(g).simplify(0.1), ref, bottom, max(ref + h2, high + 2.5), h2 / lv2, *k, owner=n)
        rest = rest.difference(c.buffer(0.02))
    if n in M.BLANK: before = len(blds)
    for k, g in enumerate(sorted((g for g in parts(rest) if g.area > 6), key=lambda g: -g.area)): emit(clean(g), ref, bottom, top, lh, wall, roof, shape, **({'name': n, 'sec': sec, 'door': door if 'deck' not in wall else None} if not k else {'owner': n}))
    if n in M.BLANK:
        for b in blds[before:]: b['q'] = 1
    if n in M.INSET: d, h0, h1, *k = M.INSET[n]; emit(clean(f.buffer(-d, join_style='mitre')), ref + h0, ref + h0 - 1, ref + h1, 4, *k, owner=n)
    for pts, h0, h1, *k in M.ADD.get(n, []):
        g = drawn(pts, h1); g = g.buffer(-M.ROUND[n]).buffer(M.ROUND[n], 5) if n in M.ROUND else clean(g.intersection(f.buffer(-1.2))) if n in M.CLIP else g; floors = max(1, round((h1 - h0) / 4.2)); emit(g, ref + h0, bottom if not h0 else ref + h0 - (0 if n == 'Holland Yates Hall' else 1), ref + h1, (h1 - h0) / floors, *k, owner=n, under=n == 'Holland Yates Hall', blank=n == 'Grace Street Parking Deck')
        if not h0: taken.append(g)
refs = {}
hartman()
for m, H in AV.AVENUE.items():      # houses that the map data leaves out
    if 'size' in H: g = framed(H['at'], H['axis'])[1](-H['size'][0] / 2, H['size'][0] / 2, -H['size'][1], 0); avenue_house(g, m, None, 0, 0, None); taken.append(g)
for b in blds:      # a flat apron in front of two doors on a slope
    if b.get('n') in ('Power Plant', 'The Hub'): x, z, a, c, y = b['d']; level(Polygon([(x + a * s - c * t, z + c * s + a * t) for s, t in ((-.5, -3.5), (4.5, -3.5), (4.5, 3.5), (-.5, 3.5))]), y - .05, 3)
for n, sec, pts, lv, h0, h1, wall, roof, shape in M.EXTRA:
    f = drawn(pts, h1)
    if sec == 'Carrier Library': taken.append(f); lib_ghosts.append(f); continue      # the old plan of the new wing: it only keeps the trees elsewhere in their places
    hs = [height(*q) for q in f.exterior.coords]; owner = sec if not n and sec not in SECTIONS else None
    if owner is None and any(f.intersection(g).area > 0.3 * f.area for g in taken): print('  already in the map data:', n or sec, [round(v) for v in f.centroid.coords[0]]); continue
    door = front_door(f, hs) if n else None; ref = (owner and refs.get(owner)) or (next(b['g'] for b in blds if b.get('n') == owner) if owner else door[4] if door else float(np.median(hs)))
    if n: refs[n] = ref
    emit(f, ref + h0, (min(hs) - 1.2) if not h0 else ref + h0 - 1, max(ref + h1, max(hs) + 2.5), (h1 - h0) / lv, wall, roof, shape, name=n, sec=sec if n else None, owner=owner, door=door); taken.append(f)
    if n: used_names[n] = 1
for pts, face, low1, high1 in M.STANDS:
    f = clean(Polygon(pts)); d0 = f.distance(Point(face)); y = height(*min(f.exterior.coords, key=lambda q: math.dist(q, face))); far = max(Point(q).distance(Point(face)) for q in f.exterior.coords) - d0; seats(f, lambda x, z: math.hypot(x - face[0], z - face[1]) - d0, low1, high1, 0.5, y)
missing = [n for n in look if n not in used_names]; print('buildings', len(taken), 'blocks', len(blds), '| named JMU buildings', sum('s' in b for b in blds), '| not in the map data:', missing)

# ---------- WHAT COVERS THE GROUND (one square metre each) ----------
W, H = X1 - X0, Z1 - Z0; im = Image.new('L', (W * 2, H * 2)); dr = ImageDraw.Draw(im); T = lambda ps: [((x - X0) * 2, (z - Z0) * 2) for x, z in ps]
ROUGH, LAWN, WOOD, TURF, PATH, TAR, HOUSE, WET, COURT, BED = range(10)
for c in campus: dr.polygon(T(c.exterior.coords), fill=LAWN)
for f in taken: dr.polygon(T(f.buffer(16).exterior.coords), fill=LAWN)
for x, z, ux, uz, L, B in M.COURTS: areas.append(('court', [(x + ux * a - uz * b, z + uz * a + ux * b) for a, b in ((-L / 2 - 2, -B / 2 - 1.5), (L / 2 + 2, -B / 2 - 1.5), (L / 2 + 2, B / 2 + 1.5), (-L / 2 - 2, B / 2 + 1.5))]))
order = {'lawn': 0, 'wood': 1, 'track': 2, 'infield': 3, 'pitch': 4, 'turf': 4}; areas.sort(key=lambda a: order.get(a[0], 5))
AREA = {'practice': LAWN, 'lawn': LAWN, 'wood': WOOD, 'parking': TAR, 'court': COURT, 'sand': COURT, 'football': TURF, 'turf': TURF, 'pitch': LAWN, 'diamond': LAWN, 'track': COURT, 'infield': TURF, 'pool': WET, 'plaza': PATH, 'apron': PATH, 'gravel': PATH, 'drive': TAR, 'pavers': PATH, 'green': LAWN}
for k, p in areas: dr.polygon(T(p), fill=AREA[k])
def stroke(p, w, c):
    q = T(p); dr.line(q, fill=c, width=max(1, round(w * 2)), joint='curve')
    for x, y in (q[0], q[-1]): dr.ellipse([x - w, y - w, x + w, y + w], fill=c)
for r in sorted(roads, key=lambda r: {'stream': 0, 'trail': 1, 'walk': 2, 'steps': 2, 'pad': 4}.get(r['k'], 3)):
    stroke(r['p'], r['w'] + (0.5 if r['k'] in ('walk', 'street') else 0), {'stream': WET, 'rail': BED, 'walk': PATH, 'steps': PATH, 'trail': PATH}.get(r['k'], TAR))
for f in taken: dr.polygon(T(f.buffer(0.5).exterior.coords), fill=HOUSE)
for l in lakes: dr.polygon(T(l['p'].exterior.coords), fill=WET)
for p in paved: dr.polygon(T(p.exterior.coords), fill=PATH)
for g in greens:
    for q in parts(g): dr.polygon(T(q.exterior.coords), fill=LAWN)
for p in beds: dr.polygon(T(p), fill=BED)
for b in bridges + tunnels: stroke([b['a'], b['b']], 0.5, PATH) if b in tunnels else None
ground = np.array(im)[::2, ::2]

# ---------- LAMPS, BENCHES, GOALS AND EVERYTHING ELSE THAT STANDS ON THE GROUND ----------
# Bike racks, bus stops, power poles, steps and solar panels are where the map says. Lamps and benches follow the campus paths by rule.
props = {k: [] for k in ('lamp', 'bench', 'rack', 'shelter', 'pole', 'flood', 'uprights', 'goal', 'hockey', 'hoop', 'flag', 'net', 'fence', 'solar', 'mast', 'chimney', 'tank', 'jet', 'board', 'tall', 'callbox', 'bin')}
fields, r1 = [], lambda *v: [round(float(q), 2) for q in v]
nodes = [((q[0] / 10, q[1] / 10), t) for q, t in src['NN']]; within_map = lambda q, m=30: X0 + m < q[0] < X1 - m and Z0 + m < q[1] < Z1 - m
kind = lambda x, z: ground[min(max(int(z - Z0), 0), H - 1), min(max(int(x - X0), 0), W - 1)]
walks = [(LineString(r['p']), r) for r in roads if r['k'] in ('walk', 'trail')]; walk_idx = STRtree([l for l, _ in walks]); streets2 = [LineString(r['p']) for r in roads if r['k'] in ('street', 'lane')]; street_idx = STRtree(streets2)
def beside(lines, idx, x, z): l = lines[idx.nearest(Point(x, z))]; q = l.interpolate(l.project(Point(x, z))); return math.atan2(q.x - x, q.y - z)      # which way to face to look at the nearest one
hall_idx = STRtree(taken); taken2 = [f.buffer(0.7) for f in taken]
clear_of = lambda x, z, m: all(taken[j].distance(Point(x, z)) > m for j in hall_idx.query(Point(x, z).buffer(m + 1)))
for q, t in nodes:
    if not within_map(q): continue
    a, h, pw = t.get('amenity'), t.get('highway'), t.get('power')
    if a == 'bicycle_parking' and clear_of(*q, 0.6): props['rack'].append(r1(*q, beside([l for l, _ in walks], walk_idx, *q)))
    elif h == 'bus_stop': props['shelter'].append(r1(*q, beside(streets2, street_idx, *q)))
    elif h == 'street_lamp': props['lamp'].append(r1(*q))
    elif pw == 'pole' and clear_of(*q, 0.5) and kind(*q) != TAR: props['pole'].append(r1(*q))
    elif a == 'bench': props['bench'].append(r1(*q, beside([l for l, _ in walks], walk_idx, *q)))
on_campus = unary_union([c.buffer(0) for c in campus] + [village]); spots = {}      # the map's campus outline leaves out the Village
def roomy(x, z, gap):
    a, b = int(x // 20), int(z // 20); return all(math.hypot(x - q[0], z - q[1]) > gap for i in (a - 1, a, a + 1) for j in (b - 1, b, b + 1) for q in spots.get((i, j), ()))
def line_up(what, every, gap, off, only=lambda r: True, into=None):
    for l, r in walks if what != 'street' else [(LineString(r['p']), r) for r in roads if r['k'] == 'street' and r['w'] < 14]:
        if not only(r) or l.length < 9: continue
        n = max(1, round(l.length / every))
        for k in range(n):
            d = (k + 0.5) * l.length / n; q, e = l.interpolate(d), l.interpolate(min(d + 0.5, l.length)); dx, dz = e.x - q.x, e.y - q.y; m = math.hypot(dx, dz) or 1; side = 1 if k % 2 else -1; o = r['w'] / 2 + off; x, z = q.x - dz / m * o * side, q.y + dx / m * o * side
            if not within_map((x, z)) or not on_campus.contains(Point(x, z)) or kind(x, z) not in (LAWN, ROUGH, WOOD) or not clear_of(x, z, 1.6) or not roomy(x, z, gap): continue
            spots.setdefault((int(x // 20), int(z // 20)), []).append((x, z)); props[into or ('bench' if what == 'bench' else 'lamp')].append(r1(x, z, math.atan2(q.x - x, q.y - z)) if what == 'bench' or into else r1(x, z))
line_up('walk', 24, 17, 1.0, lambda r: r.get('m'), 'tall')
props['callbox'] += [r1(*q) for q in M.VILLAGE['callbox']]; props['bin'] += [r1(*q) for q in M.BINS]; props['bench'] += [r1(*q) for q in M.BENCHES]; props['lamp'] += [r1(*q) for q in M.LAMPS]
for q in M.LAMPS + [b[:2] for b in M.BENCHES]: spots.setdefault((int(q[0] // 20), int(q[1] // 20)), []).append(tuple(q[:2]))
for q in M.BINS + M.BENCHES + M.VILLAGE['callbox'] + M.LAMPS:
    if kind(*q[:2]) in (PATH, TAR, HOUSE) and q[1] > -300: print('  in the way:', q)
line_up('walk', 27, 17, 0.9, lambda r: r['k'] == 'walk'); line_up('street', 34, 20, 1.5); line_up('bench', 60, 7, 0.75, lambda r: r['k'] == 'walk')

for sport, p in sports:
    f = clean(p); q = as_box(f)
    if not q or not within_map(f.centroid.coords[0], 10): continue
    L, B = math.dist(q[0], q[1]), math.dist(q[1], q[2]); u = ((q[1][0] - q[0][0]) / L, (q[1][1] - q[0][1]) / L); v = (-u[1], u[0]); cx, cz = f.centroid.coords[0]; at = lambda a, b: (cx + u[0] * a + v[0] * b, cz + u[1] * a + v[1] * b); yaw = math.atan2(u[0], u[1])
    main = p == next(p2 for i2, t2, p2 in ways if t2.get('name') == 'Zane Showker Field')
    if sport in ('soccer', 'field_hockey', 'american_football', 'tennis', 'pickleball', 'basketball'): fields.append({'k': 'stadium' if main else sport, 'a': r1(cx, cz, u[0], u[1], L, B)})
    if sport == 'american_football':
        for e in (-1, 1): props['uprights'].append(r1(*at(e * min(L / 2 - 0.5, 54.9), 0), yaw + (math.pi if e > 0 else 0)))
    elif sport in ('soccer', 'field_hockey') and L > 40:
        for e in (-1, 1): props['goal' if sport == 'soccer' else 'hockey'].append(r1(*at(e * (L / 2 + 0.2), 0), yaw + (math.pi if e > 0 else 0)))
    elif sport == 'basketball' and L > 12:
        for e in (-1, 1): props['hoop'].append(r1(*at(e * (L / 2 - 0.6), 0), yaw + (math.pi if e > 0 else 0)))
    elif sport in ('tennis', 'pickleball') and L < 45: props['net'].append(r1(*at(0, -B * 0.46), *at(0, B * 0.46), 1.0))
    if sport == 'tennis' and L < 45:
        for e in (-1, 1): props['fence'].append(r1(*at(e * (L / 2 + 0.8), -B * 0.5), *at(e * (L / 2 + 0.8), B * 0.5), 3))
for q in sand: fields.append({'k': 'sand', 'a': r1(*q)})
for x, z, ux, uz, L, B in M.COURTS: fields.append({'k': 'basketball', 'a': r1(x, z, ux, uz, L, B), 'blue': 1}); props['hoop'] += [r1(x + ux * e * (L / 2 - .6), z + uz * e * (L / 2 - .6), math.atan2(ux, uz) + (math.pi if e > 0 else 0)) for e in (-1, 1)]
for i, t, p in ways:
    if t.get('barrier') == 'fence' and all(within_map(q) for q in p):
        for a, b in zip(p, p[1:]): props['fence'].append(r1(*a, *b, 2.4 if t.get('power') else 1.2))
    if t.get('generator:source') == 'solar':                                             # rows of panels that run east and west and tilt to the south
        f = clean(p); x0, z0, x1, z1 = f.bounds
        for z in np.arange(z0 + 2, z1, 5.6):
            for g in getattr(f.intersection(LineString([(x0, z), (x1, z)])), 'geoms', [f.intersection(LineString([(x0, z), (x1, z)]))]):
                if g.length > 6: props['solar'].append(r1(*g.coords[0], *g.coords[-1]))
for home, a, b, base, dirt in M.DIAMONDS:                                                   # the backstop: a tall fence behind home plate
    ua, ub = [((q[0] - home[0]) / math.dist(q, home), (q[1] - home[1]) / math.dist(q, home)) for q in (a, b)]; fields.append({'k': 'diamond', 'a': r1(*home, *ua, *ub, base, dirt, math.dist(home, a), math.dist(home, b))})
    m = (-(ua[0] + ub[0]), -(ua[1] + ub[1])); l = math.hypot(*m); m = (m[0] / l, m[1] / l); s1 = (-m[1], m[0]); c = [(home[0] + m[0] * (7 - abs(k) * 1.6) + s1[0] * k * 4.2, home[1] + m[1] * (7 - abs(k) * 1.6) + s1[1] * k * 4.2) for k in (-2, -1, 0, 1, 2)]
    for q, w in zip(c, c[1:]): props['fence'].append(r1(*q, *w, 5))
for x, z, w in M.FLOODS: props['flood'].append(r1(x, z, w))
for q in props['rack']:      # one of the racks on UREC's terrace would stand in its new wall
    if urec_front and math.dist(q[:2], (82.6, 40.2)) < 1: q[0], q[1] = round(82.6 - .9367 * 1.9, 1), round(40.2 + .3502 * 1.9, 1)
props['chimney'] = [r1(*q) for q in M.CHIMNEYS]; props['mast'] = [r1(*q) for q in M.MASTS]; props['tank'] = [r1(*q) for q in M.TANKS]; props['jet'] = [r1(x, z, next(l['y'] for l in lakes if l['p'].contains(Point(x, z)))) for x, z in M.JETS]
props['flag'] = [r1(*q) for q in M.FLAGS]; props['board'] = [r1(*a, *b, lo, hi) for a, b, lo, hi in M.SCOREBOARDS]
for F in fronts.values():      # nothing stands on the Quad's steps
    for q in F.get('fronts', []):
        at, box = framed(F['mid'], (math.cos(F['yaw']), -math.sin(F['yaw']))); w = max(q['w'], q['sw']) / 2 + .8; step = box(q['a'] - w, q['a'] + w, q['b'] - 1, q['end'] + 1.5)
        for k in ('rack', 'bench', 'bin', 'lamp'): props[k] = [o for o in props[k] if not step.contains(Point(o[0], o[1]))]
print('grounds', {k: len(v) for k, v in props.items() if v}, '| fields', len(fields))

# ---------- TREES ----------
hard = ~np.isin(ground, (ROUGH, LAWN, WOOD)); clear = distance_transform_edt(~hard); house = distance_transform_edt(ground != HOUSE); walk = distance_transform_edt(ground != PATH); wet = distance_transform_edt(ground != WET)
oncampus = np.zeros_like(ground, bool); ci = Image.new('L', (W, H)); cd = ImageDraw.Draw(ci)
for c in campus + [village]: cd.polygon([(x - X0, z - Z0) for x, z in c.exterior.coords], fill=1)
oncampus = np.array(ci) > 0; open_pitch = Image.new('L', (W, H)); od = ImageDraw.Draw(open_pitch)
for k, p in areas:
    if k in ('pitch', 'turf', 'practice', 'diamond', 'football', 'infield', 'track', 'court', 'sand'): od.polygon([(x - X0, z - Z0) for x, z in clean(p).buffer(3).exterior.coords], fill=1)
for i, t, p in ways:
    if t.get('leisure') == 'stadium' and len(p) > 3: od.polygon([(x - X0, z - Z0) for x, z in p], fill=1)
for b in bridges: od.line([(b['a'][0] - X0, b['a'][1] - Z0), (b['b'][0] - X0, b['b'][1] - Z0)], fill=1, width=int(b['w'] + 8))
for t in tunnels: od.line([(q[0] - X0, q[1] - Z0) for q in (along(t['a'], t['b'], -14), along(t['b'], t['a'], -14))], fill=1, width=12)
for k, v in props.items():
    for q in v if k not in ('net', 'fence', 'solar', 'board') else []: od.ellipse([q[0] - X0 - 2.5, q[1] - Z0 - 2.5, q[0] - X0 + 2.5, q[1] - Z0 + 2.5], fill=1)
    for q in v if k in ('fence', 'solar', 'board') else []: od.line([(q[0] - X0, q[1] - Z0), (q[2] - X0, q[3] - Z0)], fill=1, width=5)
star = fronts.get(M.HOUSE); star_at = framed(star['mid'], (math.cos(star['yaw']), -math.sin(star['yaw'])))[0]; od.polygon([(x - X0, z - Z0) for x, z in (star_at(-13, -29), star_at(13, -29), star_at(13, 13), star_at(-13, 13))], fill=1)      # this yard has one tree of its own, on the left, and Shmosby's statue at the back
od.polygon([(x - X0, z - Z0) for x, z in castle_floor.buffer(2).exterior.coords], fill=1)
for x, z, ux, uz, L, B in M.COURTS: od.ellipse([x - X0 - L * .62, z - Z0 - L * .62, x - X0 + L * .62, z - Z0 + L * .62], fill=1)
[od.ellipse([q[0] - X0 - 9, q[1] - Z0 - 9, q[0] - X0 + 9, q[1] - Z0 + 9], fill=1) for q in M.SHELTERS]; od.ellipse([-456.4 - X0 - 6, -503.6 - Z0 - 6, -456.4 - X0 + 6, -503.6 - Z0 + 6], fill=1); od.ellipse([M.MAPLE[0] - X0 - 9, M.MAPLE[1] - Z0 - 9, M.MAPLE[0] - X0 + 9, M.MAPLE[1] - Z0 + 9], fill=1)
od.ellipse([D['at'][0] - X0 - 9, D['at'][1] - Z0 - 9, D['at'][0] - X0 + 9, D['at'][1] - Z0 + 9], fill=1); od.line([(D['at'][0] - X0, D['at'][1] - Z0), (D['steps'][0] - X0, D['steps'][1] - Z0)], fill=1, width=10)
od.polygon([(x - X0, z - Z0) for x, z in c_box(-33, 38, -32, 16).exterior.coords], fill=1)
noplay = np.array(open_pitch) > 0
rnd = np.random.default_rng(1908); noise = gaussian_filter(rnd.random(((ZT - Z0) // 8, W // 8)), 3); noise = (noise - noise.min()) / np.ptp(noise)
trees, buckets = [], {}
def room(x, z, gap):
    a, b = int(x // 6), int(z // 6)
    return all(math.hypot(x - q[0], z - q[1]) > gap for i in (a - 1, a, a + 1) for j in (b - 1, b, b + 1) for q in buckets.get((i, j), ()))
def plant(x, z, kind, s): trees.append((x, z, kind, s)); buckets.setdefault((int(x // 6), int(z // 6)), []).append((x, z))
plant(*star_at(-8.6, 6.4), 0, .8)
quad = Point(-520, -525)
M.TREES += [(*c_at(a, b), 0, .42) for a, b in C['trees']] + [(*c_at(a, 13.2), 0, .4) for a in (-12, 0, 12)] + [(-845, -415, 0, 1.0), (-843, -434, 1, 1.0), (-838, -437, 1, .9), (-818, -441, 2, 1.0), (-812, -446, 2, 1.0), (-860, -391, 0, 1.0), (-867, -384, 0, .95)]
for x, z, kind1, s in M.TREES: plant(x, z, kind1, s)
more_trees = []      # beside the long porches: two spruces and a red maple at Alger Hall, and a purple plum at Darcus Johnson Hall
for n, a, b, k, s in (('Alger Hall', 15.5, 6.2, 1, 1.75), ('Alger Hall', -10.5, 15.5, 1, 1.8), ('Alger Hall', 26.5, 9.5, 4, .72), ('Darcus Johnson Hall', 10.6, 4.6, 4, .78)): q = framed(fronts[n]['mid'], (math.cos(fronts[n]['yaw']), -math.sin(fronts[n]['yaw'])))[0](a, b); more_trees.append(q); plant(*q, k, s)
for g in islands:      # a row of trees down the middle of each long grass island on the Village walk
    r = list(g.minimum_rotated_rectangle.exterior.coords)[:-1]; r = r if math.dist(r[0], r[1]) >= math.dist(r[1], r[2]) else r[1:] + r[:1]; L, B = math.dist(r[0], r[1]), math.dist(r[1], r[2]); a, b = [((r[i][0] + r[j][0]) / 2, (r[i][1] + r[j][1]) / 2) for i, j in ((0, 3), (1, 2))]; n = max(1, int((L - 4) // 9))
    for k in range(n):
        q = Point(a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n); cross = LineString([(q.x - (b[1] - a[1]) / L * 30, q.y + (b[0] - a[0]) / L * 30), (q.x + (b[1] - a[1]) / L * 30, q.y - (b[0] - a[0]) / L * 30)]).intersection(g)
        if cross.is_empty or cross.length < 1.6: continue
        c = cross.centroid
        if room(c.x, c.y, 5) and all(math.dist(p[:2], (c.x, c.y)) > 2 for p in props['tall'] + props['lamp']): plant(c.x, c.y, 0, .72 + .1 * (k % 3))
print('village islands', len(islands), 'kerbs', len(kerbs), 'handrails', len(handrails), 'sand courts', len(sand))
for _ in range(210000):
    x, z = rnd.uniform(X0 + 8, X1 - 8), rnd.uniform(Z0 + 8, ZT - 8); i, j = int(x - X0), int(z - Z0); g = ground[j, i]
    if g not in (ROUGH, LAWN, WOOD) or noplay[j, i] or clear[j, i] < 2.2 or house[j, i] < 5: continue
    n = noise[min(j // 8, noise.shape[0] - 1), min(i // 8, noise.shape[1] - 1)]
    if g == WOOD: chance, gap = 0.75, 4.6
    elif wet[j, i] < 14: chance, gap = 0.16, 6
    elif g == ROUGH: chance, gap = 0.012 + 0.30 * max(0, n - 0.55), 6
    elif oncampus[j, i]: chance, gap = 0.07 + (0.13 if walk[j, i] < 9 else 0) + 0.16 * max(0, n - 0.45) + (0.10 if quad.distance(Point(x, z)) < 190 else 0), 8.2
    else: chance, gap = 0.05, 8
    if rnd.random() > chance or not room(x, z, gap): continue
    pine = rnd.random() < (0.22 if g == WOOD else 0.10); gold = not pine and rnd.random() < 0.13
    plant(x, z, 1 if pine else 2 if gold else 0, rnd.uniform(0.75, 1.3) * (1.12 if g == WOOD else 1))
# A second planting, checked against an aerial photo of the Quad: a band of tall trees down each long side, a grove at the Main Street end, and an open lawn
# in the middle. Around it, the campus and the town are wooded too. The photo is thicker still. tools/source/spots.json lists every place the story, the signs and the doors use.
planted = {(t[0], t[1]) for t in M.TREES} | set(more_trees); axis = (-.756, -.654); wil = (-423.6, -434.25); of_quad = lambda x, z: ((x - wil[0]) * axis[0] + (z - wil[1]) * axis[1], (x - wil[0]) * axis[1] - (z - wil[1]) * axis[0]); on_lawn = lambda x, z: (lambda q: 8 < q[0] < 172 and abs(q[1]) < 15)(of_quad(x, z))
spots = json.loads((HERE / 'source/spots.json').read_text()); spot_tree = STRtree([Point(*q) for q in spots]); free = lambda x, z: spot_tree.query(Point(x, z).buffer(4.5), predicate='intersects').size == 0      # nothing in the story ends up behind a trunk
trees = [(t[0], t[1], 0 if t[2] == 2 and -20 < of_quad(t[0], t[1])[0] < 270 and abs(of_quad(t[0], t[1])[1]) < 60 else t[2], t[3]) for t in trees if not (on_lawn(t[0], t[1]) and (t[0], t[1]) not in planted)]; buckets.clear(); [buckets.setdefault((int(t[0] // 6), int(t[1] // 6)), []).append((t[0], t[1])) for t in trees]; rnd2 = np.random.default_rng(1909); before = len(trees)
def thicken(n, x0, x1, z0, z1, pick):
    for _ in range(n):
        x, z = rnd2.uniform(x0, x1), rnd2.uniform(z0, z1); i, j = int(x - X0), int(z - Z0); g = ground[j, i]
        if g not in (ROUGH, LAWN, WOOD) or noplay[j, i] or clear[j, i] < 1.7 or on_lawn(x, z): continue
        got = pick(x, z, i, j, g)
        if got and rnd2.random() < got[0] and house[j, i] >= got[2] and room(x, z, got[1]) and free(x, z): s = rnd2.uniform(*got[3]); q = rnd2.random(); q = q if clear[j, i] > 2.4 * s + .5 else .5; plant(x, z, 1 if q < got[4] else 2 if q > 1 - got[5] else 0, s)
def by_quad(x, z, i, j, g):
    d, e = of_quad(x, z); e = abs(e)
    return (.9, 8.6, 6.2, (1.25, 1.75), .20, 0) if 28 < d < 168 and 15 <= e < 47 else (.8, 9.2, 6.2, (1.3, 1.85), .12, 0) if 172 <= d < 262 and e < 50 else (.6, 10, 5, (.9, 1.3), .1, 0) if 0 < d < 270 and e < 90 else None
def by_place(x, z, i, j, g):
    n = noise[min(j // 8, noise.shape[0] - 1), min(i // 8, noise.shape[1] - 1)]
    if oncampus[j, i]: near = math.hypot(x + 330, z + 400) < 420; return (.75 if near else .30 + .4 * max(0, n - .4), 7.8 if near else 8.6, 5, (1.0, 1.6), .10, .03)      # the Quad, the Village and the ground between are thick with trees
    return (.45, 6.2, 5, (.95, 1.4), .16, .04) if g == WOOD else (.10 + .35 * max(0, n - .45), 8, 5, (.9, 1.35), .08, .04) if g == LAWN else (.02 + .30 * max(0, n - .5), 8, 5, (.9, 1.35), .10, .04)
thicken(9000, -660, -390, -640, -330, by_quad); quad_n = len(trees) - before; thicken(45000, -700, 90, -820, 20, by_place); thicken(150000, X0 + 8, X1 - 8, Z0 + 8, ZT - 8, by_place); thicken(4200, X0 + 8, X1 - 8, ZT - 8, Z1 - 8, by_place); print('trees', before, '+', quad_n, 'on the Quad +', len(trees) - before - quad_n, 'elsewhere')
open_fields = unary_union([Polygon(q) for q in M.OPEN.values()]); had = len(trees); trees = [t for t in trees if not open_fields.contains(Point(t[0], t[1]))]; trees = [t for t in trees if off_patio(t)]; print('trees', had - len(trees), 'kept off open fields')
# The campus's own trees, from JMU's public Tree Inventory (jmu.edu, Maps & Data), read on January 1, 2027. tools/source/trees.txt holds every living one:
# squares of 64 m, and in each tree 3 bits for its type, 3 for its height and 12 for its place. Where the inventory has been, its trees take the place of the made-up ones.
def inventory():
    A = {c: i for i, c in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_')}; s = (HERE / 'source/trees.txt').read_text().strip(); v = [A[s[i]] << 12 | A[s[i + 1]] << 6 | A[s[i + 2]] for i in range(0, len(s), 3)]; i = 0
    while i < len(v):
        k, n = v[i], v[i + 1]
        for q in v[i + 2:i + 2 + n]: yield (k % 64) * 64 + (q & 63) - 1280, (k // 64) * 64 + (q >> 6 & 63) - 1600, q >> 15, (3, 5, 7, 9, 12, 15, 19, 23)[q >> 12 & 7]
        i += 2 + n
TYPE = (0, 5, 2, 1, 6, 7, 8, 4)      # oaks and other broad trees, maples, hickories with ginkgos and birches, spruces, pines, cedars with cypresses and hollies, small flowering trees, purple plums. js/plants.js draws them
stock = [t for t in inventory() if X0 + 8 < t[0] < X1 - 8 and Z0 + 8 < t[1] < Z1 - 8]; seen = np.ones((H // 4 + 1, W // 4 + 1), bool)
for x, z, *_ in stock: seen[int(z - Z0) // 4, int(x - X0) // 4] = False
far4 = distance_transform_edt(seen) * 4; near_stock = lambda x, z: far4[int(z - Z0) // 4, int(x - X0) // 4]; keep_tree = planted | {trees[0][:2]}; had = len(trees)
trees = [t for t in trees if (t[0], t[1]) in keep_tree or near_stock(t[0], t[1]) > (30 if oncampus[int(t[1] - Z0), int(t[0] - X0)] else 7)]; buckets.clear(); [buckets.setdefault((int(t[0] // 6), int(t[1] // 6)), []).append((t[0], t[1])) for t in trees]; gone = had - len(trees); rnd3 = np.random.default_rng(1910); missed = 0
for x, z, c, h in sorted(stock, key=lambda t: (-t[3], t[0], t[1])):      # the tallest first. One that lands on a path, a wall or someone's spot in the story moves over by up to 5 metres, or is left out. Deep in the woods only the biggest are kept, so the game stays quick
    s = min(max(h / 9.7 * rnd3.uniform(.93, 1.08), .38), 1.95); small = h < 8
    for r, a in [(0, 0)] + [(r, a) for r in (1.2, 2.4, 3.6, 4.8) for a in np.arange(0, 6.28, .785)]:
        q, w = x + r * math.cos(a), z + r * math.sin(a); i, j = int(q - X0), int(w - Z0)
        if ground[j, i] in (ROUGH, LAWN, WOOD) and not noplay[j, i] and clear[j, i] >= (1.3 if small else 1.7) and house[j, i] >= (2.6 if small else 3.6) and wet[j, i] > 1.5 and room(q, w, 6.4 if ground[j, i] == WOOD else 3.0 if small else 3.8 + 1.5 * max(0, s - 1)) and free(q, w) and not open_fields.contains(Point(q, w)) and math.dist((q, w), M.MAPLE) > 8: plant(round(q, 1), round(w, 1), TYPE[c], s); break
    else: missed += 1
print('trees: JMU has', len(stock), '| placed', len(stock) - missed, '| no room for', missed, '| made-up ones taken away', gone, '| all', len(trees))
trees.append((*M.MAPLE, 3, 1))      # last, so the others keep their places in the list
# King Hall's plaza is laid after the trees are planted, so no tree anywhere else moves.
K = M.KING; plaza = Polygon(K['plaza']); trees = [t for t in trees if plaza.buffer(1.6).distance(Point(t[0], t[1])) > 0 and not (396 < t[0] < 412 and 5 < t[1] < 29)]; trees[-1:-1] = K['pines']
im2 = Image.new('L', (W, H)); d2 = ImageDraw.Draw(im2); cells2 = lambda g, v: [d2.polygon([(x - X0, z - Z0) for x, z in q.exterior.coords], fill=v) for q in parts(g)]
cells2(plaza, 1); cells2(king_late['bed'], 2); [cells2(b.buffer(.5), 3) for b in king_late['blocks']]; im2 = np.array(im2); ground = ground.copy(); [ground.__setitem__(im2 == v, k) for v, k in ((1, PATH), (2, BED), (3, HOUSE))]
taken = [t for t in taken if t is not king_late['ghost'] and not (t.contains(Point(465, 5)))] + king_late['blocks']; areas.append(('plaza', K['plaza'])); beds.append(list(king_late['bed'].exterior.coords)[:-1]); paved.append(plaza)
for k in ('lamp', 'bench', 'rack'): props[k] = [q for q in props[k] if not plaza.contains(Point(q[0], q[1]))]
props['lamp'] += [[414.2, 9.0], [414.6, 27.6]]; props['rack'].append([441.2, 1.6, 3.05])
# The disc golf course in University Park, also laid late: woods between the holes, and a mown fairway from every tee to both of its baskets.
golf = CG.holes(); fair = unary_union([g for h in golf for b in h['b'] for g in (LineString([h['t'], b[:2]]).buffer(6.6), Point(*b[:2]).buffer(8))] + [Point(*h['t']).buffer(6.5) for h in golf] + [LineString([(398, 1064), golf[0]['t']]).buffer(3)])
rough = clean(unary_union([Point(*q) for h in golf for q in [h['t']] + [b[:2] for b in h['b']]]).convex_hull.buffer(24)).difference(fair); rnd4 = np.random.default_rng(1911)
trees = [t for t in trees if not fair.contains(Point(t[0], t[1]))]; buckets.clear(); [buckets.setdefault((int(t[0] // 6), int(t[1] // 6)), []).append((t[0], t[1])) for t in trees]; had = len(trees); last = trees.pop(); x0, z0, x1, z1 = rough.bounds
wild = Image.new('L', (W, H)); d4 = ImageDraw.Draw(wild)
for g in parts(rough):
    d4.polygon([(x - X0, z - Z0) for x, z in g.exterior.coords], fill=1)
    for r in g.interiors: d4.polygon([(x - X0, z - Z0) for x, z in r.coords], fill=0)
wild = np.array(wild) > 0; wild &= (clear > 7) & np.isin(ground, (ROUGH, LAWN)); ground = ground.copy(); ground[wild] = WOOD
for _ in range(16000):
    x, z = rnd4.uniform(x0, x1), rnd4.uniform(z0, z1); i, j = int(x - X0), int(z - Z0)
    if wild[j, i] and house[j, i] > 7 and room(x, z, 6.2) and free(x, z) and rough.contains(Point(x, z)) and fair.distance(Point(x, z)) > .9: q = rnd4.random(); plant(x, z, 0 if q < .62 else 5 if q < .78 else 2 if q < .9 else 1, rnd4.uniform(.95, 1.45))
trees.append(last); print('disc golf: trees planted', len(trees) - had)
# The loading dock between King Hall and EnGeo, and the ways in to the science buildings, laid late for the same reason.
S = M.SCIENCE; D0 = S['dock']; halls3 = unary_union([f for f in taken if f.distance(Point(500, 0)) < 170]); alley = max(parts(clean(Polygon(S['alley'])).difference(halls3)), key=lambda q: q.area); walls3 = [(q, r) for f in halls3.geoms if halls3.geom_type != 'Polygon' for ring in [list(orient(f, 1.0).exterior.coords)] for q, r in zip(ring, ring[1:]) if math.dist(q, r) > 2] if halls3.geom_type != 'Polygon' else [(q, r) for ring in [list(halls3.exterior.coords)] for q, r in zip(ring, ring[1:]) if math.dist(q, r) > 2]
def on_wall(d):      # move a door on to the wall nearest to it that faces the same way, and square it up
    best = None
    for a, c in walls3:
        l = math.dist(a, c); ux, uz = (c[0] - a[0]) / l, (c[1] - a[1]) / l; nx, nz = -uz, ux
        if nx * d[2] + nz * d[3] < 0: nx, nz = -nx, -nz
        if nx * d[2] + nz * d[3] < .9: continue
        q = LineString([a, c]); p = q.interpolate(q.project(Point(d[:2]))); far = p.distance(Point(d[:2]))
        if best is None or far < best[0]: best = (far, (round(p.x, 2), round(p.y, 2), round(nx, 4), round(nz, 4)))
    print('  door', d, '->', best); return best[1]
S = {**S, 'doors': {k: on_wall(d) for k, d in S['doors'].items()}}; nx, nz = S['doors']['dock'][2:]; tx, tz = nz, -nx; D0 = {**D0, 'mid': on_wall((*D0['mid'], nx, nz))[:2]}
doors3 = {k: [*d, round(height(d[0] + d[2] * 1.5, d[1] + d[3] * 1.5) + .06, 2)] for k, d in S['doors'].items()}; dy = round(height(D0['mid'][0] + nx * 4, D0['mid'][1] + nz * 4) + D0['up'], 2); doors3['dock'][4] = dy; ny = round(height(616.6, -12) + .62, 2); doors3['north'][4] = ny
slab3 = lambda x, z, nx, nz, w, d, y, run, r: porches.append(['dock', *(round(v, 2) for v in (x, z)), nx, nz, w, d, y, run, r, 0]); slab3(*D0['mid'], nx, nz, D0['w'], D0['d'], dy, .01, 7)
W2 = D0['w'] / 2; side = 1 if (tx * W2 < 0) else -1; ex, ez = D0['mid'][0] + tx * W2 * side + nx * 2.1, D0['mid'][1] + tz * W2 * side + nz * 2.1; slab3(ex, ez, round(tx * side, 4), round(tz * side, 4), 1.8, .01, dy, 2.1, 7); slab3(*S['doors']['north'], 6.4, 2.6, ny, 1.3, 4)
pads = [clean(box) for box in [Polygon([(d[0] + d[3] * a + d[2] * b, d[1] - d[2] * a + d[3] * b) for a, b in ((-w, -.3), (w, -.3), (w, out), (-w, out))]) for k, w, out in (('court', 4.4, 4.5), ('south', 4.6, 4.5), ('lane', 2.6, 11), ('north', 4.4, 9)) for d in [S['doors'][k]]]]
areas.append(('drive', list(alley.exterior.coords))); paved.append(alley); [(areas.append(('plaza', list(p.exterior.coords))), paved.append(p)) for p in pads]; trees = [t for t in trees[:-1] if min(alley.distance(Point(t[0], t[1])), *(p.distance(Point(t[0], t[1])) for p in pads)) > 1.2] + trees[-1:]
im3 = Image.new('L', (W, H)); d3 = ImageDraw.Draw(im3); [d3.polygon([(x - X0, z - Z0) for x, z in p.exterior.coords], fill=1) for p in (alley, *pads)]; im3 = np.array(im3); ground[(im3 == 1) & (ground != HOUSE)] = PATH; props['lamp'] = [q for q in props['lamp'] if not alley.contains(Point(q[0], q[1])) and all(not p.contains(Point(q[0], q[1])) for p in pads)]
fronts['Engineering/Geosciences Building'] = {'doors': doors3, 'dock': [*D0['mid'], nx, nz, D0['w'], D0['d'], dy, round(dy - D0['up'], 2)], 'steps': [round(ex, 2), round(ez, 2), round(tx * side, 4), round(tz * side, 4)]}
next(b for b in blds if b.get('n') == M.SCIENCE['front'][0])['d'] = tuple(doors3['south'])
# ---------- LATE CHANGES ----------
# These come after the trees are planted, so that no tree anywhere else moves.
def late(paths=(), plazas=(), houses=(), beds1=(), lawns=(), trees_off=(), gap=1.2):
    """Paint new ground, and take away the trees and lamps that stood there."""
    global trees; im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); draw = lambda gs, v: [d.polygon([(x - X0, z - Z0) for x, z in q.exterior.coords], fill=v) for g in gs for q in parts(g)]
    draw(lawns, 5); draw(plazas, 1); draw(paths, 1); draw(beds1, 2); draw(houses, 3); im = np.array(im)
    for v, k in ((5, LAWN), (1, PATH), (2, BED), (3, HOUSE)): ground[im == v] = k
    for k, gs in (('plaza', plazas), ('plaza', paths)): [(areas.append((k, list(q.exterior.coords))), paved.append(q)) for g in gs for q in parts(g)]
    [beds.append(list(q.exterior.coords)[:-1]) for g in beds1 for q in parts(g)]; taken.extend(q for g in houses for q in parts(g)); off = unary_union([*paths, *plazas, *houses, *beds1, *trees_off]).buffer(gap); hit = lambda q: off.contains(Point(q[0], q[1]))
    trees = [t for t in trees[:-1] if not hit(t)] + trees[-1:]
    for k in ('lamp', 'bench', 'rack', 'bin', 'tall'): props[k] = [q for q in props[k] if not hit(q)]
def crop(g, kinds, reroute=()):
    """Stop roads and paths where they reach a new building."""
    global roads; out = []
    for r in roads:
        l = LineString(r['p'])
        if r['k'] not in kinds or not l.intersects(g): out.append(r); continue
        out += [{**r, 'p': list(q.coords)} for q in getattr(l.difference(g), 'geoms', [l.difference(g)]) if q.length > 9]
    roads = out
# Carrier Library's new wings.
Lb = M.LIBRARY; new1 = next(g for g in lib_ghosts if g.contains(Point(M.lib(60, 50))) and g.contains(Point(M.lib(60, 80)))); old1 = [g for g in lib_ghosts if g is not new1]
taken = [t for t in taken if not any(t is g or t.equals(g) for g in old1)] + [clean(Polygon(Lb['old']))]
l_at, l_box = framed(Lb['mid'], Lb['axis']); ring1 = lambda r0, r1, a0, a1: clean(Polygon([l_at(r1 * math.sin(a), r1 * math.cos(a)) for a in np.linspace(a0, a1, 30)] + [l_at(r0 * math.sin(a), r0 * math.cos(a)) for a in np.linspace(a1, a0, 30)]))
was = unary_union(old1).difference(new1).difference(Polygon(Lb['old'])); im2 = Image.new('L', (W, H)); d2 = ImageDraw.Draw(im2); [d2.polygon([(x - X0, z - Z0) for x, z in q.exterior.coords], fill=1) for q in parts(was)]; ground[(np.array(im2) == 1) & (ground == HOUSE)] = LAWN
crop(new1.buffer(1.6), ('walk', 'lane', 'trail', 'aisle'))
ly = Lb['y']; level(ring1(26, 33.9, -.02, 1.40), ly - .06, 2.4); level(ring1(36.6, 41, -.05, 1.45), ly - .86, 3); gy = ly + Lb['low']; jones1 = l_box(-27.1, 19.4, -70, -55.3); level(jones1, gy - .04, 6); level(l_box(19.4, 24, -58, -30), gy + .2, 5)
walk1 = ring1(33.4, 40.5, -.12, 1.62).union(l_box(-15.5, 1, 36, 40.5)).difference(new1); jones2 = l_box(-27.1, 19.4, -69, -55.3); side1 = LineString([l_at(34.6, 2), l_at(37.5, -9), l_at(33, -20), l_at(27, -34), l_at(24.5, -50), l_at(24, -64), l_at(17, -66)]).buffer(1.5)
late(plazas=[walk1, jones2], paths=[side1.difference(new1.buffer(.3)).difference(jones2), LineString([l_at(-4, -69), l_at(-2.6, -74.5)]).buffer(3.2, cap_style='flat')], houses=[new1], trees_off=[new1.buffer(1.8)]); props['lamp'] += [[round(v, 2) for v in l_at(41.6 * math.sin(a), 41.6 * math.cos(a))] for a in (.2, .62, 1.04, 1.4)] + [[round(v, 2) for v in l_at(*q)] for q in ((-25, -70.2), (17, -70.2))]
note('the new library', Lb['mid'], Lb['axis'], ly, arc=list(Lb['arc']), r=Lb['r'], low=Lb['low'], tops=Lb['tops'], cols=[[round(32.75 * math.sin(a), 2), round(32.75 * math.cos(a), 2), .36, 12] for a in np.linspace(.08, 1.30, 9)], walls=[])
# The land bridge over Driver Drive: a long bank for the path, with the road going through it.
B0 = M.LANDBRIDGE; (bax, baz), (bbx, bbz) = B0['a'], B0['b']; bl = math.dist(B0['a'], B0['b']); bux, buz = (bbx - bax) / bl, (bbz - baz) / bl; T0 = (gx - bax) * bux + (gz - baz) * buz; D1 = -(gx - bax) * buz + (gz - baz) * bux; b_at = lambda t, d: (bax + bux * t - buz * d, baz + buz * t + bux * d)
nat0 = land.copy(); bya, byb = round(height(*B0['a']), 2), round(height(*B0['b']), 2); road_y = bya + (byb - bya) * T0 / bl; line0 = LineString([q[:2] for q in B0['path']]); at0 = [line0.project(Point(q[:2])) for q in B0['path']]; box0 = line0.bounds; dp, yp = np.full(land.shape, 1e3), np.zeros(land.shape)
for j, i in np.argwhere((gx > box0[0] - 45) & (gx < box0[2] + 45) & (gz > box0[1] - 45) & (gz < box0[3] + 60)): q = Point(gx[j, i], gz[j, i]); dp[j, i] = line0.distance(q); yp[j, i] = np.interp(line0.project(q), at0, [v[2] for v in B0['path']])
fill = np.where(dp < 900, yp - np.maximum(dp - B0['half'], 0) * B0['fall'], -1e3); hc = B0['h']; crown = B0['crown']; yc = bya + (byb - bya) * crown / bl + hc + .1
fall1 = np.where(T0 <= crown, np.minimum(bya + (byb - bya) * T0 / bl + hc + .25, yc), yc - (T0 - crown) * (yc - byb) / (bl - crown)); fill = np.where((T0 > 9) & (T0 < bl) & (abs(D1) < 30), np.maximum(fill, fall1 - np.maximum(abs(D1) - 10.5, 0) * .42), fill)
wd, wt, wy1 = zip(*B0['wall']); face_t, face_y = np.interp(D1, wd, wt), np.interp(D1, wd, wy1); q1 = T0 - face_t; inner = (D1 > wd[0] - 1) & (D1 < wd[-1] + 1); fill = np.where(inner & (q1 > 0) & (q1 < 14), np.maximum(fill, face_y + .06 * q1), fill)
new0 = np.maximum(land, fill); front = road_y + np.maximum(abs(D1 + .4) - 9.6, 0) * .62; side0 = (abs(D1) < 34) & (T0 > -34) & (q1 < CELL * 1.15); new0 = np.where(side0, np.minimum(new0, front), new0)
on_road = (abs(D1) < 7.6) & (((T0 > -34) & (T0 < CELL)) | ((T0 > bl) & (T0 < bl + 30))); new0 = np.where(on_road, np.where(T0 < 0, road_y * np.clip((T0 + 34) / 24, 0, 1) + nat0 * (1 - np.clip((T0 + 34) / 24, 0, 1)), road_y * np.clip((bl + 30 - T0) / 20, 0, 1) + nat0 * (1 - np.clip((bl + 30 - T0) / 20, 0, 1))), new0); land[:] = new0
tunnels.append({'n': 'Driver Drive', 'a': B0['a'], 'b': B0['b'], 'ya': bya, 'yb': byb, 'w': B0['w'], 'h': hc, 'k': 'road', 'crown': crown, 'rim': round(yc - .1, 2), 'face': [list(q) for q in B0['wall']]})
out0 = Polygon([b_at(.2, -6), b_at(bl - .2, -6), b_at(bl - .2, 6), b_at(.2, 6)]); top0 = Polygon([b_at(.2, -8), b_at(bl - .2, -8), b_at(bl - .2, 8), b_at(.2, 8)]); lane0 = line0.buffer(3.3); crop_n = []
for r in roads:
    if r.get('n') != 'Driver Drive': crop_n.append(r); continue
    q = LineString(r['p']).difference(out0); crop_n += [{**r, 'p': list(g.coords)} for g in getattr(q, 'geoms', [q]) if g.length > .5]
roads = crop_n; dd = LineString([(371.7, 347.1), (380.7, 378.5), (384.2, 392.3), (389.5, 413.5), b_at(bl, 0), (404.6, 471.2), (412, 499)]).offset_curve(-5.4); dd = dd if dd.distance(Point(b_at(20, 5.4))) < 1.5 else LineString([(371.7, 347.1), (380.7, 378.5), (384.2, 392.3), (389.5, 413.5), b_at(bl, 0), (404.6, 471.2), (412, 499)]).offset_curve(5.4)
late(lawns=[top0.difference(lane0)], paths=[g for g in parts(dd.buffer(1.05, cap_style='flat').difference(top0))], trees_off=[Polygon([b_at(-12, -23), b_at(-12, 25), b_at(bl + 3, 14), b_at(bl + 3, -14)]), line0.buffer(5)], gap=1.6)
for d in range(8, int(line0.length), 21): q, e = line0.interpolate(d), line0.interpolate(d + .5); ox, oz = (e.y - q.y) / .5, -(e.x - q.x) / .5; props['tall'].append([round(q.x + ox * 4.4, 2), round(q.y + oz * 4.4, 2), round(math.atan2(-ox, -oz), 2)])
# The stairs up to King Hall.
flights = []; kd = [[], []]; drop_steps = [((384.8, -13.4), (412.6, .8)), ((379.6, 41.7), (410.8, 33.7))]; roads = [r for r in roads if not (r['k'] == 'steps' and any(math.dist(r['p'][0], a) < 1 and math.dist(r['p'][-1], b) < 1 for a, b in drop_steps)) and not (r['k'] == 'walk' and any(math.dist(r['p'][0], a) < 1 and math.dist(r['p'][-1], b) < 1 for a, b in (((412.6, .8), (416.2, 2.8)), ((410.8, 33.7), (413.2, 32.8)))))]
for q in M.KING_STEPS:
    (tx0, tz0), (nx0, nz0), w0, foot = q['top'], q['way'], q['w'], q['foot']; ky0 = M.KING['y']; fy = height(*foot); n0 = round((ky0 - fy) / .155); m0 = max(1, round(n0 / 7)); each = [n0 // m0 + (i < n0 % m0) for i in range(m0)]; far = math.dist(q['top'], foot); run0 = .38 if far > 24 else .34; rest0 = max(1.2, (far - n0 * run0) / max(1, m0 - 1)) if m0 > 1 else 0
    level(Polygon(q['pave']).convex_hull, ky0 - .03, 2.2); s0k, y1 = 0, ky0; prof = [(tx0 - nx0 * 1.5, tz0 - nz0 * 1.5, ky0 - .03), (tx0 + nx0 * .2, tz0 + nz0 * .2, ky0 - .35)]; rec = {'top': [tx0, tz0], 'way': [nx0, nz0], 'w': w0, 'run': run0, 'f': []}
    for i, m in enumerate(each):
        porches.append(['kstep', round(tx0 + nx0 * s0k, 2), round(tz0 + nz0 * s0k, 2), nx0, nz0, w0, .01 if not i else round(rest0, 2), round(y1, 2), round(m * run0, 2), m, 0]); s1k = s0k + (rest0 if i else 0); s2k = s1k + m * run0; y2 = y1 - m * .155; rec['f'].append([round(s1k, 2), round(s2k, 2), round(y1, 2), round(y2, 2), m])
        prof += [(tx0 + nx0 * s1k, tz0 + nz0 * s1k, y1 - .45), (tx0 + nx0 * s2k, tz0 + nz0 * s2k, y2 - .45)]; s0k, y1 = s2k, y2
    prof += [(tx0 + nx0 * (s0k + .5), tz0 + nz0 * (s0k + .5), y1 - .04), (tx0 + nx0 * (s0k + 5), tz0 + nz0 * (s0k + 5), None)]; slope_to(prof, out=5, half=w0 / 2 + 1.2); rec['l'] = round(s0k, 2); rec['lots'] = n0; flights.append(rec); print('King Hall stairs', n0, 'steps in', m0, 'flights,', round(s0k, 1), 'm long, landings', round(rest0, 1))
    strip0 = LineString([q['top'], (tx0 + nx0 * (s0k + 1.8), tz0 + nz0 * (s0k + 1.8))]).buffer(w0 / 2 + .35, cap_style='flat'); link0 = LineString([(tx0 + nx0 * s0k, tz0 + nz0 * s0k), foot]).buffer(w0 / 2, cap_style='flat') if math.dist((tx0 + nx0 * s0k, tz0 + nz0 * s0k), foot) > .3 else strip0; kd[0] += [strip0, link0]; kd[1].append(clean(Polygon(q['pave']).convex_hull))
off2 = unary_union(kd[0]).buffer(1); handrails[:] = [q for q in handrails if not off2.contains(LineString(q).interpolate(.5, normalized=True))]
late(paths=kd[0], plazas=kd[1], trees_off=[g.buffer(1.4) for g in kd[0]]); fronts['the stairs to King Hall'] = {'mid': [405.0, 14.0], 'yaw': 0, 'y': ky0, 'flights': flights}
# No bank stands higher than the wall of a parking deck beside it.
for f in deck_shapes:
    k = next(b['k'] for b in blds if b.get('k') and Polygon(b['p']).buffer(.5).contains(f)); top1 = k['y'] + k['h'] * (k['n'] - 1) + .55; x0, z0, x1, z1 = f.bounds; worst = 0
    for j, i in np.argwhere((gx > x0 - 16) & (gx < x1 + 16) & (gz > z0 - 16) & (gz < z1 + 16)):
        q = Point(gx[j, i], gz[j, i]); d = f.distance(q); lim = top1 + max(0, d - 2.6) * .42; worst = max(worst, land[j, i] - lim); land[j, i] = min(land[j, i], lim)
    if worst > .3: print('  bank cut back beside a deck by', round(float(worst), 1), 'm at', [round(v) for v in f.centroid.coords[0]])
# Carrier Drive's sidewalk meets the kerb: no grass between them on the way up to the bridge.
late(paths=[Polygon([*[(x + ox, z + oz) for (x, z), ox, oz in [(q, 0, 5.0) for q in M.CARRIER['west']]], *[(q[0], q[1] + 8.6) for q in reversed(M.CARRIER['west'])]]).buffer(0)], gap=.3)
# Nothing stands on a path. Trees, lamps, benches and racks that ended up on one step off it by the nearest side.
ways3 = [(LineString(r['p']), r['w'] / 2) for r in roads if r['k'] not in ('stream', 'rail', 'pad') and len(r['p']) > 1]; ways_idx = STRtree([l for l, _ in ways3]); boxes3 = [Point(M.court(a, b)).buffer(1.6) for a, b in M.COURTYARD['trees']] + [Point(-230.1, -578.4).buffer(1.6), Point(-226.7, -574.4).buffer(1.6)]
def on_way(x, z, r):
    q = Point(x, z); return next((ways3[k] for k in ways_idx.query(q.buffer(9)) if ways3[k][0].distance(q) < ways3[k][1] + r), None)
def step_off(x, z, r):
    for _ in range(4):
        w = on_way(x, z, r)
        if not w: return x, z
        q = w[0].interpolate(w[0].project(Point(x, z))); dx, dz = x - q.x, z - q.y; d = math.hypot(dx, dz)
        if d < .05: e = w[0].interpolate(min(w[0].project(q) + .4, w[0].length)); f = w[0].interpolate(max(w[0].project(q) - .4, 0)); dx, dz = -(e.y - f.y), e.x - f.x; d = math.hypot(dx, dz) or 1
        k = w[1] + r + .1; x, z = q.x + dx / d * k, q.y + dz / d * k
    return None if on_way(x, z, r) else (x, z)
moved = gone = 0; kept = []
for t in trees[:-1]:
    if not on_way(t[0], t[1], .3 + .3 * t[3]) or any(b.contains(Point(t[:2])) for b in boxes3): kept.append(t); continue
    q = step_off(t[0], t[1], .7 + .4 * t[3])
    if q and not any(f.contains(Point(q)) for f in taken): kept.append((*q, t[2], t[3])); moved += 1
    else: gone += 1
trees = kept + trees[-1:]
for k, r in (('lamp', .25), ('bench', .5), ('rack', .9), ('bin', .4), ('tall', .35), ('pole', .3), ('callbox', .3)):
    out = []
    for q in props[k]:
        if not on_way(q[0], q[1], r * .5): out.append(q); continue
        c = step_off(q[0], q[1], r); moved += bool(c); gone += not c
        if c: out.append([round(c[0], 2), round(c[1], 2), *q[2:]])
    props[k] = out
print('trees and fittings moved off paths', moved, 'taken away', gone)
print('trees', len(trees))

# ---------- WRITE ----------
flat = lambda ps: [round(v * 10) for q in ps for v in q]
def rows(ps):                                         # keep each list of points short: whole decimetres, each as the step from the last
    out = []; a = b = 0
    for q in ps: x, z = round(q[0] * 10), round(q[1] * 10); out += [x - a, z - b]; a, b = x, z
    return out
def pack_b(b):
    o = {k: v for k, v in b.items() if k not in ('p', 'rv')}; o['p'] = rows(b['p'])
    if 'rv' in b: o['rv'] = [v for x, y, z in b['rv'] for v in (round(x * 10), round(y * 100), round(z * 10))]
    return o
b2 = [pack_b(b) for b in blds]
# A driveway to one house is narrower than a service road, and stops at the curb (js/ground.js paints the curb across it). This comes late, so it moves no trees.
on_campus = unary_union(campus); narrow = [r for r in roads if r.get('d') and LineString(r['p']).length < 60 and not on_campus.intersects(LineString(r['p']))]
for r in roads:      # the curb runs across every private drive and back lane away from campus
    if r['k'] == 'lane' and not on_campus.intersects(LineString(r['p'])): r['d'] = 1
    else: r.pop('d', None)
for r in narrow: r['w'] = min(r['w'], 3.6)
tar_now = [LineString(r['p']).buffer(r['w'] / 2 + .3) for r in roads if r['k'] in ('street', 'lane', 'aisle', 'freeway')] + [clean(p) for k, p in areas if k in ('parking', 'drive')]; tar_idx = STRtree(tar_now)
for r in narrow:
    l = LineString(r['p']); x0, z0, x1, z1 = (int(v) for v in l.buffer(4).bounds)
    for j in range(max(0, z0 - Z0), min(ground.shape[0], z1 - Z0 + 2)):
        for i in range(max(0, x0 - X0), min(ground.shape[1], x1 - X0 + 2)):
            if ground[j, i] == TAR and l.distance(Point(i + X0 + .5, j + Z0 + .5)) < 3.6: q = Point(i + X0 + .5, j + Z0 + .5); ground[j, i] = TAR if any(tar_now[t].contains(q) for t in tar_idx.query(q)) else LAWN
print('driveways made narrower', len(narrow))
line = lambda r: {'k': r['k'], 'w': round(r['w'], 1), 'p': rows(r['p']), **({'n': r['n']} if r['n'] else {}), **({'two': 1} if r['two'] else {}), **({'m': 1} if r.get('m') else {}), **({'d': 1} if r.get('d') else {})}
spot = lambda b: {k: ([round(v, 2) for v in b[k]] if isinstance(b[k], tuple) else round(b[k], 2) if isinstance(b[k], float) else b[k]) for k in b if k != 'id'}
marks = []
for n, lat, lon, kind, text, *turn in LANDMARKS: x, z = place(lat, lon); marks.append({'n': n, 'x': round(x, 1), 'z': round(z, 1), 'k': kind, 't': text, **({'turn': turn[0]} if turn else {}), **({'hide': 1} if n in HIDDEN else {}), **({'bed': M.JIMMY_BED} if kind == 'bigjimmy' else {})})
world = {'made': 'tools/build_world.py', 'credit': 'Map data © OpenStreetMap contributors (ODbL). Elevation: USGS 3DEP via Terrain Tiles.', 'sea': SEA, 'origin': L0, 'kx': KX, 'ky': KY, 'size': [X0, X1, Z0, Z1, CELL],
         'sections': [{'n': n, 't': d, 'g': GROUNDS.get(n, [])} for n, (d, _) in SECTIONS.items()], 'roads': [line(r) for r in roads if LineString(r['p']).intersects(inside)], 'areas': [{'k': k, 'p': rows(p)} for k, p in areas if clean(p).intersects(inside)],
         'crossings': [rows(c) for c in crossings], 'campus': [rows(c.exterior.coords) for c in campus], 'buildings': b2, 'lakes': [{'y': l['y'], 'p': rows(l['p'].simplify(.2).exterior.coords)} for l in lakes], 'bridges': [spot(b) for b in bridges], 'tunnels': [spot(t) for t in tunnels], 'marks': marks, 'porches': porches, 'stadium': stadium, 'urec': urec_front, 'overpass': overpass, 'fronts': fronts, 'castle': M.CASTLE, 'lakeside': {'wall': M.LAKE['wall'], 'top': M.LAKE['top'], 'stones': M.LAKE['stones'], 'road': [q[:2] for q in M.LAKE['road']['path']]}, 'court': M.COURT, 'shelters': M.SHELTERS, 'underpass': {k: M.MAIN[k] for k in ('west', 'east', 'w', 'h', 'street', 'plaza', 'court', 'stairs')} | {'mid': M.MAIN['mid'], 'yaw': round(math.atan2(-M.MAIN['axis'][1], M.MAIN['axis'][0]), 5)}, 'kerbs': [rows(q) for q in kerbs], 'handrails': [rows(q) for q in handrails], 'shrubs': [[k, round(x, 1), round(z, 1), s] for k, x, z, s in M.SHRUBS], 'props': props, 'fields': fields, 'arbor': {k: v for k, v in M.ARBOR.items() if k != 'clear'}, 'golf': golf}
hoods = {}      # each neighborhood's houses go in a file of their own. world.json only says where the neighborhoods are
for n in HOUSES: hoods.setdefault(HOUSES[n]['hood'], {})[n] = fronts.pop(n)
for old in OUT.glob('hood-*.json'): old.unlink()
world['hoods'] = []
for k, hs2 in hoods.items():
    (OUT / f'hood-{k}.json').write_text(json.dumps(hs2, separators=(',', ':'))); xs, zs = zip(*(h['mid'] for h in hs2.values())); cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2; world['hoods'].append({'k': k, 'x': round(cx), 'z': round(cz), 'r': round(max(math.hypot(x - cx, z - cz) for x, z in zip(xs, zs)) + 20)}); print('hood', k, len(hs2), 'houses')
(OUT / 'world.json').write_text(json.dumps(world, separators=(',', ':'), ensure_ascii=False))
q = np.clip(np.round(land * 50), -30000, 30000).astype('<i2'); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]
# Mown grass: all of the Quad, a wide strip beside every path, and a narrow one through the woods. This comes last, so it doesn't move any trees.
zz, xx = np.mgrid[0:ground.shape[0], 0:ground.shape[1]]; from_quad = np.hypot(xx + X0 + 500, zz + Z0 + 470)
ground[(ground == ROUGH) & ((walk < 10) | (from_quad < 330))] = LAWN; ground[(ground == WOOD) & (walk < 4)] = LAWN
# How far each square metre is from the nearest hard edge, worked out from shapes four times finer. Grass keeps clear of it, so no blade stands on a path.
Q4 = 4; fine = Image.new('1', (W * Q4, H * Q4)); fd = ImageDraw.Draw(fine); T4 = lambda ps: [((x - X0) * Q4, (z - Z0) * Q4) for x, z in ps]
def solid(g):
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type == 'Polygon' and not q.is_empty: fd.polygon(T4(q.exterior.coords), fill=1)
for r in roads:
    if r['k'] != 'stream': solid(LineString(r['p']).buffer((r['w'] + {'walk': .1, 'street': .7, 'lane': .4, 'aisle': .4, 'trail': -.3, 'rail': 0}.get(r['k'], .1)) / 2, quad_segs=4))
for k, p in areas:
    if k in ('parking', 'court', 'sand', 'track', 'pool', 'plaza', 'apron', 'gravel', 'drive', 'pavers'): solid(clean(p))
for f in taken: solid(f.buffer(.12))
for g in paved: solid(g)
for g in greens:
    for q in parts(g): fd.polygon(T4(q.exterior.coords), fill=0)
hard1 = np.array(fine); edge = np.zeros((H, W), 'f4')
for r0 in range(0, H, 240):
    a0, a1 = max(r0 - 3, 0), min(r0 + 243, H); part1 = hard1[a0 * Q4:a1 * Q4]; sd = distance_transform_edt(~part1) - distance_transform_edt(part1); near = (sd[1::Q4, 1::Q4] + sd[2::Q4, 1::Q4] + sd[1::Q4, 2::Q4] + sd[2::Q4, 2::Q4]) / 4 / Q4; r1b = min(r0 + 240, H); edge[r0:r1b] = near[r0 - a0:r1b - a0]
edge = np.clip(edge, -.6, 1)
for f in [f for f in deck_shapes]:      # inside a parking deck there is no ground at all: the floors take its place
    x0, z0, x1, z1 = (int(v) for v in f.bounds)
    for j in range(z0 - Z0 - 2, z1 - Z0 + 3):
        for i in range(x0 - X0 - 2, x1 - X0 + 3): q = Point(i + X0 + .5, j + Z0 + .5); sd1 = -f.exterior.distance(q) if f.contains(q) else f.distance(q); edge[j, i] = min(edge[j, i], -.6 - min(max(.5 - sd1, 0), 1))
edge = np.round((np.round(edge, 1) + 1.6) / 2.6 * 255).astype('u1')
(OUT / 'terrain.dat').write_bytes(gzip.compress(d.tobytes(), 9, mtime=0)); (OUT / 'ground.dat').write_bytes(gzip.compress(ground.astype('u1').tobytes() + edge.tobytes(), 9, mtime=0))
a = np.zeros(len(trees), dtype=[('x', '<i2'), ('z', '<i2'), ('k', 'u1'), ('s', 'u1')])
for k, (x, z, kind, s) in enumerate(trees): a[k] = (round(x * 10), round(z * 10), kind, round(s * 100))
(OUT / 'trees.dat').write_bytes(gzip.compress(a.tobytes(), 9, mtime=0))
for f in sorted(OUT.iterdir()): print(f'{f.name:12s} {f.stat().st_size / 1024:7.0f} KB')
