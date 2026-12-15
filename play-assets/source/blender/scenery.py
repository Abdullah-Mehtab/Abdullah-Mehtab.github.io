# ABOUTME: The trees, palms and shore rocks of the /play island: their shapes, and the rules that say where each stands.
# ABOUTME: Everything is placed by rule from the island's own shape, roads and stops, with a fixed seed, so every build is the same.
#
# Space: the island's own, x and z on the ground, y up, metres.
# A piece of scenery is a dict: "points", "faces" (wound outwards), "colours" (one linear rgb per point) and
# "solid", the box a car cannot pass (centre, size) or None.

import math

import numpy as np

import landscape
from stop_kit import linear

BELOW = -0.5   # how far a trunk or a rock reaches under the ground, so none can float on a slope

BARK = linear("#5a4636")
PALM_BARK = linear("#7a6248")
# Leaves are lighter and bluer than they look in the sun, because shade multiplies every colour by a deep violet
# and a darker green would come out black.
LEAVES = [linear(value) for value in ("#5c9f66", "#6aa85f", "#559a74", "#7aa95a")]
CYPRESS = [linear(value) for value in ("#4a8a6a", "#538f62")]
PALM_LEAVES = [linear(value) for value in ("#6fae62", "#7cb45c")]
ROCKS = [linear(value) for value in ("#8b8279", "#7a736d", "#9a8f80")]
PINE_BARK = linear("#8a5a44")
PINE_LEAVES = [linear(value) for value in ("#4f9079", "#5a987a")]
OLIVE_BARK = linear("#77706a")
OLIVE_LEAVES = [linear(value) for value in ("#7fa88c", "#88ad86")]
REEDS = [linear(value) for value in ("#c9b872", "#a9aa62", "#d6c684")]
SCRUB = [linear(value) for value in ("#5f9a72", "#6ba26c", "#558f7a")]


def _icosahedron():
    t = (1 + math.sqrt(5)) / 2
    points = np.array([(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
                       (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)], dtype=float)
    points /= np.linalg.norm(points[0])
    faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6),
             (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10),
             (8, 6, 7), (9, 8, 1)]
    return points, faces


ICO_POINTS, ICO_FACES = _icosahedron()


def _outward(points, faces, middle):
    """Every face wound so its front looks away from the middle of the shape it belongs to."""
    points = np.asarray(points, dtype=float)
    wound = []
    for face in faces:
        a, b, c = (points[index] for index in face[:3])
        normal = np.cross(b - a, c - a)
        centre = points[list(face)].mean(axis=0)
        wound.append(tuple(face) if normal @ (centre - middle) >= 0 else tuple(reversed(face)))
    return wound


class Piece:
    def __init__(self):
        self.points, self.faces, self.colours = [], [], []
        self.solid = None

    def add(self, points, faces, colour):
        base = len(self.points)
        self.points += [tuple(float(v) for v in point) for point in points]
        self.faces += [tuple(index + base for index in face) for face in faces]
        self.colours += [colour] * len(points)

    def blob(self, middle, radius, colour, rng, squash=0.82):
        """A lump of leaves: a twenty-sided ball, each corner pushed in or out a little so no two are alike."""
        middle = np.array(middle, dtype=float)
        lumps = 1 + rng.uniform(-0.14, 0.14, len(ICO_POINTS))
        spin = rng.uniform(0, math.tau)
        c, s = math.cos(spin), math.sin(spin)
        turned = ICO_POINTS @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
        points = middle + turned * lumps[:, None] * radius * np.array([1, squash, 1])
        self.add(points, _outward(points, ICO_FACES, middle), colour)

    def column(self, rings, colour, sides=5):
        """A round bar through a list of rings, each (x, y, z, radius), open at both ends."""
        points = []
        for x, y, z, radius in rings:
            for index in range(sides):
                angle = index / sides * math.tau
                points.append((x + math.cos(angle) * radius, y, z + math.sin(angle) * radius))
        faces = []
        array = np.array(points)
        for ring in range(len(rings) - 1):
            # Each side faces away from the bar's own axis where the side is: halfway between the two rings it
            # joins. A leaning bar's rings are further apart sideways than the bar is thick, so one ring's centre
            # is no guide to which way a side faces.
            axis = (np.array(rings[ring][:3]) + np.array(rings[ring + 1][:3])) / 2
            for index in range(sides):
                a, b = ring * sides + index, ring * sides + (index + 1) % sides
                faces += _outward(array, [(a, a + sides, b + sides, b)], axis)
        check_one_skin(faces)
        self.add(points, faces, colour)


