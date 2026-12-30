# ABOUTME: What a household keeps behind its house and works with: the washing machine beside tap and tub, the outside half of an air conditioner, plants in old paint tins, the bamboo ladder to the terrace, a plastic chair, a broom, drum, gas bottle and a rolled reed blind.
# ABOUTME: And at the side of the house what it is connected with: gas meter, power meter, a drain pipe. The wall behind all of it is backwall.py's, the washing line yard_rest.py's.
from pieces import *

WET = 0.004                                                   # how high wet places are drawn over the bricks of the yard
# The washing machine, from the ground up: under side of its body, of its deck, of its lids, and the top of those, which she stands on.
BODY, DECK, LIDS, TOP_ = 0.030, 0.794, 0.885, 0.920
TAP_MOUTH, WATER = (0.645, 0.18), 0.175                       # how high the tap's mouth is over the ground and how far before the wall; how high the water stands in the tub
LEAN, FOOT, RUNGS_OUT = 6, 0.4245, 0.040                      # the ladder: degrees, how far before the wall it stands so that it rests on the stone band, how far its rungs lie before the middle of its poles


# ---- shapes several of these need ------------------------------------------------------------------------------------------

def beside(name):
    """The frame of a thing with its foot on the ground, for what belongs to it and lies or stands next to it: wet bricks, a lump of cement, the brick on a lid."""
    x, _, z, turn, *_ = SEATS[name]; return at(x, GROUND, z, ry=turn)


def rounded(w, d, r, n=3):
    """A rectangle with round corners as (across, along), against the clock."""
    return [(sx * (w / 2 - r) + r * math.cos(a), sz * (d / 2 - r) + r * math.sin(a)) for sx, sz, first in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(first + 90 * k / (n - 1)) for k in range(n)]]


def block(w, h, d, x=0, y=0, z=0, col='cream', r=0.022, c=0.006, open_=(), skip=''):
    """A pressed or moulded body that stands on (x, y, z): round corners as one looks down on it, its upper and lower edge cut. open_: which of its sides are left out, counted from the right front corner; skip: t or b, the top or the foot."""
    rows = [(c, 0), (0, c), (0, h - c), (c, h)]; v, n = [], 12
    for q, up in rows: v += [(x + a, y + up, z + b) for a, b in rounded(w - 2 * q, d - 2 * q, r)]
    add(v, [(j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n) for j in range(3) for k in range(n) if k not in open_] + [tuple(range(n))] * ('b' not in skip) + [tuple(3 * n + k for k in reversed(range(n)))] * ('t' not in skip), col, smooth=True, keep=True)


def sweep(path, section, side, col, grow=None):
    """A moulded bar along a path. section: its outline as (across, outwards) with across along side; grow: how large the section is at each point of the path."""
    p, n, m = [Vector(q) for q in path], len(path), len(section); v = []
    for i, q in enumerate(p):
        ahead = (p[min(i + 1, n - 1)] - p[max(i - 1, 0)]).normalized(); out = Vector(side).cross(ahead).normalized(); across = ahead.cross(out); k = grow[i] if grow else 1; v += [tuple(q + across * (a * k) + out * (b * k)) for a, b in section]
    caps = [tuple(t) for t in tessellate_polygon([[Vector((a, b, 0)) for a, b in section]])]
    add(v, [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(n - 1) for k in range(m)] + caps + [tuple((n - 1) * m + k for k in t) for t in caps], col, smooth=True)


