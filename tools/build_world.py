#!/usr/bin/env python3
"""Turn map data into the game's world. Run it again after changing places.py or the source files.

    pip install numpy scipy shapely mapbox_earcut pillow
    python3 tools/build_world.py

Reads   tools/source/osm.json.gz   streets, paths, buildings, water (OpenStreetMap, ODbL)
        tools/source/dem.dat       ground heights every 5 m, gzipped (USGS 3D Elevation Program, via Terrain Tiles)
Writes  data/world.json, data/terrain.dat, data/ground.dat, data/trees.dat

Everything is in metres. x runs east, z runs south, and (0, 0) is 38.43425 N, 78.8685 W, beside I-81.
"""
import gzip, json, math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from shapely.geometry import Polygon, Point, LineString, MultiPolygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
from shapely import set_precision
import mapbox_earcut as earcut
from places import RENAME, NAME_BY_ID, SECTIONS, GROUNDS, LANDMARKS

HERE = Path(__file__).parent; OUT = HERE.parent / 'data'; OUT.mkdir(exist_ok=True)
X0, X1, Z0, Z1, CELL, SEA = -1280, 1280, -1520, 1520, 2.5, 380.0      # SEA: metres above sea level that the game calls y = 0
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
dem = np.cumsum(np.frombuffer(gzip.open(HERE / 'source/dem.dat').read(), dtype='<i2').reshape(633, 521).astype(np.int64), axis=1) / 20.0 - SEA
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

# Tunnels. a, b: the two mouths. The land above stays, and the game cuts openings where the tunnel meets the slope.
tunnels = []
def along(a, b, d): l = math.dist(a, b); return (a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l)
A, B = (-62.7, -0.6), (-46.1, 31.6); tunnels.append({'n': 'Duke Dog Alley', 'a': along(A, B, -1), 'b': along(A, B, 50.5), 'w': 4.2, 'h': 3.0})
for t in tunnels:
    t['ya'], t['yb'] = height(*along(t['a'], t['b'], -3)), height(*along(t['b'], t['a'], -3))
    # level the ground just outside each mouth, so nobody trips on the way in
    for c, y, away in ((t['a'], t['ya'], t['b']), (t['b'], t['yb'], t['a'])):
        for k in range(0, 9):
            q = along(c, away, -k); d = np.hypot(gx - q[0], gz - q[1]); w = np.clip((3.6 - d) / 1.6, 0, 1) * (1 - k / 9); land[:] = land * (1 - w) + y * w

# ---------- BRIDGES ----------
ROAD_W = {'motorway': 11.5, 'motorway_link': 6, 'trunk': 13, 'trunk_link': 6, 'primary': 13.5, 'primary_link': 6, 'secondary': 12, 'secondary_link': 6, 'tertiary': 10.5, 'tertiary_link': 6, 'residential': 8.2, 'unclassified': 8, 'service': 5.6, 'track': 3.2,
          'footway': 2.4, 'path': 1.7, 'cycleway': 3, 'pedestrian': 5, 'steps': 2.6}
WALKS = {'footway', 'path', 'cycleway', 'pedestrian', 'steps', 'track'}
bridges = []
for i, t, p in ways:
    if not t.get('bridge') or not (t.get('highway') or t.get('railway')): continue
    a, b = p[0], p[-1]
    if not all(X0 + 5 < q[0] < X1 - 5 and Z0 + 5 < q[1] < Z1 - 5 for q in p): continue
    a2, b2 = along(a, b, -3), along(b, a, -3); ya, yb = height(*a2), height(*b2); n = 14
    dip = max(ya + (yb - ya) * k / n - height(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n + 1))
    if dip < 1.3: continue
    w = ROAD_W.get(t.get('highway'), 4.5) + (3 if t.get('highway') in ('primary', 'secondary', 'tertiary') else 0.8)
    bridges.append({'n': t.get('name', 'Footbridge'), 'a': a2, 'b': b2, 'ya': ya, 'yb': yb, 'w': w, 'k': 'rail' if t.get('railway') else 'walk' if t.get('highway') in WALKS else 'road', 'id': i}); print(f"bridge {t.get('name', t.get('highway') or 'rail'):28s} drop {dip:.1f} m")

