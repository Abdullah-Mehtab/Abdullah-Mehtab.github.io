# ABOUTME: What grows behind the house while the cat is played: the mango tree in the yard, up which she climbs to the balcony, the three shrubs in the side yard's bed, chillies and mint under the far wall, and what the tree has dropped.
# ABOUTME: It is built with the house and not with what stands round it, because only the house's own file has leaves. The tree's numbers are written round its own foot (place.SEATS), x to the right, z towards the house.
from pieces import *

# ---- the tree's own measures ------------------------------------------------------------------------------------------------
# x, y, z, how thick (half). She walks on the first three. The first comes over the rail of the balcony, which is 3.95 high, and stays clear of it. The third ends where it does so that nobody leaps from it onto the neighbour's roof.
TRUNK = ((0.0, -0.10, 0.0, 0.286), (-0.05, 0.55, 0.05, 0.258), (-0.15, 1.25, 0.10, 0.234), (-0.13, 2.10, 0.08, 0.208), (-0.10, 2.66, 0.10, 0.212))
TO_BALCONY = ((-0.10, 2.62, 0.10, 0.105), (-1.00, 2.93, 0.85, 0.095), (-2.00, 3.51, 1.68, 0.075), (-2.91, 4.085, 2.40, 0.058), (-3.18, 4.14, 2.50, 0.050))
OVER_BED = ((-0.10, 2.62, 0.10, 0.10), (1.10, 3.00, -0.30, 0.09), (2.30, 3.50, -0.70, 0.07), (3.20, 4.00, -0.95, 0.05))
TO_BACK = ((-0.10, 2.62, 0.10, 0.10), (-0.50, 2.95, -0.80, 0.09), (-0.95, 3.55, -1.50, 0.07))
UPRIGHT = ((-0.06, 2.24, 0.13, 0.12), (0.20, 2.95, 0.40, 0.112), (0.45, 3.70, 0.65, 0.09), (0.55, 4.90, 0.90, 0.07), (0.40, 5.70, 1.00, 0.045))
SADDLE = 2.75                                                     # how high the flat place lies where the limbs part
# Which way a root runs (0 is +x, 90 is +z, towards the house), how far, and how thick against the thickest. The one at 80 and the one at 148 go under the bricks they have lifted.
ROOTS = ((18, 0.66, 0.95), (50, 0.66, 0.68), (80, 1.02, 0.85), (148, 1.10, 1.00), (190, 0.70, 0.70), (232, 0.70, 0.90), (274, 0.64, 0.66), (312, 0.64, 0.85))
# The heads of the crown: middle, and half as wide, high and deep. The last five hang at its outside, beside the limbs she walks on and not over their backs.
HEADS = (((-1.75, 4.72, 1.25), (1.00, 0.66, 0.80)), ((0.35, 5.72, 0.70), (1.35, 0.80, 1.10)), ((1.90, 4.62, -0.15), (1.20, 0.85, 1.10)), ((3.35, 4.25, -1.10), (0.98, 0.95, 0.92)), ((-0.85, 4.50, -1.05), (1.05, 0.88, 0.95)), ((-1.20, 4.60, -1.80), (0.95, 0.90, 0.85)),
         ((0.10, 5.42, -0.65), (1.25, 0.82, 1.05)), ((1.65, 5.48, 0.35), (1.20, 0.82, 1.05)), ((-1.35, 5.36, 0.50), (1.05, 0.80, 0.95)), ((-0.75, 4.72, 0.55), (0.85, 0.58, 0.75)),
         ((2.55, 3.58, -1.70), (0.78, 0.68, 0.62)), ((3.00, 3.65, 0.10), (0.80, 0.70, 0.68)), ((-2.00, 3.95, -1.15), (0.80, 0.70, 0.72)), ((1.00, 4.45, 1.35), (0.95, 0.78, 0.75)), ((0.75, 4.10, -1.75), (0.85, 0.65, 0.65)))
