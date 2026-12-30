# ABOUTME: House C across the road, the low one of pale old brick over the open grocery: worn steps, a stone edge and an iron beam round the opening, the foot of its rolled up shutter, a blue stair door, the shop's board and its cloth rolled up under it.
# ABOUTME: Over them two windows with green louvred shutters, one pair folded open before a lamp, a small shut one, loops of spare cable on a hook, and a roof edge with two rows of holes. The room behind the opening is store.py's.
from pieces import *

# Places of the world along the street, turned into places along this front: 0 is its middle, and x runs to the right as one stands before it.
def here(x): return inside('C', x)


HALF_, TOP_EDGE = (PLOTS['C'][1] - PLOTS['C'][0]) / 2, PLOTS['C'][2]
SHOP, SHOP_HIGH, FLOOR = (here(STORE_DOOR[1]), here(STORE_DOOR[0])), STORE_DOOR[2], STORE['at'][1]
THICK = STORE['at'][2] - FRONTS              # the wall round the opening
MIDDLE = sum(SHOP) / 2
JAMB, PROUD = 0.12, 0.02                     # the stone beside the opening: how wide it is, how far it stands out of the brick
BEAM = (SHOP_HIGH, SHOP_HIGH + 0.20)         # the iron that carries the wall over the opening
SHUTTER = -0.09                              # so far back the shutter runs
DOOR, SOLE, DOOR_TOP, DOOR_IN = (here(1.3), here(0.5)), 0.15, 2.20, 0.10
ROLL, ROLL_R, NAILED = 3.10, 0.060, 3.325     # the shop's cloth, rolled up: its middle, how thick, and the batten its upper edge is nailed to
BAND, UPPER_BAND = (3.94, 4.12), (6.55, 6.75)
OPEN_WINDOW, SHUT_WINDOW, WIDE, SILL, HEAD, WINDOW_IN = 1.70, -1.70, 1.20, 4.60, 5.90, 0.10
SMALL = (0.0, 0.70, 4.85, 5.90)              # the small window: its middle, how wide, from, to
RISE, RING = 0.15, 0.23                      # the flat arches: how much they rise, and the length of the bricks that make them
COURSE, BRICK = 0.052, 0.17                  # the bricks of the pattern 'smallbrick' (shading.js), so that whatever is cut into the wall follows its joints
HOOK_AT = (-0.85, 4.42)
WALL_DEEP, PIERCED, ROOF = 0.23, 0.115, 6.60 # the wall round the roof, half as thick where it has holes, and the floor behind it
# How sharp the light is: somewhat under WALL and HIGH, because the bare wall is most of what this script draws.
LOW, STEPS, LOFTY = 0.58, 0.80, 0.36
HOLES = [(x + 0.2 * k, COURSE * row, x + 0.2 * k + 0.10, COURSE * (row + 2)) for x, row in ((-1.40, 133), (-1.30, 136)) for k in range(14)]
SCAFFOLD = [(x, COURSE * row, x + 0.11, COURSE * (row + 1)) for x, row in ((-0.78, 101), (0.44, 100), (-2.72, 123), (-0.42, 124), (2.61, 123))]          # what the scaffold of the masons has left


# Where the wall is something else than bare brick: from x, from y, to x, to y.
NOT_BRICK = [(SHOP[0] - 0.16, 0, SHOP[1] + 0.16, 2.66), (MIDDLE - 1.8, 2.66, MIDDLE + 1.8, BAND[0]), (DOOR[0] - 0.14, 0, DOOR[1] + 0.14, DOOR_TOP + 0.14), (-9, BAND[0] - 0.01, 9, BAND[1] + 0.01), (-9, UPPER_BAND[0] - 0.01, 9, UPPER_BAND[1] + 0.01), (SHUT_WINDOW - 0.72, SILL - 0.06, SHUT_WINDOW + 0.72, HEAD + RISE + RING), (OPEN_WINDOW - 1.22, SILL - 0.06, OPEN_WINDOW + 1.25, HEAD), (OPEN_WINDOW - 0.72, HEAD, OPEN_WINDOW + 0.72, HEAD + RISE + RING), (-0.50, SMALL[2] - 0.06, 0.50, SMALL[3] + 0.11), *HOLES, *SCAFFOLD]


# ---- a few shapes this house is made of ------------------------------------------------------------------------------------

def bar(x0, x1, y0, y1, z0, z1, col, c=0.0, ends='lr'):
    """A band or a beam along x that lies with its back against something: nothing is drawn there. c cuts its two edges in front. ends: which of them one sees, l or r."""
    along([(y0, z0), (y0, z1 - c), (y0 + c, z1), (y1 - c, z1), (y1, z1 - c), (y1, z0)] if c else [(y0, z0), (y0, z1), (y1, z1), (y1, z0)], x0, x1, col, ends)


