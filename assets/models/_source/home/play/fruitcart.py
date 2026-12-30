# ABOUTME: The fruit seller's cart in the road before house E, a rehri: a flat table of planks on four spoked wheels that stand close together under its middle, carried by bars of flat iron that swing down to the axles, two long beams that end in handles.
# ABOUTME: On it a heap of oranges on sacking, a balance with its weights and paper bags, all behind a slat; before the slat lies a free strip of worn wood with eight loose oranges, where Cassie lands. Under it a crate with straw.
from pieces import *

# In the frame of its seat: x along the cart, the handles at -x; z -0.50 is the free side, towards the house, z +0.50 looks at the shops.
HALF_LONG, HALF_DEEP, TOP_Y = 0.80, 0.50, 0.850
BOARD, BOARD_FOOT = 0.025, 0.710                                        # how thick the painted boards round the table are, and how low they reach
PLANK, PLANKS, GAP = 0.022, 5, 0.004
BEAM, BEAM_X, BEAM_FOOT = 0.060, (-0.70, 0.0, 0.70), 0.758
RADIUS, TYRE, AXLE_X, WHEEL_Z = 0.305, 0.021, 0.37, 0.40
BAR_Z, BAR_HIGH, BAR_THICK = (0.335, 0.462), 0.040, 0.008               # the iron bars stand on both sides of each wheel
SLAT_Z, SLAT_HIGH, LIP = -0.030, 0.084, 0.018
SHAFT_Z, SHAFT_R = 0.300, 0.021
HEAP_X, HEAP_Z = -0.640, 0.080                                          # the middle of its first orange
FRUIT = 0.040                                                           # half as wide as an orange
ROUND = -44                                                             # an orange is drawn at least from this ring up, and no more of its back left out than 40 degrees to each side: sheet.py gives light without borders to what is a ball, nearly as high as it is wide and seen from most sides


def nail(x, y, z): lathe([(0.0050, 0), (0, 0.0016)], x, y, z, 'metalDark', 6)


# ---- what it rolls on ----------------------------------------------------------------------------------------------------

def wheel(turn):
    """The wheel of a bicycle's size, but with straight spokes of thick wire, as a smith makes them for a load."""
    with at(rz=turn):
        spoked_wheel(RADIUS, TYRE, spokes=0, wide=0.110, rim='leather'); far = RADIUS - 2.1 * TYRE
        for k in range(16): a = 2 * math.pi * k / 16; tube([(0.014 * math.cos(a), 0.014 * math.sin(a), (0.034, -0.034)[k % 2]), (far * math.cos(a), far * math.sin(a), 0)], 0.0036, 'leather', 3, ends=False)