HOLLOW, THICKET = 0.14, 8.2                                                     # how far from each other two pieces of wood begin to run together; how many stars of leaves there are to a square metre of a head's skin
# Which limb feeds which head: how far along the limb a branch leaves it, and where in the head it ends, as parts of the head's half size.
BRANCHES = {'TO_BALCONY': ((0.33, 9, (0.35, -0.1, 0.45)), (0.62, 0, (0.10, -0.1, -0.55))),
            'OVER_BED': ((0.36, 2, (-0.3, -0.1, -0.3)), (0.48, 11, (-0.2, 0.3, 0.1)), (0.55, 10, (0.0, 0.3, 0.1)), (0.66, 2, (0.6, 0.0, 0.3)), (0.80, 11, (0.4, 0.4, -0.2)), (0.96, 3, (0.35, 0.2, 0.25)), (0.98, 3, (0.2, 0.3, -0.45))),
            'TO_BACK': ((0.48, 4, (0.3, 0.0, 0.2)), (0.62, 14, (-0.1, 0.2, 0.2)), (0.70, 6, (0.0, -0.4, 0.1)), (0.78, 12, (0.2, 0.2, 0.0)), (0.88, 5, (0.4, 0.0, 0.2)), (0.95, 5, (-0.2, 0.1, -0.3))),
            'UPRIGHT': ((0.46, 13, (-0.2, 0.0, -0.1)), (0.52, 2, (-0.1, 0.2, 0.4)), (0.565, 8, (0.4, -0.2, 0.0)), (0.61, 6, (0.0, 0.0, 0.1)), (0.67, 7, (0.0, -0.2, 0.0)), (0.76, 7, (0.2, 0.1, 0.2)), (0.805, 6, (0.3, 0.2, 0.3)), (0.85, 1, (-0.4, -0.2, 0.2)), (0.91, 1, (0.4, 0.0, -0.1)), (0.98, 1, (-0.1, 0.1, 0.1)))}
