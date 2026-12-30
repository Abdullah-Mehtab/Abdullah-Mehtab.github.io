# ABOUTME: The back of the house as one sees it from the yard and from the roof of the low wing: its own thin brick with stone foot and bands, piers, a toothed cornice, windows with shutters, the open door to the yard, pipes and lanterns, and the wing's wall with its plank door.
# ABOUTME: The balcony over the back door is finish.py's, everything from the edge of the roofs up is rooftop.py's, and what stands before the wall is yard_work.py's.
from pieces import *

# The bricks of the pattern 'smallbrick' (shading.js): how high a course is and how long a brick, every other course half a brick further on. What is cut out of the wall or stands out of it keeps to them.
COURSE, BRICK = 0.052, 0.17
FOOT, FOOT_OUT, BAND_OUT, PIER_OUT = 0.18, 0.050, 0.050, 0.042          # how high the stone foot is, and how far foot, bands and piers stand before the wall
BAND = (STOREY - 0.05, 0.10)                 # the stone band under the terraces: its foot, its height
CORNICE = 121 * COURSE                       # where the cornice begins
PIPE_OUT = 0.112                             # from the wall to the middle of a drain pipe, so that it passes before foot and band
WIDE, HIGH_ = 0.80, 1.10                     # a window
DOOR, OVER = (0.62, 0.0, 2.12), (0.55, STOREY, 2.05)          # the two doors in the middle: half as wide as they are, where they begin, how high they are
# The windows, seen from the house's middle in the world's x: x, sill, lit, iron bars, how far each shutter stands away from the wall (degrees, the left one as one sees it first), and on which side of the sill more water runs down (0: none does).
WINDOWS = {'yard': ((4.6, 1.3, False, 6, 62, 24, 1), (6.6, 1.3, False, 6, 38, 71, 0), (10.8, 1.4, True, 6, 18, 47, -1)), 'high': ((4.4, 4.4, True, 0, 33, 58, 0), (6.6, 4.4, False, 0, 74, 15, -1)), 'wing': ((-6.6, 4.4, False, 0, 27, 66, 0), (-4.4, 4.4, False, 0, 52, 20, 1))}
PIERS = (3.20, TOWER - 0.17)                 # their middles
LANTERNS = ((2.4, 2.35), (9.2, 2.30))        # x, foot of the glass
# Where salt and rain have eaten the faces of the bricks away: in half bricks from the house's middle, course by course from the third on, which lies behind the stone foot. Each course begins and ends at a joint of its own. Beside each place a brick or two that went by itself: its course, from, to.
WORN = {'under the window': (-50, ((-5, 3), (-6, 6), (-7, 5), (-8, 4), (-7, 5), (-4, 4), (-5, 3), (-2, 6), (1, 5), (2, 4)), ((8, -10, -8), (13, -3, -1))), 'at the corner': (-148, ((-3, 3), (-4, 4), (-5, 5), (-6, 2), (-5, 3), (-2, 6), (1, 5), (2, 4)), ((6, 6, 8),))}


def behind():
    """The frame of the back wall: one stands in the yard and looks at the house, the wall is z 0, and x runs to the right as one sees it, which is -x in the world."""
    return at(0, 0, BACKWALL, ry=180)


# The brick keeps a little under WALL and HIGH, because this wall is the largest of all: together they are what place.MAY_USE leaves for it. Things on it that nobody can come near get as few as the wall behind them.
BRICKS, LOFTY, NEAR = 0.535, 0.33, 0.44


# ---- brick and stone -----------------------------------------------------------------------------------------------------

def joint(x, row):
    """The joint between two bricks of this course that is nearest to x."""
    half = 0.5 * (row % 2); return (round(x / BRICK + half) - half) * BRICK


def brickwork(x0, x1, y0, y1, holes=(), shades=()):
    """A wall in one piece with holes in it (from x, from y, to x, to y), and bricks of another shade (the same and a colour), the later over the earlier. Its faces meet corner to corner, so that no light shines through between them however ragged a hole is,
    and because the shaded bricks are part of the wall one light lies over all of it: laid on it as sheets of their own each of them would get its own."""
    holes, shades = ([(*[round(q, 4) for q in h[:4]], *h[4:]) for h in some] for some in (holes, shades)); x0, x1, y0, y1 = (round(q, 4) for q in (x0, x1, y0, y1)); ys = sorted({y0, y1, *[q for h in (*holes, *shades) for q in (h[1], h[3]) if y0 < q < y1]}); rows = []
    for a, b in zip(ys, ys[1:]):
        y, runs = (a + b) / 2, []; gaps, dark = [h for h in holes if h[1] < y < h[3]], [h for h in shades if h[1] < y < h[3]]; xs = sorted({x0, x1, *[q for h in (*gaps, *dark) for q in (h[0], h[2]) if x0 < q < x1]})
        for p, q in zip(xs, xs[1:]):
            m = (p + q) / 2; col = next((h[4] for h in reversed(dark) if h[0] < m < h[2]), 'brickOld')
            if any(h[0] < m < h[2] for h in gaps) or q - p < 1e-5: continue
            if runs and runs[-1][1] == p and runs[-1][2] == col: runs[-1][1] = q
            else: runs.append([p, q, col])
        rows.append(runs)
    f, cols, ids = [], [], {}
    def corner(x, y): return ids.setdefault((round(x, 4), round(y, 4)), len(ids))
    ends = [sorted({x for r in rows[max(k - 1, 0):k + 1] for s in r for x in s[:2]}) for k in range(len(ys))]
    for k, r in enumerate(rows):
        for a, b, col in r:
            low, high = ([corner(x, ys[q]) for x in ends[q] if a <= x <= b] for q in (k, k + 1)); at_ = {ids[key]: key[0] for key in ids}; before = len(f)
            if len(low) == len(high) == 2: f.append((*low, *reversed(high)))
            else:
                while len(low) > 1 or len(high) > 1:          # a strip of triangles between the corners below and those above
                    if len(high) == 1 or (len(low) > 1 and at_[low[1]] <= at_[high[1]]): f.append((low[0], low[1], high[0])); low = low[1:]
                    else: f.append((low[0], high[1], high[0])); high = high[1:]
            cols += [col] * (len(f) - before)
    first = len(FACES); add([(x, y, 0) for x, y in ids], f, 'brickOld', keep=True)
    for face, col in zip(FACES[first:], cols): face['col'] = PALETTE[col]


