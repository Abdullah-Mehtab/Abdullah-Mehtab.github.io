# ABOUTME: The two that lean where people have left them: the small red motorbike every second family has, on its side stand before the gate of house B, and the old black roadster bicycle against the far wall of the yard.
# ABOUTME: Both are measured in photos against their own wheels. x is forwards, y up, z to the right of whoever rides: the motorbike's exhaust and the bicycle's chain are on that side.
from pieces import *


# ---- shapes both are made of ---------------------------------------------------------------------------------------------

def sweep(path, section, col):
    """A bar or a bent plate along a line of (x, y). section: its closed outline as (z, outwards), where outwards is to the right of whoever follows the line."""
    p = [Vector((x, y, 0)) for x, y in path]; n, m = len(p), len(section); v = []
    for i, q in enumerate(p): a = (p[min(i + 1, n - 1)] - p[max(i - 1, 0)]).normalized(); v += [(q.x + o * a.y, q.y - o * a.x, z) for z, o in section]
    caps = [tuple(t) for t in tessellate_polygon([[Vector((z, o, 0)) for z, o in section]])]
    add(v, [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(n - 1) for k in range(m)] + caps + [tuple((n - 1) * m + k for k in t) for t in caps], col, smooth=True)


def flat_bar(wide, thick, z=0.0):
    """The section of flat iron for sweep()."""
    w, t = wide / 2, thick / 2; return [(z - w, -t), (z + w, -t), (z + w, t), (z - w, t)]


def chromed_guard(path, wide, crown, skirt):
    """A mudguard along a line that runs backwards over its wheel: rolled up in the middle, where it mirrors the sky, its sides drawn down over the tyre, where it mirrors the street. Its front lip is drawn in."""
    p = [Vector((x, y, 0)) for x, y in path]; rings = []
    for i, q in enumerate(p): w = wide / 2 * (0.66 if i == 0 else 1); a = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized(); rings.append([(q.x + o * a.y, q.y - o * a.x, z) for z, o in ((-w, -skirt), (-w * 0.50, crown), (w * 0.50, crown), (w, -skirt), (0, crown - 0.005))])
    loft(rings, lambda i, k: ('metal', 'steel', 'metal', 'metalDark', 'metalDark')[k])


def arc(x, y, r, a, b, n):
    """Part of a circle round a wheel's middle, from one direction to another in degrees: 0 is ahead of the wheel, 90 over it, 180 behind it."""
    return [(x + r * math.cos(q), y + r * math.sin(q)) for q in [math.radians(a + (b - a) * k / n) for k in range(n + 1)]]


