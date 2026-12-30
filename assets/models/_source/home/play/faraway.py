# ABOUTME: The city beyond the neighbours, which nobody ever reaches: what stands on the roofs of the six houses across the road, the roofs behind them and behind the yard, the rows after those, the last band of roofs in the haze, the ground under it all, and the lamps that burn there at night.
# ABOUTME: Boxes of raw brick and grey render pushed against each other, each with a low wall round its roof and one or two things on it. Which house stands where is in far_blocks.json, one to a line; tools/far_blocks.py lays them out and says what hides what.
from pieces import *

SOLE = -0.30                                    # how low the ground lies out there
LOW_WALL, THICK, BAND = 1.05, 0.24, 0.22        # the wall round a roof: how high over its floor, how thick; and the bands of concrete at every floor
FLOOR, SHOP_HIGH = 3.05, 3.02                   # from one floor to the next, and how high the ground floor of a house with shops is
CITY = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'far_blocks.json'), encoding='utf-8'))
# From where somebody may look: the roofs with the top of the pavilion's dome, the street, both terraces. No face is drawn that looks away from all of these.
LOOKERS = [Vector(p) for low, high in (((-8.6, 7.1, -10.6), (8.6, 10.6, 1.4)), ((-16.5, 0.4, 3.2), (20, 1.9, 10.4)), ((-12.8, 4.2, -8.6), (12.8, 5.1, 0))) for p in ((x, y, z) for x in (low[0], high[0]) for y in (low[1], high[1]) for z in (low[2], high[2]))]
SEEN_FROM = Vector((0, 7.6, -5))


# ---- shapes with nothing at their backs ------------------------------------------------------------------------------------

def shown(v, faces, col, glow=0):
    """Draws the faces that somebody can see and leaves the others out. They have to look outwards already. What lies behind the yard is hidden from the street and from both terraces."""
    p = [world(*q) for q in v]; eyes = LOOKERS[:8] if all(q.z < -17.5 and q.x > -45 for q in p) else LOOKERS; faces = [f for f in faces if any((p[f[1]] - p[f[0]]).cross(p[f[2]] - p[f[0]]).dot(e - p[f[0]]) > 1e-6 for e in eyes)]
    if faces: add(v, faces, col, glow=glow, keep=True)


def block(w, h, d, x=0, y=0, z=0, col='cementPale', foot=False, back=True, bears=False, **turn):
    """A box with sharp edges that stands on y. foot: whether its underside is drawn, because it stands out over something. back: whether its far side is, which a wall may cover. bears: its top is drawn even where nobody sees it, because something stands on it."""
    X, Z = w / 2, d / 2; v = [(-X, 0, -Z), (X, 0, -Z), (X, h, -Z), (-X, h, -Z), (-X, 0, Z), (X, 0, Z), (X, h, Z), (-X, h, Z)]
    with at(x, y, z, **turn): shown(v, [(0, 4, 7, 3), (5, 1, 2, 6), (4, 5, 6, 7), *([(1, 0, 3, 2)] if back else []), *([] if bears else [(7, 6, 2, 3)]), *([(0, 1, 5, 4)] if foot else [])], col); bears and add(v, [(7, 6, 2, 3)], col, keep=True)


