"""Puts the campus map in a folder of its own, campus-map/, for use in other projects. It copies the parts of Zelduke that draw the world and
leaves out Bowers, the story, the people and the menus. It also writes two plain versions for other tools:
  campus.glb       ground, roads, water and buildings as simple shapes, for Godot, Blender, Unity and others
  campus.geojson   buildings, roads, paths, lakes and landmarks as flat outlines, for p5.js, Python and map programs
Run it after a change to the map:   pip install numpy pillow mapbox_earcut   then   python3 tools/pack_map.py
"""
import gzip, io, json, math, re, shutil, struct
from pathlib import Path
import numpy as np
from PIL import Image
import mapbox_earcut as earcut

ROOT = Path(__file__).resolve().parent.parent; FROM, OUT = ROOT / 'tools/campus-map', ROOT / 'campus-map'

# ---------- THE THREE.JS VERSION ----------
START = ['materials', 'world', 'land', 'buildings', 'marks', 'props', 'plants', 'shrubs', 'sky', 'post', 'far', 'cubes', 'regions']
def gather():
    need, queue = {}, [ROOT / f'js/{n}.js' for n in START] + [ROOT / 'ranger/textures.js']
    while queue:
        f = queue.pop()
        if f in need: continue
        need[f] = f.read_text(); queue += [(f.parent / m).resolve() for m in re.findall(r"(?:from |import\()'(\.[^']+)'", need[f])]
    for d in ('js', 'data', 'lib', 'fonts'): shutil.rmtree(OUT / d, ignore_errors=True)
    for f, s in need.items():
        shared = f.parent.name == 'ranger'; to = OUT / 'js' / ('shared' if shared else '') / f.name; to.parent.mkdir(parents=True, exist_ok=True); to.write_text(s.replace("'../ranger/", "'./shared/"))
    for d in ('data', 'lib', 'fonts'): shutil.copytree(ROOT / d, OUT / d, ignore=shutil.ignore_patterns('titan.dat'))      # the Titan belongs to the game, not the map
    for f in [*FROM.iterdir(), ROOT / 'LICENSE']:
        if f.exists(): shutil.copy(f, OUT / f.name)
    print(len(need), 'scripts')

