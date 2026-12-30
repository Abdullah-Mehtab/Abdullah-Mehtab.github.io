# ABOUTME: Everything one walks on out of doors: the road with its lines, lids, sunken and mended places, the kerb, the pavement, the open drain with its slabs, the strip before the houses, the brick floors of both yards, the square round the tree.
# ABOUTME: The road, its lines, the kerb and the pavement lie where the page has them and wear its colours, because the game begins in the page's picture.
from pieces import *

CURB = 0.13                                                       # how deep a kerb stone is
# Where the road has sunk in: x, z, how long, how wide, how deep, and how much of that stands under water.
DIPS = ((-7.30, 8.55, 1.70, 1.05, 0.035, 0.45), (8.40, 4.55, 1.35, 0.95, 0.028, 0.0), (17.60, 8.95, 1.90, 1.10, 0.038, 0.55))
TRENCH = (0.78, 1.36)                                             # somebody has opened the road here from side to side, and closed it again
# And here in squares: x, z, how long, how wide, how far it is turned. The new asphalt has become as grey as the old, so one knows them by the tar in the joint round them.
MENDED = ((-15.60, 5.20, 1.50, 1.10, 1.5), (-5.00, 4.20, 1.20, 0.90, -2.0), (5.40, 7.20, 1.70, 1.10, 0.8), (14.90, 7.05, 1.40, 1.00, -1.2), (20.90, 4.90, 1.20, 1.20, 2.2))
TURNS = 32                                                        # points round a sunken place
LIDS = ((-2.30, 8.00), (9.60, 7.60))
# What lies before each door across the road: bricks on edge, cement, stone slabs, thin old bricks.
BEFORE = {'A': 'yardBrick', 'B': 'cement', 'C': 'slabs', 'D': 'yardBrick', 'E': 'brickOld', 'F': 'cement'}
CHANNEL, GRATE = (-0.20, 1.10, -14.53, -14.67), (1.10, 1.40, -14.45, -14.75)          # where the pump's water runs off (pump.py lays it)


def level(x0, x1, near, back, y, col, holes=()):
    """A level piece of ground from x0 to x1, from the nearer z back to the further one, with holes given the same way."""
    panel((x0, y, near), (1, 0, 0), (0, 0, -1), x1 - x0, near - back, col, [(a - x0, near - c, b - x0, near - d) for a, b, c, d in holes])


def bowl(x, z, long, wide, q=1.0, sway=None):
    """A line round the middle of a sunken place, q of the way out to its rim, as x and z: a rectangle with very round corners. sway: how far each point is moved; the further in, the more, so that the water has a shore and not the rim of a dish."""
    p, out = 2.6, []
    for k in range(TURNS): c, s = math.cos(2 * math.pi * k / TURNS), math.sin(2 * math.pi * k / TURNS); e = q * (1 + (sway[k] if sway else 0) * (1 - q)) * (abs(c) ** p + abs(s) ** p) ** (-1 / p); out.append((x + long / 2 * c * e, z - wide / 2 * s * e))
    return out


def dip(x, z, long, wide, deep, water, seed):
    """A place where the road has sunk in: rings of points from near its middle out to its rim, which meets the road, so that nothing trips. Water stands in the middle and round the water the road is wet; both are drawn here. Gives back the rings that belong to the dry road, and the point in its middle if that is dry too."""
    r = random.Random(seed); high = lambda q: ROAD - deep * max(0.0, 1 - q ** 2.6) ** 0.8; middle = (x, high(0), z)
    ripple = lambda much, *turns: [much * sum(math.sin(2 * math.pi * k * m / TURNS + b) for m, b in some) for some in ([(m, r.uniform(0, 6.3)) for m in turns],) for k in range(TURNS)]
    line = lambda *some: [(a, high(q), b) for k, q in enumerate(some if len(some) > 1 else some * TURNS) for a, b in (bowl(x, z, long, wide, q, sway)[k],)]
    stands = (1 - (1 - water) ** (1 / 0.8)) ** (1 / 2.6); damp = [min(0.955, stands + 0.085 + b) for b in ripple(0.026, 2, 3, 5)]; sway = ripple(0.34, 1, 2, 3)
    if not water: return [line(q) for q in (0.3, 0.55, 0.75, 0.9, 1.0)], [middle]
    wet = [line(0.3), line(0.6), line(stands), line(*[stands + (d - stands) * 0.55 for d in damp]), line(*damp)]; v = [middle, *[p for ring_ in wet[:4] for p in ring_]]; add(v, fan(0, 1) + [f for k in range(3) for f in band(1 + k * TURNS, 1 + (k + 1) * TURNS)], 'asphaltDark', smooth=True, keep=True)
    add(wet[3] + wet[4], band(0, TURNS), 'roadDamp', smooth=True, keep=True)          # further out it is nearly dry again
    with numbered(STILL), at(0, high(stands), 0, rx=-90): flat([(a, -b) for a, b in bowl(x, z, long * 1.004, wide * 1.004, stands, sway)], 0, 'waterDark')
    return [wet[-1], line(0.975), line(1.0)], []


