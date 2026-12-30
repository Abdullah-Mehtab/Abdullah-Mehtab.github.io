# ABOUTME: The walls that close the yard and the side yard, as old as the house and never as well kept: the far wall with its broken end, the arch between the two yards, both walls of the side yard, the neighbour's blind door.
# ABOUTME: And what belongs to them: the pile of old bricks that is the way up, four empty clay pots on the far wall, the kitchen bed at its foot, the brick seat along the house, the raised bed, three crates. The plants are mango.py's.
from pieces import *

COURSE, BRICK = 0.052, 0.17                  # a brick of the pattern 'smallbrick' (shading.js): what is broken out of these walls keeps to it
STONE, OVER = 0.08, 0.06                     # the stones on the walls: how thick, how far they stand out over the face
WALLS = 0.55                                 # how much light these walls get: a little under WALL, because they are most of what this script has to share its light with
CLAY = ('terracotta', 'brickOne', 'brickOne', 'rust')          # single bricks: colours without a pattern, or joints would run across them
# The broken end of the far wall, from the left: from where on it is how many courses high.
BROKEN = ((-1.615, 15), (-1.00, 21), (-0.45, 26), (0.20, 30), (1.00, 33))
SEAM = 2.10                                  # here the broken end meets the rest of the wall, behind plaster


# ---- shapes these walls need ---------------------------------------------------------------------------------------------

def ribbon(line, z0, z1, col):
    """The narrow side along an outline, from z0 forward to z1. The outline goes round against the clock, so that this looks away from it."""
    n = len(line); add([(x, y, z) for z in (z0, z1) for x, y in line], [(k, k + 1, k + 1 + n, k + n) for k in range(n - 1)], col, keep=True)


def cut(outline, deep, col, c=0.008, back=False, hidden=()):
    """A stone or a brick of any outline (against the clock), its face at z 0 with cut edges, and so deep behind it. hidden: which of its narrow sides lie against something, counted from the first corner."""
    n = len(outline); p = [Vector((*q, 0)) for q in outline]; ways = [(b - a).normalized() for a, b in zip(p, p[1:] + p[:1])]; inwards = [Vector((-w.y, w.x, 0)) for w in ways]
    small = [q + (a + b) * (c / (1 + a.dot(b))) for q, a, b in zip(p, inwards[-1:] + inwards, inwards)]; near = [tuple(t) for t in tessellate_polygon([small])]; turned = lambda t: (small[t[1]] - small[t[0]]).cross(small[t[2]] - small[t[0]]).z < 0
    v = [(q.x, q.y, -deep) for q in p] + [(q.x, q.y, -c) for q in p] + [(q.x, q.y, 0) for q in small]; near = [t[::-1] if turned(t) else t for t in near]
    add(v, [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in (0, 1) for k in range(n) if j or k not in hidden] + [tuple(2 * n + i for i in t) for t in near] + [t[::-1] for t in near if back], col, keep=True)


def slab(x0, x1, z0, z1, top, high, col, c=0.008, corner=(), hidden=()):
    """A flat stone from x0 to x1 and from z0 at the back to z1 in front, its upper side at top. corner: what runs along where its right front corner has broken off, measured from that corner."""
    with at(0, top, 0, rx=-90): cut([(x0, -z1), *([(x1 - a, -z1 + b) for a, b in corner] or [(x1, -z1)]), (x1, -z0), (x0, -z0)], high, col, c, hidden=hidden)


def brick(x, y, z, r, turn):
    """One old brick lying on its broad side."""
    with at(x, y, z, ry=turn): slab(-0.083, 0.083, -0.0425, 0.0425, 0.050, 0.050, r.choice(CLAY), 0.005)


def joint(x, row):
    """The joint between two bricks of this course that is nearest to x. Every other course begins half a brick further on."""
    half = 0.5 * (row % 2); return (round(x / BRICK + half) - half) * BRICK


# ---- plaster, damp, stones -------------------------------------------------------------------------------------------------

def noise(x, y, seed):
    """A soft hilly number between -1 and 1 for every place, the same each time."""
    i, j = math.floor(x), math.floor(y); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); at_ = lambda p, q: (math.sin(p * 127.1 + q * 311.7 + seed * 74.7) * 43758.5453) % 1.0
    return 2 * ((at_(i, j) * (1 - u) + at_(i + 1, j) * u) * (1 - v) + (at_(i, j + 1) * (1 - u) + at_(i + 1, j + 1) * u) * v) - 1


def rough(x, y, seed):
    """Hills with smaller ones on them: how the rim of a broken place runs."""
    return 0.55 * noise(x / 0.42, y / 0.34, seed) + 0.30 * noise(x / 0.17, y / 0.15, seed + 1) + 0.15 * noise(x / 0.08, y / 0.08, seed + 2)


def thinned(line, off):
    """The same line with as few corners as keep it within `off` of where it ran."""
    if len(line) < 3: return line
    a, b = Vector((*line[0], 0)), Vector((*line[-1], 0)); way = b - a
    def far(p): q = Vector((*p, 0)) - a; t = max(0.0, min(1.0, q.dot(way) / max(way.dot(way), 1e-12))); return (q - way * t).length
    k = max(range(1, len(line) - 1), key=lambda i: far(line[i])); return [*thinned(line[:k + 1], off)[:-1], *thinned(line[k:], off)] if far(line[k]) > off else [line[0], line[-1]]


def fields(kinds):
    """The patches in a field of small squares that each have a kind: squares of one kind that touch, side by side."""
    left, out = {(i, j) for j in range(len(kinds)) for i in range(len(kinds[0]))}, []
    for square in sorted(left):
        if square not in left: continue
        left.remove(square); mine = [square]
        for p, q in mine:
            for o in ((p + 1, q), (p - 1, q), (p, q + 1), (p, q - 1)):
                if o in left and kinds[o[1]][o[0]] == kinds[q][p]: left.remove(o); mine.append(o)
        out.append((kinds[square[1]][square[0]], mine))
    return out