# ---------- READ THE WORLD ----------
W = json.loads((ROOT / 'data/world.json').read_text()); X0, X1, Z0, Z1, CELL = W['size']; NX, NZ = int((X1 - X0) / CELL) + 1, int((Z1 - Z0) / CELL) + 1
def points(a): return (np.cumsum(np.array(a, float).reshape(-1, 2), 0) / 10).tolist()
d = np.frombuffer(gzip.decompress((ROOT / 'data/terrain.dat').read_bytes()), '<i2').reshape(NZ, NX).astype(float); d[:, 0] = np.cumsum(d[:, 0]); LAND = np.cumsum(d, 1) / 50
g = np.frombuffer(gzip.decompress((ROOT / 'data/ground.dat').read_bytes()), 'u1'); COVER = g[:len(g) // 2].reshape(Z1 - Z0, X1 - X0)

# ---------- GEOJSON ----------
def geojson():
    lonlat = lambda q: [round(W['origin']['lon'] + q[0] / W['kx'], 7), round(W['origin']['lat'] - q[1] / W['ky'], 7)]; out = []
    def add(kind, geometry, pts, **more): c = [lonlat(q) for q in pts]; out.append({'type': 'Feature', 'properties': {'kind': kind, **{k: v for k, v in more.items() if v not in (None, '')}}, 'geometry': {'type': geometry, 'coordinates': [c + c[:1]] if geometry == 'Polygon' else c if geometry == 'LineString' else c[0]}})
    for l in W['lakes']: add('lake', 'Polygon', points(l['p']), level=round(l['y'] + W['sea'], 1))
    for r in W['roads']:
        k = r['k']; add('path' if k in ('walk', 'steps', 'trail') else 'rail' if k == 'rail' else 'stream' if k == 'stream' else 'road', 'LineString', points(r['p']), name=r.get('n'), type=k, width=r['w'])
    for b in W['buildings']: add('building', 'Polygon', points(b['p']), name=b.get('n') if b.get('s') else None, section=b.get('s'), part_of=b.get('o') if b.get('o') in NAMED else None, height=round(b['e'] - b['g'], 1), ground=round(b['g'] + W['sea'], 1), wall=b['w'], roof=b['r'])
    for m in W['marks']:
        if not m.get('hide'): add('landmark', 'Point', [(m['x'], m['z'])], name=m['n'], about=m['t'])
    (OUT / 'campus.geojson').write_text(json.dumps({'type': 'FeatureCollection', 'attribution': W['credit'], 'features': out}, ensure_ascii=False, separators=(',', ':'))); print(len(out), 'outlines')
NAMED = {b['n'] for b in W['buildings'] if b.get('s')}

# ---------- GLB ----------
WALL = dict(stone='a9aba8', brick='85594b', dark='7a5446', tan='c2ae8b', pale='cdc6b6', deck='b9b3a7', stand='a9a7a6', glass='7f95a3', metal='d3d6d8', buff='b98f5e', white='d9d6cc', bronze='54403a', cream='d8d0bc', greydeck='968f84', brickdeck='a06a52', bronzeglass='6f6458', aggregate='b0aaa0', charcoal='666a66', panel='e6dcc6', blueglass='6d86a4', cobrick='80574b', limestone='d8d1be', stucco='e2ddd0', umber='7f6350', creamrib='e8e0c6', tanrib='b7aa92', zinc='a5abae', curtain='b9c0c2', siding='dcd6c8')
ROOF = dict(tile='a05f47', slate='6d727a', brown='75614f', flat='a29f98', light='bdb6a8', blue='4a6076', teal='4c8f8c', grey='76747b', white='d9d9d5', bronze='5a463e', purple='450084', cobalt='2f4f8f', rust='8a5a44')
COLOURS = ['7f9150', '7a9a4a', '56683a', '5f8a4c', 'b9b2a4', '5b5d61', '6b675f', '58809a', '6f7f7a', '7b746b']      # one for each kind of ground, in the order of KIND in js/world.js
linear = lambda h: [((c / 255 + .055) / 1.055) ** 2.4 if c > 10.3 else c / 255 / 12.92 for c in bytes.fromhex(h)]
def glb():
    blob, views, access, meshes, nodes = bytearray(), [], [], [], []
    def put(a, target, kind, comp, box=False):
        while len(blob) % 4: blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, 'target': target}); blob.extend(a.tobytes()); e = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a), 'type': kind}
        if a.dtype == np.uint8: e['normalized'] = True
        if box: e['min'], e['max'] = a.min(0).tolist(), a.max(0).tolist()
        access.append(e); return len(access) - 1
    def mesh(name, P, I, mat, N=None, UV=None, C=None):
        P = np.array(P, '<f4'); at = {'POSITION': put(P, 34962, 'VEC3', 5126, True)}
        if N is not None: at['NORMAL'] = put(np.array(N, '<f4'), 34962, 'VEC3', 5126)
        if UV is not None: at['TEXCOORD_0'] = put(np.array(UV, '<f4'), 34962, 'VEC2', 5126)
        if C is not None: at['COLOR_0'] = put(np.array(np.round(np.c_[C, np.ones(len(C))] * 255), 'u1'), 34962, 'VEC4', 5121)
        meshes.append({'name': name, 'primitives': [{'attributes': at, 'indices': put(np.array(I, '<u4'), 34963, 'SCALAR', 5125), 'material': mat}]}); nodes.append({'name': name, 'mesh': len(meshes) - 1})
    # The ground: a corner every 10 metres, with a picture of streets, paths and grass on it.
    s = int(10 / CELL); xs, zs = np.arange(0, NX, s), np.arange(0, NZ, s); H = LAND[np.ix_(zs, xs)]; GX, GZ = np.meshgrid(X0 + xs * CELL, Z0 + zs * CELL); P = np.stack([GX, H, GZ], -1).reshape(-1, 3); gz, gx = np.gradient(H, 10.0); N = np.stack([-gx, np.ones_like(H), -gz], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); UV = np.stack([(GX - X0) / (X1 - X0), (GZ - Z0) / (Z1 - Z0)], -1).reshape(-1, 2)
    n, m = len(xs), len(zs); a = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).reshape(-1); mesh('Ground', P, np.stack([a, a + n, a + 1, a + 1, a + n, a + n + 1], 1).reshape(-1), 0, N.reshape(-1, 3), UV)
    for k, l in enumerate(W['lakes']):
        q = np.array(points(l['p'])); t = earcut.triangulate_float64(q, np.array([len(q)], 'u4')).reshape(-1, 3); e1, e2 = q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]; flip = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0] > 0; t[flip] = t[flip][:, ::-1]; mesh(f'Lake {k + 1}', np.c_[q[:, 0], np.full(len(q), l['y']), q[:, 1]], t.reshape(-1), 2, np.tile([0, 1, 0], (len(q), 1)))
    # Buildings: walls from the outline, and the roof as it is stored. Each named hall is a thing of its own, and the rest of town is one.
    halls = {}
    for b in W['buildings']:
        key = b['n'] if b.get('s') else b.get('o') if b.get('o') in NAMED else 'Town'; V, C = halls.setdefault(key, ([], [])); p = points(b['p']); n = len(p); tops = b.get('t') or [b['e'] + (0 if b.get('rv') else .6)] * n; wc, rc = linear(b.get('tint', '#' + WALL.get(b['w'], 'cccccc'))[1:]), linear(b.get('rtint', '#' + ROOF.get(b['r'], '888888'))[1:])
        for i in range(n): (x0, z0), (x1, z1) = p[i], p[(i + 1) % n]; t0, t1 = tops[i], tops[(i + 1) % n]; V += [(x0, b['b'], z0), (x0, t0, z0), (x1, b['b'], z1), (x1, b['b'], z1), (x0, t0, z0), (x1, t1, z1)]; C += [wc] * 6
        rv = [(b['rv'][k] / 10, b['e'] + b['rv'][k + 1] / 100, b['rv'][k + 2] / 10) for k in range(0, len(b['rv']), 3)] if b.get('rv') else [(x, b['e'], z) for x, z in p]
        for k in range(0, len(b['ri']), 3):
            t = [rv[j] for j in b['ri'][k:k + 3]]
            if (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) < 0: t = [t[0], t[2], t[1]]      # roofs face the sky
            V += t; C += [rc] * 3
    for name, (V, C) in sorted(halls.items()):
        V = np.array(V, float); T = V.reshape(-1, 3, 3); N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); keep = (l := np.linalg.norm(N, axis=1)) > 1e-6; N = np.repeat(N[keep] / l[keep, None], 3, 0); Q, I = np.unique(np.round(np.c_[T[keep].reshape(-1, 3), N, np.array(C).reshape(-1, 3, 3)[keep].reshape(-1, 3)], 4), axis=0, return_inverse=True); mesh(name, Q[:, :3], I.reshape(-1), 1, Q[:, 3:6], None, Q[:, 6:])
    im = Image.fromarray(COVER, 'P'); im.putpalette([c for h in COLOURS for c in bytes.fromhex(h)]); im = im.convert('RGB').resize((1536, 2016), Image.LANCZOS); buf = io.BytesIO(); im.save(buf, 'JPEG', quality=88)
    while len(blob) % 4: blob.append(0)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': buf.tell()}); blob.extend(buf.getvalue()); mat = lambda name, **k: {'name': name, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 1, **k}}
    J = {'asset': {'version': '2.0', 'generator': 'tools/pack_map.py', 'copyright': W['credit']}, 'scene': 0, 'scenes': [{'name': 'Campus', 'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': access, 'bufferViews': views, 'materials': [mat('Ground', baseColorTexture={'index': 0}), mat('Buildings'), mat('Water', baseColorFactor=[*linear('4f7f97'), 1], roughnessFactor=.2)], 'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': [{'bufferView': len(views) - 1, 'mimeType': 'image/jpeg'}]}
    while len(blob) % 4: blob.append(0)
    J['buffers'] = [{'byteLength': len(blob)}]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    (OUT / 'campus.glb').write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob); print(len(nodes), 'things in the GLB')

OUT.mkdir(exist_ok=True); gather(); geojson(); glb(); print(f"{sum(f.stat().st_size for f in OUT.rglob('*') if f.is_file()) / 1e6:.1f} MB in {OUT.name}/")