def rounded(points, r=0.030, steps=3):
    """The same line with each corner taken round, as a pipe is bent and not folded. r: how far before and after the corner the bend begins."""
    p = [Vector(q) for q in points]; out = [points[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, w = a - b, c - b; m, n = b + u.normalized() * min(r, u.length * 0.48), b + w.normalized() * min(r, w.length * 0.48)
        out += [tuple(m.lerp(b, k / steps).lerp(b.lerp(n, k / steps), k / steps)) for k in range(steps + 1)]
    return out + [points[-1]]


def chrome(points, radius, sides=8, skin=lambda i, k: None, ends=True):
    """A chromed pipe. Chrome has no colour but what it mirrors, so its upper side is as light as the sky and its lower one as dull as the street. radius: one number, or one for each point; skin: another colour for the piece after point i, at corner k."""
    p = [Vector(q) for q in points]; n = len(p); rings = []
    for i, q in enumerate(p):
        ahead = (p[min(i + 1, n - 1)] - p[max(i - 1, 0)]).normalized(); side = ahead.cross(Vector((0, 1, 0))).normalized(); up = side.cross(ahead); size = radius[i] if isinstance(radius, tuple) else radius
        rings.append([tuple(q + (side * math.cos(a) + up * math.sin(a)) * size) for a in [2 * math.pi * k / sides for k in range(sides)]])
    loft(rings, lambda i, k: skin(i, k) or ('steel' if math.sin(2 * math.pi * (k + 0.5) / sides) > 0 else 'metal'), ends)


def loft(rings, paint, ends=True):
    """A skin over cross sections that follow each other forwards, each going round from the right foot over the top to the left foot. paint: the colour of the piece between section i and the next, at corner k, and with the last i that of the end."""
    n = len(rings[0]); v = [p for ring_ in rings for p in ring_]; by = {}
    for i in range(len(rings) - 1):
        for k in range(n): by.setdefault(paint(i, k), []).append((i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n))
    if ends: by[paint(0, 0)].append(tuple(range(n))); by.setdefault(paint(len(rings) - 1, 0), []).append(tuple((len(rings) - 1) * n + k for k in reversed(range(n))))
    for col, faces in by.items(): used = sorted({k for f in faces for k in f}); at_ = {k: j for j, k in enumerate(used)}; add([v[k] for k in used], [tuple(at_[k] for k in f) for f in faces], col, smooth=True, keep=True)


def between(table, x):
    """What a table of rows (x, a, b, ...) says at x."""
    for p, q in zip(table, table[1:]):
        if x <= q[0]: k = max(0.0, (x - p[0]) / (q[0] - p[0])); return [a + (b - a) * k for a, b in zip(p[1:], q[1:])]
    return list(table[-1][1:])


# ---- the motorbike -------------------------------------------------------------------------------------------------------

LEANS, TURNED = 6, 12                                      # degrees: to its stand, and how far the front wheel has fallen to that side
FRONT, REAR_ = (0.675, 0.275), (-0.531, 0.284)             # the middles of its wheels, which are as high as the wheels are big
STEERS = (0.380, 0.750, 26)                                # a point the front turns about, and how far that line leans back
# The tank from its back to its nose: x, foot, top, half its width, and between which two heights the yellow field runs (-1 is the foot, 1 the top).
TANK = ((-0.098, 0.631, 0.645, 0.066, -0.62, -0.56), (-0.020, 0.633, 0.763, 0.081, -0.62, -0.56), (0.050, 0.633, 0.788, 0.093, -0.60, -0.38), (0.130, 0.632, 0.808, 0.105, -0.54, -0.16), (0.215, 0.628, 0.823, 0.114, -0.44, 0.06),
        (0.300, 0.623, 0.813, 0.115, -0.30, 0.26), (0.352, 0.622, 0.792, 0.107, -0.14, 0.38), (0.396, 0.640, 0.745, 0.080, -0.10, 0.38), (0.414, 0.664, 0.704, 0.044, -0.10, 0.38))
# The seat the same way: x, under side, top, half its width, and how much further forward its top reaches than its foot.
SEAT = ((-0.760, 0.750, 0.786, 0.082, 0), (-0.742, 0.729, 0.812, 0.108, 0), (-0.690, 0.716, 0.824, 0.117, 0), (-0.530, 0.702, 0.821, 0.122, 0), (-0.370, 0.689, 0.800, 0.125, 0), (-0.280, 0.675, 0.776, 0.125, 0), (-0.170, 0.652, 0.763, 0.116, 0.002), (-0.074, 0.650, 0.770, 0.096, 0.046))
SEAT_SIDE = ((-1.0, 0.82), (-0.65, 1.0), (0.45, 0.97), (0.86, 0.79), (1.0, 0.50))


def tank_side(t):
    """How wide the tank is at a height from -1 to 1, as a part of its greatest width: full below, round above."""
    return 1 - 0.30 * abs(t) ** 2.6 if t < 0 else (1 - t ** 2.5) ** (1 / 2.5)


def tank():
    """The drop shaped tank in one piece with its painted field, and the cap on it."""
    rings = []
    for x, low, top, half, a, b in TANK: side = [(x, (low + top) / 2 + (top - low) / 2 * t, half * tank_side(t)) for t in (-1, -0.84, a, b, 0.62, 0.90)]; rings.append(side + [(x, top, 0)] + [(p, y, -z) for p, y, z in reversed(side)])
    loft(rings, lambda i, k: 'yellow' if 0 < i < 6 and k in (2, 9) else 'red')
    with at(0.222, 0.817, 0, rz=-2): lathe([(0.034, 0), (0.031, 0.021), (0, 0.025)], col='steel', seg=13)


def on_seat(x, t, out=0.0):
    """The corners of the seat's section at x, moved outwards by so much, or the one at the height t of its right side."""
    low, top, half, ahead = between(SEAT, x); low, top, half = low - out, top + out, half + out; place_ = lambda h, f: (x + ahead * (h + 1) / 2, (low + top) / 2 + (top - low) / 2 * h, half * f)
    if t is not None: return place_(t, between(SEAT_SIDE, t)[0])
    side = [place_(h, f) for h, f in SEAT_SIDE]; return side + [(p, y, -z) for p, y, z in reversed(side)]


def saddle():
    """The long black seat for two: it dips where the rider sits and rises behind the strap. A sewn line runs down its back half to the strap, where its lock sits."""
    loft([on_seat(row[0], None) for row in SEAT], lambda i, k: 'black')
    loft([on_seat(x, None, out) for x, out in ((-0.385, -0.003), (-0.370, 0.0040), (-0.355, -0.003))], lambda i, k: 'charcoal')
    for s in (-1, 1): tube([(x, y, s * z) for x, y, z in [on_seat(x, t, 0.0004) for x, t in ((-0.738, 0.66), (-0.66, 0.80), (-0.57, 0.72), (-0.50, 0.40), (-0.45, -0.10), (-0.425, -0.72))]], 0.0030, 'charcoal', 3, ends=False)
    with at(-0.405, 0.748, 0.1235): box(0.026, 0.056, 0.008, 0, -0.028, 0, 'steel', rz=-8); cyl(0.0085, 0.005, 0.002, -0.010, 0.0030, 'metalDark', 7, rx=90, caps='t')


def side_cover(s):
    """The cover over battery and air filter: red with the end of the yellow field, its lower third black. Its edges fall back towards the frame."""
    line = [q[:2] for q in rounded([(-0.200, 0.6318, 0), (-0.357, 0.635, 0), (-0.250, 0.480, 0)], 0.028, 2)[1:4]] + [(-0.250, 0.480), (-0.236, 0.462), (-0.150, 0.396), (-0.057, 0.385), (0.004, 0.456), (0.012, 0.472), (0.046, 0.548)] + [q[:2] for q in rounded([(0.046, 0.548, 0), (0.078, 0.626, 0), (-0.200, 0.6318, 0)], 0.022, 2)[1:4]]
    n, c = len(line), 0.010; inner = []
    for a, b, d in zip(line[-1:] + line[:-1], line, line[1:] + line[:1]): u, w = (Vector((q[0] - p[0], q[1] - p[1], 0)).normalized() for p, q in ((a, b), (b, d))); m = (u + w).normalized(); k = c / max(m.dot(u), 0.5); inner.append((b[0] - m.y * k, b[1] + m.x * k))
    # Which edges of the outline belong to which colour, and what lies between them.
    k = (-0.140 - inner[12][0]) / (inner[0][0] - inner[12][0]); dip, low = (-0.140, inner[12][1] + (inner[0][1] - inner[12][1]) * k), (-0.055, 0.560)
    rim = {'red': (0, 1, 2, 3, 8, 12), 'black': (4, 5, 6, 7), 'yellow': (9, 10, 11)}
    face = {'red': inner[0:5] + [inner[8], inner[9], low, dip], 'black': inner[4:9], 'yellow': [dip, low] + inner[9:13]}
    with at(0, 0, s * 0.126, s=(1, 1, s)):
        for col, edges in rim.items():
            v = [(*p, 0) for p in face[col]]; f = [tuple(t) for t in tessellate_polygon([[Vector(p) for p in v]])]
            for k in edges: a, b, p, q = line[k], line[(k + 1) % n], inner[(k + 1) % n], inner[k]; j = len(v); v += [(*a, -0.030), (*b, -0.030), (*b, -0.007), (*a, -0.007), (*p, 0), (*q, 0)]; f += [(j, j + 1, j + 2, j + 3), (j + 3, j + 2, j + 4, j + 5)]
            add(v, f, col, smooth=True, keep=True)
        cyl(0.012, 0.005, -0.080, 0.424, -0.001, 'steel', 8, rx=90, caps='t')


def engine():
    """The small engine that lies forwards under a lot of air: a round case, the cylinder with its ribs nearly level before it, the carburettor over it, a pipe from one to the other."""
    # Case and clutch cover are one skin from left to right, oily below: a cover set on a flat side would keep the light from that side.
    turns = [math.radians(-20 * k - 10) for k in range(18)]; corner = lambda a, p: math.copysign(abs(p) ** 0.55, p)
    case = lambda z, k: [(0.048 + 0.1175 * k * corner(a, math.cos(a)), 0.295 + 0.0910 * k * corner(a, math.sin(a)), z) for a in turns]; disc = lambda z, r: [(0.082 + r * math.cos(a), 0.292 + r * math.sin(a), z) for a in turns]
    loft([case(-0.085, 0.86), case(-0.066, 1), case(0.066, 1), case(0.084, 0.90), disc(0.087, 0.074), disc(0.102, 0.069), disc(0.104, 0.049), disc(0.099, 0.044), disc(0.105, 0.039)],
         lambda i, k: 'metalDark' if i == 6 or i < 4 and math.sin(turns[k] - math.radians(10)) < -0.75 else 'metal')
    lathe([(0.070, 0), (0.066, 0.016), (0, 0.021)], 0.052, 0.295, -0.080, 'metal', 16, rx=-90)          # over the flywheel
    with at(0.150, 0.330, 0, rz=11):
        box(0.150, 0.090, 0.086, 0.075, -0.045, 0, 'black', c=0.010)
        for k in range(6): box(0.0055, 0.132 - 0.004 * abs(k - 2), 0.122, 0.034 + k * 0.0165, -0.066 + 0.002 * abs(k - 2), 0, 'metalDark')
        box(0.062, 0.118, 0.112, 0.158, -0.059, 0, 'metal', c=0.014)
    with numbered(AIRY): tube([(0.318, 0.366, -0.048), (0.306, 0.420, -0.060), (0.250, 0.520, -0.040), (0.200, 0.628, -0.020)], 0.0038, 'black', 4, ends=False)
    lathe([(0, 0), (0.017, 0.002), (0.025, 0.010), (0.025, 0.030), (0.0185, 0.034), (0.0185, 0.082)], 0.150, 0.418, 0, 'metal', 12); lathe([(0.0225, 0), (0.0225, 0.018), (0.013, 0.026), (0, 0.026)], 0.150, 0.494, 0, 'black', 12)
    tube(rounded([(0.160, 0.470, 0), (0.248, 0.466, 0), (0.264, 0.385, 0)], 0.045), 0.014, 'metal', 8, ends=False); tube([(0.128, 0.470, 0), (0.030, 0.500, 0)], 0.020, 'black', 10, ends=False)


def exhaust():
    """The bright pipe on the right: out of the head downwards, where the heat has darkened it, back under the engine, and level past the rear wheel's middle. A long loop of wire keeps clothes from it."""
    chrome(rounded([(0.288, 0.320, 0.018), (0.288, 0.268, 0.040), (0.262, 0.200, 0.086), (0.190, 0.174, 0.112), (-0.190, 0.190, 0.135)], 0.040, 2), 0.0145, 8, lambda i, k: 'metalDark' if i < 4 else None, ends=False)
    # The silencer swells from the pipe to its full width, has a seam there, and draws in again at its open end.
    a, b = Vector((-0.175, 0.189, 0.135)), Vector((-0.764, 0.2293, 0.1402)); stops = ((0, 0.0155), (0.060, 0.0300), (0.199, 0.0420), (0.207, 0.0440), (0.215, 0.0425), (0.505, 0.0425), (0.590, 0.0350)); sky = {0: 'metal', 1: 'steel', 2: 'steel', 3: 'steel', 4: 'steel', 5: 'metal', 13: 'metalDark', 7: 'metalDark'}
    chrome([tuple(a.lerp(b, h / 0.590)) for h, _ in stops], tuple(r for _, r in stops), 14, lambda i, k: 'metalDark' if i in (2, 3) else sky.get(k, 'metal'), ends=False)
    with at(*a, rz=86.1, rx=0.5): lathe([(0.0350, 0.590), (0.0285, 0.588)], col='steel', seg=14); lathe([(0.0285, 0.588), (0, 0.545)], col='black', seg=14)
    tube([(-0.588, 0.350, 0.168), (-0.500, 0.349, 0.171), (-0.300, 0.300, 0.171), (-0.242, 0.280, 0.168), (-0.248, 0.262, 0.167), (-0.300, 0.272, 0.168), (-0.500, 0.321, 0.168), (-0.592, 0.330, 0.167)], 0.0065, 'metal', 5, closed=True)
    for x, y in ((-0.500, 0.324), (-0.262, 0.266)): tube([(x, y, 0.168), (x, 0.302, 0.080)], 0.0065, 'metalDark', 5, ends=False)


def frame_and_springs():
    """What carries it all: the pressed beam under the tank, the arms of the rear wheel with their springs, the chain in its tin case, foot rests, pedals."""
    sweep([(0.360, 0.742), (0.230, 0.655), (0.130, 0.616), (0.055, 0.556), (0.012, 0.480), (-0.040, 0.360), (-0.060, 0.285)], flat_bar(0.052, 0.070), 'black')
    box(0.235, 0.180, 0.190, -0.125, 0.455, 0, 'black', c=0.012); cyl(0.030, 0.156, 0.4135, 0.682, 0, 'black', 12, rz=26, caps='')
    box(0.030, 0.034, 0.210, -0.744, 0.697, 0, 'black')
    for s in (-1, 1):
        sweep([(-0.030, 0.640), (-0.300, 0.668), (-0.742, 0.714)], flat_bar(0.022, 0.030, s * 0.088), 'black'); sweep([(-0.430, 0.6560), (-0.730, 0.6920)], flat_bar(0.012, 0.030, s * 0.101), 'red')
        tube([(-0.055, 0.300, s * 0.078), (-0.548, 0.286, s * 0.078)], 0.0165, 'black', 8, ends=False)
        top, foot = Vector((-0.393, 0.652, s * 0.125)), Vector((-0.522, 0.302, s * 0.118)); on = lambda k: tuple(top.lerp(foot, k))
        tube([on(-0.03), on(0.46)], 0.025, 'red', 12); chrome([on(0.45), on(0.70), on(0.71), on(0.98)], (0.0195, 0.0195, 0.0085, 0.0085), ends=False)
        cyl(0.011, 0.066, top.x, top.y, s * 0.119 - 0.033, 'steel', 6, rx=90); cyl(0.015, 0.060, foot.x, foot.y, s * 0.104 - 0.030, 'steel', 6, rx=90)
        tube([(0.118, 0.232, s * 0.182), (0.118, 0.232, s * 0.282)], 0.0165, 'rubber', 8, taper=(0.0145, 0.0175))
    cyl(0.009, 0.380, 0.118, 0.232, -0.190, 'black', 6, rx=90, caps=''); box(0.040, 0.034, 0.140, 0.112, 0.200, 0, 'black', c=0.006)
    ends = [(x + 0.052 * math.cos(math.radians(a)), y + 0.052 * math.sin(math.radians(a))) for x, y, first in ((-0.505, 0.288, 90), (-0.085, 0.300, -90)) for a in [first + 180 * k / 5 for k in range(6)]]          # the tin case the chain runs in
    prism(ends, 0.040, z=-0.066, col='metal')
    # The pedals: the brake under the right foot, the gears under the left, the lever that starts it folded up along the case.
    tube([(-0.030, 0.222, 0.100), (0.020, 0.168, 0.140), (0.130, 0.160, 0.158), (0.190, 0.196, 0.160)], 0.0065, 'steel', 6, ends=False); box(0.050, 0.008, 0.042, 0.206, 0.194, 0.160, 'steel', rz=12)
    tube([(-0.075, 0.222, -0.132), (0.010, 0.242, -0.112), (0.190, 0.252, -0.136)], 0.0055, 'steel', 6, ends=False); [box(0.018, 0.017, 0.046, x, y - 0.0085, -0.142, 'rubber') for x, y in ((-0.075, 0.222), (0.190, 0.252))]
    tube([(-0.028, 0.262, 0.085), (-0.030, 0.268, 0.122), (-0.050, 0.345, 0.144), (-0.050, 0.404, 0.150)], 0.0080, 'steel', 6, ends=False); tube([(-0.058, 0.400, 0.150), (0.030, 0.410, 0.152)], 0.0095, 'rubber', 8)


def tail():
    """Its back: the long chromed mudguard that leaves the wheel in a straight tail with a rubber flap, the bent rail to hold on to, the lamps, and an empty holder for a plate."""
    x, y = REAR_; path = arc(x, y, 0.322, 14, 118, 11) + [(-0.735, 0.527), (-0.842, 0.372)]
    with numbered(SLICK):
        chromed_guard(path, 0.106, 0.014, 0.016); sweep([(-0.834, 0.386), (-0.866, 0.344), (-0.905, 0.314)], flat_bar(0.098, 0.006), 'rubber')
        half = [(-0.784, 0.880, 0.105), (-0.718, 0.698, 0.140), (-0.393, 0.664, 0.139)]; chrome(rounded([(p, q, -z) for p, q, z in reversed(half)] + half, 0.045, 2), 0.0105)
        for s in (-1, 1):
            tube([(-0.645, 0.700, s * 0.085), (-0.645, 0.690, s * 0.140)], 0.007, 'metalDark', 5, ends=False); blinker(-0.744, 0.646, s * 0.186, -1)
        tube([(-0.740, 0.646, -0.160), (-0.740, 0.646, 0.160)], 0.009, 'black', 7, ends=False); box(0.070, 0.092, 0.110, -0.760, 0.630, 0, 'black', c=0.008); box(0.052, 0.086, 0.118, -0.812, 0.633, 0, 'red', c=0.014)
        box(0.0055, 0.140, 0.172, -0.806, 0.540, 0, 'black', rz=-28)
    for s in (-1, 1): tube([(-0.560, 0.612, s * 0.036), (-0.560, 0.690, s * 0.082)], 0.008, 'black', 5, ends=False)


def blinker(x, y, z, way):
    """An amber lamp in a chromed shell, looking forwards or back."""
    with at(x, y, z, rz=-90 * way): lathe([(0, -0.036), (0.024, -0.020), (0.030, 0.008)], col='metal', seg=12); lathe([(0.0300, 0.008), (0.021, 0.022), (0, 0.026)], col='amberGlass', seg=12)


def wheel(x, y, r, thick):
    """One of its wheels with the drum its brake sits in."""
    with at(x, y, 0): spoked_wheel(r, thick, spokes=40, hub=0.060, wide=0.104, rim='metal'); cyl(0.0560, 0.074, 0, 0, -0.037, 'metal', 14, rx=90, caps='')


def fork():
    """All that turns with the handlebar, but not that itself: the wheel, the two legs in red sleeves, the mudguard close over the tyre, the square lamp between two amber ones, the clock over it."""
    x, y = FRONT; wheel(x, y, 0.275, 0.0285); cyl(0.010, 0.206, x, y, -0.103, 'steel', 6, rx=90)
    for s in (-1, 1):
        leg = lambda h, to, r, col, seg, ends: tube([(x - (q - y) * 0.4877, q, s * 0.076) for q in (h, to)], r, col, seg, ends=ends)
        leg(0.256, 0.480, 0.0190, 'metal', 9, True); chrome([(x - (q - y) * 0.4877, q, s * 0.076) for q in (0.478, 0.662)], 0.0145, ends=False); leg(0.655, 0.832, 0.0225, 'red', 12, False)
        with numbered(SLICK): box(0.050, 0.046, 0.030, 0.545, 0.516, s * 0.052, 'steel', rz=26)
    with at(0.4871, 0.660, 0, rz=26): box(0.050, 0.036, 0.204, -0.006, -0.018, 0, 'black')
    with at(0.404, 0.836, 0, rz=26): box(0.062, 0.016, 0.204, -0.012, -0.008, 0, 'metal', c=0.005)
    with numbered(SLICK):
        chromed_guard(arc(x, y, 0.300, 62, 180, 12), 0.100, 0.014, 0.020); sweep([(x - 0.299, y + 0.012), (x - 0.306, y - 0.030), (x - 0.326, y - 0.072)], flat_bar(0.092, 0.006), 'rubber')
        box(0.104, 0.128, 0.172, 0.505, 0.728, 0, 'black', c=0.024)
        # The lamp from its thin bright frame inwards: glass that bulges a little, and in its middle the ring of the round mirror one sees through it.
        pane = lambda px, r: [(px, 0.792 + sy * 0.043 + r * math.sin(a), sz * 0.065 + r * math.cos(a)) for sz, sy, first in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)) for a in [math.radians(first + 45 * k) for k in range(3)]]; eye = lambda px, r: [(px, 0.792 + r * math.sin(a), r * math.cos(a)) for a in [math.radians(30 * k - 75) for k in range(12)]]
        loft([pane(0.545, 0.022), pane(0.568, 0.022), pane(0.570, 0.014), pane(0.567, 0.013), eye(0.574, 0.048), eye(0.576, 0.041)], lambda i, k: ('metal', 'steel', 'metalDark', 'glass', 'metal', 'glass')[i])
        box(0.0055, 0.074, 0.196, 0.552, 0.628, 0, 'black', rz=12); box(0.080, 0.050, 0.048, 0.508, 0.686, 0, 'black')
        with at(0.470, 0.905, 0, rz=30): box(0.074, 0.086, 0.156, 0, -0.043, 0, 'black', c=0.013); box(0.0055, 0.050, 0.118, -0.0385, -0.022, 0, 'ivory')
        for s in (-1, 1): tube([(0.498, 0.792, s * 0.080), (0.498, 0.792, s * 0.158)], 0.0085, 'black', 6, ends=False); blinker(0.500, 0.792, s * 0.184, 1)
    tube([(0.404, 0.842, 0), (0.488, 0.884, 0)], 0.012, 'black', 6, ends=False)


