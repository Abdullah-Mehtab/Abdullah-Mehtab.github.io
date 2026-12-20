# ABOUTME: The shapes a /play stop is modelled from, and the record of what is solid and where grass must not grow.
# ABOUTME: A stop is described in its own space: x to the right, y up, z towards the road it faces, in metres.
#
# A stop file makes a Stop, names its colours, and calls box, frustum, beam, prism and patch. build_island.py then
# stands the result on the island, facing the nearest road, and writes one object per colour.

import math

import numpy as np

FLOOR = 0.35          # the top of the plinth a building stands on
BELOW = -0.4          # how far anything that touches the ground reaches under it, so no corner can float

# Light, as (colour, times brighter than white). The screen's tone curve turns anything pale and bright into plain
# white, so lit glass is a deep amber, and it stays just under the brightness at which things start to glow: its
# glazing bars still show. Only small lamps are bright enough to glow.
WINDOW_LIGHT = ("#ff9f43", 1.35)
LAMP_LIGHT = ("#ffc27a", 3.4)
HEDGE = "#2f6a47"     # a clipped hedge, darker than the island's trees
KERB = "#cbc5b8"      # the pale stone line where a forecourt meets the road


def linear(hex_colour):
    """A colour written the way a designer writes it (sRGB hex) as the linear values Blender wants."""
    channels = [int(hex_colour[index:index + 2], 16) / 255 for index in (1, 3, 5)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels)


def turn(yaw=0.0, pitch=0.0, roll=0.0):
    """Turning about y (yaw), then x (pitch), then z (roll)."""
    cy, sy, cx, sx, cz, sz = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    about_y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    about_x = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    about_z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return about_y @ about_x @ about_z


def across(direction):
    """Two directions square to the given one and to each other."""
    direction = direction / np.linalg.norm(direction)
    helper = np.array([0.0, 1.0, 0.0]) if abs(direction[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
    first = np.cross(helper, direction)
    first = first / np.linalg.norm(first)
    return first, np.cross(direction, first)


def _icosahedron():
    t = (1 + math.sqrt(5)) / 2
    points = np.array([(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
                       (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)], dtype=float)
    faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6),
             (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10),
             (8, 6, 7), (9, 8, 1)]
    return points / np.linalg.norm(points[0]), faces


ICOSAHEDRON_POINTS, ICOSAHEDRON_FACES = _icosahedron()


# ---- ground shapes: flat outlines laid on the terrain -------------------------------------------------------------

def _turns(o, a, b):
    """Twice the signed area of the triangle o a b: above zero when a to b turns anticlockwise about o."""
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])


def triangulate(outline):
    """Triangles covering a simple outline of (x, z) corners in order, by cutting off one ear at a time. Returns
    the corners and the triangles as index triples. An outline that crosses itself is refused."""
    points = [tuple(float(v) for v in p) for p in outline]
    if len(points) > 3 and math.dist(points[0], points[-1]) < 1e-9:
        points.pop()
    if len(points) < 3:
        raise ValueError("A piece of ground needs at least three corners.")
    area = sum(_turns((0.0, 0.0), points[i], points[(i + 1) % len(points)]) for i in range(len(points)))
    order = list(range(len(points))) if area > 0 else list(range(len(points)))[::-1]
    triangles = []
    while len(order) > 3:
        for k in range(len(order)):
            i, j, m = order[k - 1], order[k], order[(k + 1) % len(order)]
            a, b, c = points[i], points[j], points[m]
            bend = _turns(a, b, c)
            if abs(bend) < 1e-9:
                # Three corners in a line: the middle one adds nothing.
                order.pop(k)
                break
            if bend < 0:
                continue
            if any(_turns(a, b, points[n]) > 1e-9 and _turns(b, c, points[n]) > 1e-9 and _turns(c, a, points[n]) > 1e-9
                   for n in order if n not in (i, j, m)):
                continue
            triangles.append((i, j, m))
            order.pop(k)
            break
        else:
            raise ValueError("A piece of ground has an outline that crosses itself.")
    if len(order) == 3:
        triangles.append(tuple(order))
    return points, triangles