def plate(shape, nx, ny, thick, col):
    """Something bent and as thick as sheet iron or plastic, closed all round. shape(u, v) gives the place of every point of its middle."""
    p = [[Vector(shape(i / nx, j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]; w, both = nx + 1, []
    for s in (1, -1):
        for j in range(ny + 1):
            for i in range(w): across = (p[j][min(i + 1, nx)] - p[j][max(i - 1, 0)]).cross(p[min(j + 1, ny)][i] - p[max(j - 1, 0)][i]).normalized(); both.append(tuple(p[j][i] + across * (s * thick / 2)))
    m = w * (ny + 1); rim = [*range(w), *[j * w + nx for j in range(1, ny + 1)], *[ny * w + i for i in range(nx - 1, -1, -1)], *[j * w for j in range(ny - 1, 0, -1)]]
    grid = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(ny) for i in range(nx)]
    add(both, grid + [tuple(m + k for k in reversed(f)) for f in grid] + [(b, a, a + m, b + m) for a, b in zip(rim, rim[1:] + rim[:1])], col, smooth=True, keep=True)


def patch(r, a0, a1, low, high, col, n=4):
    """Something thin on a round wall of the radius r: rust, a scratch, a slot. From one direction to another in degrees, 0 is +x and 90 is +z. low, high: its lower and upper edge, a height or a list of them for each corner."""
    line = lambda h: h if isinstance(h, (list, tuple)) else [h] * (n + 1); low, high = line(low), line(high); a = [math.radians(a0 + (a1 - a0) * k / n) for k in range(n + 1)]
    with numbered(THIN): add([(r * math.cos(q), h, r * math.sin(q)) for edge in (low, high) for q, h in zip(a, edge)], [(k, n + 1 + k, n + 2 + k, k + 1) for k in range(n)], col, smooth=True, keep=True)


def foliage(leaves, col, heart=False):
    """Small leaves in one body, so that they share one light. leaves: for each its stalk's end, which way it points (degrees round, degrees up), how long and how wide it is. Seen from both sides."""
    line = ((0, 0, 0), (-0.13, 0.28, 0.05), (0.10, 0.50, 0.07), (0.52, 0.38, 0.03), (1, 0, -0.10), (0.52, -0.38, 0.03), (0.10, -0.50, 0.07), (-0.13, -0.28, 0.05)) if heart else ((0, 0, 0), (0.42, 0.5, 0.10), (1, 0, -0.06), (0.42, -0.5, 0.10)); v, f, n = [], [], len(line)
    for (x, y, z), turn, up, long, wide in leaves:
        a, b = math.radians(turn), math.radians(up); along = Vector((math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b))); across = Vector((-math.sin(a), 0, math.cos(a))); out = across.cross(along)
        for s in (1, -1): k = len(v); v += [tuple(Vector((x, y, z)) + along * (p * long) + across * (q * wide) + out * (r * long + s * 0.0016)) for p, q, r in line]; f += [(k, k + i, k + i + 1) if s > 0 else (k, k + i + 1, k + i) for i in range(1, n - 1)]
    with numbered(AIRY): add(v, f, col, smooth=True, keep=True)


# ---- the washing corner ----------------------------------------------------------------------------------------------------

def ribbed(points, r, col, sides=6):
    """A ribbed plastic hose: every second ring is a little thinner."""
    line = bend(points, 2); tube(line, r, col, sides, taper=[r - 0.0022 * (k % 2) for k in range(len(line))])


def machine():
    """The plain machine with two tubs, a wide one to wash and a narrow one to spin: a pressed body, a plastic deck that stands out over it, two lids of unequal width, two knobs. Out of doors its white has gone cream, and its foot rusts where it is splashed."""
    [cyl(0.0195, BODY + 0.004, sx * 0.31, 0, sz * 0.17, 'rubber', 9, caps='b') for sx in (-1, 1) for sz in (-1, 1)]
    block(0.70, DECK - 0.004 - BODY, 0.42, 0, BODY, 0, 'cream', 0.028, 0.005, skip='t'); box(0.691, 0.012, 0.411, 0, DECK - 0.009, 0, 'black', skip='tb')
    # A shallow pressed field stiffens the front.
    lines = [[(a, b) for a, b in rounded(w, h, r)] for w, h, r in ((0.500, 0.440, 0.040), (0.492, 0.432, 0.036), (0.476, 0.416, 0.028), (0.468, 0.408, 0.024))]; n = 12
    with at(0, 0.420, 0.2102): add([(a, b, z) for line, z in zip(lines, (0, 0.004, 0.004, 0)) for a, b in line], [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(3) for k in range(n)], 'cream', smooth=True, keep=True)
    with numbered(THIN):
        for line in ([(-0.318, 0.036), (-0.190, 0.036), (-0.205, 0.049), (-0.232, 0.052), (-0.250, 0.075), (-0.272, 0.066), (-0.290, 0.098), (-0.318, 0.104)], [(0.060, 0.036), (0.186, 0.036), (0.160, 0.047), (0.142, 0.064), (0.120, 0.055), (0.095, 0.058)], [(0.262, 0.036), (0.318, 0.036), (0.318, 0.070), (0.300, 0.062), (0.285, 0.044)]): flat(line, 0.2134, 'rust')
    block(0.74, LIDS - DECK, 0.46, 0, DECK, 0, 'farCream', 0.030, 0.008)
    for x, w in ((-0.145, 0.40), (0.225, 0.25)): block(w, TOP_ - LIDS, 0.31, x, LIDS, 0.055, 'cream', 0.018, 0.007, skip='b'); box(0.10, 0.013, 0.004, x, LIDS + 0.008, 0.2105, 'cementDark')          # the hollow for one's fingers
    prism([(-0.230, LIDS), (-0.115, LIDS), (-0.115, 0.890), (-0.121, 0.8935), (-0.218, TOP_ - 0.001), (-0.226, TOP_ - 0.001), (-0.230, TOP_ - 0.006)], 0.700, -0.350, 0, 0, 'farCream', ry=-90)
    for x, turn in ((-0.200, 35), (0.225, -20)):
        with at(x, 0.9064, -0.1702, rx=15.2), numbered(LINE): cyl(0.036, 0.0036, 0, 0, 0, 'ivory', 14, caps='t'); lathe([(0.0270, 0.002), (0.0250, 0.018), (0.022, 0.021), (0, 0.021)], col='charcoal', seg=14); box(0.0065, 0.007, 0.042, 0, 0.0185, 0, 'ivory', ry=turn, skip='b')
    with numbered(LINE):
        # It hangs in its clip while the machine is full and lies down to empty it, so it is loose, and it ends over the grate.
        cyl(0.021, 0.020, 0.348, 0.10, -0.05, 'charcoal', 12, rz=-90); ribbed([(0.360, 0.10, -0.05), (0.384, 0.13, -0.05), (0.390, 0.36, -0.052), (0.390, 0.68, -0.050), (0.408, 0.757, -0.046), (0.428, 0.690, -0.040), (0.432, 0.36, -0.030), (0.446, 0.07, -0.015), (0.520, 0.0155, 0.012), (0.70, 0.0155, 0.085), (0.90, 0.0155, 0.075), (1.06, 0.0165, 0.045), (1.13, 0.031, 0.040), (1.190, 0.038, 0.038), (1.226, 0.024, 0.036)], 0.0145, 'metal')
        box(0.030, 0.016, 0.046, 0.358, 0.690, -0.050, 'charcoal')
        tube(bend([(0.200, 0.60, -0.208), (0.210, 0.57, -0.262), (0.300, 0.44, -0.300), (0.430, 0.56, -0.306), (0.492, 0.95, -0.316), (0.5135, 1.262, -0.316)], 3), 0.004, 'black', 4, ends=False); box(0.036, 0.032, 0.030, 0.5135, 1.262, -0.314, 'black')


def tub():
    """A wide tub of plastic with a rolled rim and two grips, half full, and in it the board that collars are scrubbed on."""
    side = lambda y: 0.230 + 0.053 * (y - 0.012) / 0.258; inner = lambda y: 0.2244 + 0.0511 * (y - 0.014) / 0.278; press = lambda y: [(side(y - 0.007), y - 0.007), (side(y) + 0.003, y), (side(y + 0.007), y + 0.007)]
    lathe([(0.222, 0), (0.230, 0.010), *press(0.09), *press(0.18), (0.282, 0.266), (0.2900, 0.275), (0.2900, 0.292), (0.283, 0.300), (0.2755, 0.292), (inner(0.014), 0.014), (0, 0.012)], col='steelBlue', seg=24, caps='b')
    for s in (-1, 1): box(0.044, 0.020, 0.115, s * 0.290, 0.262, 0, 'steelBlue', c=0.006)
    inner_skin([(inner(q) - 0.0036, q) for q in (WATER - 0.004, WATER + 0.020)], col='cementPale', seg=26)          # hard water leaves its line
    with numbered(STILL): cyl(inner(WATER) - 0.0005, 0.002, 0, WATER - 0.002, 0, 'waterDark', 26, caps='t')
    with at(ry=-14), at(0.028, 0.022, 0, rz=-38), numbered(LINE):
        box(0.018, 0.42, 0.20, 0, 0, 0, 'woodLight', c=0.005); [box(0.007, 0.010, 0.158, -0.0115, 0.075 + 0.0245 * k, 0, 'woodLight', skip='r') for k in range(12)]


def tap():
    """A brass tap on a piece of iron pipe out of the wall, its cross worn bright."""
    y, z = TAP_MOUTH[0] - SEATS['tap'][1] - 0.020, TAP_MOUTH[1]
    with numbered(SLICK), at(0, 0.020, 0):
        cyl(0.028, 0.006, 0, 0, 0, 'metalDark', 12, rx=90, caps='t'); cyl(0.0105, 0.086, 0, 0, 0.004, 'metal', 8, rx=90, caps='')
        lathe([(0.0135, 0), (0.0165, 0.003), (0.0165, 0.016), (0.0130, 0.020), (0.0155, 0.032), (0.0155, 0.046), (0.0110, 0.056)], 0, 0, 0.086, 'brass', 10, rx=90)
        tube([(0, 0, 0.136), (0, 0.001, 0.155), (0, -0.004, 0.171), (0, -0.016, z - 0.001), (0, y + 0.006, z)], 0.0105, 'brass', 8, ends=False); lathe([(0.0130, 0), (0.0130, 0.009), (0.0105, 0.010)], 0, y, z, 'brass', 10); cyl(0.0125, 0.001, 0, y + 0.0005, z, 'black', 10, caps='b')
        lathe([(0.0140, 0), (0.0140, 0.010), (0.0060, 0.019), (0.0060, 0.044)], 0, 0.010, 0.124, 'brass', 8)
        with at(0, 0.0500, 0.124, ry=28):
            for x, along in ((1, 0), (0, 1)): tube([(x * q, 0, along * q) for q in (-0.027, -0.022, 0.022, 0.027)], 0.0045, 'brass', 6, taper=(0.0030, 0.0055, 0.0055, 0.0030))
            ball(0.0075, 0, 0.002, 0, 'brass', 7, 4)
        mark('drips', 0, y, z, high=round(TAP_MOUTH[0] - WATER, 3), every=4.2)


# ---- the plants in their tins ------------------------------------------------------------------------------------------------

def tin(col, drip, handle=False):
    """An old tin that paint or oil came in: rust where water stands at its foot, ribs pressed into its sides, a rolled rim, earth. The run of paint looks to the yard, which is to -z of these seats. Its bottom is seen once she has knocked it over."""
    w, high, n = 0.23, 0.30, 12; ring_ = lambda q: rounded(2 * q, 2 * q, 0.014); rust = [0.036, 0.044, 0.030, 0.052, 0.061, 0.040, 0.034, 0.026, 0.047, 0.058, 0.050, 0.031]
    def wall(rows, col_, inside=False):
        """A sheet that goes round the tin. rows: how far from its middle, how high; a height may be a list, one for each corner."""
        v = [(a, up[k] if isinstance(up, list) else up, b) for q, up in rows for k, (a, b) in enumerate(ring_(q))]
        add(v, [f if inside else f[::-1] for j in range(len(rows) - 1) for k in range(n) for f in ((j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k),)], col_, smooth=True, keep=True)
    with at(ry=180):
        wall([(w / 2 - 0.005, 0), (w / 2, 0.005), (w / 2, rust)], 'rust'); wall([(w / 2, rust), (w / 2, high - 0.004)], col); wall([(w / 2 - 0.0045, high - 0.03), (w / 2 - 0.0045, high - 0.004)], col, True)
        add([(a, 0.002, b) for a, b in ring_(w / 2 - 0.004)], [tuple(range(n))], 'rust', keep=True)
        tube([(a, high, b) for a, b in ring_(w / 2 - 0.0022)], 0.0055, col, 5, closed=True); box(w - 0.010, 0.014, w - 0.010, 0, high - 0.036, 0, 'soil', c=0.004, skip='b')
        for y in (0.105, 0.195): box(0.165, 0.011, 0.005, 0, y, w / 2 + 0.0015, col, skip='k'); [box(0.005, 0.011, 0.165, s * (w / 2 + 0.0015), y, 0, col, skip='r' if s < 0 else 'l') for s in (-1, 1)]
        with numbered(THIN): flat([(-0.020, high - 0.005), (-0.012, 0.150), (-0.004, 0.143), (0.003, 0.150), (0.007, 0.236), (0.020, 0.244), (0.026, 0.212), (0.036, 0.208), (0.042, 0.222), (0.046, high - 0.005)], w / 2 + 0.0082, drip)
        if handle:
            with numbered(AIRY): tube([(-0.117, 0.270, 0), (-0.122, 0.235, 0.060), (-0.100, 0.185, 0.128), (0, 0.166, 0.134), (0.100, 0.185, 0.128), (0.122, 0.235, 0.060), (0.117, 0.270, 0)], 0.0022, 'metalDark', 4)


def aloe(r):
    """Thick stiff leaves out of one heart, hollow above, round below, each drawn out into a point."""
    for k in range(11):
        a, lean, long, wide = k * 2.4 + r.uniform(-0.2, 0.2), math.radians(12 + 3.6 * k), (0.34 - 0.007 * k) * r.uniform(0.93, 1.05), 0.046 - 0.0008 * k; dx, dz = math.cos(a), math.sin(a) * (1 if math.sin(a) < 0 else 0.55); v = []
        for t, w in ((0, 0.80), (0.28, 1.0), (0.66, 0.62), (1, 0.03)):
            b = lean - 0.30 * t; q, up = long * t * math.sin(b) + 0.012, long * t * math.cos(b); half = wide / 2 * w; v += [(dx * q - math.sin(a) * half, 0.262 + up, dz * q + math.cos(a) * half), (dx * (q + half * 0.62), 0.262 + up - half * 0.40, dz * (q + half * 0.62)), (dx * q + math.sin(a) * half, 0.262 + up, dz * q - math.cos(a) * half), (dx * (q + half * 0.12), 0.262 + up - half * 0.08, dz * (q + half * 0.12))]
        with numbered(AIRY): add(v, [(4 * j + i, 4 * j + (i + 1) % 4, 4 * j + 4 + (i + 1) % 4, 4 * j + 4 + i) for j in range(3) for i in range(4)] + [(0, 1, 2, 3)], 'windowGreen' if k % 3 else 'leafLight', smooth=True)


def mint(r):
    """Thin stems with small leaves in pairs, each pair across the one below, and two that hang over the rim."""
    leaves = []
    for k in range(8):
        a, long, out = k * 2.4 + r.uniform(-0.3, 0.3), r.uniform(0.14, 0.23), r.uniform(0.02, 0.09); x, z = 0.062 * math.cos(a), 0.062 * math.sin(a) - 0.01; hangs = k in (3, 7)
        if hangs: z = -0.075; line = [(x, 0.266, z), (x * 1.1, 0.345, z - 0.030), (x * 1.3, 0.325, z - 0.070), (x * 1.4, 0.235, z - 0.082)]
        else: line = [(x, 0.266, z), (x + out * 0.3 * math.cos(a), 0.280 + long * 0.55, z + out * 0.3 * math.sin(a)), (x + out * math.cos(a), 0.280 + long, z + out * math.sin(a) * (1 if math.sin(a) < 0 else 0.4))]
        line = bend(line, 2)
        with numbered(AIRY): tube(line, 0.0018, 'green', 3, ends=False)
        for j, p in enumerate(line[1:]): turn = r.uniform(-20, 20) + 90 * j; size = 0.040 * (1 - 0.09 * j) * r.uniform(0.9, 1.15); leaves += [(p, turn + s, r.uniform(5, 35), size * 1.1, size * 0.72) for s in (0, 180)]
        leaves += [(line[-1], r.uniform(0, 360), 55, 0.022, 0.014), (line[-1], r.uniform(0, 360), 50, 0.020, 0.013)]
    foliage(leaves[::3] + leaves[1::3], 'leafMid'); foliage(leaves[2::3], 'leafLight')


def money_plant(r):
    """Heart shaped leaves on two shoots tied to a stick and two that hang over the rim to the yard."""
    leaves = []
    with numbered(AIRY): tube([(0.02, 0.262, 0.03), (0.034, 0.835, 0.044)], 0.0065, 'woodLight', 6); [lathe([(0.009, -0.004), (0.0125, 0), (0.009, 0.004)], 0.02 + 0.0244 * (y - 0.262), y, 0.03 + 0.0244 * (y - 0.262), 'rope', 8) for y in (0.50, 0.70)]
    for shoot in ([(0.0, 0.262, 0.0), (0.045, 0.40, 0.025), (0.008, 0.52, 0.045), (0.050, 0.66, 0.030), (0.020, 0.79, 0.020)], [(-0.05, 0.262, -0.02), (-0.040, 0.38, 0.0), (0.020, 0.47, 0.022), (0.012, 0.60, 0.050)], [(0.05, 0.262, -0.05), (0.062, 0.350, -0.100), (0.075, 0.300, -0.150), (0.070, 0.17, -0.148), (0.086, 0.06, -0.142)], [(-0.06, 0.262, -0.04), (-0.066, 0.335, -0.095), (-0.074, 0.290, -0.146), (-0.080, 0.19, -0.146)]):
        line = bend(shoot, 2)
        with numbered(AIRY): tube(line, 0.0026, 'green', 3, ends=False)
        for j, p in enumerate(line[1:]):
            size = 0.085 * r.uniform(0.78, 1.12); a = -90 + (62 if j % 2 else -62) + r.uniform(-24, 24); leaves.append(((p[0] + 0.012 * math.cos(math.radians(a)), p[1] + 0.006, p[2] + 0.012 * math.sin(math.radians(a))), a, r.uniform(-42, 8), size, size * 0.82))
    foliage([l for i, l in enumerate(leaves) if i % 6 != 2], 'leafMid', True); foliage(leaves[2::6], 'leafLight', True)


# ---- the air conditioner -------------------------------------------------------------------------------------------------------

def cooler_outside():
    """The half of an air conditioner that hangs out of doors: a tin box on two irons, in its front a round mouth with a fan behind rings of wire, at its side the two pipes that go into the wall."""
    w, h, d, low, front, mid = 0.74, 0.506, 0.26, 0.034, 0.13, -0.025; cx, cy, r = -0.135, low + h / 2, 0.208; back = -0.20
    for x in (-0.27, 0.27):          # each iron is an angle: one leg up the wall, one out under the box
        with numbered(LINE): prism([(0, -0.016), (0.330, -0.016), (0.330, 0.018), (0.005, 0.018), (0.005, 0.38), (0, 0.38)], 0.006, x + 0.012, 0, back, 'rust', ry=-90); box(0.034, 0.005, 0.325, x - 0.005, 0.0132, back + 0.166, 'rust', skip='r'); box(0.034, 0.36, 0.005, x - 0.005, 0.0185, back + 0.0026, 'rust', skip='r'); [cyl(0.009, 0.010, x - 0.006, y, back + 0.004, 'rustDark', 6, rx=90, caps='t') for y in (0.10, 0.31)]
        box(0.042, 0.016, 0.24, x, 0.018, 0, 'metalDark', skip='tb')
    block(w, h, d, mid, low, 0, 'ivory', 0.020, 0.003, (2,), 't'); block(w + 0.022, 0.022, 0.28, mid, 0.538, 0, 'ivory', 0.026, 0.006)
    # Its front with the round hole: from every corner of the hole to the edge in the same direction.
    x0, x1, y0, y1 = mid - w / 2 + 0.020, mid + w / 2 - 0.020, low + 0.003, 0.538; corners = sorted(math.atan2(y - cy, x - cx) % (2 * math.pi) for x in (x0, x1) for y in (y0, y1)); every = [2 * math.pi * k / 28 for k in range(28)]
    for a in corners: every.remove(min(every, key=lambda q: abs(q - a)))
    every = sorted(every + corners); n = len(every); rim_ = []
    for a in every: c, s = math.cos(a), math.sin(a); k = min((x1 - cx) / c if c > 1e-9 else (x0 - cx) / c if c < -1e-9 else 9, (y1 - cy) / s if s > 1e-9 else (y0 - cy) / s if s < -1e-9 else 9); rim_.append((cx + k * c, cy + k * s, front))
    add([(cx + r * math.cos(a), cy + r * math.sin(a), front) for a in every] + rim_, [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)], 'ivory', keep=True)
    with at(cx, cy, front):
        with at(rx=-90): inner_skin([(r, 0), (r - 0.012, 0.012), (r - 0.012, 0.095), (0, 0.095)], col='charcoal', seg=24)
        for k in range(3):
            a0 = math.radians(120 * k + 20); plate(lambda u, v: ((0.045 + 0.140 * v) * math.cos(a0 + (u - 0.5) * (1.05 + 0.35 * v) + 0.35 * v), (0.045 + 0.140 * v) * math.sin(a0 + (u - 0.5) * (1.05 + 0.35 * v) + 0.35 * v), -0.062 + 0.040 * (u - 0.5)), 2, 2, 0.003, 'metal')
        lathe([(0.050, -0.090), (0.050, -0.036), (0, -0.028)], col='metal', seg=14, rx=90)
        with numbered(AIRY):
            for q, sides in ((0.187, 22), (0.151, 22), (0.115, 18), (0.079, 16)): tube(hoop(q, sides, 0.0120), 0.0024, 'metalDark', 3, closed=True)
            for k in range(6): a = math.radians(60 * k + 30); tube([(q * math.cos(a), q * math.sin(a), z) for q, z in ((0.211, 0.001), (0.195, 0.0125), (0.036, 0.0145))], 0.0026, 'metalDark', 3, ends=False)
        lathe([(0.041, 0.009), (0.041, 0.016), (0, 0.019)], col='ivory', seg=14, rx=90)
    with numbered(THIN): box(0.0035, h - 0.03, 0.009, 0.118, low + 0.012, front, 'metalDark', skip='kb'); [box(0.009, 0.011, 0.150, mid + s * w / 2, low + 0.22 + 0.040 * k, -0.01, 'charcoal', skip='b') for s in (-1, 1) for k in range(5)]
    # The valves under their cover, and the two pipes wrapped together.
    block(0.056, 0.150, 0.115, mid + w / 2 + 0.018, low + 0.040, -0.030, 'ivory', 0.012, 0.005)
    with numbered(AIRY): line = bend([(0.366, 0.095, -0.070), (0.376, 0.108, -0.122), (0.386, 0.220, -0.158), (0.386, 0.390, -0.162), (0.386, 0.450, -0.176), (0.386, 0.466, -0.206)], 2); tube(line, 0.0195, 'charcoal', 8, ends=False, taper=[0.0195 - 0.0016 * (k % 2) for k in range(len(line))]); lathe([(0.046, 0), (0.040, 0.010), (0.022, 0.014)], 0.386, 0.463, back, 'cementPale', 14, rx=90)
    with numbered(AIRY):          # the water it draws out of the air
        cyl(0.012, 0.022, -0.300, 0.014, -0.06, 'charcoal', 8); tube(bend([(-0.300, 0.020, -0.06), (-0.300, -0.060, -0.062), (-0.312, -0.220, -0.110), (-0.316, -0.420, -0.118), (-0.330, -0.500, -0.104), (-0.372, -0.5135, -0.070), (-0.420, -0.5135, -0.040)], 2), 0.0065, 'pipe', 5)


