# ABOUTME: The Awards stop of /play: a small columned hall on a stepped platform, the kind of building prizes are kept in.
# ABOUTME: Out front stand a gold cup on a pedestal and a winners' podium, so the stop says what it is without a word.
#
# Space: x to the right, y up, z towards the road, metres, seen from the road looking at the front door.
# The one accent colour is gold.

import math

from stop_kit import BELOW, HEDGE, LAMP_LIGHT, WINDOW_LIGHT, Stop, flat_roof, on_wall, window

PLATFORM = 0.9        # the height of the platform the hall stands on
HALL = {"x0": -6.5, "x1": 6.5, "z0": -5.5, "z1": 0.5, "top": 6.1}
COLUMNS_Z = 2.4
# The court of honour: half a circle whose straight side lies along the platform's front edge.
COURT_Z = 3.0
COURT_RADIUS = 11.0
WAY_IN = 3.5          # half the width of the way in from the road


def build():
    stop = Stop("awards")
    stop.colour("wall", "#e6c27c")
    stop.colour("stone", "#bdb3a0")
    stop.colour("trim", "#f7ecd2")
    stop.colour("roof", "#4a4f5a")
    stop.colour("metal", "#26262c")
    stop.colour("gold", "#e0aa2a")
    stop.colour("bronze", "#8a6427")
    stop.colour("silver", "#c9ccd2")
    stop.colour("laurel", HEDGE)
    # The ground: a pale court, dark granite for its border and the walk of fame, and the earth of the beds.
    stop.colour("court", "#cfc6b4")
    stop.colour("bed", "#56412e")
    stop.colour("granite", "#4a4f5a")
    stop.colour("glow_window", WINDOW_LIGHT[0], glow=WINDOW_LIGHT[1])
    stop.colour("glow_lamp", LAMP_LIGHT[0], glow=LAMP_LIGHT[1])

    platform(stop)
    hall(stop)
    portico(stop)
    # Both stand to the sides of the court, clear of where a car pulls in.
    cup(stop, -8.4, 6.0)
    podium(stop, 7.6, 5.6)

    grounds(stop)
    return stop


def platform(stop):
    # The platform, a flight of five steps across its whole front, and a lamp on a block at each end of the steps.
    stop.box("stone", (0, (PLATFORM + BELOW) / 2, -1.5), (16.0, PLATFORM - BELOW, 9.0), solid=True)
    stop.box("trim", (0, PLATFORM - 0.04, -1.5), (16.2, 0.08, 9.2))
    for index in range(5):
        height = PLATFORM * (4 - index) / 5 + PLATFORM / 5
        stop.box("stone", (0, (height + BELOW) / 2, 3.0 + 0.15 + index * 0.3), (12.4, height - BELOW, 0.3))
    stop.solid((0, 0.3, 3.75), (12.4, 0.6, 1.5))
    for side in (-1, 1):
        x = side * 6.9
        stop.box("stone", (x, (1.5 + BELOW) / 2, 3.7), (1.2, 1.5 - BELOW, 1.5), solid=True)
        stop.box("trim", (x, 1.54, 3.7), (1.32, 0.08, 1.62))
        stop.frustum("metal", (x, 1.58, 3.7), (x, 2.3, 3.7), 0.06, sides=6)
        stop.box("glow_lamp", (x, 2.48, 3.7), (0.34, 0.36, 0.34))
        stop.box("metal", (x, 2.69, 3.7), (0.42, 0.06, 0.42))