def check_one_skin(faces):
    """Stops the build if two neighbouring faces of a shape face opposite ways: one of them would be drawn inside out,
    and a shape drawn one-sided then shows as hollow or not at all from some directions."""
    seen = set()
    for face in faces:
        for a, b in zip(face, face[1:] + face[:1]):
            if (a, b) in seen:
                raise SystemExit(f"The scenery has a shape with a face turned inside out: the edge {a} to {b} is walked the same way by two faces.")
            seen.add((a, b))


def round_tree(rng, size):
    """A broad tree: a short trunk under three lumps of leaves."""
    piece = Piece()
    height = 2.3 * size
    piece.column([(0, BELOW, 0, 0.26 * size), (0, height, 0, 0.15 * size)], BARK, sides=4)
    leaf = LEAVES[int(rng.integers(len(LEAVES)))]
    lighter = tuple(min(1.0, channel * 1.18) for channel in leaf)
    piece.blob((0, height + 1.25 * size, 0), 1.95 * size, leaf, rng)
    angle = rng.uniform(0, math.tau)
    for index, colour in enumerate((leaf, lighter)):
        turn = angle + index * (math.pi * rng.uniform(0.8, 1.2))
        reach = rng.uniform(1.0, 1.35) * size
        piece.blob((math.cos(turn) * reach, height + rng.uniform(0.5, 1.9) * size, math.sin(turn) * reach), rng.uniform(1.2, 1.5) * size, colour, rng)
    piece.solid = ((0, height / 2, 0), (0.44 * size, height, 0.44 * size))
    return piece


def tall_tree(rng, size):
    """A slim tree the shape of a flame, the kind that lines an avenue."""
    piece = Piece()
    piece.column([(0, BELOW, 0, 0.17 * size), (0, 1.0 * size, 0, 0.13 * size)], BARK, sides=4)
    leaf = CYPRESS[int(rng.integers(len(CYPRESS)))]
    top = rng.uniform(6.2, 7.6) * size
    lean = rng.uniform(-0.12, 0.12, 2) * size
    rings = [(0, 0.7 * size, 0, 0.3 * size), (0, 1.9 * size, 0, 0.95 * size), (lean[0] * 0.5, top * 0.6, lean[1] * 0.5, 0.72 * size), (lean[0], top, lean[1], 0.04)]
    piece.column(rings, leaf, sides=6)
    piece.solid = ((0, 1.0 * size, 0), (0.5 * size, 2.0 * size, 0.5 * size))
    return piece