def borders(kinds):
    """The outlines of those patches: for every patch its kind and its outlines, the outer one against the clock and the holes in it the other way round. An outline is a list of pieces, each from one corner where
    three patches meet to the next, so that both neighbours of a border get the very same line."""
    ny, nx = len(kinds), len(kinds[0]); kind = lambda i, j: kinds[j][i] if 0 <= i < nx and 0 <= j < ny else None; patches = fields(kinds); seen = {square: n for n, (_, mine) in enumerate(patches) for square in mine}
    def meets(p): i, j = p; near = [kind(i - 1, j - 1), kind(i, j - 1), kind(i, j), kind(i - 1, j)]; return sum(near[k] != near[k - 1] for k in range(4)) > 2 or p in ((0, 0), (nx, 0), (nx, ny), (0, ny))
    out = []
    for n, (what, mine) in enumerate(patches):
        ahead = {}
        for p, q in mine:
            for o, a, b in (((p, q - 1), (p, q), (p + 1, q)), ((p + 1, q), (p + 1, q), (p + 1, q + 1)), ((p, q + 1), (p + 1, q + 1), (p, q + 1)), ((p - 1, q), (p, q + 1), (p, q))):
                if seen.get(o) != n: ahead.setdefault(a, []).append(b)
        loops = []
        while ahead:
            first = min(ahead); line = [first]; before = None
            while True:
                here = line[-1]; ways = ahead[here]; turn = lambda b: 0 if before is None else (here[0] - before[0]) * (b[1] - here[1]) - (here[1] - before[1]) * (b[0] - here[0])
                b = max(ways, key=turn); ways.remove(b); before = here
                if not ways: del ahead[here]
                if b == first and (first not in ahead or max(ahead[first], key=lambda c: (b[0] - here[0]) * (c[1] - b[1]) - (b[1] - here[1]) * (c[0] - b[0])) == line[1]): break
                line.append(b)
            stops = [k for k, p in enumerate(line) if meets(p)] or [line.index(min(line))]; loops.append([[*line[a:b]] if b > a else [*line[a:], *line[:b]] for a, b in ((stops[k], stops[(k + 1) % len(stops)] + 1) for k in range(len(stops)))])
        out.append((what, loops))
    return out


def joined(outer, holes):
    """One outline out of an outline and the holes in it: a cut leads to each hole and back. Everything in corners of xy."""
    def crosses(a, b, c, d): s = lambda p, q, o: (q[0] - p[0]) * (o[1] - p[1]) - (q[1] - p[1]) * (o[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 and s(c, d, a) * s(c, d, b) < 0
    rest = sorted(holes, key=lambda h: min(p[0] for p in h))
    while rest:
        hole = rest.pop(0); lines = [(l[k - 1], l[k]) for l in (outer, hole, *rest) for k in range(len(l))]
        for _, i, j in sorted((math.dist(p, q), i, j) for i, p in enumerate(outer) for j, q in enumerate(hole)):
            if not any(crosses(outer[i], hole[j], c, d) for c, d in lines): break
        outer = [*outer[:i + 1], *hole[j:], *hole[:j + 1], *outer[i:]]
    return outer


def ears(p):
    """The triangles of an outline, against the clock. tessellate_polygon() in Blender loses pieces of one that touches itself along the cuts to its holes, as joined() makes them."""
    left, out = list(range(len(p))), []; side = lambda a, b, c: (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0])
    if len(p) < 3: return []          # a speck of which thinned() has left a line
    while len(left) > 3:
        for k in range(len(left)):
            a, b, c = left[k - 1], left[k], left[(k + 1) % len(left)]
            if side(a, b, c) > 1e-12 and not any(q not in (a, b, c) and min(side(a, b, q), side(b, c, q), side(c, a, q)) > 1e-12 for q in left): out.append((a, b, c)); left.pop(k); break
        else: raise SystemExit(f'an outline of old_wall() crosses itself near {p[left[0]]}: another seed, or thin its lines less')
    return [*out, tuple(left)]


def old_wall(x0, x1, high, kind):
    """A wall under old plaster, all of it one skin, so that one light lies over it and nothing on it looks pasted on: ochre, where rain has washed the colour out paler and then grey, and where the plaster has come away the brick a finger's breadth behind it.
    kind(x, y): which of these a place is. 'behind' is brick that somebody else draws, up to where the plaster ends."""
    nx, ny = round((x1 - x0) / 0.03), round(high / 0.03); wide, tall = (x1 - x0) / nx, high / ny; kinds = [[kind(x0 + (i + 0.5) * wide, (j + 0.5) * tall) for i in range(nx)] for j in range(ny)]; bare, thick, lines, ids, faces, cols = ('brickOld', 'brickDamp', 'behind'), 0.013, {}, {}, [], []
    # Crumbs of a few squares go to whatever lies round them.
    for _ in range(3):
        for what, mine in fields(kinds):
            near = [kinds[q][p] for i, j in mine for p, q in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)) if 0 <= p < nx and 0 <= q < ny and kinds[q][p] != what] if len(mine) < 22 else []
            if near:
                for i, j in mine: kinds[j][i] = max(sorted(set(near)), key=near.count)
    patches = borders(kinds); place = lambda p: (x0 + p[0] * wide, p[1] * tall); rim_ = lambda p: p[0] in (0, nx) or p[1] in (0, ny)
    def line_of(piece):
        """A piece of a border as it is drawn: the steps of the squares smoothed away, the same from both sides."""
        back = tuple(piece) > tuple(piece[::-1]); key = tuple(piece[::-1] if back else piece)
        if key not in lines:
            p = [place(q) for q in key]
            if not all(rim_(q) for q in key):
                for _ in range(2): p = [p[0], *[tuple((a[k] + 2 * b[k] + c[k]) / 4 for k in (0, 1)) for a, b, c in zip(p, p[1:], p[2:])], p[-1]]
            if key[0] == key[-1]: m = len(p) // 2; lines[key] = [*thinned(p[:m + 1], 0.022)[:-1], *thinned(p[m:], 0.022)]
            else: lines[key] = thinned(p, 0.022)
        return lines[key][::-1] if back else lines[key]
    # Which way the brick lies from every corner of a broken rim: there the rim comes down to it.
    drawn = [(what, [[line_of(piece) for piece in loop] for loop in loops]) for what, loops in patches]; edges = {(a, b): what for what, loops in drawn for loop in loops for line in loop for a, b in zip(line, line[1:])}; broken = [(a, b) for (a, b), what in edges.items() if what not in bare and edges.get((b, a)) in bare]; sink = {}
    for a, b in broken:
        way = (Vector((*b, 0)) - Vector((*a, 0))).normalized()
        for p in (a, b): sink[p] = sink.get(p, Vector((0, 0, 0))) + Vector((way.y, -way.x, 0))
    for (x, y), v in sink.items(): sink[(x, y)] = (x if min(abs(x - x0), abs(x - x1)) < 1e-6 else x + v.normalized().x * 0.011, y if min(y, high - y) < 1e-6 else y + v.normalized().y * 0.011)
    def corner(p, z): return ids.setdefault((round(p[0], 5), round(p[1], 5), z), len(ids))
    for what, loops in drawn:
        if what == 'behind': continue
        z = 0 if what in bare else thick; outlines = [[sink.get(p, p) if z == 0 else p for line in loop for p in line[:-1]] for loop in loops]; size = lambda l: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1])); outlines.sort(key=size, reverse=True); one = joined(outlines[0], outlines[1:]); at_ = [corner(p, z) for p in one]
        for t in ears(one): faces.append(tuple(at_[k] for k in t)); cols.append(what)
    # Its rims, and its end at x0: the arch beside it stands a finger's breadth further back, and one would look in behind the plaster.
    ends = [(a, b) for (a, b), what in edges.items() if what not in bare and a[0] == b[0] and abs(a[0] - x0) < 1e-6]
    for a, b in broken + ends: faces.append((corner(b, thick), corner(a, thick), corner(sink.get(a, a), 0), corner(sink.get(b, b), 0))); cols.append('greyPlaster')
    first = len(FACES); add(list(ids), faces, 'brickOld', keep=True)
    for face, col in zip(FACES[first:], cols): face['col'] = PALETTE[col]