# ---- the ladder ------------------------------------------------------------------------------------------------------------------

def hollow(p, ahead, r):
    """The dark inside of a cane that has been sawn off, seen at its end."""
    side = ahead.cross(Vector((0.3, 0.2, 1))).normalized(); up = ahead.cross(side); add([tuple(p + (side * math.cos(k * math.pi / 3.5) + up * math.sin(k * math.pi / 3.5)) * r) for k in range(7)], [tuple(range(7))], 'woodDark', keep=True)


def cane(a, b, r0, r1, knots, col, sides, bow=0.0):
    """A piece of bamboo from a to b: at each knot a ring stands out and over it the cane is a little thinner. knots: how far along they are, in metres. Its ends are sawn off and hollow. bow: how far its middle lies to the side."""
    a, b = Vector(a), Vector(b); long = (b - a).length; ahead = (b - a) / long; aside = Vector((1, 0, 0)) if abs(ahead.x) < 0.5 else Vector((0, 1, 0)); rows = [(0, 0)]
    for k in knots: rows += [(k - 0.008, -0.0006), (k, 0.0030)] + [(k + 0.008, -0.0008)] * (sides > 8 and k < 2)
    rows.append((long, 0)); on = lambda t: a + ahead * t + aside * (bow * math.sin(math.pi * t / long)); thick = lambda t: r0 + (r1 - r0) * t / long
    tube([on(t) for t, _ in rows], r0, col, sides, taper=[thick(t) + more for t, more in rows])
    with numbered(LINE): [hollow(on(t) + ahead * s * 0.0032, ahead * s, q) for t, q, s in ((0, r0 * 0.6, -1), (long, r1 * 0.6, 1)) if t or a.y]