def subdivide(points, triangles, longest):
    """Splits triangles across their longest side until no side is longer than `longest`, sharing each new corner
    with the neighbour that shares the side, so the ground can follow the terrain with no gaps."""
    points = list(points)
    middles = {}
    done, queue = [], list(triangles)
    while queue:
        a, b, c = queue.pop()
        sides = [((a, b), c), ((b, c), a), ((c, a), b)]
        (p, q), r = max(sides, key=lambda side: math.dist(points[side[0][0]], points[side[0][1]]))
        if math.dist(points[p], points[q]) <= longest:
            done.append((a, b, c))
            continue
        key = (min(p, q), max(p, q))
        if key not in middles:
            middles[key] = len(points)
            points.append(((points[p][0] + points[q][0]) / 2, (points[p][1] + points[q][1]) / 2))
        middle = middles[key]
        queue += [(p, middle, r), (middle, q, r)]
    return points, done


def rounded(points, rounds=3):
    """A line through (x, z) points with its corners cut round, keeping both ends where they were."""
    line = [tuple(p) for p in points]
    for _ in range(rounds):
        if len(line) < 3:
            break
        smoother = [line[0]]
        for (ax, az), (bx, bz) in zip(line, line[1:]):
            smoother += [(ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25), (ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75)]
        smoother[1] = line[0]
        smoother[-1] = line[-1]
        line = [point for index, point in enumerate(smoother) if index == 0 or math.dist(point, smoother[index - 1]) > 1e-6]
    return line


def strip(points, width, longest):
    """The ground of a path: a strip of `width` along the rounded line through `points`, cut into lengths no longer
    than `longest`. Returns corners as (x, z) and faces as index quads."""
    line = rounded(points)
    filled = [line[0]]
    for a, b in zip(line, line[1:]):
        pieces = max(1, int(math.ceil(math.dist(a, b) / longest)))
        filled += [(a[0] + (b[0] - a[0]) * k / pieces, a[1] + (b[1] - a[1]) * k / pieces) for k in range(1, pieces + 1)]
    corners, faces = [], []
    for index, (x, z) in enumerate(filled):
        before = filled[max(0, index - 1)]
        after = filled[min(len(filled) - 1, index + 1)]
        dx, dz = after[0] - before[0], after[1] - before[1]
        size = math.hypot(dx, dz) or 1.0
        sx, sz = dz / size * width / 2, -dx / size * width / 2
        corners += [(x - sx, z - sz), (x + sx, z + sz)]
        if index:
            k = index * 2
            faces.append((k - 2, k - 1, k + 1, k))
    return corners, faces


def distance_to_strip(px, pz, points, width):
    """How far each of the points (px, pz), given as arrays, lies outside the strip a path lays: 0 inside."""
    line = rounded(points)
    best = np.full(np.shape(px), np.inf)
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        dx, dz = bx - ax, bz - az
        share = np.clip(((px - ax) * dx + (pz - az) * dz) / max(1e-9, dx * dx + dz * dz), 0.0, 1.0)
        best = np.minimum(best, np.hypot(px - (ax + dx * share), pz - (az + dz * share)))
    return np.maximum(best - width / 2, 0.0)


def distance_to_outline(px, pz, outline):
    """How far each of the points (px, pz), given as arrays, lies outside a ground outline: 0 inside."""
    inside = np.zeros(np.shape(px), dtype=bool)
    best = np.full(np.shape(px), np.inf)
    count = len(outline)
    for index in range(count):
        (ax, az), (bx, bz) = outline[index], outline[(index + 1) % count]
        crosses = ((az > pz) != (bz > pz)) & (px < (bx - ax) * (pz - az) / np.where(bz == az, 1e-12, bz - az) + ax)
        inside ^= crosses
        dx, dz = bx - ax, bz - az
        share = np.clip(((px - ax) * dx + (pz - az) * dz) / max(1e-9, dx * dx + dz * dz), 0.0, 1.0)
        best = np.minimum(best, np.hypot(px - (ax + dx * share), pz - (az + dz * share)))
    return np.where(inside, 0.0, best)