def weathered(patches, gaps, high, seed, left=None):
    """What rain, salt and buckets have done to such a wall. patches: where its plaster has come away, each a middle and how far from it. gaps: where water comes through between two stones on it. left: where the plaster ends altogether. Gives back what old_wall() asks for."""
    r = random.Random(seed); runs = [(x, r.uniform(0.55, 1.25), r.uniform(0.055, 0.085)) for x in gaps]
    def gone(x, y): return max([1 - math.hypot((x - a) / w, (y - b) / h) for a, b, w, h in patches] + [(0.13 - y) / 0.35 + 0.35 * noise(x / 0.9, 0.5, seed + 4)]) + 0.75 * rough(x, y, seed)
    def kind(x, y):
        # Plaster comes away with whole bricks under it: half of what decides is asked at the middle of the brick, so that the rim keeps jumping along the joints.
        row = math.floor(y / COURSE); half = 0.5 * (row % 2); off = 0.5 * gone(x, y) + 0.5 * gone((math.floor(x / BRICK + half) + 0.5 - half) * BRICK, (row + 0.5) * COURSE); n = rough(x, y, seed + 8)
        wet = max([1 - abs(x - a - 0.05 * noise(y / 0.25, a, seed + 3)) / (wide * (1.1 - (high - y) / long)) for a, long, wide in runs if high - y < long], default=-1.0) + 0.25 * n
        if left is not None and x < left + 0.32 * (0.8 - y) + 0.26 * noise(y / 0.55, 3.5, seed + 5) + 0.22 * n: return 'behind'
        if off > 0 and (left is None or x > SEAM + 0.03): return 'brickDamp' if y < 0.26 + 0.16 * noise(x / 0.7, 0.5, seed + 6) + 0.08 * n or wet > 0.1 else 'brickOld'
        wash = 0.40 + 0.17 * noise(x / 1.1, 0.5, seed + 7) - y + 0.24 * n
        if wash > 0: return 'limeGrey'
        return 'ochreFront' if wash > -0.10 - 0.10 * noise(x / 0.5, y / 0.3, seed + 9) or wet > 0 or off > -0.10 + 0.2 * noise(x / 0.3, y / 0.3, seed + 10) else 'ochreWall'
    return kind


def copings(x0, x1, top, back, r, n, broken=()):
    """The stones on a wall whose face is at z 0, from OVER before it to back behind it, with gaps one could put a knife into. broken: which of them have lost a corner. Gives back where the gaps are."""
    long = (x1 - x0) / n; cuts = [x0, *[x0 + long * (k + r.uniform(-0.07, 0.07)) for k in range(1, n)], x1]
    for k, (a, b) in enumerate(zip(cuts, cuts[1:])): slab(a + 0.003, b - 0.003, -back, OVER - r.uniform(0, 0.006), top - r.uniform(0, 0.002), STONE, 'stone', 0.012, ((0.120, 0), (0.092, 0.026), (0.050, 0.034), (0.030, 0.070), (0, 0.088)) if k in broken else (), (6,) if k in broken else (2,))
    panel((x0, top - STONE, 0), (1, 0, 0), (0, 0, 1), x1 - x0, OVER, 'stone'); return cuts[1:-1]


# ---- the yard's far wall -----------------------------------------------------------------------------------------------------

def far_wall():
    """Old thin brick under ochre plaster. Its left end has come down in steps: nobody has laid stones on it, and the bricks stand out like teeth where the next ones are gone."""
    face, rear, high = YARD_WALL; deep = face - rear; r = random.Random(901); top = high - STONE; right = YARD_X[1]
    with at(0, 0, face):
        rows = [joint(next(x for x, n in BROKEN if n > k), k) if k >= BROKEN[0][1] else BROKEN[0][0] for k in range(33)]; edge = [(rows[0], 0.0)]
        for k, (a, b) in enumerate(zip(rows, rows[1:]), 1):
            if a != b: edge += [(a, k * COURSE), (b, k * COURSE)]
        edge.append((rows[-1], top)); flat([(SEAM, 0), (SEAM, top), *edge[::-1]], 0, 'brickOld')
        with weight(THING): ribbon(edge[:0:-1], -deep, 0, 'brickOld')
        gaps = copings(0.985, right + 0.012, high, deep + OVER, r, 12, (2, 8))
        old_wall(1.02, right, top, weathered(((5.35, 0.62, 0.95, 0.62), (2.75, 1.42, 0.50, 0.30), (8.95, 0.95, 0.55, 0.42), (11.35, 1.50, 0.95, 0.26), (13.30, 0.40, 0.70, 0.42)), [gaps[k] for k in (2, 7)], top, 921, 1.55))
        with weight(FAR_OFF): panel((right, 0, -deep), (-1, 0, 0), (0, 1, 0), right - 1.02, top, 'brickRaw'); [panel((b, 0, -deep), (-1, 0, 0), (0, 1, 0), b - a, n * COURSE, 'brickRaw') for (a, n), (b, _) in zip(BROKEN, BROKEN[1:])]
        # Weeds have found a hold where stones and courses are gone.
        for x, y, z in ((-1.52, 15, -0.18), (-0.56, 21, -0.20), (0.07, 26, -0.05), (0.93, 30, -0.17)): tuft(x, y * COURSE, z, r, r.uniform(0.07, 0.11), blades=3)