def handlebar():
    """The high bar with its brace, rubber grips, the levers for brake and clutch, and the cables that fall in one bow before the clock."""
    half = [(0.394, 0.866, 0.108), (0.366, 0.988, 0.176), (0.348, 0.992, 0.218), (0.265, 0.972, 0.360)]
    with numbered(SLICK):
        chrome(rounded([(x, y, -z) for x, y, z in reversed(half)] + half, 0.030, 2), 0.0110, ends=False); tube([(0.375, 0.950, -0.152), (0.375, 0.950, 0.152)], 0.0050, 'steel', 5, ends=False)
        for s in (-1, 1):
            box(0.034, 0.032, 0.026, 0.394, 0.842, s * 0.045, 'metal'); a, b = Vector((0.329, 0.9875, s * 0.252)), Vector((0.263, 0.9715, s * 0.365)); tube([tuple(a.lerp(b, k)) for k in (0, 0.06, 0.07, 1)], 0.016, 'rubber', 8, taper=(0.020, 0.020, 0.0155, 0.0170))
            box(0.036, 0.034, 0.040, 0.350, 0.974, s * 0.220, 'metal', ry=s * -28)
            tube([(0.366, 0.990, s * 0.222), (0.386, 0.984, s * 0.262), (0.352, 0.972, s * 0.330), (0.318, 0.962, s * 0.386)], 0.0055, 'steel', 5, taper=(0.0055, 0.0055, 0.0050, 0.0075))
    with numbered(AIRY):
        for s, z, y in ((-1, -0.030, 0.660), (1, 0.022, 0.700), (1, 0.036, 0.610)): tube([(0.366, 0.984, s * 0.216), (0.440, 0.984 - abs(z) * 0.5, s * 0.170), (0.512, 0.946 + z * 0.3, s * 0.070 + z), (0.500, 0.850, z), (0.430, y, z)], 0.0036, 'black', 4, ends=False)


