# ABOUTME: The tea stall before the closed shop of house D: a painted counter with a top of beaten tin, on it the kettle over its gas ring, a pan of milk and a tray with three glasses of tea, under it the milk can and the spare glasses. Beside it the gas bottle, over it a bare bulb.
# ABOUTME: In the road before it stand its two worn benches. The left metre of the counter stays free: that is where Cassie lands. The glasses stand near the edge, for her paw.
from pieces import *

# The counter, in the frame of its seat: x to the right as one stands in the road before it, z towards the road.
HALF_LONG, HALF_DEEP, TOP_Y = 1.0, 0.275, 0.80
LEG_X, LEG_Z, LEG = 0.95, 0.215, 0.060
SHELF, FRONT_FACE = 0.140, LEG_Z + LEG / 2                              # the top of the lower shelf, and the plane of the legs that the boards are nailed to
TRAY, TRAY_FLOOR = (0.020, 0.070, 0.190), 0.002                         # x, z, radius, and how high its sheet lies over the counter
FIRE, GRATE = (0.680, -0.045), 0.095                                    # the middle of the gas ring, and how high its bars carry the kettle
PAN = (0.335, -0.110)
GLASSES = ((-0.062, 0.155), (0.048, 0.182), (0.118, 0.092))             # on the tray, towards the road
HOSE_END = (0.165, 0.045)                                               # where the hose leaves the tap: to the right of the ring's middle, over the counter
SLAB_UNDER, BULB = 3.61, (1.98, 11.47)                                  # the underside of the balcony over the stall. The bulb's height, and its z: just behind the balcony's edge, which it hangs from


def skin(rows, col, ends=False, smooth=True):
    """The surface from one ring of points to the next, all of them with the same number. ends: the first and the last are shut."""
    n = len(rows[0]); f = [(j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n) for j in range(len(rows) - 1) for k in range(n)]
    if ends: last = (len(rows) - 1) * n; f += [tuple(range(n)), tuple(reversed(range(last, last + n)))]
    add([p for row in rows for p in row], f, col, smooth=smooth)


def post(w, h, d, x, y, z, col, c=0.004, ends=False, **turn):
    """A squared post standing on (x, y, z) with its four long edges cut. Its ends are left open where they stand on something and go into something."""
    X, Z = w / 2, d / 2; line = [(X, c - Z), (X, Z - c), (X - c, Z), (c - X, Z), (-X, Z - c), (-X, c - Z), (c - X, -Z), (X - c, -Z)]
    with at(x, y, z, **turn): skin([[(a, t, b) for a, b in line] for t in (0, h)], col, ends=ends, smooth=False)


def disc(r, y, col, n=12):
    """What fills something round up to this height, seen from above."""
    with at(0, y, 0, rx=-90): flat([(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n)) for k in range(n)], 0, col)


def nail(x, y, z, r=0.005, col='metalDark', **turn): lathe([(r, 0), (0, 0.0022)], x, y, z, col, 7, **turn)


def rubbed(x0, x1, y, high, z, r):
    """Where paint has gone along the lower edge of a board: most in the middle, nothing at both ends."""
    n = 11; a, b = r.uniform(0, 6.3), r.uniform(0, 6.3); up = [high * math.sin(math.pi * k / n) ** 0.6 * (0.72 + 0.18 * math.sin(1.1 * k + a) + 0.10 * math.sin(2.3 * k + b)) for k in range(n + 1)]
    with numbered(THIN): flat([(x0, y), (x1, y)] + [(x0 + (x1 - x0) * k / n, y + up[k]) for k in range(n - 1, 0, -1)], z + 0.0034, 'wood')


# ---- the counter ---------------------------------------------------------------------------------------------------------