def worn(place, r):
    """The holes of such a place, a list of courses for each: (from x, from y, to x, to y, left chip, right chip). A chip is a broken corner, (how far along the brick, how deep), and never two of them one over the other."""
    first, courses, single = WORN[place]; out = []
    for low, rows in ((3, courses), *((k, ((a, b),)) for k, a, b in single)):
        holes, before = [], [False, False]
        for k, (a, b) in enumerate(rows, low):
            chips = [None if before[i] or r.random() < 0.3 else (r.uniform(0.020, 0.050), r.uniform(0.014, 0.024)) for i in (0, 1)]; before = [c is not None for c in chips]; holes.append(((first + a) * BRICK / 2, k * COURSE, (first + b) * BRICK / 2, (k + 1) * COURSE, *chips))
        out.append(holes)
    return out


def rims(places):
    """How far these holes reach in the face of the wall, broken corners and all."""
    return [(a - (p[0] if p else 0), y0, b + (q[0] if q else 0), y1) for holes in places for a, y0, b, y1, p, q in holes]


def eaten(holes, r, deep=0.034):
    """What one sees in such a place: the broken edge as thick as the lost brick was, the dark core behind it, some bricks that have held out, and under a large one crumbs on the ground."""
    v, f, broken = [], [], []
    def face(*p): k = len(v); v.extend(p); f.append(tuple(range(k, k + len(p))))
    def edge(x, chip, s): return [(x + s * chip[0], 0), (x, -chip[1]), (x, -deep)] if chip else [(x, 0), (x, -deep)]          # one end of a course seen from above, from the face of the wall inwards
    def ledge(wide, narrow, y, up):
        """What lies between the ends of two courses, one over the other: the top of the lower one or the underside of the upper one."""
        line = [p for p in wide if p not in narrow] + [p for p in reversed(narrow) if p not in wide]
        for p, q in zip(line[1:] + line[:1], line[2:] + line[:2]):
            c = line[1] if len(wide) == 3 else line[0]; area = (p[0] - c[0]) * (q[1] - c[1]) - (q[0] - c[0]) * (p[1] - c[1])
            if abs(area) > 1e-7: face(*[(x, y, z) for x, z in ((c, p, q) if (area < 0) == up else (c, q, p))])
    for k, (a, y0, b, y1, p, q) in enumerate(holes):
        for s, line in ((-1, edge(a, p, -1)), (1, edge(b, q, 1))):
            for (x, z), (x_, z_) in zip(line, line[1:]):
                face(*((x, y0, z), (x_, y0, z_), (x_, y1, z_), (x, y1, z))[::-s])
                if x != x_: broken.append(f.pop())          # where a brick has broken through one sees its inside and no joint
        if k + 1 == len(holes): ledge(edge(a, p, -1), edge(b, q, 1), y1, False); continue
        c, _, d, _, m, n = holes[k + 1]
        for low, high, wider in ((edge(a, p, -1), edge(c, m, -1), a < c or (a == c and p)), (edge(b, q, 1), edge(d, n, 1), b > d or (b == d and q))):
            if low != high: ledge(low if wider else high, high if wider else low, y1, not wider)
    a, y0, b, _, p, q = holes[0]
    if y0 > FOOT: ledge(edge(a, p, -1), edge(b, q, 1), y0, True)
    add(v, f, 'brickOld', keep=True); add(v, broken, 'brickOne', keep=True); left, right, top = min(h[0] for h in holes), max(h[2] for h in holes), holes[-1][3]; low = max(y0, 0.16); panel((left, low, -deep), (1, 0, 0), (0, 1, 0), right - left, top - low, 'brickDamp')
    if len(holes) > 1:
        for a, y0, b, *_ in holes[1:-3]:          # none near the top, where the hole is hardly wider than a brick, and no two side by side
            before = False
            for i in range(round((b - a) / BRICK)):
                before = not before and r.random() < 0.13
                if before: out = r.uniform(0.010, 0.026); box(BRICK - 0.010, COURSE - 0.009, out + 0.006, a + (i + 0.5) * BRICK, y0 + 0.0045, -deep + out / 2 - 0.003, 'brickOld', skip='k', ry=r.uniform(-2, 2), rz=r.uniform(-1, 1))
        for k in range(3): s = r.uniform(0.012, 0.030); box(s * 1.6, s * 0.7, s, left + (right - left) * (k + r.uniform(0.2, 0.8)) / 3, 0, FOOT_OUT + r.uniform(0.02, 0.07), 'terracotta', ry=r.uniform(0, 180))