def along(side, x0, x1, col, ends='lr'):
    """An outline seen from the side, (y, z) from its foot at the wall round to its top at the wall, drawn out along x."""
    n = len(side); add([(x, y, z) for x in (x0, x1) for y, z in side], [(k, n + k, n + k + 1, k + 1) for k in range(n - 1)] + [tuple(range(n))] * ('l' in ends) + [tuple(range(2 * n - 1, n - 1, -1))] * ('r' in ends), col, keep=True)


def upright(x, y0, y1, wide, z0, z1, col, c=0.0):
    """The same, standing: its middle at x."""
    with at(x, y0, 0, rz=90): bar(0, y1 - y0, -wide / 2, wide / 2, z0, z1, col, c, '')


def brick_face(y0, y1, holes):
    """One storey of the wall in one piece, with holes (from x, from y, to x, to y). Its faces meet corner to corner, so that no light shines through between them."""
    ys = sorted({y0, y1, *[h[i] for h in holes for i in (1, 3) if y0 < h[i] < y1]}); rows = []
    for a, b in zip(ys, ys[1:]):
        x, free = -HALF_, []
        for p, q in sorted((h[0], h[2]) for h in holes if h[1] < (a + b) / 2 < h[3]):
            if p > x: free.append((x, p))
            x = max(x, q)
        rows.append(free + [(x, HALF_)] * (x < HALF_))
    ids, f = {}, []; corner = lambda x, y: ids.setdefault((round(x, 4), round(y, 4)), len(ids)); ends = [sorted({x for r in rows[max(k - 1, 0):k + 1] for s in r for x in s}) for k in range(len(ys))]
    for k, row in enumerate(rows):
        for a, b in row:
            round_ = [corner(x, ys[k]) for x in ends[k] if a <= x <= b] + [corner(x, ys[k + 1]) for x in reversed(ends[k + 1]) if a <= x <= b]
            if len(round_) == 4: f.append(tuple(round_)); continue
            m = corner((a + b) / 2, (ys[k] + ys[k + 1]) / 2 + 1e-4); f += [(m, p, q) for p, q in zip(round_, round_[1:] + round_[:1])]
    add([(x, y, 0) for x, y in ids], f, 'brickPale', keep=True)


def panelled(w, h, panels, col, stile):
    """The front of an old wooden leaf, its left foot at 0: stiles and rails, and between them panels that stand back in a groove and come forward again. panels: from, to, as heights."""
    holes = [(stile, a, w - stile, b) for a, b in panels]; thick = 0.035; panel((0, 0, 0), (1, 0, 0), (0, 1, 0), w, h, col, holes)
    for x0, y0, x1, y1 in holes:
        rows = [[(x, y, d) for x, y in ((x0 + e, y0 + e), (x1 - e, y0 + e), (x1 - e, y1 - e), (x0 + e, y1 - e))] for e, d in ((0, 0), (0.010, -0.018), (0.016, -0.018), (0.050, -0.004))]
        add([p for r in rows for p in r], [(4 * j + k, 4 * j + (k + 1) % 4, 4 * j + 4 + (k + 1) % 4, 4 * j + 4 + k) for j in range(3) for k in range(4)] + [(12, 13, 14, 15)], col, keep=True)
    for x, way in ((0, 1), (w, -1)): panel((x, 0, -thick if way > 0 else 0), (0, 0, way), (0, 1, 0), thick, h, col)
    panel((0, h, 0), (1, 0, 0), (0, 0, -1), w, thick, col)


def odd_bricks(x, y, wide, rows, r, laid, cols=('brickOne', 'farBrick', 'terracotta'), many=(0, 1, 1, 2)):
    """Single bricks of another firing where the wall was mended. x: their middle; y: the foot of the lowest; wide: so far they are strewn; rows: over so many courses, from the lowest up; many: how many there may be in one. laid: the places that have one already. They keep to the joints."""
    low = round(y / COURSE)
    with numbered(THIN):
        for k in range(rows):
            row = low + k; turned_ = 0.5 * (row % 2)
            for i in sorted({round((x + r.gauss(0, wide / 3)) / BRICK) for _ in range(r.choice(many))}):
                a, b, c, d = (i + turned_) * BRICK + 0.005, row * COURSE + 0.005, (i + turned_ + 1) * BRICK - 0.005, (row + 1) * COURSE - 0.005; col = r.choice(cols)
                if -HALF_ < a and c < HALF_ and not any(p < c and a < q and m < d and b < n for p, m, q, n in NOT_BRICK) and (i, row) not in laid: laid.add((i, row)); flat([(a, b), (c, b), (c, d), (a, d)], 0.004, col)


def rust_run(x, top, long):
    """What the rain has brought down from a rusty iron: two thin lines side by side."""
    with numbered(THIN):
        for a, w, q in ((x - 0.022, 0.010, long), (x + 0.018, 0.007, long * 0.6)): flat([(a - w, top), (a - w * 0.6, top - q * 0.6), (a, top - q), (a + w * 0.7, top - q * 0.7), (a + w, top)], 0.0078, 'rust')


# ---- the wall ------------------------------------------------------------------------------------------------------------