def tin_top():
    """Tin sheet beaten over a board: round at the edges, not quite flat, its lower edge not quite straight. Two lengths of it, folded into each other where they meet."""
    r = random.Random(151); low = TOP_Y - 0.034; places = [-HALF_LONG, 0.004 - HALF_LONG, 0.012 - HALF_LONG] + [-0.80 + 0.32 * k for k in range(6)] + [HALF_LONG - 0.012, HALF_LONG - 0.004, HALF_LONG]; rows = []
    for x in places:
        out = abs(x) - (HALF_LONG - 0.012); e = 0.012 - math.sqrt(max(0.012 ** 2 - max(out, 0) ** 2, 0)); d, t = HALF_DEEP - e, TOP_Y - e; bent = r.uniform(-0.0018, 0.0018); dent = r.uniform(-0.0012, 0.0002) if out < 0 else 0
        rows.append([(x, y, z) for y, z in ((low + bent, d - 0.003), (t - 0.011, d), (t - 0.0035, d - 0.0035), (t, d - 0.011), (t + dent, 0), (t, 0.011 - d), (t - 0.0035, 0.0035 - d), (t - 0.011, -d), (low, 0.003 - d))])
    skin(rows, 'zinc', ends=True); box(0.014, 0.0040, 2 * HALF_DEEP - 0.026, 0.275, TOP_Y - 0.0012, 0, 'zinc')
    for x in (-0.93, -0.66, -0.37, -0.12, 0.16, 0.45, 0.71, 0.93): nail(x + r.uniform(-0.02, 0.02), TOP_Y - 0.021 + r.uniform(-0.002, 0.002), HALF_DEEP - 0.0015, 0.006, rx=90)


def counter():
    """Four legs, boards round them, a shelf below. The paint has gone where the feet get wet and where knees and hands rub."""
    r = random.Random(152); tin_top(); under = TOP_Y - 0.035
    for sx in (-1, 1):
        bare = 0.085 + r.uniform(-0.012, 0.012); post(LEG, bare, LEG, sx * LEG_X, 0, LEG_Z, 'wood', 0.005); post(LEG, under - bare, LEG, sx * LEG_X, bare, LEG_Z, 'windowGreen')
        with weight(WALL): [post(0.018, 2 * FRONT_FACE, 0.330, sx * (LEG_X + LEG / 2 + 0.009), under - y, -FRONT_FACE, 'windowGreen', ends=True, rx=90) for y in (0.165, 0.495)]          # both ends are closed, or she would get herself stuck between the bottle and the shelf
        with weight(HIGH): post(LEG, under, LEG, sx * LEG_X, 0, -LEG_Z, 'windowGreen'); box(0.030, 0.050, 2 * LEG_Z + 0.05, sx * (LEG_X - LEG / 2 - 0.015), SHELF - 0.072, 0, 'wood')
    with weight(HIGH): box(2 * (LEG_X - LEG / 2) - 0.004, 0.022, 0.438, 0, SHELF - 0.022, 0, 'wood', c=0.004); [post(0.325, 1.95, 0.029, -0.975, SHELF + 0.1375 + 0.325 * k, -FRONT_FACE - 0.0145, 'woodLight', ends=True, rz=-90) for k in range(2)]          # bare boards, the seller's side has no paint. Flush with the tin: she falls down behind it and must not catch on an edge
    box(2 * HALF_LONG - 0.006, 0.112, 0.020, 0, under - 0.112, FRONT_FACE + 0.010, 'windowGreen', c=0.003); box(2 * HALF_LONG - 0.006, 0.113, 0.016, 0, under - 0.225, FRONT_FACE + 0.008, 'windowGreen', c=0.003)
    rubbed(-0.72, -0.12, under - 0.109, 0.030, FRONT_FACE + 0.020, r); rubbed(0.38, 0.90, under - 0.222, 0.040, FRONT_FACE + 0.016, r)
    for x in (-LEG_X, LEG_X): [nail(x + r.uniform(-0.008, 0.008), under - y, FRONT_FACE + z, rx=90) for y, z in ((0.050, 0.0195), (0.165, 0.0155))]
    # The board hangs from two nails and closes the counter where nothing has to be reached.
    foot, wide, high = 0.180, 1.10, 0.348
    with at(-0.365, foot, FRONT_FACE + 0.011), numbered(SLICK):
        box(wide, high, 0.018, 0, 0, -0.009, 'ivory', c=0.004); word('TEA STALL', high * 0.66, 0, high * 0.17, 0.004, 'boardRed', wide - 0.24); w, h = wide - 0.050, high - 0.050
        for a, b, x, y in ((w, 0.005, 0, 0.025), (w, 0.005, 0, high - 0.025), (0.005, h - 0.005, -w / 2, high / 2), (0.005, h - 0.005, w / 2, high / 2)): sheet(a, b, x, y, 0.0036, 'boardRed', uv=False)
    for s in (-1, 1): x = -0.365 + s * 0.46; tube([(x, under - 0.185, FRONT_FACE + 0.014), (x, under - 0.187, FRONT_FACE + 0.024), (x, foot + high - 0.014, FRONT_FACE + 0.021), (x, foot + high - 0.024, FRONT_FACE + 0.010)], 0.0028, 'metalDark', 5)


