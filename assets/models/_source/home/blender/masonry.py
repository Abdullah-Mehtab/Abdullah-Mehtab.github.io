# ABOUTME: What a Lahore haveli is built of: arches made of small arcs, walls over them, columns, stone eaves on brackets, battlements, lanterns, a pavilion with a ribbed dome.
from things import *


def flat(outline, z, col, glow=0):
    """A flat piece of any outline that looks at the visitor."""
    p = [Vector((x, y, 0)) for x, y in outline]; tris = []
    for t in tessellate_polygon([p]):
        if len(t) < 3: continue
        a, b, c = (p[i] for i in t); tris.append(tuple(t) if (b - a).cross(c - a).z > 0 else tuple(reversed(t)))
    add([(x, y, z) for x, y in outline], tris, col, keep=True, glow=glow)


def arch(wide, high, lobes, rise, seg=7):
    """The line of an arch from its right foot over the crown to its left foot, and how high its feet are. It is a flat ellipse cut into lobes of equal length, each a small arc that bulges
    into the wall; where two meet, a point stands into the opening."""
    foot = high - rise; fine = [(wide / 2 * math.cos(math.pi * i / 400), rise * 0.93 * math.sin(math.pi * i / 400)) for i in range(401)]; far = [0]
    for p, q in zip(fine, fine[1:]): far.append(far[-1] + math.dist(p, q))
    ends = [fine[min(range(401), key=lambda i: abs(far[i] - far[-1] * k / lobes))] for k in range(lobes + 1)]; line = []
    for p, q in zip(ends, ends[1:]):
        dx, dy = q[0] - p[0], q[1] - p[1]; long = math.hypot(dx, dy); nx, ny = dy / long, -dx / long
        for k in range(seg): t = k / seg; bulge = math.sin(math.pi * t) ** 0.8 * long * 0.27; line.append((p[0] + dx * t + nx * bulge, foot + p[1] + dy * t + ny * bulge))
    return [*line, (ends[-1][0], foot + ends[-1][1])], foot


def over_arches(x0, x1, top, z, arches, line, foot, col):
    """The wall from where its arches spring up to the top, in one piece. arches: the middle of each, from left to right; line and foot are in the house's height already."""
    outline = [(x0, foot)]
    for cx in arches: outline += [(cx + px, py) for px, py in reversed(line)]
    flat([*outline, (x1, foot), (x1, top), (x0, top)], z, col)


def lining(cx, y, line, z0, z1, col):
    """The inside of an arched opening, from its right foot on the floor over the top to its left one."""
    wide = line[0][0]; all_ = [(wide, 0), *line, (-wide, 0)] if line[0][1] > 0.001 else line; n = len(all_)
    add([(cx + px, y + py, z) for z in (z0, z1) for px, py in all_], [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], col, smooth=True, keep=True)


def rim(cx, y, line, z, r, col, out=1.012, seg=6):
    """A round moulding along an arch and down both its sides."""
    wide = line[0][0]; tube([(cx + px * out, y + py + 0.02, z) for px, py in line], r, col, seg)
    for s in (-1, 1): tube([(cx + s * wide * out, y, z), (cx + s * wide * out, y + line[0][1] + 0.02, z)], r, col, seg)


def column(x, y, z, high=1.84, s=1.0, col='stone', seg=12):
    k = high / 1.84; lathe([(r * s, h * k) for r, h in ((0.13, 0), (0.13, 0.16), (0.075, 0.24), (0.09, 0.7), (0.07, 1.55), (0.12, 1.72), (0.12, 1.84))], x, y, z, col, seg, caps='t')


def eaves(x0, x1, y, z, out=0.62, n=None):
    """The stone eaves of a haveli: a slab that leans down and out, on carved brackets."""
    prism([(0, 0), (out, -0.20), (out, -0.13), (0, 0.10)], x1 - x0, x0, y, z, 'stone', ry=-90); n = n or round((x1 - x0) / 1.2)
    with weight(0.7):
        for i in range(n): prism([(0, -0.02), (0.42, -0.14), (0.30, -0.26), (0.12, -0.38), (0, -0.55)], 0.11, x0 + (i + 0.5) * (x1 - x0) / n - 0.055, y, z, 'stone', ry=-90)


def coping(w, h, d, wall, x, y, z, col='stone'):
    """A stone laid on a wall that is not as deep as the stone. What one sees of its underside are only the two narrow edges: laid out by themselves they get their own light, and not the dark of the wall they touch."""
    box(w, h, d, x, y, z, col, skip='b'); over = (d - wall) / 2
    for s in (-1, 1): panel((x - w / 2, y, z + (wall / 2 if s > 0 else -d / 2)), (1, 0, 0), (0, 0, 1), w, over, col)