def turning(line, x, y, z, col, seg=10):
    """A turned thing with a corner for every side of it, from the foot up as (radius, height); the last one is closed when its radius is 0."""
    n = len(line); v = [(r * math.cos(2 * math.pi * k / seg), h, r * math.sin(2 * math.pi * k / seg)) for r, h in line for k in range(seg)]
    with at(x, y, z): shown(v, [f for i in range(n - 1) for k in range(seg) for a, b, c, d in ((i * seg + k, (i + 1) * seg + k, (i + 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg),) for f in ([(a, b, d)] if line[i + 1][0] == 0 else [(a, b, c, d)])], col)


def rod(a, b, thick, col):
    """A bar from one place to another, three sided."""
    a, b = Vector(a), Vector(b); way = (b - a).normalized(); side = way.cross(Vector((0.31, 0.2, 0.93)) if abs(way.y) < 0.9 else Vector((1, 0, 0.3))).normalized(); up = side.cross(way); ring_ = [side * math.cos(t) * thick + up * math.sin(t) * thick for t in (0.5, 0.5 + 2 * math.pi / 3, 0.5 + 4 * math.pi / 3)]
    shown([tuple(p + q) for p in (a, b) for q in ring_], [(k, k + 3, (k + 1) % 3 + 3, (k + 1) % 3) for k in range(3)], col)


def between(low, high):
    """The faces between two rows of points on a wall, each from left to right. They share every corner, so that no gap can open between them when their places are rounded."""
    i, j, out = 0, 0, []
    while i < len(low) - 1 or j < len(high) - 1:
        if j == len(high) - 1 or (i < len(low) - 1 and low[i + 1][1] <= high[j + 1][1]): out.append((low[i][0], low[i + 1][0], high[j][0])); i += 1
        else: out.append((low[i][0], high[j + 1][0], high[j][0])); j += 1
    return out


def wall(wide, strips, windows=(), pane='paneDark'):
    """One side of a house, from -wide/2 to wide/2, looking to +z. strips: from the foot up, each how high its lower and upper edge lies and its colour. windows: how far from the left, how high, how wide, how high up it goes, lit. They are cut into the wall and not laid on it."""
    h = wide / 2
    for y0, y1, col in strips:
        rows = {}; [rows.setdefault((y, high), []).append((a - h, w, lit)) for a, y, w, high, lit in windows if y0 - 1e-6 <= y < y1]; v, faces, panes = [], [], []
        def row(y, xs): xs = sorted(xs); k = len(v); v.extend((x, y, 0) for x in xs); return [(k + i, x) for i, x in enumerate(xs)]
        below = row(y0, [-h, h])
        for (y, high), some in sorted(rows.items()):
            xs = [-h, h] + [q for a, w, _ in some for q in (a, a + w)]
            if y > y0 + 1e-6: foot = row(y, xs); faces += between(below, foot)
            else: v.pop(); v.pop(); foot = row(y, xs)
            head = row(y + high, xs)
            for k, ((a, xa), (b, _), (c, _), (d, _)) in enumerate(zip(foot, foot[1:], head[1:], head)): (panes if k % 2 else faces).append((a, b, c, d, *([next(lit for q, _, lit in some if abs(q - xa) < 1e-6)] if k % 2 else [])))
            below = head
        faces += between(below, row(y1, [-h, h])) if rows else [(*[k for k, _ in below], *[k for k, _ in reversed(row(y1, [-h, h]))])]; shown(v, faces, col)
        for *f, lit in panes: shown([v[k] for k in f], [(0, 1, 2, 3)], 'shade' if lit else pane, glow=2 if lit else 0)


# ---- what stands on a roof -------------------------------------------------------------------------------------------------
# Each stands on its own foot at 0, as large as SIZE in far_blocks.py says. r: the chance numbers of its house. fine: how much of it one can make out: 3 across the road, 2 behind that and behind the yard, 1 up to 115 metres, 0 where only the outline counts. lit: whether a lamp burns behind its door; what has no door does not care.

def stair(r, fine, lit=0, col='greyPlaster', over=0):
    """The small house in which the stairs come up: its door towards the open roof, and a slab over it that stands out all round."""
    door = [(1.0 + r.uniform(-0.5, 0.2), 0, 0.8, 1.85, lit)]; tin = r.choice(('rust', 'steelBlue', 'woodDark', 'rustDark', 'doorBlue'))
    for turn, wide, out in ((0, 2.2, 1.3), (90, 2.6, 1.1), (-90, 2.6, 1.1), (180, 2.2, 1.3)) if fine or lit else ():
        with at(ry=turn), at(0, 0, out): wall(wide, ((0, 2.05, col), (2.05, 2.297, 'gutter')) if fine > 1 else ((0, 2.297, col),), door if turn == 0 else [(0.9, 1.25, 0.6, 0.5, 0)] if turn == 180 and fine > 1 else (), tin if turn == 0 else 'paneDark')
    if fine or lit: block(2.46, 0.12, 2.86, 0, 2.18, 0, 'cementPale', foot=True, bears=True)
    else: block(2.46, 2.30, 2.86, col=col, bears=True)
    if over:
        with at(0.2, 2.30, -0.3): tank(r, fine)


def tank(r, fine, lit=0):
    """The blue tank, on two rows of bricks."""
    col = r.choice(('tankBlue', 'tankBlue', 'tankBlue', 'doorBlue'))
    if fine > 1: [block(0.9, 0.08, 0.11, 0, 0, s * 0.28, 'brickOne') for s in (-1, 1)]; turning([(0.45, 0), (0.45, 0.90), (0.39, 1.01), (0.19, 1.07), (0.18, 1.13), (0, 1.13)] if fine > 2 else [(0.45, 0), (0.45, 0.90), (0.34, 1.05), (0, 1.13)], 0, 0.08, 0, col, 14 if fine > 2 else 10)
    else: turning([(0.48, 0), (0.48, 0.98), (0, 1.16)], 0, 0, 0, col, 7 if fine else 5)


def stand_tank(r, fine, lit=0):
    """The same on an iron stand, or further off on a pier of bricks, so that the water has some way to fall."""
    if fine > 1: [block(0.05, 0.87, 0.05, a * 0.42, 0, b * 0.42, 'rust') for a in (-1, 1) for b in (-1, 1)]; block(0.98, 0.06, 0.98, 0, 0.84, 0, 'rust', foot=True, bears=True)
    else: block(0.95, 0.90, 0.95, 0, 0, 0, 'brickBack', bears=True)
    with at(0, 0.90, 0): tank(r, fine)


def cement_tank(r, fine, lit=0):
    if not fine: block(1.6, 1.4, 0.95, col='cementPale'); return
    [block(0.23, 0.45, 0.95, s * 0.6, 0, 0, 'brickBack') for s in (-1, 1)]; block(1.6, 0.95, 0.95, 0, 0.45, 0, 'cementPale', foot=True, bears=fine > 1); fine > 1 and block(0.6, 0.05, 0.6, -0.3, 1.40, 0, 'rust')


def washing_line(r, fine, lit=0):
    """Two posts, a line, and what hangs on it. It hangs still: only what is called washing moves in the wind."""
    [rod((s * 1.45, 0, 0), (s * 1.45, 1.5, 0), 0.022, 'rust') for s in (-1, 1)]; rod((-1.45, 1.42, 0), (1.45, 1.42, 0), 0.010, 'black'); x = -1.25
    for col in r.sample(('clothCream', 'white', 'clothBlue', 'cloth', 'clothGreen'), 3):
        w, h = r.uniform(0.55, 0.95), r.uniform(0.7, 1.05); lean = r.uniform(-0.05, 0.05); sheet(w, h, x + w / 2, 1.42 - h / 2, 0.006, col, nx=3, ny=2, shape=lambda a, b: (lean * (1 - b), -0.05 * math.sin(math.pi * a) * b - 0.07 * a * (1 - b), 0.05 * math.sin(6 * a + x) * (1 - b)), uv=False); x += w + r.uniform(0.02, 0.16)


def shed(r, fine, lit=0):
    """A room of tin sheets with a roof that leans."""
    X, Z, col = 1.25, 0.95, r.choice(('steelBlue', 'pipe')); shown([(-X, 0, Z), (X, 0, Z), (X, 1.95, Z), (-X, 1.95, Z), (-X, 0, -Z), (X, 0, -Z), (X, 1.68, -Z), (-X, 1.68, -Z)], [(0, 1, 2, 3), (1, 5, 6, 2), (4, 0, 3, 7), (5, 4, 7, 6)], col); n = 6
    shown([(-1.4 + 2.8 * k / n, y + (0.05 if k % 2 else 0), z) for k in range(n + 1) for y, z in ((1.97, 1.1), (1.66, -1.1))], [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], 'rust')


def hatch(r, fine, lit=0): block(0.9, 0.22, 1.1, 0, 0, 0, 'cementPale'); block(0.96, 0.05, 1.16, 0, 0.19, 0, r.choice(('rust', 'pipe')), rx=4)


def pigeon_frame(r, fine, lit=0):
    """The tall frame of iron bars over a stair on which somebody's pigeons land: three tiers, a ladder that leans in it, a floor of laths on top and a few birds that sit there."""
    stair(r, fine, lit, 'farBrick'); t = 0.020 if fine > 1 else 0.045; high = 4.1; n = 4 if fine > 1 else 3; top = 2.30
    for a, b in sorted({q for k in range(n + 1) for m in (-1 + 2 * k / n,) for q in ((m, 1), (1, m), (m, -1), (-1, m))}): rod((a * 1.05, top - 0.003, b * 1.2), (a * 1.05, top + high, b * 1.2), t, 'farRoof')
    for k in range(1, 5 if fine > 1 else 4): y = top + high * k / (4 if fine > 1 else 3); c = [(-1.05, y, 1.2), (1.05, y, 1.2), (1.05, y, -1.2), (-1.05, y, -1.2)]; [rod(p, q, t, 'farRoof') for p, q in zip(c, c[1:] + c[:1])]
    [rod((x, top - 0.003, 1.03), (x, top + high * 0.55, -0.5), t, 'farRoof') for x in (-0.35, 0.05)]
    [block(2.34, 0.035, 0.17, 0, top + high, -1.12 + 0.56 * k, 'woodLight', foot=True) for k in range(5)]; block(2.2, 0.035, 0.14, 0, top + high * 0.75, 1.2, 'woodLight', foot=True)
    for x, y, z, turn, col in ((-0.85, 1, -0.56, 20, 'pipe'), (-0.25, 1, 0.56, 200, 'white'), (0.30, 1, 0.56, 150, 'farRoof'), (0.95, 1, -0.02, 80, 'pipe'), (-0.62, 0.75, 1.2, 95, 'pipe'), (0.55, 0.75, 1.2, 70, 'white')):
        with at(x, top + high * y - 0.010, z, ry=turn): shown([(0.10, 0.24, 0), (0.02, 0.10, 0.075), (-0.02, 0.018, 0), (0.02, 0.10, -0.075), (-0.02, 0.17, 0), (-0.24, 0.06, 0)], [(0, 4, 1), (0, 1, 2), (0, 2, 3), (0, 3, 4), (5, 1, 4), (5, 2, 1), (5, 3, 2), (5, 4, 3)], col)


def dish(r, fine, lit=0):
    """A dish for the television. All of them look up to the south, so whoever stands in the house sees some from behind."""
    rod((0, 0, 0), (0, 1.14, 0), 0.035, 'metalDark')
    with at(0, 1.12, 0, ry=-42, rx=-28):
        rim_ = [(0.78 * math.cos(2 * math.pi * k / 14), 0.78 * math.sin(2 * math.pi * k / 14), 0.17) for k in range(14)]; half = [(x * 0.55, y * 0.55, 0.05) for x, y, _ in rim_]; f = [(0, 1 + k, 1 + (k + 1) % 14) for k in range(14)] + [(1 + k, 15 + k, 15 + (k + 1) % 14, 1 + (k + 1) % 14) for k in range(14)]; v = [(0, 0, 0), *half, *rim_]; shown(v, f, 'metal'); shown([(x, y, z - 0.02) for x, y, z in v], [q[::-1] for q in f], 'metalDark')
        [rod((0.76 * math.cos(a), 0.76 * math.sin(a), 0.17), (0, 0, 0.62), 0.014, 'metalDark') for a in (0.5, 2.6, 4.7)]; block(0.10, 0.10, 0.14, 0, -0.05, 0.64, 'metalDark', foot=True)


def aerial(r, fine, lit=0): rod((0, 0, 0), (0.05, 2.5, 0), 0.022, 'metalDark'); rod((-0.55, 2.28, 0.1), (0.65, 2.42, 0), 0.014, 'metal'); [rod((x, 2.35 + x * 0.11, -0.32 + 0.1 * x), (x, 2.35 + x * 0.11, 0.42 - 0.1 * x), 0.011, 'metal') for x in (-0.5, -0.25, 0.02, 0.3, 0.6)]


def mast(r, fine, lit=0):
    """The one lattice mast: three legs that lean together, rings, cross bars, and a red lamp on its top."""
    legs = [2 * math.pi * k / 3 + 0.3 for k in range(3)]; at_ = lambda k, t: ((0.52 - 0.40 * t) * math.cos(legs[k % 3]), 9.0 * t, (0.52 - 0.40 * t) * math.sin(legs[k % 3])); [tube([at_(k, 0), at_(k, 1)], 0.05, 'metalDark', 3, ends=False, smooth=False) for k in range(3)]; steps = (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)
    for i, (a, b) in enumerate(zip(steps, steps[1:])): [rod(at_(k + i % 2, a + 0.004), at_(k + 1 - i % 2, b), 0.028, 'metalDark') for k in range(3)]; [rod(at_(k, b + 0.008), at_(k + 1, b + 0.008), 0.024, 'metalDark') for k in range(3)] if i % 2 == 0 else None
    [block(0.34, 0.55, 0.20, *at_(k, t), 'cementPale', foot=True) for k, t in ((0, 0.74), (1, 0.86))]; ball(0.16, 0, 9.06, 0, 'red', 6, 4, glow=2)


def along_side(h, side, high=0.0):
    """The frame of one side of the roof of a house: its outer edge at z 0, the roof behind it."""
    k = 'nesw'[side]; half = (h['d'] if k in 'ns' else h['w']) / 2; return at(*{'n': (0, high, -half), 's': (0, high, half), 'e': (half, high, 0), 'w': (-half, high, 0)}[k], ry={'s': 0, 'e': 90, 'n': 180, 'w': -90}[k])


def piers(h, side, r, fine):
    """Stubs of brick for a storey that nobody has built, with the iron sticking out of them."""
    wide = h['w'] if side % 2 == 0 else h['d']; n = max(3, round(wide / 2.9)); t, tall = 0.017 if fine > 1 else 0.035, LOW_WALL
    with along_side(h, side, h['top'] - LOW_WALL):
        for k in range(n):
            x, up = (-wide / 2 + 0.17) + (wide - 0.34) * k / (n - 1), tall + r.choice((0.12, 0.3, 0.55)); block(0.32, up, 0.32, x, 0, -0.17, 'brickRaw' if h['front'] != 'brickRaw' else 'brickBack', bears=True)
            for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)) if fine > 1 else ((-1, 0), (1, 0)) if fine else (): rod((x + a * 0.145, up - 0.05, -0.17 + b * 0.145), (x + a * 0.145 + r.uniform(-0.14, 0.14), up + r.uniform(0.55, 0.75), -0.17 + b * 0.145 + r.uniform(-0.12, 0.12)), t, 'rustDark')


