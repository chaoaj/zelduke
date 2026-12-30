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
import massing as M

HERE = Path(__file__).parent; OUT = HERE.parent / 'data'; OUT.mkdir(exist_ok=True)
X0, X1, Z0, Z1, CELL, SEA = -1280, 1280, -1520, 1840, 2.5, 380.0      # SEA: metres above sea level that the game calls y = 0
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
roads, areas, sports = [], [], []
span = {b['id'] for b in bridges}; inside = Polygon([(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)])
for i, t, p in ways:
    if len(p) < 2: continue
    h = t.get('highway'); under = t.get('tunnel')
    if h and i not in span and i != 336018026 and not (under == 'yes' and h in WALKS):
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
def emit(f, ref, bottom, eave, lh, wall, roof, shape, name=None, sec=None, owner=None, door=None, under=False, sides=None):
    """Write down one block: an outline with one roof. Returns its record."""
    f = orient(f, 1.0); ring = list(f.exterior.coords)[:-1]; rec = {'g': round(ref, 2), 'e': round(eave, 2), 'b': round(bottom, 2), 'lh': round(lh, 2), 'w': wall, 'r': roof}
    if name: rec['n'] = name
    if sec: rec['s'] = sec
    if owner: rec['o'] = owner
    if door: rec['d'] = [round(v, 2) for v in door]
    if under: rec['u'] = 1
    slope = 0.62 if roof == 'tile' else 0.32 if roof in ('white', 'light') else 0.5
    if shape == 'gable':
        q = sides or as_box(f)
        if q: rec['rv'], rec['ri'], ring, tops = gable_roof(q, eave, slope if roof in ('white', 'light') else 0.62); rec['t'] = [round(v, 2) for v in tops]
        else: shape = 'hip'
    if shape == 'hip': rec['rv'], rec['ri'] = hip_roof(f, slope, 8.5 if roof in ('grey', 'slate') and f.area > 1200 else 6.4 if roof in ('tile', 'blue') else 5.2)
    if shape == 'level': _, rec['ri'] = tri(f, [0] * (1 + len(f.interiors))); rec['f'] = 1
    rec['p'] = ring; blds.append(rec); return rec
def seats(f, dist, low, high, slope, ref, **more):
    """Rows of seats that climb away from something. dist says how far each point is from the front row."""
    f = orient(f, 1.0); ring = list(f.exterior.coords)[:-1]; V, I = [], []; top = lambda x, z: max(ref + min(low + max(dist(x, z), 0) * slope, high), height(x, z) + 0.15); bx0, bz0, bx1, bz1 = f.bounds; G = 3.0; eave = ref + high
    for ix0 in np.arange(bx0, bx1, G):                                   # cut into small squares, so the seats curve smoothly
        for iz0 in np.arange(bz0, bz1, G):
            for q in parts(f.intersection(Polygon([(ix0, iz0), (ix0 + G, iz0), (ix0 + G, iz0 + G), (ix0, iz0 + G)]))):
                if q.area < 0.02: continue
                v, ix = tri(orient(q, 1.0), [0] * (1 + len(q.interiors))); m = len(V); V += [(x, top(x, z) - eave, z) for x, _, z in v]; I += [m + j for j in ix]
    blds.append({'p': ring, 'g': round(ref, 2), 'e': round(eave, 2), 'b': round(min(height(*q) for q in ring) - 1.2, 2), 'lh': 3.4, 'w': 'stand', 'r': 'flat', 'rv': V, 'ri': I, 't': [round(top(*q), 2) for q in ring], **more}); taken.append(f)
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
def gabled(f, ref, low, angle, mid, blocks, name, sec, wall, roof, lh, door):
    for k, (x0, x1, z0, z1, lv) in enumerate(blocks):
        q = back([(x1, z0), (x1, z1), (x0, z1), (x0, z0)], angle, mid); g = clean(Polygon(q)); q = q if Polygon(q).exterior.is_ccw else [q[1], q[0], q[3], q[2]]
        emit(g, ref, low, ref + lv * lh, lh, wall, roof, 'gable', sides=q, **({'name': name, 'sec': sec, 'door': door} if k == 0 else {'owner': name}))