def old_bricks():
    """What has come down from that wall, cleaned and piled up for the day when somebody mends it. She goes up over it: three steps, the highest 0.416. Only where one sees the upper side of a course does every brick lie there for itself."""
    r = random.Random(902); steps = (3, 0.50, 0.30), (6, 0.315, 0.27), (8, 0.175, 0.24); left, back = -0.50, -0.30; under = 0
    for n, (rows, right, front) in enumerate(steps):
        for k in range(under, rows - 1): slab(left + r.uniform(0, 0.012), right - r.uniform(0, 0.016), back, front - r.uniform(0, 0.010), (k + 1) * COURSE, COURSE, 'brickOld', 0.004, hidden=(2,))
        above = steps[n + 1] if n < 2 else (0, -9, -9); under = rows; deep = round((front - back) / 0.087); wide = (front - back) / deep; full = round((right - left) / BRICK)
        for j in range(deep):
            z = back + (j + 0.5) * wide; half = j % 2; edges = [left, *[left + (right - left) * (i + 0.5 * half) / full for i in range(1 - half, full)], right]
            for i, (a, b) in enumerate(zip(edges, edges[1:])):
                if b < above[1] - 0.01 and z + wide / 2 < above[2] - 0.01: continue          # under the next step
                last = i == len(edges) - 2; out = r.uniform(-0.010, 0.004); slab(a + r.uniform(0, 0.005) * (i == 0), b + out * last, z - wide / 2, z + wide / 2 + out * (j == deep - 1), rows * COURSE - r.uniform(0, 0.003), COURSE, r.choice(CLAY), 0.005, hidden=[q for q, gone in enumerate((j < deep - 1, not last, True, i > 0)) if gone])
    for x, y, z, turn in ((0.405, 3, 0.190, 8), (0.385, 4, 0.140, 38), (0.240, 6, -0.12, 86)): brick(x, y * COURSE, z, r, turn)


def pots():
    """Four empty pots that dry on the wall and wait for a paw. One has lost a piece of its rim, in one water has left its lime."""
    seg, high = 16, YARD_WALL[2]
    for k, x in enumerate(CLAY_POTS):
        with loose('clay', x, high, -17.13, 0.24, 0.095, ry=70 * k), weight(THING):
            empty_pot(seg, {2: 0.012, 3: 0.030, 4: 0.036, 5: 0.022} if k == 1 else {})
            if k == 2: rim_ = [0.108 + 0.016 * math.sin(2 * a + 1) + 0.007 * math.sin(5 * a) for a in [2 * math.pi * i / seg for i in range(seg)]]; belt(seg, 0.046, rim_)


def belt(seg, low, tops):
    """Lime on a pot's belly: a thin skin from one height up to a line that wanders."""
    out = ((0.062, 0.010), (0.090, 0.070), (0.095, 0.105), (0.086, 0.150)); r_at = lambda h: next(a + (b - a) * (h - p) / (q - p) for (a, p), (b, q) in zip(out, out[1:]) if h <= q) + 0.0036; v = []
    for hs in ([low + 0.006 * math.sin(3 * k) for k in range(seg)], [0.076] * seg, tops): v += [(r_at(h) * math.cos(2 * math.pi * k / seg), h, r_at(h) * math.sin(2 * math.pi * k / seg)) for k, h in enumerate(hs)]
    add(v, [(j * seg + k, (j + 1) * seg + k, (j + 1) * seg + (k + 1) % seg, j * seg + (k + 1) % seg) for j in (0, 1) for k in range(seg)], 'limeGrey', smooth=True, keep=True)


def empty_pot(seg, bite):
    """A water pot, plain inside, where one only looks in through its neck, and with a piece broken out of its rim. bite: how deep that goes at each of its sides. Belly and neck are two bodies: a belly by itself counts as a ball for sheet.py and
    gets light that goes round it, the whole pot would get one single tone. Its foot belongs to the neck: on the map of a ball's skin it would lie over everything."""
    lathe([(0.052, 0), (0.062, 0.010), (0.090, 0.070), (0.095, 0.105), (0.086, 0.150), (0.062, 0.188)], col='terracotta', seg=seg)
    out = [(0.062, 0.188), (0.056, 0.206), (0.070, 0.228), (0.069, 0.240)]; rows = out + [(0.061, 0.240), (0.049, 0.206)]; v = []
    for j, (r, h) in enumerate(rows):
        for k in range(seg):
            end = 0.240 - bite.get(k, 0); low, high = next((p, q) for p, q in zip(out, out[1:]) if p[1] <= min(end, 0.2399) < q[1]); broad = low[0] + (high[0] - low[0]) * (end - low[1]) / (high[1] - low[1]); q, y = (r, h) if h <= end else (broad - 0.007 * (j >= len(out)), end); a = 2 * math.pi * k / seg; v.append((q * math.cos(a), y, q * math.sin(a)))
    n = len(rows); v += [(0.052 * math.cos(2 * math.pi * k / seg), 0, 0.052 * math.sin(2 * math.pi * k / seg)) for k in range(seg)]; add(v, [(j * seg + k, (j + 1) * seg + k, (j + 1) * seg + (k + 1) % seg, j * seg + (k + 1) % seg) for j in range(n - 1) for k in range(seg)] + [tuple(n * seg + k for k in range(seg))], 'terracotta', smooth=True, keep=True); cyl(0.050, 0.001, 0, 0.200, 0, 'soil', seg, caps='t')


def kitchen_bed():
    """The bed at the foot of that wall: old bricks set on their corners like the teeth of a saw, each leaning on the next, and earth that has been dug."""
    x0, x1, front, back, _ = KITCHEN_BED; r = random.Random(903); side = 0.090; step = side * math.sqrt(2) + 0.0045; down = side / math.sqrt(2); top = 0.110
    def tooth(sink): h = top - sink; cut([(0, h), (-down, h - down), (h - 2 * down, 0), (h, 0)], 0.050, r.choice(CLAY), 0.005, back=True, hidden=(1, 2))
    for k in range(21):
        with at(x0 + 0.090 + k * step, 0, front - r.uniform(0, 0.006)): tooth(r.uniform(0, 0.012))
    for x, turn in ((x0 + 0.001, -90), (x1 - 0.001, 90)):
        for k in range(4):
            with at(x, 0, (back + 0.075 if turn < 0 else front - 0.125) + k * step * (1 if turn < 0 else -1), ry=turn): tooth(r.uniform(0, 0.012))
    soil(x0 + 0.03, x1 - 0.03, back, front - 0.03, 0.050, 0.007, 17, r, 3, 0.021)
    for k in range(4): s = r.uniform(0.016, 0.030); lathe([(s * 0.85, 0), (s * 0.95, s * 0.45), (0, s * 1.15)], x0 + 0.30 + 0.70 * k + r.uniform(-0.09, 0.09), 0.038, r.uniform(back + 0.12, front - 0.14), 'soil', 6, ry=r.uniform(0, 60), smooth=False)          # clods


