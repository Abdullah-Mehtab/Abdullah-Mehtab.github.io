# ABOUTME: Where one sits in the yard in the evening: the string bed with its open cords under a bulb that hangs from the mango, the cane stool with a glass of tea, the line with five pieces of washing on its bamboo prop, the flower pots along the far wall.
# ABOUTME: With it the pot under the meters in the side yard, the string of bulbs and the lantern there, and the red ball. The cloths move by themselves (cloth.js), so each is a part of its own that hangs from the rope.
from pieces import *

# ---- the bed's own measures, x along it with the pillow at +x -----------------------------------------------------------------
POST = (0.925, 0.425)                                   # where its four legs stand
SIDE_RAIL, END_RAIL, ROUND = 0.398, 0.430, 0.027        # how high the rails lie, those at the ends higher so that their tenons miss each other in the leg, and how thick they are (half)
LIES = 0.417                                            # how high the middle of the web lies, where she sleeps
WEB = (-0.44, POST[0])                                  # from where to where the bed is woven. The rest are open cords, by which it is pulled tight again

# ---- the washing line -------------------------------------------------------------------------------------------------------
LINE = 9.75                                             # it runs straight across the yard at this x
TIED, PROP, POLE = (1.85, BACKWALL - 0.025), (1.80, -13.20), (1.85, -16.96)          # height and z of its two ends and of the bamboo that holds it up between them
SINKS, ROPE = 0.10, 0.005                               # how deep each half hangs through, and how thick the rope is (half)

# The piece of the mango's limb over the bed that the bulb's wire is wound round, as mango.py draws it (OVER_BED): where its middle begins and ends, and how thick it is there (half).
LIMB = (Vector((6.022, 3.329, -12.878)), Vector((6.400, 3.500, -13.000)), 0.077)


# ---- small helps -----------------------------------------------------------------------------------------------------------

def skin(rings, col, caps=''):
    """A body through several outlines with the same number of corners, one behind the other. caps: which ends are shut, the first (a) or the last (b)."""
    n = len(rings[0]); f = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(len(rings) - 1) for k in range(n)]
    if 'a' in caps: f.append(tuple(reversed(range(n))))
    if 'b' in caps: f.append(tuple((len(rings) - 1) * n + k for k in range(n)))
    add([tuple(p) for ring_ in rings for p in ring_], f, col, smooth=True)


def turns(lines, wide, high, col):
    """Cord that lies tight round something: a low ridge along each line, its two edges on what is under it. lines: lists of a point and which way is out there. All of them are one body."""
    v, f = [], []
    for line in lines:
        first = len(v)
        for i, (p, out) in enumerate(line):
            ahead = (line[min(i + 1, len(line) - 1)][0] - line[max(i - 1, 0)][0]).normalized(); side = ahead.cross(out).normalized() * (wide / 2); v += [p + side, p + out * high, p - side]
        for i in range(len(line) - 1): a = first + 3 * i; f += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    a, b, c = (v[k] for k in f[0][:3])
    if (b - a).cross(c - a).dot(lines[0][0][1]) < 0: f = [tuple(reversed(q)) for q in f]
    add([tuple(p) for p in v], f, col, smooth=True, keep=True)


def leaflets(leaves, col):
    """Small leaves and petals, each a flat lozenge seen from both sides. leaves: where one begins, which way it goes, which way its face looks, how long and how wide it is."""
    v, f = [], []
    for p, way, up, long, wide in leaves:
        way = way.normalized(); side = way.cross(up).normalized() * (wide / 2); n = side.cross(way).normalized(); k = len(v); c = (p, p + way * long * 0.45 + side, p + way * long - n * long * 0.12, p + way * long * 0.45 - side)
        v += [tuple(q + n * 0.0016) for q in c] + [tuple(q - n * 0.0016) for q in c]; f += [(k, k + 1, k + 2, k + 3), (k + 7, k + 6, k + 5, k + 4)]
    with numbered(AIRY): add(v, f, col, keep=True)


def soft_step(t):
    t = min(max(t, 0.0), 1.0); return t * t * (3 - 2 * t)


# ---- the string bed --------------------------------------------------------------------------------------------------------

def leg(x, z, r):
    """A leg turned out of one stout piece: a square foot, a waist with a bead, a square head that both rails go into, and a low cap. On the head one sees the ends of the two tenons."""
    with at(x, 0, z, ry=r.uniform(-2.5, 2.5)):
        box(0.080, 0.152, 0.080, 0, 0, 0, 'wood', c=0.010); lathe([(0.037, 0.150), (0.0425, 0.169), (0.039, 0.190), (0.0275, 0.209), (0.034, 0.224), (0.042, 0.243), (0.040, 0.264), (0.032, 0.288)], col='wood', seg=12)
        box(0.086, 0.195, 0.086, 0, 0.285, 0, 'wood', c=0.010); lathe([(0.039, 0.479), (0.034, 0.498), (0, 0.505)], col='woodDark', seg=12)
        box(0.010, 0.022, 0.022, math.copysign(0.0430, x), SIDE_RAIL - 0.011, 0, 'woodDark', skip='l' if x > 0 else 'r'); box(0.022, 0.022, 0.010, 0, END_RAIL - 0.011, math.copysign(0.0430, z), 'woodDark', skip='k' if z > 0 else 'f')


def web_height(x, z):
    """The web hangs through: level in the middle, up to the rails at its sides and at the head."""
    return LIES + 0.011 * soft_step((abs(z) / POST[1] - 0.42) / 0.58) + 0.042 * soft_step((x - 0.36) / (POST[0] - 0.36)) ** 1.5