class Stop:
    def __init__(self, stop_id):
        self.id = stop_id
        self.colours = {}    # name -> {"colour": linear rgb, "glow": times brighter than white, or None}
        self.shapes = {}     # colour name -> (points, faces), every shape closed
        self.patches = {}    # colour name -> list of outlines lying flat on the ground
        self.paths = {}      # colour name -> list of (points, width): strips of ground following a line
        self.ground_order = []  # the colours of ground in the order first laid; a later one lies over an earlier
        self.surfaces = {}   # colour name -> how that ground drives, where it is not paving: "dirt"
        self.aprons = []     # ground of another surface running out to the road: (colour name, x0, x1, z_near)
        self.solids = []     # boxes the car cannot pass: (centre, size, yaw)
        self.marks = {}      # named places the game puts something of its own: name -> (centre, size, yaw)
        self.clear = []      # rectangles where no grass grows: (x0, x1, z0, z1)
        self.trees = []      # trees planted as part of the stop: (kind, x, z, size); drawn with the island's own

    def colour(self, name, hex_colour, glow=None):
        self.colours[name] = {"colour": linear(hex_colour), "glow": glow}

    def _add(self, name, points, faces):
        if name not in self.colours:
            raise KeyError(f"The stop {self.id} uses the colour {name} before naming it.")
        held_points, held_faces = self.shapes.setdefault(name, ([], []))
        base = len(held_points)
        held_points += [tuple(float(value) for value in point) for point in points]
        held_faces += [tuple(index + base for index in face) for face in faces]

    def box(self, name, centre, size, yaw=0.0, pitch=0.0, roll=0.0, solid=False):
        """A block. Solid means the car cannot pass through it; only an upright block can be solid."""
        centre = np.array(centre, dtype=float)
        half = np.array(size, dtype=float) / 2
        rotation = turn(yaw, pitch, roll)
        points = [centre + rotation @ (half * np.array([sx, sy, sz])) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        self._add(name, points, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
        if solid:
            if pitch or roll:
                raise ValueError("Only an upright block can be solid.")
            self.solid(centre, size, yaw)

    def mark(self, name, centre, size=(0.0, 0.0), yaw=0.0):
        """A named place where the game puts something it makes itself, such as a number it draws. The centre, a width
        and height where that means something, and the turn about y of the way it faces: +z before turning."""
        if name in self.marks:
            raise ValueError(f"The stop {self.id} marks {name} twice.")
        self.marks[name] = (tuple(float(v) for v in centre), tuple(float(v) for v in size), float(yaw))

    def solid(self, centre, size, yaw=0.0):
        self.solids.append((tuple(float(v) for v in centre), tuple(float(v) for v in size), float(yaw)))

    def frustum(self, name, start, end, start_radius, end_radius=None, sides=10):
        """A round bar from one point to another, the same thickness all along or tapering."""
        start, end = np.array(start, dtype=float), np.array(end, dtype=float)
        end_radius = start_radius if end_radius is None else end_radius
        first, second = across(end - start)
        points = []
        for centre, radius in ((start, start_radius), (end, end_radius)):
            for index in range(sides):
                angle = index / sides * math.tau
                points.append(centre + (first * math.cos(angle) + second * math.sin(angle)) * radius)
        faces = [(index, sides + index, sides + (index + 1) % sides, (index + 1) % sides) for index in range(sides)]
        faces += [tuple(range(sides - 1, -1, -1)), tuple(range(sides, sides * 2))]
        self._add(name, points, faces)

    def beam(self, name, start, end, thickness):
        """A square bar from one point to another."""
        start, end = np.array(start, dtype=float), np.array(end, dtype=float)
        first, second = across(end - start)
        half = thickness / 2
        points = [centre + first * half * a + second * half * b for centre in (start, end) for a in (-1, 1) for b in (-1, 1)]
        self._add(name, points, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])

    def prism(self, name, outline, depth_from, depth_to, axis="z"):
        """A flat outline, given as (across, up) pairs, pushed through from one depth to another. With axis "z"
        the outline lies in the x-y plane; with axis "x" it lies in the z-y plane."""
        count = len(outline)
        points = []
        for depth in (depth_from, depth_to):
            for a, up in outline:
                points.append((a, up, depth) if axis == "z" else (depth, up, a))
        faces = [(index, (index + 1) % count, count + (index + 1) % count, count + index) for index in range(count)]
        faces += [tuple(range(count - 1, -1, -1)), tuple(range(count, count * 2))]
        self._add(name, points, faces)

    def patch(self, name, outline):
        """A flat piece of ground of another surface: any simple outline, convex or not, given as (x, z) corners
        in order, laid as its own shape on the terrain itself, so it has no height and no edge to bump over. Grass
        does not grow through it and the island plants no tree on it."""
        if name not in self.colours:
            raise KeyError(f"The stop {self.id} uses the colour {name} before naming it.")
        outline = [(float(x), float(z)) for x, z in outline]
        triangulate(outline)  # an outline that crosses itself is refused here, where the stop file names it
        self.patches.setdefault(name, []).append(outline)
        self._lay(name)

    def path(self, name, points, width):
        """A strip of ground of the given width following (x, z) points, its corners rounded: a walk, a drive, a
        curving edge. Laid on the terrain like a patch."""
        if name not in self.colours:
            raise KeyError(f"The stop {self.id} uses the colour {name} before naming it.")
        if len(points) < 2 or width <= 0:
            raise ValueError(f"A path of the stop {self.id} needs two points and a width.")
        self.paths.setdefault(name, []).append(([(float(x), float(z)) for x, z in points], float(width)))
        self._lay(name)

    def disc(self, name, centre, radius, sides=20):
        """A round piece of ground centred on (x, z)."""
        cx, cz = centre
        self.patch(name, [(cx + radius * math.cos(index / sides * math.tau), cz + radius * math.sin(index / sides * math.tau)) for index in range(sides)])

    def bush(self, name, centre, radius, height=None):
        """A low rounded shrub standing at (x, z): a twenty-sided lump with a smaller one leaning off it, both a
        little different from any other shrub. The car drives through a shrub, so it is not solid."""
        cx, cz = centre
        height = radius * 1.3 if height is None else height
        # Its own numbers come from where it stands, so a shrub keeps its shape when another is added.
        rng = np.random.default_rng([int(abs(cx) * 1000) + 7919, int(abs(cz) * 1000) + 104729])
        lumps = [((cx, height * 0.42, cz), (radius, height * 0.62, radius))]
        angle = rng.uniform(0, math.tau)
        lumps.append(((cx + math.cos(angle) * radius * 0.55, height * 0.34, cz + math.sin(angle) * radius * 0.55), (radius * 0.66, height * 0.46, radius * 0.66)))
        for middle, scale in lumps:
            wobble = 1 + rng.uniform(-0.12, 0.12, len(ICOSAHEDRON_POINTS))
            points = [np.array(middle) + point * wobble[index] * np.array(scale) for index, point in enumerate(ICOSAHEDRON_POINTS)]
            self._add(name, points, ICOSAHEDRON_FACES)

    def tree(self, kind, x, z, size=1.0):
        """One of the island's own trees ("round", "tall" or "palm") planted as part of the stop, with a solid
        trunk. It is drawn with the island's trees, so it looks like them and thins out near the camera too."""
        if kind not in ("round", "tall", "palm"):
            raise ValueError(f"The stop {self.id} plants a tree of no known kind: {kind}.")
        self.trees.append((kind, float(x), float(z), float(size)))

    def drives_like(self, name, surface):
        """Says that ground of this colour is not paving. The game reads it for grip: "dirt" drives like the farm track,
        at about a third of the road's top speed, so build_island.py allows it only at a stop on a dirt track."""
        self.surfaces[name] = surface

    def _lay(self, name):
        if name not in self.ground_order:
            self.ground_order.append(name)

    def apron(self, name, x0, x1, z_near, edge=None):
        """Ground of another surface from a line across the plot out to the edge of the road's verge, however
        the road bends. This is where a car pulls in. With edge, only the last strip of that width beside the
        road is laid: a kerb line."""
        if name not in self.colours:
            raise KeyError(f"The stop {self.id} uses the colour {name} before naming it.")
        self.aprons.append((name, float(min(x0, x1)), float(max(x0, x1)), float(z_near), edge))
        self._lay(name)

    def hedge(self, name, start, end, height=0.95, width=0.8):
        """A clipped hedge between two points on the ground, each (x, z). The car cannot pass through it."""
        (ax, az), (bx, bz) = start, end
        length = math.hypot(bx - ax, bz - az)
        # Its top is rounded off, the way a hedge is clipped, so it does not read as a plank. It runs along the
        # plot or across it, never at an angle.
        half = width / 2
        section = [(-half, BELOW), (half, BELOW), (half, height * 0.62), (half * 0.45, height), (-half * 0.45, height), (-half, height * 0.62)]
        if abs(bx - ax) < 1e-6:
            self.prism(name, [(ax + across, up) for across, up in section], az, bz, axis="z")
        elif abs(bz - az) < 1e-6:
            self.prism(name, [(az + across, up) for across, up in section], ax, bx, axis="x")
        else:
            raise ValueError("A hedge runs along the plot or across it.")
        self.solid(((ax + bx) / 2, height / 2, (az + bz) / 2), (length, height, width), math.atan2(-(bz - az), bx - ax))

    def ground_corners(self):
        """Every corner of the ground the stop lays by patch, path or disc, as (x, z): what must stay on level land."""
        corners = [point for outlines in self.patches.values() for outline in outlines for point in outline]
        for runs in self.paths.values():
            for points, width in runs:
                corners += [(x + dx, z + dz) for x, z in points for dx in (-width / 2, width / 2) for dz in (-width / 2, width / 2)]
        return corners

    def reach(self):
        """How far from its own middle the stop's ground extends."""
        corners = [(x, z) for x0, x1, z0, z1 in self.clear for x in (x0, x1) for z in (z0, z1)]
        corners += self.ground_corners()
        corners += [(x, z) for _, x, z, size in self.trees]
        return max(math.hypot(x, z) for x, z in corners)

    def keep_clear(self, x0, x1, z0, z1):
        self.clear.append((min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1)))

    def triangles(self):
        return sum(len(face) - 2 for _, faces in self.shapes.values() for face in faces)