def battlement(x0, x1, y, z, step=0.40):
    """A low brick wall with a stone band, and a row of pointed merlons on it."""
    n = round((x1 - x0) / step); step = (x1 - x0) / n; box(x1 - x0, 0.34, 0.22, (x0 + x1) / 2, y, z, 'brickOld', skip='b'); coping(x1 - x0, 0.06, 0.28, 0.22, (x0 + x1) / 2, y + 0.34, z)
    with weight(0.35):
        for i in range(n): prism([(-step * 0.40, 0), (step * 0.40, 0), (step * 0.40, 0.12), (step * 0.24, 0.20), (step * 0.10, 0.25), (0, 0.33), (-step * 0.10, 0.25), (-step * 0.24, 0.20), (-step * 0.40, 0.12)], 0.12, x0 + (i + 0.5) * step, y + 0.40, z + 0.06, 'brickOld')


def lantern(x, y, z, power=3.8):
    """A lantern on an iron arm that comes out of the wall at z."""
    box(0.04, 0.04, 0.30, x, y + 0.24, z + 0.14, 'black'); box(0.13, 0.20, 0.13, x, y, z + 0.26, 'shade', glow=2); box(0.15, 0.02, 0.15, x, y - 0.02, z + 0.26, 'black')
    for sx in (-1, 1): box(0.014, 0.20, 0.014, x + sx * 0.066, y, z + 0.326, 'black')
    lathe([(0.11, 0), (0.075, 0.06), (0.02, 0.085), (0, 0.10)], x, y + 0.20, z + 0.26, 'black', 4, ry=45, smooth=False); lamp('point', x, y + 0.08, z + 0.44, power, 0.07); mark('glow', x, y + 0.1, z + 0.30, size=0.075)


def lights_on_string(a, b, drop, n, power, every=2):
    """Bulbs on a wire between two points. Every second one or so gives light, for all of them."""
    line = sag(a, b, drop, n * 2); tube(line, 0.007, 'black', 5); r = 0.031
    for k in range(n):
        px, py, pz = line[2 * k + 1]; cyl(0.012, 0.035, px, py - 0.038, pz, 'black', 6); ball(r, px, py - 0.036 - r, pz, 'bulb', 8, 6, glow=3)
        if k % every == every // 2: lamp('point', px, py - 0.13, pz, power * every, 0.1)


def pavilion(x, y, z, wide=2.0, high=1.55):
    """A chhatri: four columns, an arch on each side, and a ribbed dome with a brass top. Returns how high the edge of its roof lies, which is wide enough for a cat."""
    box(wide + 0.5, 0.16, wide + 0.5, x, y, z, 'lime', c=0.02); h = wide / 2; line, foot = arch(wide * 0.86, 0.62, 5, 0.55); up = y + high - 0.45
    for sx in (-1, 1):
        for sz in (-1, 1): lathe([(0.13, 0), (0.13, 0.12), (0.075, 0.2), (0.09, 0.5), (0.07, high - 0.41), (0.12, high - 0.26), (0.12, high - 0.16)], x + sx * h, y + 0.16, z + sz * h, 'marble', 12)
    for turn in (0, 90, 180, 270):
        with at(x, up, z, ry=turn), at(0, 0, h + 0.06):
            over_arches(-h - 0.06, h + 0.06, 0.77, 0, [0], line, foot, 'lime'); wide_ = line[0][0]; n = len(line)
            for s in (-1, 1): panel((-h - 0.06 if s < 0 else wide_, 0, 0), (1, 0, 0), (0, 1, 0), h + 0.06 - wide_, foot, 'lime')
            lining(0, 0, line, 0, -0.12, 'lime')
        with at(x, up, z, ry=turn), at(0, 0, h - 0.06): over = [(-px, py) for px, py in line]; flat_back(-h + 0.06, h - 0.06, 0.77, over, foot, wide_)
    edge = y + high + 0.41; box(wide + 1.16, 0.09, wide + 1.16, x, edge - 0.09, z, 'lime', c=0.03); ribs, rows, m = 24, 11, 48; v = []
    for j in range(rows):
        t = j / rows; r = (h + 0.02) * math.cos(t * math.pi / 2) ** 0.72 * (1 + 0.16 * math.sin(t * math.pi)); up_ = 1.142 * h * math.sin(t * math.pi / 2)
        for k in range(m): a = math.pi * k / ribs; q = r * (1 if k % 2 else 0.955); v.append((x + q * math.cos(a), edge + up_, z + q * math.sin(a)))
    v.append((x, edge + 1.142 * h, z)); add(v, [(j * m + k, (j + 1) * m + k, (j + 1) * m + (k + 1) % m, j * m + (k + 1) % m) for j in range(rows - 1) for k in range(m)] + [((rows - 1) * m + k, rows * m, (rows - 1) * m + (k + 1) % m) for k in range(m)], 'marble', smooth=True)
    lathe([(0.12, 0), (0.05, 0.08), (0.10, 0.18), (0.03, 0.27), (0.06, 0.36), (0, 0.55)], x, edge - 0.01 + 1.142 * h, z, 'brass', 12)
    cyl(0.012, 0.42, x, edge - 0.51, z, 'black', 6); ball(0.085, x, edge - 0.57, z, 'shade', 16, 10, glow=2); mark('glow', x, edge - 0.57, z + 0.06, size=0.085); lamp('point', x, edge - 0.72, z, 9, 0.08); return edge


