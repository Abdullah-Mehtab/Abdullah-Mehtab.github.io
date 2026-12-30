# ABOUTME: The lime green rickshaw that stands at the kerb: a round nose with one lamp over a single wheel, a leaning screen, a hood of black cloth over three hoops, a dark red bench at the back.
# ABOUTME: Cassie sleeps on its bench and on its roof, and sees under it, so its underside is closed and has an engine.
from pieces import *

# In the frame of its seat: 0 is the road under its middle, +x its nose, +z the side towards the street.
WHEEL, TREAD, AXLE = 0.2375, 0.135, (1.20, -1.05)                       # how high a wheel's middle lies, how wide the tyre is, where the axles are
UNDER, SLAB_TOP, MAT, BENCH = 0.255, 0.30, 0.34, 0.56                  # the closed underside (her head goes under 0.264, and with a finger more she would stick there), what the floor lies on, the floor, the cushion she sleeps on
SIDE, TAIL = 0.64, -1.40                                               # the green side and the green back
# The nose, row by row from its foot to under the hood: height, how far forward its middle comes, half its width, where the driver's door begins.
NOSE = ((0.25, 0.885, 0.530, 0.610), (0.42, 0.965, 0.585, 0.612), (0.64, 1.045, 0.616, 0.615), (0.95, 1.110, 0.635, 0.619), (1.05, 1.120, 0.640, 0.620), (1.14, 1.090, 0.634, 0.620), (1.23, 1.035, 0.620, 0.597),
        (1.665, 0.755, 0.545, 0.484), (1.765, 0.680, 0.505, 0.452), (1.80, 0.610, 0.470, 0.440))
SCREEN = (1.235, 1.665)                                                # its foot and its top
SLOT, SLOT_TOP, SLOT_BACK = 0.185, 0.64, 0.86                          # the dark slot the front wheel turns in: half its width, its top, how far back it goes: she must not get in behind the wheel
ROUND = (28, 35, 42, 49, 56, 63, 70, 78, 86.7, 90)                     # the columns of the nose from the slot to the door, as angles
CURVE = 0.58                                                           # how round the nose is seen from above: 1 would be a half circle, less has corners
EDGE = len(ROUND)                                                      # which column is the slot's one edge. The next is the middle, the one after that the other edge
# The hood from the front to the back: x, height in the middle, half its width, height of its hem. Between the hoops the cloth sinks a little.
HOOD = ((0.745, 1.790, 0.530, 1.748), (0.705, 1.826, 0.548, 1.748), (0.60, 1.850, 0.572, 1.750), (0.10, 1.863, 0.602, 1.735), (-0.26, 1.870, 0.606, 1.725), (-0.60, 1.862, 0.610, 1.712), (-0.95, 1.868, 0.614, 1.700), (-1.36, 1.856, 0.616, 1.700), (-1.412, 1.836, 0.604, 1.706), (-1.432, 1.780, 0.585, 1.715))
ACROSS = ((0, 0), (0.50, 0.009), (0.77, 0.018), (0.92, 0.046), (0.98, 0.085), (1, 1))          # one half of the hood from its middle to its hem: how far out, how much lower. The last lies on the hem
# The cloth behind the bench, from where it is buttoned to the body up to under the roof: height, half its width, where its back is.
CURTAIN = ((0.935, 0.649, -1.413), (1.30, 0.632, -1.409), (1.72, 0.603, -1.392), (1.80, 0.580, -1.378))


def skin(rows, col, flip=False, without=(), more=()):
    """A smooth skin over rows of points, all of the same length. without: cells that stay open, as (row, column). It is seen from one side; flip says from the other.
    more: the rows of a second skin of the same sheet, closed over its last row. A small body by itself is lit as if it were a box, one side like the other; as a part of a large one it is lit as it is bent."""
    n = len(rows[0]); cells = [(j, i) for j in range(len(rows) - 1) for i in range(n - 1) if (j, i) not in without]
    points, faces = [p for row in rows for p in row], [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j, i in cells]
    if more: k, m = len(points), len(more[0]); points += [p for row in more for p in row]; faces += [(k + j * m + i, k + j * m + i + 1, k + (j + 1) * m + i + 1, k + (j + 1) * m + i) for j in range(len(more) - 1) for i in range(m - 1)] + [tuple(range(len(points) - m, len(points)))]
    add(points, faces, col, smooth=True, keep=True, flip=flip)


def between(table, y):
    """A row of a table for any height."""
    for a, b in zip(table, table[1:]):
        if y <= b[0] or b is table[-1]: t = (y - a[0]) / (b[0] - a[0]); return [p + (q - p) * t for p, q in zip(a, b)]