# ---------- ROADS AND GROUND ----------
roads, areas = [], []
span = {b['id'] for b in bridges}; inside = Polygon([(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)])
for i, t, p in ways:
    if len(p) < 2: continue
    h = t.get('highway'); under = t.get('tunnel')
    if h and i not in span and not (under == 'yes' and h in WALKS):
        w = ROAD_W.get(h)
        if not w: continue
        if t.get('service') == 'parking_aisle': w = 6
        if t.get('oneway') == 'yes' and h in ('residential', 'service', 'tertiary'): w *= 0.75
        kind = 'steps' if h == 'steps' else 'walk' if h in ('footway', 'cycleway', 'pedestrian') and t.get('surface') not in ('dirt', 'ground', 'gravel', 'fine_gravel') else 'trail' if h in WALKS else 'aisle' if t.get('service') == 'parking_aisle' else 'lane' if h == 'service' else 'freeway' if h == 'motorway' else 'street'
        if h in WALKS and len(p) > 3 and p[0] == p[-1] and t.get('amenity') is None and h == 'pedestrian': areas.append(('plaza', p))
        roads.append({'k': kind, 'w': w, 'n': t.get('name') if h not in ('service',) else None, 'p': p, 'two': h in ('primary', 'secondary', 'tertiary', 'trunk') and t.get('oneway') != 'yes', 's': t.get('surface', '')})
    elif t.get('railway') == 'rail' and i not in span: roads.append({'k': 'rail', 'w': 4, 'n': None, 'p': p, 'two': False, 's': ''})
    elif t.get('waterway') in ('stream', 'canal', 'ditch', 'drain') and not under: roads.append({'k': 'stream', 'w': 3.4 if 'Run' in t.get('name', '') else 1.8, 'n': None, 'p': p, 'two': False, 's': ''})
    if len(p) > 3 and p[0] == p[-1] and 'building' not in t:
        k = None; sport = t.get('sport', '')
        if t.get('amenity') == 'parking' and t.get('parking', 'surface') == 'surface': k = 'parking'
        elif t.get('leisure') == 'pitch': k = {'tennis': 'court', 'basketball': 'court', 'volleyball': 'sand', 'beachvolleyball': 'sand', 'american_football': 'football', 'baseball': 'diamond', 'softball': 'diamond'}.get(sport, 'pitch')
        elif t.get('leisure') == 'track': k = 'track'
        elif t.get('leisure') == 'swimming_pool': k = 'pool'
        elif t.get('natural') == 'wood': k = 'wood'
        elif t.get('natural') == 'sand': k = 'sand'
        elif t.get('landuse') in ('grass', 'recreation_ground', 'cemetery') or t.get('leisure') in ('park', 'golf_course', 'dog_park') or t.get('golf'): k = 'lawn'
        elif t.get('name') == 'Edith J. Carrier Arboretum': k = 'wood'
        if k: areas.append((k, p))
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

used_names = {}; blds = []; doors_to = [(LineString(r['p']), 1 if r['k'] in ('walk', 'plaza', 'steps') else 1.6) for r in roads if r['k'] in ('walk', 'steps', 'street', 'lane', 'aisle', 'trail')]
tree_idx = STRtree([l for l, _ in doors_to])
look = {n: (s, *v) for s, (_, m) in SECTIONS.items() for n, v in m.items()}
raw = [(i, t, p) for i, t, p in ways if 'building' in t and len(p) > 3 and t['building'] not in ('roof', 'construction')]
for r in src['RR']:
    if 'building' in r[1]: raw += [(r[0], r[1], unpack(m[2])) for m in r[2] if m[2] and m[0] == 'outer']