# ---- parts of buildings ------------------------------------------------------------------------------------------
# A wall is named by the way it faces and where it stands: ("front", z), ("back", z), ("right", x) or ("left", x).

def on_wall(wall, along, up, out):
    """A point on one of the building's walls: how far along it, how high, and how far out from its face."""
    face, at = wall
    if face == "front":
        return (along, up, at + out)
    if face == "back":
        return (along, up, at - out)
    if face == "right":
        return (at + out, up, along)
    return (at - out, up, along)


def flat(wall, width, height, depth):
    """The size of something lying flat against a wall."""
    return (width, height, depth) if wall[0] in ("front", "back") else (depth, height, width)


def window(stop, wall, along, sill, width, height, lit="glow_window", frame="trim", ledge="stone", lintel="brick"):
    """A lit window: glass, a frame of four bars, two glazing bars, a sill below and a brick lintel above."""
    middle = sill + height / 2
    stop.box(lit, on_wall(wall, along, middle, 0.02), flat(wall, width, height, 0.04))
    for up in (sill - 0.06, sill + height + 0.06):
        stop.box(frame, on_wall(wall, along, up, 0.045), flat(wall, width + 0.24, 0.12, 0.09))
    for side in (-1, 1):
        stop.box(frame, on_wall(wall, along + side * (width / 2 + 0.06), middle, 0.045), flat(wall, 0.12, height, 0.09))
    stop.box(frame, on_wall(wall, along, middle, 0.04), flat(wall, 0.06, height, 0.07))
    stop.box(frame, on_wall(wall, along, sill + height * 0.62, 0.04), flat(wall, width, 0.06, 0.07))
    stop.box(ledge, on_wall(wall, along, sill - 0.17, 0.1), flat(wall, width + 0.44, 0.1, 0.2))
    stop.box(lintel, on_wall(wall, along, sill + height + 0.24, 0.03), flat(wall, width + 0.34, 0.2, 0.06))