def web():
    """Woven string in two washed out colours, laid as two diamonds one behind the other. It is thin: from below one sees its other side."""
    half = 5; nx, nz = 4 * half, 2 * half; (x0, x1), h = WEB, POST[1]; v = [(x, web_height(x, z), z) for j in range(nz + 1) for i in range(nx + 1) for x, z in ((x0 + (x1 - x0) * i / nx, h - 2 * h * j / nz),)]; blue, pale = [], []
    steps = lambda i, j: min(abs(i - half), abs(i - 3 * half)) + abs(j - half)          # from the middle of the nearest diamond
    for j in range(nz):
        for i in range(nx):
            # Every field is cut from corner to corner along such a step, so that the bands run slanting and straight.
            k = j * (nx + 1) + i; corner = (k, k + 1, k + nx + 2, k + nx + 1); far = (steps(i, j), steps(i + 1, j), steps(i + 1, j + 1), steps(i, j + 1))
            for t in ((0, 1, 2), (0, 2, 3)) if far[0] == far[2] else ((1, 2, 3), (1, 3, 0)): (blue if min(far[q] for q in t) % 3 == 1 else pale).append(tuple(corner[q] for q in t))
    for col, f in (('cloth', pale), ('doorBlue', blue)): add(v, f, col, smooth=True, keep=True)
    nx, nz = 9, 3; v = [(x, web_height(x, z) - 0.009, z) for j in range(nz + 1) for i in range(nx + 1) for x, z in ((x0 + (x1 - x0) * i / nx, h - 2 * h * j / nz),)]; add(v, [(k, k + nx + 1, k + nx + 2, k + 1) for j in range(nz) for i in range(nx) for k in (j * (nx + 1) + i,)], 'cloth', smooth=True, keep=True)


def round_rail(x, y, z, along, slant, first=-15, last=180, n=3):
    """The way of a cord round a rail, from the top of the web outside down and in again under it. along: 'x' for a rail at the side, 'z' for one at the end."""
    out = []
    for k in range(n + 1):
        a = math.radians(first + (last - first) * k / n); s = math.copysign(1, z if along == 'x' else x); way = Vector((0, math.cos(a), s * math.sin(a))) if along == 'x' else Vector((s * math.sin(a), math.cos(a), 0)); shift = slant * (k / n - 0.4); out.append((Vector((x, y, z)) + way * (ROUND + 0.0015) + (Vector((shift, 0, 0)) if along == 'x' else Vector((0, 0, shift))), way))
    return out


def lashing():
    """The string where it goes round the rails, with bare wood between, close together at the head."""
    lines = [round_rail(-0.35 + 1.17 * k / 10, SIDE_RAIL, s * POST[1], 'x', 0.026) for s in (-1, 1) for k in range(11)] + [round_rail(POST[0], END_RAIL, -0.340 + 0.68 * k / 12, 'z', 0.020) for k in range(13)]
    turns([l for i, l in enumerate(lines) if i % 5 != 2], 0.031, 0.0065, 'cloth'); turns([l for i, l in enumerate(lines) if i % 5 == 2], 0.031, 0.0065, 'doorBlue')