porches = []; paved = []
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
small = [(Point(x, z), *rest) for x, z, *rest in M.SMALL]
for i, t, p in raw:
    f = clean(p).simplify(0.18)
    if f.area < 14 or not inside.buffer(-12).contains(f): continue
    n = t.get('name'); n = NAME_BY_ID.get(i, RENAME.get(n, n)); b = t['building']
    if n and n.isdigit(): n = None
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
    door = front_door(f, hs); ref = door[4] if door else float(np.median(hs)); top = max(ref + lv * lh, high + max(1, lv - 1) * lh * 0.8); taken.append(f); bottom = low - 1.2
    if n in M.PORCH: f, door = porch(n, f, ref, top, bottom, lh)
    if n: used_names[n] = used_names.get(n, 0) + 1
    if wall == 'stand':
        ground0 = min(height(*q) for q in field.exterior.coords); far = lambda x, z: field.distance(Point(x, z)) - 4; front = clean(Polygon(M.PLECKER))
        for k, g in enumerate(sorted(parts(f.difference(front)), key=lambda g: -g.area)):
            if g.area > 30: seats(g, far, 1.1, 19, 0.46, ground0, **({'n': n, 's': sec} if not k else {'o': n}))
        for g in parts(f.intersection(front)):
            if g.area < 30: continue
            y = np.median([height(*q) for q in g.exterior.coords]); emit(g, y, y - 4, y + 10, 5, 'brick', 'flat', 'level', owner=n)
            for pts, h0, h1, *k in M.PLECKER_TOP: emit(drawn(pts, h1), y, y - 4, y + h1, h1 / 3, k[0], k[1], k[2], owner=n)
            emit(drawn(M.PRESS_BOX, 24), ground0, ground0, ground0 + 24, 4, 'pale', 'flat', 'level', owner=n)
        continue
    if n in M.PINWHEELS:
        q = as_box(f.minimum_rotated_rectangle); ang = 27.5; mid = (f.centroid.x, f.centroid.y); w = turned(f, ang, mid); xs, zs = [a for a, _ in w], [b for _, b in w]; near = lambda axis, v: [q for q in w if abs(q[axis] - v) < 2.2]
        T, B, R, L = near(1, min(zs)), near(1, max(zs)), near(0, max(xs)), near(0, min(xs)); lo, hi = lambda q, a: min(c[a] for c in q), lambda q, a: max(c[a] for c in q)
        blocks = [(lo(B, 0), hi(B, 0), max(zs) - 27, max(zs), 4), (lo(T, 0), hi(T, 0), min(zs), min(zs) + 25, 4), (max(xs) - 19, max(xs), lo(R, 1), hi(R, 1), 4), (min(xs), min(xs) + 15, lo(L, 1), hi(L, 1), 2)]
        gabled(f, ref, bottom, ang, mid, blocks, n, sec, 'dark', 'brown', 2.9, door); continue
    if n in M.GABLES: ang, mid, wall, roof, blocks = M.GABLES[n]; gabled(f, ref, bottom, ang, mid, blocks, n, sec, wall, roof, 3.1, door); continue
    # Cut out the wings that differ, then build what is left. The biggest piece carries the name.
    rest = f
    for pts, lv2, h2, *k in M.CUT.get(n, []):
        c = clean(Polygon(pts))
        for g in parts(rest.intersection(c)):
            if g.area > 6: emit(clean(g).simplify(0.1), ref, bottom, max(ref + h2, high + 2.5), h2 / lv2, *k, owner=n)
        rest = rest.difference(c.buffer(0.02))
    for k, g in enumerate(sorted((g for g in parts(rest) if g.area > 6), key=lambda g: -g.area)): emit(clean(g), ref, bottom, top, lh, wall, roof, shape, **({'name': n, 'sec': sec, 'door': door if wall != 'deck' else None} if not k else {'owner': n}))
    if n in M.INSET: d, h0, h1, *k = M.INSET[n]; emit(clean(f.buffer(-d, join_style='mitre')), ref + h0, ref + h0 - 1, ref + h1, 4, *k, owner=n)
    for pts, h0, h1, *k in M.ADD.get(n, []):
        g = drawn(pts, h1); floors = max(1, round((h1 - h0) / 4.2)); emit(g, ref + h0, bottom if not h0 else ref + h0 - (0 if n == 'Holland Yates Hall' and h0 < 6 else 1), ref + h1, (h1 - h0) / floors, *k, owner=n, under=n == 'Holland Yates Hall' and 0 < h0 < 6)
        if not h0: taken.append(g)