def half_wall(h, side, r, fine):
    """A wall of the next storey that stops in steps where the bricks ran out."""
    wide = h['w'] if side % 2 == 0 else h['d']; n = 5 if fine > 1 else 3; long = wide * r.uniform(0.45, 0.6); flip = r.choice((-1, 1)); col = 'brickBack' if h['front'] == 'brickRaw' else 'brickRaw'; line = [q for k in range(n) for x in (wide / 2 - 0.03 - long * k / n, wide / 2 - 0.03 - long * (k + 1) / n) for q in ((flip * x, 1.5 * (1 - k / n)),)]; m = len(line); v = [(x, y, z) for z in (-0.01, -0.23) for x, y in line] + [(x, 0, z) for z in (-0.01, -0.23) for x, _ in line]
    f = [(k, k + 1, 2 * m + k + 1, 2 * m + k) for k in range(0, m, 2)] + [(m + k + 1, m + k, 3 * m + k, 3 * m + k + 1) for k in range(0, m, 2)] + [(k + 1, k, m + k, m + k + 1) for k in range(m - 1)] + [(m - 1, 2 * m - 1, 4 * m - 1, 3 * m - 1), (m, 0, 2 * m, 3 * m)]
    with along_side(h, side, h['top']): shown(v, f if flip > 0 else [q[::-1] for q in f], col)