def motorbike():
    with at(0, 0, 0.10, rx=-LEANS):
        wheel(*REAR_, 0.284, 0.032); cyl(0.011, 0.222, *REAR_, -0.111, 'steel', 6, rx=90); tank(); saddle(); engine(); exhaust(); frame_and_springs(); tail(); [side_cover(s) for s in (-1, 1)]
        x, y, back = STEERS
        with at(x, y, 0, rz=back), at(ry=TURNED), at(rz=-back), at(-x, -y, 0): fork(); handlebar()
    # The stand has swung out to the left and really carries it, so it is drawn on the level ground and not with the leaning rest.
    a = math.radians(LEANS); y, z = 0.214 * math.cos(a) - 0.082 * math.sin(a), 0.10 - 0.082 * math.cos(a) - 0.214 * math.sin(a)
    tube([(-0.020, y, z), (0.012, 0.004, -0.125)], 0.009, 'black', 7, ends=False); box(0.066, 0.0055, 0.036, 0.016, 0, -0.130, 'black')


# ---- the bicycle ---------------------------------------------------------------------------------------------------------

AXLES, HUB_HIGH, CRANK = (-0.580, 0.580), 0.355, (-0.050, 0.300)          # where its wheels turn, how high, and where its pedals do
STEEP = 0.404                                                              # so far the head leans back for each metre up: 68 degrees to the level
GRIP_OUT = ((0.246, 0.970, 0), (0.292, 0.985, 0.054), (0.336, 0.987, 0.125), (0.338, 0.985, 0.200), (0.285, 0.979, 0.260), (0.205, 0.970, 0.277), (0.080, 0.950, 0.280))