def fan(middle, first): return [(middle, first + k, first + (k + 1) % TURNS) for k in range(TURNS)]


def band(inner, outer): return [(inner + k, outer + k, outer + (k + 1) % TURNS, inner + (k + 1) % TURNS) for k in range(TURNS)]


def asphalt():
    """The road with its sunken places, all that is dry of it one body, so that its light has no border round them."""
    v, f, left = [(WEST, ROAD, LIP), (WEST, ROAD, KERB)], [], (0, 1); q = TURNS // 4
    for seed, one in enumerate(DIPS):
        x, z, long, wide, *_ = one; a, b, near, far = x - long / 2 - 0.1, x + long / 2 + 0.1, z + wide / 2 + 0.1, z - wide / 2 - 0.1; k = len(v); rings, middle = dip(*one, seed); v += [(px, ROAD, pz) for px in (a, b) for pz in (LIP, near, far, KERB)] + [p for ring_ in rings for p in ring_] + middle
        o = k + 8 + (len(rings) - 1) * TURNS; f += [f_ for m in range(len(rings) - 1) for f_ in band(k + 8 + m * TURNS, k + 8 + (m + 1) * TURNS)] + (fan(len(v) - 1, k + 8) if middle else [])
        f += [(*left, k + 3, k + 2, k + 1, k) if len(left) == 2 else (left[0], k, k + 1, k + 2, k + 3, *left[1:]), (k, k + 4, k + 5, k + 1), (k + 2, k + 6, k + 7, k + 3)]
        # From the four corners of the piece to the points of the rim, which begin on the right and go round the far side.
        corners = (k + 6, k + 2, k + 1, k + 5); f += [(corners[c], o + (c * q + m + 1) % TURNS, o + c * q + m) for c in range(4) for m in range(q)] + [(corners[c - 1], corners[c], o + c * q) for c in range(4)]; left = (k + 4, k + 7, k + 6, k + 5)
    v += [(EAST, ROAD, LIP), (EAST, ROAD, KERB)]; f.append((left[0], len(v) - 2, len(v) - 1, *left[1:])); up = lambda c: sum(v[m][2] * v[n][0] - v[m][0] * v[n][2] for m, n in zip(c, c[1:] + c[:1])) > 0
    add(v, [c if up(c) else tuple(reversed(c)) for c in f], 'asphalt', smooth=True, keep=True)


def grains(places, col, r, y):
    """What lies singly on the ground. places: x, z, how long along x and how wide each is. A crumb has three or four corners, a streak seven."""
    v, f = [], []
    for x, z, long, wide in places:
        n = 7 if long > 4 * wide else r.choice((3, 4, 4)); a = r.choice((0.45, 3.6)) if n == 7 else r.uniform(0, 6.283); lean = r.uniform(-0.05, 0.05); f.append(tuple(range(len(v), len(v) + n)))
        for k in range(n): b = a + 2 * math.pi * (k + r.uniform(-0.2, 0.2)) / n; q = r.uniform(0.35, 0.55); px = long * q * math.cos(b); v.append((x + px, y, z - wide * q * math.sin(b) + px * lean))
    with numbered(THIN): add(v, f, col, keep=True)