def soil(x0, x1, z0, z1, y, rough, nx, r, nz, furrow=0.0):
    """Earth that somebody has dug: a surface with lumps in it, level again at its rim. furrow: how far it goes up and down from one row of plants to the next."""
    v = [(x0 + (x1 - x0) * i / nx, y + (r.uniform(-rough, rough) + (furrow if i % 2 else -furrow) if 0 < i < nx and 0 < k < nz else 0), z1 + (z0 - z1) * k / nz) for k in range(nz + 1) for i in range(nx + 1)]
    add(v, [(k * (nx + 1) + i, k * (nx + 1) + i + 1, (k + 1) * (nx + 1) + i + 1, (k + 1) * (nx + 1) + i) for k in range(nz) for i in range(nx)], 'soil', smooth=True, keep=True)


# ---- the arch between the two yards --------------------------------------------------------------------------------------------

def arch_wall():
    """The wall between the yards with a cusped arch in it. At its left foot, where everybody brushes past with buckets, the plaster has gone from all three sides of the brick."""
    x0, x1, front, back, high, wide, up = ARCH; mid, h, deep, top, s = (x0 + x1) / 2, (x1 - x0) / 2, front - back, high - STONE, 0.012; line, foot = arch(wide, up, 5, 0.40, 4); w = wide / 2
    c = COURSE; gone = ((-h, 9 * c), (-h + 0.040, 9 * c), (-h + 0.044, 10 * c), (-w, 10 * c + 0.004)), ((0, 10 * c + 0.004), (0.045, 10 * c - 0.003), (0.049, 12 * c), (0.130, 12 * c), (0.134, 11 * c), (deep, 11 * c + 0.004)), ((w, 11 * c + 0.004), (w + 0.030, 11 * c - 0.003), (w + 0.034, 9 * c), (h, 9 * c))          # where the plaster ends: in front, in the opening, behind
    for z, turn, edge in ((front, 0, gone[0]), (back, 180, gone[2])):
        with at(mid, 0, z, ry=turn):
            over_arches(-h, h, top, 0, [0], line, foot, 'ochreWall'); a, b = edge[0][0], edge[-1][0]; flat([*edge, (b, foot), (a, foot)], 0, 'ochreWall'); ribbon(edge, -s, 0, 'limeGrey')
            a, b = (w, h) if turn == 0 else (-h, -w); m = (a + b) / 2; flat([(a, 0), (b, 0), (b, 0.40), (m, 0.47), (a, 0.43)], 0, 'limeGrey'); flat([(a, 0.43), (m, 0.47), (b, 0.40), (b, foot), (a, foot)], 0, 'ochreWall'); 
            with weight(THING): rim(0, 0, line, 0.004, 0.0165, 'ochreFront', 1.045, 4)
            panel((-h, top, 0), (1, 0, 0), (0, 0, 1), 2 * h, OVER, 'stone')
    with at(mid, 0, front):
        with weight(THING): lining(0, foot, [(px, py - foot) for px, py in line], 0, -deep, 'ochreFront')
        box(h - w - s, 0.76, deep - 2 * s, -(h + w + s) / 2, 0, -deep / 2, 'brickOld', c=0.006, skip='blt')
        with at(-w, 0, 0, ry=90): flat([*gone[1], (deep, foot), (0, foot)], 0, 'ochreFront'); ribbon(gone[1], -s, 0, 'limeGrey')
        with at(w, 0, -deep, ry=-90): flat([(0, 0), (deep, 0), (deep, 0.43), (deep / 2, 0.49), (0, 0.43)], 0, 'limeGrey'); flat([(0, 0.43), (deep / 2, 0.49), (deep, 0.43), (deep, foot), (0, foot)], 0, 'ochreFront')
        slab(-w + 0.004, w - 0.004, -deep - 0.02, 0.02, 0.030, 0.030, 'stone', 0.009); [slab(a, b, -deep - OVER, OVER, high, STONE, 'stone', 0.012) for a, b in ((-h + 0.004, 0.07), (0.076, h + 0.012))]
    panel((x1, SIDE_WALL - 0.05, front), (0, 0, -1), (0, 1, 0), front + 9.24, top - SIDE_WALL + 0.05, 'ochreWall'); panel((x1, top, back - OVER), (1, 0, 0), (0, 0, 1), 0.012, deep + 2 * OVER, 'stone'); panel((x1 - 0.005, 0, -9.24), (0, 0, 1), (0, 1, 0), 0.02, top, 'ochreWall')
    crown = max(py for px, py in line if abs(px) < 0.03); lantern_on_chain(mid, crown, (front + back) / 2)


def plank(x, y, w, h, z, deep, col, c, hidden=()):
    """A flat piece of a door that one sees from the front only: its face at z with cut edges, and so deep behind it."""
    with at(x, y, z): cut([(0, 0), (w, 0), (w, h), (0, h)], deep, col, c, hidden=hidden)


def panelled_leaf(w, h, col, edge):
    """One leaf of an old door as pieces.leaf_of_door draws it, for a leaf whose back nobody sees: two panels that stand back in a frame, a shadow line round each. Hung at its left edge, its face at z 0.022."""
    bar = min(0.10, w * 0.17); flat([(0.005, 0.005), (w - 0.005, 0.005), (w - 0.005, h - 0.005), (0.005, h - 0.005)], 0, edge); [plank(x, 0, bar, h, 0.022, 0.030, col, 0.006) for x in (0, w - bar)]
    for y, high in ((0, 1.5 * bar), (h / 2 - bar / 2, bar), (h - bar, bar)): plank(bar, y, w - 2 * bar, high, 0.0215, 0.022, col, 0.005, (1, 3))
    for low, high in ((1.5 * bar, h / 2 - bar / 2), (h / 2 + bar / 2, h - bar)): plank(bar + 0.014, low + 0.014, w - 2 * bar - 0.028, high - low - 0.028, 0.014, 0.014, col, 0.009)


def lantern_on_chain(x, y, z):
    """A round glass in an iron basket that hangs from the crown of the arch."""
    r, m = 0.058, y - 0.185
    with at(x, m, z), numbered(SLICK):
        ball(r, 0, 0, 0, 'shade', 12, 8, glow=2); lathe([(0.020, r - 0.010), (0.052, r - 0.010), (0.050, r + 0.002), (0.016, r + 0.030), (0, r + 0.036)], col='black', seg=12); lathe([(0, -r - 0.016), (0.026, -r - 0.006), (0.030, -r + 0.010)], col='black', seg=12)
        for turn in (0, 90, 180, 270):
            with at(ry=turn): tube([((r + 0.004) * math.sin(a), (r + 0.004) * math.cos(a), 0) for a in [math.pi * (0.24 + 0.60 * k / 5) for k in range(6)]], 0.0035, 'black', 3, ends=False)
        links(((0, r + 0.030, 0), (0, y - m + 0.004, 0)), 3)
    halo(x, m, z, r); lamp('point', x, m - r - 0.06, z, 10, 0.06)