def below():
    """What stands on the lower shelf: a chest, a box with the basin of washed glasses, the milk can. No gap between them is as wide as a cat."""
    with at(0, SHELF, 0):
        with weight(HIGH): post(0.74, 0.300, 0.36, -0.515, 0, 0, 'woodDark', 0.006, ends=True); post(0.40, 0.270, 0.150, 0.695, 0, -0.145, 'woodDark', ends=True); post(0.55, 0.150, 0.36, 0.200, 0, 0.045, 'wood', ends=True)
        with numbered(SLICK), at(0.205, 0.150, 0.065):
            vessel([(0.122, 0), (0.146, 0.046), (0.150, 0.053)], 0.004, col='pipe', seg=16)
            for x, z, lean in ((-0.074, 0.010, 3), (0.002, 0.066, -2), (0.077, 0.012, 2), (0.006, -0.050, 0)): lathe([(0.036, 0), (0.0265, 0.095)], x, 0.004, z, 'glass', 16, rz=lean, caps='t')
        with numbered(SLICK), at(0.700, 0, 0.085):          # so near the front that nobody squeezes in before it
            lathe([(0.121, 0), (0.125, 0.012), (0.125, 0.225), (0.112, 0.262), (0.086, 0.284), (0.086, 0.316)], col='metal', seg=16, caps='b'); lathe([(0.099, 0.314), (0.101, 0.327), (0.024, 0.345), (0, 0.357)], col='pipe', seg=16, caps='b')
            tube(bend([(-0.118, 0.250, 0), (-0.116, 0.195, 0.080), (0, 0.160, 0.133), (0.116, 0.195, 0.080), (0.118, 0.250, 0)], 2), 0.0035, 'metalDark', 4)


# ---- the fire and the kettle ----------------------------------------------------------------------------------------------

def gas_ring():
    """A square stand of flat iron, the ring with its small flames in the middle, a pipe with a tap to the right."""
    q = 2 ** 0.5; half = 0.130; y = 0.036
    with numbered(SLICK):
        for sx in (-1, 1):
            for sz in (-1, 1): box(0.024, GRATE - 0.016, 0.005, sx * (half - 0.018), 0, sz * (half - 0.0065), 'black')
        lathe([(half * q, GRATE - 0.036), (half * q, GRATE - 0.014), ((half - 0.006) * q, GRATE - 0.014), ((half - 0.006) * q, GRATE - 0.036), (half * q, GRATE - 0.036)], col='black', seg=4, ry=45, smooth=False)
        for k in range(4):
            with at(ry=90 * k): box(half - 0.034, 0.018, 0.0055, (half + 0.030) / 2 - 0.001, GRATE - 0.018, 0, 'black')
        lathe([(0.046, y), (0.0595, y), (0.0595, y + 0.020), (0.054, y + 0.028), (0.046, y + 0.020)], col='metalDark', seg=12)
        tube([(0.060, y + 0.009, 0), (HOSE_END[0], HOSE_END[1], 0)], 0.0075, 'brass', 8); box(0.022, 0.022, 0.030, 0.146, HOSE_END[1] - 0.012, 0.004, 'brass', c=0.004)
        lathe([(0.012, 0), (0.0125, 0.010), (0, 0.012)], 0.146, HOSE_END[1] - 0.001, 0.0185, 'red', 12, rx=90)
    with numbered(AIRY):
        for k in range(12):
            a = 2 * math.pi * k / 12
            with at(0.060 * math.cos(a), y + 0.022, 0.060 * math.sin(a), ry=-math.degrees(a)), at(rz=-14): lathe([(0.0046, 0), (0.0050, 0.021)], col='blue', seg=5, glow=2); lathe([(0.0050, 0.021), (0, 0.031)], col='glass', seg=5, glow=2)
    lamp('point', 0, y + 0.036, 0.095, 0.35, 0.03)