def lashing(x, y, r, col):
    """Where a rung is tied to its pole: one strand slanting round both, one the other way in front, and two ends that nobody has cut."""
    round_ = ((0.035, 0.0), (0.027, RUNGS_OUT), (0.0, RUNGS_OUT + 0.0205), (-0.027, RUNGS_OUT), (-0.035, 0.0), (0, -0.031)); s = r.choice((-1, 1)); up = r.uniform(0.75, 1.05)
    with at(x, y, 0), numbered(AIRY):
        tube([(q, s * q * up, z) for q, z in round_], 0.0042, col, 3, closed=True)
        if y < 2.4: tube([(q, -s * q * up, z + 0.002) for q, z in round_[1:4]], 0.0042, col, 3, ends=False)
        z = RUNGS_OUT + 0.021
        for turn in (r.uniform(200, 260), r.uniform(280, 340))[:2 if y < 1.6 else 1 if y < 2.4 else 0]: a, long = math.radians(turn), r.uniform(0.045, 0.100); tube([(0, 0, z), (long * 0.45 * math.cos(a), long * 0.30 * math.sin(a), z + 0.016), (long * 0.62 * math.cos(a), long * math.sin(a), z + 0.006)], 0.0032, col, 3, taper=(0.0042, 0.0034, 0.0022), ends=False)