def drift(x0, x1, z, deep, way, col, r, y):
    """Dust that has gathered along something straight, from x0 to x1: one side lies against it at z, the other thins out up to so deep before it, towards way (1 or -1). It runs out at both ends.
    It thins out in streaks along the road, as wheels and rain leave it, and in crumbs: with one clean line for an edge it would be a piece of paper."""
    long = x1 - x0; n = round(long / 0.10); waves = [(k, r.uniform(0, 2 * math.pi), r.uniform(0.6, 1) / k ** 0.5) for k in (2, 3, 5, 8, 13)]
    far = lambda t: deep * math.sin(math.pi * t) ** 0.6 * max(0.10, 0.44 + 0.13 * sum(m * math.sin(k * math.pi * t + b) for k, b, m in waves))
    m = n // 2
    with numbered(THIN), at(0, y, z, rx=-90):
        if col == 'roadDust': flat([(x0 - 0.10, 0), (x1 + 0.10, 0)] + [(x0 + long * k / m + r.uniform(-0.04, 0.04), -way * (far(k / m) * 1.12 + 0.035 + r.uniform(0, 0.05))) for k in range(m, -1, -1)], 0, 'roadFilm')          # a film of it reaches a little further
        flat([(x0, 0), (x1, 0)] + [(x0 + long * k / n + r.uniform(-0.03, 0.03), -way * max(0.004, far(k / n) + r.uniform(-0.025, 0.02))) for k in range(n - 1, 0, -1)], 0.0036, col)
    lie = []
    for _ in range(round(6 * long)): t, off = r.uniform(0.03, 0.97), r.random() ** 1.4; lie.append((x0 + long * t, z + way * (far(t) + off * deep * 0.55), r.uniform(0.20, 0.62) * (1.05 - 0.6 * off), r.uniform(0.014, 0.036) * (1.1 - 0.8 * off)))
    for _ in range(round(9 * long)): t = r.uniform(0.01, 0.99); size = r.uniform(0.010, 0.026); lie.append((x0 + long * t, z + way * (far(t) + min(r.expovariate(1 / (0.35 * deep)), 0.45)), size * 1.5, size))
    grains(lie, col, r, y + 0.0072)


def tar(line, r, closed=False, y=ROAD + 0.0045):
    """Tar that somebody has poured along a line of points (x and z), wider here and narrower there. closed: it comes back to where it began. Two steps of it at a time are one body, which has one light: a longer one would be too narrow for the dots of its own light and look broken."""
    n, v = len(line), []; many = n if closed else n - 1
    for i, (x, z) in enumerate(line):
        a, b = line[i - 1] if i or closed else line[i], line[(i + 1) % n] if i < n - 1 or closed else line[i]; dx, dz = b[0] - a[0], b[1] - a[1]; k = r.uniform(0.008, 0.017) / math.hypot(dx, dz); v.append(((x - dz * k, y, z + dx * k), (x + dz * k, y, z - dx * k)))
    with numbered(THIN):
        for i in range(0, many, 2): some = [v[k % n] for k in range(i, min(i + 2, many) + 1)]; add([p for pair in some for p in pair], [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(len(some) - 1)], 'asphaltDark', keep=True)


def cut(x, z, w, d, turn, r):
    """The line of a saw round a square place of the road."""
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn)); sides = []
    for (ax, az), (bx, bz) in zip(*(((-w, -d), (w, -d), (w, d), (-w, d)), ((w, -d), (w, d), (-w, d), (-w, -d)))):
        many = max(3, round(math.dist((ax, az), (bx, bz)) / 2 / 0.22)); sides += [(ax + (bx - ax) * q, az + (bz - az) * q) for k in range(many) for q in ((k + (0.10 if k == 0 else 0)) / many,)] + [(ax + (bx - ax) * 0.97, az + (bz - az) * 0.97)]
    return [(x + (a * c + b * s) / 2 + r.uniform(-0.005, 0.005), z + (b * c - a * s) / 2 + r.uniform(-0.005, 0.005)) for a, b in sides]