def kettle():
    """A wide flat bottom, straight sides and a round shoulder; the spout begins low and thick and ends as high as the rim. Black below, where the fire licks. The spout points to +x, and the handle runs in one line with it."""
    n = 20; wide = 0.1125; turns = [2 * math.pi * k / n for k in range(n)]
    def around(radius, high, rough=0.0): return [(radius * math.cos(a), high + rough * (math.sin(2 * a + 0.7) + 0.7 * math.sin(3 * a + high * 90) + 0.5 * math.sin(5 * a)), radius * math.sin(a)) for a in turns]
    black, smoky, grey = around(wide, 0.040, 0.004), around(wide, 0.056, 0.005), around(wide, 0.070, 0.005)
    with numbered(SLICK):
        lathe([(0.106, 0), (wide, 0.008), (wide, 0.024)], col='charcoal', seg=n, caps='b'); skin([around(wide, 0.024), black], 'charcoal'); skin([black, smoky], 'metalDark'); skin([smoky, grey], 'zinc'); skin([grey, *(around(*p) for p in ((wide, 0.102), (0.107, 0.127), (0.092, 0.149), (0.066, 0.163), (0.064, 0.171)))], 'pipe')
        lathe([(0.066, 0.170), (0.0685, 0.176), (0.050, 0.189), (0, 0.197)], col='pipe', seg=20); lathe([(0.006, 0.194), (0.007, 0.204), (0.013, 0.211), (0, 0.221)], col='black', seg=10)
        line = [(0.100, 0.050, 0), (0.122, 0.053, 0), (0.141, 0.061, 0), (0.156, 0.075, 0), (0.166, 0.094, 0), (0.173, 0.115, 0), (0.180, 0.135, 0), (0.189, 0.151, 0), (0.202, 0.162, 0), (0.217, 0.167, 0)]; tube(line, 0, 'pipe', 14, taper=[0.030, 0.026, 0.0225, 0.0195, 0.0172, 0.0155, 0.0142, 0.0133, 0.0127, 0.0125], ends=False)
        with at(0.2150, 0.1678, 0, rz=-87): disc(0.0126, 0, 'black')
        for s in (-1, 1): box(0.005, 0.044, 0.022, s * 0.0885, 0.136, 0, 'pipe'); lathe([(0.0055, 0), (0, 0.004)], s * 0.0945, 0.170, 0, 'metalDark', 8, rz=-90 * s)
        # It has fallen a little to one side, about the line from rivet to rivet.
        with at(0, 0.170, 0, rx=14):
            side = [(0.0925, -0.010), (0.0945, 0.022), (0.0890, 0.058), (0.0680, 0.090), (0.0380, 0.108)]; path = side + [(0, 0.114)] + [(-x, y) for x, y in reversed(side)]; rows = []
            for k, (x, y) in enumerate(path):
                a, b = path[max(k - 1, 0)], path[min(k + 1, len(path) - 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]); u, v = (b[1] - a[1]) / d * 0.0015, (a[0] - b[0]) / d * 0.0015; rows.append([(x + u, y + v, 0.009), (x + u, y + v, -0.009), (x - u, y - v, -0.009), (x - u, y - v, 0.009)])
            skin(rows, 'pipe', ends=True); m = 7; tube([(t, 0.1135 - 2.6 * t * t, 0) for t in [0.10 * k / (m - 1) - 0.05 for k in range(m)]], 0, 'black', 8, taper=[0.0095 if k in (0, m - 1) else 0.0126 if k % 2 else 0.0112 for k in range(m)])
    mark('kettle', 0, 0.10, 0); mark('steam', 0.05, 0.19, 0, high=0.55, wide=0.08, count=24)


# ---- what else stands on the counter ----------------------------------------------------------------------------------------