def palm(rng, size):
    """A palm: a trunk that leans and curves, and fronds that arch out and hang from its head."""
    piece = Piece()
    height = rng.uniform(5.2, 6.8) * size
    lean = rng.uniform(0, math.tau)
    bend = rng.uniform(0.5, 1.3) * size
    rings = []
    for share, radius in ((0.0, 0.24), (0.5, 0.16), (1.0, 0.12)):
        out = bend * share * share
        rings.append((math.cos(lean) * out, BELOW + (height - BELOW) * share, math.sin(lean) * out, radius * size))
    piece.column(rings, PALM_BARK, sides=4)
    head = np.array([rings[-1][0], height, rings[-1][2]])
    leaf = PALM_LEAVES[int(rng.integers(len(PALM_LEAVES)))]
    fronds = 6
    start = rng.uniform(0, math.tau)
    for index in range(fronds):
        angle = start + index / fronds * math.tau + rng.uniform(-0.2, 0.2)
        out = np.array([math.cos(angle), 0, math.sin(angle)])
        side = np.array([-out[2], 0, out[0]])
        length = rng.uniform(2.1, 2.7) * size
        spine = [head + np.array([0, 0.1, 0]), head + out * length * 0.5 + np.array([0, 0.55 * size, 0]), head + out * length + np.array([0, -0.75 * size, 0])]
        widths = (0.1 * size, 0.48 * size, 0.06 * size)
        points = [p + side * w * sign for p, w in zip(spine, widths) for sign in (-1, 1)]
        # Both sides are drawn, so a frond is never seen through from below.
        faces = [(0, 1, 3, 2), (2, 3, 5, 4), (2, 3, 1, 0), (4, 5, 3, 2)]
        piece.add(points, faces, leaf)
    piece.solid = ((0, 1.0 * size, 0), (0.44 * size, 2.0 * size, 0.44 * size))
    return piece


def rock(rng, size):
    """A boulder: a twenty-sided lump with flat faces, wider than it is tall, sunk a little into the beach."""
    piece = Piece()
    lumps = 1 + rng.uniform(-0.28, 0.28, len(ICO_POINTS))
    stretch = np.array([rng.uniform(0.9, 1.35), rng.uniform(0.5, 0.75), rng.uniform(0.8, 1.2)]) * size
    spin = rng.uniform(0, math.tau)
    c, s = math.cos(spin), math.sin(spin)
    corners = (ICO_POINTS * lumps[:, None] * stretch) @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]) + np.array([0, stretch[1] * 0.25, 0])
    colour = ROCKS[int(rng.integers(len(ROCKS)))]
    middle = corners.mean(axis=0)
    for face in _outward(corners, ICO_FACES, middle):
        # Each face has its own corners, so it is shaded flat.
        piece.add([corners[index] for index in face], [(0, 1, 2)], colour)
    reach = np.abs(corners[:, [0, 2]]).max(axis=0)
    top = corners[:, 1].max()
    if top > 0.45:
        piece.solid = ((0, top / 2 - 0.05, 0), (reach[0] * 1.3, top - 0.1, reach[1] * 1.3))
    return piece


def pine(rng, size):
    """A stone pine: a bare, slightly leaning trunk under a wide flat crown. The tree of a dry coastal crest."""
    piece = Piece()
    height = rng.uniform(7.0, 8.6) * size
    lean = rng.uniform(0, math.tau)
    bend = rng.uniform(0.3, 0.9) * size
    rings = []
    for share, radius in ((0.0, 0.3), (0.55, 0.2), (1.0, 0.16)):
        out = bend * share * share
        rings.append((math.cos(lean) * out, BELOW + (height - BELOW) * share, math.sin(lean) * out, radius * size))
    piece.column(rings, PINE_BARK, sides=5)
    top = (rings[-1][0], height, rings[-1][2])
    leaf = PINE_LEAVES[int(rng.integers(len(PINE_LEAVES)))]
    piece.blob((top[0], top[1] + 0.5 * size, top[2]), 3.0 * size, leaf, rng, squash=0.36)
    start = rng.uniform(0, math.tau)
    for index in range(3):
        angle = start + index * math.tau / 3 + rng.uniform(-0.3, 0.3)
        reach = rng.uniform(2.2, 3.0) * size
        piece.blob((top[0] + math.cos(angle) * reach, top[1] + rng.uniform(0.0, 0.5) * size, top[2] + math.sin(angle) * reach),
                   rng.uniform(2.0, 2.6) * size, leaf, rng, squash=0.38)
    piece.solid = ((0, 1.2 * size, 0), (0.5 * size, 2.4 * size, 0.5 * size))
    return piece