def carrying_bar(fine):
    """Flat iron standing on edge: from one end of the table down to the axles, straight from one to the other, and up again."""
    half = bend([(-0.700, 0.753), (-0.665, 0.560), (-0.565, 0.400), (-0.450, 0.322), (-AXLE_X, RADIUS)], fine); line = half + [(-x, y) for x, y in reversed(half)]; rows = []
    for k, (x, y) in enumerate(line):
        a, b = line[max(k - 1, 0)], line[min(k + 1, len(line) - 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]); u, v = -(b[1] - a[1]) / d * BAR_HIGH / 2, (b[0] - a[0]) / d * BAR_HIGH / 2
        if k in (0, len(line) - 1): u, v = math.copysign(BAR_HIGH / 2, u), 0          # its ends lie flat under the beams
        rows += [(x + s * u, y + s * v, t * BAR_THICK / 2) for s, t in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
    add(rows, [(4 * k + i, 4 * k + 4 + i, 4 * k + 4 + (i + 1) % 4, 4 * k + (i + 1) % 4) for k in range(len(line) - 1) for i in range(4)] + [(0, 1, 2, 3), tuple(range(len(rows) - 4, len(rows)))], 'gutter')


def running_gear():
    for i, sx in enumerate((-1, 1)):
        box(0.022, 0.022, 0.940, sx * AXLE_X, RADIUS - 0.011, 0, 'gutter', c=0.003)
        for j, sz in enumerate((-1, 1)):
            with at(sx * AXLE_X, RADIUS, sz * WHEEL_Z): wheel((4, 13, -7, 9)[2 * i + j])
            cyl(0.016, 0.009, sx * AXLE_X, RADIUS, sz * 0.4705 - 0.0045, 'leather', 6, rx=90)
    for s in (-1, 1):
        with at(0, 0, s * BAR_Z[0]): carrying_bar(1)
        with at(0, 0, s * BAR_Z[1]): carrying_bar(2); [box(0.080, 0.005, 0.018, sx * 0.700, 0.753, 0, 'gutter', skip='t') for sx in (-1, 1)]
    # A wedge under the wheel towards the house: the cart must not roll away while he weighs.
    lean = math.radians(26); touch_x, touch_y = AXLE_X + RADIUS * math.sin(lean), RADIUS * (1 - math.cos(lean)); tip = 0.008; line = lambda y: touch_x + (y - touch_y) / math.tan(lean)
    prism([(line(tip), 0), (line(0.058), 0), (line(0.058) + 0.006, 0.054), (line(0.058), 0.058), (line(tip), tip)], 0.075, 0, 0, 0.0375 - WHEEL_Z, 'woodLight')


# ---- the table -----------------------------------------------------------------------------------------------------------

def paint(long, bare, r, n=12):
    """What is left of the paint on a board: grey blue, a pale line along its foot, and over that an edge that hands and crates have worn down to the wood. bare: how far down in the middle. Drawn on the board's face, its foot at 0."""
    a, b = r.uniform(0, 6.3), r.uniform(0, 6.3); high = TOP_Y - BOARD_FOOT; x = long / 2 - 0.005
    top = [high - 0.006 - bare * (0.25 + 0.75 * math.sin(math.pi * k / n) ** 0.5) * (0.62 + 0.14 * math.sin(0.7 * k + a) + 0.10 * math.sin(2.1 * k + b) + r.uniform(-0.12, 0.12)) for k in range(n + 1)]
    with numbered(THIN):
        flat([(-x, 0.040), (x, 0.040)] + [(x - 2 * x * k / n, top[k]) for k in range(n + 1)], 0.0032, 'doorBlue')
        for low, up, col in ((0.0255, 0.0395, 'cream'), (0.005, 0.025, 'doorBlue')): flat([(-x, low), (x, low), (x, up), (-x, up)], 0.0032, col)


def table():
    r = random.Random(201); wide = (2 * (HALF_DEEP - BOARD) - 0.004 - (PLANKS - 1) * GAP) / PLANKS; inner = HALF_LONG - BOARD
    with weight(WALL): [box(BEAM, TOP_Y - PLANK - 0.0015 - BEAM_FOOT, 0.940, x, BEAM_FOOT, 0, 'wood', c=0.005) for x in BEAM_X]
    for k in range(PLANKS):
        z = -HALF_DEEP + BOARD + 0.002 + wide / 2 + k * (wide + GAP); low = (0.0, 0.0010, 0.0004, 0.0014, 0.0008)[k]
        with weight(0.85 if k < 3 else 0.55): box(2 * inner - 0.002, PLANK, wide, 0, TOP_Y - PLANK - low, z, 'woodLight', c=0.003)
        [nail(x + r.uniform(-0.012, 0.012), TOP_Y - low - 0.0002, z + s * wide * 0.32 + r.uniform(-0.008, 0.008)) for x in (BEAM_X if z < SLAT_Z else BEAM_X[2:] if k > 2 else ()) for s in (-1, 1)]          # where neither fruit nor sacking lies over them
    for s, bare in ((-1, 0.040), (1, 0.030)):
        with at(0, BOARD_FOOT, s * (HALF_DEEP - BOARD / 2), ry=0 if s > 0 else 180):
            box(2 * HALF_LONG, TOP_Y - BOARD_FOOT, BOARD, col='wood', c=0.004)
            with at(0, 0, BOARD / 2): paint(2 * HALF_LONG, bare, r, 24 if s < 0 else 14)
        with at(s * (HALF_LONG - BOARD / 2), BOARD_FOOT, 0, ry=90 * s):
            box(2 * (HALF_DEEP - BOARD), TOP_Y - BOARD_FOOT, BOARD, col='wood', c=0.004)
            with at(0, 0, BOARD / 2): paint(2 * (HALF_DEEP - BOARD), 0.026, r, 14)
        # The lip leaves the free strip open at both ends.
        box(LIP, 0.050, HALF_DEEP - SLAT_Z - 0.002, s * (HALF_LONG - 0.011), TOP_Y, (HALF_DEEP + SLAT_Z) / 2, 'wood', c=0.004)
    box(2 * HALF_LONG - 0.042, 0.050, LIP, 0, TOP_Y, HALF_DEEP - 0.011, 'wood', c=0.004)
    # The slat that holds the fruit back, and the three blocks it is nailed to from behind.
    box(2 * HALF_LONG - 0.042, SLAT_HIGH, LIP, 0, TOP_Y, SLAT_Z, 'wood', c=0.004)
    for x in (-0.645, 0.100, 0.700): box(0.040, SLAT_HIGH - 0.014, 0.036, x, TOP_Y, SLAT_Z + 0.0275, 'wood', c=0.004); [lathe([(0.0045, 0), (0, 0.0016)], x + q, TOP_Y + y, SLAT_Z - LIP / 2, 'metalDark', 6, rx=-90) for q, y in ((-0.008, 0.024), (0.009, 0.058))]


def handles():
    """Two long beams under the table that come out through its left board, rise a little and end round, with a bar across that hands have made pale."""
    with numbered(SLICK):
        for s in (-1, 1):
            with weight(WALL): box(1.500, 0.046, 0.042, -0.025, BEAM_FOOT - 0.046, s * SHAFT_Z, 'wood', c=0.005)
            tube([(-0.780, 0.737, s * SHAFT_Z), (-0.850, 0.744, s * SHAFT_Z), (-1.120, 0.7996, s * SHAFT_Z)], SHAFT_R, 'wood', 12, taper=[SHAFT_R, SHAFT_R, 0.0185])
        cyl(0.0165, 0.700, -1.085, 0.7925, -0.350, 'woodLight', 8, rx=90, c=0.003)
    # Rope where one of the beams has split.
    with at(-0.880, 0.7502, -SHAFT_Z, rz=78.4): tube([(0.0245 * math.cos(math.pi * k / 4), 0.0013 * k, 0.0245 * math.sin(math.pi * k / 4)) for k in range(19)], 0.0045, 'rope', 4)


# ---- the fruit -----------------------------------------------------------------------------------------------------------

def skin(size, turns, n=12, behind=0, wide=0, up=-90):
    """A kinnow, as places and faces: a ball that is a little flat. turns: its rings, in degrees from the waist. behind: the side towards the other fruit, where so many degrees to both sides (wide) are left out below a ring (up), as nobody can see them. Its sides look along the cart and across it, so that sheet.py, which counts in how many of twelve directions a thing looks, finds every one of them."""
    rings = [[(size * math.cos(math.radians(t)) * math.cos(2 * math.pi * (k + 0.5) / n), size * 0.97 * math.sin(math.radians(t)), size * math.cos(math.radians(t)) * math.sin(2 * math.pi * (k + 0.5) / n)) for k in range(n)] for t in turns]; top = len(turns) * n
    f = [(i * n + k, i * n + n + k, i * n + n + (k + 1) % n, i * n + (k + 1) % n) for i in range(len(turns) - 1) for k in range(n) if turns[i + 1] > up or math.cos(math.radians(360 * (k + 1) / n - behind)) < math.cos(math.radians(wide))]
    return [p for ring_ in rings for p in ring_] + [(0, size * 0.97, 0)], f + [(top - n + k, top, top - n + (k + 1) % n) for k in range(n)] + ([tuple(range(n))] if turns[0] < -70 else [])


SKIN = (-78, -52, -26, 0, 26, 52, 78)          # the rings of one that is seen from all sides


def star(size):
    """The dry star where the stalk was."""
    points = [((0.0056, 0.0029)[k % 2] * math.cos(math.pi * k / 5), size * 0.9705, (0.0056, 0.0029)[k % 2] * math.sin(math.pi * k / 5)) for k in range(10)]; add(points, [(k, (k - 1) % 10, (k + 1) % 10) for k in range(0, 10, 2)] + [(9, 7, 5, 3, 1)], 'tarpaulin', keep=True)


def heap():
    """Laid in rows by hand, every layer in the hollows of the one below. Two are gone from the top row, sold. What the slat, the lip or their neighbours hide of them is not drawn."""
    r = random.Random(202); layers = ((9, 4), (8, 3), (7, 2)); sold = ((6, 0), (5, 0)); step, rise = 0.0775, 0.0535
    place_ = lambda n, i, j: (HEAP_X + step * (i + n / 2), TOP_Y + 0.043 + rise * n, HEAP_Z + step * (j + n / 2))
    with numbered(SLICK):
        for n, (long, deep) in enumerate(layers):
            for i, j in [(i, j) for i in range(long) for j in range(deep) if (n, i, j) not in [(2, *q) for q in sold]]:
                ways = ((i == 0) - (i == long - 1), (j == 0) - (j == deep - 1)); bared = n == 1 and j == 1 and i > 3          # ways: where its neighbours are; bared: under the two that were sold
                if ways == (0, 0) and not bared: continue
                size = FRUIT * r.uniform(0.965, 1.015); x, y, z = place_(n, i, j)
                col = 'lentil' if r.random() < 0.1 else 'orange'; x, z = x + r.uniform(-0.0015, 0.0015), z + r.uniform(-0.0015, 0.0015)
                with at(x, y, z): add(*skin(size, (-66, -12, 28, 64) if n == 0 and not ways[1] else (ROUND, -6, 30, 64), 12, math.degrees(math.atan2(ways[1], ways[0])), 40, -90 if bared or n == 2 and i > 4 else (31, 31, 0)[n]), col, smooth=True, keep=True)
                if r.random() < 0.32:
                    with at(x, y, z), at(rx=r.uniform(-75, 30), rz=r.uniform(-60, 60)): star(size)
        # Of those that lie quite under others one sees a little colour through the gaps, no more.
        for n, (long, deep) in enumerate(layers[:2]): (x0, y, z0), (x1, _, z1) = place_(n, 0, 0), place_(n, long - 1, deep - 1); sheet(x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, 'orange', rx=-90, uv=False)


def loose_ones():
    """Eight in one layer on the bare wood, as he put them there: no two in one line, and each a kick away from the edge."""
    r = random.Random(203); x, y, z = SEATS['fruitCart'][:3]
    for k, back in enumerate((0.345, 0.265, 0.390, 0.300, 0.375, 0.235, 0.330, 0.280)):
        with loose('fruit', x - 0.600 + 0.170 * k + r.uniform(-0.015, 0.015), y + TOP_Y, z - back, 2 * FRUIT, FRUIT):
            # The star looks another way on each, the rings of the skin lie level on all, because its light is laid out round the upright line through it.
            with weight(1.3), at(0, 0.97 * FRUIT, 0):
                add(*skin(FRUIT, SKIN, n=14), 'orange', smooth=True, keep=True)
                with at(ry=r.uniform(0, 360)), at(rx=r.uniform(12, 75)): star(1.03 * FRUIT)


# ---- what else he needs --------------------------------------------------------------------------------------------------

def sacking():
    """An old sack slit open: it lies under the heap, goes over the lip and hangs down on the side of the shops."""
    line = [(0.030, 0.0037), (0.445, 0.0037), (0.474, 0.0300), (0.482, 0.0550), (0.505, 0.0540), (0.512, 0.0300), (0.514, -0.0500), (0.514, -0.1100), (0.514, -0.1750)]; m = len(line) - 1
    def shape(u, v):
        z, y = line[round((1 - v) * m)]; hangs = max(0.0, -y) / 0.175; wave = 0.5 + 0.5 * math.sin(u * 10 + 0.6)
        return (-0.330 + (u - 0.5) * (0.760 - 0.020 * hangs) + 0.006 * math.sin(v * 9), TOP_Y + y - 0.045 * hangs * (0.5 + 0.5 * math.sin(u * 6 + 1)), z + 0.013 * hangs * wave)
    with numbered(AIRY), weight(0.8): cloth(shape, 8, m, 'jute', gap=0.0022)


def iron_weight(kilo, x, y, z, turn=0):
    """Six-sided, wider at its foot, with a dimple in its head where the lead went in."""
    wide, narrow, high = {2: (0.089, 0.069, 0.055), 1: (0.071, 0.055, 0.044), 0.5: (0.056, 0.044, 0.035)}[kilo]; k = 1 / math.sqrt(3)
    lathe([(wide * k, 0), (narrow * k, high), (narrow * k * 0.42, high), (0, high - 0.004)], x, y, z, 'metalDark', 6, ry=turn, smooth=False, caps='b')


def balance():
    """The shop balance: a cast body on four feet, a deep pan with the three oranges he weighed last, a plate for the weights."""
    with numbered(SLICK), at(0.550, TOP_Y, 0.240):
        for sx in (-1, 1): [cyl(0.015, 0.014, sx * 0.118, 0, sz * 0.066, 'black', 7, caps='') for sz in (-1, 1)]
        box(0.300, 0.062, 0.180, 0, 0.012, 0, 'greenDark', c=0.012); box(0.240, 0.026, 0.120, 0, 0.072, 0, 'greenDark', c=0.012)
        for x in (-0.072, 0.108): cyl(0.016, 0.022, x, 0.096, 0, 'metal', 9, caps='')
        vessel([(0.060, 0), (0.095, 0.006), (0.112, 0.022), (0.124, 0.050), (0.130, 0.052)], 0.0025, -0.072, 0.1175, 0, 'metal', 21, floor=0.003)
        for x, z in ((-0.118, 0.010), (-0.052, 0.042), (-0.040, -0.040)):
            with at(x, 0.1600, z): add(*skin(0.0385, SKIN), 'orange', smooth=True, keep=True)
        box(0.120, 0.005, 0.120, 0.108, 0.1170, 0, 'metal'); iron_weight(1, 0.108, 0.1220, 0.004, 12)


def paper_bags():
    """Brown bags that he folds in the quiet hours, a string round the pile."""
    r = random.Random(204)
    with numbered(SLICK), at(0.175, TOP_Y, 0.250, ry=-7):
        for k in range(6): box(0.160 * r.uniform(0.95, 1.0), 0.0056, 0.240 * r.uniform(0.96, 1.0), r.uniform(-0.003, 0.003), 0.0060 * k, r.uniform(-0.004, 0.004), 'potato', ry=r.uniform(-2.5, 2.5))
        box(0.166, 0.0025, 0.0025, 0, 0.0359, 0, 'ivory'); box(0.0025, 0.0025, 0.246, 0, 0.0359, 0, 'ivory'); [box(0.0025, 0.0357, 0.0025, 0, 0.0020, s * 0.122, 'ivory') for s in (-1, 1)]


def straw_crate():
    """The crate the fruit came in, with the straw it lay in. It stands between the axles, to one side, so that a cat gets past it."""
    r = random.Random(206); w, d, h = 0.500, 0.340, 0.250; high = 0.064
    with at(0, 0, 0.140), weight(WALL):
        for sx in (-1, 1): [box(0.026, h - 0.006, 0.026, sx * (w / 2 - 0.020), 0, sz * (d / 2 - 0.020), 'wood', skip='tb') for sz in (-1, 1)]
        for k in range(3):
            y = 0.004 + k * (h - high - 0.004) / 2
            for s in (-1, 1): box(w, high, 0.0055, r.uniform(-0.002, 0.002), y, s * (d / 2 - 0.003), 'woodLight', rz=r.uniform(-0.5, 0.5)); box(0.0055, high, d - 0.012, s * (w / 2 - 0.003), y, 0, 'woodLight', rx=r.uniform(-0.5, 0.5))
        rbox(w - 0.050, 0.152, d - 0.050, 0, 0.006, 0, 'potato', r=0.055, seg=1, puff=0.020)
        # The straws on top are flat blades that look up, one body for each colour.
        for col, many in (('cream', 12), ('jute', 12), ('beige', 6)):
            v = []
            for _ in range(many):
                x, z, a, long = r.uniform(-0.18, 0.18), r.uniform(-0.09, 0.09), r.uniform(0, math.pi), r.uniform(0.05, 0.10); dx, dz, y = math.cos(a), math.sin(a) * 0.6, 0.178 + r.uniform(0, 0.012); up = r.uniform(-0.015, 0.035)
                v += [(x + s * long * dx + t * 0.0028 * dz, y + (s + 0.4) * up, z + s * long * dz - t * 0.0028 * dx) for s, t in ((-1, -1), (-1, 1), (1, 1), (1, -1))]
            with numbered(LINE): add(v, [(k + 3, k + 2, k + 1, k) for k in range(0, len(v), 4)], col, keep=True)


def build():
    with weight(THING):
        with part('acrossFruitCart', moves=False), seat('fruitCart'):
            with weight(WALL): running_gear()
            table(); handles(); sacking(); heap(); balance(); paper_bags(); straw_crate()
            with numbered(SLICK): iron_weight(2, 0.360, TOP_Y, 0.075, 8); iron_weight(0.5, 0.446, TOP_Y, 0.062, 40)
        loose_ones()