ALONG = {'piers': piers, 'halfWall': half_wall}
THINGS = {'stair': stair, 'stairTank': lambda r, fine, lit: stair(r, fine, lit, 'cementPale', over=1), 'tank': tank, 'standTank': stand_tank, 'cementTank': cement_tank, 'washing': washing_line, 'shed': shed, 'hatch': hatch, 'frame': pigeon_frame, 'dish': dish, 'aerial': aerial, 'mast': mast}


# ---- a house ---------------------------------------------------------------------------------------------------------------

def ring_of(w, d, top, floor, cap, inside_, ground):
    """The roof as one sees it from above: its floor, the wall round it from inside, and the top of that wall."""
    a, b = w / 2, d / 2; out = [(-a, b), (a, b), (a, -b), (-a, -b)]; in_ = [(math.copysign(abs(x) - THICK, x), math.copysign(abs(z) - THICK, z)) for x, z in out]; v = [(x, y, z) for ring_, y in ((out, top), (in_, top), (in_, floor)) for x, z in ring_]
    shown(v, [(k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k) for k in range(4)], cap); shown(v, [(4 + k, 4 + (k + 1) % 4, 8 + (k + 1) % 4, 8 + k) for k in range(4)], inside_); add(v[8:], [(0, 1, 2, 3)], ground, keep=True)