refs = {}
for n, sec, pts, lv, h0, h1, wall, roof, shape in M.EXTRA:
    f = drawn(pts, h1); hs = [height(*q) for q in f.exterior.coords]; owner = sec if not n and sec not in SECTIONS else None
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
order = {'lawn': 0, 'wood': 1, 'track': 2, 'infield': 3, 'pitch': 4, 'turf': 4}; areas.sort(key=lambda a: order.get(a[0], 5))
AREA = {'practice': LAWN, 'lawn': LAWN, 'wood': WOOD, 'parking': TAR, 'court': COURT, 'sand': COURT, 'football': TURF, 'turf': TURF, 'pitch': LAWN, 'diamond': LAWN, 'track': COURT, 'infield': TURF, 'pool': WET, 'plaza': PATH}
for k, p in areas: dr.polygon(T(p), fill=AREA[k])
def stroke(p, w, c):
    q = T(p); dr.line(q, fill=c, width=max(1, round(w * 2)), joint='curve')
    for x, y in (q[0], q[-1]): dr.ellipse([x - w, y - w, x + w, y + w], fill=c)
for r in sorted(roads, key=lambda r: {'stream': 0, 'trail': 1, 'walk': 2, 'steps': 2}.get(r['k'], 3)):
    stroke(r['p'], r['w'] + (0.5 if r['k'] in ('walk', 'street') else 0), {'stream': WET, 'rail': BED, 'walk': PATH, 'steps': PATH, 'trail': PATH}.get(r['k'], TAR))
for f in taken: dr.polygon(T(f.buffer(0.5).exterior.coords), fill=HOUSE)
for l in lakes: dr.polygon(T(l['p'].exterior.coords), fill=WET)
for p in paved: dr.polygon(T(p.exterior.coords), fill=PATH)
for b in bridges + tunnels: stroke([b['a'], b['b']], 0.5, PATH) if b in tunnels else None
ground = np.array(im)[::2, ::2]