def ladder():
    """Two poles of bamboo and ten rungs tied before them, no two parts alike. One pole is longer than the other. It leans on the stone band under the terrace."""
    r = random.Random(630)
    with at(0, 0.0026, FOOT, rx=-LEAN):
        with numbered(LADDER):
            for x, long, first, bow, col in ((-0.21, 4.10, 0.17, 0.010, 'woodLight'), (0.21, 4.28, 0.33, -0.012, 'bamboo')):
                knots, t = [], first
                while t < long - 0.08: knots.append(t); t += r.uniform(0.42, 0.50)
                # Its last piece stands over the terrace, where nobody climbs.
                over = 3.96; thick = 0.026 - 0.004 * over / long; cane((x, 0, 0), (x, over, 0), 0.026, thick, [k for k in knots if k < over - 0.01], col, 12, bow)
                with numbered(AIRY): cane((x, over, 0), (x, long, 0), thick, 0.022, [], col, 12)
            for k in range(10):
                y, half, tilt = 0.26 + 0.31 * k, r.uniform(0.241, 0.258), r.uniform(-0.007, 0.007); cane((-half, y - tilt, RUNGS_OUT), (half, y + tilt, RUNGS_OUT), 0.0168, 0.0160, (r.uniform(0.14, 0.36),), 'bamboo' if k % 3 else 'woodLight', 8)
            holds(0.44, 4.0, z=RUNGS_OUT + 0.006)
        for k in range(10): [lashing(s * 0.21, 0.26 + 0.31 * k, r, 'windowGreen' if (k, s) in ((2, -1), (6, 1), (7, 1)) else 'rope') for s in (-1, 1)]


