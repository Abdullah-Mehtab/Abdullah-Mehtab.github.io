# ABOUTME: The land inside the /play island's loop: a low down through the middle, knolls between the stops, a shallow
# ABOUTME: lagoon at sea level, a worn path across, and where the wood, the olive grove and the reeds grow.
#
# One home for these shapes: build_island.py reads them to shape and paint the terrain, scenery.py to plant on it.
# Every position is the island's own, x and z on the ground, metres. Every function takes arrays of x and z.
#
# Why each is where it is (section 27 of docs/play/PLAN.md has the full account):
# - The down's crest runs along the free land's long axis, across the evening sun, so one flank is lit as a whole
#   and the other lies in shade under a wood. Its slopes stay under 11 degrees, which the car climbs at grass speed.
# - No camera on the loop ever sees within about 80 m of the middle, so the knolls stand where a driver looks:
#   26 to 30 m inside the loop, between stops, each crowned with pines.
# - The lagoon lies in the lowest ground by the east road, the loop's longest stretch with nothing on its inside,
#   0.5 m deep so a car wades it, and away from the line the automated check walks to find the sea.

import math

import numpy as np

# The sun as seen from the island, flattened onto the ground (EveningLight.js sunDirection without its height).
TOWARDS_SUN = np.array([-184.0, -158.0]) / math.hypot(184.0, 158.0)

# The down: its crest as (x, z, height of the crest there), and how far its flanks reach on the side towards the
# sun and the side away from it. A flank falls as a smoothstep, steepest halfway down at 1.5 x height / reach.
DOWN_CREST = [(54.0, -52.0, 0.0), (38.0, -24.0, 4.0), (20.0, 4.0, 6.4), (4.0, 26.0, 4.4), (-16.0, 46.0, 5.0),
              (-29.0, 59.0, 2.4), (-40.0, 70.0, 0.0)]
DOWN_REACH_SUNLIT = 62.0
DOWN_REACH_SHADED = 54.0

# Knolls: middle (x, z), height, how far they reach along the road and across it, and the road's direction there.
KNOLLS = [
    ((24.7, -76.1), 3.0, 30.0, 27.0, (0.984, 0.176)),     # between the start and Career
    ((24.6, 80.3), 3.0, 30.0, 27.0, (-0.908, 0.419)),     # between the Circuit and Awards
    ((-40.8, 75.6), 3.2, 28.0, 27.0, (-0.722, -0.692)),   # between Awards and the university
]

# The lagoon: its middle, its long axis (along the east road), its half length and half width at the waterline,
# and how its shore wanders so it is no ellipse. The bank rises from the waterline to the level land over
# LAGOON_BANK metres; under water the floor falls to LAGOON_DEPTH over LAGOON_SHELF metres and stays flat.
LAGOON_MIDDLE = (79.0, 29.0)
LAGOON_ALONG = (-0.176, 0.984)
LAGOON_HALF_LENGTH = 18.5
LAGOON_HALF_WIDTH = 9.5
LAGOON_BANK = 5.0
LAGOON_SHELF = 4.0
LAGOON_DEPTH = 0.5

# The path: from the boulevard's inner verge over the down's saddle, down through the wood and past the lagoon's
# south end to the east road's inner verge. It is worn ground painted into the terrain, not a road.
PATH = [(-30.5, -57.5), (-14.0, -20.0), (-4.0, 6.0), (4.0, 26.0), (22.0, 36.0), (44.0, 32.0), (60.0, 18.0),
        (80.0, 3.0), (110.5, -8.0)]
PATH_HALF_WIDTH = 1.5

# Where the wood stands: the down's shaded flank, down towards the lagoon.
WOOD = [(45.0, -30.0), (62.0, -22.0), (74.0, -10.0), (66.0, 2.0), (60.0, 14.0), (57.0, 26.0), (48.0, 36.0),
        (34.0, 44.0), (16.0, 46.0), (2.0, 40.0), (10.0, 30.0), (24.0, 14.0), (34.0, -6.0)]
# Where the olive grove is planted: the down's sunlit lower slope, near the boulevard.
OLIVES = [(-11.0, -22.0), (12.0, -9.0), (34.0, -47.0), (11.0, -60.0)]
# The summit: the island's one great tree, and the rock breaking through beside it on the sunlit side.
GREAT_TREE = (18.0, 7.0)
TOR = [(15.0, 0.5, 2.4), (17.2, -1.0, 1.8), (13.4, -1.6, 1.5), (16.0, 2.6, 1.3), (12.6, 1.4, 1.0)]