def olive(rng, size):
    """An olive: two short trunks forking from one foot under a low silver crown that starts above a car's roof."""
    piece = Piece()
    fork = rng.uniform(0, math.tau)
    crown = 2.5 * size
    for side in (-1, 1):
        out = side * 0.55 * size
        piece.column([(0, BELOW, 0, 0.2 * size), (math.cos(fork) * out, crown, math.sin(fork) * out, 0.12 * size)], OLIVE_BARK, sides=4)
    leaf = OLIVE_LEAVES[int(rng.integers(len(OLIVE_LEAVES)))]
    piece.blob((0, crown + 1.0 * size, 0), 1.9 * size, leaf, rng, squash=0.62)
    for side in (-1, 1):
        piece.blob((math.cos(fork) * side * 1.3 * size, crown + rng.uniform(0.5, 0.9) * size, math.sin(fork) * side * 1.3 * size), 1.35 * size, leaf, rng, squash=0.62)
    piece.solid = ((0, 1.25 * size, 0), (0.9 * size, 2.5 * size, 0.9 * size))
    return piece


def great_tree(rng, size):
    """The island's one great tree: a thick trunk, three limbs, a broad dome of leaves."""
    piece = Piece()
    height = 4.4 * size
    piece.column([(0, BELOW, 0, 0.75 * size), (0, height * 0.55, 0, 0.5 * size), (0.3 * size, height, 0.2 * size, 0.42 * size)], BARK, sides=6)
    leaf = LEAVES[1]
    lighter = tuple(min(1.0, channel * 1.15) for channel in leaf)
    piece.blob((0.3 * size, height + 3.2 * size, 0.2 * size), 4.6 * size, leaf, rng, squash=0.7)
    for index in range(6):
        angle = index / 6 * math.tau + rng.uniform(-0.25, 0.25)
        reach = rng.uniform(4.2, 5.4) * size
        end = (math.cos(angle) * reach, height + rng.uniform(1.2, 2.6) * size, math.sin(angle) * reach)
        if index % 2 == 0:
            piece.column([(0.3 * size, height - 0.4 * size, 0.2 * size, 0.3 * size), (end[0] * 0.7, end[1] - 0.3 * size, end[2] * 0.7, 0.16 * size)], BARK, sides=4)
        piece.blob(end, rng.uniform(3.0, 3.8) * size, lighter if index % 3 == 0 else leaf, rng, squash=0.66)
    piece.solid = ((0, height / 2, 0), (1.4 * size, height, 1.4 * size))
    return piece


def reeds(rng, size):
    """A clump of reeds: thin spikes leaning out from one foot. They bend like grass, so the car drives through."""
    piece = Piece()
    for _ in range(6):
        angle, out = rng.uniform(0, math.tau), rng.uniform(0.05, 0.4) * size
        tall = rng.uniform(1.2, 1.9) * size
        fx, fz = math.cos(angle) * out, math.sin(angle) * out
        tip = (fx * 1.9, tall, fz * 1.9)
        base = [(fx + math.cos(angle + k * math.tau / 3) * 0.05, BELOW, fz + math.sin(angle + k * math.tau / 3) * 0.05) for k in range(3)]
        piece.add(base + [tip], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (2, 1, 3), (1, 0, 3), (0, 2, 3)], REEDS[int(rng.integers(len(REEDS)))])
    return piece


def scrub(rng, size):
    """A low bush of one or two lumps. One tall enough to look solid is solid at its heart."""
    piece = Piece()
    leaf = SCRUB[int(rng.integers(len(SCRUB)))]
    piece.blob((0, 0.5 * size, 0), 1.0 * size, leaf, rng, squash=0.62)
    if rng.random() < 0.6:
        angle = rng.uniform(0, math.tau)
        piece.blob((math.cos(angle) * 0.8 * size, 0.38 * size, math.sin(angle) * 0.8 * size), 0.7 * size, leaf, rng, squash=0.6)
    if 1.1 * size >= 0.9:
        piece.solid = ((0, 0.5 * size, 0), (1.0 * size, 1.0 * size, 1.0 * size))
    return piece