def edging(x0, x1, n, high, deep, foot, col, r):
    """A row of n stones from x0 to x1 along the edge of what lies behind them, which is at z 0. They look to +z, their upper edge is worn round, their ends a little too, and mortar fills the joints. foot: how high they stand; what is hidden is not drawn."""
    long, c, e, gap = (x1 - x0) / n, 0.012, 0.007, 0.0025; full = [(deep, 0), (deep, high - c), (deep - c, high), (-0.002, high), (-0.002, high - 0.012)]; less = [(deep - e, 0), (deep - e, high - c), (deep - c, high - e), (-0.002, high - e)]
    for k in range(n):
        up = foot + r.uniform(0.0005, 0.0025); a, b = x0 + k * long + gap, x0 + (k + 1) * long - gap; v = [(x, up + y, z) for x in (a + e, b - e) for z, y in full] + [(x, up + y, z) for x in (a, b) for z, y in less]
        add(v, [(i, 5 + i, 6 + i, 1 + i) for i in range(4)] + [(10 + i, i, 1 + i, 11 + i) for i in range(3)] + [(5 + i, 14 + i, 15 + i, 6 + i) for i in range(3)], col, keep=True)
    v = [(x0 + k * long + s * (gap + 0.002), foot + y, z) for k in range(1, n) for s in (-1, 1) for z, y in less]; add(v, [(q + i, q + 4 + i, q + 5 + i, q + 1 + i) for q in range(0, len(v), 8) for i in range(3)], 'cementDark', keep=True)


def lid(r=0.34):
    """An iron lid in its ring of stone, with the ribs that keep people from slipping."""
    lathe([(r + 0.11, 0.0), (r + 0.10, 0.007), (r + 0.012, 0.008), (r + 0.010, 0.0)], col='cementDark', seg=38); lathe([(r, 0.0), (r, 0.006), (r - 0.010, 0.008), (r - 0.022, 0.004), (0, 0.004)], col='metalDark', seg=38)
    for q in (0.72, 0.36): lathe([(r * q + 0.012, 0.0035), (r * q + 0.009, 0.0080), (r * q - 0.009, 0.0080), (r * q - 0.012, 0.0035)], col='metalDark', seg=24)
    for k in range(12):
        with at(ry=30 * k): box(r * 0.20, 0.0045, 0.018, r * 0.54, 0.0035, 0, 'metalDark', skip='b')


def road():
    """The road and what has happened to it over the years."""
    r = random.Random(31); asphalt()
    with numbered(THIN): [panel((k * 2.7 - 0.7, ROAD + 0.004, 6.0), (1, 0, 0), (0, 0, -1), 1.4, 0.13, 'white') for k in range(-6, 9)]
    for x in TRENCH: tar([(x + r.uniform(-0.012, 0.012), KERB + 0.01 + (LIP - KERB - 0.02) * k / 30) for k in range(31)], r)
    for z in (5.10, 8.35): tar([(TRENCH[0] + 0.03, z), (sum(TRENCH) / 2, z + r.uniform(-0.01, 0.01)), (TRENCH[1] - 0.03, z + 0.02)], r)
    for one in MENDED: tar(cut(*one, r), r, closed=True)
    # Two cracks that somebody has filled in passing.
    for x, z, dx, dz, n in ((1.41, 6.90, 0.135, -0.045, 11), (-5.66, 4.62, -0.13, 0.055, 9)): tar([(x + dx * k + r.uniform(-0.02, 0.02), z + dz * k + r.uniform(-0.045, 0.045)) for k in range(n)], r)
    # Dust gathers where nobody drives: along the drain, before the store, along the kerb.
    for a, b, deep in ((-18.4, -13.8, 0.30), (-12.6, -6.4, 0.44), (-5.1, 0.4, 0.62), (1.7, 8.3, 0.50), (9.6, 16.2, 0.36), (18.9, 23.0, 0.46)): drift(a, b, LIP, deep, -1, 'roadDust', r, ROAD + 0.0045)
    for a, b, deep in ((-9.6, -2.2, 0.24), (3.6, 9.4, 0.27), (10.8, 14.4, 0.20)): drift(a, b, KERB, deep, 1, 'roadDust', r, ROAD + 0.0045)
    # Oil, where the rickshaw and the motorbike have stood: one place where most of it fell, and drops round it.
    for x, zz, w, d in ((-13.4, 3.3, 0.36, 0.24), (-8.6, 9.75, 0.24, 0.17)): stain(x, zz, w, d, 'asphaltDark', r, ROAD + 0.0065, 20, 0.20); grains([(x + r.gauss(0, w * 0.55), zz + r.gauss(0, d * 0.60), size * 1.3, size) for size in [r.uniform(0.012, 0.045) for _ in range(26)]], 'asphaltDark', r, ROAD + 0.0105)
    for x, zz in LIDS:
        with at(x, ROAD, zz, ry=r.uniform(0, 90)): lid()