# ---- what stands in the corners ------------------------------------------------------------------------------------------------------

def garden_chair():
    """The white plastic chair of every house, poured in one piece: legs that are angles because the plastic is thin, a seat with a round lip, slats in its back, arms that grow out of the front legs."""
    angle = [(-0.026, 0), (0.026, 0), (0.026, -0.008), (-0.018, -0.008), (-0.018, -0.034), (-0.026, -0.034)]; line = ((0.236, 0.378), (0.247, 0.398), (0.236, 0.415), (0.200, 0.420), (0.060, 0.414), (-0.090, 0.408), (-0.180, 0.412))
    def seat_(u, v):
        t = (1 - v) * 6; k = min(int(t), 5); t -= k; z, y = (line[k][i] + (line[k + 1][i] - line[k][i]) * t for i in (0, 1)); x = (u - 0.5) * 2; edge = max(0, abs(x) - 0.80) / 0.20
        return x * (0.205 + 0.045 * (z + 0.18)), y - 0.022 * edge ** 2 - 0.006 * (1 - x * x) * (1 if z < 0.2 else 0), z
    plate(seat_, 8, 5, 0.007, 'white')
    for s in (-1, 1):
        with at(s=(s, 1, 1)):
            sweep([(-0.246, 0, 0.252), (-0.238, 0.30, 0.232), (-0.236, 0.54, 0.222), (-0.238, 0.610, 0.206), (-0.241, 0.640, 0.168), (-0.244, 0.650, 0.090), (-0.243, 0.648, -0.060), (-0.232, 0.644, -0.160), (-0.212, 0.640, -0.222)], angle, (1, 0, 0), 'white', (0.80, 1.0, 1.0, 1.0, 1.05, 1.08, 1.05, 0.95, 0.85))
            sweep([(-0.236, 0, -0.262), (-0.214, 0.24, -0.216), (-0.198, 0.43, -0.186)], [(a, -b) for a, b in angle], (1, 0, 0), 'white', (0.80, 1.0, 1.0))
    lean = lambda y: -0.186 - 0.185 * (y - 0.41) + 0.02 * math.sin((y - 0.41) * 7.6); edge = [(-0.196, 0.405), (-0.212, 0.56), (-0.206, 0.70), (-0.160, 0.788), (0, 0.815)]; edge = [q[:2] for q in bend([(*q, 0) for q in edge], 2)]; edge += [(-x, y) for x, y in edge[-2::-1]]
    sweep([(x, y, lean(y)) for x, y in edge], [(-0.006, -0.019), (0.006, -0.019), (0.006, 0.019), (-0.006, 0.019)], (0, 0.17, 1), 'white')
    sweep([(-0.205, 0.470, lean(0.47)), (0, 0.462, lean(0.47) - 0.014), (0.205, 0.470, lean(0.47))], [(-0.005, -0.016), (0.005, -0.016), (0.005, 0.016), (-0.005, 0.016)], (0, 0.17, 1), 'white')
    for k in range(-2, 3): top = 0.800 - 0.007 * k * k; plate(lambda u, v: (k * (0.066 + 0.010 * v) + (u - 0.5) * 0.040, 0.468 + (top - 0.468) * v, lean(0.468 + (top - 0.468) * v) - 0.010 * (1 - v) * (1 - (k / 3.2) ** 2)), 1, 3, 0.006, 'white')