def open_cords(r):
    """The foot end: a rope across, and from it one bare cord to the end rail and back, again and again. With them the web is pulled tight, and the rope that does it hangs down over the rail to the ground."""
    x0, x1, z1 = WEB[0], -POST[0], POST[1]; top = END_RAIL + ROUND + 0.003; low = LIES + 0.004
    tube([(x0, SIDE_RAIL + ROUND + 0.007, -z1), (x0, low + 0.004, -z1 * 0.62), (x0, low + 0.001, 0), (x0, low + 0.004, z1 * 0.62), (x0, SIDE_RAIL + ROUND + 0.007, z1)], 0.009, 'rope', 7, ends=False)
    turns([round_rail(x0 + d, SIDE_RAIL, s * z1, 'x', 0.006, -30, 330, 6) for s in (-1, 1) for d in (-0.013, 0.003)], 0.018, 0.013, 'rope')
    for k in range(17):
        # One long cord goes to and fro: two lengths of it meet at the rail, and on the web's side each is tied beside its neighbour.
        z = -0.336 + 0.042 * k; pair = -0.315 + 0.084 * (k // 2) + (0.0065 if k % 2 else -0.0065); tube([(x0, low, z + r.uniform(-0.004, 0.004)), (x1, top + 0.0005, pair)], 0.0034, 'rope', 3, ends=False)
    turns([round_rail(x1, END_RAIL, -0.315 + 0.084 * k, 'z', 0.0, 0, 170, 3) for k in range(9)], 0.021, 0.0065, 'rope')
    a, b = (-0.645, SIDE_RAIL + ROUND + 0.006, z1), (-0.880, top + 0.008, -0.365); turns([round_rail(a[0] + d, SIDE_RAIL, z1, 'x', 0.012, -30, 330, 6) for d in (-0.011, 0.004)], 0.014, 0.0095, 'rope')
    with numbered(AIRY):
        tube([a, (-0.735, top - 0.006, 0.12), b, (-0.905, top - 0.002, -0.385)], 0.0050, 'rope', 5, ends=False)
        tube(bend([(-0.640, SIDE_RAIL - 0.010, z1 + ROUND + 0.006), (-0.636, 0.300, z1 + ROUND + 0.010), (-0.650, 0.120, z1 + ROUND + 0.016), (-0.632, 0.012, z1 + ROUND + 0.034), (-0.560, 0.006, z1 + 0.110)], 2), 0.0050, 'rope', 4); ball(0.013, -0.552, 0.0125, z1 + 0.112, 'rope', 6, 3, squash=(1.3, 0.95, 1))


def blanket(x, y):
    """A red blanket with a pale stripe near each end, folded in three. Its layers do not lie quite over one another."""
    line = [(0.116, 0), (0.128, 0.012), (0.119, 0.024), (0.124, 0.036), (0.114, 0.048), (0.126, 0.061), (0.108, 0.073), (0, 0.076), (-0.110, 0.073), (-0.121, 0.061), (-0.113, 0.048), (-0.129, 0.036), (-0.118, 0.024), (-0.127, 0.012), (-0.115, 0)]
    ring_ = lambda z, k=1.0: [(x + px * k + 0.05 * z, y + 0.038 + (py - 0.038) * k, z) for px, py in reversed(line)]; ends = ((-0.31, 0.90), (-0.300, 1.0), (-0.255, 1.0)); stripe = (-0.255, -0.205)
    for s in (-1, 1): skin([ring_(-s * z, k) for z, k in ends][::s], 'clothRed', 'a' if s > 0 else 'b'); skin([ring_(-s * z) for z in stripe][::s], 'clothCream')
    skin([ring_(z) for z in (-stripe[1], stripe[1])][::-1], 'clothRed')


def pillow(x, y):
    """A hard bolster of a pillow, full in the middle and drawn in at both ends."""
    n = 12; edge = lambda c, k: math.copysign(abs(c) ** k, c)
    with at(x, y, 0, rz=6.0): skin([[(0.165 * k * edge(math.cos(a), 0.75), 0.043 + 0.043 * k ** 0.6 * edge(math.sin(a), 0.8), z) for a in [2 * math.pi * i / n for i in range(n)]] for z, k in ((-0.302, 0.72), (-0.288, 0.90), (-0.17, 1.0), (0.17, 1.0), (0.288, 0.90), (0.302, 0.72))], 'clothBlue', 'ab')


def charpai():
    """The bed itself, on its four legs. Nothing lies over the posts, and the rails go into them."""
    r = random.Random(1201)
    for x in (-POST[0], POST[0]):
        for z in (-POST[1], POST[1]): leg(x, z, r)
        cyl(ROUND, 2 * POST[1], x, END_RAIL, -POST[1], 'wood', 12, rx=90, caps='')
    for z in (-POST[1], POST[1]): cyl(ROUND, 2 * POST[0], -POST[0], SIDE_RAIL, z, 'wood', 12, rz=-90, caps='')
    web(); lashing(); open_cords(r); blanket(-0.43, LIES + 0.0005); pillow(0.655, LIES + 0.020); nap(LIES, 0.2)


# ---- the cane stool --------------------------------------------------------------------------------------------------------

ROLL, FOOT_ROLL, RIM_ROLL = 0.178, (0.022, 0.022), (0.021, 0.399)          # how far from the middle its two rolls run; how thick each is (half) and how high its middle lies
CANES, LEANS, HELD = 24, math.radians(62), (0.030, 0.390, 0.170)         # so many canes to each side, so far round each gets on its way up, and between which heights, how far from the middle


def waist(y):
    """How far from the middle the straight canes run at this height. The waist comes of itself, because they cross."""
    t = 2 * (y - HELD[0]) / (HELD[1] - HELD[0]) - 1; return HELD[2] * math.hypot(math.cos(LEANS / 2), math.sin(LEANS / 2) * t)


def on_roll(a, b, roll):
    """A point on a closed roll: a round the stool, b round the roll (0 out, 90 up, in degrees)."""
    thick, y = roll; b = math.radians(b); far = ROLL + thick * math.cos(b); return Vector((far * math.cos(a), y + thick * math.sin(b), far * math.sin(a)))


def moorha():
    """The stool of every Punjabi yard: two layers of straight canes that cross between two rolls, a band of red cloth round their waist, a seat of woven string. She can knock it over, and then one looks into it from below."""
    lathe([(ROLL + FOOT_ROLL[0] * math.cos(math.radians(b)), FOOT_ROLL[1] + FOOT_ROLL[0] * math.sin(math.radians(b))) for b in (-110, -40, 15, 70, 130, 190, 250)], col='rubber', seg=24)
    ties = []
    for k in range(12): a = 2 * math.pi * (k + 0.5) / 12; ties.append([(on_roll(a, b, FOOT_ROLL), Vector((math.cos(a) * math.cos(math.radians(b)), math.sin(math.radians(b)), math.sin(a) * math.cos(math.radians(b))))) for b in (90, 40, -10, -60)])
    turns(ties, 0.013, 0.004, 'rope'); low, high, far = HELD
    for way, inner, col in ((1, 0.0, 'bamboo'), (-1, 0.006, 'woodLight')):
        for k in range(CANES): a = 2 * math.pi * (k + (0.5 if inner else 0)) / CANES; b = a + way * LEANS; q = far - inner; tube([(q * math.cos(a), low, q * math.sin(a)), (q * math.cos(b), high, q * math.sin(b))], 0.0044, col, 3, ends=False)
    tube(ring(waist(0.346) + 0.0052, 22, 0.346), 0.0026, 'rope', 3, closed=True)
    w = waist(0.21) + 0.0035; lathe([(w - 0.001, 0.186), (w + 0.005, 0.194), (w + 0.005, 0.226), (w - 0.001, 0.234), (w - 0.001, 0.186)], col='clothRed', seg=22)
    with at(ry=-62), at(0, 0.209, w + 0.008): ball(0.016, 0, 0, 0, 'clothRed', 7, 4, squash=(1.1, 0.95, 0.75)); [box(0.022, 0.075, 0.004, s * 0.012, -0.078, 0.003 + 0.0026 * s, 'clothRed', rz=s * 11) for s in (-1, 1)]
    # The rim is wound slantwise with string, two pale turns and a dark one.
    n, arc = 30, (130, 72, 15, -42, -100, -165, -230); dark, pale = [], []; v = [tuple(on_roll(2 * math.pi * (k + 0.55 * i) / n, b, RIM_ROLL)) for i, b in enumerate(arc) for k in range(n)]
    for k in range(n): (dark if k % 3 == 0 else pale).extend((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(arc) - 1))
    for col, f in (('clothCream', pale), ('leather', dark)): add(v, f, col, smooth=True, keep=True)
    seat_of_string(); under = 22; add([(0, 0.405, 0)] + [tuple(p) for p in ring(0.170, under, 0.390)], [(0, 1 + k, 1 + (k + 1) % under) for k in range(under)], 'jute', smooth=True, keep=True)


def seat_of_string():
    """The seat: a tight web level with the rim, its middle exactly as high as the glass on it stands. Two colours, in six points round the middle."""
    n, high = 24, 0.42; rows = ((0.034, high), (0.066, high), (0.098, high), (0.126, high), (0.166, high - 0.007)); v = [(0, high, 0)] + [(q * math.cos(2 * math.pi * k / n), y, q * math.sin(2 * math.pi * k / n)) for q, y in rows for k in range(n)]; one, two = [], []
    for k in range(n):
        m = (k + 1) % n; one.append((0, 1 + m, 1 + k))
        for i in range(len(rows) - 1):
            a, b, c, d = 1 + i * n + k, 1 + i * n + m, 1 + (i + 1) * n + m, 1 + (i + 1) * n + k; far = [i + abs((q % n) % 4 - 2) for q in (k, k + 1)] + [i + 1 + abs((q % n) % 4 - 2) for q in (k + 1, k)]
            for t in ((0, 1, 2), (0, 2, 3)) if far[0] == far[2] else ((1, 2, 3), (1, 3, 0)): (one if min(far[q] for q in t) % 3 else two).append(tuple([(a, b, c, d)[q] for q in t]))
    add(v, one, 'clothCream', smooth=True, keep=True); add(v, two, 'copper', smooth=True, keep=True)


# ---- the bulb over the bed ------------------------------------------------------------------------------------------------

def bulb_from_the_mango():
    """A bulb that somebody has hung into the tree: its wire comes out of the lit window upstairs, over a hook in the wall, across to the limb, twice round it, and down."""
    x, y, z = SEATS['yardBulb'][:3]; begins, ends, thick = LIMB; ahead = (ends - begins).normalized(); side = ahead.cross(Vector((0, 1, 0))).normalized(); up = side.cross(ahead)
    # It leaves the limb where its lowest side is over the bulb.
    r, step = thick * 1.03 + 0.0045, 0.022; leaves = begins + ahead * ((x + up.x * r - begins.x) / ahead.x); round_ = [leaves + ahead * step * (k / 6 - 2.5) + (side * math.cos(a) + up * math.sin(a)) * r for k in range(16) for a in (math.pi / 2 + math.pi * k / 3,)]
    with numbered(AIRY), weight(HIGH):
        hook = Vector((4.40, 5.62, BACKWALL - 0.050)); tube(sag(tuple(hook), tuple(round_[0]), 0.34, 7), 0.0045, 'black', 3, ends=False); tube([tuple(p) for p in round_], 0.0045, 'black', 3)
    with numbered(SLICK), weight(HIGH), at(hook.x, hook.y, BACKWALL, ry=180):
        cyl(0.018, 0.020, 0, 0, 0, 'rust', 10, rx=90, caps='t'); tube([(0, 0, 0.015), (0, -0.003, 0.048), (0, 0.010, 0.062), (0, 0.030, 0.060)], 0.004, 'rust', 4)
    with numbered(AIRY), weight(HIGH), at(hook.x, hook.y, BACKWALL, ry=180): tube(bend([(0, 0, 0.050), (0.030, -0.060, 0.028), (0.070, -0.125, 0.024), (0.100, -0.145, -0.020), (0.105, -0.147, -0.075)], 2), 0.0045, 'black', 3, ends=False)
    with seat('yardBulb'), at(0, 0, round_[-1].z - z): bare_bulb(0, 0, 0, round_[-1].y - y, 28, shade='greenDark')


# ---- the washing line -----------------------------------------------------------------------------------------------------

def rope_at(z):
    """How high the rope hangs at this place."""
    (y0, z0), (y1, z1) = (TIED, PROP) if z > PROP[1] else (PROP, POLE); t = (z - z0) / (z1 - z0); return y0 + (y1 - y0) * t - 4 * SINKS * t * (1 - t)


def line_and_what_holds_it():
    """The rope with a knot at each end, the ring in the house's wall, the bamboo prop and the post."""
    r = random.Random(1202)
    with numbered(AIRY):
        for a, b in ((TIED, PROP), (PROP, POLE)): tube([(LINE, rope_at(z), z) for z in [a[1] + (b[1] - a[1]) * k / 9 for k in range(10)]], ROPE, 'rope', 3, ends=False)
        for (y, z), s in ((TIED, -1), (POLE, 1)): ball(0.013, LINE, y - 0.001, z + s * 0.030, 'rope', 6, 4, squash=(1, 0.95, 1.4)); tube([(LINE, y - 0.004, z + s * 0.032), (LINE + 0.016, y - 0.050, z + s * 0.044), (LINE + 0.018, y - 0.150, z + s * 0.042)], 0.0045, 'rope', 4)
    with numbered(SLICK), at(LINE, TIED[0], BACKWALL, ry=180): cyl(0.024, 0.006, 0, 0, 0, 'rust', 12, rx=90, caps='t'); tube([(0, 0.017 * math.cos(a), 0.022 + 0.017 * math.sin(a)) for a in [2 * math.pi * k / 8 for k in range(8)]], 0.004, 'rust', 4, closed=True)
    # The iron pipe before the far wall, in a lump of cement, with a hook welded on.
    y, z = POLE
    with numbered(SLICK), at(LINE, 0, z): cyl(0.024, 1.93, 0, 0.01, 0, 'rustDark', 12, caps=''); lathe([(0.0285, 1.930), (0.0285, 1.950), (0, 1.957)], col='rustDark', seg=12); tube([(0, y + 0.020, 0.018), (0, y - 0.004, 0.030), (0, y - 0.008, 0.046), (0, y + 0.018, 0.050)], 0.004, 'rustDark', 4)
    lathe([(0.098, 0), (0.088, 0.022), (0.030, 0.036)], LINE, 0, z, 'cement', 16)
    # The bamboo leans towards the arch. Where it ends its last length is split in two, and the rope lies between.
    y, z = PROP; lean = 0.11; long = math.hypot(y, lean); prong = 0.085
    with numbered(SLICK), at(LINE + lean, 0, z, rz=math.degrees(math.atan2(lean, y))):
        body, knots = [(0.0190, 0)], [0.17 + 0.345 * k + r.uniform(-0.02, 0.02) for k in range(5)]
        for k in knots: body += [(0.0180, k - 0.009), (0.0199, k)]
        lathe([*body, (0.0165, long - prong + 0.02), (0, long - prong + 0.024)], col='bamboo', seg=8)
        for s in (-1, 1): tube([(s * 0.008, long - prong - 0.01, 0), (s * 0.012, long - prong + 0.03, 0), (s * 0.024, long + 0.030, 0)], 0.008, 'bamboo', 5, taper=[0.009, 0.009, 0.006])
        lathe([(0.0165, -0.010), (0.0199, -0.006), (0.0199, 0.006), (0.0165, 0.010)], 0, long - prong - 0.012, 0, 'rope', 9)          # tied, or it would split further


def pegs(z, places, apart=0.0150):
    """Wooden pegs over the rope. places: how far beside the cloth's middle, and how each leans. Two halves that hold below and stand open above."""
    for x, lean in places:
        with at(x, rope_at(z - x) - rope_at(z), 0, rz=lean):
            for s in (-1, 1): box(0.010, 0.072, 0.0058, 0, -0.040, s * (apart + 0.0045), 'woodLight', rx=s * 4, skip='k' if s > 0 else 'f')


def washed(name, z, draw):
    """The part of one cloth. Inside it x runs along the line, and the yard's arch is on its +z side."""
    with part(name, LINE, rope_at(z), z, ry=90), numbered(AIRY), weight(0.72): draw()


def along_the_rope(z):
    return lambda x: rope_at(z - x) - rope_at(z)


def thrown_over(z, wide, front, back, rows, lifts, folds, seed, col, nx, stripes, bunched=0.0):
    """A cloth thrown over the rope. front, back: how far each half hangs down; rows: into how many steps each is divided; lifts: how much higher one end of the hem is than the other, in front and behind; folds: how deep they are at the hem, few and long,
    because wet cloth is heavy. stripes: woven into it near both hems, a distance from the hem, a width and a colour each. bunched: how much narrower it lies on the rope than it hangs at the hem; its folds then begin right under the rope. Gives the function that says where its threads run."""
    r = random.Random(seed); level = along_the_rope(z); R = 0.0125; line, cols = [], []; waves = [(r.uniform(2.0, 2.4), r.uniform(0, 6.3), r.uniform(0, 6.3), r.uniform(-0.9, 0.9)) for _ in range(2)]
    for which, long, n in ((0, front, rows[0]), (1, back, rows[1])):
        cuts = {long * k / n for k in range(1, n + 1)}
        for up, high, _ in stripes: cuts = {c for c in cuts if c == long or abs(c - long + up + high / 2) > high / 2 + 0.06} | {long - up, long - up - high}
        half = [(which, d, next((c for up, high, c in stripes if long - up - high + 1e-4 < d < long - up + 1e-4), col)) for d in sorted(cuts)]; line += [(w, d) for w, d, _ in reversed(half)] + [(2, 45), (2, 135)] if which == 0 else [(w, d) for w, d, _ in half]; cols += [c for *_, c in reversed(half)] + [col] if which == 0 else [c for *_, c in half]

    def place_(u, i):
        which, d = line[i]; x = (u - 0.5) * wide * (1 - bunched)
        if which == 2: a = math.radians(d); return (x, level(x) + R * math.sin(a), R * math.cos(a))
        far = d / (front, back)[which]; many, a, b, lean = waves[which]; deep = (0.5 + 0.5 * math.sin(6.283 * many * u + a + lean * far)) * (0.62 + 0.38 * math.sin(4.4 * u + b)); lift = lifts[which]; hem = (lift * (u if lift > 0 else u - 1) + folds * 0.40 * deep + 0.010 * math.sin(5 * u + seed)) * far
        x = (u - 0.5) * wide * (1 - (bunched * (1 - far) ** 1.6 or 0.05 * far)) + 0.014 * far * math.sin(4 * far + seed); return (x, level(x) - d + hem, (R + 0.012 * far + folds * deep * far ** (0.35 if bunched else 0.6)) * (1 if which == 0 else -1))
    i = 0
    while i < len(line) - 1:
        n = 1
        while i + n < len(line) - 1 and cols[i + n] == cols[i]: n += 1
        cloth(lambda u, v, i=i, n=n: place_(u, i + round(v * n)), nx, n, cols[i]); i += n
    return place_


def bed_sheet(z):
    """A bed sheet, folded once and thrown over: its inner layer shows two fingers' breadth under the outer one, and a corner hangs lower."""
    long = rope_at(z) - 0.318; outer = thrown_over(z, 0.90, long - 0.030, 0.93, (4, 2), (0.13, -0.17), 0.095, 31, 'clothCream', 8, ((0.09, 0.03, 'clothRed'),))
    cloth(lambda u, v: (lambda p: (p[0] * 0.985 + 0.004, p[1] - 0.034 + 0.054 * v, p[2] - 0.012))(outer(u, 0)), 8, 1, 'clothCream'); pegs(z, ((-0.33, -4), (0.29, 6)))


def shawl(z):
    """A long plain shawl with a pale border at both its ends. It is thin, so its folds are deeper."""
    thrown_over(z, 1.00, rope_at(z) - 0.279, 1.07, (4, 3), (-0.085, 0.11), 0.105, 32, 'clothBlue', 8, ((0.0, 0.05, 'ivory'),), 0.17); pegs(z, ((-0.33, 5), (0.29, -3)))


def towel(z):
    """A towel with a blue stripe at each end."""
    thrown_over(z, 0.70, rope_at(z) - 0.858, 0.49, (2, 2), (0.060, -0.05), 0.065, 33, 'cloth', 6, ((0.07, 0.06, 'clothBlue'),)); pegs(z, ((-0.27, 3), (0.26, -5)))


def trousers(z):
    """A shalwar: one piece as wide as a sheet, drawn together on its cord into many small folds, its crotch far down. Only below that it has two legs, and they run into a stiff cuff. One of them has turned a little on the line."""
    level = along_the_rope(z); low = rope_at(z) - 0.65; k = low / 1.085; places = [(j / 10, 1) for j in range(10)] + [(1, 0)] + [(j / 10, -1) for j in range(9, -1, -1)]; n = len(places)
    # From the waist down: y, the inner and outer edge of its half, how thick it is (half), whether it still belongs to one piece with the other half, and how deep the small folds are there.
    rows = ((0.014, 0, 0.330, 0.0100, 1, 0.0055), (-0.055, 0, 0.338, 0.0135, 1, 0.0085), (-0.150, 0, 0.368, 0.030, 1, 0.0080), (-0.290, 0, 0.402, 0.046, 1, 0.0050), (-0.460, 0, 0.420, 0.056, 1, 0.0020), (-0.630, 0, 0.398, 0.054, 1, 0), (-0.720, 0.008, 0.350, 0.050, 0.5, 0), (-0.830, 0.045, 0.298, 0.044, 0, 0), (-0.985, 0.064, 0.252, 0.029, 0, 0), (-1.010, 0.060, 0.256, 0.032, 0, 0), (-1.085, 0.060, 0.256, 0.030, 0, 0))
    for s in (-1, 1):
        rings = []
        for i, (y, a, b, deep, joined, small) in enumerate(rows):
            far = i / (len(rows) - 1); turn = math.radians(14 if s > 0 else -4) * max(0, far - 0.55) / 0.45; mid = (a + b) / 2; ring_ = []
            for j, (q, front) in enumerate(places):
                round_ = math.sqrt(max(0, 1 - (2 * q - 1) ** 2)) if q < 1 else 0; full = 1 if i < 2 and q < 1 else max(0.12, round_) if q > 0.5 else round_ + (1 - round_) * joined + (0.16 if q == 0 and not joined else 0); fold = (0.42 * math.cos(9.5 * q + 1.1 * s + 0.30 * i) if front and 0 < q < 1 else 0) * min(1, i / 3) * (1 if i < 7 else 0.4)
                px, pz = a + (b - a) * q - mid, front * (deep * (full + fold) + small * (-1) ** j * (0 < q < 1)); px, pz = px * math.cos(turn) + pz * math.sin(turn), pz * math.cos(turn) - px * math.sin(turn); x = s * (mid + px); drop = 0.022 * (s > 0) * max(0, far - 0.5) * 2 + 0.010 * math.sin(6 * q) * (0 < i < 3); ring_.append(Vector((x, y * k + level(x) * (1 - far) + drop, pz)))
            rings.append(ring_[::s])
        skin(rings, 'white', 'a')
        # Whoever walks under it looks up into the legs.
        inner = [[p + (sum(q, Vector()) / n - p).normalized() * 0.004 for p in q] for q in rings[-3:]]; add([tuple(p) for q in inner for p in q], [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(2) for j in range(n)], 'white', smooth=True, keep=True)
    for s, long in ((-1, 0.19), (1, 0.15)): tube([(s * 0.006, -0.012, 0.012), (s * 0.014, -0.06, 0.028), (s * 0.018, -long, 0.050)], 0.0028, 'cream', 3)
    pegs(z, ((-0.270, 4), (0.03, -3), (0.262, -6)), 0.0105)


def shirt(z):
    """A man's long shirt, pegged at its shoulders: a round neck with a slit, long sleeves that hang down heavy, and open sides, so that its two tails swing apart."""
    level = along_the_rope(z); long = rope_at(z) - 0.746; slit = long - 0.35; ways = (0, 0.12, 0.28, 0.47, slit, slit + 0.17, long); spread = (-1, -0.66, -0.30, 0, 0.30, 0.66, 1)

    def width(d): return next(a + (b - a) * (d - p) / (q - p) for (p, a), (q, b) in zip(((0, 0.220), (0.12, 0.238), (0.30, 0.245), (0.62, 0.262)), ((0.12, 0.238), (0.30, 0.245), (0.62, 0.262), (1.10, 0.318))) if p <= d <= q)

    def half(s, neck):
        def place_(u, v):
            i, j = round(u * 6), round((1 - v) * 6); q, d = spread[i], ways[j]; far = d / long; x = q * width(d); edge = (0.050 if abs(q) == 1 else 0.010 if abs(q) > 0.5 else 0.004 if q else neck) * (1 - min(1, d / 0.13)); open_ = max(0, (d - slit) / (long - slit))
            deep = (0.0125 + 0.030 * min(1, d / 0.25)) * math.sqrt(max(0, 1 - q * q)) + 0.0045 + 0.040 * far * math.sin(5.4 * q + 1.3 * s + 2.2 * far) * (1 - q * q) ** 0.5 + open_ * (0.040 if s > 0 else 0.026) + 0.012 * open_ * q
            if j == 0 and q: return (x, level(x) + 0.011 - edge, s * 0.003)          # its shoulders lie over the rope
            return (x, level(x) - d - edge - (0.022 if s > 0 else -0.045) * open_ * q, s * deep)
        return place_
    front, behind = half(1, 0.085), half(-1, 0.022); cloth(front, 6, 6, 'clothRed'); cloth(lambda u, v: behind(1 - u, v), 6, 6, 'clothRed')
    slit_ = lambda u, v: (lambda p: (p[0] + (u - 0.5) * 0.030, p[1], p[2] + 0.0085))((0, -0.095 - 0.16 * (1 - v), front(0.5, 5 / 6)[2] + 0.003)); cloth(slit_, 1, 1, 'wine', gap=0.002)
    for s in (-1, 1):
        rings = []
        for x, y, z_, a, b, lean in ((0.180, -0.085, 0.0, 0.072, 0.018, 52), (0.240, -0.170, 0.016, 0.064, 0.026, 26), (0.272, -0.400, 0.034, 0.056, 0.026, 6), (0.268 - 0.016 * s, -0.690 - 0.02 * s, 0.050, 0.051, 0.020, 2)):
            c, w = math.cos(math.radians(lean)), math.sin(math.radians(lean)); rings.append([Vector((s * (x + a * math.cos(q) * c), y + level(s * 0.22) + a * math.cos(q) * w, z_ + b * math.sin(q))) for q in [2 * math.pi * k / 8 for k in range(8)]][::s])
        skin(rings, 'clothRed', 'b')
    pegs(z, ((-0.148, 5), (0.146, -2)), 0.0125)


# ---- flower pots ----------------------------------------------------------------------------------------------------------

def flower_pot(R, clay, r, lime=False, wet=False):
    """A flower pot with the thick lip that says it was turned by hand. lime: the white bloom that water leaves on its side; wet: a foot that stands in water every evening. Gives how high its earth lies."""
    H = 1.88 * R; n = 22 if R > 0.15 else 16; wall = lambda h: 0.64 * R + 0.29 * R * h / (0.79 * H); rows, cols = [(0, 0)], []; a, b = r.uniform(0, 6.3), r.uniform(0, 6.3)
    if lime: rows += [(0.15 * H, 0.07 * H), (0.34 * H, 0.10 * H)]; cols += [clay, 'potato']
    if wet: rows.append((0.24 * H, 0.045 * H)); cols.append('leather')
    rows.append((0.79 * H, 0)); cols.append(clay); wave = lambda k, i: math.sin(2 * math.pi * k / n * 2 + a + i) * 0.65 + math.sin(2 * math.pi * k / n * 3 + b * i) * 0.35
    high_at = [[max(0, high + rough * wave(k, i)) for k in range(n)] for i, (high, rough) in enumerate(rows)]
    for low, top in zip(high_at[1:-1], high_at[2:]): top[:] = [max(h, l + 0.001) for h, l in zip(top, low)]          # where the bloom has gone the two lines meet
    lines = [[(wall(h) * math.cos(q), h, wall(h) * math.sin(q)) for q, h in zip([2 * math.pi * k / n for k in range(n)], row)] for row in high_at]
    for low, top, col in zip(lines, lines[1:], cols): add(low + top, [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)], col, smooth=True, keep=True)
    lathe([(0.93 * R, 0.79 * H), (R, 0.81 * H), (R, 0.985 * H), (0.88 * R, H), (0.85 * R, 0.88 * H)], col=clay, seg=n); lathe([(0.855 * R, 0.895 * H), (0, 0.93 * H)], col='soil', seg=22 if R > 0.17 else 16); return 0.92 * H