def stones(x0, x1, y, high, out, r, long=1.7):
    """A row of dressed stones along the wall, none quite as long as the next, with thin joints. On the ground one sees nothing of their underside."""
    n = max(1, round((x1 - x0) / long)); cuts = [x0, *[x0 + (x1 - x0) * (k + r.uniform(-0.16, 0.16)) / n for k in range(1, n)], x1]; c = 0.010
    for a, b in zip(cuts, cuts[1:]):
        h, o = y + high - r.uniform(0, 0.004), out - r.uniform(0, 0.003); side = ([(0.001, y), (o - c, y), (o, y + c)] if y else [(o, y)]) + [(o, h - c), (o - c, h), (0, h)]; m = len(side)
        v = [(x, q, z) for x in (a + 0.002, b - 0.002) for z, q in (*side, (0, y))]; w = m + 1; add(v, [(k, w + k, w + k + 1, k + 1) for k in range(m - 1)] + [tuple(range(w)), tuple(range(2 * w - 1, w - 1, -1))], 'stone')


def soldiers(wide, r, close=True, high=3.3 * COURSE, out=0.014):
    """The flat arch over an opening: bricks that stand on their heads, leaning a little to both sides, in light mortar. Its foot is at 0. close: whether anybody gets near enough to see how far they stand out."""
    n = round(wide / 0.066) | 1; h = wide / 2; lean = 1.13; out = out if close else 0.0095
    with numbered(THIN): flat([(-h, 0.0), (h, 0.0), (lean * h, high), (-lean * h, high)], 0.0045, 'stone')
    for k in range(n):
        a, b, top = -h + wide * k / n + 0.0045, -h + wide * (k + 1) / n - 0.0045, high - 0.004; line, z = [(a, 0.0), (b, 0.0), (lean * b, top), (lean * a, top)], out - r.uniform(0, 0.004) * close; t = 0.004; col = r.choice(('terracotta', 'terracotta', 'terracotta', 'terracotta', 'rust', 'shutterRust'))
        if close: add([(*p, 0.004) for p in line] + [(a + t, t, z), (b - t, t, z), (lean * b - t, top, z), (lean * a + t, top, z)], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], col, keep=True)
        else: add([(*p, z) for p in line], [(0, 1, 2, 3)], col, keep=True)


def cornice(x0, x1):
    """Under the edge of the roof: a course that stands out a little, a course of bricks laid across the corner like teeth, and two courses over them that throw the rain off the wall. Its left end goes round the corner of the house."""
    y, a, b = CORNICE, 0.030, 0.090
    for low, high, out in ((0, COURSE, a), (2 * COURSE, 2 * COURSE, b)):
        box(x1 - x0 + out, high, out, (x0 + x1 - out) / 2, y + low, out / 2, 'brickOld', c=0.006, skip='k'); box(out, high, 0.2, x0 - out / 2, y + low, -0.1, 'brickOld', c=0.006, skip='rf')
    box(0.055, COURSE, 0.2, x0 - 0.0275, y + COURSE, -0.1, 'brickOld', skip='rtb'); n = round((x1 - x0 + 0.05) / BRICK); step = (x1 - x0 + 0.05) / n; v = []; y0, y1 = y + COURSE, y + 2 * COURSE
    for k in range(2 * n + 1): p = x0 - 0.05 + k * step / 2, 0.076 if k % 2 else 0.018; v += [(p[0], y0, p[1]), (p[0], y1, p[1])]
    f = [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(2 * n)] + [(4 * k + 2, 4 * k, 4 * k + 4) for k in range(n)]; add(v, f, 'brickOld', keep=True)


# ---- what water and smoke have done ----------------------------------------------------------------------------------------

def damp(x0, x1, wettest, r):
    """Damp that has climbed out of the ground over the stone foot, all along the wall: two to five courses, one more or one less every few bricks, further up at the wettest places, and darker two courses lower."""
    first = math.floor(x0 / BRICK) - 1; tall, h, stays, out = [], 3, 0, []
    for i in range(math.ceil((x1 - x0) / BRICK) + 3):
        if not stays: h = min(max(h + r.choice((-1, 1)), 2), 5); stays = r.randint(1, 3)
        stays -= 1; tall.append(max(h, round(7.4 - 5 * min(abs((first + i + 0.5) * BRICK - w) for w in wettest))))
    for k in range(3, 11):
        x = joint(x0 - BRICK / 2, k)
        while x < x1:
            p, q, up = max(x, x0), min(x + BRICK, x1), tall[int((x + BRICK / 2) / BRICK - first)]; x += BRICK
            if q - p > 0.001 and k <= 3 + up: out.append((p, k * COURSE, q, (k + 1) * COURSE, 'brickDamp' if k <= 1 + up else 'brickSoot'))
    return out