MAKERS = {"round": round_tree, "tall": tall_tree, "palm": palm, "rock": rock, "pine": pine, "olive": olive,
          "great": great_tree, "reeds": reeds, "scrub": scrub}


def _at(function, x, z, *more):
    return float(function(np.array([float(x)]), np.array([float(z)]), *more)[0])

# ---- where things stand ------------------------------------------------------------------------------------------

LEVEL_LAND_ENDS = 0.935       # the same share of the way to the waterline that the island uses
TREE_FROM_ROAD = 6.5          # a trunk stands at least this far from a road's verge
AVENUE_FROM_VERGE = 5.5
AVENUE_SPACING = 13.0
GROVES = 20                   # clumps of trees on the open land
GROVE_APART = 32.0            # the least distance between the middles of two clumps


def plan(island):
    """Every tree, palm and rock on the island, as (kind, x, z, size). `island` answers questions about a point:
    ratio(x, z) is 0 at the middle and 1 at the waterline; road_gap(x, z) is the distance to the nearest road's
    verge; taken(x, z, margin) says whether a stop or a place stands there; hill(x, z) is how high the land is."""
    # Each kind of planting draws from its own numbers, and draws them whether or not the spot turns out to be
    # free, so moving one stop changes the trees beside it and leaves the rest of the island as it was.
    def numbers(section):
        return np.random.default_rng([20261127, section])

    placed = []

    def free(x, z, apart, road=TREE_FROM_ROAD, margin=2.5):
        if island.road_gap(x, z) < road or island.taken(x, z, margin):
            return False
        # Never in the lagoon or on its bank, and never on the path.
        if _at(landscape.lagoon_gap, x, z) < landscape.LAGOON_BANK - 1.0 or _at(landscape.path_gap, x, z) < 3.5:
            return False
        return all(math.hypot(x - px, z - pz) >= apart for _, px, pz, _ in placed)

    # An avenue: slim trees down the boulevard, on the side the lamps do not stand on.
    rng = numbers(1)
    for road in island.roads:
        if road["id"] != "campus-boulevard":
            continue
        for x, z in island.along(road, AVENUE_SPACING, -(road["width"] / 2 + road["shoulder"] + AVENUE_FROM_VERGE)):
            size = rng.uniform(1.15, 1.4)
            if free(x, z, 5.0, road=AVENUE_FROM_VERGE - 0.4, margin=1.0) and island.ratio(x, z) < 0.86:
                placed.append(("tall", x, z, size))

    # A few trees behind and beside every built stop, so no building stands against bare sky.
    for index, site in enumerate(island.sites):
        rng = numbers(100 + index)
        # Each stop keeps its own share of the places, so one has a thick belt behind it and another a few trees
        # to one side: no two stops are planted alike.
        share = rng.uniform(0.3, 0.6)
        heavy_side = rng.choice([-1.0, 1.0])
        for x, z in site["backdrop"]:
            offset = np.array([x - site["x"], z - site["z"]]) @ site["right"]
            wanted = rng.random() < share * (1.35 if offset * heavy_side > 0 else 0.65)
            x, z = x + rng.uniform(-2.4, 2.4), z + rng.uniform(-2.4, 2.4)
            kind, size = ("round" if rng.random() < 0.8 else "tall"), rng.uniform(1.1, 2.0)
            if wanted and free(x, z, 5.5, road=5.0, margin=1.5) and island.ratio(x, z) < 0.9:
                placed.append((kind, x, z, size))

    composed(island, placed, free, numbers)

    # Groves: small clumps of trees spread over the open land, each round its own middle, none near another.
    rng = numbers(2)
    groves = []
    for _ in range(4000):
        x, z = rng.uniform(-150, 150, 2)
        far_out = rng.random() < 0.8
        # Most clumps stand where a driver sees them, a little back from a road; a few stand out on the hills.
        gap = island.road_gap(x, z)
        if len(groves) == GROVES or island.ratio(x, z) > 0.84 or gap < 10.0 or island.taken(x, z, 10.0) or (gap > 26.0 and far_out):
            continue
        # Where the down, a knoll, the wood, the olive grove or the lagoon is, that is what grows there.
        if (_at(landscape.relief, x, z) > 0.6 or _at(landscape.lagoon_gap, x, z) < 14.0
                or _at(landscape.inside, x, z, landscape.WOOD) or _at(landscape.inside, x, z, landscape.OLIVES)):
            continue
        if all(math.hypot(x - gx, z - gz) >= GROVE_APART for gx, gz in groves):
            groves.append((x, z))
    for index, (gx, gz) in enumerate(groves):
        rng = numbers(200 + index)
        for _ in range(int(rng.integers(3, 7))):
            angle, reach = rng.uniform(0, math.tau), rng.uniform(0, 10.0)
            kind, size = ("round" if rng.random() < 0.85 else "tall"), rng.uniform(1.2, 2.0)
            x, z = gx + math.cos(angle) * reach, gz + math.sin(angle) * reach
            if island.ratio(x, z) < 0.88 and free(x, z, 5.5):
                placed.append((kind, x, z, size))

    # Palms in twos and threes along the top of the beach.
    for index in range(30):
        rng = numbers(400 + index)
        angle = index / 30 * math.tau + rng.uniform(-0.07, 0.07)
        reach = island.waterline(angle) * rng.uniform(0.895, 0.925)
        cx, cz = math.cos(angle) * reach, math.sin(angle) * reach
        for _ in range(int(rng.integers(1, 4))):
            x, z, size = cx + rng.uniform(-4.5, 4.5), cz + rng.uniform(-4.5, 4.5), rng.uniform(1.0, 1.4)
            if island.ratio(x, z) < LEVEL_LAND_ENDS - 0.006 and free(x, z, 3.2, road=5.0):
                placed.append(("palm", x, z, size))

    # Rocks in small groups where the beach meets the sea.
    for index in range(13):
        rng = numbers(600 + index)
        angle = index / 13 * math.tau + rng.uniform(-0.15, 0.15)
        reach = island.waterline(angle) * rng.uniform(0.97, 1.02)
        cx, cz = math.cos(angle) * reach, math.sin(angle) * reach
        for _ in range(int(rng.integers(2, 5))):
            x, z, size = cx + rng.uniform(-3.5, 3.5), cz + rng.uniform(-3.5, 3.5), rng.uniform(0.6, 1.7)
            if all(math.hypot(x - px, z - pz) >= 1.6 for _, px, pz, _ in placed):
                placed.append(("rock", x, z, size))

    return [planted(kind, x, z, size) for kind, x, z, size in placed]