def standing(many, long, wide, bow, cols, r, lean, steps, crease=True):
    """Long leaves that come out of the middle of a pot, bend over and end in a point. None goes back into the wall behind it. crease: broad ones are folded along their middle, narrow ones are only bands."""
    bodies = {c: ([], []) for c in cols}; across = (-1, 0, 1) if crease else (-1, 1); m = len(across)
    for k in range(many):
        a = 2.4 * k + r.uniform(-0.25, 0.25); side, out = math.sin(a), math.cos(a); turn = math.degrees(math.atan2(side, out if out > -0.25 else -0.9 * out)); frame_ = T(0, -0.012, 0, ry=turn) @ T(rx=r.uniform(*lean)); l, w, b = long * r.uniform(0.68, 1.08), wide * r.uniform(0.85, 1.1), bow * r.uniform(0.6, 1.25); v, f = bodies[cols[k % len(cols)]]
        for face in (1, -1):
            first = len(v)
            for i in range(steps + 1):
                t = i / steps; q = b * t; half = w / 2 * math.sin(math.pi * min(0.15 + t * 0.85, 1)) ** 0.8; y, z = l * math.sin(q) / b, l * (1 - math.cos(q)) / b; off = Vector((0, -math.sin(q), math.cos(q))) * 0.0014 * face; v += [tuple(frame_ @ (Vector((s * half, y - (half * 0.25 if s == 0 else 0), z)) + off)) for s in (across if i < steps else (0,))]
            for i in range(steps):
                for j in range(m - 1): p = first + m * i + j; g = (p, p + 1, p + m + 1, p + m) if i < steps - 1 else (p, p + 1, first + m * steps); f.append(g if face > 0 else tuple(reversed(g)))
    with numbered(AIRY): [add(v, f, col, smooth=True, keep=True) for col, (v, f) in bodies.items()]