def flat_back(x0, x1, top, line, foot, wide):
    """The inner side of one of the pavilion's walls, which is seen through the arches across from it."""
    outline = [(x0, foot), *[(px, py) for px, py in line], (x1, foot), (x1, top), (x0, top)]; p = [Vector((x, y, 0)) for x, y in outline]; tris = []
    for t in tessellate_polygon([p]):
        if len(t) < 3: continue
        a, b, c = (p[i] for i in t); tris.append(tuple(t) if (b - a).cross(c - a).z < 0 else tuple(reversed(t)))
    add([(x, y, 0) for x, y in outline], tris, 'lime', keep=True)


def tank(x, y, z):
    """The blue water tank of every roof in Lahore, on its stand."""
    for sx in (-0.42, 0.42):
        for sz in (-0.4, 0.4): box(0.07, 0.75, 0.07, x + sx, y, z + sz, 'metalDark')
    for sz in (-0.4, 0.4): box(0.9, 0.05, 0.04, x, y + 0.36, z + sz, 'metalDark')
    box(1.1, 0.06, 1.05, x, y + 0.75, z, 'metalDark'); ribs = [(0.50, 0)]
    for i in range(5): ribs += [(0.56, 0.04 + i * 0.2), (0.56, 0.14 + i * 0.2), (0.535, 0.17 + i * 0.2), (0.535, 0.21 + i * 0.2)]
    lathe([*ribs, (0.55, 1.04), (0.48, 1.14), (0.2, 1.24), (0.2, 1.3), (0.17, 1.33), (0, 1.33)], x, y + 0.81, z, 'tankBlue', 30, caps='b')
    tube(bend([(x, y + 0.95, z + 0.55), (x, y + 0.92, z + 0.72), (x + 0.16, y + 0.5, z + 0.85), (x + 0.2, y + 0.03, z + 0.86), (x + 0.4, y + 0.03, z + 1.3)], 5), 0.018, 'steel', 7)


def tea_and_lantern(x, y, z, ry):
    """A crate with a glass of tea and a lantern on it, for whoever sits on the bed beside it."""
    with at(x, y, z, ry=ry):
        box(0.5, 0.34, 0.36, 0, 0, 0, 'woodLight', c=0.008); box(0.54, 0.03, 0.4, 0, 0.34, 0, 'wood', c=0.006); mug(-0.13, 0.37, 0.05, 'ivory')
        cyl(0.055, 0.02, 0.12, 0.37, 0, 'metalDark', 14); cyl(0.045, 0.12, 0.12, 0.39, 0, 'shade', 14, glow=2); lathe([(0.055, 0), (0.05, 0.02), (0.015, 0.06), (0, 0.065)], 0.12, 0.51, 0, 'metalDark', 14); tube(bend([(0.07, 0.40, 0), (0.06, 0.52, 0), (0.12, 0.62, 0), (0.18, 0.52, 0), (0.17, 0.40, 0)], 4), 0.004, 'metalDark', 5)
        mark('glow', 0.12, 0.45, 0.05, size=0.06); lamp('point', 0.12, 0.50, 0.12, 6, 0.05)


def string_bed(x, y, z, ry, pillow=1):
    """A charpai: a bed of string on four turned legs. pillow: the end its pillow lies at. It is 0.417 high where a cat sits."""
    with at(x, y, z, ry=ry):
        for sx in (-0.92, 0.92):
            for sz in (-0.42, 0.42): lathe([(0.03, 0), (0.045, 0.1), (0.03, 0.2), (0.045, 0.36), (0.05, 0.42), (0.035, 0.5), (0, 0.52)], sx, 0, sz, 'wood', 10)
            tube([(sx, 0.38, -0.42), (sx, 0.38, 0.42)], 0.028, 'wood', 8)
        for sz in (-0.42, 0.42): tube([(-0.92, 0.38, sz), (0.92, 0.38, sz)], 0.028, 'wood', 8)
        rbox(1.78, 0.03, 0.8, 0, 0.375, 0, 'cloth', r=0.012, seg=1); rbox(0.36, 0.13, 0.62, pillow * 0.66, 0.405, 0, 'clothBlue', r=0.06, seg=3, puff=0.02)
