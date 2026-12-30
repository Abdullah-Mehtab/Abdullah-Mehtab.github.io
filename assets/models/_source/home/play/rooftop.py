# ABOUTME: What lies and stands on the house's own roofs and the page does not show: the edges at the back, the pigeon loft with its grain, tap and pan, the bed, the mat and the pots, and the roof of the low wing with a gas heater, a room cooler and a barred roof light.
# ABOUTME: One thing ties it together, and that is water: down from the blue tank to the tap and the heater, and off every floor through a hole in the foot of a wall. The floors themselves, the pavilion and the tank are the page's (roof.py), the stairs finish.py's.
from pieces import *

BACK, HALF_WALL = -REAR - 0.09, 0.11         # the middle of the low walls at the back, and half as thick as they are: their outer face goes on where the house's back wall ends
INNER = BACK + HALF_WALL                     # their face towards the roof
LOW, STONE = 0.34, 0.06                      # brick and stone of a low wall, as masonry.battlement has them
OVER = 0.14                                  # half as deep as that stone is
BESIDE_STAIRS = TOWER + 1.04                 # so far the brick stairs reach over the terraces (finish.py)
PIPE = 0.0125                                # the green water pipe, from its middle
WALL_PIPE = TOP + 0.16                       # how high it runs along the foot of the back edge
DOWN = -3.35                                 # where it goes through the wall and down to the heater
EDGING, LAID_DOWN = 0.56, 0.50               # how sharp the light is on some sixty metres of low wall and on the wing's floor: a little under WALL, or nothing would be left for the things
CHANNEL = (-7.70, -13.85)                    # the middle of the channel on the wing: along the left side, along the far one


# ---- small helps ---------------------------------------------------------------------------------------------------------

def beside(name):
    """The frame of a seat, for what belongs to a thing but reaches further than its room: pipes, a flue, a cable."""
    x, y, z, turn, *_ = SEATS[name]; return at(x, y, z, ry=turn)