def arch_line(n=8):
    """The line of a flat arch over a window, from its right foot to its left, the middle of its circle, and its radius."""
    half = WIDE / 2; rad = (half * half + RISE * RISE) / (2 * RISE); cy = HEAD + RISE - rad; full = math.asin(half / rad); return [(rad * math.sin(full * (1 - 2 * k / n)), cy + rad * math.cos(full * (1 - 2 * k / n))) for k in range(n + 1)], cy, rad


def flat_arch(x, r):
    """Bricks on edge over a window, and the wall under them that stands back a little: the joiner's frame is straight and the arch is not."""
    line, cy, rad = arch_line(); n = 24; half = len(line) // 2; crown = HEAD + RISE; full = math.asin(WIDE / 2 / rad) * 1.04; place_ = lambda a, q: (x + q * math.sin(a), cy + q * math.cos(a))
    points = [(x + p, y) for p, y in line]; flat([*points[:half + 1], (x + WIDE / 2, crown)], 0, 'brickPale'); flat([*points[half:], (x - WIDE / 2, crown)], 0, 'brickPale')
    flat(points, -0.03, 'brickPale'); m = len(points); add([(a, b, z) for z in (0, -0.03) for a, b in points], [(k, k + 1, m + k + 1, m + k) for k in range(m - 1)], 'brickPale', keep=True)
    for k in range(n):
        g = 0.0035 / rad; a, b = -full + 2 * full * k / n + g, -full + 2 * full * (k + 1) / n - g; z, top = 0.010 - r.uniform(0, 0.004), rad + RING - r.uniform(0, 0.012); q = [place_(a, rad + 0.001), place_(b, rad + 0.001), place_(b, top), place_(a, top)]
        add([(*p, 0.0005) for p in q] + [(*p, z) for p in q], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], r.choice(('brickOne', 'brickOne', 'farBrick')), keep=True)


def nook(x0, y0, x1, y1, deep=0.08):
    """A hole that somebody forgot to close: what one sees in it is dark."""
    with at((x0 + x1) / 2, 0, 0): w = (x1 - x0) / 2; reveal(-w, w, y0, y1, deep, 'brickPale'); panel((-w, y0, -deep), (1, 0, 0), (0, 1, 0), 2 * w, y1 - y0, 'black')


def wall():
    """The face of the house with everything that is cut into it, and the edge of its roof."""
    seam = ROLL + 0.02; crown = HEAD + RISE; r = random.Random(301)
    with weight(LOW): brick_face(0, seam, [(SHOP[0] - JAMB, 0, SHOP[1] + JAMB, SHOP_HIGH), (SHOP[0], SHOP_HIGH, SHOP[1], BEAM[1] - 0.05), (DOOR[0], 0, DOOR[1], DOOR_TOP)])
    with weight(LOFTY):
        brick_face(seam, TOP_EDGE - 0.06, [*[(x - WIDE / 2, SILL, x + WIDE / 2, crown) for x in (OPEN_WINDOW, SHUT_WINDOW)], (SMALL[0] - SMALL[1] / 2, SMALL[2], SMALL[0] + SMALL[1] / 2, SMALL[3]), *HOLES, *SCAFFOLD])
        [flat_arch(x, r) for x in (OPEN_WINDOW, SHUT_WINDOW)]; [nook(*h) for h in SCAFFOLD]
        for y0, y1 in (BAND, UPPER_BAND): bar(-HALF_, HALF_, y0, y1, 0, 0.012, 'cementPale', 0.004)
        for x0, y0, x1, y1 in HOLES: reveal(x0, x1, y0, y1, PIERCED, 'brickPale')
        box(2 * HALF_, 0.08, WALL_DEEP + 0.04, 0, TOP_EDGE - 0.08, -WALL_DEEP / 2, 'cementPale', c=0.012, skip='lr')
    # The roof behind that edge, for whoever looks down on it from the roofs across the road.
    with weight(FAR_OFF): deep = BACKS - FRONTS; panel((-HALF_, ROOF, -WALL_DEEP), (1, 0, 0), (0, 0, -1), 2 * HALF_, deep - WALL_DEEP, 'cementDark'); panel((HALF_, ROOF, -WALL_DEEP), (-1, 0, 0), (0, 1, 0), 2 * HALF_, TOP_EDGE - 0.08 - ROOF, 'brickPale', [(HALF_ - h[2], h[1] - ROOF, HALF_ - h[0], h[3] - ROOF) for h in HOLES]); box(2 * HALF_, TOP_EDGE - 0.1 - ROOF, WALL_DEEP, 0, ROOF, -deep + WALL_DEEP / 2, 'brickPale', skip='blr')