# Hartman Hall is not in the map data yet. This outline is read off JMU's map by eye, so treat it as a placeholder.
raw.append((-1, {'building': 'university', 'name': 'Hartman Hall'}, [(-452, 110), (-424, 98), (-407, 137), (-418, 142), (-412, 156), (-429, 163), (-452, 110)]))
field = clean(next(p for i, t, p in ways if t.get('name') == 'Zane Showker Field'))
taken = []
for i, t, p in raw:
    f = clean(p).simplify(0.18)
    if f.area < 14 or not inside.buffer(-12).contains(f): continue
    n = t.get('name'); n = NAME_BY_ID.get(i, RENAME.get(n, n)); b = t['building']
    if n and n.isdigit(): n = None
    if n == 'Harrison Hall' and f.area < 60: n = None
    s = look.get(n); lv = int(float(t.get('building:levels', 0) or 0)); area = f.area
    if s: sec, lv, wall, roof = s
    else:
        sec = None; home = b in ('house', 'detached', 'residential', 'terrace', 'shed', 'garage', 'static_caravan') or (b == 'yes' and area < 330) or b == 'dormitory'
        if b == 'shed' or area < 45: lv, wall, roof = 1, 'siding', 'slate'
        elif home: lv, wall, roof = lv or 2, random.choice(['siding', 'siding', 'brick', 'siding']), random.choice(['slate', 'slate', 'brown'])
        elif b == 'apartments': lv, wall, roof = lv or 3, random.choice(['siding', 'brick']), 'slate' if area < 1500 else 'flat'
        elif b == 'church': lv, wall, roof = 2, 'brick', 'slate'
        elif 'arking' in (n or '') or b in ('parking', 'garage'): lv, wall, roof = lv or 4, 'deck', 'flat'
        else: lv, wall, roof = lv or (1 if area > 900 else 2), random.choice(['brick', 'tan', 'pale']), 'flat'
    lh = {'stone': 3.9, 'pale': 4.0, 'tan': 3.6, 'deck': 3.1, 'siding': 2.9, 'stand': 3.4}.get(wall, 3.6 if sec else 3.2)
    if wall in ('brick', 'pale', 'tan') and lv == 1 and not sec: lh = 5.0
    f = orient(f, 1.0); ring = list(f.exterior.coords)[:-1]; hs = [height(x, z) for x, z in ring]; low, high = min(hs), max(hs)
    # The front door: the long wall nearest a path, facing outwards.
    best = None
    for k in range(len(ring)):
        a, c = ring[k], ring[(k + 1) % len(ring)]; l = math.dist(a, c)
        if l < 2.6: continue
        mx, mz = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2; nx, nz = (c[1] - a[1]) / l, -(c[0] - a[0]) / l; q = Point(mx + nx * 2, mz + nz * 2)
        if f.contains(q): continue
        j = tree_idx.nearest(q); score = doors_to[j][0].distance(q) * doors_to[j][1] - min(l, 14) * 0.45 + abs(height(q.x, q.y) - np.median(hs)) * 1.2
        if best is None or score < best[0]: best = (score, mx, mz, nx, nz, height(mx + nx * .6, mz + nz * .6))
    ref = best[5] if best else float(np.median(hs)); eave = max(ref + lv * lh, high + max(1, lv - 1) * lh * 0.8)
    rec = {'p': ring, 'g': round(ref, 2), 'e': round(eave, 2), 'b': round(low - 1.2, 2), 'lh': lh, 'w': wall, 'r': roof}
    if n: rec['n'] = n
    if sec: rec['s'] = sec
    if best and wall not in ('stand', 'deck'): rec['d'] = [round(v, 2) for v in best[1:6]]
    if wall == 'stand':
        # Seats climb away from the field.
        V, I, foot = [], [], f; ground = min(height(*q) for q in field.exterior.coords)
        rise = lambda d: ground + 1.1 + min(max(d - 4, 0) * 0.46, 17)
        bx0, bz0, bx1, bz1 = foot.bounds; G = 3.0                      # cut the footprint into small squares, so the seats curve smoothly
        for ix0 in np.arange(bx0, bx1, G):
            for iz0 in np.arange(bz0, bz1, G):
                for q in parts(foot.intersection(Polygon([(ix0, iz0), (ix0 + G, iz0), (ix0 + G, iz0 + G), (ix0, iz0 + G)]))):
                    if q.area < 0.02: continue
                    v, ix = tri(orient(q, 1.0), [0] * (1 + len(q.interiors))); m = len(V); V += [(x, max(rise(field.distance(Point(x, z))), height(x, z) + 0.15) - eave, z) for x, _, z in v]; I += [m + j for j in ix]
        rec['rv'], rec['ri'] = V, I; rec['t'] = [round(max(rise(field.exterior.distance(Point(q))), height(*q) + .15), 2) for q in ring]
    elif roof != 'flat':
        slope = 0.62 if roof == 'tile' else 0.5; width = 2 * f.area / max(1, f.length) * 2; rec['rv'], rec['ri'] = hip_roof(f, slope, 6.4 if roof == 'tile' else 5.2)
    else:
        v, ix = tri(f, [0] * (1 + len(f.interiors))); rec['ri'] = ix
    blds.append(rec); taken.append(f)
    if n: used_names[n] = used_names.get(n, 0) + 1