# Round the tree's foot: the open square of earth in the bricks (groundwork.py), x from, to, z near, far.
EARTH = tuple(q - SEATS['mango'][k // 2 * 2] for k, q in enumerate(TREE))
# Leaves stay out of the balcony and away from under its roof (finish.py), under what the view from the roof allows, and this near to the end of the limb at the back.
BALCONY, HIGHEST, FURTHEST = (1.50, BACKWALL - 1.55, 3.2, 6.1), 6.52, 1.17


# ---- wood -----------------------------------------------------------------------------------------------------------------

def along(points, steps=4):
    """A bent line through points that carry a thickness: where it goes, and how thick it is there."""
    line = [Vector(p) for p in bend([p[:3] for p in points], steps)]; return line, [points[min(k // steps, len(points) - 1)][3] + (points[min(k // steps + 1, len(points) - 1)][3] - points[min(k // steps, len(points) - 1)][3]) * (k % steps) / steps for k in range(len(line))]


def skin(rings, closed):
    """Bark drawn from ring to ring. closed: over its far end as well."""
    n = len(rings[0]); f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rings) - 1) for k in range(n)]
    if closed: f.append(tuple((len(rings) - 1) * n + k for k in range(n)))
    add([tuple(p) for ring_ in rings for p in ring_], f, 'mangoBark', smooth=True)


def mix(a, b, t): return a + (b - a) * t


def reach(p, way, chains):
    """How far the trunk's bark goes from p, inside it, along way. Where a root or a limb (chains: lines of points with a thickness) comes out of it the bark runs into that in a hollow, and further out it sinks under the bark of that one."""
    def inside(d):
        x, y, z = (p[k] + way[k] * d for k in range(3)); near = 9.0
        for chain in chains:
            own = 9.0
            for (ax, ay, az, a), (bx, by, bz, b) in zip(chain, chain[1:]):
                ux, uy, uz = bx - ax, by - ay, bz - az; t = min(1.0, max(0.0, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz))); own = min(own, math.sqrt((x - ax - ux * t) ** 2 + (y - ay - uy * t) ** 2 + (z - az - uz * t) ** 2) - mix(a, b, t))
            near = min(near, own) - max(0.0, HOLLOW - abs(near - own)) ** 2 / (4 * HOLLOW)
        return near < 0
    low, high = 0.0, 1.0
    for _ in range(9): half = (low + high) / 2; low, high = (half, high) if inside(half) else (low, half)
    return low if low < 0.32 else 0.32 + 0.13 * (1 - math.exp((0.32 - low) / 0.13))


def limb(points, seg, r, rough=0.05, steps=4, stump=False):
    """A limb: never quite round, a little thicker here and thinner there."""
    line, thick = along(points, steps); lumps = [r.uniform(-1, 1) for _ in range(seg)]; a, b = r.uniform(0, 6.3), r.uniform(0, 6.3); rings, far, side = [], 0.0, None
    for i, (p, t) in enumerate(zip(line, thick)):
        far += (p - line[max(i - 1, 0)]).length; ahead = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized(); side = (side or Vector((0, 1, 0)).cross(ahead)); side = (side - ahead * side.dot(ahead)).normalized(); up = ahead.cross(side); wide = t * (1 + 0.035 * math.sin(far * 7.5 + a))
        rings.append([p + (side * math.cos(q) + up * math.sin(q)) * wide * (1 + rough * lumps[k] * (0.6 + 0.4 * math.sin(far * 3.1 + b + k))) for k in range(seg) for q in (2 * math.pi * (k + 0.5) / seg,)])
    skin(rings, not stump)
    if stump: sawn(rings[-1], (line[-1] - line[-2]).normalized())
    return line, thick


def sawn(rim_, out):
    """The end of a limb that was sawn off: pale wood with two rings of its years, inside the bark."""
    n = len(rim_); middle = sum(rim_, Vector()) / n; cut = [[middle + (p - middle) * q for p in rim_] for q in (0.30, 0.38, 0.64, 0.72, 0.90)] + [rim_]; v = [tuple(p + out * 0.0005) for ring_ in cut for p in ring_]; band = lambda i: [((i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n, i * n + k) for k in range(n)]
    for col, faces in (('woodLight', [tuple(range(n)), *band(1), *band(3)]), ('wood', band(0) + band(2)), ('mangoBark', band(4))): add(v, faces, col, keep=True)


def root(angle, long, thick, r):
    """The line of a root: out of the trunk's foot as thick as an arm, along the ground with its back out of it, a little to one side, and under."""
    a = math.radians(angle); c, s = math.cos(a), math.sin(a); turn = r.choice((-1, 1)) * r.uniform(0.07, 0.12); n = 0.34 + (long - 0.34) * 0.5
    return [(c * q - s * turn * (q / long) ** 2, y, s * q + c * turn * (q / long) ** 2, t * thick) for q, y, t in ((0.10, 0.24, 0.135), (0.34, 0.050, 0.102), (n, -0.002, 0.070), (long, -0.082, 0.034))]


def trunk(chains, r):
    """The trunk and the fork in one piece: it stands on its roots, leans and comes back, gets thinner upwards and spreads into each limb. The ridges of its bark run up it, part and come together again."""
    seg, line = 28, along(TRUNK, 6)[0]; coarse = [[r.uniform(-1, 1) for _ in range(seg)] for _ in range(7)]; rings = []
    def middle(y): return next(a.lerp(b, (y - a[1]) / (b[1] - a[1])) for a, b in zip(line, line[1:]) if a[1] <= y <= b[1] + 1e-9)
    for y in (-0.06, 0.0, 0.05, 0.11, 0.18, 0.27, 0.40, 0.56, 0.74, 0.94, 1.14, 1.34, 1.54, 1.72, 1.89, 2.04, 2.17, 2.28, 2.37, 2.45, 2.52, 2.59, 2.65):
        i = min(int(y / 0.42 + 0.2), 5); at_, foot = middle(y), middle(max(y, 0.05)); ring_ = []          # into the ground it goes straight down
        for k in range(seg): a = 2 * math.pi * k / seg; way = Vector((math.cos(a), 0, math.sin(a))); ridge = mix(coarse[i][k], coarse[i + 1][k], min(1.0, max(0.0, y / 0.42 + 0.2 - i))); ring_.append(at_ + way * (reach(foot, way, chains) + 0.013 * ridge * min(1.0, max(0.25, (2.5 - y) / 0.5))))
        rings.append(ring_)
    # The saddle: flat, and a little lower in its middle, where water and leaves gather.
    top = Vector(TRUNK[-1][:3]); rings += [[Vector((top.x + q * math.cos(2 * math.pi * k / seg), y, top.z + q * math.sin(2 * math.pi * k / seg))) for k in range(seg)] for q, y in ((0.228, SADDLE - 0.035), (0.212, SADDLE - 0.010), (0.198, SADDLE), (0.110, SADDLE - 0.006))]; skin(rings, True)


def knot(x, y, z, wide, **turn):
    """The scar of a limb that was taken off long ago: the bark has grown round it to a ring, and it is hollow in the middle."""
    lathe([(wide * 1.30, -0.030), (wide * 1.14, 0.004), (wide * 0.92, 0.018), (wide * 0.66, 0.012), (wide * 0.44, -0.010), (0, -0.020)], x, y, z, 'mangoBark', 16, **turn)


def twigs(end, way, head, r):
    """Where a branch ends it parts into three thin ones, each to a side of its own."""
    middle, half = Vector(head[0]), head[1]; out = []
    for k in range(3):
        a = 2.1 * k + r.uniform(-0.5, 0.5); b = r.uniform(-0.25, 0.75); goal = middle + Vector((half[0] * 0.74 * math.cos(a), half[1] * 0.74 * b, half[2] * 0.74 * math.sin(a))); goal = end.lerp(goal, min(1.0, 0.75 / max((goal - end).length, 0.01)))
        half_way = end.lerp(goal, 0.5) + way * 0.09 + Vector((0, 0.04, 0)); tube([tuple(p) for p in (end, half_way, goal)], 0.0105, 'mangoBark', 3, ends=False, taper=[0.0105, 0.008, 0.004]); out.append(goal)
    return out


def branches(name, line, thick, r):
    """The thinner branches of one limb. They leave it at its side, never from below and never over its back, where she walks, and bend up into their heads."""
    ends = [[] for _ in HEADS]
    for t, h, spot in BRANCHES[name]:
        k = t * (len(line) - 1); i = min(int(k), len(line) - 2); p = line[i].lerp(line[i + 1], k - i); ahead = (line[i + 1] - line[i]).normalized(); middle, half = HEADS[h]; end = Vector([m + s * q for m, s, q in zip(middle, spot, half)])
        w = thick[i]; way = end - p; far = way.length; way = way.normalized()
        side = Vector((ahead.z, 0, -ahead.x)).normalized(); side = side if side.dot(way) > 0 else -side
        if ahead.y > 0.7: side = (way - ahead * way.dot(ahead)).normalized()          # from a limb that stands up it goes straight to where it is wanted
        start = p + side * w * 0.45 - Vector((0, w * 0.40, 0)); tip = t > 0.95; knee = p + ahead * 0.28 + side * w * 0.8 if tip else p + side * (w + 0.09) + way * 0.20          # at its end the limb itself goes on in them
        limb([(*(p - ahead * 0.08 + side * w * 0.30 if tip else start), w * 0.66 if tip else min(0.048, w * 0.60)), (*knee, 0.033), (*(knee.lerp(end, 0.5) + (side - way * side.dot(way)) * 0.07 * far), 0.025), (*end, 0.013)], 5, r, rough=0.04, steps=2)
        ends[h] += twigs(end, (end - knee).normalized(), HEADS[h], r)
    return ends


# ---- leaves ----------------------------------------------------------------------------------------------------------------

def allowed(p):
    """Whether a leaf may reach here."""
    q = world(*p); x, back, low, high = BALCONY; return p[1] < HIGHEST and p[2] > TO_BACK[-1][2] - FURTHEST and not (q.x < x and q.z > back and low < q.y < high)


def star(tip, out, high, deep, r):
    """What makes it a mango: seven to nine long leaves round the last hand's breadth of a twig, one above the other. The upper ones stand out, the lower ones hang like ribbons. high: 0 at the foot of its head to 1 at its top; deep: it sits inside the head, in the dark."""
    n = r.choice((7, 8, 8, 9)); first = r.uniform(0, 6.3); twig = (out * 0.8 + Vector((0, 0.45, 0))).normalized(); foot = tip - twig * 0.16
    if allowed(foot): leaf_at((tip + foot) / 2, (tip - foot) / 2, out.cross(Vector((0, 1, 0.01))).normalized() * 0.006, 'mangoBark', 0.4)
    for k in range(n):
        low = (k + r.uniform(-0.4, 0.4)) / n; a = first + 2.4 * k + r.uniform(-0.3, 0.3); s = math.radians(mix(4, 66, low) + r.uniform(-12, 12) + (16 if high < 0.3 else 0)); way = (Vector((math.cos(a), 0, math.sin(a))) * math.cos(s) - Vector((0, math.sin(s), 0)) + out * 0.25).normalized(); long = r.uniform(0.092, 0.136); from_ = tip - twig * 0.085 * max(0, low)
        if not allowed(from_ + way * (0.03 + 2 * long)): continue
        level = way.cross(Vector((0, 1, 0))).normalized(); turn = math.radians(r.uniform(-28, 28)); wide = level * math.cos(turn) + way.cross(level) * math.sin(turn); chance = r.random()
        col = 'leafDark' if chance < (0.60 if deep else 0.34) else 'leafLight' if high > 0.55 and not deep and chance > 0.84 else 'leafMid'; leaf_at(from_ + way * (0.022 + long), way * long, wide * long * r.uniform(0.27, 0.33), col, min(0.999, max(0, (0.40 if deep else 0.55 + 0.22 * high) + r.uniform(-0.14, 0.14))))


def sunk(p, h):
    """How deep a place lies in another head than its own: 1 at that one's skin, 0 in its middle."""
    return min(math.sqrt(sum(((p[k] - m[k]) / w[k]) ** 2 for k in range(3))) for j, (m, w) in enumerate(HEADS) if j != h)


def spread(h, many, r, turn, near, far):
    """Places inside a head, evenly round its middle, between near and far of the way to its skin."""
    middle, half = HEADS[h]
    for i in range(many):
        b = 1 - 2 * (i + 0.5) / many; a = i * 2.39996 + turn + r.uniform(-0.3, 0.3); d = r.uniform(near, far); s = math.sqrt(1 - b * b); yield Vector((middle[0] + half[0] * s * math.cos(a) * d, middle[1] + half[1] * b * d, middle[2] + half[2] * s * math.sin(a) * d))


def crown(ends, r):
    """All heads. The stars sit in the skin of a head and where the twigs end, none where it is deep in the next one. Under them hang broad dark leaves: seen through the stars they are the dark that a mango has between its leaves."""
    for h, (middle, half) in enumerate(HEADS):
        middle = Vector(middle); area = 4 * math.pi * (sum((half[k] * half[k - 1]) ** 1.6 for k in range(3)) / 3) ** (1 / 1.6); many = int(area * THICKET)
        for p in ends[h] + [p for p in spread(h, many, r, 0.0, 0.76, 1.0) if sunk(p, h) > 0.74]:
            q = p - middle; out = Vector((q.x / half[0] ** 2, q.y / half[1] ** 2 + 0.25 / half[1], q.z / half[2] ** 2)).normalized(); star(p, out, 0.5 + 0.5 * q.y / half[1], sunk(p, h) < 0.9, r)
        for p in spread(h, many, r, 1.2, 0.50, 0.80):
            t = r.uniform(0, 6.3); lean = math.radians(r.uniform(10, 60)); way = Vector((math.cos(t) * math.cos(lean), -math.sin(lean), math.sin(t) * math.cos(lean))); side = way.cross(Vector((0, 1, 0))).normalized()
            if allowed(p + way * 0.18) and allowed(p - way * 0.18): leaf_at(p, way * 0.150, (side + way.cross(side) * r.uniform(-0.5, 0.5)) * 0.055, 'leafDark', r.uniform(0.25, 0.60))


def dropped(spots, r):
    """Dry leaves that lie flat on the ground, a little bent each. All of one place are one body. spots: x, z, and how high the ground lies there."""
    for col, which in (('leather', (0, 2)), ('rope', (1, 3)), ('leafMid', (4,))):
        v, f = [], []
        for x, z, low in [p for i, p in enumerate(spots) if i % 5 in which]:
            a, long, wide, bow = r.uniform(0, 6.3), r.uniform(0.070, 0.105), r.uniform(0.016, 0.023), r.uniform(-0.18, 0.18); c, s = math.cos(a), math.sin(a); k = len(v)
            for q, w in ((-1, 0), (-0.45, 1), (0.25, 0.92), (1, 0), (0.25, -0.92), (-0.45, -1)): p, o = q * long, w * wide + bow * long * (q * q - 0.4); v.append((x + p * c - o * s, low + 0.004, z + p * s + o * c))
            f.append(tuple(k + i for i in range(6)))
        if v:
            with numbered(THIN): add(v, f, col, keep=True)


# ---- bushes ----------------------------------------------------------------------------------------------------------------

def pair(p, way, side, long, wide, droop, cols, r, only=None):
    """Two leaves opposite each other at one place of a twig."""
    for s in (-1, 1) if only is None else (only,): w = (side * s + way * r.uniform(0.35, 0.8) - Vector((0, droop * r.uniform(0.4, 1.3), 0))).normalized(); k = r.uniform(0.75, 1.15); flat_ = w.cross(Vector((0, 1, 0)) + side * r.uniform(-0.3, 0.3)).normalized(); leaf_at(p + w * long * k * 1.05, w * long * k, flat_ * wide * k, r.choice(cols), r.uniform(0.2, 0.95))


def stems(z, many, high, reach, r, thick, col='mangoBark', foot=0.05):
    """The stems of a bush in the bed: from one foot up and apart, as far along the wall as they like and little towards it. Gives their lines."""
    out = []; cyl(foot + 0.02, 0.28, 0, 0.0, z, col, 16, r2=foot * 0.8, caps='')          # the stock they come from, down in the soil
    for k in range(many):
        a = 2 * math.pi * (k + r.uniform(0.2, 0.8)) / many; top = high * r.uniform(0.72, 1.0) * (1 - 0.10 * abs(math.cos(a))); dx, dz = min(0.16, reach * 0.42) * math.sin(a), reach * math.cos(a); line = [Vector(p) for p in bend([(foot * math.sin(a), 0.27, z + foot * math.cos(a)), (dx * 0.30, 0.27 + top * 0.38, z + dz * 0.32), (dx, 0.27 + top, z + dz)], 2)]
        tube([tuple(p) for p in line], thick, col, 5 if thick > 0.012 else 4, ends=False, taper=[thick * (1 - 0.72 * i / (len(line) - 1)) for i in range(len(line))]); out.append(line)
    return out


def spot_on(line, t):
    k = t * (len(line) - 1); i = min(int(k), len(line) - 2); return line[i].lerp(line[i + 1], k - i), (line[i + 1] - line[i]).normalized()


def shoots(line, many, long, first, r):
    """The side twigs of a stem, too thin for wood of their own: each is as flat as a leaf. Gives where each begins and ends, the stem's own tip among them."""
    out = []
    for k in range(many):
        p, up = spot_on(line, first + (1 - first) * (k + r.uniform(0, 0.8)) / many); a = 2.4 * k + r.uniform(-0.4, 0.4); way = (Vector((math.cos(a) * 0.65, r.uniform(0.35, 0.9), math.sin(a))) + up * 0.3).normalized(); q = p + way * long * r.uniform(0.7, 1.2); q.x = min(0.18, max(-0.40, q.x)); out.append((p, q))
        leaf_at((p + q) / 2, (q - p) / 2, (q - p).cross(Vector((0.3, 1, 0.2))).normalized() * 0.006, 'mangoBark', 0.5)
    p, up = spot_on(line, 0.80); return out + [(p, line[-1] + up * 0.03)]


def henna(z, r):
    """Henna: many thin rods that go up steeply and apart, with small oval leaves in pairs all along them."""
    for line in stems(z, 9, 0.90, 0.42, r, 0.010):
        for p, q in shoots(line, 7, 0.20, 0.20, r):
            way = (q - p).normalized(); n = 5
            for k in range(n): a = 1.57 * k + 0.4; side = way.cross(Vector((math.cos(a), 0.2, math.sin(a)))).normalized(); pair(p.lerp(q, (k + 0.8) / n), way, side, 0.034, 0.0155, 0.1, ('leafMid', 'leafMid', 'leafLight'), r)


def rose(z, r):
    """A rose: a few arching canes, leaves of five leaflets, and five dark red flowers at the ends of the canes."""
    lines = stems(z, 8, 0.78, 0.38, r, 0.009, 'greenDark')
    for line in lines:
        for p, q in shoots(line, 6, 0.17, 0.16, r):
            for t in (0.45, 1.0):
                a = r.uniform(0, 6.3); way = Vector((math.cos(a), -0.15, math.sin(a))).normalized(); side = way.cross(Vector((0, 1, 0))).normalized(); b = p.lerp(q, t)
                for d, long in ((0.022, 0.032), (0.068, 0.037)): pair(b + way * d, way, side, long, long * 0.60, 0.3, ('leafDark', 'leafDark', 'leafMid'), r)
                pair(b + way * 0.085, way, way, 0.040, 0.024, 0.3, ('leafDark', 'leafMid'), r, only=1)
    for line in sorted(lines, key=lambda l: l[-1].x)[:5]: up = (line[-1] - line[-2]).normalized() + Vector((-0.35, 0.3, 0)); flower(line[-1], up.normalized())


def flower(p, up):
    """A rose in flower: five petals that open outwards round five that stand, round a closed heart."""
    side = up.cross(Vector((0, 0, 1))).normalized(); other = up.cross(side); v, f = [], []
    for wide, low, high, lean, turn in ((0.027, 0.0, 0.034, 0.026, 0.0), (0.021, 0.004, 0.044, 0.010, 0.63)):
        for k in range(5):
            a = turn + 2 * math.pi * k / 5; out, round_ = side * math.cos(a) + other * math.sin(a), other * math.cos(a) - side * math.sin(a); n = len(v)
            v += [tuple(p + q) for q in (up * low + out * 0.005, up * high * 0.7 + out * (0.012 + lean * 0.6) - round_ * wide, up * high + out * (0.010 + lean), up * high * 0.7 + out * (0.012 + lean * 0.6) + round_ * wide)]; f += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 1, n)]
    add(v, f, 'boardRed', keep=True); ball(0.016, *(p + up * 0.026), 'wine', 6, 3, squash=(1, 1.3, 1))