def house(h, k):
    """One house of the list, with everything on it."""
    r = random.Random(4100 + k); w, d, top = h['w'], h['d'], h['top']; floor = top - LOW_WALL; away = math.hypot(h['x'] - SEEN_FROM.x, h['z'] - SEEN_FROM.z); fine = 2 if h['near'] else 1 if away < 115 else 0; band = 'cement' if h['front'] != 'cement' else 'cementPale'; brick = h['front'].lower().find('brick') >= 0 or h['front'] == 'wallShop'; cap = 'cementPale' if brick else 'cement'
    with at(h['x'], 0, h['z'], ry=h['turn']):
        for side, wide, out, turn in (('s', w, d / 2, 0), ('e', d, w / 2, 90), ('n', w, d / 2, 180), ('w', d, w / 2, -90)):
            main = side == ('e' if h['part'] == 'nearLeft' else 'n' if h['part'].startswith('across') else 's'); col = h['front' if main else 'side']; shop = side == 'e' and h['part'] == 'nearLeft'
            tall = top > 9.5 and away < 135 and bool(h['windows'].get(side))
            strips = [(SOLE, floor - BAND, col), (floor - BAND, floor, band), (floor, top, h['wall'])] if away < 75 or away < 110 and main or tall else [(SOLE, floor, col), (floor, top, h['wall'])] if h['wall'] != col else [(SOLE, top, col)]
            if (away < 75 or tall) and floor - FLOOR > 1.5: strips[:1] = [(SOLE, floor - FLOOR - BAND, col), (floor - FLOOR - BAND, floor - FLOOR, band), (floor - FLOOR, floor - BAND, col)]
            if side not in h['windows']: continue
            with at(ry=turn), at(0, 0, out):
                some = list(h['windows'][side])
                if fine > 1: strips[-1:] = [(floor, top - 0.09, h['wall']), (top - 0.09, top, cap)]          # the edge of the stone on the low wall
                if h.get('slots', ' ')[0] == side: some += slots(wide, floor, h['slots'][2:])
                if shop: shops(wide, col, r); strips = [(max(a, SHOP_HIGH), b, c) for a, b, c in strips if b > SHOP_HIGH]
                wall(wide, strips, some)
                if fine > 1 and main: [block(ww + 0.3, 0.07, 0.30, a + ww / 2 - wide / 2, y + high + 0.10, 0.15, 'cementPale', foot=True, back=False) for a, y, ww, high, _ in h['windows'][side]]          # the slab that keeps rain and sun off a window
        # The floor behind the low wall only shows from close by; further off one sees the far wall's upper edge at the most.
        if max((e.y - top) / max(away - max(w, d) / 2, 1) * max(w, d) for e in LOOKERS) > LOW_WALL * 0.5: ring_of(w, d, top, floor, cap, h['wall'], 'cementDark' if r.random() < 0.5 else 'greyPlaster')
        else: add([(-w / 2, top, d / 2), (w / 2, top, d / 2), (w / 2, top, -d / 2), (-w / 2, top, -d / 2)], [(0, 1, 2, 3)], cap, keep=True) if h['on'] or top < 10.6 else None
        for kind, u, v, way in h['on']:
            if kind in ALONG: ALONG[kind](h, way, r, fine); continue
            # A door looks to the open roof, washing hangs across it.
            with at(u, floor, v, ry=way * 90 if kind == 'washing' else -h['turn'] if kind == 'dish' else 0 if v <= 0 else 180): THINGS[kind](r, fine, way)


