# ABOUTME: The hand pump in the corner of the yard, as every village and many a yard in Punjab has it: an open iron pipe, two bars clamped to it, a handle that rises over them in a hump and hangs down behind, and one bare piece of pipe as its spout.
# ABOUTME: With it the cement slab with its rim, a zinc bucket full of water, the channel in the bricks that takes the water away and the grate where it ends. The handle moves by itself (water.js).
from pieces import *
from groundwork import CHANNEL, GRATE

# The pump, in the frame of its seat: the foot of its pipe is 0, the spout points to +z and the handle to -z. Measured in a photo against the pipe, which is the common one of four inches.
PIPE, TOP_RIM = 0.057, 0.85
CLAMPS = (0.616, 0.758)                                                # how high the two iron bands sit
BAR_FOOT, BAR_TOP = (-0.107, 0.550), (-0.072, 1.089)                   # z and height of the two bars, which lean towards the pipe
PIN, NOSE = (1.069, -0.067), (-0.070, -0.006)                          # what the handle turns on: height and z. And where the rod hangs on it, seen from there: backwards, up
RISES = 0.027                                                          # so far the nose goes up when the handle goes down
SPOUT, MOUTH, BORE = (0.690, 0.050), (0.660, 0.420), 0.025             # height and z of the spout's middle at the pipe and at its end, and how thick it is
WATER = 0.23                                                           # how high it stands in the bucket
# The middle of the handle from its nose over the hump to where the grip begins, and the end of the grip: backwards and up from its pin.
ARM, GRIP = ((-0.070, -0.006), (-0.056, 0.013), (-0.035, 0.028), (-0.010, 0.033), (0.012, 0.030), (0.030, 0.021), (0.046, 0.007), (0.060, -0.011), (0.147, -0.136), (0.168, -0.164), (0.192, -0.189), (0.222, -0.212), (0.425, -0.343), (0.463, -0.367)), (0.589, -0.447)
# Nobody has ever painted it. The pipe is one dull brown, redder where rust sits, and what is made of flat iron is a warm dark grey. The grip and the heads of the bolts are paler, because hands and spanners are on them.
BROWN, IRON, WORN, RUSTED = 'soil', 'ironOld', 'ironWorn', 'leather'
SLAB, LOW, HIGH_RIM = (0.65, 0.80), 0.07, 0.11                         # half as wide and as deep as it is, its floor, its rim
RUNS_OFF = 0.25                                                        # where along the slab the rim is open, before the channel


# ---- flat iron -----------------------------------------------------------------------------------------------------------

def round_end(x, y, r, start, n=4):
    """Half a circle about a point, against the clock, from this direction on (degrees)."""
    return [(x + r * math.cos(a), y + r * math.sin(a)) for a in [math.radians(start + 180 * k / n) for k in range(n + 1)]]


def strap(p, q, r, n=3):
    """The outline of a flat bar with round ends."""
    a = math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])); return round_end(*q, r, a - 90, n) + round_end(*p, r, a + 90, n)


def plate(line, thick, col, c=0.002):
    """Flat iron cut to an outline (z, y) that runs against the clock as one sees it from -x, as thick as this along x, its edges broken as a file leaves them."""
    n = len(line); inner = []
    for a, b, d in zip(line[-1:] + line[:-1], line, line[1:] + line[:1]):
        u, v = (Vector((q[0] - p[0], q[1] - p[1], 0)).normalized() for p, q in ((a, b), (b, d))); m = (u + v).normalized(); k = c / max(m.dot(u), 0.5); inner.append((b[0] - m.y * k, b[1] + m.x * k))
    h = thick / 2; v = [(x, y, z) for ring_, z in ((inner, h), (line, h - c), (line, c - h), (inner, -h)) for x, y in ring_]; cap = [tuple(t) for t in tessellate_polygon([[Vector((x, y, 0)) for x, y in inner]])]
    with at(ry=-90): add(v, [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(3) for k in range(n)] + cap + [tuple(3 * n + i for i in t) for t in cap], col, smooth=True)


def link(outside, hole, thick, col):
    """Flat iron with a long hole in it. Both outlines have the same number of corners."""
    n, h = len(outside), thick / 2; v = [(x, y, z) for z in (h, -h) for line in (outside, hole) for x, y in line]; faces = []
    for k in range(n): m = (k + 1) % n; faces += [(k, m, n + m, n + k), (2 * n + k, 3 * n + k, 3 * n + m, 2 * n + m), (k, 2 * n + k, 2 * n + m, m), (n + k, n + m, 3 * n + m, 3 * n + k)]
    with at(ry=-90): add(v, faces, col, smooth=True)