def guava(z, r):
    """A young guava: one short stock that parts into three stems, broad leaves in pairs that hang a little, paler than all others here."""
    part_ = Vector((-0.02, 0.42, z)); tube([(0, 0.0, z), (0.012, 0.34, z), tuple(part_)], 0.036, 'wood', 12, ends=False, taper=[0.046, 0.036, 0.031])
    for k, (aside, out, high, thick) in enumerate(((-0.36, 0.05, 0.86, 0.018), (0.06, -0.15, 1.00, 0.0195), (0.40, 0.02, 0.76, 0.016))):
        line = [Vector(p) for p in bend([tuple(part_ - Vector((0, 0.03, 0))), tuple(part_ + Vector((out * 0.35, high * 0.42, aside * 0.55))), tuple(part_ + Vector((out, high, aside)))], 3)]; tube([tuple(p) for p in line], thick, 'wood', 7, ends=False, taper=[thick * (1 - 0.70 * i / (len(line) - 1)) for i in range(len(line))])
        for p, q in shoots(line, 14, 0.21, 0.10 + 0.09 * k, r):
            way = (q - p).normalized(); n = 5
            for i in range(n): a = 1.57 * i + 0.4; side = way.cross(Vector((math.cos(a), 0.2, math.sin(a)))).normalized(); pair(p.lerp(q, (i + 0.8) / n), way, side, 0.058, 0.033, 0.55, ('leafMid', 'leafLight', 'leafMid', 'leafDark'), r)