def milk_pan():
    """A pan of milk with a black handle, and over it the strainer: a ring with a bag of cloth, brown from the tea."""
    with numbered(SLICK):
        lathe([(0.100, 0), (0.112, 0.010), (0.115, 0.108), (0.121, 0.112), (0.1115, 0.108), (0.110, 0.070)], col='metal', seg=18, caps='b'); disc(0.1105, 0.071, 'cream', 18)
        with at(ry=-62, y=0.092): box(0.040, 0.024, 0.006, 0.133, -0.008, 0, 'metalDark'); box(0.150, 0.022, 0.014, 0.212, -0.004, 0, 'black', c=0.004, rz=5)
        with at(ry=-122, y=0.1165):
            tube([(x - 0.066, y, z) for x, y, z in ring(0.046, 16)], 0.003, 'steel', 3, closed=True); lathe([(0.0455, 0), (0.036, -0.027), (0, -0.042)], -0.066, 0, 0, 'chai', 16)
            with at(-0.066, 0, 0): disc(0.0415, -0.010, 'leather')
            box(0.215, 0.0035, 0.015, 0.086, 0.0005, 0, 'steel')


def rusk_jar():
    """A sweet jar with a red lid, two layers of rusks standing in it."""
    n = 24; rows = [[((0.065 - (0.011 if k % 3 == 0 else 0) - inside) * math.cos(2 * math.pi * k / n), y, (0.065 - (0.011 if k % 3 == 0 else 0) - inside) * math.sin(2 * math.pi * k / n)) for k in range(n)] for y, inside in ((0, 0.002), (0.070, 0), (0.076, 0.006), (0.142, 0))]
    skin(rows, 'cork', smooth=False, ends=True); lathe([(0.048, 0.140), (0.067, 0.140), (0.067, 0.162), (0.052, 0.190), (0.049, 0.200)], col='glass', seg=18); lathe([(0.055, 0.196), (0.055, 0.219), (0.050, 0.223), (0, 0.223)], col='boardRed', seg=16, caps='b')


def sugar_tin():
    """An old tin full of sugar, with a spoon in it, which leans no further out than the tin is wide: it lies on both once it has fallen."""
    lathe([(0.050, 0), (0.050, 0.098), (0.052, 0.101), (0.047, 0.102), (0.047, 0.085)], col='steelBlue', seg=16, caps='b'); lathe([(0.0475, 0.086), (0.020, 0.097), (0, 0.099)], col='white', seg=12)
    tube([(-0.006, 0.080, -0.003), (0.020, 0.112, 0.010), (0.041, 0.142, 0.021)], 0, 'steel', 5, taper=[0.0028, 0.0028, 0.0045])


def on_the_counter():
    with at(0, TOP_Y, 0):
        with at(0.415, 0, 0.165, ry=-14): box(0.150, 0.010, 0.105, 0, 0, 0, 'clothBlue', c=0.004); box(0.143, 0.010, 0.098, -0.004, 0.010, -0.002, 'clothBlue', c=0.004, ry=3)          # what everything is wiped with
        with at(TRAY[0], 0, TRAY[1]): lathe([(0.180, 0), (TRAY[2], 0.005), (0.180, TRAY_FLOOR), (0, TRAY_FLOOR)], col='pipe', seg=24, caps='b')
        with at(PAN[0], 0, PAN[1]): milk_pan()
        with at(FIRE[0], 0, FIRE[1]):
            gas_ring()
            with at(0, GRATE, 0, ry=200): kettle()
        # What wet glasses have left beside the tray.
        for x, z, a in ((0.232, 0.196, 0.4), (-0.222, 0.182, 2.9)):
            with numbered(THIN), at(x, 0.0035, z, rx=-90): flat([(q * math.cos(a + w), q * math.sin(a + w)) for q, turn in ((0.036, 1), (0.0325, -1)) for w in [0.46 * k for k in range(12)][::turn]], 0, 'leather')


# ---- gas, light, benches ------------------------------------------------------------------------------------------------------