def rose(r):
    """Three canes, leaves of three leaflets, a dark red flower on each."""
    canes, green, dark = [((-0.10, 0.40, 0.06), 0), ((0.05, 0.52, 0.10), 1), ((0.15, 0.36, 0.02), 2)], [], []; petals = []
    for (x, y, z), k in canes:
        line = [Vector(p) for p in bend([(x * 0.12, -0.02, z * 0.1), (x * 0.45, y * 0.5, z * 0.3), (x, y, z)], 2)]
        with numbered(AIRY): tube([tuple(p) for p in line], 0.005, 'greenDark', 3, ends=False, taper=[0.006, 0.0055, 0.005, 0.0045, 0.004])
        for j in range(5):
            p = line[0].lerp(line[2], 0.75) if j == 0 else line[2].lerp(line[4], (j - 1) / 3.4); a = 2.4 * j + k; way = Vector((math.cos(a), 0.15, abs(math.sin(a)) * 0.8 + 0.1)).normalized(); side = way.cross(Vector((0, 1, 0))).normalized(); up = Vector((0, 1, 0)) + way * 0.3
            for d, t in ((0.050, side + way * 0.5), (0.050, way * 0.5 - side), (0.062, way)): (green if (j + k) % 3 == 0 else dark).append((p + way * d, t - Vector((0, r.uniform(0.1, 0.5), 0)), up, 0.062, 0.040))
            leaflets([(p, way, up, 0.075, 0.004)], 'greenDark')
        tip, up = line[-1], (line[-1] - line[-2]).normalized(); side = up.cross(Vector((0, 0, 1))).normalized(); other = up.cross(side)
        for i in range(6): a = 2 * math.pi * i / 6; out = side * math.cos(a) + other * math.sin(a); petals.append((tip + out * 0.004, up + out * 1.5, up * 1.5 - out, 0.050, 0.046))
        with numbered(AIRY): ball(0.0195, *(tip + up * 0.015), 'red', 7, 4, squash=(1, 1.2, 1))          # still half closed
    leaflets(dark, 'leafMid'); leaflets(green, 'leafLight'); leaflets(petals, 'red')


