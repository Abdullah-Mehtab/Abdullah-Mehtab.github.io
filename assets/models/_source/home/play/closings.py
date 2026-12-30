# ABOUTME: What closes the place on every side: the neighbours' houses in bare brick with nothing on them to hold on to, the iron gate at one end of the street and what one sees through it, the house that stands across the other end.
# ABOUTME: Nobody gets past any of it, and that is a matter of heights and distances (place.py), never of a line one cannot see. tools/escapes.mjs tries.
from pieces import *

THICK = 0.24                                    # how thick the low walls round their roofs are
# These houses are forty years old and not two hundred: they are laid in the large brick of today. Its pattern is 'brick' (shading.js), so long and so high with its joint, every other course half a brick further on.
BRICK, COURSE = 0.245, 0.083
RED, GREY = 'wallShop', 'yardBrick'             # the two colours that have this pattern: the houses on the left, and those on the right
STAINED = {RED: 'farBrick', GREY: 'floorDirt', 'greyPlaster': 'plasterDamp'}  # what each of them turns into where water runs down
# What lies flat on a wall lies so far before it: what has only coloured the bricks, and over it what was smeared or cut into them.
DAMP, POURED = 0.0035, 0.0075
LOFTY = 0.18                                    # how much light walls get higher up than three metres: they have only soft shades there


# ---- bare walls ----------------------------------------------------------------------------------------------------------

def wall(x0, z0, x1, z1, y0, y1, col, bands=(), weights=((3.0, WALL), (99, LOFTY)), holes=()):
    """A bare wall from one place to another, seen by whoever has its start on his left. bands: how high the flush bands of concrete lie that run through it, 0.22 high. They are part of the face and no ledge.
    weights: up to which height it gets how much light. High up a bare wall has only soft shades, and few dots of light are enough for them. holes: openings, from so far along the wall and so high, to so far and so high."""
    cuts = sorted({y0, y1, *[y for b in bands for y in (b, b + 0.22) if y0 < y < y1], *[y for y, _ in weights if y0 < y < y1]}); long = math.hypot(x1 - x0, z1 - z0); along = ((x1 - x0) / long, 0, (z1 - z0) / long)
    for a, b in zip(cuts, cuts[1:]):
        m = (a + b) / 2
        with weight(next(w for y, w in weights if m < y)): panel((x0, a, z0), along, (0, 1, 0), long, b - a, 'cement' if any(q < m < q + 0.22 for q in bands) else col, [(p, max(low, a) - a, q, min(high, b) - a) for p, low, q, high in holes if low < b and high > a])


def before(x0, z0, x1, z1):
    """The frame of such a wall: x runs along it from its start, y is the height, the wall is z 0."""
    return at(x0, 0, z0, ry=math.degrees(math.atan2(z0 - z1, x1 - x0)))


def brick_at(x, y):
    """The middle of the brick that lies at this place of the wall. The pattern goes by the place in the world."""
    p, q = world(0, 0, 0), world(1, 0, 0); start, way = (p.x, q.x - p.x) if abs(q.x - p.x) > 0.5 else (p.z, q.z - p.z); row = math.floor(y / COURSE); half = 0.5 * (row % 2); return ((math.floor((start + x * way) / BRICK + half) - half + 0.5) * BRICK - start) * way, (row + 0.5) * COURSE


_coloured = set()          # which bricks have another colour already