def chilli(x, y, z, high, r, pods):
    """A low chilli bush, as wide as it is high: one short stem that parts into five, narrow leaves down to the soil, thin pods that hang at its outside."""
    knee = Vector((x + r.uniform(-0.01, 0.01), y + high * 0.22, z)); tube([(x, y - 0.055, z), tuple(knee)], 0.007, 'greenDark', 5, ends=False, taper=[0.008, 0.006]); tips = []; turn = r.uniform(0, 6.3)
    for k in range(5):
        a = turn + 1.257 * k + r.uniform(-0.3, 0.3); q = knee + Vector((math.cos(a) * 0.115, high * r.uniform(0.55, 0.78), math.sin(a) * 0.10)); tips.append(q); tube([tuple(knee), tuple(q)], 0.0035, 'greenDark', 3, ends=False, taper=[0.004, 0.002])
        for i in range(9):
            t = (i + 0.6) / 9; b = 2.4 * i + k; side = Vector((math.cos(b), 0.1, math.sin(b))); pair(knee.lerp(q, t) + side * 0.02 * (1 - t), (q - knee).normalized(), side, 0.046, 0.019, 0.6, ('leafMid', 'leafDark', 'leafMid'), r)
    for k, tip in enumerate(sorted(tips, key=lambda t: -t.z)[:pods]):
        p = tip.lerp(knee, 0.25 + 0.12 * k); top = p + Vector((r.uniform(-0.01, 0.01), 0.004, 0.034)); lean = Vector((r.uniform(-0.25, 0.25), -1, r.uniform(0.0, 0.3))); tube([tuple(p), tuple(top), tuple(top + lean * 0.018), tuple(top + lean * 0.078 + Vector((0.008, 0, 0)))], 0.007, 'leafLight' if k == 2 else 'chilli', 4, ends=False, taper=[0.0016, 0.0022, 0.007, 0.001])