def gas_bottle():
    """The household bottle: a foot ring that rusts, a welded seam round its middle, a collar round the valve that is open towards the road."""
    lathe([(0.121, 0), (0.123, 0.046)], col='rustDark', seg=22, caps='b'); lathe([(0.116, 0.034), (0.155, 0.100), (0.155, 0.286), (0.1590, 0.291), (0.155, 0.296), (0.155, 0.395), (0.142, 0.442), (0.104, 0.478), (0, 0.500)], col='shutterRust', seg=28)
    with numbered(SLICK):
        rows = [[(q * math.sin(a), y, q * math.cos(a)) for q, y in ((0.0955, 0.474), (0.0955, 0.572), (0.0915, 0.572), (0.0915, 0.474))] for a in [math.radians(-130 + 260 * k / 11) for k in range(12)]]; skin(rows, 'shutterRust', ends=True)
        lathe([(0.013, 0.490), (0.013, 0.530), (0.031, 0.536), (0.031, 0.557), (0.022, 0.566), (0, 0.568)], col='metalDark', seg=12); cyl(0.007, 0.050, 0, 0.545, -0.028, 'brass', 8, rx=-90)


def hose():
    """From the valve up over the end of the counter to the tap of the ring. The frame of the counter."""
    x, z = SEATS['teaStall'][0] - SEATS['stallGas'][0], SEATS['teaStall'][2] - SEATS['stallGas'][2]; fx = FIRE[0] + HOSE_END[0]; fy = TOP_Y + HOSE_END[1]
    with numbered(AIRY): tube(bend([(fx - 0.012, fy, FIRE[1]), (fx + 0.07, fy + 0.002, FIRE[1]), (1.025, 0.815, FIRE[1] + 0.005), (1.060, 0.690, -0.010), (1.106, 0.545, 0.030), (1.190, 0.485, 0.058), (x - 0.012, 0.510, z + 0.150), (x, 0.545, z + 0.072)], 3), 0.0062, 'hose', 6)


def bench(long, lath, mended=False):
    """Two worn planks on two frames of legs that stand out a little, each with a rail below, and a lath right under the planks from one frame to the other, so that a cat walks through from side to side. lath: the side it is on, along z. mended: one leg has broken and a lath holds it."""
    for s, y, l in ((-1, 0.395, long), (1, 0.392, long - 0.010)): box(l, 0.035, 0.146, 0.003 * s, y, s * 0.0755, 'woodLight', c=0.009)
    for sx in (-1, 1):
        x = sx * (long / 2 - 0.170); post(0.042, 0.262, 0.062, x, 0.365, -0.131, 'wood', ends=True, rx=90); post(0.024, 0.244, 0.050, x, 0.200, -0.122, 'wood', rx=90)
        for sz in (-1, 1):
            with at(x, 0, sz * 0.136, rx=-5 * sz):
                if not (mended and sx > 0 and sz != lath): post(0.050, 0.399, 0.045, 0, 0, 0, 'wood', 0.005); continue
                post(0.050, 0.236, 0.045, 0, 0.163, 0, 'wood', 0.005, ends=True); post(0.050, 0.160, 0.045, 0.004, 0, 0, 'planksWarm', 0.005, ends=True)
                with at(0.001, 0.170, sz * 0.0225, rz=5): box(0.034, 0.215, 0.012, 0, -0.112, sz * 0.006, 'woodLight', c=0.003); [nail(0.004 * k, y, sz * 0.0118, col='rust', rx=90 * sz) for k, y in ((-1, -0.080), (1, -0.035), (-1, 0.045), (1, 0.082))]
    post(0.040, long - 0.380, 0.022, 0.190 - long / 2, 0.373, lath * 0.085, 'wood', rz=-90)