def jasmine(r):
    """Tied up on three sticks that lean together. Small dark leaves, white stars between them."""
    top = Vector((0.0, 0.58, 0.03)); feet = [Vector((0.105 * math.cos(a), -0.03, 0.105 * math.sin(a))) for a in (0.5, 2.6, 4.7)]; leaves, light, stars = [], [], []
    with numbered(AIRY): [tube([tuple(f), tuple(top + (top - f) * d)], 0.0045, 'bamboo', 3) for f, d in zip(feet, (0.10, 0.05, 0.13))]; tube(bend([tuple(feet[0] * 0.3), (0.06, 0.20, 0.09), (-0.08, 0.34, 0.07), (0.05, 0.47, 0.06), (0.0, 0.64, 0.03)], 2), 0.004, 'green', 3, ends=False)
    for k in range(44):
        # Leaves and flowers sit on the three sticks in turn, lowest first, and turn their faces out to the light. None goes back into the wall.
        t = 0.12 + 0.92 * k / 43; a = (0.5, 2.6, 4.7)[k % 3] + r.uniform(-1.1, 1.1); out = Vector((math.cos(a), 0, 0.25 + abs(math.sin(a)))); p = feet[k % 3].lerp(top, t)
        side = Vector((-math.sin(a), 0, math.cos(a))) * r.choice((-1, 1)); (stars if k % 5 == 3 else light if k % 5 == 1 else leaves).append((p, side * r.uniform(0.2, 0.8) + out * 0.8 + Vector((0, r.uniform(-0.7, 0.2), 0)), out + Vector((0, 0.7, 0)), r.uniform(0.066, 0.090), r.uniform(0.030, 0.038)))
    # In two halves, so that each is small enough to be lit as one bush and not leaf by leaf (sheet.py).
    for some, col in ((leaves, 'leafMid'), (light, 'green')): half = len(some) // 2; leaflets(some[:half], col); leaflets(some[half:], col)
    leaflets([(p + way * 0.010 - turn * 0.016, turn, way, 0.032, 0.013) for p, way, *_ in stars for turn in (Vector((1, 0.3, 0)), Vector((-0.3, 1, 0)))], 'white')