def hall(stop):
    x0, x1, z0, z1, top = (HALL[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_z, width, depth = (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("wall", (0, (top + PLATFORM) / 2, centre_z), (width, top - PLATFORM, depth))
    stop.solid((0, top / 2, centre_z), (width + 0.2, top, depth + 0.2))
    stop.box("stone", (0, PLATFORM + 0.3, centre_z), (width + 0.16, 0.6, depth + 0.16))
    stop.box("trim", (0, top - 0.35, centre_z), (width + 0.3, 0.3, depth + 0.3))
    stop.box("stone", (0, top - 0.12, centre_z), (width + 0.5, 0.16, depth + 0.5))
    flat_roof(stop, x0, x1, z0, z1, top)
    # A long skylight on the roof, lit from the gallery below.
    stop.box("stone", (0, top + 0.35, centre_z), (5.2, 0.5, 2.4))
    stop.box("glow_window", (0, top + 0.95, centre_z), (4.8, 0.7, 2.0))
    stop.box("roof", (0, top + 1.36, centre_z), (5.3, 0.12, 2.5))
    for x in (-1.6, 0.0, 1.6):
        stop.box("metal", (x, top + 0.95, centre_z), (0.07, 0.72, 2.04))

    front, back = ("front", z1), ("back", z0)
    # The bronze double door, with a lit fanlight, between two tall windows.
    stop.box("metal", on_wall(front, 0, PLATFORM + 1.9, 0.02), (2.6, 3.8, 0.05))
    for side in (-1, 1):
        stop.box("bronze", on_wall(front, side * 0.6, PLATFORM + 1.55, 0.06), (1.14, 3.1, 0.07))
        for up in (0.85, 1.75, 2.65):
            stop.box("gold", on_wall(front, side * 0.6, PLATFORM + up, 0.1), (0.72, 0.5, 0.03))
        stop.box("trim", on_wall(front, side * 1.4, PLATFORM + 1.95, 0.06), (0.2, 3.9, 0.14))
    stop.box("glow_window", on_wall(front, 0, PLATFORM + 3.42, 0.06), (2.3, 0.5, 0.04))
    stop.box("trim", on_wall(front, 0, PLATFORM + 3.95, 0.07), (3.2, 0.24, 0.16))
    for along in (-4.5, 4.5):
        window(stop, front, along, PLATFORM + 1.1, 0.9, 2.7, lintel="stone")
    for wall in (("left", x0), ("right", x1)):
        for along in (-4.0, -2.5, -1.0):
            window(stop, wall, along, PLATFORM + 1.1, 0.9, 2.7, lintel="stone")
        # Flat pilasters between the windows carry the cornice down the side.
        for along in (-4.75, -3.25, -1.75, -0.25):
            stop.box("trim", on_wall(wall, along, (top + PLATFORM) / 2 - 0.2, 0.05), (0.1, top - PLATFORM - 0.5, 0.34))
    # The pilasters go on round the back, between its two windows and either side of its door.
    for along in (-5.2, -2.0, 1.4, 5.2):
        stop.box("trim", on_wall(back, along, (top + PLATFORM) / 2 - 0.2, 0.05), (0.34, top - PLATFORM - 0.5, 0.1))
    # The back: a plain service door up three steps, two high windows, a rainwater pipe.
    stop.box("metal", on_wall(back, 3.6, PLATFORM + 1.15, 0.03), (1.2, 2.3, 0.06))
    stop.box("bronze", on_wall(back, 3.6, PLATFORM + 1.1, 0.07), (1.0, 2.1, 0.04))
    stop.box("glow_lamp", on_wall(back, 3.6, PLATFORM + 2.6, 0.12), (0.3, 0.12, 0.16))
    for along in (-3.4, -0.6):
        window(stop, back, along, PLATFORM + 2.4, 1.2, 1.2, lintel="stone")
    stop.frustum("metal", (x0 + 0.4, 0.0, z0 - 0.1), (x0 + 0.4, top - 0.3, z0 - 0.1), 0.06, sides=6)
    for index, height in enumerate((PLATFORM * 2 / 3, PLATFORM / 3)):
        stop.box("stone", (3.6, (height + BELOW) / 2, -6.0 - 0.17 - index * 0.34), (1.8, height - BELOW, 0.34))


def portico(stop):
    """Four round columns carrying a beam and a low triangular gable, with a gold medal in the gable."""
    front_z = HALL["z1"]
    for x in (-4.5, -1.5, 1.5, 4.5):
        stop.box("stone", (x, PLATFORM + 0.12, COLUMNS_Z), (0.86, 0.24, 0.86))
        stop.frustum("trim", (x, PLATFORM + 0.24, COLUMNS_Z), (x, 5.0, COLUMNS_Z), 0.34, 0.29, sides=12)
        stop.box("stone", (x, 5.12, COLUMNS_Z), (0.84, 0.24, 0.84))
    stop.solid((0, 3.0, COLUMNS_Z), (9.9, 6.0, 0.9))
    stop.box("trim", (0, 5.55, (front_z + COLUMNS_Z + 0.5) / 2), (10.6, 0.62, COLUMNS_Z + 0.5 - front_z))
    stop.box("stone", (0, 5.93, (front_z + COLUMNS_Z + 0.6) / 2), (11.0, 0.14, COLUMNS_Z + 0.7 - front_z))
    stop.prism("wall", [(-5.5, 6.0), (5.5, 6.0), (0.0, 7.75)], front_z, COLUMNS_Z + 0.45)
    for side in (-1, 1):
        angle = math.atan2(1.75, 5.5)
        stop.box("trim", (side * 2.78, 6.98, (front_z + COLUMNS_Z + 0.55) / 2), (6.0, 0.16, COLUMNS_Z + 0.75 - front_z), roll=-side * angle)
    medal = (0.0, 6.6, COLUMNS_Z + 0.45)
    stop.frustum("gold", medal, (medal[0], medal[1], medal[2] + 0.07), 0.46, sides=16)
    stop.frustum("bronze", (medal[0], medal[1], medal[2] + 0.07), (medal[0], medal[1], medal[2] + 0.1), 0.3, sides=16)


def cup(stop, x, z):
    """A gold cup the height of the hall's door, on a stone pedestal, lit from its foot."""
    k = 1.9
    stop.box("stone", (x, (1.3 + BELOW) / 2, z), (2.2, 1.3 - BELOW, 2.2), solid=True)
    stop.box("trim", (x, 1.34, z), (2.36, 0.08, 2.36))
    stop.box("bronze", (x, 0.8, z + 1.11), (1.1, 0.4, 0.03))
    for side in (-1, 1):
        stop.box("glow_lamp", (x + side * 0.85, 1.42, z + 0.85), (0.22, 0.1, 0.22))
    base = 1.38
    stop.frustum("gold", (x, base, z), (x, base + 0.16 * k, z), 0.5 * k, 0.36 * k, sides=14)
    stop.frustum("gold", (x, base + 0.16 * k, z), (x, base + 0.62 * k, z), 0.12 * k, sides=10)
    stop.frustum("gold", (x, base + 0.62 * k, z), (x, base + 0.74 * k, z), 0.24 * k, sides=12)
    stop.frustum("gold", (x, base + 0.74 * k, z), (x, base + 1.7 * k, z), 0.26 * k, 0.74 * k, sides=16)
    stop.frustum("gold", (x, base + 1.7 * k, z), (x, base + 1.78 * k, z), 0.8 * k, sides=16)
    for side in (-1, 1):
        points = [(x + side * 0.5 * k, base + 1.05 * k, z), (x + side * 1.0 * k, base + 1.2 * k, z), (x + side * 1.08 * k, base + 1.52 * k, z), (x + side * 0.76 * k, base + 1.66 * k, z)]
        for start, end in zip(points, points[1:]):
            stop.beam("gold", start, end, 0.09 * k)


def podium(stop, x, z):
    """The three steps winners stand on: the middle one highest and topped in gold, then silver, then bronze."""
    for offset, height, medal in ((0.0, 1.05, "gold"), (-1.25, 0.72, "silver"), (1.25, 0.48, "bronze")):
        stop.box("stone", (x + offset, (height + BELOW) / 2, z), (1.25, height - BELOW, 1.15))
        stop.box(medal, (x + offset, height + 0.03, z), (1.29, 0.1, 1.19))
    stop.solid((x, 0.5, z), (3.75, 1.0, 1.15))


def grounds(stop):
    """What a hall of fame has round it: a half-round court of honour at the foot of the steps, a walk of fame up
    its middle from the road to the doors, laurel round the court and at the foot of the platform, and a path from
    the back door round to the court."""
    # The court, and the way in from the road, which starts inside the court so the two meet with no seam.
    stop.patch("court", around_court(COURT_RADIUS, -90, 90, 12))
    stop.apron("court", -WAY_IN, WAY_IN, 12.0)
    # The service door's path runs back from its steps and round the right side to the court.
    stop.path("court", [(3.6, -6.4), (3.6, -8.3), (10.3, -8.3), (10.3, 2.9)], 1.2)

    # Beds of earth: a crescent round the court, open where the walk comes in, and beds at the foot of the
    # platform. The left bed turns the back corner; on the right the service path takes the corner.
    wreath = COURT_RADIUS + 1.2
    stop.drives_like("bed", "dirt")
    for side in (-1, 1):
        stop.path("bed", around_court(wreath, side * 26, side * 90, 5), 1.8)
    stop.patch("bed", [(-8.0, 2.75), (-9.7, 2.75), (-9.7, -7.6), (3.0, -7.6), (3.0, -6.0), (-8.0, -6.0)])
    stop.patch("bed", [(8.0, 2.75), (9.7, 2.75), (9.7, -5.2), (8.0, -5.2)])
    stop.patch("bed", [(4.2, -6.0), (7.4, -6.0), (7.4, -7.6), (4.2, -7.6)])

    # Dark granite: a border where the court meets the lawn, carried down both sides of the way in, a kerb where
    # the way in meets the road, and the walk of fame from under the bottom step to the road, with gold stars in it.
    rim = COURT_RADIUS + 0.2
    edge_x = WAY_IN + 0.25    # the middle of the granite edge down each side of the way in
    rim_end = math.degrees(math.asin(edge_x / rim))
    for side in (-1, 1):
        stop.path("granite", [(side * 8.0, COURT_Z), (side * (rim + 0.3), COURT_Z)], 0.6)
        stop.path("granite", around_court(rim, side * 90, side * rim_end, 6), 0.6)
        stop.apron("granite", side * WAY_IN, side * (WAY_IN + 0.5), COURT_Z + math.sqrt(rim ** 2 - edge_x ** 2) - 0.3)
    stop.apron("granite", -WAY_IN - 0.5, WAY_IN + 0.5, 12.0, edge=0.45)
    stop.apron("granite", -1.2, 1.2, 4.3)
    for z in (5.8, 7.9, 10.0, 12.1, 14.2):
        star(stop, 0.0, z)

    # Clipped laurel, the leaf winners were crowned with: a wreath of it round the court, and smaller balls at the
    # foot of the platform. A shrub is not solid; the car drives through it.
    for start, end, sizes in ((-30, -85, (0.74, 0.8, 0.76, 0.8, 0.78, 0.72)), (32, 87, (0.76, 0.72, 0.8, 0.78, 0.8, 0.74))):
        for (x, z), radius in zip(around_court(wreath, start, end, 5), sizes):
            stop.bush("laurel", (x, z), radius, radius * 1.6)
    for x, z, radius in ((-8.85, 1.7, 0.62), (-8.85, -1.1, 0.66), (-8.85, -3.9, 0.6), (-8.85, -6.8, 0.7), (-5.4, -6.8, 0.62),
                         (-1.95, -6.8, 0.66), (1.5, -6.8, 0.6), (8.85, 1.6, 0.64), (8.85, -1.3, 0.6), (8.85, -4.2, 0.62),
                         (5.1, -6.8, 0.6), (6.6, -6.8, 0.62)):
        stop.bush("laurel", (x, z), radius, radius * 1.55)

    # Mown lawn round all of it, stepping in towards the road with the court's curve. The island's trees stand beyond.
    stop.keep_clear(-10.4, 11.4, -9.4, COURT_Z)
    stop.keep_clear(-13.4, 13.4, COURT_Z, 9.0)
    stop.keep_clear(-11.0, 11.0, 9.0, 13.5)
    stop.keep_clear(-7.0, 7.0, 13.5, 15.8)


def around_court(radius, start, end, pieces):
    """Points on a circle about the middle of the court's straight side, from one angle to another in degrees:
    nought points at the road and a positive angle swings to the right."""
    return [(radius * math.sin(math.radians(angle)), COURT_Z + radius * math.cos(math.radians(angle)))
            for angle in (start + (end - start) * index / pieces for index in range(pieces + 1))]


def star(stop, x, z, reach=0.6):
    """A five-pointed star of the stop's gold set in the walk, one point towards the door."""
    stop.patch("gold", [(x + radius * math.sin(math.pi * index / 5), z - radius * math.cos(math.pi * index / 5))
                        for index, radius in enumerate([reach, reach * 0.4] * 5)])