def nose(y, angle, out=0.0):
    """A place on the nose: so high, and from the middle of the face (0) round its corner to the door (90 and -90). out: so far before the metal."""
    _, x, wide, door = between(NOSE, y); a = math.radians(angle); s, c = math.sin(a), max(math.cos(a), 0); return (door + (x + out - door) * c ** CURVE, y, math.copysign((wide + out) * abs(s) ** CURVE, s))


def facing(y, z):
    """The angle at which the nose is so far from its middle."""
    return math.copysign(math.degrees(math.asin((abs(z) / between(NOSE, y)[2]) ** (1 / CURVE))), z)


def nose_row(y, out=0.0, like=None):
    """From the door on the kerb's side to the other. The slot is wider at its foot, where its corners are cut round. like: the height whose columns it takes."""
    slot = facing(like or y, SLOT + max(0.42 - y, 0) * 0.25); return [nose(y, a, out) for a in (*[-a for a in reversed(ROUND)], -slot, 0, slot, *ROUND)]


def screen(s, v, out=0.0):
    """A place on the windscreen: from its left end (-1) to its right one along the glass, from its foot (-1) to its top."""
    y = SCREEN[0] + (SCREEN[1] - SCREEN[0]) * (v + 1) / 2; line = [nose(y, 86.7 * k / 40, out) for k in range(41)]; far = [0]
    for p, q in zip(line, line[1:]): far.append(far[-1] + math.dist(p, q))
    want = min(abs(s), 1.05) * far[-1]; k = next((k for k in range(40) if far[k + 1] >= want), 39); t = (want - far[k]) / (far[k + 1] - far[k]); x, y, z = (a + (b - a) * t for a, b in zip(line[k], line[k + 1])); return x, y, math.copysign(z, s)


def pane(place_, across, corner, edge, glass, rim=None, high=0.008, flip=False):
    """A window with round corners laid on any skin: the glass, and round it a frame that stands higher. place_(s, v, out) gives its places, s and v from -1 to 1. across: where its columns are; corner, edge: how much of both the round corner and the frame take."""
    ends = [(1 - corner[1] * (1 - math.sin(a)), 1 - corner[0] * (1 - math.cos(a))) for a in (0, math.pi / 4, math.pi / 2)]; rows = [(-v, w) for v, w in reversed(ends)] + ends
    skin([[place_(s * w, v, high) for s in across] for v, w in rows], glass, flip=flip)
    if not rim: return
    line = [(across[-1] * w, v) for v, w in rows] + [(s * rows[-1][1], 1) for s in across[-2:0:-1]] + [(across[0] * w, v) for v, w in reversed(rows)] + [(s * rows[0][1], -1) for s in across[1:-1]]; line.append(line[0])
    wider = lambda k: [(s * (1 + edge[0] * k), v * (1 + edge[1] * k)) for s, v in line]; skin([[place_(s, v, out) for s, v in wider(k)] for k, out in ((1, 0.0005), (0.5, high + 0.007), (-0.1, high))], rim, flip=flip)


def cushion(long, thick, deep, col, x=0, y=0, z=0, rz=0, r=0.035, full=0.008):
    """A cushion that lies across the rickshaw: its foot at y, deep along x, long along z, round at every edge, a little full on top, open below where it lies on something."""
    d, line = deep / 2, []
    def cut(i):
        a, t, q = d - i, thick - i, max(r - i, 0.004); half = [(a, 0), (a, t - q), (a - 0.29 * q, t - 0.29 * q), (a - q, t), (a * 0.4, t + (full if i == 0 else 0))]; return half + [(-p, h) for p, h in reversed(half)]
    for far, i in ((long / 2, r * 0.9), (long / 2 - 0.29 * r, 0.29 * r), (long / 2 - r, 0)): line.append((far, cut(i)))
    rows = [(-far, c) for far, c in line] + [(far, c) for far, c in reversed(line)]; n = len(rows[0][1])
    with at(x, y, z, rz=rz): add([(px, py, pz) for pz, c in rows for px, py in c], [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(5) for i in range(n - 1)] + [tuple(range(n)), tuple(5 * n + i for i in range(n))], col, smooth=True)


def round_the_back(start, wide, back, r=0.075, out=0.0, flat=0.30):
    """A line that goes along the kerb's side to the back, round the corner, across and forward again on the other side: (x, z). flat: where on the back it has a point on each side of the middle."""
    w, b = wide + out, back - out; half = [(start, w), *[(b + r - r * math.sin(a), w - r + r * math.cos(a)) for a in [math.pi / 6 * k for k in range(4)]], (b, flat)]; return [(x, -z) for x, z in half] + [(b, 0)] + list(reversed(half))