def row_of_pots():
    """Five pots, no two of one size and none with the same plant."""
    r = random.Random(1203); x0, _, z0, *_ = SEATS['flowerPots']
    leaves = {'rose': rose, 'spider': lambda r: standing(19, 0.33, 0.020, 1.75, ('leafLight', 'leafMid', 'leafLight'), r, (8, 36), 3, False), 'jasmine': jasmine, 'snake': lambda r: standing(7, 0.50, 0.056, 0.15, ('leafMid', 'leafDark', 'green'), r, (3, 13), 2), 'broad': lambda r: standing(10, 0.45, 0.115, 0.95, ('leafLight', 'leafMid', 'green'), r, (3, 30), 3)}
    for x, z, R, clay, lime, wet, what in ((-0.90, 0.0, 0.17, 'terracotta', False, False, 'rose'), (-0.48, 0.02, 0.13, 'rust', False, True, 'spider'), (0.0, 0.0, 0.19, 'terracotta', True, False, 'jasmine'), (0.48, 0.02, 0.14, 'terracotta', False, True, 'snake'), (0.88, 0.0, 0.15, 'rust', False, False, 'broad')):
        with seat('flowerPots'), at(x, 0, z, ry=r.uniform(0, 360)): high = flower_pot(R, clay, r, lime, wet)
        with seat('flowerPots'), at(x, high, z): leaves[what](r)
    # An empty one, upside down before the others, with the hole in its foot.
    R = 0.10; H = 1.88 * R
    with at(x0 + 0.24, 0, z0 + 0.25): lathe([(R, 0), (R, 0.19 * H), (0.93 * R, 0.21 * H), (0.64 * R, H), (0, H)], col='terracotta', seg=16)
    with at(x0 + 0.24, H, z0 + 0.25), numbered(THIN): cyl(0.011, 0.001, 0, 0, 0, 'black', 8, caps='t')