def pavement():
    """The pavement before the house, and the stones of its kerb. It goes a little way under the garden wall."""
    back = -0.31; level(WEST, -EDGE, KERB - CURB, back, PAVED, 'pavement'); level(-EDGE, EDGE, KERB - CURB, FACE, PAVED, 'pavement'); level(EDGE, EAST, KERB - CURB, SIDE_Z[0], PAVED, 'pavement')
    with at(0, 0, KERB - CURB): edging(WEST, EAST, 46, PAVED - ROAD, CURB, ROAD, 'stone', random.Random(32))


def drain():
    """The open drain along the houses: a lip of cement, a hollow bottom with water in it, stones at its far edge, and a slab before every door."""
    lip = [(LIP - 0.018, ROAD - 0.008), (LIP, ROAD), (DRAIN[0] - 0.010, ROAD), (DRAIN[0], ROAD - 0.010), (DRAIN[0], ROAD - 0.055)]; hollow = [(DRAIN[0], ROAD - 0.055), (DRAIN[0], -0.165), (DRAIN[0] + 0.045, -0.210), (sum(DRAIN) / 2, DEEP_DRAIN), (DRAIN[1] - 0.045, -0.210), (DRAIN[1], -0.165), (DRAIN[1] + 0.004, ROAD + 0.005)]; r, n = random.Random(33), 12; long = (EAST - WEST) / n
    # In lengths, because the longer a piece is, the coarser is the light on it. The lip goes a little way under the asphalt: narrower than 9 cm it would get one light for all its length (sheet.py).
    for k in range(n):
        for line, col in ((lip, 'cementDark'), (hollow, 'gutter')): m = len(line); add([(WEST + (k + e) * long, y, z) for e in (0, 1) for z, y in line], [(i, i + 1, i + 1 + m, i + m) for i in range(m - 1)], col, keep=True)
    with numbered(STILL): level(WEST, EAST, DRAIN[1] - 0.075, DRAIN[0] + 0.075, DEEP_DRAIN + 0.009, 'waterDark')
    with at(0, 0, APRON, ry=180): edging(-EAST, -WEST, 42, 0.105, APRON - DRAIN[1], -0.105, 'kerb', r)
    for a, b in SLABS:
        n = max(1, round((b - a) / 0.62)); w = (b - a) / n
        for k in range(n): box(w - 0.007, 0.080 - r.uniform(0, 0.004), DRAIN[1] - LIP - 0.024, a + (k + 0.5) * w, ROAD, (LIP + DRAIN[1]) / 2 + 0.010, 'stone', c=0.012, ry=r.uniform(-0.5, 0.5))
    # Under the iron gate three bars close it, welded to the gate's lower rail (closings.py, gate), and at the other end lies a grate.
    with numbered(SLICK): [cyl(0.011, ROAD + 0.05 - DEEP_DRAIN, WEST - 0.05, DEEP_DRAIN - 0.005, DRAIN[0] + 0.30 * (k + 0.5) / 3, 'rust', 8) for k in range(3)]
    box(0.90, 0.030, 0.035, EAST - 0.45, ROAD - 0.004, DRAIN[0] + 0.018, 'metalDark', c=0.004); box(0.90, 0.030, 0.035, EAST - 0.45, ROAD - 0.004, DRAIN[1] - 0.018, 'metalDark', c=0.004); [box(0.018, 0.022, 0.270, EAST - 0.88 + k * 0.066, ROAD, (DRAIN[0] + DRAIN[1]) / 2, 'metalDark', c=0.003) for k in range(14)]