# ---- the nose ------------------------------------------------------------------------------------------------------------

def housing():
    """What the lamp sits in: it grows out of the green face, and is green itself. Its rows from the slope of the cover up."""
    rows = ((0.640, 1.330, 0.186), (0.755, 1.276, 0.168), (0.840, 1.254, 0.150), (0.915, 1.240, 0.130), (0.946, 1.226, 0.116), (0.960, 1.196, 0.100))
    return [[(1.05, y, -w), (x - 0.055, y, -w), (x - 0.034, y, -w + 0.006), (x - 0.010, y, -w + 0.027), (x, y, -w + 0.055), (x, y, w - 0.055), (x - 0.010, y, w - 0.027), (x - 0.034, y, w - 0.006), (x - 0.055, y, w), (1.05, y, w)] for y, x, w in rows]


def face():
    """The green nose with its two skins, the housing of its lamp, the slot for the wheel, the bright strip, the rubber at both doors, the screen and its wiper."""
    rows = [nose_row(row[0]) for row in NOSE]; glass_row = next(k for k, row in enumerate(NOSE) if row[0] == 1.23)
    skin(rows, 'rickshaw', flip=True, without={(j, i) for j in (0, 1) for i in (EDGE, EDGE + 1)} | {(glass_row, i) for i in range(EDGE - 1 - ROUND.index(70), EDGE + 3 + ROUND.index(70))}, more=housing())
    with weight(0.55):
        skin([[nose(y, a, -0.016) for a in (-90, -86.7, -56, -28, 0, 28, 56, 86.7, 90)] for y in (0.25, 0.64, 1.05, 1.23, 1.665, 1.80)], 'rickshaw', without={(3, i) for i in range(1, 7)})
    with weight(0.5):
        for s in (-1, 1): skin([[nose_row(y)[EDGE + 1 + s], (SLOT_BACK, y, nose_row(y)[EDGE + 1 + s][2])] for y in (0.30, 0.42, 0.64)], 'black', flip=s < 0)
        skin([[nose_row(0.64)[k], (SLOT_BACK, 0.64, nose_row(0.64)[k][2])] for k in (EDGE, EDGE + 1, EDGE + 2)], 'black', flip=True); panel((SLOT_BACK, SLAB_TOP, SLOT), (0, 0, -1), (0, 1, 0), 2 * SLOT, SLOT_TOP - SLAB_TOP, 'black')
        box(0.12, 0.32, 0.42, 0.79, MAT, 0, 'rickshaw', c=0.02, skip='br')
    skin([nose_row(y, out, 1.05) for y, out in ((1.032, 0.0005), (1.037, 0.009), (1.057, 0.009), (1.062, 0.0005))], 'steel', flip=True)
    for s in (-1, 1):
        edge = [(door, y, wide * s) for y, _, wide, door in NOSE[:-1]]; skin([[(x + a, y, z + s * b) for x, y, z in edge] for a, b in ((0.014, 0.0045), (-0.010, 0.007), (0.003, -0.017))], 'black', flip=s < 0)
    across = (-1, -0.91, -0.82, -0.73, -0.64, -0.52, -0.25, 0.25, 0.52, 0.64, 0.73, 0.82, 0.91, 1)
    pane(screen, across, (0.13, 0.40), (0.030, 0.095), 'paneDark', 'black', high=0.011, flip=True)
    with numbered(SLICK): tube([screen(0.30, -1.12, -0.002), screen(0.02, -0.80, 0.028)], 0.005, 'black', 5); tube([screen(-0.26, -0.80, 0.017), screen(0.02, -0.80, 0.020), screen(0.30, -0.80, 0.017)], 0.007, 'black', 5)