def smoothstep(low, high, value):
    t = np.clip((value - low) / (high - low), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _segments(points, x, z):
    """For every segment of a line of points: how far each (x, z) is from it, and how far along it."""
    for (ax, az), (bx, bz) in zip(points, points[1:]):
        dx, dz = bx - ax, bz - az
        share = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0.0, 1.0)
        yield np.hypot(x - (ax + dx * share), z - (az + dz * share)), share, (ax + dx * share, az + dz * share)


def down(x, z):
    """The down's height above the level land."""
    best = np.full(np.shape(x), np.inf)
    crest = np.zeros(np.shape(x))
    sunlit = np.zeros(np.shape(x), dtype=bool)
    for (gap, share, (cx, cz)), (_, _, ha), (_, _, hb) in zip(_segments([p[:2] for p in DOWN_CREST], x, z), DOWN_CREST, DOWN_CREST[1:]):
        closer = gap < best
        best = np.where(closer, gap, best)
        crest = np.where(closer, ha + (hb - ha) * smoothstep(0.0, 1.0, share), crest)
        sunlit = np.where(closer, (x - cx) * TOWARDS_SUN[0] + (z - cz) * TOWARDS_SUN[1] > 0, sunlit)
    reach = np.where(sunlit, DOWN_REACH_SUNLIT, DOWN_REACH_SHADED)
    return crest * (1.0 - smoothstep(0.0, 1.0, best / reach))


def knolls(x, z):
    """The knolls' height above the level land."""
    height = np.zeros(np.shape(x))
    for (mx, mz), rise, along, across, (ux, uz) in KNOLLS:
        u = (x - mx) * ux + (z - mz) * uz
        v = -(x - mx) * uz + (z - mz) * ux
        height = np.maximum(height, rise * (1.0 - smoothstep(0.0, 1.0, np.hypot(u / along, v / across))))
    return height


def relief(x, z):
    """Everything the land inside the loop adds to the level island, before it is held off roads and plots."""
    return np.maximum(down(x, z), knolls(x, z))


def lagoon_outline(count=96):
    """The lagoon's waterline as (x, z) points in order."""
    (mx, mz), (ax, az) = LAGOON_MIDDLE, LAGOON_ALONG
    points = []
    for index in range(count):
        angle = index / count * math.tau
        wander = 1.0 + 0.09 * math.sin(2 * angle + 0.7) + 0.05 * math.sin(3 * angle + 1.9) + 0.03 * math.sin(5 * angle + 0.4)
        u = math.cos(angle) * LAGOON_HALF_LENGTH * wander
        v = math.sin(angle) * LAGOON_HALF_WIDTH * wander
        points.append((mx + u * ax - v * az, mz + u * az + v * ax))
    return points


def signed_distance(x, z, outline):
    """How far each (x, z) is from an outline: negative inside, positive outside."""
    inside = np.zeros(np.shape(x), dtype=bool)
    best = np.full(np.shape(x), np.inf)
    count = len(outline)
    for index in range(count):
        (ax, az), (bx, bz) = outline[index], outline[(index + 1) % count]
        if (az > z).any() or (bz > z).any():
            crosses = ((az > z) != (bz > z)) & (x < (bx - ax) * (z - az) / ((bz - az) if bz != az else 1e-12) + ax)
            inside ^= crosses
        dx, dz = bx - ax, bz - az
        share = np.clip(((x - ax) * dx + (z - az) * dz) / max(1e-12, dx * dx + dz * dz), 0.0, 1.0)
        best = np.minimum(best, np.hypot(x - (ax + dx * share), z - (az + dz * share)))
    return np.where(inside, -best, best)


def lagoon_gap(x, z):
    """How far each (x, z) is from the lagoon's waterline: negative in the water."""
    return signed_distance(x, z, lagoon_outline())


def lagoon_ground(gap, water_y):
    """The height of the ground the lagoon carves, from its gap: the bank, the shelf, the flat floor. Far from the
    lagoon it is higher than any land, so taking the lower of the two leaves the land as it was."""
    bank = water_y * (1.0 - smoothstep(0.0, LAGOON_BANK, gap))
    shelf = water_y - LAGOON_DEPTH * smoothstep(0.0, LAGOON_SHELF, -gap)
    return np.where(gap >= 0.0, np.where(gap > LAGOON_BANK, 1e6, bank), shelf)


def path_gap(x, z):
    """How far each (x, z) is from the middle of the path."""
    best = np.full(np.shape(x), np.inf)
    for gap, _, _ in _segments(PATH, np.asarray(x, dtype=float), np.asarray(z, dtype=float)):
        best = np.minimum(best, gap)
    return best


def inside(x, z, outline):
    """True for each (x, z) inside an outline."""
    return signed_distance(np.asarray(x, dtype=float), np.asarray(z, dtype=float), outline) < 0.0