missing = [n for n in look if n not in used_names]; print('buildings', len(blds), '| named JMU buildings', sum('s' in b for b in blds), '| not in the map data:', missing)

# ---------- WHAT COVERS THE GROUND (one square metre each) ----------
W, H = X1 - X0, Z1 - Z0; im = Image.new('L', (W * 2, H * 2)); dr = ImageDraw.Draw(im); T = lambda ps: [((x - X0) * 2, (z - Z0) * 2) for x, z in ps]
ROUGH, LAWN, WOOD, TURF, PATH, TAR, HOUSE, WET, COURT, BED = range(10)
for c in campus: dr.polygon(T(c.exterior.coords), fill=LAWN)
for f in taken: dr.polygon(T(f.buffer(16).exterior.coords), fill=LAWN)
order = {'lawn': 0, 'wood': 1, 'track': 2, 'infield': 3, 'pitch': 4}; areas.sort(key=lambda a: order.get(a[0], 5))
AREA = {'lawn': LAWN, 'wood': WOOD, 'parking': TAR, 'court': COURT, 'sand': COURT, 'football': TURF, 'pitch': LAWN, 'diamond': LAWN, 'track': COURT, 'infield': TURF, 'pool': WET, 'plaza': PATH}
for k, p in areas: dr.polygon(T(p), fill=AREA[k])
def stroke(p, w, c):
    q = T(p); dr.line(q, fill=c, width=max(1, round(w * 2)), joint='curve')
    for x, y in (q[0], q[-1]): dr.ellipse([x - w, y - w, x + w, y + w], fill=c)
for r in sorted(roads, key=lambda r: {'stream': 0, 'trail': 1, 'walk': 2, 'steps': 2}.get(r['k'], 3)):
    stroke(r['p'], r['w'] + (0.5 if r['k'] in ('walk', 'street') else 0), {'stream': WET, 'rail': BED, 'walk': PATH, 'steps': PATH, 'trail': PATH}.get(r['k'], TAR))
for f in taken: dr.polygon(T(f.buffer(0.5).exterior.coords), fill=HOUSE)
for l in lakes: dr.polygon(T(l['p'].exterior.coords), fill=WET)
for b in bridges + tunnels: stroke([b['a'], b['b']], 0.5, PATH) if b in tunnels else None
ground = np.array(im)[::2, ::2]

# ---------- TREES ----------
hard = ~np.isin(ground, (ROUGH, LAWN, WOOD)); clear = distance_transform_edt(~hard); house = distance_transform_edt(ground != HOUSE); walk = distance_transform_edt(ground != PATH); wet = distance_transform_edt(ground != WET)
oncampus = np.zeros_like(ground, bool); ci = Image.new('L', (W, H)); cd = ImageDraw.Draw(ci)
for c in campus: cd.polygon([(x - X0, z - Z0) for x, z in c.exterior.coords], fill=1)
oncampus = np.array(ci) > 0; open_pitch = Image.new('L', (W, H)); od = ImageDraw.Draw(open_pitch)
for k, p in areas:
    if k in ('pitch', 'diamond', 'football', 'infield', 'track', 'court'): od.polygon([(x - X0, z - Z0) for x, z in clean(p).buffer(3).exterior.coords], fill=1)