def lamp_and_beak():
    """The lamp in its housing, and under it the pale cover over the wheel: a wedge of bent sheet that slopes down to a blunt lip and gets a little wider on its way."""
    slope = lambda x: 0.752 - 0.43 * (x - 1.10)
    def rim(i, foot=None, down=0.0):
        """One line round the cover from the kerb's side over its lip to the other. i: so far inside its edge. It lies on the slope or `down` under it, or at a height of its own."""
        half = [(1.02, 0.212), (1.20, 0.232), (1.33, 0.248), (1.455, 0.262), *[(1.462 + 0.068 * math.sin(a), 0.195 + 0.068 * math.cos(a)) for a in (math.pi / 6, math.pi / 3, math.pi / 2)], (1.538, 0.08)]
        half = [(x - (i if k > 3 else 0), z - i) for k, (x, z) in enumerate(half)]; line = [(x, -z) for x, z in half] + [(x, z) for x, z in reversed(half)]; return [(x, foot + 0.045 * (x - 1.02) if foot else slope(x) - down, z) for x, z in line]
    across_ = lambda row, col, flip: add(row, [(k, k + 1, len(row) - 2 - k, len(row) - 1 - k) for k in range(len(row) // 2 - 1)], col, smooth=True, keep=True, flip=flip)
    rows = [rim(-0.010, 0.492), rim(0, down=0.032), rim(0.007, down=0.009), rim(0.030)]; skin(rows, 'steel', flip=True); across_(rows[-1], 'steel', True)
    with weight(0.5): skin([rim(-0.010, 0.492), rim(0.004, 0.492), rim(0.012, 0.512)], 'black'); across_(rim(0.012, 0.512), 'black', False)
    # Four slots in the slope let air in.
    for k in range(4): x = 1.345 + 0.040 * k; box(0.015, 0.0058, 0.215 + 0.008 * k, x, slope(x) - 0.0010, 0, 'metalDark', rz=-23.3, skip='b')
    with at(1.246, 0.850, 0, rz=-90 + 8):
        lathe([(0.090, -0.012), (0.092, 0.018), (0.086, 0.030), (0.077, 0.031), (0.070, 0.018)], col='steel', seg=26); lathe([(0.0705, 0.0185), (0.064, 0.013)], col='black', seg=26)
        lathe([(0.0645, 0.014), (0.050, 0.026), (0.026, 0.034), (0, 0.036)], col='ivory', seg=24, caps='b')


def dish():
    """The hollow on the outer side of a wheel's rim, darker than its edge and its middle, as brake dust leaves it."""
    with at(rx=-90): inner_skin([(0.1035, -0.0335), (0.0735, -0.0245), (0.0500, -0.0385)], col='metal', seg=20)


def front_wheel():
    """The wheel, the neck it turns on, an arm and a spring on each side of it, and the small bumper."""
    with at(AXLE[0], WHEEL, 0): disc_wheel(WHEEL, TREAD); dish()
    with weight(0.7):
        tube([(0.885, 0.66, 0), (0.955, 0.34, 0)], 0.020, 'black', 8); cyl(0.020, 0.27, 0.955, 0.335, -0.135, 'black', 8, rx=90); cyl(0.015, 0.27, AXLE[0], WHEEL, -0.135, 'metal', 8, rx=90)
        for s in (-1, 1): tube([(0.955, 0.335, s * 0.105), (AXLE[0], WHEEL, s * 0.105)], 0.018, 'black', 7)
        for s in (-1, 1):
            low, top = Vector((AXLE[0] - 0.03, WHEEL + 0.03, s * 0.105)), Vector((1.09, 0.60, s * 0.105)); tube([low, top], 0.010, 'metalDark', 6)
            tube([low.lerp(top, 0.24 + 0.70 * k / 10) for k in range(11)], 0.02, 'metal', 12, taper=[0.019 if k % 2 == 0 else 0.026 for k in range(11)])          # the coil of its spring, turn over turn
    for s in (-1, 1):
        line = [nose(0.37, s * a, out) for a, out in ((facing(0.37, 0.235), -0.01), (facing(0.37, 0.25), 0.040), (28, 0.044), (42, 0.044), (56, 0.044), (72, -0.01))]; tube(bend(line, 2), 0.012, 'metal', 7)


# ---- where people sit ----------------------------------------------------------------------------------------------------

def floor():
    """The closed underside with its two beams, the ribbed mat, the sill, the box under the driver, the step up to the bench."""
    foot = [(x, z) for x, _, z in nose_row(NOSE[0][0])]; ahead = [*foot[:EDGE + 1], (SLOT_BACK, foot[EDGE][1]), (SLOT_BACK, foot[EDGE + 2][1]), *foot[EDGE + 2:]]
    with weight(0.4):
        prism([*ahead, (0.60, 0.605), (-0.745, 0.605), (-0.745, 0.478), (-0.90, 0.478), (-0.90, -0.478), (-0.745, -0.478), (-0.745, -0.605), (0.60, -0.605)], SLAB_TOP - UNDER, 0, SLAB_TOP, 0, 'charcoal', rx=-90)
        with numbered(LINE): [box(2.10, 0.018, 0.048, -0.33, UNDER - 0.013, s * 0.33, 'black', skip='t') for s in (-1, 1)]          # two flat ribs that nothing catches on
        prism([(-0.615, SLAB_TOP), (-0.905, SLAB_TOP), (-0.905, 0.41), (-1.375, 0.41), (-1.375, 0.437), (-0.615, 0.437)], 0.97, 0, 0, 0.485, 'charcoal')
        mat = [(-0.62, -0.60), (0.60, -0.60), *[nose(MAT, a, -0.03)[::2] for a in (-86.7, -56, -28, 28, 56, 86.7)], (0.60, 0.60), (-0.62, 0.60)]; add([(x, MAT, z) for x, z in mat], [tuple(reversed(range(len(mat))))], 'rubber', keep=True); [box(0.014, 0.006, 1.17, x, MAT, 0, 'black', skip='b') for x in (0.56, 0.46, -0.34, -0.44, -0.54)]
    box(0.55, 0.42, 0.86, 0.055, MAT, 0, 'rickshaw', c=0.022, skip='bfk')
    # Its two long sides are pressed sheet with five upright hollows.
    line = [(-0.253, 0)] + [(0.094 * (k - 2) + a, d) for k in range(5) for a, d in ((-0.032, 0), (-0.014, 1), (0.014, 1), (0.032, 0))] + [(0.253, 0)]
    for s in (-1, 1): skin([[(0.055 + x, y, s * (0.430 - 0.011 * d * deep)) for x, d in line] for y, deep in ((MAT, 0), (0.425, 0), (0.440, 1), (0.655, 1), (0.670, 0), (MAT + 0.398, 0))], 'rickshaw', flip=s < 0)
    for s in (-1, 1): box(0.82, 0.048, 0.022, 0.20, MAT - 0.044, s * 0.605, 'steel')
    cushion(0.85, 0.105, 0.545, 'black', 0.055, 0.748)


def bench():
    """The dark red bench for three. Its cushion is flat where she sleeps."""
    cushion(0.944, 0.125, 0.50, 'boardRed', -0.855, BENCH - 0.125, full=0.004); cushion(1.18, 0.10, 0.60, 'boardRed', -1.095, BENCH + 0.305, 0, rz=-78)
    for s in (-1, 1): tube([(-0.605, 0.50, s * 0.158), (-0.636, BENCH + 0.002, s * 0.158), (-1.07, BENCH + 0.002, s * 0.158)], 0.0045, 'black', 5)


def driver():
    """The thin wall behind the driver with his pad and two bent bars over it, the shelf under the screen, the handlebar with its two grips."""
    with weight(0.65): box(0.016, 0.66, 1.15, -0.262, MAT, 0, 'rickshaw', c=0.005, skip='b')
    with numbered(SLICK):
        for y in (1.095, 1.245): tube(bend([(-0.262, y, -0.585), (-0.262, y + 0.055, -0.27), (-0.262, y - 0.045, 0.24), (-0.262, y + 0.01, 0.585)], 3), 0.010, 'black', 5)          # nowhere so far apart that she could squeeze herself in
    box(0.050, 0.35, 0.46, -0.225, 0.90, 0, 'black', c=0.016)
    with weight(0.7), numbered(SLICK): box(0.16, 0.030, 0.97, 0.925, 1.10, 0, 'rickshaw', c=0.008); box(0.13, 0.10, 0.28, 0.93, 1.13, 0, 'rickshaw', c=0.016, skip='b'); lathe([(0.040, 0), (0, 0.004)], 0.864, 1.185, 0, 'ivory', 16, rz=90)
    with numbered(SLICK):
        tube([(0.80, MAT + 0.30, 0), (0.655, 1.055, 0)], 0.020, 'black', 8); box(0.095, 0.075, 0.30, 0.650, 1.020, 0, 'rickshaw', c=0.022)
        for s in (-1, 1): tube([(0.650, 1.058, s * 0.13), (0.600, 1.066, s * 0.31)], 0.019, 'black', 8)


# ---- the back ------------------------------------------------------------------------------------------------------------

def green_back():
    """The green sides with their wheel arches, the back round its two corners, and a thin painted line of two colours along all of it and along the nose."""
    arc = lambda r, n, first=33.0, last=168.0: [(AXLE[1] - r * math.cos(a), WHEEL + r * math.sin(a)) for a in [math.radians(first + (last - first) * k / n) for k in range(n + 1)]]; opening_ = arc(0.30, 16); rear = opening_[0][0]
    outline = [(-0.93, 0.95), (rear, 0.95), *opening_, (-0.74, 0.29), (-0.20, 0.29), (-0.20, 0.735), (-0.215, 0.75), (-0.25, 0.75), (-0.262, 0.735), (-0.275, 0.395), (-0.785, 0.395)]
    for s in (-1, 1):
        prism(outline, 0.030, 0, 0, SIDE if s > 0 else 0.030 - SIDE, 'rickshaw')
        ends = [min(1.0, 0.12 + 0.30 * min(k, 16 - k)) for k in range(17)]; skin([[(x, y, s * (SIDE + z * e)) for (x, y), e in zip([arc(0.296 + (r - 0.296) * e, 16)[k] for k, e in enumerate(ends)], ends)] for r, z in ((0.291, -0.010), (0.293, 0.020), (0.299, 0.026), (0.322, 0.021), (0.345, 0.001))], 'rickshaw', flip=s < 0)          # the rolled rim runs out into the panel at both ends
        with weight(0.5):
            skin([[(x, y, s * z) for x, y in arc(0.299, 6)] for z in (0.478, 0.612)], 'black', flip=s < 0); well = arc(0.299, 6); add([(x, y, s * 0.479) for x, y in well], [tuple(range(7))], 'black', keep=True, flip=s > 0)
            skin([[(x, y, s * z) for x, y in ((-0.746, 0.30), (-0.746, 0.43), (-0.80, 0.552), (-1.39, 0.552))] for z in (0.470, 0.611)], 'rickshaw', flip=s > 0)
    rows = [(0.42, 0.020), (0.45, 0.0), (0.93, 0.0), (0.948, 0.012)]; skin([[(x, y, z) for x, z in round_the_back(rear, SIDE, TAIL, out=-i)] for y, i in rows], 'rickshaw')
    with weight(0.4): panel((-1.40, 0.952, 0.61), (1, 0, 0), (0, 0, -1), 0.25, 1.22, 'black')
    for y, high, col in ((0.886, 0.014, 'yellow'), (0.868, 0.008, 'red')):
        skin([[(x, y + h, z) for x, z in round_the_back(-0.918, SIDE, TAIL, out=0.0045)] for h in (0, high)], col)
        for s in (-1, 1): skin([[nose(y + 0.110 + h, s * a, 0.0045) for a in ROUND[:-1]] for h in (0, high)], col, flip=s > 0)


def behind():
    """What one sees from behind: two red lamps, a blank plate, the spare wheel in its cover with a painted flower, the bumper, mud flaps, and under it the engine with its exhaust and the two shafts."""
    for s in (-1, 1): box(0.030, 0.085, 0.130, TAIL - 0.012, 0.735, s * 0.505, 'red', c=0.007); box(0.0055, 0.19, 0.15, -1.335, 0.235, s * 0.555, 'rubber')
    box(0.0055, 0.130, 0.190, TAIL - 0.010, 0.660, 0.262, 'ivory'); box(0.024, 0.026, 0.210, TAIL - 0.011, 0.800, 0.262, 'steel')
    box(0.062, 0.115, 1.22, TAIL - 0.033, 0.415, 0, 'black', c=0.014); [box(0.012, 0.024, 1.18, TAIL - 0.068, y, 0, 'steel', skip='r') for y in (0.428, 0.493)]
    with at(TAIL - 0.016, 0.785, -0.150, rz=90):
        cyl(0.020, 0.03, 0, -0.018, 0, 'black', 7, caps=''); lathe([(0.205, 0.004), (0.230, 0.024), (0.2375, 0.058), (0.230, 0.092), (0.208, 0.110), (0, 0.112)], col='charcoal', seg=24); lathe([(0.205, 0.1145), (0.192, 0.1148)], col='yellow', seg=24)
        blossom(0.1165, 0.078)
    with weight(0.6):
        box(0.36, 0.20, 0.34, -1.16, 0.150, 0.02, 'metalDark', c=0.035); box(0.10, 0.10, 0.16, -1.16, 0.33, 0.02, 'metalDark', c=0.01)
        cyl(0.050, 0.34, -1.345, 0.30, -0.10, 'metal', 12, rx=90); tube([(-1.345, 0.30, 0.22), (-1.36, 0.285, 0.29), (-1.45, 0.265, 0.31)], 0.015, 'metal', 7)
        for s in (-1, 1): cyl(0.018, 0.36, AXLE[1], WHEEL, s * 0.35 - 0.18, 'metal', 8, rx=90, caps=''); box(0.34, 0.040, 0.045, -0.90, 0.232, s * 0.42, 'black')
    for s in (-1, 1):
        with at(AXLE[1], WHEEL, s * 0.560, ry=0 if s > 0 else 180): disc_wheel(WHEEL, TREAD); dish()


def blossom(y, r):
    """A painted flower that lies flat at y: six red petals, a yellow heart, two green leaves."""
    def laid(shapes, col):          # one body, so that all of them are lit alike
        points = [(q * math.cos(a), y, q * math.sin(a)) for shape in shapes for q, a in shape]; n = len(shapes[0]); add(points, [tuple(reversed(range(k * n, k * n + n))) for k in range(len(shapes))], col, keep=True)
    laid([[(r * q, math.pi * k / 3 + a) for q, a in ((0.2, -0.5), (0.72, -0.42), (1, -0.12), (1, 0.12), (0.72, 0.42), (0.2, 0.5))] for k in range(6)], 'red')
    laid([[(r * q, m + a) for q, a in ((1.02, -0.18), (1.45, -0.16), (1.95, 0.10), (1.45, 0.18), (1.02, 0.10))] for m in (0.35, -0.9)], 'green')
    lathe([(r * 0.30, y + 0.0045), (0, y + 0.006)], col='yellow', seg=14)


# ---- the hood ------------------------------------------------------------------------------------------------------------

def hood_line(k, drop=0.0, some=range(6)):
    """One line across the hood. drop: so far under the cloth. Its front edge is bent like the peak of a cap, its back one round the corners."""
    x, top, wide, hem = HOOD[k]; half = []
    for i in some: far, less = ACROSS[i]; half.append((x - {0: 0.10, 1: 0.10, 2: 0.05}.get(k, 0) * far ** 2 + {0: -0.060, 1: -0.045, 8: 0.03, 9: 0.05}.get(k, 0) * far ** 8, (hem if i == 5 else max(top - less, hem + 0.012)) - drop, max(wide * far - drop * far, 0)))
    return [(x, y, -z) for x, y, z in reversed(half) if z > 0] + half


def hood():
    """The black cloth: the roof with its sewn edge, the curtain round the back with a window, the curtain that hangs at the street's side, the one that is rolled up at the kerb, and the hoops that carry it all."""
    lines = [hood_line(k) for k in range(len(HOOD))]; skin(lines, 'charcoal', flip=True)
    with weight(0.5): skin([hood_line(k, 0.013, (0, 1, 2, 3, 5)) for k in (0, 2, 4, 6, 7, 9)], 'clothCream')          # lined with pale cloth: under a black one she would sit in the dark
    # The edge is bound with a dull yellow braid. It goes round the rim and under it, which is what makes the cloth thick.
    rim = [line[-1] for line in lines] + list(reversed(lines[-1][:-1])) + [line[0] for line in reversed(lines[:-1])] + lines[0][1:]
    def rim_at(p, out, up): v = Vector((((p[0] + 0.345) / 1.09) ** 7, 0, (p[2] / 0.6) ** 7)).normalized(); return p[0] + v.x * out, p[1] + up, p[2] + v.z * out
    skin([[rim_at(p, out, up) for p in rim] for out, up in ((0.0045, 0.016), (0.0045, -0.003), (-0.014, -0.003))], 'yellow')

    walls = [[(x, y, z) for x, z in round_the_back(-0.93, wide, back)] for y, wide, back in CURTAIN]; walls = [[(p[0][0], p[0][1], p[0][2] + 0.012), *p, (p[-1][0], p[-1][1], p[-1][2] - 0.012)] for p in walls]; skin(walls, 'charcoal')
    with weight(0.5): skin([[(x, y, z) for x, z in round_the_back(-0.935, *between(CURTAIN, y)[1:], out=-0.012, flat=0.255)] for y in (0.935, 1.305, 1.545, 1.80)], 'clothCream', flip=True, without={(1, 5), (1, 6)})
    def back(s, v, out=0): y = 1.425 + 0.125 * v; return between(CURTAIN, y)[2] - out, y, 0.26 * s
    pane(back, (-1, 0, 1), (0.18, 0.40), (0.07, 0.15), 'paneDark', 'black')
    # Its foot is doubled and buttoned to the body.
    skin([[(x, y, z) for x, z in round_the_back(-0.932, between(CURTAIN, y)[1], between(CURTAIN, y)[2], out=out)] for y, out in ((0.931, 0.001), (0.935, 0.0060), (1.006, 0.0045))], 'black')
    for z in (-0.51, -0.34, -0.17, 0, 0.17, 0.34, 0.51): lathe([(0.010, 0), (0, 0.005)], -1.4175, 0.970, z, 'steel', 6, rz=90)
    for s in (-1, 1): [lathe([(0.010, 0), (0, 0.005)], x, 0.970, s * 0.6525, 'steel', 6, rx=90 * s) for x in (-1.26, -1.00)]; spray(s)

    # It hangs inside the green edge and inside the curtain behind it, so that no light comes in between them. Below it keeps clear of the wheel.
    down = ((0.385, -0.742, 0.604), (0.555, -0.797, 0.604), (0.62, -0.90, 0.604), (0.80, -0.920, 0.6074), (0.97, -0.940, 0.6106), (1.15, -0.96, 0.614), (1.718, -0.96, 0.594))
    def hanging(u, v, out=0.0):
        """Two soft folds run down it from its hooks to where it is tied, only below the window."""
        y, x, z = down[round(v * 6)]; soft = min(1.0, max(0.0, (1.15 - y) / 0.30)); fold = 0.013 * math.exp(-((u - 0.10 - 0.45 * (y - 0.385)) / 0.13) ** 2) + 0.008 * math.exp(-((u - 0.95 + 0.30 * (y - 0.385)) / 0.12) ** 2); return x + (-0.272 - x) * u, y, z - soft * fold + out
    cloth(hanging, 8, 6, 'charcoal', 'clothCream'); foot = [Vector(hanging(k / 8, 0, 0.0075)) for k in range(9)]; skin([[p + Vector((0, h, d)) for p in foot] for h, d in ((-0.004, -0.006), (0.004, 0), (0.034, 0), (0.038, -0.005))], 'black')          # the sewn hem at its foot
    window_ = lambda s, v, out=0: (-0.605 + 0.225 * s, 1.40 + 0.165 * v, between(down[5:], 1.40 + 0.165 * v)[2] + 0.0035 + out)
    pane(window_, (-1, 0, 1), (0.16, 0.20), (0.07, 0.09), 'paneDark', 'black')
    pane(lambda s, v, out=0: (window_(-s, v)[0], window_(s, v)[1], window_(s, v)[2] - 0.007 - out), (-1, 0, 1), (0.16, 0.20), (0.07, 0.09), 'paneDark', high=0.0045)
    roll = [(-0.29, 1.662, -0.590), (-0.61, 1.652, -0.594), (-0.925, 1.662, -0.592)]; tube(roll, 0.040, 'charcoal', 12)
    for x in (-0.43, -0.80): lathe([(0.0470, -0.014), (0.0470, 0.014)], x, 1.655, -0.594, 'black', 12, rz=90)

    for x, foot, k, sides, some in ((-0.262, MAT, 4, 6, (1, 2, 3, 5)), (-0.945, 0.60, 6, 5, (1, 3, 5)), (-1.345, 0.60, 7, 5, (1, 3, 5))):
        line = [(x, y, z) for _, y, z in hood_line(k, 0.026, some)]; tube([(x, foot, line[0][2] + 0.004), *line, (x, foot, line[-1][2] - 0.004)], 0.013, 'black', sides)


def spray(s):
    """A few painted tulips on the black back, beside its window, as many of them have it: green stalks, red and yellow heads."""
    def on(z, y, out=0.007): return between(CURTAIN, y)[2] - out, y, z
    foot = 0.405 * s
    for lean, high, col in ((-0.055, 1.50, 'yellow'), (0.010, 1.58, 'red'), (0.075, 1.46, 'red')):
        z = foot + lean; add([on(foot + lean * 0.1 - 0.004, 1.12), on(foot + lean * 0.1 + 0.004, 1.12), on(z + 0.003, high), on(z - 0.003, high)], [(0, 1, 2, 3)], 'green', keep=True)
        add([on(z + a, high + b) for a, b in ((-0.012, 0), (0.012, 0), (0.026, 0.026), (0.024, 0.062), (0.010, 0.042), (0, 0.068), (-0.010, 0.042), (-0.024, 0.062), (-0.026, 0.026))], [(0, 1, 2, 4, 5, 6, 8), (2, 3, 4), (8, 6, 7)], col, keep=True)
    for a in (-1, 1): add([on(foot + a * p, q, 0.011) for p, q in ((0.002, 1.14), (0.050, 1.23), (0.072, 1.33), (0.026, 1.25))], [(0, 1, 2, 3)], 'greenDark', keep=True, flip=a < 0)


def beside():
    """An amber lamp at each door, and a mirror on its arm."""
    for s in (-1, 1):
        x, y, z = nose(0.90, s * 89.4); box(0.058, 0.095, 0.034, x + 0.02, 0.865, z + s * 0.007, 'amberGlass', c=0.008)
        with numbered(SLICK): tube([(0.615, 1.215, s * 0.612), (0.655, 1.365, s * 0.638)], 0.007, 'black', 5); box(0.028, 0.150, 0.082, 0.650, 1.350, s * 0.638, 'black', c=0.010); panel((0.6315, 1.362, s * 0.638 - 0.030), (0, 0, 1), (0, 1, 0), 0.060, 0.126, 'glass')


def build():
    with part('roadRickshaw', moves=False), seat('rickshaw'), weight(THING):
        face(); lamp_and_beak(); front_wheel(); floor(); bench(); driver(); green_back(); behind(); beside()
        with weight(0.69): hood()
        with at(-0.855): nap(BENCH, math.pi / 2)
        with at(-0.20): nap(HOOD[4][1])