def mint(x, y, z, r):
    """A clump of mint: soft stems close together, crinkled leaves crosswise up each, the smallest at its tip."""
    for k in range(34):
        a, d = 2.4 * k, 0.030 * math.sqrt(k); p = Vector((x + d * 1.5 * math.cos(a), y - 0.01, z + d * math.sin(a))); q = p + Vector((math.cos(a) * d * 0.7, r.uniform(0.13, 0.24), math.sin(a) * d * 0.5)); leaf_at((p + q) / 2, (q - p) / 2, Vector((0.006, 0, 0)), 'greenDark', 0.6)
        for t in (0.3, 0.55, 0.8, 1.0): b = 1.57 * round(t * 5) + a; pair(p.lerp(q, t), Vector((0, 1, 0)), Vector((math.cos(b), 0, math.sin(b))), 0.030 - 0.008 * t, 0.019 - 0.005 * t, 0.2, ('leafMid', 'leafLight', 'leafMid'), r)


# ---- everything --------------------------------------------------------------------------------------------------------------

def fallen(r):
    """Where the tree's leaves have come to lie: thickest near the trunk, none on a root or on the edge of the open square of earth, none over another."""
    x0, x1, near, back = EARTH; out = []
    while len(out) < 40:
        a, d = r.uniform(0, 2 * math.pi), 0.42 + 1.9 * r.random() ** 1.25; x, z = d * math.cos(a), d * math.sin(a); inside_ = x0 < x < x1 and back < z < near
        on_root = any(abs(d * math.sin(a - math.radians(way))) < 0.17 and math.cos(a - math.radians(way)) > 0 and d < long + 0.1 for way, long, _ in ROOTS)
        if not on_root and min(abs(x - x0), abs(x - x1), abs(z - near), abs(z - back)) > 0.17 and all(math.hypot(x - p, z - q) > 0.21 for p, q, _ in out): out.append((x, z, TREE_SOIL if inside_ else 0.0))
    return out