def brick_at(x, k, col):
    """The brick of this course that lies at x."""
    a = joint(x - BRICK / 2, k); return a, k * COURSE, a + BRICK, (k + 1) * COURSE, col


def run(x, top, courses, r):
    """Where water runs down a wall it soaks brick after brick: every one under the place it comes from, then here and there one, and further down only a shade."""
    first = round(top / COURSE) - 1; return [brick_at(x + r.uniform(-0.03, 0.03), first - k, 'brickDamp' if k < 0.55 * courses else 'brickSoot') for k in range(courses) if k < 0.5 * courses or r.random() < 0.72]


def under_sill(x, top, more, r):
    """What the rain leaves under a window: the course the sill lies on, and a run near each of its ends. more: on which side the longer one is."""
    if not more: return []
    k = round(top / COURSE) - 1; w = WIDE / 2 + 0.10; a, b = joint(x - w, k), joint(x + w, k); return [(a, k * COURSE, b, (k + 1) * COURSE, 'brickSoot'), *[q for s in (-1, 1) for q in run(x + s * (WIDE / 2 + 0.02), top, 9 if s == more else 5, r)]]


def soot(x, y, r):
    """What years of warm, dusty air leave on the bricks over a lantern: most of those right above it, fewer to the sides and further up."""
    first = math.ceil(y / COURSE); last = first + 7; return [brick_at(x + s * BRICK, k, 'brickSoot') for k in range(first, last) for s in (-1, 0, 1) if r.random() < (0.9 if s == 0 else 0.45 - 0.25 * (k - first) / (last - first))]


def pier(x, y0, y1, shades=()):
    """A flat pier of brick before the wall, two bricks wide. The damp climbs up on it as on the wall behind it."""
    c = 0.005
    with at(x, 0, 0): box(2 * BRICK, y1 - y0, PIER_OUT, 0, y0, PIER_OUT / 2, 'brickOld', c=c, skip='fktb')
    with at(0, 0, PIER_OUT): brickwork(x - BRICK + c, x + BRICK - c, y0 + c, y1 - c, (), [h for h in shades if h[0] < x + BRICK and h[2] > x - BRICK])


# ---- windows and doors ---------------------------------------------------------------------------------------------------

def grille(w, h, n, z, across=(0.12, 0.86)):
    """Iron bars in an opening: square ones set on their edge, as the smith has them, through flat ones that go across."""
    with numbered(SLICK): [box(0.011, h, 0.011, -w / 2 + w * (k + 0.5) / n, 0, z, 'metalDark', ry=45, skip='tb') for k in range(n)]; [box(w, 0.020, 0.006, 0, h * y, z, 'metalDark', skip='lr') for y in across]


def shutter(w, h, close):
    """One leaf of a window's shutter, hung at its left edge: slats that lean between two uprights. Where somebody comes near them there are more slats, and the edges of the uprights are cut."""
    bar, n, c = 0.042, 7 if close else 5, 0.006 if close else 0
    for x in (bar / 2, w - bar / 2): box(bar, h, 0.030, x, 0, 0, 'woodDark', c=c)
    for y in (0.004, h * 0.5 - bar / 2, h - bar - 0.004): box(w - 2 * bar, bar, 0.024, w / 2, y, 0, 'woodDark', skip='lr')
    for low, high in ((bar + 0.004, h * 0.5 - bar / 2), (h * 0.5 + bar / 2, h - bar - 0.004)): step = (high - low) / n; [box(w - 2 * bar, step * 1.10, 0.0058, w / 2, low + (k - 0.04) * step, 0, 'woodDark', rx=-18, skip='lrt') for k in range(n)]


def window(x, y, lit, iron, left, right, r, light, close=True):
    """A window with its stone sill, the flat arch over it, and two shutters of dark wood that somebody has pushed open, neither as far as the other."""
    with at(x, y, 0), weight(light):
        reveal(-WIDE / 2, WIDE / 2, 0, HIGH_, 0.10, 'brickOld', 'stone'); window_in(WIDE, HIGH_, 0.10, 'woodDark', lit, (1, 1), None, curtain='chai' if lit else None)
        if iron: grille(WIDE, HIGH_, iron, -0.045)
        box(WIDE + 0.20, 0.07, 0.14, 0, -0.07, 0.068, 'stone', c=0.011, skip='k')
        with at(0, HIGH_, 0): soldiers(WIDE + 0.06, r, close)
        for s, turn in ((-1, left), (1, right)):
            with numbered(SLICK), at(s * (WIDE / 2 + 0.012), 0.012, 0.0155 * math.cos(math.radians(turn)) + 0.002, s=(s, 1, 1)):
                with at(ry=-turn): shutter(WIDE / 2 - 0.004, HIGH_ - 0.022, close)
                if close: [box(0.016, 0.055, 0.020, 0.001, h, -0.009, 'charcoal') for h in (0.14, HIGH_ - 0.20)]