def links(line, n, r=0.0028):
    """A chain along a line: so many links, each a quarter turn on from the last."""
    a = [Vector(p) for p in line]; far = [0.0]
    for p, q in zip(a, a[1:]): far.append(far[-1] + (q - p).length)
    def spot(t): k = next(i for i in range(len(a) - 1) if t <= far[i + 1] + 1e-9); return a[k].lerp(a[k + 1], (t - far[k]) / (far[k + 1] - far[k]))
    for k in range(n):
        p, q = spot(far[-1] * k / n), spot(far[-1] * (k + 1) / n); way = (q - p).normalized(); side = way.cross(Vector((0, 0, 1)) if abs(way.z) < 0.9 else Vector((1, 0, 0))).normalized(); side = side if k % 2 else way.cross(side); half = (q - p).length / 2 + r
        with numbered(AIRY): tube([tuple((p + q) / 2 + way * half * c + side * half * 0.55 * s) for c, s in ((1, 0), (0.55, 1), (-0.55, 1), (-1, 0), (-0.55, -1), (0.55, -1))], r, 'charcoal', 3, closed=True)


def open_leaf():
    """The one leaf that is left of the door in the arch. It always stands open, turned right back against the neighbour's wall."""
    _, x1, _, back, _, wide, _ = ARCH; hinge = x1 - 0.040
    with numbered(SLICK), at(hinge, 0.034, back - 0.040, ry=-90, s=(-1, 1, 1)):
        panelled_leaf(wide - 0.01, 1.88, 'wood', 'woodDark')
        for h in (0.24, 1.58): box(0.26, 0.036, 0.007, 0.125, h, 0.0255, 'charcoal'); cyl(0.011, 0.080, -0.006, h - 0.022, 0.010, 'charcoal', 7); box(0.050, 0.020, 0.016, -0.022, h + 0.008, 0.010, 'charcoal')


# ---- the walls of the side yard ------------------------------------------------------------------------------------------------

def side_walls():
    """Two walls of the same brick, higher than the yard's, under the same old plaster. Behind their stones the neighbours' houses go up, so nothing is missing there."""
    top = SIDE_WALL - STONE; x0, x1, z0, z1 = ARCH[1], SIDE_X[1], SIDE_Z[1], SIDE_Z[0]; r = random.Random(904); stones_ = NEIGHBOURS['right'][0] - 0.005 - x1
    for place_, a, b, patches, n, seed in ((at(0, 0, z0), x0, x1, ((15.05, 1.10, 0.62, 0.75), (17.30, 0.35, 1.05, 0.50), (18.90, 1.95, 0.55, 0.36)), 5, 904), (at(x1, 0, 0, ry=-90), z0, z1, ((-7.75, 0.55, 0.70, 0.50), (-4.60, 1.55, 0.75, 0.62), (-1.65, 0.75, 1.15, 0.80)), 7, 914)):
        with place_:
            gaps = copings(a + 0.004 if n == 5 else a - stones_ + 0.003, b - OVER - 0.004 if n == 5 else b, SIDE_WALL, stones_, r, n, (1,) if n == 7 else ()); old_wall(a, b, top, weathered(patches, gaps[2::3], top, seed))
    # The end of the second one, over the page's garden wall and down behind it: from under the plaster into the neighbour's wall, or one looks past it into the hollow between them.
    panel((x1 - 0.014, GARDEN_WALL - 0.1, z1), (1, 0, 0), (0, 1, 0), stones_ + 0.021, top - GARDEN_WALL + 0.1, 'brickOld')
    with weight(0.1): panel((x1 - 0.014, 0, z1), (1, 0, 0), (0, 1, 0), stones_ + 0.021, GARDEN_WALL - 0.1, 'brickOld')
    with weight(WALLS): panel((x1, 0, z1), (0, 0, 1), (0, 1, 0), 0.11, GARDEN_WALL, 'brickOld')          # and seen from the yard: a hand's breadth from there to the garden wall


# ---- the neighbour's blind door ------------------------------------------------------------------------------------------------

def pointed(wide, high, rise, seg=8):
    """The line of a pointed arch as masonry.arch gives one: from its right foot over the crown to the left one, and how high its feet are. Flat over the shoulders, with a soft point."""
    half = lambda u: rise * (0.80 * (1 - u ** 2.3) ** (1 / 2.3) + 0.20 * (1 - u) ** 1.1); us = [math.cos(math.pi / 2 * (k / seg) ** 0.9) for k in range(seg)] + [0.0]; line = [(wide / 2 * u, high - rise + half(u)) for u in us]; return line + [(-x, y) for x, y in line[-2::-1]], high - rise