def single(places, col, z, w=BRICK - 0.012, h=COURSE - 0.011):
    """Single bricks of another colour, or the holes that single bricks have left. A brick is coloured once."""
    if z == DAMP: places = [p for p in places if (at_ := tuple(round(q, 2) for q in world(*p, 0))) not in _coloured and not _coloured.add(at_)]
    if not places: return
    v = [(x + a * w / 2, y + b * h / 2, z) for x, y in places for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    with numbered(THIN), weight(0.55): add(v, [tuple(range(k, k + 4)) for k in range(0, len(v), 4)], col, keep=True)


def burnt(x0, x1, y0, y1, n, r, col='farBrick'):
    """Bricks that had too much fire. They come out of one corner of the kiln, so they lie in twos and threes."""
    some = set()
    for _ in range(n):
        x, y = r.uniform(x0, x1), r.uniform(y0, y1); some.add(brick_at(x, y))
        for _ in range(r.choice((0, 1, 1, 1, 2))): some.add(brick_at(min(max(x + r.choice((-1, 0, 1)) * BRICK * 0.9, x0), x1), min(max(y + r.choice((-1, 1)) * COURSE, y0), y1)))
    single(sorted((round(x, 4), round(y, 4)) for x, y in some), col, DAMP)


def skeleton(posts, y0, y1, bands, holes, r, wide=0.22):
    """What one sees of how a bare house was put up: posts that were poured between the bricks and lie flush with them, their edges as uneven as the bricks have left them; the cement that ran out of the boards under every band, in broad tongues; and in rows, at the heights in holes, the holes where
    the beams of the scaffold went in, a few of them filled. posts: their middles, with half a post at each corner of the house."""
    n = max(2, round((y1 - y0) / 2.2)); side = lambda x, s: [(x + s * wide / 2 + r.uniform(-0.014, 0.014), y0 + (y1 - y0) * k / n) for k in range(n + 1)]; dark, filled = [], []
    # A post is a hand wide: with the few dots of the wall round it the light on it would be spots.
    with numbered(THIN), weight(0.32 if y0 > 1 else WALL):
        for x in posts: flat([*side(x, 1), *reversed(side(x, -1))], POURED, 'cement')
        for a, b in zip(posts, posts[1:]):
            a, b = a + wide / 2 + 0.03, b - wide / 2 - 0.03; m = max(1, round((b - a) / 1.7)); free = (b - a) / m
            for y in bands:
                for k in range(m):
                    if r.random() < 0.3: continue
                    w = min(r.uniform(0.35, 1.1), free * 0.92); u = a + k * free + r.uniform(0, free - w); deep = r.uniform(0.05, 0.13); flat([(u, y + 0.006), *[(u + w * (i + 0.5 + r.uniform(-0.3, 0.3)) / 4, y - deep * r.uniform(0.35, 1.0)) for i in range(4)], (u + w, y + 0.006)], POURED, 'cement')          # a little way onto the band: what ends right at the border of two pieces gets the light of neither (sheet.py, cut_marks)
            for y in holes: [(filled if r.random() < 0.25 else dark).append(brick_at(a + free * (k + 0.5 + r.uniform(-0.12, 0.12)), y)) for k in range(m)]
    single(dark, 'black', POURED, 0.112, 0.074); single(filled, 'cement', POURED, 0.128, 0.088)


def mended(x, y, w, h, r):
    """Cement over an old hole. The trowel has drawn it out to four corners, none of them quite true, and its sides are nearly straight."""
    corners = [(a * w / 2 + r.uniform(-0.07, 0.07) * w, b * h / 2 + r.uniform(-0.07, 0.07) * h) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; line = []
    for (a, b), (c, d) in zip(corners, corners[1:] + corners[:1]): line += [(a + (c - a) * t + r.uniform(-0.009, 0.009), b + (d - b) * t + r.uniform(-0.009, 0.009)) for t in (0.05, 0.34, 0.67, 0.95)]
    with numbered(THIN): flat([(x + a, y + b) for a, b in line], POURED, 'cement')


def chase(x, y0, y1, r, wide=0.075):
    """Where somebody has cut a groove for a pipe or a cable and filled it again: a strip of cement up the wall, from one floor to the next."""
    n = max(3, round((y1 - y0) / 0.35)); side = lambda s: [(x + s * wide / 2 + r.uniform(-0.012, 0.012), y0 + (y1 - y0) * k / n) for k in range(n + 1)]
    with numbered(THIN): prism([*side(1), *reversed(side(-1))], 0.012, 0, 0, 0.012, 'cement', caps='f')


def run(x, top, long, wide, r, col=RED):
    """Where water runs down a wall of this colour. On brick whole bricks are darker, two beside each other where it comes from and single ones with gaps further down. On render it is a few strands side by side that get thinner, none as long as the next."""
    if col in (RED, GREY):
        some, n = set(), round(long / COURSE)
        for k in range(n):
            t, y = k / n, top - (k + 0.5) * COURSE; near = brick_at(x, y); beside = brick_at(near[0] + math.copysign(BRICK, x - near[0]), y)
            if r.random() < 1.25 - 0.75 * t: some.add(near)
            if abs(beside[0] - x) < wide / 2 + BRICK * 0.32 and r.random() < 0.95 - 1.5 * t: some.add(beside)
        single(sorted((round(a, 4), round(b, 4)) for a, b in some), STAINED[col], DAMP); return
    w = wide / 3
    for k, q in enumerate(r.sample((0.45, 0.72, 1.0), 3)):
        a, half, end = x + (k - 1) * w * r.uniform(1.0, 1.25), w * r.uniform(0.24, 0.36), top - long * q; low = [(a + half * math.cos(t), end + half * 1.6 * (1 + math.sin(t))) for t in [math.pi * (1 + j / 5) for j in range(6)]]
        with numbered(THIN): flat([(a - half * 1.3, top), *low, (a + half * 1.3, top)], POURED, STAINED[col])


def weeps(x, y, r, long, col=RED):
    """A hole that lets the water out of a wall, and what the water has left below it."""
    x, y = brick_at(x, y); single([(x, y)], 'black', POURED, 0.074, 0.070); run(x, y - 0.045, long, 0.17, r, col)


def bricked_up(x, y, w, h, col):
    """A window that somebody has closed with bricks of another firing: they show, and so do its lintel and the joint all round it."""
    with numbered(THIN):
        flat([(x - w / 2 - 0.02, y - 0.02), (x + w / 2 + 0.02, y - 0.02), (x + w / 2 + 0.02, y + h), (x - w / 2 - 0.02, y + h)], DAMP, 'gutter'); panel((x - w / 2, y, POURED), (1, 0, 0), (0, 1, 0), w, h - 0.03, col)
        flat([(x - w / 2 - 0.17, y + h), (x + w / 2 + 0.15, y + h - 0.01), (x + w / 2 + 0.16, y + h + 0.13), (x - w / 2 - 0.16, y + h + 0.12)], POURED, 'cement')


def climbing(x0, x1, high, r, col, foot=0.0):
    """Damp and splashed dirt at the foot of a wall, everywhere about as high. It runs out at both ends."""
    n = max(6, round((x1 - x0) / 0.16)); waves = [(k, r.uniform(0, 6.3), r.uniform(0.6, 1)) for k in (2, 3, 5, 9)]; line = [(x0 + (x1 - x0) * t, foot + max(0.004, high * min(1, 4 * math.sin(math.pi * t)) * (0.80 + 0.07 * sum(m * math.sin(k * math.pi * t + b) for k, b, m in waves)))) for t in [k / n for k in range(n + 1)]]
    with numbered(THIN): flat([(x1, foot), *reversed(line), (x0, foot)], DAMP, col)


def bared(corner, long, foot, high, r):
    """Where the render has let go of the brick, because the damp gets behind it at a corner of the house: from there it goes down in broken steps, as far along as long says (to the left if that is less than nothing). Its broken edge is pale and as thick as a finger."""
    n = round(abs(long) / 0.15); y, line = high, [(corner, foot + high)]
    for k in range(1, n):
        aim = high * (1 - k / n) ** 0.8; y = aim + r.uniform(-0.05, 0.05) if abs(y - aim) > 0.13 or r.random() < 0.35 else y - r.uniform(-0.01, 0.03); line.append((corner + long * k / n + r.uniform(-0.035, 0.035), foot + max(y, 0.06)))
    way = 1 if long > 0 else -1; line.append((corner + long, foot)); edge = [(x + way * 0.022 * (k > 0), y + 0.030) for k, (x, y) in enumerate(line[:-1])] + [(corner + long + way * 0.05, foot)]
    with numbered(THIN): flat([(corner, foot), *edge], DAMP, 'cementPale'); flat([(corner, foot), *line], POURED, GREY)


SMALL = 0.60                                    # the small windows high up, as wide as high


def high_window(x, y, lit, col):
    """A small window high up in a bare wall, its grille and its pane behind the wall's face, so that there is nothing to hold on to."""
    h = SMALL / 2
    with at(x, y, 0), numbered(SLICK), weight(HIGH):
        reveal(-h, h, 0, SMALL, 0.16, col, 'cement'); sheet(SMALL, SMALL, 0, h, -0.158, 'shade' if lit else 'paneDark', uv=False, glow=2 if lit else 0)
        for s in (-1, 1): box(0.045, SMALL, 0.035, s * (h - 0.0225), 0, -0.138, 'woodDark', skip='tbk'); box(SMALL - 0.09, 0.045, 0.035, 0, 0 if s < 0 else SMALL - 0.045, -0.138, 'woodDark', skip='lrk')
        box(0.030, SMALL - 0.09, 0.025, 0, 0.045, -0.140, 'woodDark', skip='tbk'); [box(0.014, SMALL, 0.014, -h + SMALL * (k + 0.5) / 5, 0, -0.100, 'rustDark', ry=45, skip='tb') for k in range(5)]; [box(SMALL, 0.022, 0.006, 0, q, -0.100, 'rustDark', skip='lr') for q in (0.12, 0.45)]


REAR_PART = (-24.0, 4.7, 3.6)                   # the second house behind the yard is a storey lower from this z on: the top there, and the floor of its roof


# ---- their roofs ---------------------------------------------------------------------------------------------------------

def roof(x0, x1, z0, z1, top, low, inside_=GREY):
    """The roof of a neighbour as one sees it from above: its floor, the low wall round it, and the cap of that, flush with the wall."""
    t = THICK; a, b, c, d = x0 + t, x1 - t, z0 + t, z1 - t
    with weight(LOFTY):
        panel((a, low, d), (1, 0, 0), (0, 0, -1), b - a, d - c, 'cementDark')
        for p, u, long in (((a, low, c), (1, 0, 0), b - a), ((b, low, d), (-1, 0, 0), b - a), ((a, low, d), (0, 0, -1), d - c), ((b, low, c), (0, 0, 1), d - c)): panel(p, u, (0, 1, 0), long, top - low, inside_)
        for p, w, h in (((x0, top, z1), x1 - x0, t), ((x0, top, c), x1 - x0, t), ((x0, top, d), t, d - c), ((b, top, d), t, d - c)): panel(p, (1, 0, 0), (0, 0, -1), w, h, 'cement')


def water_tank(x, y, z, r, high):
    """The blue tank, a smaller one than that of the house."""
    lathe([(r * 0.93, 0), (r, high * 0.05), (r, high * 0.80), (r * 0.84, high * 0.90), (r * 0.42, high * 0.955), (r * 0.40, high), (0, high)], x, y, z, 'tankBlue', 22)


def tin_hatch(x, y, z, turn, col='rust'):
    """The lid over a stair: a low kerb and a tin leaf that lies on it aslant."""
    with at(x, y, z, ry=turn): box(1.0, 0.24, 1.2, 0, 0, 0, 'cementPale', skip='b'); box(0.96, 0.05, 1.18, 0, 0.23, 0, col, rx=5)


def slots(x0, x1, y, n):
    """Upright gaps in a low wall, one to every brick's length."""
    v = [(x0 + (x1 - x0) * k / (n - 1) + a * 0.034, y + b * 0.070, 0.005) for k in range(n) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; add(v, [tuple(range(k, k + 4)) for k in range(0, len(v), 4)], 'black', keep=True)


def on_their_roofs():
    """A few things to a roof and no more. Behind the house nothing stands over 6.45: a camera on the roof looks over all of it to the horizon."""
    W, one, two, L, B, R, D, E = (NEIGHBOURS[k] for k in ('behindWing', 'behindOne', 'behindTwo', 'left', 'leftBehind', 'right', 'rightBehind', 'end'))
    with weight(2 * LOFTY):
        with part('neighbourWingRoof', moves=False):
            y = W[5]; x, z = -3.2, -24.6; [box(0.9, 0.08, 0.11, x, y, z + q, 'brickPale', skip='b') for q in (-0.28, 0.28)]; water_tank(x, y + 0.08, z, 0.45, 1.13); tube([(x + 0.30, y + 0.20, z - 0.32), (x + 0.30, y + 0.16, W[2] + 0.30), (x + 0.30, W[4] + 0.035, W[2] + 0.28), (x + 0.30, W[4] + 0.035, W[2] - 0.05)], 0.028, 'pipe', 5, smooth=False)
            tin_hatch(-6.4, y, -22.5, 0)
            with at(W[0] + THICK + 0.24, y, -19.6, rz=15):          # a string bed that leans at the low wall
                [box(0.05, 0.05, 1.85, 0, h, 0, 'wood') for h in (0.10, 0.88)]; [box(0.040, 1.0, 0.040, 0, -0.02, q, 'wood') for q in (-0.88, 0.88)]; panel((0.012, 0.15, 0.855), (0, 0, -1), (0, 1, 0), 1.71, 0.73, 'cloth')
            with at(0, 0, W[2] + THICK): slots(-6.6, -5.1, W[4] - 0.36, 7)
        with part('neighbourOneRoof', moves=False):
            y = one[5]; x, z, h = 1.9, -24.0, 0.9          # the grille over their courtyard, a faint light under it
            [box(2.1, 0.10, 0.15, x, y, z + s * (h + 0.075), 'cementPale', skip='b') for s in (-1, 1)]; [box(0.15, 0.10, 1.8, x + s * (h + 0.075), y, z, 'cementPale', skip='bfk') for s in (-1, 1)]
            panel((x - h, y + 0.012, z + h), (1, 0, 0), (0, 0, -1), 1.8, 1.8, 'wood', glow=1); [box(0.05, 0.012, 1.8, x - h + 1.8 * (k + 0.5) / 7, y + 0.075, z, 'rustDark', skip='fkb') for k in range(7)]
            zz = -27.2; [box(0.04, 1.2, 0.04, x_, y, zz, 'rust', skip='b') for x_ in (2.3, 4.95)]; tube(sag((2.3, y + 1.17, zz), (4.95, y + 1.17, zz), 0.05, 4), 0.006, 'black', 3)
            for a, w, high, col in ((2.62, 0.72, 0.82, 'clothCream'), (3.45, 0.55, 0.66, 'white'), (4.10, 0.64, 0.78, 'clothBlue')): cloth(lambda u, v: (a + w * u, y + 1.135 - 0.02 * math.sin(math.pi * u) - high * (1 - v) + 0.02 * math.sin(5 * u) * (1 - v), zz + 0.014 + 0.05 * math.sin(7 * u + a) * (1 - v)), 4, 2, col)
            with at(-0.35, y, -28.9): [box(0.06, h_, 0.06, a, 0, b, 'rustDark', skip='tb') for a in (-0.80, 0.80) for b, h_ in ((-0.70, 0.95), (0.70, 1.10))]; box(1.9, 0.025, 1.8, 0, 1.01, 0, 'pipe', rx=-6.1)
        with part('neighbourTwoRoof', moves=False):
            y, low = two[5], REAR_PART[2]; water_tank(7.0, y, -21.4, 0.40, 1.04); tin_hatch(10.6, y, -20.6, 90, 'steelBlue')
            # The rear of this house is a storey lower. Its stair comes up there, in a corner.
            x, z = 12.6, -27.9; box(2.2, 2.18, 2.6, x, low, z, 'greyPlaster', skip='b'); box(2.46, 0.12, 2.86, x, low + 2.18, z, 'cementPale')
            with at(x - 0.35, low, z + 1.3): panel((-0.42, 0, 0.007), (1, 0, 0), (0, 1, 0), 0.84, 1.85, 'rust'); panel((0.62, 1.15, 0.007), (1, 0, 0), (0, 1, 0), 0.42, 0.60, 'shade', glow=2); box(0.94, 0.05, 0.06, 0, 1.85, 0.02, 'woodDark')
        with part('neighbourLeftRoof', moves=False): y = L[5]; tin_hatch(-15.2, y, -7.0, 0); y = B[5]; box(1.6, 0.9, 1.0, -11.2, y, -15.4, 'cementPale', skip='b'); box(0.6, 0.05, 0.6, -11.5, y + 0.9, -15.4, 'rust', skip='b')
        with part('neighbourRightRoof', moves=False): tin_hatch(21.8, R[5], -3.0, 0); y = D[5]; box(1.6, 0.9, 1.0, 16.4, y, -11.4, 'cementPale', skip='b'); box(0.6, 0.05, 0.6, 16.7, y + 0.9, -11.4, 'rust', skip='b')
        with part('endHouseRoof', moves=False): y = E[5]; box(1.8, 0.95, 1.2, 26.4, y, 2.2, 'cementPale', skip='b'); tin_hatch(27.4, y, 8.4, 90, 'pipe')


# ---- the neighbours' bodies, and what makes them real ---------------------------------------------------------------------

LEFT_BANDS, BACK_BANDS, RIGHT_BANDS, END_BANDS = (3.1, 6.4, 10.08), (3.1, 5.95), (3.3, 6.6, 9.68), (3.10, 6.30, 9.68)


def neighbours():
    """Their bodies: every face that is seen from the street, from either yard, from a terrace, a roof or the dome. The other faces touch another house."""
    far, L, B, W = ((99, FAR_OFF),), NEIGHBOURS['left'], NEIGHBOURS['leftBehind'], NEIGHBOURS['behindWing']; one, two, R, D, E = (NEIGHBOURS[k] for k in ('behindOne', 'behindTwo', 'right', 'rightBehind', 'end')); hole = lambda x, y: (x - SMALL / 2, y, x + SMALL / 2, y + SMALL)
    with part('neighbourLeft', moves=False):
        # Over the page's garden wall, on which it stands; over the terrace; behind the terrace and over the wing.
        wall(L[0], L[3], L[1], L[3], GARDEN_WALL, L[4], RED, LEFT_BANDS); wall(L[1], L[3], L[1], L[2], STOREY - 0.1, L[4], RED, LEFT_BANDS); wall(L[1], B[3], B[1], B[3], STOREY - 0.1, B[4], RED, LEFT_BANDS, holes=[hole(0.95, 7.9)]); wall(B[1], B[3], B[1], B[2], WING[4] - 0.1, B[4], RED, LEFT_BANDS, holes=[hole(2.9, 7.75)])
        wall(B[1], B[2], B[0], B[2], 0, B[4], RED, (), far); wall(B[0] + 0.02, B[2], L[0] + 0.02, L[3], 0, L[4], RED, (), far); roof(*L); roof(*B); r = random.Random(42)
        with weight(LOFTY):
            with before(L[0], L[3], L[1], L[3]): skeleton((0.16, 2.95, 4.93), GARDEN_WALL, 10.08, LEFT_BANDS[:2], (4.25, 5.4, 7.35), r); mended(3.9, 4.80, 0.62, 0.34, r); mended(1.1, 2.62, 0.50, 0.33, r); bricked_up(1.55, 7.75, 0.90, 1.15, GREY); run(4.2, 10.08, 1.3, 0.26, r); burnt(0.3, 4.8, 2.1, 7.2, 5, r)
            with before(L[1], L[3], L[1], L[2]): skeleton((0.13, 3.35, 6.25, 9.00), STOREY - 0.1, 10.08, LEFT_BANDS[1:2], (4.75, 5.75, 7.6), r); mended(2.1, 5.15, 0.42, 0.50, r); chase(7.9, STOREY, 6.42, r); mended(4.7, 8.2, 0.60, 0.33, r); weeps(5.2, 9.7, r, 1.9); run(1.6, 10.08, 1.6, 0.30, r); burnt(0.3, 8.9, 3.4, 9.6, 10, r)
            with before(L[1], B[3], B[1], B[3]): skeleton((2.05, 4.96), STOREY - 0.1, 10.08, LEFT_BANDS[1:2], (4.75, 7.6), r); mended(3.5, 5.4, 0.74, 0.42, r); run(0.95, 7.86, 0.9, 0.34, r); burnt(0.2, 4.8, 3.4, 7.2, 5, r); high_window(0.95, 7.9, False, RED)
            with before(B[1], B[3], B[1], B[2]): skeleton((0.13, 4.10, 7.86), WING[4] - 0.1, 10.08, LEFT_BANDS[1:2], (4.6, 5.7), r); chase(1.45, WING[4], 6.42, r); mended(5.7, 5.2, 0.62, 0.40, r); run(2.9, 7.71, 1.0, 0.36, r); weeps(6.4, 9.2, r, 1.4); burnt(0.2, 7.7, 3.3, 7.4, 8, r); high_window(2.9, 7.75, True, RED)
    with part('neighbourWing', moves=False):
        wall(W[0], W[3], W[1] - 0.02, W[3], WING[4] - 0.1, W[4], GREY, (5.0,)); wall(W[1] - 0.02, W[3], W[1] - 0.02, one[3] - 0.10, 0, W[4], GREY, (3.1, 5.0)); wall(W[1], W[2], W[0], W[2], 0, W[4], GREY, (), far); wall(W[0], W[2], W[0], B[2], 0, W[4], GREY, (), far); roof(*W); r = random.Random(43)
        with before(W[0], W[3], W[1] - 0.02, W[3]), weight(LOFTY): skeleton((0.13, 3.75, 6.54), WING[4] - 0.1, 5.0, (5.0,), (4.1,), r); mended(5.2, 3.75, 0.70, 0.34, r); burnt(0.3, 6.4, 3.4, 6.1, 6, r, RED)
        with before(W[1] - 0.02, W[3], W[1] - 0.02, one[3]):
            with weight(LOFTY): skeleton((0.13, 3.10), 3.30, 5.02, (5.0,), (4.2,), r); mended(1.3, 4.47, 0.66, 0.33, r); burnt(0.1, 3.1, 1.2, 6.1, 4, r, RED)
            with weight(WALL): skeleton((0.13, 3.10), 0, 3.12, (3.1,), (), r); mended(2.50, 1.62, 0.33, 0.42, r); skirt(0.0, 3.21, r)
    with part('neighbourBehind', moves=False):
        # The lowest part of these two stands behind the wall of the yard, where nobody sees it.
        hidden = ((1.6, 0.2), (3.0, WALL), (99, LOFTY)); step, down, floor = REAR_PART
        wall(one[0] - 0.03, one[3], one[1], one[3], 0, one[4], RED, BACK_BANDS, hidden); wall(one[1], one[3], one[1], two[3], 0, one[4], RED, BACK_BANDS, hidden); wall(two[0], two[3], two[1], two[3], 0, 3.10, GREY, (2.88,), hidden); wall(two[0], two[3], two[1], two[3], 3.10, two[4], 'greyPlaster')
        wall(two[1], two[2], one[0], two[2], 0, down, RED, (), far); wall(two[1], step, two[1], two[2], 0, down, RED, (), far); wall(two[1], two[3] - 0.02, two[1], step, 0, two[4], RED, (), far); wall(two[1], step, two[0], step, floor, two[4], 'greyPlaster', (), far); wall(two[0], step, two[0], two[2], down, one[4], RED, (5.95,), far); wall(two[0], two[2], one[0], two[2], down, one[4], RED, (), far)
        roof(*one); roof(two[0], two[1], step, two[3], two[4], two[5]); roof(two[0], two[1], two[2], step, down, floor); r = random.Random(44)
        with before(one[0] - 0.03, one[3], one[1], one[3]), numbered(THIN): flat([(0.036, 0.4), (0.246, 0.4), (0.258, 0.95), (0.247, 1.53), (0.030, 1.53), (0.021, 0.98)], DAMP, 'cement')          # its first post, where the yard's wall is broken down and one sees behind it
        with before(one[0] - 0.03, one[3], one[1], one[3]), weight(LOFTY): skeleton((0.14, 3.05, 6.68), 1.5, 5.95, BACK_BANDS, (4.4,), r); single([brick_at(0.5 + 0.55 * k, 5.62) for k in range(11) if k != 5], 'black', POURED, 0.110, 0.066); mended(1.7, 3.95, 0.74, 0.42, r); mended(5.0, 5.05, 0.50, 0.33, r); bricked_up(4.75, 1.95, 0.85, 0.85, GREY); weeps(2.2, 5.2, r, 0.7); burnt(0.2, 6.5, 3.4, 5.5, 8, r)
        with before(two[0], two[3], two[1], two[3]), weight(LOFTY):
            burnt(0.2, 9.0, 1.8, 2.8, 3, r, RED)
            for corner, long, high in ((0.0, 3.6, 1.25), (two[1] - two[0], -2.5, 1.7)): bared(corner, long, 3.10, high, r)
            for x, long, w in ((1.2, 1.1, 0.30), (4.6, 0.6, 0.22), (6.0, 1.4, 0.34), (8.6, 0.8, 0.26)): run(x, 6.29, long, w, r, 'greyPlaster')
    with part('neighbourRight', moves=False):
        # Behind the side yard's own walls nothing is drawn. Before these begin, the house comes down to the garden wall.
        foot = SIDE_WALL - 0.2; wall(R[0], R[2], R[0], R[3], foot, R[4], GREY, RIGHT_BANDS, holes=[hole(5.6, 7.7)]); wall(R[0], SIDE_Z[0], R[0], R[3], GARDEN_WALL - 0.12, foot, GREY); wall(R[0], R[3], R[1], R[3], GARDEN_WALL, R[4], GREY, RIGHT_BANDS); wall(D[0], D[3], R[0], D[3], foot, D[4], GREY, RIGHT_BANDS); wall(D[0], D[2], D[0], D[3], 0, D[4], GREY, RIGHT_BANDS)
        wall(D[1], D[2], D[0], D[2], 0, D[4], GREY, (), far); wall(D[1] - 0.02, R[3], D[1] - 0.02, D[2], 0, D[4], GREY, (), far); roof(*R); roof(*D); r = random.Random(45)
        with weight(LOFTY):
            with before(R[0], R[2], R[0], R[3]): skeleton((0.13, 3.05, 6.75, 8.86), foot, 9.68, RIGHT_BANDS[:2], (4.4, 5.6), r); mended(1.6, 5.0, 0.72, 0.42, r); chase(7.9, 3.4, 6.62, r); run(5.6, 7.66, 0.8, 0.34, r, GREY); weeps(4.2, 9.2, r, 1.6, GREY); burnt(0.3, 8.8, 2.4, 7.4, 9, r, RED); high_window(5.6, 7.7, False, GREY)
            with before(R[0], R[3], R[1], R[3]): skeleton((0.13, 3.38), GARDEN_WALL, 9.68, RIGHT_BANDS[:2], (4.5,), r); mended(1.4, 5.2, 0.50, 0.58, r); run(2.4, 9.68, 1.5, 0.26, r, GREY); burnt(0.3, 3.2, 2.2, 9.4, 3, r, RED)
            with before(D[0], D[3], R[0], D[3]): skeleton((0.13, 3.95), foot, 9.68, RIGHT_BANDS[:2], (6.05,), r); bricked_up(2.55, 4.35, 0.90, 1.15, 'brickPale'); mended(1.1, 5.5, 0.50, 0.42, r); run(3.2, 9.68, 1.8, 0.28, r, GREY); burnt(0.3, 5.4, 6.9, 9.4, 6, r, RED)
            with before(D[0], D[2], D[0], D[3]): skeleton((0.13, 2.45, 5.60, 8.04), 3.5, 9.68, RIGHT_BANDS[1:2], (4.5, 5.7), r); mended(1.4, 2.62, 0.50, 0.33, r); mended(6.7, 5.1, 0.72, 0.42, r); weeps(3.6, 9.2, r, 1.6, GREY); burnt(0.3, 7.9, 2.5, 9.4, 7, r, RED)
        with before(D[0], D[2], D[0], D[3]), weight(WALL): skeleton((0.13, 2.45, 5.60, 8.04), 0, 3.32, RIGHT_BANDS[:1], (), r); climbing(0.40, 3.05, 0.34, r, 'floorDirt'); climbing(6.80, 8.10, 0.30, r, 'floorDirt')
    with part('endHouse', moves=False):
        wall(E[0], E[2], E[0], E[3], ROAD, E[4], RED, END_BANDS, holes=[(x0 - E_LEFT, y0, x1 - E_LEFT, y1) for x0, y0, x1, y1 in OPENINGS]); wall(E[0], E[3], E[1], E[3], 0, E[4], RED, (), far); wall(E[1], E[3], E[1], E[2], 0, E[4], RED, (), far); wall(E[1], E[2], E[0], E[2], 0, E[4], RED, (), far); roof(*E)
        with weight(FAR_OFF): panel((EAST, DEEP_DRAIN - 0.01, LIP), (0, 0, 1), (0, 1, 0), APRON - LIP, ROAD - DEEP_DRAIN + 0.01, 'gutter')          # the end of the drain
    joints()


def skirt(x0, x1, r):
    """Cement thrown on the foot of a wall against the damp, as thick as a finger, its upper rim left as the trowel left it."""
    n = max(4, round((x1 - x0) / 0.35)); prism([(x0, 0), (x1, 0), *[(x1 - (x1 - x0) * k / n, r.uniform(0.27, 0.40)) for k in range(n + 1)]], 0.013, 0, 0, 0.013, 'cementDark', caps='f')


def joints():
    """Where two owners' walls stand a finger apart somebody has thrown mortar in between, so that no rain gets in, and no look through."""
    two, D, R = (NEIGHBOURS[k] for k in ('behindTwo', 'rightBehind', 'right')); near, back, _ = YARD_WALL; steps = ((YARD_X[0] - 0.03, 0.68), (-1.0, 0.98), (-0.45, 1.23), (0.20, 1.43), (1.0, 1.62), (YARD_X[1] + 0.05, None)); v, f = [], []
    # Behind the yard's far wall, a little lower than that wall is at each place: its left end is broken down in steps.
    for (a, y), (b, following) in zip(steps, steps[1:]):
        k = len(v); v += [(a, y, back + 0.03), (b, y, back + 0.03), (b, y + 0.05, two[3] - 0.03), (a, y + 0.05, two[3] - 0.03)]; f.append((k, k + 1, k + 2, k + 3))
        if following: f.append((k + 1, k + 4, k + 7, k + 2))
    with part('neighbourJoints', moves=False), weight(0.3):
        add(v, f, 'cementDark', keep=True); panel((D[0], 0, two[3] - 0.02), (0, 0, 1), (0, 1, 0), D[2] - two[3] + 0.02, two[4], GREY)
        panel((WING[1], 0, WING[2] - 0.002), (-1, 0, 0), (0, 1, 0), 0.02, WING[5], 'cement'); panel((YARD_X[0] + 0.035, 0, WING[2]), (0, 0, -1), (-0.06, 0.05, 0), WING[2] - near, 1.0, 'cement')
        panel((EAST - 0.003, ROAD, R[3] - 0.06), (0, 0, 1), (0, 1, 0), 0.08, GARDEN_WALL - ROAD + 0.02, 'cement'); panel((-EDGE - 0.03, GARDEN_WALL - 0.1, -0.262), (1, 0, 0), (0, 1, 0), 0.035, STOREY - GARDEN_WALL + 0.5, 'cement')
        panel((R[0] - 0.10, SIDE_WALL - 0.13, SIDE_Z[0]), (0.10, 0.03, 0), (0, 0, -1), 1.0, SIDE_Z[0] - R[2], 'cement'); panel((D[0], SIDE_WALL - 0.13, D[3] + 0.10), (1, 0, 0), (0, 0.03, -0.10), R[0] - D[0], 1.0, 'cement')


# ---- iron ----------------------------------------------------------------------------------------------------------------

def square(w, d, c=0.0):
    """The section of a bar of iron, its edges cut if c says so."""
    a, b = w / 2, d / 2; return [(-a, -b), (a, -b), (a, b), (-a, b)] if not c else [(c - a, -b), (a - c, -b), (a, c - b), (a, b - c), (a - c, b), (c - a, b), (-a, b - c), (-a, c - b)]


def round_bar(r, n=7): return [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n)) for k in range(n)]


def bars(some, col, lying=False):
    """Straight irons that belong together, all of them one body, their ends in something. A thin bar that is a body of its own gets one light for all its sides, read from one dot of the sheet, and that dot may lie where another iron covers it: then one bar is black and the next one pale.
    In one body every side of each has its own light from end to end. some: (x, z, from, to, section), and the bars stand; lying: x is their height, and they go from side to side."""
    v, f = [], []
    for x, z, a, b, section in some:
        k, n = len(v), len(section); v += [(long, x + p, z + q) if lying else (x + p, long, z + q) for long in (a, b) for p, q in section]; f += [(k + i, k + n + i, k + n + (i + 1) % n, k + (i + 1) % n) for i in range(n)]
    add(v, f, col)


def rod(x, y0, y1, thick, z, col, turn=45):
    """A square iron bar that stands, its ends in something."""
    box(thick, y1 - y0, thick, x, y0, z, col, ry=turn, skip='tb')


def chain(points, r=0.0055, pitch=0.052, col='metal'):
    """A chain of real links along a line: each stands crosswise to the one before it and holds on to its end."""
    line = [Vector(p) for p in bend(points, 6)]; far = [0.0]
    for a, b in zip(line, line[1:]): far.append(far[-1] + (b - a).length)
    n = max(1, round(far[-1] / pitch)); at_ = lambda d: next((a.lerp(b, (d - p) / max(q - p, 1e-9)) for a, b, p, q in zip(line, line[1:], far, far[1:]) if d <= q + 1e-9), line[-1]); long, wide = pitch / 2 + r, 0.0165
    for k in range(n):
        a, b = at_(far[-1] * k / n), at_(far[-1] * (k + 1) / n); way = (b - a).normalized(); one = way.cross(Vector((0.3, 0.2, 1))).normalized(); two = way.cross(one); side = (one + two).normalized() if k % 2 else (one - two).normalized(); m = (a + b) / 2
        tube([tuple(m + way * (long * p) + side * (wide * q)) for p, q in ((1, 0.40), (0.60, 1), (-0.60, 1), (-1, 0.40), (-1, -0.40), (-0.60, -1), (0.60, -1), (1, -0.40))], r, col, 4, closed=True)


def padlock(x, y, z, lean=8):
    """A brass padlock that hangs by its bow, the top of the bow at the point given."""
    with at(x, y, z, rz=lean): tube([(0.017, -0.052, 0), (0.017, -0.014, 0), (0.009, -0.002, 0), (-0.009, -0.002, 0), (-0.017, -0.014, 0), (-0.017, -0.052, 0)], 0.0045, 'steel', 4, ends=False); box(0.058, 0.050, 0.022, 0, -0.098, 0, 'brass', c=0.004); box(0.006, 0.014, 0.002, 0, -0.092, 0.0115, 'black', skip='k')


def hinge(x, y, z, high, r): cyl(r, high, x, y - high / 2, z, 'rustDark', 8, caps='t')


# ---- the iron gate ---------------------------------------------------------------------------------------------------------

IN_WALL = 0.05                                  # so far behind the edge of the street the leaves hang, over a strip of cement of their own
# The line of its top from the pier (0) to the middle (1), steep round shoulders, and then a long nearly straight rise.
SHOULDER = ((0.0, 0.0), (0.045, 0.24), (0.13, 0.47), (0.28, 0.66), (0.46, 0.80), (0.72, 0.91), (1.0, 1.0))


def gate_top(t):
    """How high the middle of the arch lies at this part of the way from pier to middle."""
    line = bend([(a, b, 0) for a, b in SHOULDER], 5); q = next((p[1] + (n[1] - p[1]) * (t - p[0]) / (n[0] - p[0]) for p, n in zip(line, line[1:]) if p[0] <= t <= n[0] + 1e-9), 1.0); return GATE['low'] + (GATE['high'] - GATE['low']) * q


def gate():
    """Two leaves, shut: a flat frame, a net of thin bars with a thick one at every fourth, cross rails, the round plate where they meet, the chain. She is a hand wider than any gap in it."""
    near, far = GATE['piers']; middle, half = (near + far) / 2, (far - near - GATE['pier']) / 2; r = random.Random(46); col = 'steelGreen'; foot = ROAD + 0.04; top = lambda x: gate_top(1 - x / half); inner, outer = 0.006, half - 0.035
    with part('streetGate', moves=False), numbered(SLICK), at(GATE['x'] - IN_WALL, 0, middle, ry=90):
        rattles(-outer, outer, 0.03)
        for s in (-1, 1):
            with at(s=(s, 1, 1)):
                across = lambda rows, high: [(y, 0, inner + 0.075, outer - 0.075, square(high, 0.030, 0.004)) for y in rows]; n = round((half - 0.09) / GATE['bars']); x0 = inner + 0.055; step = (outer - 0.055 - x0) / n; standing = [(x0 + k * step, k % 4 == 0) for k in range(1, n)]
                # The paint has gone from the feet of whatever is thick: the street is washed against them.
                up = [(x, top(x) - 0.02, foot + r.uniform(0.10, 0.19), square(0.040, 0.040)) for x, thick in standing if thick]; frame = [(outer - 0.040, top(outer - 0.02), foot + 0.17, square(0.080, 0.050, 0.004)), (inner + 0.040, top(inner) - 0.01, foot + 0.13, square(0.080, 0.050, 0.004))]
                with weight(0.8): bars(across((foot + 0.040,), 0.080), 'leather', lying=True); bars([(x, 0, foot if len(wide) > 4 else foot + 0.07, worn, wide) for x, _, worn, wide in frame + up], 'leather')
                with weight(0.52):
                    bars([(x, 0, worn, end, wide) for x, end, worn, wide in frame + up], col); bars(across((0.55, 1.10, 1.65, 2.20, 2.75), 0.050), col, lying=True); bars([(x, 0, foot + 0.07, top(x) - 0.02, round_bar(0.011)) for x, thick in standing if not thick], col)
                    line = [(x, top(x)) for x in [inner + (outer - inner) * (1 - (1 - k / 12) ** 1.5) for k in range(13)]]; rim_ = []
                    for k, (x, y) in enumerate(line): a, b = line[max(k - 1, 0)], line[min(k + 1, 12)]; dx, dy = b[0] - a[0], b[1] - a[1]; q = math.hypot(dx, dy); rim_.append((x - dy / q * 0.040, y + dx / q * 0.040, x + dy / q * 0.040, y - dx / q * 0.040))
                    prism([(a, b) for a, b, _, _ in rim_] + [(a, b) for _, _, a, b in reversed(rim_)], 0.057, 0, 0, 0.0285, col)
                with weight(0.6):
                    for y in (0.35, 1.45, 2.45): hinge(half - 0.015, y, 0, 0.13, 0.020); box(0.16, 0.050, 0.010, half + 0.04, y - 0.025, 0.018, 'rustDark', skip='k')
                    # The bolt that goes down into the road, before the middle upright.
                    x = inner + 0.046; tube([(x, ROAD - 0.02, 0.036), (x, 0.36, 0.036), (x + 0.012, 0.385, 0.040), (x + 0.075, 0.385, 0.052)], 0.008, 'metalDark', 7); [box(0.044, 0.022, 0.024, x, y, 0.0345, 'metalDark') for y in (0.08, 0.28)]
        with weight(0.8):
            y, big = 1.95, 0.47          # the plate, on four short irons
            for a in (0.9, 2.24, 4.04, 5.38): box(0.050, 0.050, 0.020, 0.62 * big * math.cos(a), y + 0.62 * big * math.sin(a) - 0.025, 0.022, 'metalDark', skip='k')
            lathe([(big, 0), (big, 0.021), (big - 0.026, 0.021), (big - 0.029, 0.012), (0, 0.012)], 0, y, 0.031, col, 32, rx=90, smooth=False); lathe([(0.345, 0.011), (0.345, 0.018), (0.315, 0.018), (0.315, 0.011)], 0, y, 0.031, col, 26, rx=90, smooth=False); box(0.010, 2 * big - 0.004, 0.012, 0, y - big + 0.002, 0.050, 'black', skip='k')
            # The chain goes twice round both uprights of the middle. Some of it is left over, and in it hangs the lock.
            chain([(-0.106, 1.047, -0.030), (-0.108, 1.045, 0.000), (-0.080, 1.036, 0.041), (0.0, 1.010, 0.050), (0.080, 1.034, 0.041), (0.108, 1.040, 0.000), (0.106, 1.040, -0.030)])
            chain([(-0.106, 0.990, -0.030), (-0.108, 0.988, 0.000), (-0.082, 0.972, 0.041), (0.0, 0.944, 0.050), (0.080, 0.966, 0.041), (0.108, 0.985, 0.000), (0.106, 0.985, -0.030)]); chain([(0.046, 0.945, 0.052), (0.050, 0.89, 0.060), (0.052, 0.80, 0.050)]); padlock(0.010, 0.952, 0.064)
    gate_walls()


def gate_walls():
    """What the gate hangs on: two piers of old brick with foot, band and cap, and walls beside them that shut the pavement and the strip before the shops, with a small door of sheet steel."""
    near, far = GATE['piers']; x, wide, tall, high = GATE['x'], GATE['pier'], GATE['pier high'], GATE['wall']
    with part('gateWalls', moves=False):
        for z in (near, far):
            with at(x, 0, z), weight(0.5):
                box(wide, tall, wide, 0, 0, 0, 'brickOld', c=0.010, skip='tb'); box(wide + 0.08, 0.20, wide + 0.08, 0, -0.02, 0, 'stone', c=0.016, skip='b'); box(wide + 0.05, 0.08, wide + 0.05, 0, 3.18, 0, 'brickOld')
                box(wide + 0.12, 0.07, wide + 0.12, 0, tall, 0, 'stone', c=0.012); h = wide / 2 + 0.035; add([(-h, tall + 0.07, h), (h, tall + 0.07, h), (h, tall + 0.07, -h), (-h, tall + 0.07, -h), (0, tall + 0.13, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'stone', keep=True)
        with numbered(SLICK), at(x, tall + 0.10, near): cyl(0.050, 0.060, 0, 0, 0, 'metalDark', 12, caps=''); ball(0.13, 0, 0.175, 0, 'shade', 18, 8, glow=2)
        halo(x, tall + 0.275, near, 0.13); lamp('point', x + 0.26, tall + 0.18, near, 9, 0.12)
        # The walls. The small door stands back in the one before the pavement.
        a, b = NEIGHBOURS['left'][3] - 0.045, near - wide / 2 + 0.02; mid, w, h, face = 0.825, 0.85, 2.0, x + 0.12
        with at(face, 0, 0, ry=90), weight(0.5): panel((-b, -0.01, 0), (1, 0, 0), (0, 1, 0), b - a, high - 0.07, 'brickOld', [(b - mid - w / 2, -0.01, b - mid + w / 2, h + 0.01)])
        with at(face, 0, mid, ry=90), weight(0.5):
            reveal(-w / 2, w / 2, 0.004, h, 0.105, 'brickOld', 'stone'); box(w + 0.30, 0.14, 0.03, 0, h + 0.004, 0.0, 'cement', c=0.006, skip='k'); panel((-w / 2, 0, -0.104), (1, 0, 0), (0, 1, 0), w, h, 'black')
            with numbered(SLICK), at(0, 0.035, -0.070): sheet_door(w - 0.03, h - 0.055)
        c, d = far + wide / 2 - 0.02, FRONTS
        with weight(0.5): panel((face, -0.01, d), (0, 0, -1), (0, 1, 0), d - c, high - 0.07, 'brickOld')
        with weight(HIGH):
            for z0, z1 in ((a, b), (c, d)):
                with at(x, 0, (z0 + z1) / 2, ry=90): coping(z1 - z0, 0.08, 0.34, 0.24, 0, high - 0.08, 0)
        with weight(FAR_OFF): [panel((x - 0.12, -0.01, z0), (0, 0, 1), (0, 1, 0), z1 - z0, high - 0.07, 'brickOld') for z0, z1 in ((a, b), (c, d))]


def ribbed(w, h, col, foot, r, pitch=0.135, deep=0.014):
    """Sheet steel with upright ribs, as a press has made them, two fingers wide and a hand apart. Its middle is at 0, its foot at 0. Every fold has corners of its own, or the light would take the whole sheet for one flat face and the ribs would not show.
    foot: the colour that comes through at the bottom, where the paint has gone from it, in one line that is nowhere quite as high as beside it."""
    n = round(w / pitch); p = w / n; line = [(-w / 2, 0.0)]
    for k in range(n): m = -w / 2 + (k + 0.5) * p; line += [(m - 0.029, 0.0), (m - 0.015, deep), (m + 0.015, deep), (m + 0.029, 0.0)]
    line.append((w / 2, 0.0)); folds = list(zip(line, line[1:])); quads = lambda rows: [tuple(range(k, k + 4)) for k in range(0, 4 * rows, 4)]
    add([q for (a, z), (b, y) in folds for q in ((a, 0, z), (b, 0, y), (b, h, y), (a, h, z))], quads(len(folds)), col, keep=True)
    up = [r.uniform(0.035, 0.075) for _ in line]
    with numbered(THIN): add([q for ((a, z), (b, y)), i, j in zip(folds, up, up[1:]) for q in ((a, 0.002, z + 0.006), (b, 0.002, y + 0.006), (b, j, y + 0.006), (a, i, z + 0.006))], quads(len(folds)), foot, keep=True)


def sheet_door(w, h):
    """The leaf of a small steel door: a frame of hollow steel, ribbed sheet in it, a handle, a hasp with its lock, three hinges."""
    r = random.Random(48); t = 0.045; col = 'steelGreen'
    bars([(s * (w - t) / 2, 0, 0, h, square(t, 0.040, 0.004)) for s in (-1, 1)], col); bars([(y, 0, t - w / 2, w / 2 - t, square(t, 0.040)) for y in (t / 2, h - t / 2)], col, lying=True)
    with at(0, t, -0.010): ribbed(w - 2 * t, h - 2 * t, col, 'leather', r)
    for y in (0.25, 1.0, 1.70): hinge(-w / 2 - 0.004, y, 0.018, 0.09, 0.013)
    x = w / 2 - 0.13; tube([(x, 0.98, 0.002), (x, 0.99, 0.050), (x, 1.17, 0.050), (x, 1.18, 0.002)], 0.008, 'metalDark', 6); box(0.16, 0.036, 0.008, w / 2 - 0.060, 1.27, 0.023, 'rust'); padlock(w / 2 - 0.055, 1.276, 0.032, -5)


# ---- what one sees through the gate ----------------------------------------------------------------------------------------

def beyond():
    """The street goes on to a main road, with shut shops and a few lit windows, and two tall lamps. The nearer one throws the shadows of the bars on this side."""
    G = BEHIND_GATE; m0, m1 = G['main road']; cover = -29.0; edge = WEST - 0.10; pier = GATE['piers'][1]
    with part('gateBeyond', moves=False):
        with weight(0.4): panel((edge, ROAD, DRAIN[0]), (1, 0, 0), (0, 0, -1), 0.10, DRAIN[0] - KERB + 0.03, 'cement'); panel((edge, ROAD, pier), (1, 0, 0), (0, 0, -1), 0.10, pier - DRAIN[1], 'cement')
        for a, b, w in ((cover, edge, 0.20), (m1, cover, 0.06)):
            with weight(w):
                panel((a, ROAD, LIP), (1, 0, 0), (0, 0, -1), b - a, LIP - KERB, 'asphalt'); panel((a, 0, KERB), (1, 0, 0), (0, 0, -1), b - a, KERB + 0.24, 'pavement'); panel((a, 0, FRONTS), (1, 0, 0), (0, 0, -1), b - a, FRONTS - LIP, 'cement')
                panel((a, ROAD, KERB), (1, 0, 0), (0, 1, 0), b - a, -ROAD, 'stone'); panel((b, ROAD, LIP), (-1, 0, 0), (0, 1, 0), b - a, -ROAD, 'stone')
        # The drain goes on under the ground there, and what is higher than the road shows its edge.
        with weight(0.22): [panel((edge, y, z), (0, 0, -1), (0, 1, 0), long, -y, col) for y, z, long, col in ((DEEP_DRAIN, DRAIN[1], DRAIN[1] - DRAIN[0], 'black'), (ROAD, pier, pier - DRAIN[1], 'stone'), (ROAD, DRAIN[0], DRAIN[0] - LIP, 'stone'), (ROAD, KERB, 0.10, 'stone'))]; panel((edge, DEEP_DRAIN, DRAIN[1]), (1, 0, 0), (0, 0, -1), 0.10, DRAIN[1] - DRAIN[0], 'waterDark'); panel((edge, DEEP_DRAIN, DRAIN[0] - 0.005), (1, 0, 0), (0, 1, 0), 0.12, ROAD - DEEP_DRAIN, 'black'); panel((WEST + 0.02, DEEP_DRAIN, DRAIN[1] + 0.009), (-1, 0, 0), (0, 1, 0), 0.12, ROAD - DEEP_DRAIN, 'black')          # both reach a little into the drain, behind its edges
        with weight(FAR_OFF):
            z0, z1 = -44.0, 48.0; panel((m0, ROAD, z1), (1, 0, 0), (0, 0, -1), m1 - m0, z1 - z0, 'asphalt'); [panel((m1, ROAD, b), (0, 0, -1), (0, 1, 0), b - a, -ROAD, 'stone') for a, b in ((-0.24, KERB), (LIP, FRONTS))]
            with numbered(THIN): [panel((k * 2.7 - 0.7, ROAD + 0.004, 6.0), (1, 0, 0), (0, 0, -1), 1.4, 0.13, 'white') for k in range(-14, -7)]; [panel(((m0 + m1) / 2 - 0.08, ROAD + 0.006, 3 * k + 1.8), (1, 0, 0), (0, 0, -1), 0.16, 1.8, 'white') for k in range(-14, 15) if k != 1]
            # The nearer lamp stands on a round island in the crossing.
            (x, y, z), (x2, y2, z2) = G['lamps']; lathe([(0.95, 0), (0.95, 0.18), (0, 0.22)], x - 1.35, ROAD, z, 'stone', 12, smooth=False); street_lamp(x - 1.35, z, y, 1.35); street_lamp(x2 - 0.75, z2, y2, 0.75)
        lamp('spot', x, y - 0.03, z, 7000, 0.12, aim=(-17.0, 0, z), spread=30); lamp('point', x2, y2 - 0.05, z2, 200, 0.12); halo(x, y - 0.02, z, 0.16); halo(x2, y2 - 0.02, z2, 0.16)
    with part('gateHouses', moves=False):
        north, south = G['north'], G['south']; near = 0.22
        house_beyond(north[0], 1, 'greyPlaster', near, ((1.35, 2.35, 2.45),), (3.75,), ((1.0, True), (3.2, False)), 3.35, 'shutterGreen')
        house_beyond(north[1], 1, RED, FAR_OFF, ((1.7, 2.7, 2.6), (5.0, 2.5, 2.5)), (7.6,), ((1.6, False), (4.6, False), (7.6, True)), 3.6, 'shutterRust')
        house_beyond(north[2], 1, 'limeGrey', FAR_OFF, ((2.0, 2.8, 2.6), (5.4, 2.4, 2.5)), (), ((1.8, False), (5.2, False)), 3.5, 'shutterGrey')
        house_beyond(south[0], -1, GREY, near, ((3.05, 2.40, 2.5),), (1.0,), ((1.2, False), (3.3, False)), 3.0, 'shutterRust')
        house_beyond(south[1], -1, 'greyPlaster', FAR_OFF, ((1.9, 2.8, 2.6), (6.6, 2.6, 2.5)), (4.3,), ((2.0, True), (4.6, False), (7.0, False)), 3.5, 'shutterGrey')
        house_beyond(south[2], -1, RED, FAR_OFF, ((2.2, 2.6, 2.5), (5.6, 2.8, 2.6)), (), ((2.4, False), (5.6, False)), 3.5, 'shutterGreen')
        # Where one of them is higher than the next, its bare side shows; behind the lower ones the roofs do.
        wall(north[1][1], -0.24, north[1][1], BACKWALL, north[0][2] - 0.1, north[1][2], RED, (6.6,), ((99, FAR_OFF),)); wall(south[1][1], BACKS, south[1][1], FRONTS + 0.06, south[0][2] - 0.1, south[1][2], 'greyPlaster', (), ((99, FAR_OFF),))
        for (x0, x1, top), col in zip(south, (GREY, 'greyPlaster', RED)): roof(x0, x1, FRONTS + 0.06, BACKS, top, top - 0.95, col)


def street_lamp(x, z, high, out):
    """A tall lamp of a main road: a pole that gets thinner, an arm, and a flat head over the asphalt."""
    with at(x, ROAD, z): lathe([(0.13, 0), (0.13, 0.80), (0.085, 0.95), (0.055, high)], col='metalDark', seg=6, smooth=False); tube([(0, high - 0.05, 0), (0.12, high + 0.24, 0), (out * 0.5, high + 0.33, 0), (out - 0.25, high + 0.28, 0)], 0.034, 'metalDark', 5, smooth=False); box(0.62, 0.10, 0.24, out - 0.05, high + 0.20, 0, 'metal'); box(0.46, 0.02, 0.18, out, high + 0.185, 0, 'bulb', glow=3)


def house_beyond(plot, side, col, light, shops, doors, windows, floor, shut):
    """The front of a house behind the gate: shutters that are down, a door, windows upstairs. side: 1 for those that look to +z. Its places count from its left end; shops: middle, width, height; windows: middle, lit. light: those without any are far from everybody and simpler."""
    x0, x1, top = plot; w = x1 - x0; rows = [(floor + 0.85, windows)] + ([(floor + 3.75, [(m, False) for m, _ in windows[:2]])] if top > 8 else [])
    with weight(light), at(x0 if side > 0 else x1, 0, -0.24 if side > 0 else FRONTS, ry=0 if side > 0 else 180):
        panel((0, 0, 0), (1, 0, 0), (0, 1, 0), w, floor - 0.4, col, [(m - a / 2, 0.0, m + a / 2, h) for m, a, h in shops] + [(m - 0.5, 0.0, m + 0.5, 2.2) for m in doors]); panel((0, floor - 0.4, 0), (1, 0, 0), (0, 1, 0), w, 0.22, 'cement')
        cuts = [floor - 0.18, *[y + 2.2 for y, _ in rows[:-1]], top]
        for (y, some), a, b in zip(rows, cuts, cuts[1:]): panel((0, a, 0), (1, 0, 0), (0, 1, 0), w, b - a, col, [(m - 0.5, y - a, m + 0.5, y + 1.15 - a) for m, _ in some])
        for m, a, h in shops:
            with at(m, 0, 0):
                reveal(-a / 2, a / 2, 0, h, 0.12, 'cement')
                if light: slats(a - 0.02, h, shut)
                else: panel((-a / 2, 0, -0.10), (1, 0, 0), (0, 1, 0), a, h, shut); lines(a, h)
                if light: [box(0.05, h, 0.04, s * (a / 2 - 0.025), 0, -0.07, 'metalDark', skip='tbk') for s in (-1, 1)]; box(a - 0.10, 0.06, 0.03, 0, 0.002, -0.070, 'metalDark', c=0.005, skip='klr')
        for m in doors:
            with at(m, 0, 0):
                reveal(-0.5, 0.5, 0, 2.2, 0.12, 'cement'); panel((-0.5, 0, -0.11), (1, 0, 0), (0, 1, 0), 1.0, 2.2, 'woodDark')
                if light: [box(0.36, high, 0.0055, s * 0.24, y, -0.107, 'wood', skip='k') for s in (-1, 1) for y, high in ((0.24, 0.72), (1.12, 0.90))]; box(1.2, 0.14, 0.34, 0, 0, 0.0, 'stone', c=0.012, skip='kb')
        for y, some in rows:
            for m, lit in some:
                with at(m, y, 0):
                    if light: plain_window(1.0, 1.15, 0.10, lit); box(1.16, 0.06, 0.12, 0, 1.18, 0.03, 'cement', skip='k')
                    else: reveal(-0.5, 0.5, 0, 1.15, 0.10, 'cement'); sheet(1.0, 1.15, 0, 0.575, -0.098, 'shade' if lit else 'paneDark', uv=False, glow=2 if lit else 0); box(0.07, 1.15, 0.03, 0, 0, -0.080, 'woodDark', skip='tbk')


def slats(w, h, col):
    """A shutter that is down, its slats a hand and a half high: from here one could not tell finer ones apart. Every slat has corners of its own, so that its slopes keep their own light."""
    n = round(h / 0.17); p = h / n; q = [(-w / 2, w / 2, (k + a) * p, (k + b) * p, z - 0.10, y - 0.10) for k in range(n) for a, b, z, y in ((0, 0.14, 0, 0.022), (0.14, 0.80, 0.022, 0.022), (0.80, 1, 0.022, 0))]
    add([c for x, y, a, b, i, j in q for c in ((x, a, i), (y, a, i), (y, b, j), (x, b, j))], [tuple(range(k, k + 4)) for k in range(0, 4 * len(q), 4)], col, keep=True)


def lines(w, h):
    """The joints of a shutter that is far away, and the bar at its foot."""
    n = round(h / 0.34)
    with numbered(THIN): add([c for k in range(n) for y, high in ((h * k / n, 0.07 if k == 0 else 0.035),) for c in ((-w / 2, y, -0.094), (w / 2, y, -0.094), (w / 2, y + high, -0.094), (-w / 2, y + high, -0.094))], [tuple(range(k, k + 4)) for k in range(0, 4 * n, 4)], 'metalDark', keep=True)


def plain_window(w, h, deep, lit):
    """A window with two shut leaves, each with a bar across, behind the wall's face."""
    t = 0.050; reveal(-w / 2, w / 2, 0, h, deep, 'cement')
    with at(0, 0, -deep):
        sheet(w, h, 0, h / 2, 0.002, 'shade' if lit else 'paneDark', uv=False, glow=2 if lit else 0)
        for s in (-1, 1): box(t, h, 0.040, s * (w - t) / 2, 0, 0.0205, 'woodDark', skip='tbk'); box(w / 2 - t - 0.025, 0.030, 0.026, s * (w / 4 - 0.0125), h * 0.62, 0.015, 'woodDark', skip='lrk')
        box(0.050, h - 2 * t, 0.044, 0, t, 0.022, 'woodDark', skip='tbk'); [box(w - 2 * t, t, 0.040, 0, y, 0.020, 'woodDark', skip='lrk') for y in (0, h - t)]


# ---- the house across the right end ----------------------------------------------------------------------------------------
# One stands in the street and looks at it: x runs to the right, which is +z in the world, and 0 is the middle of its face.

E_LEFT = (NEIGHBOURS['end'][2] - NEIGHBOURS['end'][3]) / 2
WORKSHOP, WALLED, LOW_WINDOW, BALCONY_DOOR = (-0.03, ROAD, 2.77, 2.70), (3.57, ROAD, 5.77, 2.40), (-4.15, 1.20, -3.25, 2.20), (1.72, 3.90, 2.62, 5.95)
# Its five windows: middle, sill, and which one is closed with loose bricks for want of a frame.
WINDOWS, LOOSE_BRICKS = ((-3.70, 4.55), (-1.56, 4.55), (-3.70, 7.60), (-1.56, 7.60), (1.47, 7.60)), 3
OPENINGS = (WORKSHOP, WALLED, LOW_WINDOW, BALCONY_DOOR, *[(x - 0.5, y, x + 0.5, y + 1.2) for x, y in WINDOWS])
POSTS = (E_LEFT + 0.115, -2.95, -0.17, 3.17, -E_LEFT - 0.115)
BALCONY = (1.37, 4.37, 3.90, 0.90)              # from, to, how high its floor lies, how far it stands out


def end_house():
    """A frame of thin concrete with bare brick in it, lived in long before it was finished: only the balcony has ever seen paint. What stands out from it on the far side of the street is there once the camera is past it."""
    r = random.Random(49); E = NEIGHBOURS['end']; face = lambda: at(EAST, 0, (E[2] + E[3]) / 2, ry=-90)
    with part('endHouseFront', moves=False), face():
        with weight(LOFTY):
            for a, b, bands in ((ROAD, 3.10, (3.10,)), (3.32, 6.30, (6.30,)), (6.52, 9.68, (9.68,))): skeleton(POSTS, a, b, bands, (), r, 0.23)
            burnt(-6.0, -4.9, 0.8, 9.0, 4, r); burnt(-2.7, -0.4, 0.8, 3.0, 2, r); burnt(-2.7, -0.4, 5.9, 7.4, 2, r); burnt(3.4, 6.0, 2.9, 9.0, 5, r); burnt(-0.1, 1.2, 3.5, 7.4, 2, r); burnt(-6.0, 6.0, 8.95, 9.6, 2, r)
            for x, y in WINDOWS: run(x + r.uniform(-0.3, 0.3), y - 0.01, r.uniform(0.5, 0.9), 0.26, r)
            run(1.28, 3.74, 0.9, 0.18, r)
        with weight(WALL):
            for a, b, high in ((-6.02, -4.72, 0.24), (-2.80, -0.30, 0.27)): climbing(a, b, high, r, GREY, 0 if b < -3.7 else ROAD)
            workshop_door(r); walled_shop(r); low_window(); missing_meter(r)
        for k, (x, y) in enumerate(WINDOWS):
            with at(x, y, 0), weight(HIGH):
                if k == LOOSE_BRICKS: empty_window(r)
                else: plain_window(1.0, 1.2, 0.12, False)
                box(1.08, 0.06, 0.16, 0, -0.056, -0.050, 'cement', rx=5, skip='kb')
                if x < 0: ledge()
        for x, bent in ((-4.63, False), (-4.43, True)):
            with at(x, 0, 0): thin_pipe(bent)
        with weight(THING): tuft(-5.6, 0, 0.05, r, 0.13, blades=4)
    with part('endHouseTyres', moves=False), seat('tyres'), weight(THING): tyre(0.008, 0, 0.008, 0); tyre(-0.008, 0.196, -0.008, 25)
    with part('endHouseBulb', moves=False), face(): bulb_over_the_tyres()
    with part('acrossEndHouse', moves=False), face():
        balcony(r); grille_lamp((WORKSHOP[0] + WORKSHOP[2]) / 2, 2.90)
        with at(*WINDOWS[4], 0), weight(HIGH): ledge()
    with part('acrossEndDrum', moves=False), seat('drum'), weight(THING): drum()


def ledge(): box(1.24, 0.08, 0.32, 0, 1.32, 0.14, 'cement', skip='k')


def empty_window(r):
    """No frame has ever been bought for this one: bricks lie in it without mortar, as high as somebody could reach."""
    reveal(-0.5, 0.5, 0, 1.2, 0.20, 'cement'); panel((-0.5, 0, -0.198), (1, 0, 0), (0, 1, 0), 1.0, 1.2, 'black'); panel((-0.5, 0, -0.10), (1, 0, 0), (0, 1, 0), 1.0, 0.66, 'brickPale')
    for row, some in ((8, (0, 1, 2, 3)), (9, (0, 1, 2, 3)), (10, (0, 1, 3)), (11, (1,))): [box(0.205, 0.080, 0.11, -0.375 + k * 0.25 + (0.05 if row % 2 else -0.03) * (0 < k < 3), row * 0.0825 + 0.0035 * (k % 2), -0.10 + 0.006 * (k % 2) + 0.012 * (row % 2), r.choice(('terracotta', 'brickPale', 'brickRaw')), ry=r.uniform(-3, 3), skip='kb') for k in some]


def workshop_door(r):
    """The door of a workshop, welded together in a yard: two leaves of ribbed sheet in frames of angle iron, bars over them for the air, a smaller door in the right one, bolts, and a chain through two holes."""
    x0, y0, x1, y1 = WORKSHOP; w, h = x1 - x0, y1 - y0; col = 'steelGreen'; t = 0.050; leaf_ = w / 2 - 0.016; tall = h - 0.075; air = tall - 0.50
    with at((x0 + x1) / 2, y0, 0):
        reveal(-w / 2, w / 2, 0, h, 0.16, 'cement'); panel((-w / 2, 0, -0.158), (1, 0, 0), (0, 1, 0), w, h, 'black')
        with numbered(SLICK), at(0, 0.045, -0.100):
            diamond = round_bar(0.010, 4)
            for s in (-1, 1):
                mid = s * (leaf_ / 2 + 0.005); a = mid - leaf_ / 2 + t; b = mid + leaf_ / 2 - t
                bars([(q, 0, 0, tall, square(t, 0.045, 0.004)) for q in (a - t / 2, b + t / 2)], col); bars([(y + high / 2, 0, a, b, square(high, 0.043, 0.004)) for y, high in ((0, 0.07), (1.20, 0.05), (air, 0.05), (tall - t, t))], col, lying=True)
                with at(mid, 0.065, -0.012): ribbed(leaf_ - 2 * t, air - 0.06, col, 'leather', r)
                bars([(a + (b - a) * (k + 0.5) / 8, 0, air + 0.045, tall - t + 0.005, diamond) for k in range(8)], col)
                for y in (0.40, 2.25): hinge(s * (w / 2 - 0.013), y, 0.014, 0.12, 0.018)
            x = leaf_ / 2 + 0.10; a, high = 0.75, 1.75          # the smaller door
            bars([(x + q * a / 2, 0.018, 0.12, 0.12 + high, square(0.032, 0.014)) for q in (-1, 1)], col); bars([(y, 0.018, x - a / 2 + 0.016, x + a / 2 - 0.016, square(0.032, 0.014)) for y in (0.136, 0.104 + high)], col, lying=True)
            tube([(x - 0.27, 0.96, 0.000), (x - 0.27, 0.97, 0.050), (x - 0.27, 1.12, 0.050), (x - 0.27, 1.13, 0.000)], 0.008, 'metalDark', 6); lathe([(0.028, 0), (0.028, 0.008), (0, 0.011)], x - 0.27, 1.32, 0.001, 'metal', 14, rx=90)
            for y, way in ((0.86, 1), (1.62, -1)): tube([(-0.24 * way, y, 0.036), (0.20 * way, y, 0.036), (0.225 * way, y - 0.01, 0.040), (0.225 * way, y - 0.075, 0.050)], 0.010, 'metalDark', 7); [box(0.022, 0.046, 0.045, q * way, y - 0.023, 0.028, 'metalDark', skip='k') for q in (-0.15, 0.13)]
            for s in (-1, 1): box(0.052, 0.052, 0.005, s * 0.085, 1.374, 0.0045, 'metalDark', skip='k'); cyl(0.017, 0.002, s * 0.085, 1.40, 0.0090, 'black', 9, rx=90, caps='t')
            chain([(-0.085, 1.40, 0.004), (-0.072, 1.385, 0.034), (-0.03, 1.330, 0.044), (0.03, 1.322, 0.044), (0.072, 1.385, 0.034), (0.085, 1.40, 0.004)], 0.005, 0.058); padlock(0.0, 1.330, 0.052)


def walled_shop(r):
    """A shop that is one no longer: its opening is full of paler brick, laid by somebody in a hurry, and the rails of the old shutter are still in it."""
    x0, y0, x1, y1 = WALLED; w, h = x1 - x0, y1 - y0
    with at((x0 + x1) / 2, y0, 0):
        reveal(-w / 2, w / 2, 0, h, 0.045, 'cement'); panel((-w / 2, 0, -0.045), (1, 0, 0), (0, 1, 0), w, h - 0.105, 'brickPale'); panel((-w / 2, h - 0.105, -0.045), (1, 0, 0), (0, 1, 0), w, 0.105, 'gutter')
        for s in (-1, 1): box(0.045, h - 0.012, 0.030, s * (w / 2 - 0.024), 0, -0.0295, 'rustDark', skip='kt')
        with numbered(THIN), at(0, 0, -0.045):          # the last row did not fit any more, so its bricks stand
            n = 26; q = (w - 0.10) / n; [flat([(a + b, h - 0.099), (a + b + q * 0.86, h - 0.099 + 2 * b), (a - b + q * 0.86, h - 0.008), (a - b, h - 0.012 - 2 * b)], DAMP, r.choice(('terracotta', 'terracotta', 'brickRaw'))) for k in range(n) for a, b in ((-w / 2 + 0.05 + k * q, r.uniform(-0.004, 0.004)),)]
        with numbered(THIN): flat([(-w / 2 - 0.15, h), (w / 2 + 0.14, h), (w / 2 + 0.15, h + 0.21), (-w / 2 - 0.13, h + 0.22)], POURED, 'cement')
        with at(0, 0, -0.045): mended(0.42, 1.38, 0.50, 0.33, r); climbing(-w / 2 + 0.06, w / 2 - 0.06, 0.26, r, 'floorDirt')


def low_window():
    """A window by the pavement. Its grille lies behind the face of the wall, so there is no sill."""
    x0, y0, x1, y1 = LOW_WINDOW; w, h = x1 - x0, y1 - y0
    with at((x0 + x1) / 2, y0, 0):
        plain_window(w, h, 0.15, False)
        with numbered(SLICK): bars([(-w / 2 + w * (k + 0.5) / 7, -0.030, 0, h, round_bar(0.009, 4)) for k in range(7)], 'metalDark'); bars([(y, -0.022, -w / 2, w / 2, square(0.026, 0.006)) for y in (0.173, 0.823)], 'metalDark', lying=True)
        with numbered(THIN): flat([(-w / 2 - 0.12, h), (w / 2 + 0.13, h), (w / 2 + 0.12, h + 0.14), (-w / 2 - 0.14, h + 0.13)], POURED, 'cement')


def missing_meter(r):
    """Between window and workshop the wall is bare: a square of cement where a meter was, below it the pipe that fed it, cut off and shut with a cap, and a few holes of the scaffold."""
    mended(-1.90, 1.02, 0.50, 0.58, r); single([brick_at(x, 1.95) for x in (-2.66, -1.62, -0.55)], 'black', POURED, 0.112, 0.074); single([brick_at(-1.12, 1.95)], 'cement', POURED, 0.128, 0.088)
    with numbered(SLICK), at(-1.98, 0, 0): cyl(0.0135, 0.545, 0, ROAD - 0.005, 0.034, 'rust', 9, caps=''); cyl(0.0190, 0.045, 0, ROAD + 0.530, 0.034, 'rustDark', 8, caps='tb'); cyl(0.0170, 0.022, 0, 0.215, 0.034, 'metalDark', 9, caps=''); box(0.075, 0.022, 0.016, 0, 0.215, 0.008, 'metalDark', skip='k')


def thin_pipe(bent):
    """One of the two drain pipes: sockets where a length meets the next, clamps where somebody could see them, one with a shoe and one that goes into the ground."""
    top, out, r = END_BANDS[2], 0.075, 0.055; foot = 0.16 if bent else 0.0; shift = 0.0 if bent else 0.35; col = 'pipe'
    with numbered(SLICK):
        for a, b, w in ((foot + 0.135 * bent, 3.0, WALL), (3.0, top, LOFTY)):
            with weight(w): cyl(r, b - a, 0, a, out, col, 12, caps='')
        with weight(HIGH):
            for y in (0.42 + shift, 3.42 + shift, 6.42 + shift): cyl(r + 0.0045, 0.110, 0, y - 0.055, out, col, 12, caps='')
            for y in (1.05, 2.15): y += shift * 0.6; cyl(r + 0.0048, 0.026, 0, y - 0.013, out, 'metalDark', 12, caps=''); box(0.150, 0.030, 0.022, 0, y - 0.015, 0.011, 'metalDark', skip='k')
            if bent: tube(bend([(0, foot + 0.14, out), (0, foot + 0.02, out), (0, foot - 0.045, out + 0.05), (0, foot - 0.070, out + 0.13)], 2), r + 0.0049, col, 12)
            else: lathe([(r + 0.040, 0.002), (r, 0.030)], 0, 0, out, 'cementPale', 16)


def balcony(r):
    """The only finished thing: a slab, a painted front of the thickness of a hand, bars on it, a door with light behind it, and whitewash on the brick as far as an arm reached."""
    x0, x1, y, out = BALCONY; w, m = x1 - x0, (x0 + x1) / 2; slab, thick, high, rail = 0.14, 0.07, 0.44, 0.95
    with weight(HIGH):
        box(w - 2 * thick, slab, out - thick, m, y - slab, (out - thick) / 2, 'greyPlaster', skip='lrfk')
        for x, long, turn, z in ((m, w, 0, out - thick / 2), (x0 + thick / 2, out - thick, 90, (out - thick) / 2), (x1 - thick / 2, out - thick, 90, (out - thick) / 2)):
            with at(x, y - slab - 0.04, z, ry=turn): box(long, high, thick, 0, 0, 0, 'lime', c=0.010, skip='' if turn == 0 else 'lr')
        with numbered(THIN): panel((x0 + 0.02, y + 0.17, out + 0.004), (1, 0, 0), (0, 1, 0), w - 0.04, 0.05, 'steelBlue'); flat([(m + a, y - 0.12 + b) for a, b in ragged(0.55, 0.10, r, 12, 0.2, 0.9)], out + 0.004, 'limeGrey')
        with numbered(THIN), at(x0 + thick, y - slab - 0.004, 0, rx=90): flat([(0, 0), (1.05, 0), (0.93, 0.09), (0.70, 0.13), (0.55, 0.25), (0.36, 0.29), (0.24, 0.44), (0.10, 0.50), (0, 0.66)], 0, 'farWall')          # the damp under it, out of the corner by the wall
        foot = y - slab - 0.04 + high; top = y + rail
        with numbered(SLICK):
            n = 18; [rod(x0 + thick / 2 + (w - thick) * k / n, foot, top - 0.006, 0.014, out - thick / 2, 'black') for k in range(n + 1)]; [rod(x, foot, top - 0.006, 0.014, (out - thick) * (k + 0.5) / 6, 'black') for x in (x0 + thick / 2, x1 - thick / 2) for k in range(6)]
            box(w, 0.014, 0.042, m, top - 0.010, out - thick / 2, 'black'); [box(0.042, 0.014, out - thick - 0.012, x, top - 0.010, (out - thick - 0.012) / 2, 'black', skip='fk') for x in (x0 + 0.030, x1 - 0.030)]
        # The door: one leaf stands open to the inside, and the room behind it is lit.
        a, b, c, d = BALCONY_DOOR; dw, dh = c - a, d - b
        with at((a + c) / 2, b, 0):
            reveal(-dw / 2, dw / 2, 0, dh, 0.20, 'lime', 'cement'); sheet(dw, dh, 0, dh / 2, -0.198, 'shade', uv=False, glow=2)
            for s in (-1, 1): box(0.055, dh, 0.06, s * (dw / 2 - 0.0275), 0, -0.10, 'wood', skip='tb')
            box(dw - 0.11, 0.055, 0.06, 0, dh - 0.055, -0.10, 'wood', skip='lr')
            with at(-dw / 2 + 0.055, 0.01, -0.095): box(0.36, dh - 0.07, 0.035, 0.18, 0, 0, 'wood', skip='tb'); [box(0.24, hh, 0.010, 0.18, q, 0.020, 'woodDark', skip='k') for q, hh in ((0.14, 0.72), (1.02, 0.80))]
            sheet(0.26, dh - 0.20, 0.27, dh / 2 + 0.03, -0.130, 'clothCream', nx=9, ny=1, shape=lambda u, v: (0, 0, 0.012 * math.sin(u * 19)), uv=False, glow=2)
        last = POSTS[3] - 0.135; up = [(last - (last - x0 - 0.09) * k / 10, y + (2.24 if 1 < k < 9 else 2.02) + r.uniform(-0.07, 0.05)) for k in range(11)]
        with numbered(THIN): flat([(a - 0.004, y), (a - 0.004, d + 0.004), (c + 0.004, d + 0.004), (c + 0.004, y), (last, y), *up, (x0 + 0.09, y)], POURED, 'lime')
        # Two cloths over the rail, one of them longer behind it than before it.
        for x, wide, front_, back_, col in ((1.95, 0.55, 0.62, 0.30, 'clothRed'), (3.62, 0.80, 0.42, 0.50, 'clothCream')):
            z = out - thick / 2; long = front_ + back_ + 0.06; bend_ = lambda u, v, x=x, wide=wide, front_=front_, long=long, z=z: (lambda s: (x + wide * (u - 0.5) + 0.010 * math.sin(9 * v), top + 0.012 - max(front_ - s, 0) * (1 + 0.07 * math.sin(5 * u + 2 * x)) - max(s - front_ - 0.06, 0), z + (0.040 + 0.022 * math.sin(15 * u + x) * min(1, (front_ - s) / 0.25) if s < front_ else 0.034 - (s - front_) / 0.06 * 0.068 if s < front_ + 0.06 else -0.034)))(v * long)
            with numbered(AIRY): cloth(bend_, 7, 7, col)


def grille_lamp(x, y):
    """A lamp as ships and workshops have it: a round iron foot, half a ball of glass, and bars over it."""
    with at(x, y, 0), numbered(SLICK), weight(THING):
        lathe([(0.110, 0), (0.110, 0.024), (0.096, 0.036), (0.086, 0.030)], col='metalDark', seg=18, rx=90); lathe([(0.080, 0.030), (0.066, 0.052), (0.034, 0.069), (0, 0.077)], col='bulb', seg=18, rx=90, glow=3, caps='b')
        for turn in (45, 135):
            with at(rz=turn): tube([(0.098 * math.cos(a), 0, 0.022 + 0.096 * math.sin(a)) for a in [math.pi * k / 8 for k in range(9)]], 0.005, 'metalDark', 4)
        tube([(0.082 * math.cos(2 * math.pi * k / 16), 0.082 * math.sin(2 * math.pi * k / 16), 0.077) for k in range(16)], 0.005, 'metalDark', 4, closed=True)
        halo(0, 0, 0.12, 0.085); lamp('point', 0, -0.02, 0.45, 46, 0.07)


def bulb_over_the_tyres():
    """A bulb on the wall between the shop's lamp and the corner, which lies in the dark otherwise. Its wire comes from that lamp, under the band."""
    x, y = SEATS['tyres'][2] - (NEIGHBOURS['end'][2] + NEIGHBOURS['end'][3]) / 2, 2.45
    with weight(THING), at(x, y, 0): wall_bulb(8); lamp('spot', 0, -0.105, 0.62, 75, 0.06, aim=(0, -y, 0.55), spread=100)          # the bell throws most of its light down, and far enough out for the treads of the tyres under it to get some
    with weight(HIGH), numbered(AIRY): tube(bend([(x, y + 0.030, 0.012), (x, y + 0.30, 0.012), (x, 3.03, 0.012), (x + 0.07, 3.05, 0.012), (0.6, 3.045, 0.014), (1.28, 3.05, 0.012), (1.36, 3.03, 0.012), (1.37, 3.00, 0.012)], 2), 0.0050, 'black', 5, ends=False)


def tyre(x, y, z, turn):
    """An old tyre that lies on the ground, grey with dust: hollow, and of its tread one dark groove is left."""
    r, w = 0.305, 0.196; lathe([(0.262, w * 0.26), (0.198, w * 0.14), (0.240, 0), (0.284, 0.010), (r, 0.046), (r, w - 0.046), (0.284, w - 0.010), (0.240, w), (0.198, w * 0.86), (0.262, w * 0.74), (0.262, w * 0.26)], x, y, z, 'metalDark', 22, ry=turn); cyl(r + 0.0036, 0.012, x, y + w / 2 - 0.006, z, 'black', 22, ry=turn, caps='')


def drum():
    """An oil drum on its foot, its paint worn down to the rust where it has been rolled: two pressed rings, a rim that stands up round the lid, and two bungs."""
    r, h = 0.288, 0.875; a, n = r - 0.006, 22; lathe([(r, 0), (r, 0.028), (a, 0.036), (a, 0.110)], col='rustDark', seg=n)
    lathe([(a, 0.110), (a, h * 0.33 - 0.024), (r + 0.001, h * 0.33), (a, h * 0.33 + 0.024), (a, h * 0.66 - 0.024), (r + 0.001, h * 0.66), (a, h * 0.66 + 0.024), (a, h - 0.032), (r, h - 0.024), (r, h)], col='steelBlue', seg=n); lathe([(r, h), (r - 0.011, h), (r - 0.013, h - 0.018)], col='rustDark', seg=n); cyl(r - 0.013, 0.004, 0, h - 0.022, 0, 'steelBlue', n, caps='t')
    for x, z, q in ((0.17, 0.05, 0.030), (-0.19, -0.03, 0.018)): lathe([(q, 0), (q, 0.010), (0, 0.010)], x, h - 0.018, z, 'metalDark', 12)
    chance = random.Random(50); edge = [chance.uniform(0.004, 0.030) * (2.2 if k % 5 == 0 else 1) for k in range(n)]; ring_ = [(math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n)) for k in range(n)]
    # The paint is gone up to an uneven line over the foot, and from the pressed rings, on which it was rolled.
    with numbered(THIN): add([(c * (a + 0.0035), y, q * (a + 0.0035)) for low in (True, False) for (c, q), up in zip(ring_, edge) for y in (0.108 if low else 0.110 + up,)], [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)], 'rustDark', keep=True)
    for y in (h * 0.33, h * 0.66): cyl(r + 0.0016, 0.013, 0, y - 0.0065, 0, 'rustDark', n, caps='')


def build():
    neighbours(); on_their_roofs(); gate(); beyond(); end_house()
