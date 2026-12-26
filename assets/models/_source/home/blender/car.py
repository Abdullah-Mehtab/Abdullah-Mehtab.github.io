# ABOUTME: The car of the driving page, read from the model that page loads and turned into this house's colours. The model itself is never changed.
import json, os, struct
from things import *

MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), *['..'] * 5, 'play', 'game-assets', 'sabre-turbo.glb')
COLOURS = {
    'sabre_copper_red_metallic_paint': 'copper', 'sabre_warm_shadow_red_metallic_paint': 'copper', 'flush_amber_marker_lamp': 'yellow', 'deep_black_rubber': 'rubber',
    'aged_brushed_chrome': 'steel', 'warm_round_headlight_glass': 'bulb', 'attached_smoked_reflective_glass': 'black', 'attached_sabre_front_windshield_black_glass': 'black',
    'dark_recessed_chrome': 'metalDark', 'visible_black_leather_interior': 'black', 'flush_red_tail_lamp': 'red', 'aged_ivory_center_racing_stripe': 'ivory',
}
# The stripes hang this far over the paint in the model; the driving page never looks along it closely enough to see that.
LOOSE = {'Stripe_FlushHoodCenter': 0.076}
WITHOUT = ('Stripe_FlushRoofCenter', 'Stripe_FrontNoseReturn')      # these end in the air, over the windscreen and over the grille
NUMBERS = {5121: ('B', 1), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def read():
    """The bodies of the model as [name, corners, {colour: [corner numbers of each triangle]}], and where its wheels are. x right, y up."""
    raw = open(MODEL, 'rb').read(); long = struct.unpack_from('<I', raw, 12)[0]; table = json.loads(raw[20:20 + long]); start = 20 + long + 8
    def column(number):
        a = table['accessors'][number]; view = table['bufferViews'][a['bufferView']]; letter, size = NUMBERS[a['componentType']]; wide = WIDE[a['type']]; step = view.get('byteStride', size * wide)
        at_ = start + view.get('byteOffset', 0) + a.get('byteOffset', 0)
        return [struct.unpack_from(f'<{wide}{letter}', raw, at_ + i * step) for i in range(a['count'])]
    bodies, wheels = [], []
    def turned(q, v):
        x, y, z, w = q; t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]
        return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]
    def walk(number, chain):
        node = table['nodes'][number]
        if 'matrix' in node: raise SystemExit('the car has a part placed by a matrix, which this reader does not know')
        chain = [node, *chain]
        if 'mesh' in node:
            corners, cols = [], {}
            for piece in table['meshes'][node['mesh']]['primitives']:
                first = len(corners)
                for v in column(piece['attributes']['POSITION']):
                    for n in chain:
                        s, q, t = n.get('scale', (1, 1, 1)), n.get('rotation', (0, 0, 0, 1)), n.get('translation', (0, 0, 0)); v = turned(q, [v[i] * s[i] for i in range(3)]); v = [v[i] + t[i] for i in range(3)]
                    corners.append(tuple(v))
                ids = [i[0] for i in column(piece['indices'])]; colour = COLOURS.get(table['materials'][piece['material']]['name'], 'metalDark')
                cols.setdefault(colour, []).extend((first + ids[i], first + ids[i + 1], first + ids[i + 2]) for i in range(0, len(ids), 3))
            # Its wheels are 40,000 triangles, most of what the model holds: two plain tyres stand in for the front ones, the back ones cannot be seen.
            if node.get('name', '').startswith('WheelMesh'): low, high = ([f(c[i] for c in corners) for i in range(3)] for f in (min, max)); wheels.append(tuple((a + b) / 2 for a, b in zip(low, high)) + (high[1] - low[1],))
            else: bodies.append((node.get('name', ''), *welded(corners, cols)))
        for child in node.get('children', []): walk(child, chain)
    for number in table['scenes'][table.get('scene', 0)]['nodes']: walk(number, [])
    return bodies, wheels


def welded(corners, cols):
    """Corners at one place become one corner, so that a body is one closed skin and its faces can be turned outwards."""
    known, new = {}, []
    for c in corners:
        key = tuple(round(a, 4) for a in c)
        if key not in known: known[key] = len(known)
        new.append(known[key])
    faces = {col: [f for f in (tuple(new[i] for i in t) for t in tris) if len(set(f)) == 3] for col, tris in cols.items()}
    return list(known), faces


def place(x, y, z, long=4.6):
    """The car on the ground at (x, y, z), its lights towards the viewer."""
    bodies, wheels = read(); pts = [p for _, vs, _ in bodies for p in vs]
    low, high = ([f(p[i] for p in pts) for i in range(3)] for f in (min, max)); lights = [p for _, vs, cols in bodies if 'bulb' in cols for p in vs]
    middle = [(a + b) / 2 for a, b in zip(low, high)]
    if high[2] - low[2] < high[0] - low[0] or sum(p[2] for p in lights) / len(lights) < middle[2]: raise SystemExit('the car no longer looks along +z in its own file')
    s = long / (high[2] - low[2]); ground = min(w[1] - w[3] / 2 for w in wheels)
    with at(x, y, z, s=s):
        for side in (-1, 1):
            mine = [w for w in wheels if w[2] > middle[2] and (w[0] - middle[0]) * side > 0]; tyre = max(mine, key=lambda w: w[3]); r = tyre[3] / 2; k = r / 0.47
            lathe([(0.3 * k, -0.13), (0.44 * k, -0.13), (r, -0.08), (r, 0.08), (0.44 * k, 0.13), (0.3 * k, 0.13), (0.28 * k, 0.09), (0, 0.09)], tyre[0] - middle[0], tyre[1] - ground, tyre[2] - middle[2], 'rubber', 22, rz=-90 * side)
        for name, vs, cols in bodies:
            if name in WITHOUT: continue
            v = [(p[0] - middle[0], p[1] - ground - LOOSE.get(name, 0), p[2] - middle[2]) for p in vs]
            for col, faces in cols.items():
                used = sorted({i for f in faces for i in f}); new = {i: k for k, i in enumerate(used)}
                add([v[i] for i in used], [tuple(new[i] for i in f) for f in faces], col, glow=4 if col == 'bulb' else 0)
    return {'long': s * (high[2] - low[2]), 'wide': s * (high[0] - low[0]), 'high': s * (high[1] - ground), 'scale': s, 'nose': z + s * (high[2] - middle[2])}