def blind_door():
    """The neighbour's old way through, shut for good: an arch in a frame of plaster that stands out from his wall, a fan of wooden rays over two dark leaves, a chain, and a step that many feet have worn."""
    out, w, h, step = 0.10, 0.625, 2.22, 0.20; line, _ = pointed(1.02, 2.10, 0.47); a = line[0][0]; sill = 1.60
    with numbered(SLICK):
        with at(0, 0, out):
            splits = [(a, 0.50), (0.555, 0.53), (0.60, 0.47), (w, 0.49)], [(-w, 0.44), (-0.61, 0.47), (-0.57, 0.42), (-a, 0.45)]          # so high the damp has washed the colour off
            flat([*splits[0], (w, h), (-w, h), *splits[1], *line[::-1]], 0, 'ochreWall')
            for split in splits: flat([(split[0][0], 0), (split[-1][0], 0), *split[::-1]], 0, 'limeGrey')
            for edge in ([(w, 0), (w, h)], [(-w, h), (-w, 0)]): ribbon(edge, -out, 0, 'ochreFront')
            rim(0, 0, line, 0.002, 0.015, 'ochreFront', 1.06, 4)
        lining(0, 0, line, out, 0, 'ochreFront')
        box(1.30, 0.050, out + 0.025, 0, h - 0.050, (out + 0.025) / 2, 'ochreFront', c=0.010, skip='k'); panel((-w, h, out), (1, 0, 0), (0, 0.06, -out), 2 * w, 1, 'limeGrey'); [flat_side(s * w, h, out) for s in (-1, 1)]          # rain runs off over a slope
        flat([(px * 0.995, py) for px, py in line if py >= sill], 0.012, 'farBrick'); box(2 * a, 0.060, 0.062, 0, sill, 0.034, 'woodDark', c=0.007, skip='lrk')
        for k in range(5):
            turn = math.radians(30 * (k + 1)); c, s = math.cos(turn), math.sin(turn); long = next(t for t in [0.52 - 0.01 * i for i in range(40)] if any(abs(px) >= abs(t * c) and py >= sill + 0.06 + t * s for px, py in line))
            with at(0, sill + 0.045, 0.022, rz=30 * (k + 1)): box(long - 0.056, 0.022, 0.018, (long + 0.056) / 2, -0.011, 0, 'woodDark', skip='lk')
        with at(0, sill + 0.045, 0.040): cut([(0.064 * math.cos(t), 0.064 * math.sin(t)) for t in [math.pi * k / 6 for k in range(7)]], 0.026, 'woodDark', 0.005)
        for s in (-1, 1):
            with at(s * (a - 0.004), step + 0.008, 0.030, s=(-s, 1, 1)):
                panelled_leaf(a - 0.008, sill - step - 0.010, 'woodDark', 'charcoal')
                for y in (0.055, 1.355): [lathe([(0.013, 0), (0, 0.010)], 0.045 + 0.1375 * k, y, 0.0215, 'metalDark', 6, rx=90) for k in range(4)]
        box(0.034, sill - step - 0.02, 0.016, 0, step + 0.012, 0.059, 'woodDark', c=0.004, skip='k')          # the strip that covers where the two leaves meet
        links([(-0.115, 1.045, 0.062), (-0.055, 0.985, 0.068), (0.0, 0.965, 0.074), (0.055, 0.985, 0.068), (0.115, 1.045, 0.062)], 7); [lathe([(0.020, 0), (0.017, 0.006), (0, 0.013)], s * 0.115, 1.045, 0.0525, 'charcoal', 8, rx=90) for s in (-1, 1)]
        padlock(0.0, 0.955, 0.078)
    worn_step(0.65, out, 0.45, step); box(2 * a, 0.022, out - 0.004, 0, step - 0.018, out / 2, 'stone', c=0.004, skip='bklr')


def flat_side(x, y, out):
    """The small three-cornered end under that slope."""
    s = 1 if x > 0 else -1; p = [(x, y, out), (x, y, 0), (x, y + 0.06, 0)]; add(p, [(0, 1, 2) if s > 0 else (2, 1, 0)], 'ochreWall', keep=True)


def padlock(x, y, z):
    """What closes the chain."""
    box(0.044, 0.040, 0.018, x, y - 0.066, z, 'brass', c=0.004)
    tube([(x + 0.014 * math.cos(a), y - 0.028 + 0.022 * math.sin(a), z) for a in [math.pi * k / 5 for k in range(6)]], 0.0032, 'steel', 4)


def worn_step(w, z0, z1, high):
    """One long stone, hollow where people have stood, its front edge rounded by their soles."""
    n = 8; c = 0.016; low = lambda x: high - 0.012 * math.exp(-(x / 0.30) ** 2); xs = [-w, -w + c, *[-w + c + (2 * w - 2 * c) * k / n for k in range(1, n)], w - c, w]; v = []
    for i, x in enumerate(xs): y = low(x) - (c if i in (0, len(xs) - 1) else 0); v += [(x, y, z0), (x, y, z1 - 0.030), (x, y - 0.009, z1 - 0.008), (x, y - 0.026, z1), (x, 0, z1)]
    m, last = 5, 5 * (len(xs) - 1); v += [(-w, 0, z0), (w, 0, z0)]; add(v, [(m * i + k + 1, m * (i + 1) + k + 1, m * (i + 1) + k, m * i + k) for i in range(len(xs) - 1) for k in range(m - 1)] + [(0, last + m, 4, 3, 2, 1), (last, last + 1, last + 2, last + 3, last + 4, last + m + 1)], 'stone', keep=True)


def wicket():
    """Three stumps and two bails that somebody has drawn on the wall with a piece of chalk. All strokes are one body, so that one light lies on them."""
    r, v, f = random.Random(906), [], []
    def stroke(a, b, wide):
        a, b = Vector((*a, 0)), Vector((*b, 0)); way = (b - a).normalized(); side = Vector((-way.y, way.x, 0)); n = 5; first = len(v)
        for k in range(n + 1): p = a.lerp(b, k / n) + side * r.uniform(-0.0035, 0.0035); half = wide * r.uniform(0.34, 0.56) * (0.45 if k in (0, n) else 1); v.extend((q.x, q.y, 0.004) for q in (p - side * half, p + side * half))
        f.extend((first + 2 * k, first + 2 * k + 2, first + 2 * k + 3, first + 2 * k + 1) for k in range(n))
    for x in (-0.105, 0.002, 0.108): stroke((x + r.uniform(-0.006, 0.006), 0.035 + r.uniform(0, 0.02)), (x, 0.690 + r.uniform(-0.01, 0.01)), 0.017)
    stroke((-0.135, 0.712), (0.012, 0.722), 0.013); stroke((0.020, 0.722), (0.138, 0.708), 0.013)
    with numbered(THIN): add(v, f, 'ivory', keep=True)


# ---- the seat, the raised bed, the crates ------------------------------------------------------------------------------------