def joined(a, b, r):
    """A tube of the frame, thicker at each end by the sleeve in which it meets the next."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); w = r + 0.0035; tube([tuple(p) for p in (a, a + d * 0.040, a + d * 0.046, b - d * 0.046, b - d * 0.040, b)], r, 'black', 7, taper=(w, w, r, r, w, w), ends=False)


def bicycle_frame():
    """Two level tubes close under each other, the seat tube and the steering equally steep, and a fork with a big bow forwards."""
    joined((*CRANK, 0), (-0.260, 0.820, 0), 0.0145); joined((-0.252, 0.800, 0), (0.309, 0.800, 0), 0.0125); joined((-0.230, 0.745, 0), (0.331, 0.745, 0), 0.0125); joined((0.343, 0.715, 0), (*CRANK, 0), 0.0145)
    head = lambda y: (0.345 - (y - 0.710) * STEEP, y, 0); tube([head(y) for y in (0.692, 0.708, 0.834, 0.850)], 0.0175, 'black', 9, taper=(0.0200, 0.0170, 0.0170, 0.0200))
    cyl(0.020, 0.074, *CRANK, -0.037, 'black', 9, rx=90); box(0.034, 0.026, 0.112, 0.355, 0.675, 0, 'black', c=0.008, rz=22)
    for s in (-1, 1):
        tube([(-0.255, 0.795, s * 0.020), (-0.580, 0.355, s * 0.060)], 0.0080, 'black', 7, ends=False); tube([(-0.066, 0.300, s * 0.030), (-0.580, 0.355, s * 0.060)], 0.0090, 'black', 7, ends=False)
        tube([(0.355, 0.690, s * 0.046), (0.411, 0.551, s * 0.049), (0.438, 0.488, s * 0.051), (0.474, 0.434, s * 0.053), (0.524, 0.390, s * 0.055), (0.580, 0.355, s * 0.056)], 0.0135, 'black', 7, taper=(0.0135, 0.0125, 0.0115, 0.0105, 0.0090, 0.0080), ends=False)
    for x in AXLES: cyl(0.0095, 0.170, x, HUB_HIGH, -0.085, 'steel', 6, rx=90)


def bicycle_wheels():
    """28 inches, a thumb's breadth of tyre, under round black mudguards. The back one ends in a white tail with a red eye."""
    for x in AXLES:
        with at(x, HUB_HIGH, 0): spoked_wheel(0.355, 0.019, spokes=40, hub=0.021, wide=0.100, rim='pipe')
    section = [(-0.030, -0.014), (-0.013, 0.009), (0.013, 0.009), (0.030, -0.014), (0, 0.004)]; back, front_ = AXLES
    sweep(arc(back, HUB_HIGH, 0.385, 2, 138, 14), section, 'black'); sweep(arc(back, HUB_HIGH, 0.385, 138, 164, 3), section, 'ivory'); sweep(arc(front_, HUB_HIGH, 0.385, 74, 198, 13), section, 'black')
    for x, a in ((back, 152), (front_, 176)):
        for s in (-1, 1): q = math.radians(a); tube([(x + 0.375 * math.cos(q), HUB_HIGH + 0.375 * math.sin(q), s * 0.028), (x, HUB_HIGH, s * 0.066)], 0.0026, 'steel', 4, ends=False)
    q = math.radians(155)
    with at(back + 0.394 * math.cos(q), HUB_HIGH + 0.394 * math.sin(q), 0, rz=65): lathe([(0.018, 0), (0.016, 0.010), (0, 0.014)], col='red', seg=10)