def pot_at_meters():
    """Under the meters in the side yard: a plant with broad leaves, all of them turned away from the wall."""
    r = random.Random(1207)
    with seat('potAtMeters'):
        high = flower_pot(0.15, 'terracotta', r, True)
        with at(0, high, 0, ry=90): standing(9, 0.46, 0.125, 0.95, ('leafMid', 'green', 'leafMid', 'leafLight'), r, (3, 30), 3)


# ---- the side yard's lights, and the ball ---------------------------------------------------------------------------------

def side_lights():
    """The string of bulbs from the house to the far wall, and the lantern at the back."""
    a, b, n = Vector((SIDE_X[0] + 0.055, 2.90, -4.60)), Vector((SIDE_X[1] - 0.055, 2.15, -4.90)), 13; line = sag(tuple(a), tuple(b), 0.45, 2 * n)
    with numbered(AIRY):
        tube(line[::2], 0.007, 'black', 4, ends=False)
        for x, y, z in line[1::2]: cyl(0.012, 0.036, x, y - 0.040, z, 'black', 4, caps=''); lathe([(0, -0.036), (0.024, -0.026), (0.032, -0.002), (0.013, 0.030)], x, y - 0.066, z, 'bulb', 12, glow=3); halo(x, y - 0.068, z, 0.031)
    for x, y, z in line[3::4]: lamp('point', x, y - 0.16, z, 4.4, 0.1)          # every second one gives light, for two
    for p, turn in ((a, 90), (b, -90)):
        with numbered(SLICK), at(p.x, p.y, p.z, ry=turn): cyl(0.020, 0.008, 0, 0, -0.055, 'rust', 8, rx=90, caps='t'); tube([(0, 0, -0.050), (0, -0.006, -0.004), (0, 0.016, 0.010)], 0.0045, 'rust', 4)
    # The wire comes out of a switch box on the house's wall.
    with at(SIDE_X[0], a.y, a.z, ry=90):
        with numbered(SLICK): box(0.075, 0.095, 0.034, 0.12, -0.42, 0.016, 'ivory', c=0.005); box(0.016, 0.026, 0.010, 0.12, -0.386, 0.036, 'black')
        with numbered(AIRY): tube(bend([(0, 0, 0.053), (0.035, -0.050, 0.020), (0.10, -0.140, 0.008), (0.12, -0.330, 0.012)], 2), 0.005, 'black', 4, ends=False)
    with at(16.3, 1.55, SIDE_Z[1]), numbered(SLICK): lantern(0, 0, 0, 9); box(0.075, 0.13, 0.024, 0, 0.195, 0.010, 'black', c=0.003)


def red_ball():
    """The ball that belongs to the wicket on the wall: a tennis ball wound with red tape, one turn of it paler, so that one sees it roll."""
    x, y, z, *_ = SEATS['ball']; r = 0.036; piece = lambda angles, col: lathe([(r * math.cos(math.radians(a)) if abs(a) < 90 else 0, r * math.sin(math.radians(a))) for a in angles], col=col, seg=16)
    with loose('ball', x, y, z, 2 * r, r), at(0, r, 0, rx=24, rz=-31): piece((-90, -61, -33, -6), 'red'); piece((-6, 6), 'ivory'); piece((6, 33, 61, 90), 'red')


def build():
    with part('yardRest', moves=False):
        with seat('charpai'): charpai()
        bulb_from_the_mango()
    x, y, z, *_, high = SEATS['stool']
    with seat('stool'), stands('stool', high, 0.200): moorha()
    with loose('glass', x + 0.045, y + high, z + 0.055, 0.095, 0.036): tea_glass()
    with part('yardLine', moves=False): line_and_what_holds_it()
    for k, (z, draw) in enumerate(((-10.95, bed_sheet), (-12.10, shawl), (-14.10, trousers), (-15.05, shirt), (-16.05, towel))): washed(f'washingYard{k}', z, lambda: draw(z))
    with part('yardPots', moves=False): row_of_pots()
    with part('sidePot', moves=False): pot_at_meters()
    with part('sideLights', moves=False): side_lights()
    red_ball()