def bolt(y, z, half, r, head):
    """A bolt that goes across, along x: a round head on the side towards the yard, a nut on the other."""
    cyl(r, 2 * half, -half, y, z, WORN, 8, rz=-90, caps='b'); lathe([(r * 0.9, 0), (head, 0.002), (0, 0.010)], half - 0.001, y, z, WORN, 9, rz=-90)
    cyl(head, 0.009, -half + 0.004, y, z, IRON, 6, rz=-90, caps='b')


# ---- the pump ------------------------------------------------------------------------------------------------------------

def tide(y, rough, r, n=18):
    """How far rust has come, up or down, all round a pipe."""
    waves = [(k, r.uniform(0, 6.3), r.uniform(0.6, 1) / k ** 0.4) for k in (1, 2, 4, 7)]; return [y + rough * sum(m * math.sin(2 * math.pi * j * k / n + b) for j, b, m in waves) for k in range(n)]


def skin(low, high, col):
    """The pipe from one such line to another."""
    n = len(low); v = [(PIPE * math.cos(2 * math.pi * k / n), line[k], PIPE * math.sin(2 * math.pi * k / n)) for line in (low, high) for k in range(n)]
    add(v, [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)], col, smooth=True, keep=True)


def bore(r, bottom, mouth, n):
    """The dark inside of a pipe as one sees it through its mouth."""
    add([(r * math.cos(2 * math.pi * k / n), h, r * math.sin(2 * math.pi * k / n)) for h in (bottom, mouth) for k in range(n)], [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [tuple(reversed(range(n)))], 'black', smooth=True, keep=True)


def post():
    """The pipe in its collar of cement. Rust sits at its foot, where it is always wet, and round the bands, from where it has run down a little."""
    r = random.Random(61); rusty, bare = tide(0.082, 0.013, r), tide(0.545, 0.016, r); n = len(rusty)
    lathe([(0.108, 0), (0.090, 0.024), (PIPE - 0.002, 0.037)], col='cementDark', seg=n); skin([0.030] * n, rusty, RUSTED); skin(rusty, bare, BROWN); skin(bare, [TOP_RIM - 0.012] * n, RUSTED)
    with numbered(SLICK): lathe([(PIPE - 0.001, TOP_RIM - 0.014), (0.0605, TOP_RIM - 0.011), (0.0595, TOP_RIM), (0.0510, TOP_RIM)], col=RUSTED, seg=n); bore(0.0510, TOP_RIM - 0.055, TOP_RIM, n)


def bars():
    """The two bars that carry the handle, one on each side of it, and the bands that hold them to the pipe. Between them and the pipe one sees through."""
    with numbered(SLICK):
        for y in CLAMPS:
            lathe([(PIPE - 0.001, -0.021), (0.0635, -0.0185), (0.0635, 0.0185), (PIPE - 0.001, 0.021)], 0, y, 0, BROWN, 18)
            for s in (-1, 1): box(0.0055, 0.038, 0.078, s * 0.0222, y - 0.019, -0.090, BROWN, skip='f')
            bolt(y, BAR_FOOT[0] + (BAR_TOP[0] - BAR_FOOT[0]) * (y - BAR_FOOT[1]) / (BAR_TOP[1] - BAR_FOOT[1]), 0.034, 0.007, 0.0115)
        for s in (-1, 1):
            with at(s * 0.0155, 0, 0): plate(strap(BAR_FOOT, BAR_TOP, 0.0175, 4), 0.008, BROWN)
            cyl(0.0155, 0.007, s * 0.0225 - 0.0035, PIN[0], PIN[1], IRON, 12, rz=-90, caps='t' if s > 0 else 'b')          # a washer welded on where the pin has worn the iron
    with numbered(AIRY): bolt(*PIN, 0.040, 0.008, 0.0125)


def rod():
    """The rod that goes down into the pipe. It hangs on the nose of the handle in two long eyes, in which that can go up while the rod stands still."""
    y, z = PIN[0] + NOSE[1], PIN[1] - NOSE[0]
    with numbered(SLICK):
        for s in (-1, 1):
            with at(s * 0.0135, 0, 0): link(strap((z, 0.992), (z, y + RISES), 0.0185), strap((z, y), (z, y + RISES), 0.0078), 0.008, IRON)
        box(0.044, 0.034, 0.028, 0, 0.972, z, IRON, c=0.005); cyl(0.0135, 0.022, 0, 0.952, z, IRON, 9, r2=0.0115, caps='b')
    with numbered(AIRY): cyl(0.008, 0.954 - (TOP_RIM - 0.052), 0, TOP_RIM - 0.052, z, 'metal', 8, caps='')


def spout():
    """A bare piece of pipe, welded on, that falls a little. One looks into its mouth from below."""
    (y0, z0), (y1, z1) = SPOUT, MOUTH; long, turn = math.hypot(y1 - y0, z1 - z0), 90 + math.degrees(math.atan2(y0 - y1, z1 - z0)); wall = 0.004
    with numbered(SLICK), at(0, y0, z0, rx=turn):
        lathe([(BORE - 0.001, 0), (BORE + 0.009, 0.002), (BORE - 0.001, 0.015)], col=RUSTED, seg=14); lathe([(BORE, 0), (BORE, long), (BORE - wall, long)], col=IRON, seg=14); bore(BORE - wall, long - 0.150, long, 14)
    lip = (y1 - BORE * math.sin(math.radians(turn)), z1 + BORE * math.cos(math.radians(turn))); mark('drips', 0, *lip, high=round(SEATS['pump'][1] + lip[0] - SEATS['bucket'][1] - WATER, 3), every=2.4)


def handle():
    """The handle: a strap on edge that goes over the pin in a tight hump, falls steeply, has one bend in it and goes on flatter, and a piece of pipe pushed over its end for a grip. Drawn round its pin."""
    line = [Vector((*p, 0)) for p in ARM]; n = len(line); over, under = [], []
    for k, p in enumerate(line):
        u = (line[min(k + 1, n - 1)] - line[max(k - 1, 0)]).normalized(); half = 0.025 if k < n - 1 else 0.0200; side = Vector((-u.y, u.x, 0)) * half; over.append(p + side); under.append(p - side)
    # The hump is what one knows the pump by, so its back gets two points between every two of the line.
    over = [Vector(p) for p in bend(over[:8], 3)] + over[8:]
    # Into the grip it goes a little further, thin enough for it. Round the pin the strap is deeper, or the hole would be in its edge.
    end = (Vector((*GRIP, 0)) - line[-1]).normalized(); far = line[-1] + end * 0.030; thin = Vector((-end.y, end.x, 0)) * 0.0200; eye = [(-0.043, -0.006), (-0.033, -0.001), (-0.021, -0.010), (-0.008, -0.020), (0.009, -0.021), (0.024, -0.014)]
    a = math.degrees(math.atan2(line[1].y - line[0].y, line[1].x - line[0].x)); below = [(p.x, p.y) for p in under if p.x > 0.038]; outline = round_end(*ARM[0], 0.025, a + 90) + eye + below + [tuple((far - thin)[:2]), tuple((far + thin)[:2])] + [(p.x, p.y) for p in over[:0:-1]]
    with numbered(SLICK):
        with at(ry=180): plate(outline, 0.014, IRON, 0.003)
        begins, long = line[-1], (Vector((*GRIP, 0)) - line[-1]).length
        with at(0, begins.y, -begins.x, rx=-90 + math.degrees(math.atan2(end.y, end.x))):
            lathe([(0.0070, 0.002), (0.0240, 0), (0.0240, long), (0.0205, long)], col=WORN, seg=14); bore(0.0205, long - 0.070, long, 14)
    with numbered(AIRY): cyl(0.007, 0.070, -0.026, NOSE[1], -NOSE[0], WORN, 8, rz=-90, caps='b'); lathe([(0.0065, 0), (0.0130, 0.003), (0, 0.012)], 0.042, NOSE[1], -NOSE[0], WORN, 10, rz=-90)
    mark('pumps', 0, GRIP[1], -GRIP[0])


# ---- the slab and where the water goes ------------------------------------------------------------------------------------

def soft_ring(points, steps=4):
    """One soft closed line through these points, with so many pieces between every two of them."""
    p = [(*q, 0) for q in points]; return [(x, y) for x, y, _ in bend([p[-1], *p, p[0], p[1]], steps)[steps:steps * (len(p) + 1)]]


def slab():
    """The slab in one piece, as somebody has laid it without a board: a blunt square rim that is nowhere quite straight, its back corner sunk a little, and a gap in that where the water leaves. The frame of its seat."""
    X, Z = SLAB; wide = 0.125; ways = []
    along = lambda a, b, many: [a + (b - a) * k / many for k in range(1, many)]
    # For every place round it: the point on the outer edge and the one on the inner edge, where the rim meets the floor.
    def pair(sx, sz, t): return ((sx * (X - 0.025) + 0.025 * math.cos(t), sz * (Z - 0.025) + 0.025 * math.sin(t)), (sx * (X - wide - 0.03) + 0.03 * math.cos(t), sz * (Z - wide - 0.03) + 0.03 * math.sin(t)))
    def side(sx, sz, places): return [((sx * X, q), (sx * (X - wide), q)) if sx else ((q, sz * Z), (q, sz * (Z - wide))) for q in places]
    gap = [RUNS_OFF + s * d for s in (-1, 1) for d in ((0.135, 0.105, 0.078) if s < 0 else (0.078, 0.105, 0.135))]
    for sx, sz, start, then in ((1, 1, 0, side(0, 1, along(X - 0.03, 0.03 - X, 4))), (-1, 1, 90, side(-1, 0, along(Z - 0.03, 0.03 - Z, 5))), (-1, -1, 180, side(0, -1, along(0.03 - X, X - 0.03, 4))), (1, -1, 270, side(1, 0, [-0.44, -0.12, *gap]))): ways += [pair(sx, sz, math.radians(start + 30 * k)) for k in range(4)] + then
    r = random.Random(62); waves = [(k, r.uniform(0, 6.3), r.uniform(0.6, 1) / k ** 0.5) for k in (1, 3, 5, 8)]; n = len(ways); v = []
    # The rim from the ground over its back to the floor: how far in, how high.
    for t, h in ((0.0, 0.0), (0.02, 0.82), (0.08, 1.0), (0.80, 0.97), (0.86, 0.28), (0.90, 0.0), (1.12, 0.0)):
        for (ax, az), (bx, bz) in ways:
            a = math.atan2(az / Z, ax / X); wave = sum(m * math.sin(k * a + b) for k, b, m in waves); open_ = max(0.0, min(1.0, (abs(az - RUNS_OFF) - 0.078) / 0.050)) if ax > X - 0.001 else 1.0; open_ = open_ * open_ * (3 - 2 * open_)
            sunk = 0.006 * max(0.0, 1 - math.hypot(ax + X, az + Z) / 0.7); u = t + (0.030 * wave if 0.4 < t < 1 else 0); y = 0.0 if t == 0 else LOW - (0.007 if t == 0.02 else 0) + (HIGH_RIM - LOW - sunk + 0.004 * wave) * open_ * h
            v.append((ax + (bx - ax) * u, y, az + (bz - az) * u))
    rows = len(v) // n; add(v, [(j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n) for j in range(rows - 1) for k in range(n)] + [tuple((rows - 1) * n + k for k in reversed(range(n)))], 'cement', smooth=True, keep=True)
    # What the spout and the bucket spill: a dark place that runs to the gap and down to the channel, and what is left standing in it.
    wet = [(-0.34, -0.28), (-0.06, -0.37), (0.24, -0.30), (0.40, -0.10), (0.47, 0.10), (0.56, 0.185), (0.632, 0.20), (0.632, 0.30), (0.56, 0.325), (0.48, 0.42), (0.36, 0.57), (0.06, 0.63), (-0.26, 0.58), (-0.42, 0.34), (-0.45, 0.02)]
    with at(0, LOW + 0.004, 0, rx=-90):
        with numbered(THIN): flat([(min(x, X + 0.004), -z) for x, z in soft_ring(wet, 8)], 0, 'cementDark')
        with numbered(STILL), at(z=0.004): flat([(x, -z) for x, z in soft_ring([(0.15, 0.20), (0.22, 0.13), (0.33, 0.14), (0.44, 0.19), (0.52, 0.22), (0.53, 0.27), (0.43, 0.30), (0.32, 0.36), (0.20, 0.34)])], 0, 'waterDark')


def ledge(line, start, along, long, col):
    """Something long whose section is this line, open below: its places from the right side over the top to the left one, as one looks along it."""
    n, across = len(line), Vector(along).cross(Vector((0, 1, 0))); v = [tuple(Vector(start) + across * a + Vector((0, y, 0)) + Vector(along) * t) for t in (0, long) for a, y in line]; add(v, [(k, n + k, n + k + 1, k + 1) for k in range(n - 1)], col, keep=True)


def runs_off():
    """The channel in the bricks from the slab to the grate, the bricks beside it that never dry, and the grate over its end."""
    x0, x1, near, back = CHANNEL; m = (near + back) / 2; half = (near - back) / 2; deep = -0.05
    for s in (-1, 1): ledge([(0.011, deep), (0.011, 0.001), (0.007, 0.006), (-0.007, 0.006), (-0.011, 0.001), (-0.011, deep)], (x0 - 0.002, 0, m + s * (half - 0.008)), (1, 0, 0), x1 - x0 + 0.004, 'cementDark')
    line = [(0.054, -0.012), (0.046, -0.038), (0.026, deep), (-0.026, deep), (-0.046, -0.038), (-0.054, -0.012)]; n = len(line); add([(x, y, m + z) for x in (x0, x1) for z, y in line], [(k, n + k, n + k + 1, k + 1) for k in range(n - 1)], 'gutter', smooth=True, keep=True)
    # Where it comes down it has made the edge of the slab dark: over the rounded edge and down, narrower on its way.
    down = ((x0 - 0.020, LOW + 0.004, 0.050), (x0 - 0.004, LOW + 0.001, 0.047), (x0 + 0.004, LOW - 0.008, 0.043), (x0 + 0.004, (LOW + deep) / 2, 0.040), (x0 + 0.004, deep, 0.046)); n = len(down)
    with numbered(THIN): add([(x, y, m + s * w) for s in (1, -1) for x, y, w in down], [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)], 'cementDark', smooth=True, keep=True)
    with numbered(STILL): panel((x0 + 0.004, deep + 0.005, m + 0.030), (1, 0, 0), (0, 0, -1), x1 - x0 - 0.004, 0.060, 'waterDark')
    beside = ([(-0.21, near + 0.002), (0.98, near + 0.002), (0.99, near + 0.055), (0.80, near + 0.13), (0.58, near + 0.20), (0.42, near + 0.36), (0.18, near + 0.44), (-0.05, near + 0.40), (-0.21, near + 0.31)], [(-0.21, back - 0.002), (0.94, back - 0.002), (0.90, back - 0.05), (0.70, back - 0.10), (0.46, back - 0.19), (0.20, back - 0.17), (-0.02, back - 0.25), (-0.21, back - 0.20)])
    for points in beside:
        # Soft on its way round, straight along the channel and along the slab.
        soft = bend([(*p, 0) for p in points[1:]], 3)
        with numbered(THIN), at(0, 0.004, 0, rx=-90): flat([(p[0], -p[1]) for p in (points[0], *soft)], 0, 'yardWet')
    # What splashes over where the water comes down stands in the corner between the slab and the edge of the channel.
    with numbered(STILL), at(0, 0.008, 0, rx=-90): flat([(x0 + x, -near - z) for x, z in soft_ring([(0.016, 0.028), (0.018, 0.09), (0.05, 0.135), (0.11, 0.12), (0.15, 0.075), (0.21, 0.055), (0.215, 0.028), (0.11, 0.022)])], 0, 'waterDark')
    # A pit under the grate: four walls, and water that stands on its floor.
    gx0, gx1, gn, gb = GRATE; gx, gz, w = (gx0 + gx1) / 2, (gn + gb) / 2, gx1 - gx0; pit = -0.16
    panel((gx0, pit, gn), (0, 0, -1), (0, 1, 0), w, -pit, 'gutter', [(gn - near, -pit + deep, gn - back, -pit)]); panel((gx1, pit, gb), (0, 0, 1), (0, 1, 0), w, -pit, 'gutter'); panel((gx0, pit, gb), (1, 0, 0), (0, 1, 0), w, -pit, 'gutter'); panel((gx1, pit, gn), (-1, 0, 0), (0, 1, 0), w, -pit, 'gutter')
    with numbered(STILL): panel((gx0, pit, gn), (1, 0, 0), (0, 0, -1), w, w, 'waterDark')
    edge, many = 0.024, 7; free = w - 2 * edge; bar = 0.015; q = 2 ** 0.5
    lathe([(p * q, y) for p, y in ((w / 2 + 0.003, -0.022), (w / 2 + 0.003, 0.001), (w / 2 - 0.001, 0.005), (w / 2 - edge + 0.004, 0.005), (w / 2 - edge, 0.001), (w / 2 - edge, -0.022))], gx, 0, gz, IRON, 4, ry=45, smooth=False)
    for k in range(many): ledge([(bar / 2, -0.020), (bar / 2, -0.002), (bar / 2 - 0.002, 0.0), (0.002 - bar / 2, 0.0), (-bar / 2, -0.002), (-bar / 2, -0.020)], (gx - free / 2 + (k + 0.5) * free / many, 0, gz + free / 2 + 0.003), (0, 0, -1), free + 0.006, IRON)


def build():
    with part('yardPump', moves=False):
        with weight(WALL):
            with seat('pumpSlab'): slab()
            runs_off()
        with weight(THING):
            with seat('pump'): post(); bars(); rod(); spout()
            with seat('bucket'):
                with at(ry=28): bucket(water=WATER)
                mark('drinks', 0, WATER, 0, over=WATER)
    with seat('pump'), part('pumpHandle', 0, *PIN), weight(THING): handle()