def skin(rings, col, caps='', smooth=False, closed=True, keep=False):
    """A body through several outlines with the same number of corners, one behind the other. caps: which ends are shut, the first (a) or the last (b). closed: whether each outline comes back to its beginning."""
    n = len(rings[0]); m = n if closed else n - 1; f = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(len(rings) - 1) for k in range(m)]
    for which, first in (('a', 0), ('b', (len(rings) - 1) * n)):
        if which in caps: f += [tuple(first + i for i in t) for t in tessellate_polygon([[Vector(p) for p in rings[first // n]]])]
    add([tuple(p) for ring_ in rings for p in ring_], f, col, smooth=smooth, keep=keep)


def bar(p, q, w, h, col, c=0.004, ends=''):
    """A timber or an iron bar from one point to another, its four long edges cut. w: across, h: upwards, or along z if it stands. ends: which of its ends (a, b) can be seen; the others go into something."""
    p, q = Vector(p), Vector(q); ahead = (q - p).normalized(); up = Vector((0, 0, 1)) if abs(ahead.y) > 0.9 else Vector((0, 1, 0)); side = ahead.cross(up).normalized(); up = side.cross(ahead); X, Y = w / 2, h / 2
    skin([[e + side * x + up * y for x, y in ((c - X, -Y), (X - c, -Y), (X, c - Y), (X, Y - c), (X - c, Y), (c - X, Y), (-X, Y - c), (-X, c - Y))] for e in (p, q)], col, ends)


def threads(lines, wide, col):
    """Wires, stalks and fringes that lie before something: each a narrow strip that looks to +z, which nobody tells from a round one so thin. lines: pairs of points."""
    v, f = [], []
    for a, b in lines: a, b = Vector(a), Vector(b); d = (b - a).normalized(); n = Vector((-d.y, d.x, 0)) * (wide / 2); k = len(v); v += [tuple(p) for p in (a - n, b - n, b + n, a + n)]; f.append((k, k + 1, k + 2, k + 3))
    add(v, f, col, keep=True)


def soft(points, steps=3):
    """One soft closed line through these points."""
    p = [(*q, 0) for q in points]; return [(x, y) for x, y, _ in bend([p[-1], *p, p[0], p[1]], steps)[steps:steps * (len(p) + 1)]]


def plumbing(points, r, col, sides=6):
    """A pipe that goes round corners as pipes do: straight up to an elbow, a thicker piece, and straight on. Every straight piece is a body of its own, or the dark at an end that goes into a wall would run along the whole pipe. Both its ends go into something."""
    p = [Vector(q) for q in points]
    for a, b, c in zip(p, p[1:], p[2:]): u, v = (a - b).normalized(), (c - b).normalized(); tube([b + u * 3.0 * r, b + u * r, b + v * r, b + v * 3.0 * r], r * 1.4, col, 7, ends=False)
    for a, b in zip(p, p[1:]): tube([a, b], r, col, sides, ends=False)


def worn_stone(a, b, y, high, r, chips=(), col='stone', dip=0.005):
    """A stone on a low wall along x, from a to b: hollowed a little by feet and rain, its upper edges round. chips: where a piece of an edge has gone, how long it is, and on which side (1 is +z). Its underside is drawn by whoever lays a row of them."""
    w = OVER; places = {a: 0, b: 0, **({} if chips else {(a + b) / 2: 1})}; bits = {x: side for x, _, side in chips}; places.update({x + s * long / 2: 0.8 for x, long, _ in chips for s in (-1, 1)}); places.update({x: 1 for x in bits}); rings = []
    for x in sorted(places): d = dip * places[x] + r.uniform(0, 0.0015); left, right = (0.030 if bits.get(x) == s else 0.009 for s in (-1, 1)); rings.append([(x, y + h, t) for t, h in ((-w, 0), (-w, high - left), (left - w, high - d), (w - right, high - d), (w, high - right), (w, 0))])
    skin(rings, col, 'ab', closed=False)


def mended(x, z, y, w, d, turn, r):
    """A place in the floor that somebody has mended: smooth cement in a square he has cut out of the tiles, and round it the grey film that his float has left on them, through which one still sees their joints."""
    with weight(0.4), at(x, y, z, ry=turn): stain(0, 0, w + 0.20, d + 0.18, 'roofWet', r, 0.004, 24, 0.07, 0.55); stain(0, 0, w, d, 'greyPlaster', r, 0.008, 24, 0.012, 0.22)


def fallen(places, r):
    """Dry leaves of the neem tree, blown into a corner: x, y, z of each."""
    v, f = [], []
    for x, y, z in places: a = r.uniform(0, 6.28); c, s = math.cos(a), math.sin(a); k = len(v); v += [(x + p * c - q * s, y + h, z + p * s + q * c) for p, q, h in ((-0.026, 0, 0.004), (0, 0.009, 0.010), (0.030, 0, 0.006), (0, -0.009, 0.010))]; f.append((k, k + 1, k + 2, k + 3))
    with numbered(LINE): add(v, f, 'lentil', keep=True)


# ---- low walls, and where the rain goes -------------------------------------------------------------------------------------

HOLE = [(0.065, 0), (0.065, 0.078), (0.042, 0.100), (-0.042, 0.100), (-0.065, 0.078), (-0.065, 0)]


def fillet(a, b):
    """The slanting cement along the foot of a wall that keeps the rain out of the joint. The wall is z 0, from a to b."""
    n = max(1, round((b - a) / 2.6)); s = (b - a) / n
    with weight(0.4):
        for k in range(n): skin([[(x, 0.075, 0.0), (x, 0.022, 0.030), (x, 0.002, 0.075)] for x in (a + k * s + 0.0015, a + (k + 1) * s - 0.0015)], 'cement', closed=False, smooth=True, keep=True)


def fillets(a, b, gaps):
    """The same with an opening of 0.2 at each of these places."""
    for g in sorted(gaps): fillet(a, g - 0.1); a = g + 0.1
    fillet(a, b)


def outlet(x, r, deep=0.0, shut=False):
    """Where the rain leaves a roof: a hole in the foot of the wall in a frame of cement, before it a tongue of the same cement, and the tiles round that darker than the others from all the water that has stood there. deep: how far the hole goes into the wall; without that only its frame stands before the wall. The wall is z 0."""
    out = 0.014 if deep else 0.034; back = -deep if deep else 0.003; rim_ = [(0.099, 0), (0.098, 0.106), (0.070, 0.133), (-0.070, 0.136), (-0.097, 0.108), (-0.099, 0)]
    with at(x, 0, 0):
        skin([[(p, q, 0) for p, q in rim_], [(p, q, out) for p, q in rim_], [(p, q, out) for p, q in HOLE], [(p, q, back) for p, q in HOLE]][:3 if shut else 4], 'cement', closed=False, keep=True); flat(HOLE, out - 0.008 if shut else back + 0.001, 'cementPale' if shut else 'black')
        stain(0, 0.285, 0.60, 0.37, 'roofWet', r, 0.004, 22, 0.08, 0.8); stain(0, 0.115, 0.215, 0.19, 'greyPlaster', r, 0.008, 16, 0.02, 0.25)
        if not shut: fallen([(r.uniform(-0.14, 0.14), 0.008, r.uniform(0.05, 0.22)) for _ in range(2)], r)


def spout(long, back=0.03, falls=0.16):
    """Half a clay pipe that throws the rain clear of the wall. The wall is z 0, its middle lies at 0."""
    ways = [math.pi + math.pi * k / 5 for k in range(6)]; line = [(0.050 * math.cos(a), 0.050 * math.sin(a)) for a in ways] + [(0.064 * math.cos(a), 0.064 * math.sin(a)) for a in reversed(ways)]
    with numbered(SLICK): skin([[(x, y - max(z, 0) * falls, z) for x, y in line] for z in (-back, long)], 'terracotta', 'b', smooth=True)


def brick_faces(a, b, holes=(), outer=()):
    """Both faces of a low brick wall along x with nothing on it yet, its middle at z 0. holes: where the rain leaves it, seen from the roof; outer: where that comes out."""
    panel((a, 0, HALF_WALL), (1, 0, 0), (0, 1, 0), b - a, LOW, 'brickOld', [(x - a - 0.065, -0.001, x - a + 0.065, 0.100) for x in holes])
    with weight(0.35): panel((b, 0, -HALF_WALL), (-1, 0, 0), (0, 1, 0), b - a, LOW, 'brickOld', [(b - x - 0.064, -0.001, b - x + 0.064, 0.115) for x in outer])          # one sees that side from the yard far below


def under_stone(a, b, y=LOW, col='stone'):
    """What one sees of a stone from below: the two narrow strips that stand over the wall, by themselves, or they would take the dark of the wall (masonry.coping)."""
    for z in (HALF_WALL, -OVER): panel((a, y, z), (1, 0, 0), (0, 0, 1), b - a, OVER - HALF_WALL, col)


OUTLETS = (CHANNEL[0], 0.95, 7.60)     # on the big roof: over the two drain pipes of the back wall, and one between them


def big_edge():
    """The back edge of the big roof. It has lost its points long ago and nobody has put them up again: over the worn stone one sees the whole city."""
    r = random.Random(701)
    with at(0, TOP, BACK):
        brick_faces(-TOWER, TOWER, OUTLETS, (OUTLETS[1],)); under_stone(-TOWER - 0.03, TOWER + 0.03)
        for s in (-1, 1): panel((s * TOWER, 0, s * HALF_WALL), (0, 0, -s), (0, 1, 0), 2 * HALF_WALL, LOW, 'brickOld')
        cuts = [-TOWER - 0.03, -5.72, -2.96, -0.41, 2.13, 4.96, TOWER + 0.03]; chips = {1: ((-3.62, 0.17, 1),), 2: ((-0.92, 0.12, 1),), 3: ((1.42, 0.14, 1),)}
        for k, (a, b) in enumerate(zip(cuts, cuts[1:])): worn_stone(a + 0.0025, b - 0.0025, LOW, STONE - r.uniform(0, 0.002), r, chips.get(k, ()))
        for x in (-5.02, -3.40, 0.62, 2.55): stain(x, 0, 0.36, 0.20, 'cementPale', r, LOW + STONE + 0.001, 16, 0.06, 0.3); prism([(x + p, -q) for p, q in ragged(0.31, 0.15, r, 12, 0.07, 0.2)], 0.024, 0, LOW + STONE + 0.0195, 0, 'brickOld', rx=-90, caps='f')          # what is left of four of the points: one course of brick in its mortar
        with at(OUTLETS[1], 0.052, -HALF_WALL, ry=180): spout(0.20)
    # The last short piece of the side walls, behind where the stairs come up.
    for s in (-1, 1):
        with at(s * (TOWER - HALF_WALL), TOP, 0, ry=90):
            a, b = STAIRS_ARRIVE[1], -INNER; brick_faces(a, b); panel((a, 0, -HALF_WALL), (0, 0, 1), (0, 1, 0), 2 * HALF_WALL, LOW, 'brickOld'); under_stone(a - 0.02, b - 0.032); worn_stone(a - 0.02, b - 0.032, LOW, STONE - 0.004, r)
    with at(0, TOP, INNER): fillets(-TOWER + 2 * HALF_WALL, TOWER - 2 * HALF_WALL, OUTLETS); [outlet(x, r, 0.10) for x in OUTLETS]


def terrace_edges():
    """Battlements at the back of both terraces and along their outer sides, as the page has them in front, and on the right the opening where the ladder from the yard arrives."""
    r = random.Random(702); side, corner, step = 3.84, 0.03, 0.445          # where the stone of the page's own wall across the terrace ends (roof.py); how far the stones at the back stand over their brick; from one point to the next
    [battlement(a, b, STOREY, BACK, step) for a, b in ((-EDGE, -BESIDE_STAIRS), (BESIDE_STAIRS, LADDER_GAP[0]), (LADDER_GAP[1], EDGE))]
    with at(0, STOREY, BACK): brick_faces(TOWER, BESIDE_STAIRS); under_stone(TOWER, BESIDE_STAIRS); worn_stone(TOWER, BESIDE_STAIRS - 0.003, LOW, STONE, r); worn_stone(*LADDER_GAP, -0.002, 0.034, r, dip=0.012)          # behind the stairs, and the sill where the ladder arrives
    left, right = -EDGE + 2 * HALF_WALL, EDGE - 2 * HALF_WALL
    for s in (-1, 1):
        with at(s * (EDGE - HALF_WALL), 0, 0, ry=90): battlement(side, -INNER - corner, STOREY, 0)
        for z in (INNER, -side): panel((s * right, STOREY, z if s < 0 else z + corner), (0, 0, -s), (0, 1, 0), corner, LOW, 'brickOld')          # the brick goes on where only the stones meet
    with at(0, STOREY, INNER): fillets(left, -BESIDE_STAIRS, (-9.62,)); fillet(BESIDE_STAIRS, LADDER_GAP[0]); fillets(LADDER_GAP[1], right, (12.84,)); outlet(-9.62, r, shut=True); outlet(12.84, r)
    with at(12.84, STOREY + 0.052, BACKWALL, ry=180): spout(0.30)
    with at(left, STOREY, 0, ry=90): fillets(side, -INNER, (7.72,)); outlet(7.72, r, shut=True)
    with at(right, STOREY, 0, ry=-90): fillets(INNER, -side, (SEATS['sidePipe'][2],)); outlet(SEATS['sidePipe'][2], r)          # over the drain pipe in the side yard


def paws(r):
    """Five steps of a cat over cement that was still wet, going off to the left. Each is a large pad and four small ones."""
    pad = [(-9, -8), (-4, -10), (0, -8), (4, -10), (9, -8), (10, -3), (5, 4), (0, 6), (-5, 4), (-10, -3)]; toes = ((-13.5, 6), (-5.2, 14), (5.2, 14), (13.5, 6))
    with numbered(THIN):
        for k in range(5):
            with at(0.40 - 0.20 * k + r.uniform(-0.012, 0.012), 0.0125, 0.045 * (1 if k % 2 else -1) + 0.03 * k - 0.05, ry=90 + r.uniform(-9, 9)), at(rx=-90): flat([(x * 0.0016, y * 0.0016) for x, y in pad], 0, 'dust'); [flat([((x + 4.2 * math.cos(a)) * 0.0016, (y + 5.4 * math.sin(a)) * 0.0016) for a in [math.pi / 3 * i for i in range(6)]], 0, 'dust') for x, y in toes]


def edges():
    with room(ROOF), part('roofEdges', moves=False), weight(EDGING):
        big_edge(); terrace_edges(); r = random.Random(703)
        for s in (-1, 1):
            with at(s * (TOWER - HALF_WALL), 0, 0, ry=90): battlement(7.2, STAIRS_ARRIVE[0], TOP, 0)
        # Mortar in the two joints round the landing of each stairs (finish.py), towards the roof and towards the last step. Without it one looks through them into the dark.
        with numbered(THIN), weight(0.4):
            for s in (-1, 1): panel((s * (TOWER - 0.005) - 0.013, TOP + 0.008, -STAIRS_ARRIVE[0]), (1, 0, 0), (0, 0, -1), 0.026, STAIRS_ARRIVE[1] - STAIRS_ARRIVE[0], 'cementPale'); panel((s * (TOWER + 0.432) - 0.420, TOP + 0.008, -8.409), (1, 0, 0), (0, 0, -1), 0.840, 0.026, 'cementPale')
        with weight(0.4): [tuft(x, y, INNER + 0.088, r, 0.09) for x, y in ((7.40, TOP), (-7.52, TOP), (12.70, STOREY))]          # weeds, where the water leaves the roofs
        with weight(FAR_OFF):          # the last hand's breadth of the floors lies under those walls
            panel((-TOWER, TOP, -REAR), (1, 0, 0), (0, 0, -1), 2 * TOWER, 0.2, 'roofTile'); [panel((a, STOREY, -REAR), (1, 0, 0), (0, 0, -1), EDGE - TOWER, 0.2, 'roofTile') for a in (-EDGE, TOWER)]
        mended(-4.35, -7.55, TOP, 1.10, 0.80, 6, r)
        with at(-4.35, TOP, -7.55, ry=6): paws(r)
        mended(6.30, -4.30, TOP, 0.70, 0.55, -12, r); mended(10.60, -5.40, STOREY, 0.90, 0.45, 20, r)


# ---- the pigeons ---------------------------------------------------------------------------------------------------------

def netting(w, h):
    """Wire netting with wide diamonds, its lower left corner at 0. Thicker than a true one, which would break up on the screen, and dark, so that it stays calm before the dark inside."""
    for s in (-1, 1):
        lines, pitch = [], 0.060; n = int((w + h) / pitch)
        for k in range(1, n + 1):
            c = k * pitch; a = (max(0, c - h), min(h, c)); b = (min(w, c), max(0, c - w))          # from edge to edge along x + y = c
            if b[0] - a[0] > 0.01: lines.append(((a[0], a[1], 0), (b[0], b[1], 0)) if s > 0 else ((a[0], h - a[1], 0), (b[0], h - b[1], 0)))
        with at(0, 0, 0 if s > 0 else -0.003), numbered(SLICK), weight(0.35): threads(lines, 0.0036, 'metalDark')


def loft_frame():
    """Four posts that are its legs as well, rails between them, a floor of boards on three bearers, and three rafters."""
    X, Z, t = 0.7075, 0.3075, 0.045
    for x in (-X, X):
        for z in (-Z, Z): bar((x, 0, z), (x, 1.14, z), t, t, 'wood', 0.005)
        for y in (0.4425, 1.1175): bar((x, y, -Z + t / 2), (x, y, Z - t / 2), t, t, 'wood')
    for z in (-Z, Z): [bar((-X + t / 2, y, z), (X - t / 2, y, z), t, t, 'wood') for y in (0.4425, 1.1175)]
    for x in (-0.235, 0.235): bar((x, 0.465, Z), (x, 1.095, Z), t, t, 'wood')
    with weight(0.5):
        for x in (-0.46, 0, 0.46): bar((x, 0.4425, -Z + t / 2), (x, 0.4425, Z - t / 2), 0.040, t, 'wood', 0.003)
        for k in range(4): bar((-0.684, 0.475, -0.21225 + k * 0.1415), (0.684, 0.475, -0.21225 + k * 0.1415), 0.1375, 0.020, 'planksWarm', 0.003)
        for x, h in ((-0.6, 0.052), (0, 0.052), (0.6, 0.045)): bar((x, 1.14 + h / 2, -0.32), (x, 1.14 + h / 2, 0.32), 0.040, h, 'wood', ends='b')


def loft_walls():
    """Netting on the left and in the door, boards on the right and behind, and in the right bay a board with two arched holes over a landing board worn pale."""
    for y in (0.570, 0.780, 0.990): bar((0.722, y, -0.286), (0.722, y, 0.286), 0.016, 0.210, 'wood'); bar((-0.686, y, -0.322), (0.686, y, -0.322), 0.016, 0.210, 'wood')
    for x in (-0.40, 0.40): box(0.055, 0.600, 0.014, x, 0.480, -0.337, 'wood', c=0.003, skip='ftb')          # what holds the boards together behind
    with numbered(THIN): [panel((0.686, y - 0.0025, -0.3308), (-1, 0, 0), (0, 1, 0), 1.372, 0.005, 'woodDark') for y in (0.675, 0.885)]
    with at(-0.685, 0.465, 0.322): netting(0.428, 0.630)
    with at(-0.722, 0.465, -0.285, ry=-90): netting(0.570, 0.630)
    for x in (-0.678, -0.264): box(0.016, 0.630, 0.010, x, 0.465, 0.330, 'woodLight', skip='ktb')          # laths that hold the netting
    box(0.398, 0.016, 0.010, -0.471, 1.079, 0.330, 'woodLight', skip='klr'); [box(0.010, 0.630, 0.016, -0.730, 0.465, z, 'woodLight', skip='rtb') for z in (-0.277, 0.277)]
    # The door in the middle, on two hinges, shut with a hook.
    for x in (-0.1905, 0.1905): bar((x, 0.474, 0.336), (x, 1.086, 0.336), 0.036, 0.024, 'wood', 0.003, 'ab')
    for y in (0.492, 0.780, 1.068): bar((-0.1725, y, 0.336), (0.1725, y, 0.336), 0.022, 0.036, 'wood', 0.003)
    with at(-0.1725, 0.510, 0.335): netting(0.345, 0.540)
    for y in (0.560, 0.980): box(0.075, 0.024, 0.004, -0.190, y, 0.351, 'rust', skip='k')
    tube([(0.236, 0.800, 0.332), (0.236, 0.800, 0.354), (0.190, 0.786, 0.350)], 0.003, 'rust', 5)
    ways = [math.pi * k / 6 for k in range(7)]; holes = [p for m in (0.379, 0.563) for p in ((m - 0.06, 0.467), *[(m - 0.06 * math.cos(a), 0.557 + 0.06 * math.sin(a)) for a in ways], (m + 0.06, 0.467))]
    prism([(0.2575, 0.467), *holes, (0.685, 0.467), (0.685, 1.095), (0.2575, 1.095)], 0.016, 0, 0, 0.330, 'woodLight'); sheet(0.42, 0.25, 0.471, 0.60, 0.262, 'black', uv=False)
    box(0.440, 0.018, 0.090, 0.471, 0.449, 0.374, 'woodLight', c=0.005); [prism([(0, 0), (0.075, 0), (0, -0.075)], 0.014, x, 0.449, 0.330, 'wood', ry=-90) for x in (0.30, 0.628)]


def loft_inside(r):
    """What one sees through the netting: a shelf of four nests at the back, straw in two of them, and two perches."""
    with weight(0.5):
        bar((-0.684, 0.799, -0.165), (0.684, 0.799, -0.165), 0.290, 0.018, 'woodLight', 0.003); bar((-0.684, 0.820, -0.018), (0.684, 0.820, -0.018), 0.012, 0.045, 'woodLight', 0.002)
        for x in (-0.338, 0, 0.338): bar((x, 0.808, -0.170), (x, 1.053, -0.170), 0.014, 0.270, 'wood', 0.002, 'b')
        for x in (-0.507, 0.169):
            q = [r.uniform(0.86, 1.1) for _ in range(9)]; ring_ = lambda far, y: [(x + far * q[k] * math.cos(2 * math.pi * k / 9), 0.808 + y * q[-k], -0.152 - far * q[k] * math.sin(2 * math.pi * k / 9)) for k in range(9)]
            skin([ring_(0.118, 0), ring_(0.128, 0.026), ring_(0.090, 0.050), ring_(0.055, 0.030)], 'jute', 'b', smooth=True)
            with at(x, 0.846, -0.010), numbered(LINE): threads([((r.uniform(-0.12, 0.12), r.uniform(-0.012, 0.006), 0.002), (r.uniform(-0.14, 0.14), r.uniform(-0.055, 0.02), 0.012)) for _ in range(12)], 0.004, 'jute')
    with numbered(SLICK): [tube([(-0.70, y, z), (0.05, y - 0.007, z + 0.005), (0.72, y + 0.004, z)], 0.013, 'bamboo', 8, ends=False) for y, z in ((0.690, 0.130), (0.905, 0.150))]


def loft_roof(r):
    """Two flat sheets of tin, the one slipped under the other, and three old bricks that hold them down."""
    tin = lambda half, top, thick: [(-half, top - 0.028), (-half, top - 0.002), (0.002 - half, top), (half - 0.002, top), (half, top - 0.002), (half, top - 0.028), (half - 0.005, top - 0.028), (half - 0.005, top - thick), (0.005 - half, top - thick), (0.005 - half, top - 0.028)]
    prism(tin(0.400, 1.200, 0.008), 0.960, -0.800, 0, 0, 'pipe', ry=-90); prism(tin(0.394, 1.192, 0.007), 0.698, 0.100, 0, 0, 'metal', ry=-90)
    for x, z, y in ((-0.62, -0.24, 1.2), (0.055, -0.29, 1.2), (0.66, 0.25, 1.192)): box(0.190, 0.055, 0.115, x, y, z, 'brickOld', c=0.007, ry=r.uniform(-20, 20), skip='b')
    stain(0.56, 0.02, 0.26, 0.17, 'rust', r, 1.1955, 12, 0.24)


def droppings(places, r):
    """What pigeons leave behind, white and flat."""
    with numbered(THIN):
        for x, y, z in places: q = r.uniform(0.006, 0.013); add([(x + q * r.uniform(0.7, 1.2) * math.cos(a), y, z - q * r.uniform(0.7, 1.4) * math.sin(a)) for a in [2 * math.pi * k / 6 for k in range(6)]], [tuple(range(6))], 'ivory', keep=True)


def grain(r):
    """What the keeper has strewn: thick at the dish, thin further out. Most of it lies in the dish, in a heap."""
    with seat('dish'):
        lathe([(0.122, 0), (0.150, 0.035), (0.139, 0.035), (0.130, 0.017)], col='terracotta', seg=22); lathe([(0.134, 0.017), (0.112, 0.024), (0.075, 0.038), (0.034, 0.046), (0, 0.047)], 0.006, 0, -0.004, 'cork', 16)
    x0, _, z0 = SEATS['dish'][:3]; x1, _, z1, far = FLOCK[0]; v, f = [[], []], [[], []]
    for k in range(120):
        t = r.random() ** 1.7; a = r.uniform(0, 6.283); q = 0.17 + (far - 0.2) * t if k > 54 else 0.118 * r.random() ** 0.6; mx, mz = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t; x, z, y = mx + q * math.cos(a), mz + q * math.sin(a), 0.0045 if k > 54 else 0.0500 - 0.62 * q ** 1.55
        b = r.uniform(0, 3.14); c, s = math.cos(b), math.sin(b); i = k % 3 == 0; n = len(v[i]); v[i] += [(x + p * c - w * s, TOP + y + h, z + p * s + w * c) for p, w, h in ((-0.0055, 0, -0.002), (0, 0.0033, 0.001), (0.0055, 0, -0.002), (0, -0.0033, 0.001))]; f[i].append((n, n + 1, n + 2, n + 3))
    with numbered(LINE), weight(0.35): add(v[0], f[0], 'lentil', keep=True); add(v[1], f[1], 'cream', keep=True)


def loft():
    r = random.Random(710)
    with room(ROOF), part('roofLoft', moves=False):
        with seat('loft'), weight(0.75):
            loft_frame(); loft_walls(); loft_inside(r); loft_roof(r)
            droppings([(r.uniform(0.27, 0.67), 0.4705, r.uniform(0.345, 0.405)) for _ in range(6)] + [(r.uniform(-0.75, 0.12), 1.2035, r.uniform(0.28, 0.385)) for _ in range(4)], r)
            # The keeper's lamp under the edge of the tin, and its cable: down a leg behind, over the floor to the water pipe and along that to the tank.
            with numbered(AIRY):
                tube([(0, 1.115, 0.330), (0, 1.152, 0.440), (0, 1.146, 0.536), (0, 1.085, 0.540)], 0.0055, 'metalDark', 6, ends=False); lathe([(0.112, 0.006), (0.072, 0.044), (0.014, 0.066)], 0, 1.060, 0.540, 'greenDark', 16); lathe([(0.111, 0.005), (0.068, 0.041), (0, 0.055)], 0, 1.060, 0.540, 'white', 16, glow=1); ball(0.030, 0, 1.070, 0.540, 'bulb', 12, 4, glow=3)
            halo(0, 1.070, 0.540, 0.030); lamp('point', 0, 0.985, 0.540, 7, 0.05)
        with beside('loft'): droppings([(r.uniform(0.2, 0.7), 0.004, r.uniform(0.30, 0.55)) for _ in range(5)], r)
        x, _, z = SEATS['loft'][:3]
        with numbered(AIRY), weight(0.35): tube([(x + 0.70, TOP + 1.12, z - 0.30), (x + 0.735, TOP + 1.10, z + 0.336), (x + 0.735, TOP + 0.05, z + 0.336), *bend([(x + 0.745, TOP + 0.006, z + 0.38), (x + 1.02, TOP + 0.006, z + 0.70), (x + 1.42, TOP + 0.006, z + 0.86), (6.92, TOP + 0.006, z + 1.45), (6.965, TOP + 0.006, z + 2.1)], 4), (6.965, TOP + 0.006, -2.30), (7.09, TOP + 0.75, -2.262)], 0.0045, 'black', 4)
        grain(r)
    x, y, z, *_ = SEATS['grainTin']
    with room(ROOF), loose('tin', x, y, z, 0.13, 0.045), weight(THING):
        lathe([(0.044, 0), (0.044, 0.030)], col='rust', seg=16, caps='b'); lathe([(0.044, 0.030), (0.044, 0.122), (0.0460, 0.130), (0.0425, 0.130), (0.0420, 0.109)], col='metal', seg=16); lathe([(0.0424, 0.108), (0, 0.114)], col='cork', seg=16)


# ---- water ---------------------------------------------------------------------------------------------------------------

def tap():
    """An iron pipe out of a lump of cement, and on it a dull brass tap that has dripped for years."""
    with seat('roofTap'), weight(THING):
        lathe([(0.088, 0), (0.080, 0.030), (0.056, 0.062), (0.022, 0.078), (0, 0.079)], 0, 0, -0.020, 'greyPlaster', 16)
        with numbered(SLICK):
            tube([(0, 0.070, -0.020), (0, 0.112, -0.020)], 0.0113, 'rust', 8, ends=False); plumbing([(0, 0.112, -0.020), (0, 0.425, -0.020), (0, 0.425, 0.014)], 0.0107, 'pipe', 8)
            lathe([(0.0145, 0), (0.0145, 0.012), (0.0095, 0.017), (0.0145, 0.028), (0.0140, 0.050), (0, 0.060)], 0, 0.425, 0.012, 'brass', 9, rx=90)
            tube([(0, 0.425, 0.050), (0, 0.423, 0.092), (0, 0.410, 0.114), (0, 0.386, 0.120)], 0.0088, 'brass', 8, ends=False); lathe([(0.0088, 0.391), (0.0118, 0.387), (0.0112, 0.380), (0, 0.381)], 0, 0, 0.120, 'brass', 9)
            cyl(0.0058, 0.034, 0, 0.431, 0.052, 'brass', 6, caps=''); box(0.052, 0.0078, 0.0095, 0, 0.4600, 0.052, 'brass'); [box(0.0095, 0.0078, 0.0212, 0, 0.4600, 0.052 + s * 0.01535, 'brass') for s in (-1, 1)]
            ball(0.0042, 0, 0.3745, 0.120, 'glass', 6, 3, squash=(1, 1.3, 1))
        mark('drips', 0, 0.368, 0.120, high=0.29, every=3.0)
    with seat('pan'), weight(THING):
        lathe([(0.092, 0), (0.137, 0.024), (0.164, 0.066), (0.170, 0.084), (0.160, 0.090), (0.148, 0.074)], col='terracotta', seg=22)
        with numbered(STILL): cyl(0.1505, 0.002, 0, 0.076, 0, 'waterDark', 22, caps='t')
        mark('drinks', 0, 0.078, 0, over=0.078)
    # What it spills runs over the tiles to the hole in the foot of the wall.
    with at(0, TOP + 0.008, 0, rx=-90):
        with numbered(THIN): flat([(x, -z) for x, z in soft([(6.36, -8.74), (6.52, -8.50), (6.86, -8.46), (7.10, -8.60), (7.24, -8.76), (7.365, -8.84), (7.375, -9.04), (7.30, -9.07), (7.02, -9.04), (6.66, -9.09), (6.40, -8.98)])], 0, 'roofWet')


def supply():
    """The green pipe: out of the back of the tank, down, over the roof on half bricks, and along the foot of the wall on clamps."""
    x, wall, floor, tap_x = 7.00, INNER + 0.040, TOP + 0.055 + PIPE, SEATS['roofTap'][0]; r = random.Random(721)
    with numbered(LINE), weight(0.5):
        plumbing([(x, 7.50, -2.32), (x, 7.50, -2.62), (x, floor, -2.62), (x, floor, wall), (x, WALL_PIPE, wall), (DOWN, WALL_PIPE, wall), (DOWN, WALL_PIPE, INNER - 0.05)], PIPE, 'green'); tube([(x, floor, -9.045), (tap_x + 0.09, TOP + 0.055, -9.045)], PIPE, 'green', 7, ends=False); tube([(x, floor, -9.015), (x, floor, -9.075)], 0.0175, 'green', 7)
        cyl(0.016, 0.050, x, 7.12, -2.62, 'brass', 7); box(0.070, 0.014, 0.012, x + 0.018, 7.139, -2.641, 'red')          # a tap with a lever
        for k in range(5): box(0.016, 0.040, 0.057, 6.05 - 2.05 * k, WALL_PIPE - 0.020, INNER + 0.0275, 'metalDark', skip='k')
    with at(DOWN, WALL_PIPE, INNER), weight(0.5): plaster(0.004, -0.004, 0.115, 0.105, 'cementPale', r, 0.007, 12, 0.10, 0.8)          # the hole in the wall is closed round it
    with weight(0.5): [box(0.108, 0.055, 0.112, x + r.uniform(-0.01, 0.01), TOP, z, 'brickRaw', c=0.007, ry=r.uniform(-14, 14), skip='b') for z in (-3.90, -6.90)]


# ---- where one rests, and what grows ---------------------------------------------------------------------------------------

def folds(w, d, layers, thick, col, r):
    """A quilt or a sack folded over and over, in one piece as cloth is: from its ends one sees it turn, from its front the round folds. The top is level."""
    h = thick * 0.47; ends = [w / 2 - thick / 2 - r.uniform(0, 0.012) for _ in range(layers + 1)]; left, right = [], []
    for k in range(layers):          # from the top down, every second layer runs back
        s = 1 if k % 2 == 0 else -1; y = (layers - k - 0.5) * thick; start, stop = -s * ends[k] - (s * thick / 2 if k == 0 else 0), s * ends[k + 1]; over, under = (left, right) if s > 0 else (right, left)
        over += [(start, y + h), (stop, y + h)]; under += [(start, y - h), (stop, y - h)]
        if k < layers - 1: over += [(stop + s * (thick / 2 + h) * math.sin(a), y - thick / 2 + (thick / 2 + h) * math.cos(a)) for a in (0.7, 1.3, 1.85, 2.45)]
    line = left + right[::-1]; rows = [-d / 2 + d * q for q in (0, 0.02, 0.3, 0.55, 0.8, 0.98, 1)]; shift = [r.uniform(-0.005, 0.005) for _ in rows]
    skin([[(x * (0.996 if q in (0, len(rows) - 1) else 1) + shift[q], y, z) for x, y in line] for q, z in enumerate(rows)], col, 'ab', smooth=True)


def bulbs(a, b, drop, n, power):
    """Bulbs on a wire between two points, as over the front half of the terraces (masonry.lights_on_string), each with its own soft light round it: out of doors the page has to be told where they are. Every second one lights for two."""
    line = sag(a, b, drop, n * 2)
    with numbered(AIRY): tube(line[::2], 0.007, 'black', 5, ends=False)
    for k in range(n):
        x, y, z = line[2 * k + 1]; y -= 0.010
        with numbered(AIRY): cyl(0.012, 0.036, x, y - 0.030, z, 'black', 4, caps='')
        lathe([(0, -0.036), (0.024, -0.026), (0.032, -0.002), (0.013, 0.030)], x, y - 0.056, z, 'bulb', 12, glow=3); halo(x, y - 0.056, z, 0.031)
        if k % 2: lamp('point', x, y - 0.15, z, 2 * power, 0.1)


def pole(s, z):
    """What the far end of that wire is tied to: an iron pipe in the corner of the terrace, held to the wall by a band."""
    x = s * (EDGE - 2 * HALF_WALL - 0.085)
    with numbered(SLICK), weight(HIGH): cyl(0.026, 2.05, x, STOREY, z, 'metalDark', 12, caps='t'); box(0.070, 0.034, 0.048, x + s * 0.045, STOREY + 0.24, z, 'metalDark')
    return x


def tin(high, r, col, drip=None):
    """An old oil or paint tin that a plant grows in: square, its corners round, rust creeping up from its foot, a rolled rim and on one of them a run of paint."""
    w = 0.108; c = 0.024; at_ = lambda h, y: [(x * h, y, z * h) for x, z in ((-w + c, w), (w - c, w), (w, w - c), (w, c - w), (w - c, -w), (c - w, -w), (-w, c - w), (-w, w - c))]; stains = [(x, r.uniform(0.012, 0.036), z) for x, _, z in at_(1, 0)]
    skin([at_(1, 0), stains], 'rust', smooth=True); skin([stains, at_(1, high * 0.5), at_(1.012, high * 0.5 + 0.004), at_(1, high * 0.5 + 0.008), at_(1, high - 0.010), at_(1.045, high - 0.006), at_(1.045, high), at_(0.95, high), at_(0.95, high - 0.026)], col, smooth=True)
    with at(0, high - 0.024, 0, rx=-90): flat([(x, -z) for x, _, z in at_(0.96, 0)], 0, 'soil')
    if drip:
        with numbered(THIN): flat([(-0.03, high - 0.012), (0.040, high - 0.012), (0.037, high * 0.80), (0.031, high * 0.775), (0.025, high * 0.80), (0.021, high * 0.88), (0.010, high * 0.885), (0.005, high * 0.66), (-0.001, high * 0.635), (-0.007, high * 0.66), (-0.012, high * 0.86), (-0.026, high * 0.87)][::-1], w + 0.005, drip)


def green_things():
    """Aloe, snake plant and a money plant that hangs over the edge, each in an old tin along the left side of the terrace."""
    r = random.Random(731)
    for z, kind, col, drip in ((-6.90, 'aloe', 'metal', 'ivory'), (-7.45, 'snake', 'cream', None), (-8.00, 'money', 'steelGreen', None)):
        with at(-12.98, STOREY, z, ry=90 + r.uniform(-8, 8)):
            tin(0.30, r, col, drip)
            with at(0, 0.268, 0), weight(0.5):
                if kind == 'aloe':
                    for k in range(6):
                        with at(ry=137.5 * k), at(rx=50 - 5 * k): leaf(0.30 - 0.012 * k, 0.066, 0.55, 'windowGreen', 3)
                elif kind == 'snake':
                    for k in range(6):
                        with at(r.uniform(-0.04, 0.04), -0.004, r.uniform(-0.04, 0.04), ry=137.5 * k), at(rx=r.uniform(3, 14)): leaf(r.uniform(0.36, 0.55), 0.066, 0.25, ('greenDark', 'green')[k % 2], 3)
                else:
                    for a, fall in ((-22, 0.20), (34, 0.13)):
                        with at(ry=a):
                            line = bend([(0, 0.0, 0.02), (0, 0.085, 0.085), (0, 0.035, 0.155), (0, 0.03 - fall, 0.175)], 2)
                            with numbered(AIRY): tube(line, 0.003, 'green', 3, ends=False)
                            for k in range(1, len(line)):
                                with at(*line[k], ry=(-55, 50, -15)[k % 3]), at(rx=70 + 9 * k): leaf(0.092, 0.080, 0.7, 'green', 2)


def pots(where):
    """The pots of place.py that stand where this says yes, with earth in them."""
    for x, y, z, high, seed in ROOF_POTS:
        if where(x, y):
            with weight(0.42): plant(x, y, z, high, 7 if high > 0.65 else 6, seed, r_pot=0.17, wide=0.10); lathe([(0.155, 0.2650), (0, 0.2790)], x, y, z, 'soil', 22)


def rest():
    r = random.Random(730)
    with room(ROOF), part('roofRest', moves=False):
        with seat('roofCharpai'), weight(0.62):
            string_bed(0, 0, 0, 0, pillow=-1); nap(0.417, 0.25)
            with at(0.635, 0.405, 0, ry=2): folds(0.36, 0.70, 3, 0.030, 'quilt', r)
            for sx in (-1, 1): [sheet(0.024, 0.024, sx * 0.9700, 0.380, sz * 0.42, 'woodDark', ry=sx * 90, uv=False) for sz in (-1, 1)]          # the end of the rail in each post
        with seat('saucer'), weight(THING):
            lathe([(0.066, 0), (0.108, 0.028), (0.103, 0.031), (0.092, 0.019)], col='terracotta', seg=16)
            with numbered(STILL): cyl(0.0935, 0.002, 0, 0.018, 0, 'waterDark', 16, caps='t')
        droppings([(FLOCK[1][0] + r.uniform(-0.8, 0.8), TOP + 0.004, FLOCK[1][2] + r.uniform(-0.8, 0.8)) for _ in range(7)], r); pots(lambda x, y: y == TOP)


def swelling(w, d, x, y, z, col, turn, n, rise, pull=0.0):
    """Something filled that lies on the floor: a cushion or a mattress, seen from above and from its sides, its seam low down. rise(u, v) says how high it is over that seam; pull draws its four sides in between the corners."""
    p = [-math.cos(math.pi * k / n) for k in range(n + 1)]; m = n + 1; top = [(w / 2 * u * (1 - pull * (1 - v * v)), rise(u, v), d / 2 * v * (1 - pull * (1 - u * u))) for v in p for u in p]; rim_ = [k for k in range(m)] + [k * m + n for k in range(1, m)] + [n * m + k for k in range(n - 1, -1, -1)] + [k * m for k in range(n - 1, 0, -1)]; under = [(q * 0.985, 0, t * 0.985) for q, _, t in (top[i] for i in rim_)]; e = len(rim_)
    with at(x, y, z, ry=turn): add(top + under, [(k + j * m, k + (j + 1) * m, k + 1 + (j + 1) * m, k + 1 + j * m) for j in range(n) for k in range(n)] + [(rim_[k], rim_[(k + 1) % e], m * m + (k + 1) % e, m * m + k) for k in range(e)], col, smooth=True, keep=True)


def tufted(u, v):
    """The height of a thin mattress: flat on top, round at its edge."""
    return 0.012 + 0.030 * ((1 - u ** 12) * (1 - v ** 12)) ** 0.5


def mat():
    """A flat woven mat with two bands and a fringe, on it a thin mattress of cotton, a bolster and a cushion."""
    r = random.Random(732)
    with seat('mat'), weight(0.55):
        box(1.80, 0.008, 1.18, 0, 0, 0, 'clothBlue', c=0.003, skip='b')
        with numbered(THIN):
            for x in (-0.86, -0.81, 0.79, 0.84): panel((x, 0.012, 0.588), (1, 0, 0), (0, 0, -1), 0.026, 1.176, 'clothCream')
        with numbered(LINE), at(rx=-90): threads([((s * 0.898, q, 0.0045), (s * (0.940 + r.uniform(-0.008, 0.008)), q + r.uniform(-0.010, 0.010), 0.0035)) for s in (-1, 1) for q in [-0.57 + 0.076 * k for k in range(16)]], 0.008, 'clothCream')
        swelling(1.42, 0.92, 0.10, 0.008, 0, 'clothCream', 0, 8, tufted)
        with numbered(THIN): [cyl(0.011, 0.002, 0.10 + a * 0.42, 0.0520, b * 0.26, 'jute', 7, caps='t') for a in (-1, 0, 1) for b in (-1, 1)]          # the knots that hold its cotton
        with at(-0.715, 0.077, 0.02, ry=3): lathe([(0, -0.398), (0.020, -0.402), (0.046, -0.392), (0.063, -0.370), (0.0685, -0.335), (0.069, -0.27), (0.069, 0.27), (0.0685, 0.335), (0.063, 0.370), (0.046, 0.392), (0.020, 0.402), (0, 0.398)], col='rug', seg=20, rx=90)
        swelling(0.38, 0.38, 0.575, 0.046, -0.14, 'clothRed', -14, 8, lambda u, v: 0.010 + 0.084 * ((1 - u * u) * (1 - v * v)) ** 0.9, 0.07); nap(0.050, 0.2)


def terraces():
    with room(ROOF), part('terraceLeft', moves=False):
        mat(); green_things(); pots(lambda x, y: x < 0 and y == STOREY); z = -5.2; x = pole(-1, z); far = (-BESIDE_STAIRS + 0.025, STOREY + 2.86, -8.55); bulbs((x, STOREY + 2.0, z), far, 0.42, 7, 1.8); eye(*far, -1)
    with room(ROOF), part('terraceRight', moves=False): pots(lambda x, y: x > 0 and y == STOREY); z = -8.8; x = pole(1, z); far = (TOWER + 0.03, STOREY + 2.9, -5.0); bulbs(far, (x, STOREY + 2.0, z), 0.42, 7, 1.8); eye(*far, 1)


def eye(x, y, z, s):
    """The iron eye in the wall that the other end of the wire is tied to. s: the side the wall looks to."""
    with numbered(AIRY), at(x, y, z, ry=90 * s): tube([(0, 0.006, -0.045), (0, 0.004, 0.004), (0, -0.014, 0.008)], 0.005, 'metalDark', 4)


# ---- the roof of the low wing ----------------------------------------------------------------------------------------------

def wing_roof():
    """Older tiles than on the house, a brick wall with a cap of cement only towards the yard, low upstands where the neighbours' walls begin, and the channel that takes the rain of the big roof across to a spout."""
    x0, x1, z0, z1, floor, top = WING; r = random.Random(740); cx, cz = CHANNEL; t = 2 * HALF_WALL; cap = 0.055
    with part('wingRoof', moves=False), weight(EDGING):
        with weight(LAID_DOWN): panel((x0, floor, z1), (1, 0, 0), (0, 0, -1), x1 - x0, z1 - z0, 'wingTile')
        with at(x1 - HALF_WALL, floor, 0, ry=90):          # along x here lies -z of the world
            a, b, h = -z1, -z0, top - floor - cap; panel((a, 0, HALF_WALL), (1, 0, 0), (0, 1, 0), b - a, h, 'brickOld', [(-cz - a - 0.064, -0.001, -cz - a + 0.064, 0.115)]); panel((b, 0, -HALF_WALL), (-1, 0, 0), (0, 1, 0), b - a, h, 'brickOld', [(b + cz - 0.065, -0.001, b + cz + 0.065, 0.100)])
            under_stone(a, b, h, 'cementPale'); cuts = (a, 10.95, 12.62, b); chips = (((10.02, 0.13, 1),), ((11.95, 0.20, -1),), ())
            for k in range(3): worn_stone(cuts[k] + 0.0015, cuts[k + 1] - 0.0015, h, cap - 0.001 * (k % 2), r, chips[k], 'cementPale', 0.004)
            with at(-cz, 0.056, HALF_WALL): spout(0.38, 2 * HALF_WALL + 0.02)
        up = [(0.0, 0.155), (0.055, 0.150), (0.085, 0.120), (0.092, 0.030), (0.125, 0.002)]
        with at(x0, floor, 0, ry=90): skin([[(q, h, z) for z, h in up] for q in (-z1, -z0)], 'cement', closed=False, keep=True)
        with at(0, floor, z0): skin([[(q, h, z) for z, h in up] for q in (x0, x1 - t)], 'cement', closed=False, keep=True)
        with at(0, floor, z1, ry=180): fillets(-x1 + t, 7.58, ()); fillet(7.82, -x0 - 0.09)
        with at(x1 - t, floor, 0, ry=-90): fillets(z0 + 0.12, z1, (cz,))
        # The channel: a dark damp bottom between two round lips of cement, round one corner.
        line = lambda s, h: [(cx + s, floor + h, z1 + 0.02), (cx + s, floor + h, cz + s), (x1 - t - 0.002, floor + h, cz + s)]
        with numbered(THIN): skin([line(s, 0.006) for s in (0.060, -0.060)], 'gutter', closed=False, keep=True)
        for s in (-1, 1): skin([line(s * q, h) for q, h in ((0.058, 0.004), (0.066, 0.020), (0.084, 0.021), (0.098, 0.002))][::-s], 'cement', closed=False, keep=True)
        fallen([(cx + 0.02, floor + 0.007, -11.4), (cx - 0.03, floor + 0.007, -13.2), (-5.1, floor + 0.007, cz + 0.02), (-2.3, floor + 0.007, cz - 0.02), (-2.05, floor + 0.007, cz + 0.03), (-1.95, floor + 0.002, -10.0), (-2.02, floor + 0.002, -9.72)], r); mended(-3.55, -12.75, floor, 0.80, 0.60, 15, r)


# ---- the gas heater --------------------------------------------------------------------------------------------------------

DRUM, GAP = 0.215, math.radians(21.5)        # its radius; half as wide as the opening before the fire


def bent(r, a, b, y0, y1, col, n=8, inwards=False):
    """A piece of sheet bent round the drum, from one angle to the other. 0 looks to +z."""
    ways = [a + (b - a) * k / n for k in range(n + 1)]; rings = [[(r * math.sin(w), y, r * math.cos(w)) for w in ways] for y in (y0, y1)]
    skin(rings[::-1] if inwards else rings, col, closed=False, smooth=True, keep=True)


def heater_body():
    """A round tin drum on three legs. At its foot an opening, and behind it, on a burner, a half ring of blue flames and one warm one."""
    r = random.Random(750); R = DRUM; full = 2 * math.pi
    for a in (30, 150, 270):
        with at(ry=a), at(0.185, 0, 0): box(0.005, 0.101, 0.032, 0.006, 0.002, 0, 'metalDark', skip='tb'); box(0.042, 0.005, 0.032, -0.012, 0, 0, 'rust', skip='br')
    lathe([(0, 0.100), (R - 0.004, 0.101), (R, 0.130)], col='cream', seg=22); bent(R, GAP, full - GAP, 0.130, 0.220, 'cream', 19)
    with numbered(SLICK): lathe([(R, 0.220), (R, 0.366), (R + 0.005, 0.377), (R, 0.388), (R, 1.118), (R + 0.005, 1.146), (0, 1.185)], col='cream', seg=22)
    # The opening has a rim, and one looks into the dark.
    for y in (0.1275, 0.2145): bent(R + 0.003, -GAP - 0.03, GAP + 0.03, y, y + 0.008, 'metalDark', 4)
    for s in (-1, 1): bent(R + 0.003, s * GAP - 0.02, s * GAP + 0.02, 0.1355, 0.2145, 'metalDark', 1)
    bent(R - 0.008, -math.pi, math.pi, 0.124, 0.236, 'black', 10, True)
    for y, turn in ((0.128, -90), (0.232, 90)):
        with at(0, y, 0, rx=turn): flat([((R - 0.008) * math.cos(k * math.pi / 5), (R - 0.008) * math.sin(k * math.pi / 5)) for k in range(10)], 0, 'black')
    lathe([(0.058, 0.128), (0.058, 0.145), (0.030, 0.146)], 0, 0, 0.075, 'charcoal', 12)
    for k in range(7):
        a = math.radians(-75 + 25 * k); pilot = k == 5; h = 0.026 if pilot else r.uniform(0.034, 0.041); lathe([(0, 0), (0.0090, h * 0.30), (0, h)], 0.050 * math.sin(a), 0.143, 0.075 + 0.050 * math.cos(a), 'amberGlass' if pilot else 'blue', 6, glow=2)
    halo(0, 0.160, 0.215, 0.020); lamp('point', 0, 0.160, 0.265, 1.5, 0.04)
    foot = [0.128 + r.uniform(0.004, 0.030) for _ in range(27)]; skin([[((R + 0.0045) * math.sin(q), y, (R + 0.0045) * math.cos(q)) for q, y in zip([GAP + 0.06 + (full - 2 * GAP - 0.12) * k / 26 for k in range(27)], line)] for line in ([0.112] * 27, foot)], 'rust', closed=False, smooth=True, keep=True)          # it rusts from below
    with numbered(SLICK):          # the hood over the lid; between the two one sees through
        for k in range(3):
            with at(ry=120 * k + 60): box(0.003, 0.034, 0.012, 0.050, 1.176, 0, 'metal', skip='tb')
        lathe([(0.062, 1.207), (0.060, 1.213), (0.044, 1.250)], col='metal', seg=16)


def heater_pipes():
    """What belongs to it and reaches further: the small door that hangs down before the fire, gas with a yellow tap at the foot, cold water from the tank, hot water back into the house, and a thin chimney up the wall with a pointed hat."""
    x, y, z, *_ = SEATS['heater']; back = z - BACKWALL
    with numbered(SLICK), at(0, 0.124, DRUM + 0.002, rx=103): box(0.160, 0.094, 0.003, 0, 0, 0, 'cream', skip='k'); sheet(0.160, 0.094, 0, 0.047, -0.0015, 'metalDark', ry=180, uv=False)
    with numbered(SLICK), weight(0.6):
        box(0.085, 0.100, 0.060, 0, 0.360, DRUM + 0.028, 'metal', c=0.006, skip='k'); lathe([(0.025, 0), (0.024, 0.018), (0.018, 0.022), (0, 0.022)], 0, 0.414, DRUM + 0.057, 'charcoal', 12, rx=90); box(0.006, 0.020, 0.003, 0, 0.416, DRUM + 0.0785, 'ivory', skip='k')
        tube([(0.030, 0.364, DRUM + 0.028), (0.050, 0.290, DRUM + 0.028), (0.045, 0.138, 0.110)], 0.005, 'copper', 5, ends=False)
        plumbing([(-0.285, 0.410, back - 0.01), (-0.285, 0.410, DRUM + 0.028), (-0.040, 0.410, DRUM + 0.028)], 0.0107, 'metalDark'); cyl(0.0155, 0.050, -0.285, 0.410, -0.005, 'brass', 7, rx=90); box(0.012, 0.016, 0.062, -0.285, 0.424, 0.026, 'yellow')
        plumbing([(-0.110, 1.150, 0.0), (-0.110, 1.310, 0.0), (-0.110, 1.310, back - 0.01)], 0.0142, 'cloth', 8)
        lathe([(0.0455, 1.236), (0.0455, 1.570), (0.043, 1.571), (0.043, 2.200)], col='metal', seg=12); lathe([(0.078, 2.246), (0, 2.296)], col='metal', seg=16, caps='b'); [box(0.003, 0.056, 0.012, 0.043 * math.cos(a), 2.192, 0.043 * math.sin(a), 'metal', ry=-math.degrees(a), skip='tb') for a in (0.5, 2.6, 4.7)]
        lathe([(0.0465, 1.888), (0.0465, 1.912)], col='metalDark', seg=12); box(0.024, 0.005, -back - 0.044, 0, 1.8975, (back - 0.044) / 2, 'metalDark', skip='kf')
    # The cold pipe comes through the wall under the edge of the big roof and down beside the window.
    with numbered(LINE), weight(0.5):
        to_x = x - DOWN; high = WALL_PIPE - y; before = back + 0.040
        plumbing([(to_x, high, back - 0.05), (to_x, high, before), (to_x, 1.310, before), (0.110, 1.310, before), (0.110, 1.310, 0), (0.110, 1.150, 0)], PIPE, 'green')
        cyl(0.016, 0.050, 0.350, 1.310, before, 'brass', 7, rz=-90); box(0.070, 0.012, 0.014, 0.393, 1.325, before, 'red')
        for h in (1.62, 2.55): box(0.040, 0.016, 0.057, to_x, h, back + 0.0275, 'metalDark', skip='k')


# ---- the room cooler ------------------------------------------------------------------------------------------------------

def cooler():
    """A cooler of sheet iron that waits for the summer: a green box with dry grass behind wire on a bare zinc tray, a cotton sheet over it and a rope round that. At one corner the sheet has come up."""
    r = random.Random(760); G = 0.330
    for sx in (-1, 1):
        for sz in (-1, 1):
            with at(sx * G, 0, sz * G, s=(-sx, 1, -sz)): skin([[(x, y, z) for x, z in ((0, 0), (0.030, 0), (0.030, 0.004), (0.004, 0.004), (0.004, 0.030), (0, 0.030))] for y in (0, 0.095)], 'rust' if sx * sz > 0 else 'steelGreen')
    for s in (-1, 1): bar((-0.326, 0.0825, s * 0.3135), (0.326, 0.0825, s * 0.3135), 0.025, 0.025, 'steelGreen', 0.002); bar((s * 0.3135, 0.0825, -0.301), (s * 0.3135, 0.0825, 0.301), 0.025, 0.025, 'steelGreen', 0.002)
    box(0.680, 0.180, 0.680, 0, 0.095, 0, 'pipe', c=0.004)
    for sx in (-1, 1):
        for sz in (-1, 1): bar((sx * 0.3075, 0.275, sz * 0.3075), (sx * 0.3075, 0.900, sz * 0.3075), 0.045, 0.045, 'steelGreen')
    lime = [(-0.336, 0.228), (0.336, 0.226), (0.336, 0.236), (0.21, 0.232), (0.10, 0.238), (-0.05, 0.233), (-0.17, 0.241), (-0.336, 0.234)]
    for turn, many, near in ((0, 34, -1), (-90, 32, 1), (90, 8, 0)):          # near: at which end of this side the sheet is up
        with at(ry=turn):
            bar((-0.285, 0.2975, 0.320), (0.285, 0.2975, 0.320), 0.020, 0.045, 'steelGreen', 0.003); sheet(0.575, 0.33, 0, 0.48, 0.304, 'jute', nx=6, shape=lambda u, v: (0, 0, 0.008 * abs(math.sin(3 * math.pi * u))), uv=False)
            with numbered(SLICK), weight(0.35): threads([((-0.285 + 0.0713 * k, 0.318, 0.3225), (-0.285 + 0.0713 * k, 0.64, 0.3225)) for k in range(1, 8)] + [((-0.285, y, 0.3220), (0.285, y, 0.3220)) for y in (0.385, 0.470)], 0.0036, 'metalDark')
            for col in ('lentil', 'cream'):
                stalks = []
                for _ in range(many // 2): x = near * (0.265 - 0.25 * r.random() ** 1.4) if near and r.random() < 0.75 else r.uniform(-0.27, 0.27); y = r.uniform(0.33, 0.62 if near and x * near > 0.10 else 0.43); a = r.uniform(-1.9, 1.9); d = r.uniform(0.014, 0.034); stalks.append(((x - d * math.sin(a), y - d * math.cos(a) * 0.8, 0.3135), (x + d * math.sin(a), y + d * math.cos(a) * 0.8, 0.3135)))
                with numbered(LINE), weight(0.35), at(z=0.0035 * (col == 'lentil')): threads(stalks, 0.0050, col)
            with numbered(THIN): flat(lime, 0.344, 'steel')
    with numbered(THIN): [flat([(x + 0.016 * math.cos(a) * r.uniform(0.6, 1.2), 0.249 + 0.019 * math.sin(a) * r.uniform(0.6, 1.4)) for a in [k * math.pi / 3 for k in range(6)]], 0.348, 'rust') for x in (-0.23, 0.01, 0.23)]          # bolts, and what has run down from them
    cyl(0.012, 0.020, 0.24, 0.122, 0.336, 'brass', 7, rx=90, caps='t'); cover(r)


def cover(r):
    """The cotton sheet: flat on top, where she sits, and down from there in long folds that a rope draws in half way. Its hem is not straight, and one corner is up."""
    many = 7; ways = []
    for k in range(4):
        a = k * math.pi / 2; n, u = Vector((math.sin(a), 0, math.cos(a))), Vector((math.cos(a), 0, -math.sin(a))); ways += [(n + u * (2 * i / (many - 1) - 1), n) for i in range(many)]; ways.append((n + u, Vector((math.sin(a + math.pi / 4), 0, math.cos(a + math.pi / 4)))))
    count = len(ways); out = [(0.9 if k % 2 else -0.2) + r.uniform(-0.25, 0.25) for k in range(count)]; hem = [0.415 + 0.022 * math.sin(k * 0.9) + r.uniform(-0.010, 0.010) for k in range(count)]; lifted = [max(0.0, 1 - (min(k + 1, count - 1 - k) / 3.4) ** 2) for k in range(count)]; edge = [h + 0.115 * l for h, l in zip(hem, lifted)]
    def loop(half, round_, y, deep, up=0.0): return [tuple(c * (half - round_) + n * (round_ + deep * max(o, 0) + up * 0.022 * l) + Vector((0, y if isinstance(y, float) else y[k], 0))) for k, ((c, n), o, l) in enumerate(zip(ways, out, lifted))]
    skin([loop(0.336, 0.030, 0.920, 0), loop(0.349, 0.040, 0.904, 0.004)], 'cloth', 'a')
    with numbered(SLICK):
        skin([loop(0.349, 0.040, 0.904, 0.004), loop(0.347, 0.034, 0.700, 0.024), loop(0.341, 0.030, 0.640, 0.004), loop(0.346, 0.034, [max(0.590, e + 0.012) for e in edge], 0.017, 0.5), loop(0.349, 0.036, edge, 0.021, 1), loop(0.338, 0.034, [e + 0.05 for e in edge], 0.014, 0.3)], 'cloth', smooth=True)          # the hem turned in, and at the corner that is up not further out than the cloth over it, or it would throw its shadow on that
        rope = loop(0.3455, 0.034, 0.640, 0.004); tube([p for k, p in enumerate(rope) if k % (many + 1) in (0, 3, many - 1, many)], 0.0058, 'rope', 4, closed=True)
    with numbered(AIRY): x, y, z = rope[3]; ball(0.012, x, y, z + 0.007, 'rope', 7, 4, squash=(1.3, 1, 0.8)); [tube([(x, y, z + 0.009), (x + s * 0.022, y - 0.045, z + 0.020), (x + s * 0.026, y - 0.125, z + 0.022)], 0.005, 'rope', 5) for s in (-1, 1)]


# ---- the roof light ---------------------------------------------------------------------------------------------------------

def roof_light():
    """A hole in the roof with a kerb of cement, thick glass in it and flat iron bars over that. A lamp is on in the store room below. The glass is what she stands on: one flat face, while the bars let her paws through."""
    r = random.Random(770); X, Z = 0.55, 0.45; c = 0.012
    def loop(more, y, cut=c): x, z = X + more, Z + more; return [(p, y, q) for p, q in ((-x + cut, z), (x - cut, z), (x, z - cut), (x, cut - z), (x - cut, -z), (cut - x, -z), (-x, cut - z), (-x, z - cut))]
    glass, iron = 0.140, 0.1435; skin([loop(0.018, 0.001), loop(0, 0.024)], 'cementDark'); skin([loop(0, 0.024), loop(0, 0.108), loop(-0.011, 0.120), loop(-0.080, 0.121)], 'cement'); skin([loop(-0.074, 0.118), loop(-0.076, iron), loop(-0.100, iron, 0.002), loop(-0.100, 0.100, 0.002)], 'rust')
    for s in (-1, 1): panel((-0.4495 if s < 0 else 0.004, glass, 0.3495), (1, 0, 0), (0, 0, -1), 0.4455, 0.699, 'amberGlass', glow=1)
    panel((-0.004, glass, 0.3495), (1, 0, 0), (0, 0, -1), 0.008, 0.699, 'metalDark')
    with numbered(LINE):
        for k in range(9):
            x = -0.40 + 0.10 * k; end = 0.290 if k == 2 else 0.366; skin([[(x - 0.0125, glass + 0.001, z), (x - 0.0120, glass + 0.007, z), (x + 0.0120, glass + 0.007, z), (x + 0.0125, glass + 0.001, z)] for z in (-0.366, end)], 'metalDark', 'b' if k == 2 else '', closed=False)
        for z in (-0.17, 0.17): box(0.898, 0.0026, 0.025, 0, glass + 0.0009, z, 'metalDark', skip='blr')
        tube([(-0.200, glass + 0.0125, 0.185), (-0.196, glass + 0.0125, 0.372)], 0.005, 'rust', 6); tube([(-0.198 + 0.0145 * math.cos(a), glass + 0.0085 + 0.0095 * math.sin(a), 0.232) for a in [2 * math.pi * i / 7 for i in range(7)]], 0.0024, 'metal', 3, closed=True)          # one bar has rusted through; a rod and some wire hold it
    fallen([(0.31, glass, 0.26), (0.35, glass, -0.30)], r); lamp('area', 0, glass + 0.022, 0, 5, (0.84, 0.64), aim=(0, 1.2, 0)); nap(glass)


def wing_things():
    with part('wingThings', moves=False):
        with seat('heater'), weight(0.75): heater_body()
        with beside('heater'): heater_pipes()
        with seat('sack'), weight(0.8): folds(0.76, 0.50, 3, 0.020, 'jute', random.Random(751)); nap(0.060, -0.35)
        with seat('sack'), weight(0.4), numbered(THIN): [panel((q, 0.0640, 0.236), (1, 0, 0), (0, 0, -1), 0.018, 0.472, 'clothBlue') for q in (-0.26, -0.22)]          # the stripes every jute sack has
        with seat('cooler'), weight(0.65): cooler()
        with seat('roofLight'), weight(0.7): roof_light()
        with seat('wingLantern'), weight(THING):
            with numbered(SLICK): lantern(0, 0, 0, 9); box(0.075, 0.13, 0.010, 0, 0.195, 0.005, 'black', c=0.003)
            with numbered(AIRY): tube([(0, 0.32, 0.009), (0, 1.59, 0.009)], 0.006, 'black', 6)


def build():
    edges(); loft()
    with room(ROOF), part('roofWater', moves=False): tap(); supply()
    rest(); terraces(); wing_roof(); wing_things()