def slots(wide, floor, kind):
    """The holes in a low wall as wall() wants them: two rows of upright slots side by side, or a diamond of nine small squares."""
    if kind == 'rows': return [(wide * q + 0.30 * k - 0.65, floor + 0.50, 0.11, 0.24, 0) for q in (0.3, 0.7) for k in range(5)]
    return [(wide / 2 + 0.26 * k - 0.065, floor + 0.16 + 0.15 * j, 0.13, 0.13, 0) for j, row in enumerate(((0,), (-0.5, 0.5), (-1, 0, 1), (-0.5, 0.5), (0,))) for k in row]


def shops(wide, col, r):
    """The ground floor of a house on the main road: two or three shops that are shut, a board without a word over them, a slab over that."""
    n = 3 if wide > 8.3 else 2; step = wide / n; holes = [(step * (k + 0.5) - 1.25, SOLE, 2.5, 2.75, 0) for k in range(n)]; door = r.randrange(n) if n > 2 else 9
    wall(wide, ((SOLE, SHOP_HIGH, col),), [(a + (0.75 if k == door else 0), y, 1.0 if k == door else w, high, lit) for k, (a, y, w, high, lit) in enumerate(holes)], r.choice(('shutterGrey', 'shutterRust', 'shutterGreen')))
    [block(2.3, 0.50, 0.035, step * (k + 0.5) - wide / 2, 2.50, 0.022, r.choice(('boardGreen', 'boardRed', 'ivory')), foot=True, back=False) for k in range(n) if k != door]; block(wide - 0.1, 0.10, 0.75, 0, 3.12, 0.375, 'cementPale', foot=True, back=False)


# ---- the six houses across the road ----------------------------------------------------------------------------------------