def apron():
    """The strip before the houses. Each owner has laid his own, so no two beside each other are alike."""
    r = random.Random(34)
    for k, what in BEFORE.items():
        x0, x1, _ = PLOTS[k]
        if what != 'slabs': level(x0, x1, FRONTS, APRON, GROUND, what); continue
        n = 7; w = (x1 - x0) / n
        for i in range(n):
            x, cut_ = x0 + (i + 0.5) * w, APRON + (FRONTS - APRON) * (0.46 + 0.05 * (i % 3))
            for a, b in ((APRON, cut_ - 0.005), (cut_ + 0.005, FRONTS)): box(w - 0.010, 0.030, b - a, x, GROUND - 0.030 - r.uniform(0, 0.003), (a + b) / 2, 'stone', c=0.007, skip='b')
            level(x - w / 2 + 0.005, x + w / 2 - 0.005, cut_ + 0.005, cut_ - 0.005, GROUND - 0.010, 'cementDark')
        for i in range(n + 1): level(x0 + i * w - 0.005, x0 + i * w + 0.005, FRONTS, APRON, GROUND - 0.010, 'cementDark')
    # Cement is poured in lengths.
    with numbered(THIN): [panel((x + r.uniform(-0.05, 0.05), GROUND + 0.004, FRONTS), (1, 0, 0), (0, 0, -1), 0.008, FRONTS - APRON, 'cementDark') for k, many in (('B', 4), ('F', 4)) for i in range(1, many) for x in (PLOTS[k][0] + (PLOTS[k][1] - PLOTS[k][0]) * i / many,)]
    for a, b, deep in ((-17.8, -15.2, 0.17), (-12.0, -10.6, 0.13), (1.7, 3.7, 0.15), (9.4, 11.0, 0.18), (19.6, 23.3, 0.17)): drift(a, b, FRONTS - 0.005, deep, -1, 'floorDirt', r, GROUND + 0.008)
    for x in (-18.1, -12.25, -11.0, 1.7, 9.45, 11.0, 16.3, 21.0, 23.2): tuft(x, GROUND, FRONTS - 0.045, r, r.uniform(0.07, 0.13))


def football():
    """An old football: twelve dark panels with five sides and twenty pale ones with six, each a little arched."""
    g = (1 + 5 ** 0.5) / 2; tips = [Vector(p).normalized() for a in (-1, 1) for b in (-g, g) for p in ((0, a, b), (a, b, 0), (b, 0, a))]; near = min((p - q).length for p in tips for q in tips if p is not q) * 1.01
    beside = {i: [k for k, q in enumerate(tips) if k != i and (p - q).length < near] for i, p in enumerate(tips)}; third = lambda i, k: (tips[i] * 2 + tips[k]) / 3
    panels = [('charcoal', tips[i], [third(i, k) for k in beside[i]]) for i in beside] + [('ivory', (tips[i] + tips[k] + tips[m]) / 3, [third(a, b) for a, b in ((i, k), (k, i), (k, m), (m, k), (m, i), (i, m))]) for i in beside for k in beside[i] for m in beside[k] if i < k < m and m in beside[i]]
    skin = {'charcoal': ([], []), 'ivory': ([], [])}          # all panels of a colour are one body, so that the light goes round the ball and does not stop at every seam
    for col, middle, rim_ in panels:
        # Its corners in their order round the middle, each side cut in four, and all of it pushed out onto the ball.
        side = (rim_[0] - middle).normalized(); up = middle.normalized(); other = up.cross(side); rim_.sort(key=lambda p: math.atan2((p - middle).dot(other), (p - middle).dot(side))); edge = [a.lerp(b, q / 4) for a, b in zip(rim_, rim_[1:] + rim_[:1]) for q in range(4)]; n = len(edge)
        v, f = skin[col]; o = len(v); v += [tuple(q.normalized() * 0.110 + Vector((0, 0.110, 0))) for q in (*edge, *[e.lerp(middle, 1 / 3) for e in edge], *[e.lerp(middle, 2 / 3) for e in edge], middle)]
        f += [tuple(o + i for i in q) for q in [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(2) for k in range(n)] + [(2 * n + k, 2 * n + (k + 1) % n, 3 * n) for k in range(n)]]
    for col, (v, f) in skin.items(): add(v, f, col, smooth=True, keep=True)