def weather():
    """What water and masons have done: odd bricks where the wall was mended, a skim of cement at its foot against the damp, runs below the sills and the hook."""
    r, laid = random.Random(302), set()
    with weight(LOW):
        odd_bricks(-1.74, 0.94, 0.5, 9, r, laid); odd_bricks(2.86, 1.40, 0.3, 8, r, laid); odd_bricks(-1.9, 2.50, 0.6, 6, r, laid)
        for x0, x1 in ((-HALF_, DOOR[0]), (DOOR[1], SHOP[0] - JAMB), (SHOP[1] + JAMB, HALF_)): along([(0, 0), (0, 0.014), (0.312, 0.014), (0.326, 0.008), (0.332, 0)], x0, x1, 'cement', 'l' * (x0 == DOOR[1]) + 'r' * (x1 == DOOR[0]))
        # Where the wall stays wet the longest, under a ledge and close over the ground, single bricks have gone dark.
        for x, y, wide in ((-1.75, 0.40, 0.55), (2.86, 0.32, 0.4)): odd_bricks(x, y, wide, 3, r, laid, ('dust',), (1, 2))
    with weight(LOFTY):
        for x, y in ((-2.0, UPPER_BAND[0]), (1.2, UPPER_BAND[0]), (2.7, UPPER_BAND[0]), (-2.4, TOP_EDGE - 0.08), (2.3, TOP_EDGE - 0.08), (SHUT_WINDOW, SILL - 0.05), (OPEN_WINDOW, SILL - 0.05), (-2.6, BAND[0]), (2.75, BAND[0])): odd_bricks(x, y - 0.17, 0.9, 3, r, laid, ('dust', 'dust', 'brickOne'), (1, 2, 3))
        odd_bricks(-2.6, 4.20, 0.7, 7, r, laid); odd_bricks(0.60, 6.05, 0.7, 9, r, laid); odd_bricks(2.60, 6.78, 0.8, 11, r, laid); odd_bricks(-2.3, 6.90, 0.8, 7, r, laid)
        for x in (OPEN_WINDOW, SHUT_WINDOW): [odd_bricks(x + e * 0.62, SILL - 0.46, 0.16, 8, r, laid, ('dust',), (1, 1, 2)) for e in (-1, 1)]          # off the ends of a sill the water runs down the wall
        rust_run(HOOK_AT[0], HOOK_AT[1] - 0.075, 0.24)


# ---- the shop's opening --------------------------------------------------------------------------------------------------

def worn_step(z0, z1, high, joints, r, over):
    """A low step of three stones, hollow in the middle of its front edge, where everybody treads. over: so far it goes beyond the opening at both ends."""
    c = 0.014; ends = [SHOP[0] - over, *joints, SHOP[1] + over]
    for a, b in zip(ends, ends[1:]):
        a, b = a + 0.0025, b - 0.0025; n = 4; h = high - r.uniform(0, 0.003); v = []
        for i in range(n + 1):
            x = a + (b - a) * i / n; d = 0.011 * math.exp(-((x - MIDDLE) / 0.75) ** 2); q = 1.6 if i in (0, n) else 1; v += [(x, 0, z1), (x, h - d - c * 1.1 * q, z1), (x, h - d - 0.002 * q, z1 - c * 1.3 * q), (x, high - 0.001, z0)]
        add(v, [(4 * i + k, 4 * i + 4 + k, 4 * i + 5 + k, 4 * i + 1 + k) for i in range(n) for k in range(3)], 'stone', keep=True); add([*v[:4], (a, 0, z0), *v[-4:], (b, 0, z0)], [(4, 0, 1, 2, 3), (5, 9, 8, 7, 6)], 'stone', keep=True)


