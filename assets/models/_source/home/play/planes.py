# ABOUTME: No two bodies may end in one and the same plane and look the same way there: nothing says which of them lies in front, and the one shows through the other in ragged strips. This finds such places and puts a millimetre and a half between the two.
# ABOUTME: The smaller one gives way: the end of a shelf goes back behind the side board of its rack. Only what is flat, of another colour and wholly on the other comes forward instead, or it would be gone, and what lay a hair in front before stays in front. The page's own house stays as it is, nobody gets that near to it there.
import math
from mathutils import Vector
from mathutils.geometry import normal, tessellate_polygon
from kit import THIN

# What still counts as one plane, and how far apart the two are put. The page gets the places in steps, as many as go into two bytes: of 0.64 mm in the house, of 1.43 mm in what stands round it. Two planes nearer to each other than a step can become one.
LEVEL, APART = {'house': 0.00065, 'city': 0.00145}, {'house': 0.0013, 'city': 0.0016}
CLOTH, CELL = 0.003, 0.25          # what is as thin as cloth; how large the squares are that a plane is searched in


def coarser(one, other): return 'city' if 'city' in (one['set'], other['set']) else 'house'


class Flat:
    """A face as the search needs it: which way it looks, how deep its plane lies, and its triangles as they lie in that plane."""
    def __init__(self, face):
        v = face['v']; self.face, self.group, self.n = face, face['group'], normal(v); self.deep = sum(self.n.dot(p) for p in v) / len(v)
        # Faces of nearly one way and one depth share a drawer. The odd part keeps the common ways away from where the rounding jumps.
        self.way = tuple(round(c * 50 + 0.137) for c in self.n); self.step = math.floor(self.deep / 0.002); w = Vector(self.way).normalized() if any(self.way) else Vector((0, 1, 0)); u = w.cross(Vector((1, 0, 0)) if abs(w.y) > 0.9 else Vector((0, 1, 0))).normalized(); self.axes = u, w.cross(u), w
        at = [(p.dot(self.axes[0]), p.dot(self.axes[1])) for p in v]; parts = [(0, 1, 2)] if len(v) == 3 else [(0, 1, 2), (0, 2, 3)] if len(v) == 4 else tessellate_polygon([v])
        self.parts = [t if area(t) > 0 else t[::-1] for t in ([at[k] for k in part] for part in parts)]; self.box = min(p[0] for p in at), max(p[0] for p in at), min(p[1] for p in at), max(p[1] for p in at)

    def squares(self):
        a, b, c, d = (math.floor(q / CELL) for q in self.box); return ((i, j) for i in range(a, b + 1) for j in range(c, d + 1))

    def height(self, x, y):
        """How deep its plane lies at this place, along the way its drawer looks."""
        u, v, w = self.axes; return (self.deep - x * self.n.dot(u) - y * self.n.dot(v)) / self.n.dot(w)


def area(p): return sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(p, p[1:] + p[:1])) / 2


def shared(p, q):
    """What two triangles have in common that both run to the left."""
    for a, b in zip(q, q[1:] + q[:1]):
        side = [(b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) for c in p]; out = []
        for k, c in enumerate(p):
            j = (k + 1) % len(p)
            if side[k] >= 0: out.append(c)
            if side[k] * side[j] < 0: t = side[k] / (side[k] - side[j]); out.append((c[0] + (p[j][0] - c[0]) * t, c[1] + (p[j][1] - c[1]) * t))
        p = out
        if len(p) < 3: return []
    return p


def meetings(flats, new):
    """Every two faces of different bodies that cover each other in one plane, one of them of a body in new: the two, how much they share, and how much further out the first lies. What only touches along an edge does not count."""
    drawers = {}
    for f in flats:
        for square in f.squares(): drawers.setdefault((f.way, f.step), {}).setdefault(square, []).append(f)
    for f in flats:
        if f.group not in new: continue
        done = set()
        for g in (g for step in (-1, 0, 1) if (drawer := drawers.get((f.way, f.step + step))) for square in f.squares() for g in drawer.get(square, ())):
            if g.group == f.group or g.group in new and g.group < f.group or id(g) in done: continue
            done.add(id(g))
            if f.n.dot(g.n) < 0.9998 or min(f.box[1], g.box[1]) - max(f.box[0], g.box[0]) < 0.0007 or min(f.box[3], g.box[3]) - max(f.box[2], g.box[2]) < 0.0007: continue
            for some in (shared(p, q) for p in f.parts for q in g.parts):
                much = abs(area(some)) if some else 0
                if much < 2e-6 or much / max(math.dist(a, b) for a in some for b in some) < 0.0005: continue
                x, y = (sum(p[k] for p in some) / len(some) for k in (0, 1)); out = f.height(x, y) - g.height(x, y)
                if abs(out) < LEVEL[coarser(f.face, g.face)]: yield f, g, much, out