def composed(island, placed, free, numbers):
    """What is planted because of the land inside the loop: each thing where that kind of land would have it."""
    # The wood on the down's shaded flank: broad trees a few paces apart, a few slim ones, thinning at its edge.
    rng = numbers(700)
    xs, zs = zip(*landscape.WOOD)
    for _ in range(900):
        x, z = rng.uniform(min(xs), max(xs)), rng.uniform(min(zs), max(zs))
        kind, size = ("round" if rng.random() < 0.86 else "tall"), rng.uniform(1.25, 2.0)
        if _at(landscape.inside, x, z, landscape.WOOD) and free(x, z, 6.3):
            placed.append((kind, x, z, size))

    # Stone pines on the high ground: each knoll's crest, the down's north-west knoll, the summit, the saddle.
    rng = numbers(710)
    pines = [(-15.0, 47.0), (-20.0, 43.0), (-23.0, 50.5), (-11.0, 52.0), (26.0, 11.0), (30.0, 3.0), (-1.0, 31.5), (41.0, 13.0), (50.0, -8.0)]
    for (mx, mz), _, _, _, (ux, uz) in landscape.KNOLLS:
        pines += [(mx + ux * along - uz * across, mz + uz * along + ux * across) for along, across in ((-7.0, 3.0), (2.0, -2.5), (9.0, 4.0), (-1.0, 8.5))]
    for x, z in pines:
        size = rng.uniform(0.9, 1.2)
        if free(x, z, 4.5, road=5.0):
            placed.append(("pine", x, z, size))

    # The summit: the great tree, and rock breaking through beside it.
    placed.append(("great", landscape.GREAT_TREE[0], landscape.GREAT_TREE[1], 1.0))
    for x, z, size in landscape.TOR:
        placed.append(("rock", x, z, size))

    # The olive grove: rows along the sunlit slope, parallel to the crest above it, with trees missing.
    rng = numbers(720)
    (ax, az, _), (bx, bz, _) = landscape.DOWN_CREST[1], landscape.DOWN_CREST[2]
    length = math.hypot(bx - ax, bz - az)
    ux, uz = (bx - ax) / length, (bz - az) / length
    for row, off in enumerate((20.0, 27.0, 34.0, 41.0, 48.0)):
        for step in range(-8, 12):
            along = step * 7.0 + (3.5 if row % 2 else 0.0) + rng.uniform(-0.8, 0.8)
            x = ax + ux * along + landscape.TOWARDS_SUN[0] * off
            z = az + uz * along + landscape.TOWARDS_SUN[1] * off
            missing, size = rng.random() < 0.16, rng.uniform(0.9, 1.15)
            if not missing and _at(landscape.inside, x, z, landscape.OLIVES) and free(x, z, 5.0):
                placed.append(("olive", x, z, size))

    # The lagoon: reeds in drifts along its inland shore, three palms on the bank by the road.
    rng = numbers(730)
    shore = landscape.lagoon_outline(120)
    (mx, mz), (lx, lz) = landscape.LAGOON_MIDDLE, landscape.LAGOON_ALONG
    for index, (x, z) in enumerate(shore):
        towards_road = (x - mx) * lz - (z - mz) * lx
        drift = math.sin(index * 0.33) + 0.35 * math.sin(index * 0.11 + 1.0)
        nudge, size = rng.uniform(-1.2, 0.6), rng.uniform(0.85, 1.2)
        if towards_road < 2.0 and drift > 0.15:
            placed.append(("reeds", x + (mx - x) / 20.0 * nudge, z + (mz - z) / 20.0 * nudge, size))
    for along, size in ((-8.0, 1.15), (-3.5, 1.3), (9.5, 1.2)):
        placed.append(("palm", mx + lx * along + lz * (landscape.LAGOON_HALF_WIDTH + 4.0), mz + lz * along - lx * (landscape.LAGOON_HALF_WIDTH + 4.0), size))

    # Scrub where the wood gives way to open ground, and along the crest by the tor.
    rng = numbers(740)
    edge = landscape.WOOD + landscape.WOOD[:1]
    spots = [(15.0 + k * 2.6, 4.0 - k * 1.1) for k in range(-2, 3)]
    for (ax, az), (bx, bz) in zip(edge, edge[1:]):
        for share in (0.25, 0.7):
            spots.append((ax + (bx - ax) * share + rng.uniform(-2.5, 2.5), az + (bz - az) * share + rng.uniform(-2.5, 2.5)))
    for x, z in spots:
        size = rng.uniform(0.6, 1.15)
        if free(x, z, 2.2, road=5.0):
            placed.append(("scrub", x, z, size))


def planted(kind, x, z, size):
    """One piece of scenery standing at (x, z). Its shape and turn come from where it stands, so a piece never
    changes when another comes or goes."""
    rng = np.random.default_rng([20261127, int(abs(x) * 100) * 100003 + int(abs(z) * 100)])
    piece = MAKERS[kind](rng, size)
    turn = rng.uniform(0, math.tau)
    return {"kind": kind, "x": float(x), "z": float(z), "turn": float(turn), "piece": piece}