def opening():
    """The hole in the wall that is the shop: stone at both sides, an iron beam over it, and what one sees of the shutter while it is up."""
    r = random.Random(303)
    with weight(STEPS): worn_step(0, 0.18, FLOOR, (0.05, 1.32), r, 0.020); worn_step(0.16, 0.35, 0.08, (-0.18, 0.98), r, 0.028)
    with weight(LOW):
        for s, x in ((-1, SHOP[0]), (1, SHOP[1])):
            # From the brick round the front to the inside of the opening.
            c = 0.012; line = [(x + s * JAMB, 0), (x + s * JAMB, PROUD - 0.006), (x + s * (JAMB - 0.006), PROUD), (x + s * c, PROUD), (x, PROUD - c), (x, -THICK)]; n = len(line); add([(a, y, z) for y in (0, SHOP_HIGH) for a, z in line], [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)] if s < 0 else [(k + 1, k, n + k, n + k + 1) for k in range(n - 1)], 'stone', keep=True)
            with numbered(THIN), weight(0):
                for y in (0.52, 0.99, 1.51, 1.96): bar(*sorted((x + s * 0.012, x + s * (JAMB - 0.006))), y, y + 0.005, PROUD, PROUD + 0.0035, 'cementDark', ends=''); panel((x - s * 0.0035, y, -0.058 if s > 0 else PROUD - c), (0, 0, s), (0, 1, 0), 0.058 + PROUD - c, 0.005, 'cementDark')
    a, b = BEAM; x0, x1 = SHOP[0] - 0.15, SHOP[1] + 0.15
    with numbered(SLICK), weight(LOW):
        along([(a, -0.075), (a, 0.026), (a + 0.012, 0.026), (a + 0.018, 0.008), (b - 0.018, 0.008), (b - 0.012, 0.026), (b, 0.026), (b, 0)], x0, x1, 'rustDark')
        for x in (x0 + 0.06, x0 + 0.13, x0 + 0.20, x1 - 0.06, x1 - 0.13, x1 - 0.20): cyl(0.013, 0.009, x, a + (0.06 if round((x - x0) * 100) % 2 else 0.14), 0.007, 'rust', 6, rx=90, caps='t')
        # The slit behind the beam, where the shutter goes up to its roll in the room.
        with weight(0): panel((SHOP[0], a + 0.10, -THICK + 0.004), (1, 0, 0), (0, 0, 1), SHOP[1] - SHOP[0], THICK - 0.079, 'black'); panel((SHOP[0], a - 0.001, -THICK + 0.004), (1, 0, 0), (0, 1, 0), SHOP[1] - SHOP[0], 0.10, 'black'); panel((SHOP[1], a, -0.075), (-1, 0, 0), (0, 1, 0), SHOP[1] - SHOP[0], 0.10, 'black'); [panel((x, a, -0.075 if s < 0 else -THICK), (0, 0, s), (0, 1, 0), THICK - 0.075, 0.10, 'black') for s, x in ((-1, SHOP[0]), (1, SHOP[1]))]
        z, long = SHUTTER, SHOP[1] - SHOP[0] - 0.05
        p = 0.075; along([(a - 0.056, z - 0.004), *[q for k in range(2) for q in ((a - 0.050 + (k + 0.10) * p, z + 0.012), (a - 0.050 + (k + 0.78) * p, z + 0.012), (a - 0.050 + (k + 1) * p, z))], (a + 0.098, z - 0.004), (a - 0.056, z - 0.004)], MIDDLE - long / 2, MIDDLE + long / 2, 'shutterGreen', '')
        box(long, 0.058, 0.035, MIDDLE, a - 0.112, z, 'metalDark', c=0.005)
        for s in (-1, 1): cyl(0.008, 0.17, MIDDLE + s * (long / 2 - 0.19) - 0.085, a - 0.075, z + 0.026, 'metal', 7, rz=-90); box(0.022, 0.034, 0.014, MIDDLE + s * (long / 2 - 0.19), a - 0.092, z + 0.023, 'metalDark', c=0.003)
        tube([(MIDDLE - 0.06, a - 0.092, z + 0.014), (MIDDLE - 0.055, a - 0.094, z + 0.042), (MIDDLE + 0.055, a - 0.094, z + 0.042), (MIDDLE + 0.06, a - 0.092, z + 0.014)], 0.006, 'metalDark', 6, ends=False)
    with weight(LOW):
        for s, x in ((-1, SHOP[0]), (1, SHOP[1])):          # the irons it runs in: open towards the shutter
            line = [(0.001, 0.0325), (0.035, 0.0325), (0.035, 0.027), (0.006, 0.027), (0.006, -0.027), (0.035, -0.027), (0.035, -0.0325), (0.001, -0.0325)]; n = len(line); f = [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)] + [(n, n + 1, n + 2, n + 3), (n, n + 3, n + 4, n + 7), (n + 4, n + 5, n + 6, n + 7)]
            with at(x, 0, z - 0.004, s=(1 if s < 0 else -1, 1, 1)): add([(p, y, q) for y in (FLOOR, SHOP_HIGH + 0.012) for p, q in line], [tuple(reversed(k)) for k in f], 'metalDark', keep=True, flip=True)