def across_backs():
    """What the fronts leave open: the bare sides of B and D over the low house between them, the roof of D, and on each roof what shows over its edge."""
    r = random.Random(1212); deep = BACKS - FRONTS; middle = (FRONTS + BACKS) / 2; B, C, D = PLOTS['B'], PLOTS['C'], PLOTS['D']; foot = C[2] - 0.95          # a little under the roof floor of C, which its own front draws
    def on(x, z, floor, draw, turn=180):
        with at(x, floor, z, ry=turn): draw(r, 3)
    with part('acrossBacksA', moves=False): on(PLOTS['A'][1] - 1.55, BACKS - 1.75, 9.50, stair)
    with part('acrossBacksB', moves=False):
        # Its side over the roof of C, up to where its own front draws the low wall. One window has been closed with other bricks.
        with at(B[1], 0, middle, ry=90): wall(deep, ((foot, 7.95, 'brickRaw'), (7.95, 9.0, 'brickRaw')), [(3.4, 7.95, 0.95, 0.90, 0)], 'brickBack')
        on(-6.3, 19.6, 9.14, stand_tank); on(-7.7, 19.9, 9.14, tank)
    with part('acrossBacksC', moves=False):
        on(-3.9, 20.2, 6.60, tank); on(-1.2, 19.4, 6.60, washing_line); on(0.6, 15.4, 6.60, hatch)
    with part('acrossBacksD', moves=False):
        floor, top = 9.32, D[2] - 0.12
        with at(D[0], 0, middle, ry=-90): wall(deep, ((foot, 9.10, 'brickBack'), (9.10, floor, 'cement'), (floor, top, 'brickBack')), [(4.6, 7.6, 0.9, 1.15, 0)], 'yardBrick')
        a, b, z0, z1 = D[0] + THICK, D[1] - THICK, BACKS - THICK, FRONTS + 0.2
        panel((a, floor, z0), (1, 0, 0), (0, 0, -1), b - a, z0 - z1, 'cementDark'); panel((D[0], top, BACKS), (1, 0, 0), (0, 0, -1), THICK, BACKS - z1, 'cementPale'); panel((b, top, BACKS), (1, 0, 0), (0, 0, -1), THICK, BACKS - z1, 'cementPale'); panel((a, top, BACKS), (1, 0, 0), (0, 0, -1), b - a, THICK, 'cementPale')
        panel((b, floor, z1), (0, 0, 1), (0, 1, 0), z0 - z1, top - floor, 'brickBack'); panel((a, floor, z0), (0, 0, -1), (0, 1, 0), z0 - z1, top - floor, 'brickBack'); panel((b, floor, z0), (-1, 0, 0), (0, 1, 0), b - a, top - floor, 'brickBack')
        on(3.1, 19.9, floor, shed)
    with part('acrossBacksE', moves=False): on(14.7, 19.7, 9.22, pigeon_frame)
    with part('acrossBacksF', moves=False): on(17.6, 15.0, 9.29, dish, 0)


# ---- trees, ground, the last band ------------------------------------------------------------------------------------------

def crown(x, z, wide, top, seed):
    """The upper half of a tree between the houses: dark lumps grown into one another, and all over them tufts of leaves that stand out, so that its edge is ragged. The tufts turn a little towards the house, where the looks come from."""
    r = random.Random(seed); big = wide * 0.29; to = Vector((SEEN_FROM.x - x, 0, SEEN_FROM.z - z)).normalized(); tufts = {'leafDark': [], 'leafMid': [], 'leafLight': []}
    with at(x, 0, z):
        for k in range(5):
            a = 2 * math.pi * k / 4 + r.uniform(-0.4, 0.4); s = big * (1.1 if k == 4 else r.uniform(0.72, 0.95)); out = 0 if k == 4 else wide * 0.30; middle = Vector((out * math.cos(a), top - s - (0.1 if k == 4 else wide * r.uniform(0.10, 0.24)), out * math.sin(a))); n = 6; core = s * 0.86
            v = [(middle.x + core * math.sin(t) * math.cos(b), middle.y + core * math.cos(t), middle.z + core * math.sin(t) * math.sin(b)) for j in range(3) for t in (math.pi * (0.16 + 0.20 * j),) for q in range(n) for b in (2 * math.pi * (q + 0.5 * (j % 2)) / n,)] + [(middle.x, middle.y + core, middle.z)]
            shown(v, [(j * n + q, j * n + (q + 1) % n, (j + 1) * n + (q + 1) % n, (j + 1) * n + q) for j in range(2) for q in range(n)] + [(3 * n, (q + 1) % n, q) for q in range(n)], 'leafDark')
            for _ in range(13):
                y, b = r.uniform(-0.25, 1), r.uniform(0, 2 * math.pi); way = Vector((math.sqrt(1 - y * y) * math.cos(b), y, math.sqrt(1 - y * y) * math.sin(b)))
                if way.dot(to) < -0.35: continue
                looks = (way + to * 0.7 + Vector((r.uniform(-0.5, 0.5), r.uniform(-0.2, 0.5), r.uniform(-0.5, 0.5)))).normalized(); long = Vector((r.uniform(-1, 1), r.uniform(-0.8, 0.8), r.uniform(-1, 1))).cross(looks).normalized(); side = looks.cross(long); half = wide * r.uniform(0.075, 0.12); c = middle + way * s * r.uniform(0.86, 0.95)
                tufts['leafLight' if y > 0.5 and r.random() < 0.5 else 'leafMid' if y > 0.1 or r.random() < 0.4 else 'leafDark'].append([tuple(c + q) for q in (long * half, side * half * 0.55, -long * half, -side * half * 0.55)])
        rod((0, SOLE, 0), (0, top - 0.1 - big * 0.154, 0), 0.16, 'bark')
        for col, some in tufts.items(): shown([p for f in some for p in f], [tuple(range(4 * i, 4 * i + 4)) for i in range(len(some))], col)