class Side:
    """One flat side of a body: all of its faces that lie in one plane."""
    def __init__(self, body, flat):
        self.body, self.group, self.n = body, flat.group, flat.n; self.faces = [f for f in body if (n := normal(f['v'])).dot(flat.n) > 0.9999 and abs(n.dot(f['v'][0]) - flat.deep) < 0.0003]
        self.size = sum(area(t) for f in self.faces for t in Flat(f).parts); far = [self.n.dot(p) for f in body for p in f['v']]; self.thick = max(far) - min(far); self.colour, self.rank = flat.face['col'], (round(self.size, 7), -flat.group)

    def shift(self, by):
        """Moves the side, and with it every corner of the body that lies on it. What is as thin as cloth goes as a whole: its front would end up behind its back."""
        on = {id(p): p for f in (self.body if self.thick < CLOTH else self.faces) for p in f['v']}; on.update({id(p): p for f in self.body for p in f['v'] if any((p - q).length < 1e-4 for q in tuple(on.values()))})
        for p in on.values(): p += self.n * by


def settle(faces):
    """Puts the bodies apart that end in one plane. faces: as kit.py keeps them, once they all look outwards. Their corners are moved where they are."""
    bodies, flats, moved, went, pairs = {}, {}, set(), {}, 0
    for f in faces:
        # What only colours a wall lies a little before it by itself, and to what has no weight nobody gets.
        if f['number'] != THIN and f['weight'] > 0 and normal(f['v']).length > 0.5: bodies.setdefault(f['group'], []).append(f)
    new = set(bodies)
    for turn in range(12):
        for group in new: flats[group] = [Flat(f) for f in bodies[group]]
        sides, found, goes = {}, {}, {}
        def side_of(flat):
            some = sides.setdefault(flat.group, []); one = next((s for s in some if any(f is flat.face for f in s.faces)), None)
            if one is None: one = Side(bodies[flat.group], flat); some.append(one)
            return one
        for f, g, much, out in meetings([f for some in flats.values() for f in some], new): two = side_of(f), side_of(g); sums = found.setdefault((id(two[0]), id(two[1])), [two, 0, 0]); sums[1] += much; sums[2] += much * out
        found = [(two, much, out / much) for two, much, out in found.values() if much > 1e-5]; pairs = pairs or len(found)
        if not found: break
        for (one, other), much, out in found:
            if one.rank < other.rank: one, other, out = other, one, -out
            front = out < 0 if abs(out) > 0.0001 else other.colour != one.colour and other.thick < 0.5 * math.sqrt(other.size) and much > 0.85 * other.size; by = out + APART[coarser(one.body[0], other.body[0])] * (1 if front else -1)
            # Of two crossed strips as thin as cloth the one would go back and forth between the front and the back of the other: it goes on the way it went first.
            if other.thick < CLOTH and by * other.n.dot(went.setdefault(other.group, other.n * by)) < 0: by = 2 * out - by
            if id(other) not in goes or abs(by) > abs(goes[id(other)][1]): goes[id(other)] = other, by
        for side, by in goes.values(): side.shift(by)
        new = {side.group for side, _ in goes.values()}; moved |= new
    else: raise SystemExit(f'{len(found)} pairs of bodies still end in one plane: ' + '; '.join(f'{one.body[0]["part"]} and {other.body[0]["part"]} at {tuple(round(q, 2) for q in one.faces[0]["v"][0])}' for (one, other), *_ in found[:8]))
    print(f'{pairs} pairs of bodies ended in one plane, {len(moved)} bodies gave way by a millimetre, in {turn} rounds', flush=True)