def rolled_cloth():
    """The cloth that shades the shop at noon: nailed to a batten under the board, rolled up below it round its pole and tied with three tapes, and its two jointed arms folded together against the wall."""
    r = random.Random(304); half = 1.75; ties = (-1.22, 0.06, 1.30); xs = sorted([-half, half, *ties, *[t + e for t in ties for e in (-0.10, 0.10)], -0.86, -0.42, 0.68, 1.60]); out = 0.066; a_, b_ = r.uniform(0, 6), r.uniform(0, 6); ways = (27, 0, -30, -60, -90, -120, -150, -180)
    def side(x, more=0.0):
        """How the cloth lies at x, seen from its end: from the batten down over the roll and round under it to the wall. It is so steep above that nothing stays on it."""
        near = min(abs(x - t) for t in ties); q = ROLL_R * (0.90 if near < 0.02 else 1.0 + 0.05 * math.sin(2.3 * x + a_)) + more; low = ROLL - 0.010 * math.sin(math.pi * (x + half) / (2 * half)) + 0.005 * math.sin(5.1 * x + b_) * (near > 0.02)
        line = [(low + q * (1 + 0.05 * math.sin(3 * math.radians(d) + 1.7 * x)) * math.sin(math.radians(d)), out + q * math.cos(math.radians(d))) for d in ways]; return [(NAILED, 0.012 + more), ((NAILED + line[0][0]) / 2, (0.012 + line[0][1]) / 2 - (0.004 if near > 0.02 else 0) + more * 0.8), *line]
    with numbered(SLICK), weight(LOFTY), at(MIDDLE, 0, 0):
        n = len(ways) + 2; v = [(x, y, z) for x in xs for y, z in side(x)]; m = len(xs); add(v, [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k) for i in range(m - 1) for k in range(n - 1)], 'tarpaulin', smooth=True, keep=True)
        for s in (-1, 1): line = [(s * half, y, z) for y, z in side(s * half)]; add(line, [tuple(range(n))[::s]], 'tarpaulin', keep=True); cyl(0.017, 0.09, s * half - (0.075 if s < 0 else 0.015), ROLL, out, 'metalDark', 8, rz=-90)
        bar(-half + 0.01, half - 0.01, NAILED - 0.012, NAILED + 0.018, 0, 0.016, 'woodDark')
        for t in ties:
            v = [(t + e, y, z) for e in (-0.008, 0.008) for y, z in side(t, 0.0045)]; add(v, [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)], 'rope', smooth=True, keep=True)
        for t, long in ((ties[0], 0.12), (ties[2], 0.09)): y = ROLL - ROLL_R; add([(t - 0.006, y, out), (t + 0.007, y, out), (t + 0.016, y - long, out - 0.012), (t + 0.004, y - long * 0.92, out - 0.012), (t - 0.004, y, out - 0.002), (t + 0.009, y, out - 0.002), (t + 0.018, y - long, out - 0.014), (t + 0.006, y - long * 0.92, out - 0.014)], [(3, 2, 1, 0), (4, 5, 6, 7)], 'rope', keep=True)
    with numbered(SLICK), weight(LOW):
        for s in (-1, 1):
            foot, elbow, tip = (MIDDLE + s * 1.70, 2.765), (MIDDLE + s * 1.10, 2.885), (MIDDLE + s * 1.70, 3.075); box(0.07, 0.12, 0.010, foot[0], foot[1] - 0.06, 0.005, 'rustDark')
            for (x0, y0), (x1, y1), z in ((foot, elbow, 0.018), (elbow, tip, 0.027)):
                with at(x0, y0, z, rz=math.degrees(math.atan2(y1 - y0, x1 - x0))): bar(-0.015, math.hypot(x1 - x0, y1 - y0) + 0.015, -0.015, 0.015, -0.004, 0.004, 'rustDark')
            for x, y in (foot, elbow): cyl(0.011, 0.020, x, y, 0.016, 'metalDark', 6, rx=90, caps='t')


def shop_board():
    """The shop's board: ivory on dark green as its painter left it, a line all round and a flower at each end. It hangs a finger's breadth out of level."""
    w, h, z = 2.20, 0.50, 0.0345
    with at(MIDDLE, 3.35, 0, rz=0.35), numbered(SLICK):
        box(w, h, 0.030, 0, 0, 0.015, 'boardGreen', skip='k')
        for s in (-1, 1): box(0.016, h, 0.012, s * (w / 2 - 0.008), 0, 0.035, 'metalDark', skip='k'); box(w - 0.032, 0.016, 0.012, 0, 0 if s < 0 else h - 0.016, 0.035, 'metalDark', skip='klr')
        with weight(0), numbered(THIN):
            a, b, t = w / 2 - 0.050, h - 0.050, 0.009; panel((-a, 0.05, z), (1, 0, 0), (0, 1, 0), 2 * a, b - 0.05, 'ivory', [(t, t, 2 * a - t, b - 0.05 - t)])
            for s in (-1, 1):
                with at(s * 0.74, h / 2, 0):
                    flat([(0.017 * math.cos(math.pi * k / 4), 0.017 * math.sin(math.pi * k / 4)) for k in range(8)], z, 'ivory')
                    for k in range(5):
                        with at(rz=90 + 72 * k): flat([(0.026, 0), (0.052, -0.024), (0.082, -0.027), (0.098, 0), (0.082, 0.027), (0.052, 0.024)], z, 'ivory')
                    for turn in (-1, 1):          # two leaves on their stalk, towards the end of the board
                        with at(rz=(0 if s > 0 else 180) + 32 * turn): flat([(0.105, 0), (0.135, -0.017), (0.190, 0), (0.135, 0.017)], z, 'ivory')
        word('GROCERY STORE', 0.30, 0, 0.10, z, 'ivory', w - 0.9)