def thara():
    """The brick seat along the house, and the cotton mat of whoever sits there in the evening."""
    w, d, h = SEATS['thara'][4:]
    with at(0, 0, -d / 2): doorstep(w - 0.06, d - 0.03, h, slabs=3, seed=907)
    with weight(THING), at(0.10, h, 0.01, ry=3.5):
        # One cloth with its stripes woven in: from its left end so far each of them goes. Its two long sides are rolled a little under.
        wide, half, edge = 1.06, 0.185, 0.014; ends = (0.035, 0.075, 0.090, 0.105, 0.145, 0.200, 0.215, 0.450, 0.470, 0.590, 0.610, 0.845, 0.860, 0.915, 0.955, 0.970, 0.985, 1.025, wide); v = [(q - wide / 2, y, z + 0.003 * math.sin(9 * q)) for q in (0, *ends) for z, y in ((half, 0), (half - 0.006, edge), (-half + 0.006, edge), (-half, 0))]; first = len(FACES)
        add(v, [(4 * i + j, 4 * i + 4 + j, 4 * i + 5 + j, 4 * i + 1 + j) for i in range(len(ends)) for j in range(3)] + [(3, 2, 1, 0), tuple(4 * len(ends) + j for j in range(4))], 'clothBlue', keep=True)
        for n, face in enumerate(FACES[first:]): face['col'] = PALETTE['clothBlue' if n // 3 % 2 and n < 3 * len(ends) else 'clothCream']
        v = [p for s in (-1, 1) for k in range(9) for q in (0.008 * math.sin(3 * k + s),) for p in ((s * 0.528, 0.0065, -0.168 + 0.042 * k), (s * 0.528, 0.0065, -0.161 + 0.042 * k), (s * 0.565, 0.0035, -0.161 + 0.042 * k + q), (s * 0.565, 0.0035, -0.168 + 0.042 * k + q))]          # the threads at both its ends
        with numbered(THIN): add(v, [(i, i + 1, i + 2, i + 3) if i >= 36 else (i + 3, i + 2, i + 1, i) for i in range(0, 72, 4)], 'clothCream', keep=True)
    nap(h + 0.014)


def raised_bed():
    """The bed before the right wall: a foot of cement and two courses of brick round earth that has been filled in nearly to the top."""
    w, d, h = SEATS['bed'][4:]; r = random.Random(908); x, z, foot = w / 2, d / 2, 0.166; deep = 0.075; n = 21; long = d / n; course, last = 0.083, h - foot - 0.083          # 0.083: a course of the pattern 'brick' (shading.js), which begins at 0
    inner = deep + 0.012
    with at(0, foot, 0, rx=-90): cut([(-x, -z), (x, -z), (x, -z + inner), (-x + inner, -z + inner), (-x + inner, z - inner), (x, z - inner), (x, z), (-x, z)], foot, 'cementDark', 0.012, hidden=(1, 2, 3, 4, 5))
    with at(-x + 0.0125, 0, 0, ry=-90): panel((-z + 0.0125, foot - 0.002, 0), (1, 0, 0), (0, 1, 0), d - 0.025, course + 0.002, 'wallShop')
    for k in range(n):
        with at(-x + 0.005 + r.uniform(0, 0.004), 0, 0): slab(0, deep - 0.006, -z + k * long + 0.007 * (k == 0), -z + (k + 1) * long - 0.007 * (k == n - 1), h - r.uniform(0, 0.004), last, r.choice(CLAY[:3]), 0.007, hidden=(0, 2) if 0 < k < n - 1 else ())
    for s in (-1, 1):
        with at(0, 0, s * (z - 0.0125), ry=0 if s > 0 else 180): panel((-x + 0.0125 * (s > 0), foot - 0.002, 0), (1, 0, 0), (0, 1, 0), w - 0.0125, course + 0.002, 'wallShop'); [slab(-x + deep * (s > 0) + 0.236 * k, -x + deep * (s > 0) + 0.236 * (k + 1), -deep + 0.0125, 0.007 - r.uniform(0, 0.004), h - r.uniform(0, 0.004), last, r.choice(CLAY[:3]), 0.007, hidden=(1, 3)) for k in range(2)]
    soil(-x + deep, x, -z + deep, z - deep, 0.300, 0.014, 3, r, 13)


def lath_crate(r, full):
    """A light fruit crate as they come from the market: laths no thicker than a pencil, nailed to four posts. full: nobody sees its bottom."""
    w, d, h = SEATS['crateThree'][4:]; t, high = 0.0056, 0.074
    for sx in (-1, 1):
        for sz in (-1, 1): box(0.026, h - 0.004, 0.026, sx * (w / 2 - t - 0.013), 0, sz * (d / 2 - t - 0.013), 'wood', skip='b')
    for k in range(3):
        y = k * (h - high) / 2
        for s in (-1, 1):
            box(w, high, t, 0, y, s * (d / 2 - t / 2), r.choice(('woodLight', 'woodLight', 'woodLight', 'wood')), rz=r.uniform(-0.4, 0.4)); box(t, high, d - 2 * t, s * (w / 2 - t / 2), y, 0, 'woodLight', skip='kf')
        for e in (-1, 1): lathe([(0.0045, 0), (0, 0.003)], e * (w / 2 - 0.020), y + high * 0.5, d / 2, 'metalDark', 4, rx=90, smooth=False)
    if not full: [box(w - 2 * t, t, 0.066, 0, 0.006, -0.123 + 0.082 * k, 'woodLight', skip='lr') for k in range(4)]


def straw(w, d, y, r):
    """Straw in a crate up to its brim, with some of it sticking out over the edge."""
    nx, nz = 6, 4; v = [(-w / 2 + w * i / nx, y + (0.012 * math.sin(math.pi * i / nx) + r.uniform(-0.010, 0.008) if 0 < i < nx and 0 < k < nz else -0.010), d / 2 - d * k / nz) for k in range(nz + 1) for i in range(nx + 1)]; add(v, [(k * (nx + 1) + i, k * (nx + 1) + i + 1, (k + 1) * (nx + 1) + i + 1, (k + 1) * (nx + 1) + i) for k in range(nz) for i in range(nx)], 'bamboo', smooth=True, keep=True); v, f = [], []
    for k in range(17):
        a = r.uniform(0, 6.283); long = r.uniform(0.05, 0.12); px, pz = r.uniform(-0.40, 0.40) * w, r.uniform(-0.40, 0.40) * d; way = Vector((math.cos(a), r.uniform(-0.05, 0.40), math.sin(a))).normalized(); side = way.cross(Vector((0, 1, 0))).normalized() * 0.0022; p = Vector((px, y + 0.004, pz)); q = len(v); v += [tuple(p + side), tuple(p - side), tuple(p + way * long - side), tuple(p + way * long + side)]; f += [(q, q + 1, q + 2, q + 3), (q + 3, q + 2, q + 1, q)]
    with numbered(LINE): add(v, f, 'cream', keep=True)


def build():
    with part('yardFarWall', moves=False), weight(WALLS):
        far_wall(); kitchen_bed()
        with seat('oldBricks'), weight(THING): old_bricks()
    pots()
    with part('yardArch', moves=False), weight(WALLS): arch_wall(); open_leaf()
    with part('sideWalls', moves=False), weight(WALLS): side_walls()
    x, _, z, turn, *_ = SEATS['blindDoor']
    with part('yardBlindDoor', moves=False), weight(WALL):
        with seat('blindDoor'): blind_door()
        with at(x, 0, z, ry=turn), numbered(SLICK), weight(THING): lantern(0, 2.36, 0, 9); box(0.075, 0.13, 0.010, 0, 2.555, 0.005, 'black', c=0.003)
        with seat('wicket'): wicket()
    with part('sideThara', moves=False), weight(WALL), seat('thara'): thara()
    r = random.Random(909)
    with part('sideBed', moves=False), weight(WALL):
        with seat('bed'): raised_bed()
        with weight(0.8):
            for name in ('crateThree', 'crateFour', 'crateFive'):
                with seat(name):
                    full = name == 'crateFour'; lath_crate(r, full)
                    if full: straw(0.485, 0.335, 0.268, r)