def broom():
    """A broom of straw: a bundle bound tight to hold it by, and below the last string the stalks go apart. It leans on the wall, whose stone foot stands before it, until a paw makes it slide down."""
    r = random.Random(640); wall = WING[1] - SEATS['broom'][0]; top = 1.05
    turn = math.atan((0.052 - wall - 0.019) / top); down = lambda x, up: (up - x * math.sin(turn)) / math.cos(turn)          # how low a stalk has to go to end so high over the ground
    with loose('broom', 0.052, 0, 0, top, 0.099, rz=math.degrees(turn)):
        with numbered(LINE):
            skirt = [(0.016, 0.62), (0.024, 0.46), (0.047, 0.24), (0.064, 0.055)]; n = 16; v = []
            for q, y in skirt: v += [(q * (1.45 if y < 0.5 else 1.1) * math.cos(a) * (1 - 0.07 * (k % 2)), (down(q * 1.45 * math.cos(a), r.uniform(0.030, 0.075)) if y < 0.1 else y), q * 0.80 * math.sin(a) * (1 - 0.07 * (k % 2))) for k, a in enumerate([2 * math.pi * k / n for k in range(n)])]
            for col, odd in (('jute', 0), ('bamboo', 1)): add(v, [(j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n) for j in range(3) for k in range(n) if k // 2 % 2 == odd], col, keep=True, flip=True)
            add([(q * 1.45 * math.cos(a) * 0.93, 0.085, q * 0.80 * math.sin(a) * 0.93) for q, _ in skirt[-1:] for a in [2 * math.pi * k / n for k in range(n)]], [tuple(range(n))], 'jute', keep=True)          # what one looks into when it lies there
            for k in range(30): a = 2 * math.pi * k / 30 + r.uniform(-0.1, 0.1); q = r.uniform(0.86, 1.06); tube([(0.052 * q * math.cos(a), 0.28, 0.030 * q * math.sin(a)), (0.099 * q * math.cos(a), down(0.099 * q * math.cos(a), r.uniform(0.001, 0.012)), 0.054 * q * math.sin(a))], 0.0022, 'bamboo' if k % 3 else 'jute', 3, taper=(0.0028, 0.0012), ends=False)
            lathe([(0.0175, 0.80), (0.0190, 0.90), (0.0175, 1.02), (0.0100, top), (0, top)], col='jute', seg=9); [lathe([(0.018, y - 0.008), (0.0225, y), (0.018, y + 0.008)], col='rope', seg=12) for y in (0.85, 0.99)]
        with numbered(SLICK), weight(FAR_OFF), at(s=(1.5, 1, 0.95)): lathe([(0.040, 0.045), (0.031, 0.24), (0.016, 0.46), (0.012, 0.57)], col='jute', seg=8, smooth=False, caps='b')          # nobody sees it among the stalks, but she goes round it and not through
        with numbered(SLICK): lathe([(0.0185, 0.56), (0.0200, 0.66), (0.0180, 0.80)], col='jute', seg=10); [lathe([(0.018, y - 0.009), (0.0250, y), (0.018, y + 0.009)], col='boardRed' if y < 0.6 else 'rope', seg=12) for y in (0.57, 0.59, 0.71)]


def blue_drum():
    """The plastic drum that water is kept in for the hours when none comes: a little swollen, its lid held by an iron ring, and half a brick on it because of the wind."""
    lathe([(0.225, 0), (0.246, 0.006), (0.264, 0.032), (0.273, 0.288), (0.2765, 0.300), (0.2745, 0.312), (0.2770, 0.608), (0.2800, 0.620), (0.2768, 0.632), (0.276, 0.760), (0.268, 0.868), (0.286, 0.882)], col='tankBlue', seg=24, caps='b')
    lathe([(0.284, 0.881), (0.2935, 0.884), (0.2935, 0.900), (0.284, 0.903)], col='rust', seg=24); lathe([(0.284, 0.900), (0.2895, 0.906), (0.2895, 0.920), (0.281, 0.930), (0.258, 0.928), (0, 0.928)], col='steelBlue', seg=24)
    box(0.47, 0.0035, 0.024, 0, 0.9275, 0, 'steelBlue', ry=20, skip='b'); [box(0.223, 0.0035, 0.024, 0.1235 * s * math.cos(math.radians(110)), 0.9275, -0.1235 * s * math.sin(math.radians(110)), 'steelBlue', ry=110, skip='b') for s in (-1, 1)]
    with at(ry=-48): box(0.007, 0.012, 0.110, 0.2965, 0.886, 0.050, 'rust'); cyl(0.007, 0.022, 0.2960, 0.881, -0.008, 'metalDark', 8)


def gas_bottle():
    """The red bottle that the kitchen cooks from when the pipe has no gas: a welded body on a skirt with slots, a ring to carry it by on three broad bands, the valve between them."""
    lathe([(0.112, 0), (0.1165, 0.005), (0.1165, 0.012)], col='rust', seg=24, caps='b'); lathe([(0.1165, 0.012), (0.1165, 0.048)], col='boardRed', seg=24)
    lathe([(0.100, 0.036), (0.130, 0.050), (0.148, 0.078), (0.153, 0.105), (0.153, 0.239), (0.1565, 0.245), (0.153, 0.251), (0.153, 0.385), (0.148, 0.412), (0.130, 0.436), (0.100, 0.454), (0.050, 0.464), (0, 0.465)], col='boardRed', seg=24)
    for k in range(6): patch(0.1200, 60 * k + 10, 60 * k + 28, [0.024, 0.018, 0.018, 0.024], [0.0245, 0.031, 0.031, 0.0245], 'black', 3)
    with numbered(SLICK):
        lathe([(0.034, 0.460), (0.033, 0.474), (0.0145, 0.477), (0.0145, 0.500), (0.0175, 0.502), (0.0175, 0.520), (0, 0.522)], col='brass', seg=12); cyl(0.0085, 0.030, 0, 0.491, 0.012, 'brass', 7, rx=90, caps=''); cyl(0.0125, 0.012, 0, 0.491, 0.036, 'black', 9, rx=90)
        for turn in (30, 150, 270): a0 = math.radians(turn); plate(lambda u, v: ((0.108 + 0.002 * math.sin(math.pi * v)) * math.cos(a0 - (u - 0.5) * 0.50), 0.436 + 0.152 * v, (0.108 + 0.002 * math.sin(math.pi * v)) * math.sin(a0 - (u - 0.5) * 0.50)), 3, 1, 0.004, 'boardRed')
        tube(ring(0.108, 22, 0.588), 0.012, 'boardRed', 6, closed=True)


def reed_blind():
    """A blind of reeds, taken down for the winter, rolled up and tied: stripes of straw along it, a hem of green cloth at both ends and down its last edge, and at the ends one sees the roll. It leans on the stone of the wall."""
    r = random.Random(660); n, q = 44, 0.075; ties = (0.35, 1.05, 1.72); cut, high = 1.45, 1.98; colours = []
    # Every side of the roll is two straws wide and never of the colour of the one beside it.
    for k in range(n): colours.append(r.choice([c for c in ('bamboo', 'bamboo', 'woodLight', 'potato', 'cork', 'beige') if c not in colours[-1:] + colours[:1] * (k == n - 1)]))
    def straws(a, b):
        v = [((q - 0.0022 * (k % 2)) * math.cos(t), y, (q - 0.0022 * (k % 2)) * math.sin(t)) for y in (a, b) for k, t in enumerate([2 * math.pi * k / n for k in range(n)])]
        for col in dict.fromkeys(colours): add(v, [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n) if colours[k] == col], col, keep=True)
    with at(0, 0.0048, 0, rx=-3.55, rz=-1.6):
        straws(0, cut); [tie(q - 0.001, y, r) for y in ties[:2]]
        hem = lambda a, b, end: lathe([(q + 0.0022, a), (q + 0.0022, b), (q - 0.001, end)], col='clothGreen', seg=22); hem(0.0005, 0.055, 0.0555)
        lip = [(q * math.cos(a) * k, q * math.sin(a) * k) for a, k in ((1.12, 0.97), (1.09, 1.08), (1.28, 1.10), (1.52, 1.05), (1.54, 0.97))]
        edge = lambda a, b: prism([(x, -z) for x, z in lip][::-1], b - a, 0, b, 0, 'clothGreen', rx=-90); edge(0.0600, cut)
        # Its upper end stands over the wall she walks on, so nobody meets it.
        with numbered(AIRY):
            straws(cut, high); tie(q - 0.001, ties[2], r); edge(cut, high - 0.055); hem(high, high - 0.055, high - 0.0555)
            for a, b, y, col, sides in ((q, 0.056, high, 'bamboo', 22), (0.051, 0.034, high - 0.006, 'jute', 16), (0.029, 0.010, high - 0.002, 'bamboo', 12)): lathe([(a, y), (b, y), (b, y - 0.026)], col=col, seg=sides)
            cyl(q - 0.003, 0.004, 0, high - 0.024, 0, 'charcoal', 16, caps='t')
            tube(bend([(0.012, high - 0.01, q - 0.018), (0.014, high + 0.022, q - 0.004), (0.016, high - 0.03, q + 0.014), (0.020, high - 0.20, q + 0.009), (0.016, high - 0.385, q + 0.010)], 2), 0.0032, 'rope', 3)
            cyl(0.022, 0.014, 0.017, high - 0.405, q + 0.004, 'wood', 12, rx=90); cyl(0.006, 0.0195, 0.017, high - 0.405, q + 0.002, 'metalDark', 7, rx=90)


def tie(q, y, r):
    """Two turns of rope round the roll, a knot in front, two ends."""
    with at(0, y, 0):
        lathe([(q - 0.002, -0.013), (q + 0.0085, -0.007), (q + 0.002, 0), (q + 0.0085, 0.007), (q - 0.002, 0.013)], col='rope', seg=16)
        with numbered(AIRY): ball(0.012, 0, 0, q + 0.010, 'rope', 6, 4, squash=(1.2, 0.9, 0.8)); [tube([(0, 0, q + 0.012), (s * 0.018, -0.030, q + 0.020), (s * r.uniform(0.016, 0.034), -r.uniform(0.065, 0.10), q + 0.007)], 0.0042, 'rope', 3) for s in (-1, 1)]


# ---- at the side of the house ----------------------------------------------------------------------------------------------------------

def meters():
    """Gas and power come to the house where the door is. The yellow pipe stands in a lump of cement; the power goes up the wall to the edge of the terrace and in there."""
    with seat('gasMeter'): gas_meter(SEATS['gasMeter'][1])
    with beside('gasMeter'): lathe([(0.052, 0), (0.046, 0.012), (0.030, 0.024), (0.0165, 0.027)], 0.127, 0, 0.062, 'cementPale', 14)
    foot = SEATS['powerMeter'][1] + 0.31; up = STOREY - 0.10 - foot
    with seat('powerMeter'): power_meter(up)
    with beside('powerMeter'), numbered(SLICK): box(0.130, 0.085, 0.050, 0.010, foot + up - 0.012, 0.025, 'black', c=0.006, skip='k'); [box(0.026, 0.014, 0.008, x, foot + up * 0.5 - 0.007, 0.0175, 'metalDark') for x in (-0.050, 0.020)]


def side_pipe():
    """The rain of the right terrace: out of the wall under its floor, down, and over the bricks of the side yard."""
    high, out, foot = 3.055, 0.075, 0.16
    with seat('sidePipe'):
        drain_pipe(high, foot, out=out)
        with numbered(SLICK): tube(bend([(0, high - 0.06, out), (0, high + 0.060, out), (0, high + 0.100, out - 0.018), (0, high + 0.118, out - 0.058), (0, high + 0.118, -0.010)], 1), 0.060, 'pipe', 12, ends=False); lathe([(0.088, 0), (0.080, 0.012), (0.060, 0.016)], 0, high + 0.116, 0, 'cementPale', 16, rx=90)
        with numbered(THIN), at(0, foot - 0.065, out + 0.125, rx=20.5): flat([(0.050 * math.cos(a), 0.050 * math.sin(a)) for a in [2 * math.pi * k / 16 for k in range(16)]], 0.004, 'black')          # its open mouth


# ---- all of it -----------------------------------------------------------------------------------------------------------------------------

def wet(x, z, w, d, seed, y=WET, n=30):
    """A wet place on the bricks, and round it a hand's width where they are only damp."""
    stain(x, z, w * 1.08 + 0.09, d * 1.08 + 0.09, 'yardDamp', random.Random(seed), y, n); stain(x, z, w, d, 'yardWet', random.Random(seed), y + 0.0042, n)


def build():
    with weight(THING):
        with part('yardWashing', moves=False):
            with seat('washingMachine'): machine()
            with beside('washingMachine'): wet(0.79, 0.07, 0.56, 0.34, 610)
            with beside('socket'), at(-0.0135, SEATS['socket'][1], 0): wall_socket()          # next to the pier and not into it
            with seat('tub'): tub()
            with beside('tub'): wet(0.02, 0.05, 0.98, 0.80, 611)
            with seat('tap'): tap()
        for name, col, drip, handle, grows, seed in (('tinOne', 'metal', 'ivory', False, aloe, 601), ('tinTwo', 'steelGreen', 'cementPale', True, mint, 602), ('tinThree', 'beige', 'doorBlue', False, money_plant, 603)):
            with seat(name), stands('pot', 0.306, 0.115): tin(col, drip, handle); grows(random.Random(seed))
        with part('yardAir', moves=False):
            with seat('airConditioner'): cooler_outside()
            with beside('airConditioner'): wet(-0.500, 0.02, 0.26, 0.20, 620, n=22)
        with part('yardLadder', moves=False), seat('ladder'): ladder()
        with seat('chair'), stands('chair', 0.815, 0.262): garden_chair()
        with seat('broom'): broom()
        with part('yardCorner', moves=False):
            with seat('blueDrum'): blue_drum()
            with beside('blueDrum'): box(0.112, 0.070, 0.108, 0.060, 0.922, -0.130, 'brickOne', c=0.006, ry=24)
            with seat('gasBottle'): gas_bottle()
            with seat('reedBlind'): reed_blind()
        with part('sideMeters', moves=False):
            meters(); side_pipe()
            with beside('sidePipe'): wet(0.03, 0.44, 0.42, 0.62, 670)