def stair_door():
    """The narrow door that leads straight to the stairs: one leaf of old blue, and a stone before it."""
    m, w, up = (DOOR[0] + DOOR[1]) / 2, DOOR[1] - DOOR[0], DOOR_TOP - SOLE; f, z = 0.055, -DOOR_IN
    with at(m, 0, 0):
        with weight(STEPS): box(0.90, SOLE, 0.30 + DOOR_IN, 0, 0, (0.30 - DOOR_IN) / 2, 'stone', c=0.014, skip='bk')
        with weight(LOW): bar(-w / 2 - 0.13, w / 2 + 0.13, DOOR_TOP, DOOR_TOP + 0.13, 0, 0.010, 'cementPale', 0.004)
    with at(m, SOLE, 0):
        with weight(LOW): panel((-w / 2, 0, 0), (0, 0, -1), (0, 1, 0), DOOR_IN, up, 'brickPale'); panel((w / 2, 0, -DOOR_IN), (0, 0, 1), (0, 1, 0), DOOR_IN, up, 'brickPale'); panel((-w / 2, up, -DOOR_IN), (1, 0, 0), (0, 0, 1), w, DOOR_IN, 'cementPale')
        with weight(0): panel((-w / 2, 0, z - 0.02), (1, 0, 0), (0, 1, 0), w, up, 'black')
        for s in (-1, 1): upright(s * (w / 2 - f / 2 + 0.004), 0, up + 0.004, f, z - 0.02, z + 0.035, 'steelBlue', 0.006)
        bar(-w / 2 + f, w / 2 - f, up - f, up + 0.004, z - 0.02, z + 0.035, 'steelBlue', 0.006, ''); wide, high = w - 2 * f - 0.008, up - f - 0.016; stile = 0.090
        with at(-wide / 2, 0.012, z + 0.018), weight(STEPS):
            panelled(wide, high, ((0.20, 0.66), (0.76, 1.12), (1.22, high - 0.10)), 'doorBlue', stile=stile)
            with numbered(THIN):
                panel((0.004, 0.004, 0.004), (1, 0, 0), (0, 1, 0), wide - 0.008, 0.070, 'steelBlue')          # a strip painted over darker where the feet and the rain hit it
            with numbered(SLICK):
                x = wide - stile / 2; box(0.046, 0.15, 0.006, x, 0.93, 0.004, 'rustDark', c=0.002, skip='k'); tube([(x, 0.955, 0.005), (x, 0.965, 0.038), (x, 1.045, 0.038), (x, 1.055, 0.005)], 0.007, 'rust', 6, ends=False); box(0.15, 0.022, 0.008, x - 0.012, 1.18, 0.006, 'rustDark', c=0.002, skip='k')
                for y in (0.30, 1.05, high - 0.24): cyl(0.010, 0.085, -0.004, y, 0.008, 'rustDark', 7)


# ---- the first floor -----------------------------------------------------------------------------------------------------

def frame_of(w, h, z, col):
    """The frame a window's leaves hang in: only what one sees of it."""
    f = 0.055; [upright(s * (w / 2 - f / 2 + 0.004), -0.004, h + 0.004, f, z - 0.03, z + 0.03, col, 0.005) for s in (-1, 1)]; [bar(-w / 2 + f, w / 2 - f, y, y + f, z - 0.03, z + 0.03, col, 0.005, '') for y in (-0.004, h - f + 0.004)]


def leaf_front(w, h):
    """What one sees of pieces.louvre from the street, in the same measures, for the leaves that nobody ever sees from behind."""
    b, z, n, col = 0.042, 0.015, 9, 'windowGreen'; [upright(x, 0, h, b, -z, z, col, 0.004) for x in (b / 2, w - b / 2)]; middle = h * 0.5
    for y in (0, middle - b / 2, h - b): bar(b, w - b, y, y + b, -z, z, col, 0.004, '')
    v, f = [], []; lean = 0.36; edge = 0.007
    for low, high in ((b, middle - b / 2), (middle + b / 2, h - b)):
        p = (high - low) / n
        for k in range(n): i = len(v); y = low + k * p; v += [(x, q, d) for q, d in ((y - 0.001, z - 0.004 - edge), (y + 0.002, z - 0.003), (y + p * 1.02, z - 0.003 - p * lean * 1.6)) for x in (b, w - b)]; f += [(i, i + 1, i + 3, i + 2), (i + 2, i + 3, i + 5, i + 4)]
    add(v, f, col, keep=True)


def window(x, lean):
    """The hole of a window under its flat arch, down to its sill. lean: how far the sill has sunk at one end, in degrees."""
    with at(x, 0, 0):
        w = WIDE / 2; panel((-w, SILL, 0), (0, 0, -1), (0, 1, 0), WINDOW_IN, HEAD - SILL, 'brickPale'); panel((w, SILL, -WINDOW_IN), (0, 0, 1), (0, 1, 0), WINDOW_IN, HEAD - SILL, 'brickPale'); panel((-w, HEAD, -WINDOW_IN), (1, 0, 0), (0, 0, 1), WIDE, WINDOW_IN - 0.03, 'woodDark')
        box(WIDE + 0.14, 0.050, WINDOW_IN + 0.075, 0, SILL - 0.045, (0.075 - WINDOW_IN) / 2, 'stone', c=0.010, rz=lean, skip='k')