def treads(wide, c=0.012):
    """Where the corners of a doorstep this wide lie along it."""
    return [-wide / 2, -wide / 2 + c, *[wide * (k / 6 - 0.5) * 0.84 for k in range(7)], wide / 2 - c, wide / 2]


def worn_stone(wide, z0, z1, high, dip, cut=(1, 1), hollow=None, meets=None):
    """A doorstep in one stone, hollow in the middle where everybody treads. It lies from z0 to z1. cut: whether its edges there are cut, 0 where it meets another stone; hollow: how wide the hollow is, if not as wide as the stone. meets: how wide the stone beside it is; both then have the same corners where they touch, or one would see through between them.
    The cut is flat, so that all of it is laid out with the top (sheet.py): at 45 degrees some lengths would go with the front and stand out in a light of their own."""
    c = 0.012; back, front = [c * k for k in cut]; hollow = hollow or wide; xs = treads(wide); xs = sorted(xs + [x for x in treads(meets or wide) if abs(x) < wide / 2 - c and min(abs(x - q) for q in xs) > 0.002]); sole = lambda x: high - dip * math.exp(-(x / (hollow * 0.23)) ** 2); v, f = [], []; m = 6
    for i, x in enumerate(xs): y = sole(x) - (c if i in (0, len(xs) - 1) else 0); v += [(x, 0, z0), (x, y - back * 0.7, z0), (x, y, z0 + max(back * 1.5, 0.002)), (x, y, z1 - max(front * 2.0, 0.002)), (x, y - front * 0.9, z1), (x, 0, z1)]
    f = [(m * i + k, m * i + k + 1, m * i + m + k + 1, m * i + m + k) for i in range(len(xs) - 1) for k in range(m - 1)] + [tuple(range(m)), tuple(range(m * len(xs) - 1, m * len(xs) - 1 - m, -1))]; add(v, f, 'stone')


def doorway(half, y, high):
    """What lines one of the two openings in the middle of the wall: boards right through it, a frame outside with a beam across, let a finger's breadth into the brick, a plain one inside."""
    with at(0, 0, -0.003): reveal(-half, half, y, y + high, 0.197, 'woodDark', 'stone')          # it begins where the cut edge of posts and beam does
    for s in (-1, 1): box(0.09, high, 0.072, s * (half + 0.045), y, 0.026, 'woodDark', c=0.007, skip='k'); box(0.048, high, 0.026, s * (half + 0.024), y, -0.213, 'woodDark', skip='f')
    box(2 * half + 0.32, 0.12, 0.096, 0, y + high, 0.036, 'woodDark', c=0.009, skip='k'); box(2 * half + 0.096, 0.048, 0.026, 0, y + high, -0.213, 'woodDark', skip='f')


def back_door():
    """The way between the arcade and the yard. It always stands open: both leaves are turned right back against the wall and hooked there."""
    half, y, high = DOOR; r = random.Random(812)
    with weight(BRICKS): doorway(half, y, high); worn_stone(2 * half - 0.004, -0.2, 0, 0.056, 0.012, (1, 0), 1.48, 1.48); worn_stone(1.48, 0, 0.34, 0.056, 0.012, (0, 1), None, 2 * half - 0.004)
    with weight(0.5):
        for s in (-1, 1):
            with at(s * (half + 0.012), 0.070, 0.088, s=(s, 1, 1)):
                leaf_of_door(0.585, high - 0.085)
                if s < 0: cyl(0.030, 0.008, 0.535, 0.956, 0.0225, 'charcoal', 14, rx=90); tube([(0.535 + p, 0.920 + q, 0.0355) for p, q, _ in hoop(0.040, 18)], 0.006, 'charcoal', 7, closed=True)          # the ring it is pulled shut by
                for h in (0.22, 1.62): box(0.20, 0.034, 0.007, 0.10, h, 0.0255, 'charcoal'); cyl(0.011, 0.075, -0.004, h - 0.020, 0.014, 'charcoal', 9)
                with numbered(AIRY): tube([(0.560, 1.30, 0.020), (0.612, 1.302, 0.012), (0.655, 1.285, -0.090)], 0.0045, 'charcoal', 5)
    with at(0, high + 0.12, 0), weight(BRICKS): soldiers(2 * half + 0.34, r)


def balcony_door():
    """The door from the arcade upstairs onto the balcony. Its leaves stand open inside, against the wall of the arcade."""
    half, y, high = OVER
    with weight(LOFTY): doorway(half, y, high)
    with weight(0.25), at(0, y, -0.2, ry=180):
        for s in (-1, 1):
            with at(s * (half + 0.012), 0.012, 0.050, s=(s, 1, 1)):
                w, h = half - 0.02, high - 0.03; box(w, h, 0.038, w / 2, 0, 0, 'wood', c=0.006); [box(w - 0.15, h * 0.40, 0.014, w / 2, q, 0.024, 'woodDark', c=0.005, skip='k') for q in (0.13, h * 0.5 + 0.06)]; box(0.030, 0.045, 0.030, w - 0.04, 1.0, -0.034, 'charcoal')