for i, t, p in ways:
    if t.get('leisure') == 'stadium' and len(p) > 3: od.polygon([(x - X0, z - Z0) for x, z in p], fill=1)
for b in bridges: od.line([(b['a'][0] - X0, b['a'][1] - Z0), (b['b'][0] - X0, b['b'][1] - Z0)], fill=1, width=int(b['w'] + 8))
for t in tunnels: od.line([(q[0] - X0, q[1] - Z0) for q in (along(t['a'], t['b'], -14), along(t['b'], t['a'], -14))], fill=1, width=12)
noplay = np.array(open_pitch) > 0
rnd = np.random.default_rng(1908); noise = gaussian_filter(rnd.random((H // 8, W // 8)), 3); noise = (noise - noise.min()) / np.ptp(noise)
trees, buckets = [], {}
def room(x, z, gap):
    a, b = int(x // 6), int(z // 6)
    return all(math.hypot(x - q[0], z - q[1]) > gap for i in (a - 1, a, a + 1) for j in (b - 1, b, b + 1) for q in buckets.get((i, j), ()))
def plant(x, z, kind, s): trees.append((x, z, kind, s)); buckets.setdefault((int(x // 6), int(z // 6)), []).append((x, z))
quad = Point(-520, -525)
for _ in range(210000):
    x, z = rnd.uniform(X0 + 8, X1 - 8), rnd.uniform(Z0 + 8, Z1 - 8); i, j = int(x - X0), int(z - Z0); g = ground[j, i]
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
line = lambda r: {'k': r['k'], 'w': round(r['w'], 1), 'p': rows(r['p']), **({'n': r['n']} if r['n'] else {}), **({'two': 1} if r['two'] else {})}
spot = lambda b: {k: ([round(v, 2) for v in b[k]] if isinstance(b[k], tuple) else round(b[k], 2) if isinstance(b[k], float) else b[k]) for k in b if k != 'id'}
marks = []
for n, lat, lon, kind, text in LANDMARKS: x, z = place(lat, lon); marks.append({'n': n, 'x': round(x, 1), 'z': round(z, 1), 'k': kind, 't': text})
world = {'made': 'tools/build_world.py', 'credit': 'Map data © OpenStreetMap contributors (ODbL). Elevation: USGS 3DEP via Terrain Tiles.', 'sea': SEA, 'origin': L0, 'kx': KX, 'ky': KY, 'size': [X0, X1, Z0, Z1, CELL],
         'sections': [{'n': n, 't': d, 'g': GROUNDS.get(n, [])} for n, (d, _) in SECTIONS.items()], 'roads': [line(r) for r in roads if LineString(r['p']).intersects(inside)], 'areas': [{'k': k, 'p': rows(p)} for k, p in areas if clean(p).intersects(inside)],
         'crossings': [rows(c) for c in crossings], 'campus': [rows(c.exterior.coords) for c in campus], 'buildings': b2, 'lakes': [{'y': l['y'], 'p': rows(l['p'].simplify(.2).exterior.coords)} for l in lakes], 'bridges': [spot(b) for b in bridges], 'tunnels': [spot(t) for t in tunnels], 'marks': marks}
(OUT / 'world.json').write_text(json.dumps(world, separators=(',', ':'), ensure_ascii=False))
q = np.clip(np.round(land * 50), -30000, 30000).astype('<i2'); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]
(OUT / 'terrain.dat').write_bytes(gzip.compress(d.tobytes(), 9, mtime=0)); (OUT / 'ground.dat').write_bytes(gzip.compress(ground.astype('u1').tobytes(), 9, mtime=0))
a = np.zeros(len(trees), dtype=[('x', '<i2'), ('z', '<i2'), ('k', 'u1'), ('s', 'u1')])
for k, (x, z, kind, s) in enumerate(trees): a[k] = (round(x * 10), round(z * 10), kind, round(s * 100))
(OUT / 'trees.dat').write_bytes(gzip.compress(a.tobytes(), 9, mtime=0))
for f in sorted(OUT.iterdir()): print(f'{f.name:12s} {f.stat().st_size / 1024:7.0f} KB')