def chain_and_pedals():
    """The bright chain wheel cut out like a flower, the chain, over it a tin cover bent like a hockey stick, and the pedals with their blocks of rubber."""
    x, y = CRANK
    with at(x, y, 0.045):
        lathe([(0.072, -0.0025), (0.0965, -0.0015), (0.0965, 0.0015), (0.072, 0.0025)], col='pipe', seg=24, rx=90); cyl(0.020, 0.010, 0, 0, -0.005, 'steel', 9, rx=90, caps='t')
        for k in range(5):
            with at(rz=72 * k + 20): prism([(0.014, -0.012), (0.050, -0.006), (0.076, -0.015), (0.076, 0.015), (0.050, 0.006), (0.014, 0.012)], 0.003, z=0.0015, col='pipe')
    cyl(0.039, 0.004, AXLES[0], HUB_HIGH, 0.0425, 'metalDark', 12, rx=90, caps='t')
    for line in ([(-0.052, 0.3965), (-0.578, 0.3935)], [(-0.060, 0.2040), (-0.330, 0.2560), (-0.586, 0.3165)]): sweep(line, flat_bar(0.006, 0.008, 0.045), 'metalDark')
    w = 0.0215; sweep([(-0.515, 0.408), (-0.060, 0.414)] + arc(x, y, 0.115, 78, 8, 5), [(0.026, w), (0.026, w - 0.004), (0.0600, w - 0.004), (0.0600, -w), (0.0640, -w), (0.0640, w - 0.007), (0.0580, w)], 'black')
    for s in (-1, 1):
        px = x + s * 0.165; chrome([(x - s * 0.012, y, s * 0.075), (px + s * 0.010, y, s * 0.081)], (0.0135, 0.0085)); box(0.012, 0.012, 0.096, px, y - 0.006, s * 0.135, 'steel')
        for a in (-1, 1): box(0.024, 0.021, 0.088, px + a * 0.024, y - 0.0105, s * 0.136, 'rubber')
    cyl(0.0085, 0.146, *CRANK, -0.073, 'steel', 6, rx=90)