def plank_door():
    """The shut door of the wing's store room: planks on two battens, an iron strap, a bolt. Over it a barred light, for a lamp is on in there. Its middle is at 0, the wall at z 0."""
    r = random.Random(815); reveal(-0.46, 0.46, 0.004, 2.01, 0.12, 'brickOld', 'stone'); panel((-0.46, 0, -0.100), (1, 0, 0), (0, 1, 0), 0.92, 2.01, 'woodDark')
    with weight(0.6):
        for s in (-1, 1): box(0.06, 2.01, 0.075, s * 0.43, 0, -0.055, 'woodDark', c=0.006)
        box(0.80, 0.06, 0.075, 0, 1.95, -0.055, 'woodDark', c=0.006); worn_stone(0.918, -0.12, FOOT_OUT, 0.045, 0.008)
        for k in range(5): box(0.1555, 1.875 + r.uniform(-0.006, 0.006), 0.026, -0.3165 + k * 0.1583, 0.060, -0.078 + r.uniform(-0.0015, 0.0015), 'wood', c=0.004)
        for y in (0.27, 1.52): box(0.74, 0.115, 0.024, 0, y, -0.054, 'wood', c=0.006); [box(0.013, 0.013, 0.005, x, y + 0.024 + 0.055 * (k % 2), -0.040, 'charcoal', skip='k') for k, x in enumerate([-0.3165 + i * 0.1583 for i in range(5)])]
        for y in (0.312, 1.562): box(0.46, 0.034, 0.007, -0.155, y, -0.0395, 'charcoal'); cyl(0.012, 0.070, -0.392, y - 0.018, -0.036, 'charcoal', 9)
        cyl(0.0085, 0.24, 0.265, 1.010, -0.047, 'metalDark', 8, rz=-90); box(0.150, 0.060, 0.005, 0.300, 0.980, -0.0625, 'charcoal'); [box(0.018, 0.034, 0.026, x, 0.993, -0.048, 'charcoal') for x in (0.250, 0.345)]; box(0.026, 0.049, 0.045, 0.435, 0.9855, -0.030, 'charcoal'); tube([(0.300, 1.010, -0.042), (0.300, 0.965, -0.026)], 0.0055, 'metalDark', 7)
    with at(0, 2.20, 0), weight(NEAR):
        reveal(-0.34, 0.34, 0, 0.30, 0.12, 'brickOld', 'stone'); sheet(0.60, 0.22, 0, 0.15, -0.096, 'chai', uv=False, glow=1); [box(0.04, 0.30, 0.040, s * 0.32, 0, -0.095, 'woodDark', c=0.004) for s in (-1, 1)]; [box(0.60, 0.04, 0.040, 0, y, -0.095, 'woodDark', c=0.004) for y in (0, 0.26)]
        grille(0.68, 0.30, 6, -0.045, (0.5,))
        with at(0, 0.30, 0): soldiers(0.74, r)
    lamp('point', 0, 2.33, 0.16, 1.8, 0.10)


# ---- what hangs on the wall ------------------------------------------------------------------------------------------------

def rain_pipe(foot):
    """The pipe that takes the rain of the roof: a square head under the roof's edge, which the water falls into, and the pipe down from it."""
    drain_pipe(CORNICE + 0.05, foot, out=PIPE_OUT)
    with at(0, foot - 0.065, PIPE_OUT + 0.125, rx=20.5), numbered(THIN): flat([(0.050 * math.cos(a), 0.050 * math.sin(a)) for a in [2 * math.pi * k / 16 for k in range(16)]], 0.004, 'black')          # its open mouth
    with numbered(SLICK): lathe([(0.095, 0), (0.155, 0.13), (0.155, 0.27), (0.166, 0.27), (0.166, 0.300), (0.146, 0.300), (0.140, 0.16), (0, 0.15)], 0, CORNICE + 0.004, PIPE_OUT + 0.006, 'pipe', 4, ry=45, smooth=False, caps='b')


def wall_lantern(x, y):
    """One of the house's lanterns on an iron plate, and the cable that feeds it: it comes out of a small round box, and the box has its own out of the wall."""
    high = 3.13
    with numbered(SLICK): lantern(x, y, 0, 11); box(0.075, 0.13, 0.010, x, y + 0.195, 0.005, 'black', c=0.003); cyl(0.035, 0.028, x, high, 0, 'black', 16, rx=90, caps='t')
    with numbered(AIRY): tube([(x, y + 0.32, 0.009), (x, high - 0.030, 0.009)], 0.006, 'black', 6); tube([(x + 0.030, high, 0.010), (x + 0.062, high, 0.010), (x + 0.072, high, -0.004)], 0.006, 'black', 6)