def wall_lamps():
    """A flat lamp on every wall where one burns: its upper edge at the wall, its lower one standing out."""
    for x, y, z, _, *way in CITY['lamps']:
        if way:
            with at(x, y, z, ry=math.degrees(math.atan2(*way))): shown([(-0.13, -0.10, 0.10), (0.13, -0.10, 0.10), (0.13, 0.10, 0), (-0.13, 0.10, 0)], [(0, 1, 2, 3)], 'bulb', glow=3)


def last_band():
    """The roofs in the haze before the known places, so that these do not float over bare ground. Upright faces in three tiers, in true metres round the eye and shrunk towards it like them (place.known)."""
    far = (1180, 1130, 1085); down = -27; k = 1 / SMALLER; to = lambda bearing, away, y: (away * math.sin(math.radians(bearing - NORTHWEST)), y, -away * math.cos(math.radians(bearing - NORTHWEST)))
    with at(EYE[0], EYE[1] - EYE[1] * k, EYE[2], s=k):
        with part('lastBand', moves=False):
            for tier, a, b, top, col, lit in CITY['last']:
                m, half = (a + b) / 2, math.degrees(0.8 / far[tier]); y0, y1 = top - 4, top - 2.4
                # A lit window is cut into its face. Laid before it, the picture's depth could not tell the two apart so far away.
                for p, q, y, high, glow in ((a, m - half, down, top, 0), (m - half, m + half, down, y0, 0), (m - half, m + half, y0, y1, 2), (m - half, m + half, y1, top, 0), (m + half, b, down, top, 0)) if lit else ((a, b, down, top, 0),): add([to(p, far[tier], y), to(q, far[tier], y), to(q, far[tier], high), to(p, far[tier], high)], [(0, 1, 2, 3)], 'shade' if glow else col, keep=True, glow=glow)
        for bearing, away, y in CITY['lastLamps']: mark('lastGlow', *to(bearing, away, y), size=0.12)


def ground():
    """One flat face under everything, with a hole where the street, the yards and the houses round them have their own, and the main road where it goes on out of the city."""
    e = 320; x0, x1, z0, z1 = WEST, EAST, -17.5, FRONTS; [panel((a, SOLE, d), (1, 0, 0), (0, 0, -1), b - a, d - c, 'farRoof') for a, b, c, d in ((-e, e, -e, z0), (-e, e, z1, e), (-e, x0, z0, z1), (x1, e, z0, z1))]
    m0, m1 = BEHIND_GATE['main road']; [panel((m0, ROAD, b), (1, 0, 0), (0, 0, -1), m1 - m0, b - a, 'asphalt') for a, b in ((-250, -44), (48, 250))]


def build():
    with weight(ACROSS): across_backs()
    with weight(FAR_OFF):
        each = {}
        for k, h in enumerate(CITY['houses']): each.setdefault(h['part'], []).append((k, h))
        for name, some in each.items():
            with part(name, moves=False):
                for k, h in some:
                    with weight(ACROSS if h['near'] else FAR_OFF): house(h, k)
                [crown(*t) for t in CITY['trees'] if name == ('acrossFar' if t[1] > 40 else 'farLeft' if t[0] < -60 else 'farRight' if t[0] > 40 and t[1] > -45 else 'farBack')]
        with part('farGround', moves=False): ground()
        with part('farLamps', moves=False): wall_lamps()
        last_band()
    for x, y, z, size, *way in CITY['lamps']: mark('farGlow', x + 0.1 * way[0] if way else x, y, z + 0.1 * way[1] if way else z, size=size)