def open_earth(square, r, lifted={}):
    """A square of earth in the bricks for something to grow in, with a row of bricks on edge round it. lifted: how far up which of them are."""
    x0, x1, near, back = square; level(*square, TREE_SOIL, 'soil'); across, along = (x1 - x0 + 0.066) / round((x1 - x0 + 0.066) / 0.2333), (near - back - 0.066) / round((near - back - 0.066) / 0.2477)
    sides = [(x, z, 0) for z in (near, back) for x in [x0 - 0.033 + (k + 0.5) * across for k in range(round((x1 - x0 + 0.066) / across))]] + [(x, z, 90) for x in (x0, x1) for z in [back + 0.033 + (k + 0.5) * along for k in range(round((near - back - 0.066) / along))]]
    for k, (x, z, turn) in enumerate(sides): up = lifted.get(k, 0.0); box(0.224, 0.105, 0.066, x, GROUND - 0.078 + up - r.uniform(0, 0.006), z, 'brickOne', c=0.006, ry=turn + r.uniform(-2, 2), rz=up * 160 * (1 if k % 2 else -1))


def yard():
    """The floor of the yard: bricks on edge, grey with age, a row of them along the foot of the house, and an open square of earth round the tree."""
    r = random.Random(35); gx, _, gz = SEATS['gully'][:3]; level(YARD_X[0] - 0.03, YARD_X[1], *YARD_Z, GROUND, 'yardBrick', [TREE, CHANNEL, GRATE, (gx - 0.16, gx + 0.16, gz + 0.16, gz - 0.16)]); level(YARD_X[0] - 0.03, YARD_X[1], YARD_WALL[1], NEIGHBOURS['behindTwo'][3], GROUND, 'cementDark')
    for a, b in ((0.76, gx - 0.27), (gx + 0.27, EDGE - 0.04)):
        with at(0, 0, BACKWALL - 0.060, ry=180): edging(-b, -a, round((b - a) / 0.232), 0.030, 0.090, GROUND - 0.017, 'brickOne', r)
    open_earth(TREE, r, {4: 0.030, 5: 0.055, 6: 0.035, 21: 0.045, 22: 0.028})          # two roots have lifted some of them
    for x, z in ((3.30, -12.90), (4.72, -11.52), (3.36, -11.60)): tuft(x, GROUND - 0.022, z, r, r.uniform(0.09, 0.15))
    for x, z in ((0.62, -16.98), (4.78, -16.98), (9.05, -16.98), (13.10, -16.98), (14.32, -14.55), (13.28, -9.50), (-1.52, -16.20), (-1.52, -13.95)): tuft(x, GROUND, z, r, r.uniform(0.07, 0.13))


def side_yard():
    """The floor behind the green gate, the same bricks, with an iron lid in it."""
    r = random.Random(36); level(SIDE_X[0], SIDE_X[1] + 0.02, *SIDE_Z, GROUND, 'yardBrick', [BUSH]); open_earth(BUSH, r); level(ARCH[0], ARCH[1], SIDE_Z[1], BACKWALL, GROUND, 'yardBrick')
    with seat('lid'): lid(0.27)
    for x, z in ((14.62, -8.92), (18.55, -8.92), (13.46, -8.55), (13.46, -0.95), (18.30, -0.72), (19.00, -2.70)): tuft(x, GROUND, z, r, r.uniform(0.07, 0.14))
    for x, z in ((14.08, -1.68), (14.61, -2.13), (14.66, -1.61), (14.05, -2.20)): tuft(x, TREE_SOIL, z, r, r.uniform(0.09, 0.16))


def build():
    # Road and pavement belong to the page's street: the light that falls out of the rooms and the truck's shadow lie on them.
    with room(STREET), part('roadGround', moves=False), weight(WALL): road(); pavement()
    with part('acrossGround', moves=False), weight(WALL): drain(); apron()
    # Between two pieces of ground there can be a crack as wide as a hair, and through it one would see the sky. This lies under all of it, so that such a crack is dark.
    with part('farUnder', moves=False), weight(FAR_OFF): level(-20.0, 33.0, 17.9, -31.0, DEEP_DRAIN - 0.004, 'asphalt')
    with part('yardGround', moves=False), weight(WALL): yard()
    with part('sideGround', moves=False), weight(WALL): side_yard()
    x, y, z, *_ = SEATS['football']
    with loose('ball', x, y, z, 0.22, 0.11), weight(THING): football()