def grate():
    """The gully the pipe empties into: a cement rim in the bricks of the yard, and a cast grate with one flat face. No paw fits between its bars."""
    a, b = 0.158, 0.122; t = 0.006
    for s in (-1, 1): box(2 * a, 0.045, a - b, 0, t - 0.045, s * (a + b) / 2, 'cement'); box(a - b, 0.045, 2 * b, s * (a + b) / 2, t - 0.045, 0, 'cement'); panel((s * b, -0.14, -s * b), (0, 0, s), (0, 1, 0), 2 * b, 0.101, 'gutter'); panel((s * b, -0.14, s * b), (-s, 0, 0), (0, 1, 0), 2 * b, 0.101, 'gutter')
    panel((-b, -0.14, b), (1, 0, 0), (0, 0, -1), 2 * b, 2 * b, 'waterDark'); n = 6; wide = (2 * b - (n + 1) * 0.018) / n
    for k in range(n): box(wide, 0.016, 2 * b, -b + 0.018 + wide / 2 + k * (wide + 0.018), t - 0.018, 0, 'metalDark', skip='fk')
    for z in (-0.045, 0.045): box(2 * b, 0.010, 0.016, 0, t - 0.030, z, 'metalDark')


def sandals():
    """Leather sandals as they are worn here: two broad straps that cross, and one behind the heel. Somebody has stepped out of them."""
    long = 0.128
    def rim(a): return 0.036 * math.copysign(abs(math.sin(a)) ** 0.52, math.sin(a)) * (1.07 - 0.20 * math.cos(a)), long * math.cos(a)
    sole = [(p, -q) for p, q in [rim(2 * math.pi * k / 18) for k in range(18)]]          # laid flat, what was up looks to -z
    def strap(z0, z1, high, wide, along=0.0):
        """A band of leather over the foot, from the left edge of the sole at z0 to its right edge at z1."""
        def shape(u, v): q = (v - 0.5) * wide; a, b = rim(-math.acos((z0 + q) / long))[0] + 0.002, rim(math.acos((z1 + q) / long))[0] - 0.002; return a + (b - a) * u, 0.0175 + high * math.sin(math.pi * u) ** 0.62, z0 + (z1 - z0) * u + q + along * math.sin(math.pi * u)
        with numbered(LINE): cloth(shape, 6, 1, 'leather', gap=0.0014)
    for s, x, z, turn in ((1, -0.075, 0.02, -9), (-1, 0.065, -0.045, 14)):
        with at(x, 0, z, ry=turn, s=(s, 1, 1)):
            prism(sole, 0.011, 0, 0.011, 0, 'black', rx=-90, caps='f'); prism([(p * 0.95, q * 0.97) for p, q in sole], 0.006, 0, 0.017, 0, 'rope', rx=-90, caps='f')
            strap(-0.080, -0.006, 0.046, 0.034); strap(-0.006, -0.080, 0.053, 0.034); strap(0.045, 0.045, 0.040, 0.014, 0.068)


# ---- all of it -----------------------------------------------------------------------------------------------------------

def yard_side():
    """The wall as one sees it from the yard, up to the terraces."""
    r = random.Random(810); x0, x1 = -EDGE, -WING[1]; places = [p for name in WORN for p in worn(name, r)]; gone = rims(places); half, _, high = DOOR
    wet = [*damp(x0, -0.74, (-7.6,), r), *damp(0.74, x1, (x1,), r), *[b for x, y, *_, more in WINDOWS['yard'] for b in under_sill(-x, y - 0.07, more, r)], *[b for x, y in LANTERNS for b in soot(-x, y + 0.36, r)]]
    with part('backWallYard', moves=False), behind():
        with weight(BRICKS):
            cuts, holes = (x0, -PIERS[1], -PIERS[0], x1), [(-half, 0, half, high), *[(-x - WIDE / 2, y, -x + WIDE / 2, y + HIGH_) for x, y, *_ in WINDOWS['yard']], *gone]
            for a, b in zip(cuts, cuts[1:]): brickwork(a, b, 2 * COURSE, STOREY, [h for h in holes if a < h[0] < b], [h for h in wet if h[0] < b and h[2] > a and not any(abs((h[0] + h[2]) / 2 + p) < BRICK / 2 for p in PIERS)])          # in three pieces that meet behind the piers
            panel((x0, 0, -0.2), (0, 0, 1), (0, 1, 0), 0.2, STOREY, 'brickOld')
            with weight(THING): [eaten(p, r) for p in places]          # small faces need finer light
            for x in (-0.74, half): panel((x, 0, 0), (1, 0, 0), (0, 1, 0), 0.74 - half, 2 * COURSE, 'brickOld')          # beside the doorstep, where no foot covers it
            for a, b in ((x0 - FOOT_OUT, -0.74), (0.74, x1 - 0.02)): stones(a, b, 0, FOOT, FOOT_OUT, r)
            box(FOOT_OUT, FOOT, 0.174, x0 - FOOT_OUT / 2, 0, -0.088, 'stone', c=0.009, skip='rb'); box(BAND_OUT, BAND[1], 0.174, x0 - BAND_OUT / 2, BAND[0], -0.088, 'stone', c=0.009, skip='r')
            for a, b in ((x0 - BAND_OUT, -1.30), (1.30, x1 - 0.026)): stones(a, b, *BAND, BAND_OUT, r, 2.4); box(b - a - 0.03, 1.5 * COURSE, 0.022, (a + b) / 2 + (0.015 if a < 0 else -0.015), BAND[0] - 1.5 * COURSE, 0.011, 'brickOld', c=0.004, skip='kt')
            for x in PIERS: pier(-x, FOOT - 0.01, BAND[0] + 0.02, wet)
        for x, y, lit, iron, left, right, _ in WINDOWS['yard']: window(-x, y, lit, iron, left, right, r, NEAR)
        with at(-SEATS['gully'][0], 0, 0), weight(0.5): rain_pipe(0.16)
        with weight(THING): [wall_lantern(-x, y) for x, y in LANTERNS]
        lamp('point', -10.8, 1.95, 0.34, 3.5, 0.18)
    with part('backGully', moves=False), seat('gully'), weight(BRICKS): grate()
    with part('backDoor', moves=False):
        with behind(): back_door()
        with seat('sandals'), weight(2 * THING): sandals()          # so small that a sole would have three dots across