def walls(stop, x0, x1, z0, z1, top, solid=True, wall="wall", plinth="stone", base="brick", band="trim"):
    """Four walls as one block, with a plinth and a base course standing a little proud of it. Pass base=None
    for a wall that runs plain to the plinth."""
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box(wall, (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth))
    stop.box(plinth, (centre_x, (FLOOR + BELOW) / 2, centre_z), (width + 0.5, FLOOR - BELOW, depth + 0.5))
    if base:
        stop.box(base, (centre_x, FLOOR + 0.45, centre_z), (width + 0.08, 0.9, depth + 0.08))
        stop.box(band, (centre_x, FLOOR + 0.93, centre_z), (width + 0.14, 0.07, depth + 0.14))
    if solid:
        stop.solid((centre_x, top / 2, centre_z), (width + 0.3, top, depth + 0.3))


def flat_roof(stop, x0, x1, z0, z1, top, roof="roof", wall="wall", cap="trim", height=0.4):
    """A flat roof behind a low parapet on all four sides."""
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box(roof, (centre_x, top + 0.06, centre_z), (width, 0.12, depth))
    for x, z, size in ((centre_x, z1 - 0.09, (width + 0.1, height, 0.18)), (centre_x, z0 + 0.09, (width + 0.1, height, 0.18)),
                       (x1 - 0.09, centre_z, (0.18, height, depth + 0.1)), (x0 + 0.09, centre_z, (0.18, height, depth + 0.1))):
        stop.box(wall, (x, top + height / 2, z), size)
        stop.box(cap, (x, top + height + 0.03, z), (size[0] + 0.06, 0.06, size[2] + 0.06))