def bicycle_saddle():
    """A leather saddle on two coil springs, hollow where one sits, its sides drawn down, copper rivets along its back."""
    rows = ((-0.432, 0.930, 0.080, 0.030), (-0.427, 0.940, 0.094, 0.046), (-0.416, 0.945, 0.101, 0.054), (-0.370, 0.943, 0.103, 0.055), (-0.310, 0.932, 0.078, 0.054), (-0.255, 0.928, 0.041, 0.050), (-0.180, 0.930, 0.025, 0.038), (-0.162, 0.925, 0.016, 0.022)); rings = []
    for x, top, half, down in rows: side = [(x, top - down * h, half * f) for h, f in ((1, 0.94), (0.65, 1.0), (0.36, 0.98), (0.15, 0.88), (0.03, 0.62))]; rings.append(side + [(x, top, 0)] + [(p, y, -z) for p, y, z in reversed(side)])
    loft(rings, lambda i, k: 'leather')
    for z in (-0.054, -0.018, 0.018, 0.054): lathe([(0.0050, 0), (0, 0.0035)], -0.4285, 0.924, z, 'copper', 6, rz=90)
    chrome([(-0.258, 0.812, 0), (-0.292, 0.897, 0)], 0.0125, ends=False); box(0.044, 0.030, 0.040, -0.296, 0.872, 0, 'metalDark'); tube([(-0.392, 0.840, -0.072), (-0.392, 0.840, 0.072)], 0.0065, 'black', 6)
    for s in (-1, 1):
        tube([(-0.392, 0.842, s * 0.056), (-0.350, 0.860, s * 0.036), (-0.296, 0.888, s * 0.020), (-0.225, 0.884, s * 0.013), (-0.176, 0.905, s * 0.006)], 0.0055, 'black', 4, ends=False)
        tube([(-0.392 + 0.0190 * math.cos(math.pi * k / 3), 0.840 + 0.058 * k / 15, s * 0.058 + 0.0190 * math.sin(math.pi * k / 3)) for k in range(16)], 0.0045, 'metal', 4, ends=False)