def high_side():
    """The upper floor to the right of the balcony and behind it."""
    r = random.Random(820); x0, x1 = -TOWER, -WING[1]; half, y, high = OVER; wet = [b for x, h, *_, more in WINDOWS['high'] for b in under_sill(-x, 4.264, more, r)]
    with part('backWallHigh', moves=False), behind(), weight(LOFTY):
        brickwork(x0, x1, STOREY, TOP, [(-half, y, half, y + high), *[(-x - WIDE / 2, h, -x + WIDE / 2, h + HIGH_) for x, h, *_ in WINDOWS['high']], (x0, CORNICE + 0.01, x1, CORNICE + 4 * COURSE - 0.01)], wet); panel((x0, STOREY, -0.2), (0, 0, 1), (0, 1, 0), 0.2, STOREY, 'brickOld'); cornice(x0, TOWER)
        for x in PIERS: box(2 * BRICK, CORNICE - BAND[0] - BAND[1], PIER_OUT, -x, BAND[0] + BAND[1], PIER_OUT / 2, 'brickOld', c=0.005, skip='ktb')
        box(-1.52 - x0, 0.066, 0.020, (x0 - 1.32) / 2, 4.264, 0.010, 'brickOld', c=0.004, skip='k')
        for x, h, lit, iron, left, right, _ in WINDOWS['high']: window(-x, h, lit, iron, left, right, r, LOFTY, False)
        balcony_door(); lamp('point', -4.4, 4.95, 0.34, 3.5, 0.18)


def over_wing():
    """The upper floor to the left, which rises from the roof of the low wing."""
    r = random.Random(830); x0, x1, sill = -WING[1], -WING[0], 4.264
    with part('backWallWing', moves=False), behind():
        with weight(BRICKS):
            brickwork(x0, x1, WING[4], sill, (), [b for x, _, *_, more in WINDOWS['wing'] for b in under_sill(-x, sill, more, r)]); stones(x0 + 0.246, x1, *BAND, BAND_OUT, r, 2.4)
        with weight(LOFTY):
            brickwork(x0, x1, sill, TOP, [*[(-x - WIDE / 2, h, -x + WIDE / 2, h + HIGH_) for x, h, *_ in WINDOWS['wing']], (x0, CORNICE + 0.01, x1, CORNICE + 4 * COURSE - 0.01)]); panel((x1, STOREY, 0), (0, 0, -1), (0, 1, 0), 0.2, STOREY, 'brickOld'); box(x1 - x0, 0.066, 0.020, (x0 + x1) / 2, sill, 0.010, 'brickOld', c=0.004, skip='k')
            for x, h, lit, iron, left, right, _ in WINDOWS['wing']: window(-x, h, lit, iron, left, right, r, LOFTY, False)
        with at(7.7, 0, 0), weight(0.5): rain_pipe(3.14)


def wing_wall():
    """The low wing's wall to the yard, up to its roof."""
    r = random.Random(840); x0, x1 = -WING[3], -WING[2]; door, top = -SEATS['plankDoor'][2], WING[4] - 0.11 - 1.5 * COURSE; wet = [*damp(x0, door - 0.46, (x0,), r), *damp(door + 0.46, x1, (x1,), r), *[b for x in (13.80, 13.93) for b in run(x, top, 18, r)]]          # under the spout of its roof the wall is wet far down
    with part('wingWall', moves=False), at(WING[1], 0, 0, ry=90):
        with weight(BRICKS):
            brickwork(x0, x1, 2 * COURSE, WING[4], [(door - 0.46, 0, door + 0.46, 2.01), (door - 0.34, 2.20, door + 0.34, 2.50)], wet); panel((x1, 0, 0), (0, 0, -1), (0, 1, 0), 0.02, WING[4], 'brickOld')
            for a, b in ((x0 + FOOT_OUT, door - 0.46), (door + 0.46, x1)): stones(a, b, 0, FOOT, FOOT_OUT, r)
            stones(x0 + 0.002, x1, WING[4] - 0.11, 0.10, BAND_OUT, r, 2.4); box(x1 - x0, 1.5 * COURSE, 0.022, (x0 + x1) / 2, WING[4] - 0.11 - 1.5 * COURSE, 0.011, 'brickOld', c=0.004, skip='kt')
        with at(door, 0, 0), weight(BRICKS): plank_door()


def build():
    yard_side(); high_side(); over_wing(); wing_wall()