def windows():
    leaf, high, foot = 0.578, 1.26, SILL + 0.022
    window(OPEN_WINDOW, -0.4); window(SHUT_WINDOW, 0.1)
    with at(OPEN_WINDOW, SILL, 0): window_in(WIDE, HEAD - SILL, WINDOW_IN, lit=True, sill=None, curtain='cream')
    # Its shutters are folded back against the wall. The wind has got behind one of them.
    with at(OPEN_WINDOW - WIDE / 2 - 0.010 - leaf, foot, 0.032): leaf_front(leaf, high)
    with at(OPEN_WINDOW + WIDE / 2 + 0.010, foot, 0.032, ry=-12): louvre(leaf, high, slats=18)
    with at(SHUT_WINDOW, SILL, 0):
        frame_of(WIDE, HEAD - SILL, -WINDOW_IN + 0.03, 'woodDark'); w = WIDE / 2
        with weight(0): panel((-w, 0, -WINDOW_IN), (1, 0, 0), (0, 1, 0), WIDE, HEAD - SILL, 'black')
        with at(-w + 0.010, 0.022, -0.022): leaf_front(leaf, high)
        with at(w - 0.010 - leaf * math.cos(math.radians(4)), 0.022, -0.022 + leaf * math.sin(math.radians(4)), ry=4): leaf_front(leaf, high)
    with numbered(SLICK):
        for x, z, s in ((OPEN_WINDOW, 0.030, 1), (SHUT_WINDOW, -0.006, -1)):          # what they turn on
            for e in (-1, 1): [cyl(0.009, 0.07, x + e * (WIDE / 2 + s * 0.006), foot + y, z, 'rustDark', 6) for y in (0.14, high - 0.21)]
        box(0.012, 0.42, 0.012, SHUT_WINDOW - 0.020, foot + 0.42, 0.000, 'rustDark'); box(0.024, 0.075, 0.020, OPEN_WINDOW - WIDE / 2 - 0.30, SILL - 0.055, 0.058, 'rustDark', c=0.004)          # the bolt of the shut pair, and the catch that holds the open leaf
    x, w, low, top = SMALL
    with at(x, low, 0):
        h = top - low; reveal(-w / 2, w / 2, 0, h, 0.085, 'brickPale', 'cementPale'); bar(-w / 2 - 0.12, w / 2 + 0.12, h, h + 0.10, 0, 0.012, 'woodDark', 0.004); bar(-w / 2 - 0.05, w / 2 + 0.05, -0.055, 0, 0, 0.040, 'cementPale', 0.008); frame_of(w, h, -0.055, 'woodDark'); f = 0.055
        with weight(0): panel((-w / 2, 0, -0.084), (1, 0, 0), (0, 1, 0), w, h, 'black')
        with at(-w / 2 + f + 0.004, f + 0.004, -0.045): wide, tall = w - 2 * f - 0.008, h - 2 * f - 0.008; panelled(wide, tall, ((0.075, tall / 2 - 0.035), (tall / 2 + 0.035, tall - 0.075)), 'wood', stile=0.075)
        with numbered(SLICK): box(0.020, 0.11, 0.012, w / 2 - f - 0.045, h * 0.46, -0.040, 'rustDark', c=0.003)


def spare_cable():
    """An iron hook with a cable that comes along the wall from the corner, goes into the house beside the small window, and two loops of what was left over."""
    x, y = HOOK_AT
    with at(x, y, 0):
        hook_plate()
        with numbered(AIRY):
            for z, wide, long, lean in ((0.040, 0.115, 0.130, 0.10), (0.058, 0.105, 0.150, -0.08)):
                n = 14; tube([(wide * math.sin(a) * (1 - 0.15 * math.cos(a)) + lean * long * (1 - math.cos(a)), 0.009 - long * (1 - math.cos(a)), z + 0.006 * math.sin(2 * a)) for a in [2 * math.pi * k / n for k in range(n)]], 0.0065, 'black', 5, closed=True)
            lathe([(0.010, -0.062), (0.021, -0.030), (0.022, -0.012), (0.016, 0.004)], 0.004, 0, 0.049, 'clothCream', 12, caps='b')
            tube(bend([(0.0, 0.070, 0.150), (0.10, -0.02, 0.085), (0.20, -0.06, 0.016), (0.32, 0.10, 0.012), (0.42, 0.36, 0.012), (0.44, 0.60, 0.014), (0.415, 0.66, 0.014), (0.40, 0.63, -0.01)], 2), 0.0055, 'black', 5, ends=False)
    with numbered(AIRY):          # to the corner where the street's cables pass, over the band and up beside the shutter
        tube([(x, y + 0.070, 0.150), (x - 0.14, y - 0.10, 0.09), (x - 0.32, y - 0.205, 0.022), (-1.75, BAND[1] + 0.045, 0.012), (-2.45, BAND[1] + 0.075, 0.012), (-2.98, BAND[1] + 0.055, 0.012), (-3.08, BAND[1] + 0.20, 0.012), (-3.10, 5.4, 0.012), (-3.085, 6.45, 0.020), (-3.11, 6.70, 0.030), (-3.17, 6.86, 0.090)], 0.0065, 'black', 5, ends=False)
        for a, b in ((-1.75, BAND[1] + 0.045), (-2.45, BAND[1] + 0.075), (-3.10, 5.0), (-3.09, 5.9)): box(0.026, 0.026, 0.030, a, b - 0.013, 0.015, 'metalDark')


def build():
    with front('C'):
        with part('acrossCShop', moves=False): opening(); rolled_cloth(); shop_board()
        with part('acrossC', moves=False):
            wall(); weather(); stair_door()
            with weight(LOFTY): windows(); spare_cable()
