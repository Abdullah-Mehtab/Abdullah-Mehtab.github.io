# ABOUTME: Shapes for the home page's house: every one is written into one big list of faces with a colour, a room and a part.
# ABOUTME: Coordinates are the page's own (x right, y up, z towards the viewer, metres); Blender's are only used at the very end.
import math
from contextlib import contextmanager
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

PALETTE = {}      # name -> index, in the order of palette.json
FACES = []        # dicts: v (list of Vector), uv (list or None), col, room, part, smooth, weight, glow, group
PARTS = {}        # name -> {'pivot': Vector, 'moves': bool, 'paint': str or None}
LAMPS = []        # dicts: kind, at, size, power, layer, aim
MARKS = []        # places the page needs to know: what for, where, in which room, and whatever else it says about them
LEAVES = []       # leaves of trees and bushes: where, half its length, half its width (both as directions), colour, a number from 0 to 1 that shades it, room
_state = {'m': Matrix.Identity(4), 'room': 0, 'part': 'house', 'weight': 1.0, 'number': 0}
_next_group = [1]


def set_palette(names):
    for i, name in enumerate(names):
        PALETTE[name] = i


def T(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    m = Matrix.Translation((x, y, z))
    if ry: m = m @ Matrix.Rotation(math.radians(ry), 4, 'Y')
    if rx: m = m @ Matrix.Rotation(math.radians(rx), 4, 'X')
    if rz: m = m @ Matrix.Rotation(math.radians(rz), 4, 'Z')
    if s != 1: m = m @ Matrix.Diagonal((s, s, s, 1) if not isinstance(s, tuple) else (*s, 1))
    return m


@contextmanager
def at(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    before = _state['m']
    _state['m'] = before @ T(x, y, z, rx, ry, rz, s)
    try: yield
    finally: _state['m'] = before


@contextmanager
def room(number):
    before = _state['room']; _state['room'] = number
    try: yield
    finally: _state['room'] = before


@contextmanager
def weight(value):
    before = _state['weight']; _state['weight'] = value
    try: yield
    finally: _state['weight'] = before


@contextmanager
def part(name, x=0, y=0, z=0, moves=True, paint=None, **turn):
    """A thing of its own on the page. Its pivot is the point given; what is drawn inside is drawn around that point."""
    m = _state['m'] @ T(x, y, z, **turn)
    PARTS[name] = {'pivot': m.copy(), 'moves': moves, 'paint': paint, 'room': _state['room'], 'inside': _state['part'] if _state['part'] != 'house' else None}
    before, before_m = _state['part'], _state['m']
    _state['part'], _state['m'] = name, m
    try: yield
    finally: _state['part'], _state['m'] = before, before_m


@contextmanager
def numbered(value):
    """What is drawn inside carries this number, so that the page can move the pieces of one part on their own (the keys of a keyboard)."""
    before = _state['number']; _state['number'] = value
    try: yield
    finally: _state['number'] = before


def world(x, y, z):
    return _state['m'] @ Vector((x, y, z))


def lamp(kind, x, y, z, power, size=0.08, layer='lamps', aim=None, spread=None):
    LAMPS.append({'kind': kind, 'at': world(x, y, z), 'size': size, 'power': power, 'layer': layer,
                  'aim': (world(*aim) if aim else None), 'spread': spread, 'room': _state['room']})


def mark(what, x, y, z, **more):
    """A place the page does something at (steam over a cup). It is written with the house, so that it moves when the thing moves."""
    MARKS.append({'what': what, 'at': [round(a, 3) for a in world(x, y, z)], 'room': _state['room'], **more})


def leaf_at(at_, long, wide, col, shade):
    m = _state['m']; middle = m @ Vector(at_); LEAVES.append((middle, m @ (Vector(at_) + long) - middle, m @ (Vector(at_) + wide) - middle, PALETTE[col], shade, _state['room']))


def add(verts, faces, col, smooth=False, uvs=None, glow=0, flip=False, keep=False):
    """One body. verts in the current frame, faces as lists of indices, uvs per face corner if it carries a picture.
    The builder turns every face of a body outwards; keep says the faces already look the right way (flat pieces)."""
    m = _state['m']
    moved = [m @ Vector(v) for v in verts]
    turned = m.determinant() < 0
    group = _next_group[0]; _next_group[0] += 1
    index = PALETTE[col]
    for i, face in enumerate(faces):
        corner = list(face); uv = list(uvs[i]) if uvs else None
        if turned != flip:
            corner.reverse()
            if uv: uv.reverse()
        FACES.append({'v': [moved[k] for k in corner], 'uv': uv, 'col': index, 'room': _state['room'], 'part': _state['part'],
                      'smooth': smooth, 'weight': _state['weight'], 'glow': glow, 'group': group, 'ids': corner, 'keep': keep, 'number': _state['number']})


# ---- boxes -------------------------------------------------------------------------------------------------------------

def box(w, h, d, x=0, y=0, z=0, col='wood', c=0.0, rx=0, ry=0, rz=0, skip='', glow=0):
    """A box standing on (x, y, z), its middle over that point. c cuts the edges. skip leaves out sides: any of l r t b f k (back)."""
    if c and min(w, h, d) <= 2 * c: c = min(w, h, d) * 0.3
    X, Y, Z = w / 2, h / 2, d / 2
    with at(x, y, z, rx, ry, rz):
        with at(0, Y, 0):
            if not c:
                v = [(-X, -Y, -Z), (X, -Y, -Z), (X, Y, -Z), (-X, Y, -Z), (-X, -Y, Z), (X, -Y, Z), (X, Y, Z), (-X, Y, Z)]
                sides = {'k': (1, 0, 3, 2), 'f': (4, 5, 6, 7), 'l': (0, 4, 7, 3), 'r': (5, 1, 2, 6), 't': (7, 6, 2, 3), 'b': (0, 1, 5, 4)}
                add(v, [f for s, f in sides.items() if s not in skip], col, glow=glow)
                return
            v, name = [], {}
            for sx in (-1, 1):
                for sy in (-1, 1):
                    for sz in (-1, 1):
                        for axis in 'xyz':
                            p = [sx * X, sy * Y, sz * Z]
                            for k, a in enumerate('xyz'):
                                if a != axis: p[k] -= (sx, sy, sz)[k] * c
                            name[(sx, sy, sz, axis)] = len(v); v.append(tuple(p))
            n = lambda sx, sy, sz, a: name[(sx, sy, sz, a)]
            f = []
            for axis, low, high in (('x', 'l', 'r'), ('y', 'b', 't'), ('z', 'k', 'f')):
                for side, letter in ((-1, low), (1, high)):
                    if letter in skip: continue
                    ring = []
                    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                        signs = {'x': (side, a, b), 'y': (a, side, b), 'z': (a, b, side)}[axis]
                        ring.append(n(*signs, axis))
                    f.append(tuple(ring))
            for a in (-1, 1):
                for b in (-1, 1):
                    f.append((n(-1, a, b, 'y'), n(1, a, b, 'y'), n(1, a, b, 'z'), n(-1, a, b, 'z')))
                    f.append((n(a, b, -1, 'y'), n(a, b, 1, 'y'), n(a, b, 1, 'x'), n(a, b, -1, 'x')))
                    f.append((n(a, -1, b, 'x'), n(a, 1, b, 'x'), n(a, 1, b, 'z'), n(a, -1, b, 'z')))
                    for sz in (-1, 1): f.append((n(a, b, sz, 'x'), n(a, b, sz, 'y'), n(a, b, sz, 'z')))
            add(v, f, col, glow=glow)


def rbox(w, h, d, x=0, y=0, z=0, col='white', r=0.05, seg=3, rx=0, ry=0, rz=0, puff=0.0, glow=0):
    """A box with round edges, standing on (x, y, z). puff swells its sides, for cushions."""
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)
    inner = Vector((w / 2 - r, h / 2 - r, d / 2 - r))
    # Lines across each side: the round parts get seg steps each, the flat middle one.
    steps = [-1 + k / seg * 0.5 for k in range(seg)] + [-0.5, 0.5] + [0.5 + (k + 1) / seg * 0.5 for k in range(seg)]
    steps = sorted(set(round(s, 6) for s in steps))
    n = len(steps)
    v, f, seen = [], [], {}
    def point(p):
        # p lies on the cube of side 2; the outer half of every side belongs to the round part.
        q = Vector([math.copysign(max(abs(a) - 0.5, 0) * 2, a) for a in p])
        core = Vector([math.copysign(1, a) if abs(a) >= 0.5 else a * 2 for a in p])
        base = Vector([core[i] * inner[i] for i in range(3)])
        # A cube's corner region mapped onto a ball.
        a = Vector([math.tan(c * math.pi / 4) for c in q])
        out = a.normalized() if a.length > 1e-9 else Vector((0, 0, 0))
        pos = base + out * r
        if puff:
            for i in range(3):
                others = [abs(pos[j]) / (Vector((w, h, d))[j] / 2) for j in range(3) if j != i]
                pos[i] += math.copysign(puff, pos[i]) * max(0, 1 - others[0] ** 2) * max(0, 1 - others[1] ** 2) * (abs(pos[i]) / (Vector((w, h, d))[i] / 2))
        return pos
    def vid(p):
        key = tuple(round(a, 5) for a in p)
        if key not in seen: seen[key] = len(v); v.append(tuple(point(p)))
        return seen[key]
    for axis in range(3):
        for side in (-1, 1):
            for i in range(n - 1):
                for j in range(n - 1):
                    quad = []
                    for a, b in ((steps[i], steps[j]), (steps[i + 1], steps[j]), (steps[i + 1], steps[j + 1]), (steps[i], steps[j + 1])):
                        p = [0, 0, 0]; p[axis] = side; p[(axis + 1) % 3] = a; p[(axis + 2) % 3] = b
                        quad.append(vid(p))
                    if side < 0: quad.reverse()
                    f.append(tuple(quad))
    with at(x, y, z, rx, ry, rz):
        with at(0, h / 2, 0):
            add(v, f, col, smooth=True, glow=glow)


# ---- round things ------------------------------------------------------------------------------------------------------

def lathe(profile, x=0, y=0, z=0, col='metal', seg=16, rx=0, ry=0, rz=0, smooth=True, glow=0, caps=''):
    """A shape turned on a lathe about the up line. profile is a list of (radius, height) from the bottom up."""
    v, f, rows = [], [], []
    for r, h in profile:
        if r < 1e-6: rows.append([len(v)] * seg); v.append((0, h, 0)); continue
        rows.append([len(v) + k for k in range(seg)])
        for k in range(seg):
            a = 2 * math.pi * k / seg
            v.append((math.cos(a) * r, h, math.sin(a) * r))
    for a, b in zip(rows, rows[1:]):
        for k in range(seg):
            j = (k + 1) % seg
            quad = list(dict.fromkeys((a[k], b[k], b[j], a[j])))
            if len(quad) > 2: f.append(tuple(quad))
    if 'b' in caps and profile[0][0] > 1e-6: f.append(tuple(rows[0]))
    if 't' in caps and profile[-1][0] > 1e-6: f.append(tuple(reversed(rows[-1])))
    with at(x, y, z, rx, ry, rz):
        add(v, f, col, smooth=smooth, glow=glow)


def cyl(r, h, x=0, y=0, z=0, col='metal', seg=16, r2=None, rx=0, ry=0, rz=0, c=0.0, caps='tb', glow=0):
    """A round post standing on (x, y, z). r2 is its radius at the top, c cuts its edges."""
    top = r if r2 is None else r2
    outline = [(r, 0), (top, h)] if not c else [(r - c, 0), (r, c), (top, h - c), (top - c, h)]
    lathe(outline, x, y, z, col, seg, rx, ry, rz, glow=glow, caps=caps)


def ball(r, x=0, y=0, z=0, col='white', seg=14, rings=8, squash=(1, 1, 1), glow=0, rx=0, ry=0, rz=0):
    """A ball with its middle at (x, y, z)."""
    profile = [(math.sin(math.pi * i / rings) * r, -math.cos(math.pi * i / rings) * r) for i in range(rings + 1)]
    profile[0] = (0, -r); profile[-1] = (0, r)
    with at(x, y, z, rx, ry, rz, s=tuple(squash)):
        lathe(profile, col=col, seg=seg, glow=glow)


def tube(points, r, col='metal', seg=8, closed=False, ends=True, smooth=True, glow=0, taper=None):
    """A pipe through a list of points. taper is the radius at each point."""
    p = [Vector(q) for q in points]
    n = len(p); v, f = [], []
    side = None
    for i in range(n):
        before = p[i - 1] if (i or closed) else p[i]
        after = p[(i + 1) % n] if (i < n - 1 or closed) else p[i]
        ahead = (after - before).normalized()
        if side is None:
            side = ahead.cross(Vector((0, 1, 0)))
            if side.length < 1e-3: side = ahead.cross(Vector((1, 0, 0)))
        side = (side - ahead * side.dot(ahead)).normalized()
        up = side.cross(ahead)
        radius = taper[i] if taper else r
        for k in range(seg):
            a = 2 * math.pi * k / seg
            v.append(tuple(p[i] + (side * math.cos(a) + up * math.sin(a)) * radius))
    for i in range(n if closed else n - 1):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg
            j = ((i + 1) % n) * seg
            f.append((a, b, j + (k + 1) % seg, j + k))
    if ends and not closed:
        f.append(tuple(reversed(range(seg)))); f.append(tuple((n - 1) * seg + k for k in range(seg)))
    add(v, f, col, smooth=smooth, glow=glow)


def bend(points, steps=6):
    """A smooth line through the points given (Catmull-Rom), for wires and pipes."""
    p = [Vector(q) for q in points]; out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for k in range(steps):
            t = k / steps
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(p[-1])
    return [tuple(q) for q in out]


def sag(a, b, drop, steps=10):
    """A wire hung between two points."""
    a, b = Vector(a), Vector(b)
    return [tuple(a.lerp(b, k / steps) - Vector((0, drop * 4 * (k / steps) * (1 - k / steps), 0))) for k in range(steps + 1)]


# ---- flat things -------------------------------------------------------------------------------------------------------

def prism(outline, depth, x=0, y=0, z=0, col='plaster', rx=0, ry=0, rz=0, caps='fk', glow=0):
    """A flat outline in x and y given a thickness towards the back, its face at z."""
    n = len(outline)
    v = [(px, py, 0) for px, py in outline] + [(px, py, -depth) for px, py in outline]
    f = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    for t in tessellate_polygon([[Vector((px, py, 0)) for px, py in outline]]):
        if 'f' in caps: f.append(tuple(t))
        if 'k' in caps: f.append(tuple(i + n for i in t))
    with at(x, y, z, rx, ry, rz):
        add(v, f, col, glow=glow)


def sheet(w, h, x=0, y=0, z=0, col='paper', rx=0, ry=0, rz=0, nx=1, ny=1, shape=None, both=False, uv=True, glow=0, smooth=None):
    """A flat piece facing the viewer, its middle at (x, y, z). shape(u, v) -> (dx, dy, dz) bends it. Carries picture coordinates."""
    v, f, t = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            a, b = i / nx, j / ny
            p = Vector(((a - 0.5) * w, (b - 0.5) * h, 0))
            if shape: p += Vector(shape(a, b))
            v.append(tuple(p))
    for j in range(ny):
        for i in range(nx):
            q = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i]
            f.append(tuple(q)); t.append([(i / nx, j / ny), ((i + 1) / nx, j / ny), ((i + 1) / nx, (j + 1) / ny), (i / nx, (j + 1) / ny)])
    with at(x, y, z, rx, ry, rz):
        curved = (nx > 1 or ny > 1) if smooth is None else smooth
        add(v, f, col, smooth=curved, uvs=t if uv else None, glow=glow, keep=True)
        if both: add(v, f, col, smooth=curved, uvs=t if uv else None, flip=True, glow=glow, keep=True)


def frame(w, h, x, y, z, col='woodDark', bar=0.03, deep=0.025, ry=0, rz=0, rx=0, paper='paper', name=None, paint=None, mat=0.0):
    """A picture frame hung with its middle at (x, y, z). With a name the picture is a part of its own, painted by the page."""
    with at(x, y, z, rx, ry, rz):
        box(w + 2 * bar, bar, deep, 0, h / 2, deep / 2, col)
        box(w + 2 * bar, bar, deep, 0, -h / 2 - bar, deep / 2, col)
        box(bar, h, deep, -w / 2 - bar / 2, -h / 2, deep / 2, col)
        box(bar, h, deep, w / 2 + bar / 2, -h / 2, deep / 2, col)
        if name:
            with part(name, 0, 0, deep * 0.45, moves=False, paint=paint or name): sheet(w, h, col=paper)
        else:
            sheet(w, h, 0, 0, deep * 0.45, col=paper, uv=False)