def build():
    with room(FRONT):
        with part('yardMango', moves=False), at(*SEATS['mango'][:3]):
            r = random.Random(2012); ends = [[] for _ in HEADS]
            with numbered(CLIMB):
                roots = [root(*q, r) for q in ROOTS]; trunk([TRUNK, TO_BALCONY[:3], OVER_BED[:3], TO_BACK[:3], [(*p[:3], p[3] + 0.022) for p in UPRIGHT[:4]], *roots], r); knot(-0.148 + 0.158, 1.45, 0.095 - 0.158, 0.062, rx=90, ry=135)          # the upright limb leaves the trunk so steeply that the bark has to be a little further out than it, or one saw where the two meet
                for line in roots: limb(line, 9, r, rough=0.08, steps=2)
                lines = {'TO_BALCONY': limb(TO_BALCONY, 12, r, stump=True), 'OVER_BED': limb(OVER_BED, 12, r, rough=0.035, steps=3), 'TO_BACK': limb(TO_BACK, 12, r, stump=True)}
            with numbered(AIRY), weight(HIGH):
                lines['UPRIGHT'] = limb(UPRIGHT, 12, r, steps=3)
                for name, line in lines.items():
                    for all_, some in zip(ends, branches(name, *line, r)): all_ += some
            crown(ends, r); dropped(fallen(random.Random(77)), r); dropped([(-0.10, 0.225, SADDLE), (-0.21, 0.04, SADDLE), (0.01, 0.04, SADDLE)], r)
        with part('sideShrubs', moves=False), seat('bed'), numbered(AIRY), weight(HIGH):
            _, _, middle, *_ = SEATS['bed']
            for plant, z, number in ((henna, -4.20, 41), (rose, -6.00, 42), (guava, -7.80, 43)): plant(z - middle, random.Random(number))
        with part('sideLeaves', moves=False), at(*SEATS['bed'][:3]): r = random.Random(78); dropped([(-0.46 - 1.1 * r.random() ** 2, z + r.uniform(-0.12, 0.12), 0.0) for z in (-2.45, -2.0, -1.4, -0.7, 0.3, 1.1, 2.2, 2.9)], r)
        with part('yardHerbs', moves=False), numbered(AIRY), weight(HIGH):
            x0, x1, near, back, soil = KITCHEN_BED; r = random.Random(44); middle = (near + back) / 2
            for k, (along_, high) in enumerate(((0.20, 0.34), (0.60, 0.40), (0.90, 0.28), (1.30, 0.37), (1.72, 0.32))): chilli(x0 + along_, soil, middle + 0.05 * (-1) ** k, high, r, 4)
            mint(x1 - 0.44, soil, middle + 0.02, r)