def twisted(a, b, wide, thick, col):
    """A leg of flat iron with half a turn in it, as a smith puts one there to make it stiff."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((0, 0, 1))).normalized(); w = d.cross(u); v = []; stops = ((0, 0), (0.36, 0), (0.44, 90), (0.52, 180), (1, 180))
    for k, turn in stops: q = math.radians(turn); p, r = u * math.cos(q) + w * math.sin(q), w * math.cos(q) - u * math.sin(q); m = a.lerp(b, k); v += [tuple(m + p * (i * wide / 2) + r * (j * thick / 2)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    add(v, [(i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k) for i in range(len(stops) - 1) for k in range(4)], col, smooth=True)


def carrier_and_stand():
    """The carrier over the back wheel with its raised loop and the rusty clamp, and the stand, which is folded up because the wall holds the bicycle."""
    y = 0.812
    for s in (-1, 1): sweep([(-0.330, y), (-0.800, y)], flat_bar(0.006, 0.020, s * 0.072), 'black'); twisted((-0.690, 0.806, s * 0.065), (-0.580, 0.352, s * 0.069), 0.017, 0.0045, 'black'); tube([(-0.335, y, s * 0.070), (-0.300, 0.745, s * 0.022)], 0.006, 'black', 5, ends=False)
    for x in (-0.333, -0.560, -0.797): box(0.018, 0.0055, 0.138, x, y + 0.0005, 0, 'black')
    for z in (-0.036, 0, 0.036): box(0.462, 0.0055, 0.014, -0.565, y + 0.0045, z, 'black')
    tube([(-0.795, y, -0.070), (-0.850, 0.874, -0.066), (-0.862, 0.886, -0.050), (-0.862, 0.886, 0.050), (-0.850, 0.874, 0.066), (-0.795, y, 0.070)], 0.0055, 'black', 6, ends=False)
    tube([(-0.420, y + 0.018, -0.046), (-0.715, y + 0.020, -0.046), (-0.733, y + 0.020, 0), (-0.715, y + 0.020, 0.046), (-0.420, y + 0.018, 0.046)], 0.0045, 'rustDark', 5, ends=False); tube([(-0.420, y + 0.019, -0.060), (-0.420, y + 0.019, 0.060)], 0.0085, 'rustDark', 6)
    for s in (-1, 1): sweep([(-0.572, 0.352), (-0.950, 0.437)], flat_bar(0.005, 0.021, s * 0.076), 'black')
    box(0.022, 0.0055, 0.158, -0.944, 0.432, 0, 'black', rz=-13); tube([(-0.932, 0.436, 0), (-0.938, 0.474, 0)], 0.004, 'metalDark', 4); tube([(-0.605, 0.372, 0.080), (-0.780, 0.412, 0.080)], 0.0070, 'steel', 6)


def bars_and_brakes():
    """The handlebar that bends back to the rider, and under it the levers and rods that work its brakes: on such a bicycle no cable is to be seen."""
    chrome([(0.300, 0.822, 0), (0.246, 0.957, 0), (0.240, 0.972, 0)], 0.0125, ends=False); cyl(0.0185, 0.050, 0.247, 0.970, -0.025, 'steel', 9, rx=90)
    chrome(bend([(x, y, -z) for x, y, z in reversed(GRIP_OUT[1:])] + list(GRIP_OUT), 2), 0.0110, ends=False)
    for s in (-1, 1):
        a, b = Vector((0.202, 0.9695, s * 0.2773)), Vector((0.077, 0.9495, s * 0.2801)); tube([tuple(a.lerp(b, k)) for k in (0, 0.10, 0.11, 1)], 0.016, 'rubber', 8, taper=(0.0195, 0.0195, 0.0155, 0.0165))
        tube([(0.110, 0.908, s * 0.268), (0.222, 0.930, s * 0.258), (0.300, 0.950, s * 0.205), (0.318, 0.956, s * 0.120), (0.318, 0.956, 0)], 0.0048, 'steel', 4)
        tube([(0.318, 0.953, s * 0.150), (0.336, 0.986, s * 0.150)], 0.0050, 'metalDark', 5, ends=False)
        tube([(0.318, 0.956, s * 0.016), (0.352, 0.862, s * 0.016), (0.418, 0.700, s * 0.018), (0.424, 0.684, s * 0.038), (0.440, 0.622, s * 0.037)], 0.0036, 'steel', 4, ends=False); box(0.040, 0.013, 0.016, 0.442, 0.615, s * 0.0295, 'rubber', rz=-42)
    tube([(0.418, 0.700, -0.022), (0.418, 0.700, 0.022)], 0.0040, 'steel', 5); box(0.058, 0.011, 0.044, 0.356, 0.748, 0, 'metalDark', rz=-22)
    # The rod to the back wheel runs along under the down tube, and its stirrup holds the rim from in front.
    tube([(0.318, 0.950, -0.030), (0.330, 0.700, -0.030), (0.300, 0.640, -0.028), (-0.060, 0.262, -0.026), (-0.205, 0.291, -0.020)], 0.0032, 'steel', 4, ends=False); tube([(-0.262, 0.318, -0.036), (-0.210, 0.292, -0.030), (-0.210, 0.292, 0.030), (-0.262, 0.318, 0.036)], 0.0038, 'steel', 5)
    with at(0.332, 0.996, -0.110): lathe([(0.010, -0.002), (0.027, 0.011), (0.022, 0.028), (0, 0.037)], col='steel', seg=14); box(0.012, 0.004, 0.030, 0.022, 0.006, 0.018, 'metalDark')


def bicycle():
    """It leans back until the left end of its handlebar rests on the wall. Nobody lies on tubes, so she can only go round it."""
    with numbered(SLICK), at(0, 0, 0.11, rx=-7): bicycle_wheels(); bicycle_frame(); chain_and_pedals(); bicycle_saddle(); carrier_and_stand(); bars_and_brakes()


def build():
    with weight(THING):
        with part('acrossMotorbike', moves=False), seat('motorbike'): motorbike()
        with part('yardBicycle', moves=False), seat('bicycle'): bicycle()