def sugar_heap():
    """What runs out of the sugar tin when it falls: a small steep heap, longer along x than across and never quite round, with grains thrown about it, the more the nearer. The page keeps it hidden until then.
    Its facets are smaller than a dot of the light, so all of them get the same light and their shades are colours: bright on the side towards the tin, darker on the other, and a little darker where it runs out thin."""
    r = random.Random(77); n, rings = 26, ((0.020, 0.0405), (0.043, 0.0315), (0.064, 0.0200), (0.082, 0.0095), (0.097, 0.0028), (0.110, 0.0002)); wave = [1 + 0.13 * math.sin(2 * a + 0.6) + 0.08 * math.sin(3 * a + 2.1) for a in [2 * math.pi * k / n for k in range(n)]]
    v = [(0.003, 0.043, 0.002)]
    for j, (q, y) in enumerate(rings):
        for k in range(n): a, far = 2 * math.pi * (k + 0.5 * (j % 2)) / n, q * (1 + (wave[k] - 1) * (0.4 + 0.12 * j) + r.uniform(-0.045, 0.045)); v.append((1.20 * far * math.cos(a), max(0.0002, y + r.uniform(-1, 1) * (0.0007, 0.0020, 0.0022, 0.0020, 0.0010, 0)[j]), 0.92 * far * math.sin(a)))
    f = [(0, 1 + (k + 1) % n, 1 + k) for k in range(n)]
    for j in range(len(rings) - 1):          # each ring lies half a step round from the one before it
        for k in range(n):
            a, b, c, d = 1 + j * n + k, 1 + j * n + (k + 1) % n, 1 + (j + 1) * n + k, 1 + (j + 1) * n + (k + 1) % n; f += [(a, b, c), (b, d, c)] if j % 2 == 0 else [(a, b, d), (a, d, c)]
    first = len(FACES); add(v, f, 'white', keep=True)
    for _ in range(110): a, q, size = r.uniform(0, 2 * math.pi), 0.100 + 0.115 * r.random() ** 2.2, r.uniform(0.0014, 0.0042); box(size, size * 0.7, size, 1.20 * q * math.cos(a), 0, 0.95 * q * math.sin(a), 'white', ry=r.uniform(0, 90), skip='b')
    lit = Vector((-0.70, 0.45, 0.55)).normalized()
    for face, corners in zip(FACES[first:], f):
        a, b, c = (Vector(v[k]) for k in corners); n = (b - a).cross(c - a).normalized(); n = n if n.y > 0 else -n
        bright = 0.25 * (1 + n.y) / 2 + 0.75 * max(0, n.dot(lit)) - 0.16 * max(0, 1 - (a.y + b.y + c.y) / 0.012) + r.uniform(-0.07, 0.07)
        face['col'] = PALETTE[next((shade for shade, least in (('paper', 0.80), ('white', 0.62), ('marble', 0.46), ('steel', 0.32)) if bright > least), 'pipe')]


def build():
    with weight(THING):
        with part('acrossTeaStall', moves=False):
            with seat('teaStall'): counter(); below(); on_the_counter()
            with seat('stallGas'): gas_bottle()
            with seat('teaStall'): hose()
            # Its cord goes up to the balcony and along under that to the wall.
            bx, (by, bz) = SEATS['teaStall'][0], BULB; bare_bulb(bx, by, bz, SLAB_UNDER - 0.0045 - by, 14)
            with weight(HIGH), numbered(AIRY): tube([(bx, SLAB_UNDER - 0.0045, bz - 0.003), (bx, SLAB_UNDER - 0.0045, FRONTS + 0.004)], 0.0045, 'black', 5)
        x, y, z = SEATS['teaStall'][:3]
        for gx, gz in GLASSES:
            with loose('glass', x - gx, y + TOP_Y + TRAY_FLOOR, z - gz, 0.095, 0.036): tea_glass()
        with loose('jar', x - 0.080, y + TOP_Y, z + 0.196, 0.223, 0.067, ry=180): rusk_jar()
        with loose('sugar', x + 0.068, y + TOP_Y, z + 0.208, 0.142, 0.052, ry=180): sugar_tin()
        with part('spillSugar', x + 0.068, y, z + 0.385): sugar_heap()          # where it lies as a rule, behind the counter
        PARTS['spillSugar']['like'] = next(name for name in PARTS if '_sugar_' in name), PALETTE['white']          # and lit like the sugar in the tin, so that the two are one white
        with part('acrossTeaBenches', moves=False):
            with seat('benchLong'): bench(SEATS['benchLong'][4], 1, mended=True)
            with seat('benchShort'): bench(SEATS['benchShort'][4], -1)