# ---------- LAMPS, BENCHES, GOALS AND EVERYTHING ELSE THAT STANDS ON THE GROUND ----------
# Bike racks, bus stops, power poles, steps and solar panels are where the map says. Lamps and benches follow the campus paths by rule.
props = {k: [] for k in ('lamp', 'bench', 'rack', 'shelter', 'pole', 'flood', 'uprights', 'goal', 'hockey', 'hoop', 'flag', 'net', 'fence', 'solar', 'mast', 'chimney', 'tank', 'jet', 'board')}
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
on_campus = unary_union([c.buffer(0) for c in campus]); spots = {}
def roomy(x, z, gap):
    a, b = int(x // 20), int(z // 20); return all(math.hypot(x - q[0], z - q[1]) > gap for i in (a - 1, a, a + 1) for j in (b - 1, b, b + 1) for q in spots.get((i, j), ()))
def line_up(what, every, gap, off, only=lambda r: True):
    for l, r in walks if what != 'street' else [(LineString(r['p']), r) for r in roads if r['k'] == 'street' and r['w'] < 14]:
        if not only(r) or l.length < 9: continue
        n = max(1, round(l.length / every))
        for k in range(n):
            d = (k + 0.5) * l.length / n; q, e = l.interpolate(d), l.interpolate(min(d + 0.5, l.length)); dx, dz = e.x - q.x, e.y - q.y; m = math.hypot(dx, dz) or 1; side = 1 if k % 2 else -1; o = r['w'] / 2 + off; x, z = q.x - dz / m * o * side, q.y + dx / m * o * side
            if not within_map((x, z)) or not on_campus.contains(Point(x, z)) or kind(x, z) not in (LAWN, ROUGH, WOOD) or not clear_of(x, z, 1.6) or not roomy(x, z, gap): continue
            spots.setdefault((int(x // 20), int(z // 20)), []).append((x, z)); props['bench' if what == 'bench' else 'lamp'].append(r1(x, z, math.atan2(q.x - x, q.y - z)) if what == 'bench' else r1(x, z))
line_up('walk', 27, 17, 0.9, lambda r: r['k'] == 'walk'); line_up('street', 34, 20, 1.5); line_up('bench', 60, 7, 0.75, lambda r: r['k'] == 'walk')

for sport, p in sports:
    f = clean(p); q = as_box(f)
    if not q or not within_map(f.centroid.coords[0], 10): continue
    L, B = math.dist(q[0], q[1]), math.dist(q[1], q[2]); u = ((q[1][0] - q[0][0]) / L, (q[1][1] - q[0][1]) / L); v = (-u[1], u[0]); cx, cz = f.centroid.coords[0]; at = lambda a, b: (cx + u[0] * a + v[0] * b, cz + u[1] * a + v[1] * b); yaw = math.atan2(u[0], u[1])
    main = p == next(p2 for i2, t2, p2 in ways if t2.get('name') == 'Zane Showker Field')
    if sport in ('soccer', 'field_hockey', 'american_football', 'tennis', 'pickleball', 'basketball', 'beachvolleyball', 'volleyball'): fields.append({'k': 'stadium' if main else sport, 'a': r1(cx, cz, u[0], u[1], L, B)})
    if sport == 'american_football':
        for e in (-1, 1): props['uprights'].append(r1(*at(e * min(L / 2 - 0.5, 54.9), 0), yaw + (math.pi if e > 0 else 0)))
    elif sport in ('soccer', 'field_hockey') and L > 40:
        for e in (-1, 1): props['goal' if sport == 'soccer' else 'hockey'].append(r1(*at(e * (L / 2 + 0.2), 0), yaw + (math.pi if e > 0 else 0)))
    elif sport == 'basketball' and L > 12:
        for e in (-1, 1): props['hoop'].append(r1(*at(e * (L / 2 - 0.6), 0), yaw + (math.pi if e > 0 else 0)))
    elif sport in ('tennis', 'pickleball') and L < 45: props['net'].append(r1(*at(0, -B * 0.46), *at(0, B * 0.46), 1.0))
    elif 'volleyball' in sport: props['net'].append(r1(*at(0, -B * 0.44), *at(0, B * 0.44), 2.4))
    if sport == 'tennis' and L < 45:
        for e in (-1, 1): props['fence'].append(r1(*at(e * (L / 2 + 0.8), -B * 0.5), *at(e * (L / 2 + 0.8), B * 0.5), 3))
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
props['chimney'] = [r1(*q) for q in M.CHIMNEYS]; props['mast'] = [r1(*q) for q in M.MASTS]; props['tank'] = [r1(*q) for q in M.TANKS]; props['jet'] = [r1(x, z, next(l['y'] for l in lakes if l['p'].contains(Point(x, z)))) for x, z in M.JETS]
props['flag'] = [r1(*q) for q in M.FLAGS]; props['board'] = [r1(*a, *b, lo, hi) for a, b, lo, hi in M.SCOREBOARDS]
print('grounds', {k: len(v) for k, v in props.items() if v}, '| fields', len(fields))

# ---------- TREES ----------
hard = ~np.isin(ground, (ROUGH, LAWN, WOOD)); clear = distance_transform_edt(~hard); house = distance_transform_edt(ground != HOUSE); walk = distance_transform_edt(ground != PATH); wet = distance_transform_edt(ground != WET)
oncampus = np.zeros_like(ground, bool); ci = Image.new('L', (W, H)); cd = ImageDraw.Draw(ci)
for c in campus: cd.polygon([(x - X0, z - Z0) for x, z in c.exterior.coords], fill=1)
oncampus = np.array(ci) > 0; open_pitch = Image.new('L', (W, H)); od = ImageDraw.Draw(open_pitch)
for k, p in areas:
    if k in ('pitch', 'turf', 'practice', 'diamond', 'football', 'infield', 'track', 'court'): od.polygon([(x - X0, z - Z0) for x, z in clean(p).buffer(3).exterior.coords], fill=1)
for i, t, p in ways:
    if t.get('leisure') == 'stadium' and len(p) > 3: od.polygon([(x - X0, z - Z0) for x, z in p], fill=1)
for b in bridges: od.line([(b['a'][0] - X0, b['a'][1] - Z0), (b['b'][0] - X0, b['b'][1] - Z0)], fill=1, width=int(b['w'] + 8))
for t in tunnels: od.line([(q[0] - X0, q[1] - Z0) for q in (along(t['a'], t['b'], -14), along(t['b'], t['a'], -14))], fill=1, width=12)
for k, v in props.items():
    for q in v if k not in ('net', 'fence', 'solar', 'board') else []: od.ellipse([q[0] - X0 - 2.5, q[1] - Z0 - 2.5, q[0] - X0 + 2.5, q[1] - Z0 + 2.5], fill=1)
    for q in v if k in ('fence', 'solar', 'board') else []: od.line([(q[0] - X0, q[1] - Z0), (q[2] - X0, q[3] - Z0)], fill=1, width=5)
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
for n, lat, lon, kind, text in LANDMARKS: x, z = place(lat, lon); marks.append({'n': n, 'x': round(x, 1), 'z': round(z, 1), 'k': kind, 't': text, **({'bed': M.JIMMY_BED} if kind == 'bigjimmy' else {})})
world = {'made': 'tools/build_world.py', 'credit': 'Map data © OpenStreetMap contributors (ODbL). Elevation: USGS 3DEP via Terrain Tiles.', 'sea': SEA, 'origin': L0, 'kx': KX, 'ky': KY, 'size': [X0, X1, Z0, Z1, CELL],
         'sections': [{'n': n, 't': d, 'g': GROUNDS.get(n, [])} for n, (d, _) in SECTIONS.items()], 'roads': [line(r) for r in roads if LineString(r['p']).intersects(inside)], 'areas': [{'k': k, 'p': rows(p)} for k, p in areas if clean(p).intersects(inside)],
         'crossings': [rows(c) for c in crossings], 'campus': [rows(c.exterior.coords) for c in campus], 'buildings': b2, 'lakes': [{'y': l['y'], 'p': rows(l['p'].simplify(.2).exterior.coords)} for l in lakes], 'bridges': [spot(b) for b in bridges], 'tunnels': [spot(t) for t in tunnels], 'marks': marks, 'porches': porches, 'props': props, 'fields': fields}
(OUT / 'world.json').write_text(json.dumps(world, separators=(',', ':'), ensure_ascii=False))
q = np.clip(np.round(land * 50), -30000, 30000).astype('<i2'); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]
(OUT / 'terrain.dat').write_bytes(gzip.compress(d.tobytes(), 9, mtime=0)); (OUT / 'ground.dat').write_bytes(gzip.compress(ground.astype('u1').tobytes(), 9, mtime=0))
a = np.zeros(len(trees), dtype=[('x', '<i2'), ('z', '<i2'), ('k', 'u1'), ('s', 'u1')])
for k, (x, z, kind, s) in enumerate(trees): a[k] = (round(x * 10), round(z * 10), kind, round(s * 100))
(OUT / 'trees.dat').write_bytes(gzip.compress(a.tobytes(), 9, mtime=0))
for f in sorted(OUT.iterdir()): print(f'{f.name:12s} {f.stat().st_size / 1024:7.0f} KB')
