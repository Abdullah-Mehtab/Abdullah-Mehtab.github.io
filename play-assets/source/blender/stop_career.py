# ABOUTME: The Career stop of /play: a three-storey software office in the evening, most rooms dark but for pairs of screens.
# ABOUTME: Walls of glass in a teal frame, a lit lobby under a canopy, a stair tower, roof plant, a fire stair, a car park.
#
# Space: x to the right, y up, z towards the road, metres, seen from the road looking at the front door.
# The one accent colour is teal.

import math

from stop_kit import BELOW, HEDGE, KERB, LAMP_LIGHT, WINDOW_LIGHT, Stop, flat, flat_roof, on_wall

BLOCK = {"x0": -7.5, "x1": 7.5, "z0": -6.0, "z1": 1.0, "top": 10.2}
TOWER = {"x0": -7.5, "x1": -3.9, "z0": -9.2, "z1": -6.0, "top": 12.4}
STOREY = 3.2
BAY = 1.5
# The car park: the left and right edges of the drive, 6.5 m apart, and the four bays off its right side, each 2.5 m
# wide and 4.8 m deep, from just short of the building to 13 m out.
DRIVE = (2.8, 9.3)
PARKING = {"x1": 14.1, "z0": 3.0, "z1": 13.0, "width": 2.5}
KERB_WIDTH = 0.24


def build():
    stop = Stop("career")
    stop.colour("wall", "#dfe2e4")
    stop.colour("panel", "#3d4552")
    stop.colour("stone", "#aeb2b6")
    stop.colour("trim", "#f2f3f3")
    stop.colour("roof", "#474c55")
    stop.colour("metal", "#25272e")
    stop.colour("glass", "#2b3d50")
    stop.colour("teal", "#1c9c98")
    stop.colour("asphalt", "#55575f")
    stop.colour("lawn", "#5f8a44")
    stop.colour("bed", "#4a3a2d")
    stop.colour("shrub", "#44794b")
    stop.colour("grasses", "#8d9a64")
    stop.colour("timber", "#8a6a4a")
    stop.colour("hedge", HEDGE)
    stop.colour("kerb", KERB)
    stop.colour("glow_window", WINDOW_LIGHT[0], glow=WINDOW_LIGHT[1])
    stop.colour("glow_lamp", LAMP_LIGHT[0], glow=LAMP_LIGHT[1])
    stop.colour("glow_screen", "#3fe6d6", glow=1.9)

    block(stop)
    tower(stop)
    lobby(stop)
    roof_plant(stop)
    fire_stair(stop)
    grounds(stop)
    return stop


def glass_band(stop, wall, start, bays, middle, lit, screens=(), height=1.7):
    """A band of dark glass across some bays of a wall, with a post between every two bays. The room behind a bay
    in lit has its lamps on. A bay in screens is dark but for two monitors someone is still working at."""
    length = bays * BAY
    stop.box("glass", on_wall(wall, start + length / 2, middle, 0.02), flat(wall, length, height, 0.05))
    for bay in range(bays):
        along = start + (bay + 0.5) * BAY
        if bay in lit:
            stop.box("glow_window", on_wall(wall, along, middle, 0.055), flat(wall, BAY - 0.12, height - 0.14, 0.02))
        elif bay in screens:
            for offset in (-0.34, 0.34):
                stop.box("glow_screen", on_wall(wall, along + offset, middle - height / 2 + 0.75, 0.055), flat(wall, 0.5, 0.32, 0.02))
    for post in range(bays + 1):
        stop.box("metal", on_wall(wall, start + post * BAY, middle, 0.06), flat(wall, 0.07, height, 0.05))
    for up in (middle - height / 2 - 0.04, middle + height / 2 + 0.04):
        stop.box("trim", on_wall(wall, start + length / 2, up, 0.07), flat(wall, length + 0.2, 0.08, 0.1))


def block(stop):
    x0, x1, z0, z1, top = (BLOCK[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("wall", (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth), solid=True)
    stop.box("stone", (centre_x, (0.3 + BELOW) / 2, centre_z), (width + 0.4, 0.3 - BELOW, depth + 0.4))
    # The ground floor is clad dark, so the two office floors above read as one pale slab.
    stop.box("panel", (centre_x, 0.3 + (STOREY - 0.3) / 2, centre_z), (width + 0.06, STOREY - 0.3, depth + 0.06))
    stop.box("trim", (centre_x, STOREY + 0.06, centre_z), (width + 0.2, 0.12, depth + 0.2))
    flat_roof(stop, x0, x1, z0, z1, top, height=0.5)

    front, back, left, right = ("front", z1), ("back", z0), ("left", x0), ("right", x1)
    # The front is nearly all glass. It is evening: a few rooms are lit, and most are dark but for screens.
    glass_band(stop, front, -6.75, 9, STOREY + 1.75, lit={0, 5}, screens={1, 2, 3, 6, 7, 8}, height=2.5)
    glass_band(stop, front, -6.75, 9, STOREY * 2 + 1.75, lit={3, 8}, screens={0, 1, 4, 5, 6}, height=2.5)
    glass_band(stop, right, -5.5, 4, STOREY + 1.75, lit={1}, screens={0, 2, 3})
    glass_band(stop, right, -5.5, 4, STOREY * 2 + 1.75, lit={3}, screens={0, 1})
    glass_band(stop, left, -4.5, 3, STOREY + 1.75, lit={2}, screens={0})
    glass_band(stop, left, -4.5, 3, STOREY * 2 + 1.75, lit={0}, screens={1, 2})
    glass_band(stop, back, -3.0, 6, STOREY + 1.75, lit={1}, screens={2, 4, 5})
    glass_band(stop, back, -3.0, 6, STOREY * 2 + 1.75, lit={2}, screens={0, 3, 4})
    glass_band(stop, right, -5.5, 2, 1.75, lit={0})
    # A teal frame stands proud of the last three bays of the front, both floors.
    low, high = STOREY + 0.3, top - 0.25
    for x in (2.2, 6.8):
        stop.box("teal", (x, (low + high) / 2, z1 + 0.4), (0.16, high - low, 0.8))
    for up in (low, high):
        stop.box("teal", (4.5, up, z1 + 0.4), (4.76, 0.16, 0.8))
    # The back door, with a lamp over it.
    stop.box("metal", on_wall(back, 5.4, 1.35, 0.03), (1.2, 2.3, 0.06))
    stop.box("panel", on_wall(back, 5.4, 1.3, 0.07), (1.0, 2.1, 0.04))
    stop.box("glow_lamp", on_wall(back, 5.4, 2.7, 0.12), (0.34, 0.12, 0.16))


def tower(stop):
    """The stair and lift tower, taller than the offices and nearly blind. A slot of glass runs up its side, lit all
    night as a stair is, and on each floor a flight of steps climbs across it to a landing, so it reads as the stair."""
    x0, x1, z0, z1, top = (TOWER[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("panel", (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth), solid=True)
    stop.box("trim", (centre_x, top + 0.05, centre_z), (width + 0.16, 0.1, depth + 0.16))
    stop.box("metal", (centre_x, top + 0.5, centre_z), (1.6, 0.8, 1.6))
    left = ("left", x0)
    slot, bottom, crown = 1.4, 0.4, top - 0.8
    stop.box("glass", on_wall(left, centre_z, (bottom + crown) / 2, 0.02), (0.05, crown - bottom, slot + 0.1))
    for floor in range(3):
        low, high = floor * STOREY + 0.45, (floor + 1) * STOREY - 0.15
        stop.box("glow_window", on_wall(left, centre_z, (low + high) / 2, 0.05), (0.02, high - low, slot - 0.1))
        # The flight climbs one way across the slot on this floor and back the other way on the next.
        ends = (centre_z + slot / 2 - 0.1, centre_z - slot / 2 + 0.1)
        start, end = ends if floor % 2 == 0 else ends[::-1]
        stop.beam("metal", (x0 - 0.09, low + 0.12, start), (x0 - 0.09, high - 0.12, end), 0.13)
        stop.box("metal", on_wall(left, centre_z, (floor + 1) * STOREY, 0.08), (0.06, 0.24, slot + 0.1))
    stop.box("teal", (centre_x, top - 0.9, z0 - 0.04), (width - 0.8, 0.5, 0.06))


def lobby(stop):
    z1 = BLOCK["z1"]
    front = ("front", z1)
    # Glass doors and a lit lobby behind them, under a thin canopy with a teal edge on two slim posts.
    stop.box("glass", on_wall(front, -1.5, 1.6, 0.03), (6.0, 2.6, 0.05))
    stop.box("glow_window", on_wall(front, -1.5, 1.6, 0.06), (5.8, 2.4, 0.02))
    for along in (-4.5, -3.0, -0.75, 0.0, 1.5):
        stop.box("metal", on_wall(front, along, 1.6, 0.08), (0.07, 2.6, 0.05))
    stop.box("metal", on_wall(front, -1.5, 2.4, 0.08), (6.0, 0.07, 0.05))
    for along in (-2.6, -1.15):
        stop.box("trim", on_wall(front, along, 1.35, 0.12), (0.05, 0.6, 0.05))
    stop.box("trim", (-1.5, 3.05, z1 + 1.5), (7.0, 0.16, 3.0))
    stop.box("teal", (-1.5, 3.05, z1 + 3.02), (7.04, 0.2, 0.06))
    for x in (-4.7, 1.7):
        stop.frustum("metal", (x, BELOW, z1 + 2.7), (x, 2.97, z1 + 2.7), 0.07, sides=8)
        stop.solid((x, 1.5, z1 + 2.7), (0.2, 3.0, 0.2))
    stop.box("stone", (-1.5, (0.14 + BELOW) / 2, z1 + 1.2), (6.6, 0.14 - BELOW, 2.4))
    # A planter each side of the doors.
    for x in (-5.4, 2.4):
        stop.box("stone", (x, (0.6 + BELOW) / 2, z1 + 0.55), (1.2, 0.6 - BELOW, 0.7), solid=True)
        stop.box("hedge", (x, 0.8, z1 + 0.55), (1.0, 0.42, 0.5))


def roof_plant(stop):
    top = BLOCK["top"]
    # Three cooling units in a row, a duct between them, and a small dish.
    for index in range(3):
        x = 1.0 + index * 1.9
        stop.box("stone", (x, top + 0.7, -3.6), (1.5, 1.1, 1.3))
        stop.frustum("metal", (x, top + 1.25, -3.6), (x, top + 1.3, -3.6), 0.5, sides=10)
    stop.box("metal", (2.9, top + 0.35, -4.6), (5.4, 0.3, 0.4))
    stop.frustum("metal", (-2.5, top + 0.12, -1.5), (-2.5, top + 1.1, -1.5), 0.06, sides=6)
    stop.frustum("trim", (-2.5, top + 1.1, -1.5), (-2.3, top + 1.34, -1.2), 0.12, 0.6, sides=12)


def fire_stair(stop):
    """An open steel stair down the back wall: a landing at each office floor and a straight flight between."""
    z0 = BLOCK["z0"]
    x_from, x_to = -1.6, 3.4
    outer = z0 - 1.3
    for floor in (1, 2):
        level = STOREY * floor + 0.1
        stop.box("metal", ((x_from + x_to) / 2, level, z0 - 0.65), (x_to - x_from + 1.2, 0.08, 1.3))
        stop.box("metal", on_wall(("back", z0), x_to + 0.3 if floor == 1 else x_from - 0.3, level + 1.1, 0.03), (0.9, 2.1, 0.06))
        for x in (x_from - 0.6, x_to + 0.6):
            stop.frustum("metal", (x, BELOW if floor == 1 else STOREY + 0.1, outer), (x, level + 1.1, outer), 0.04, sides=6)
        stop.beam("metal", (x_from - 0.6, level + 1.1, outer), (x_to + 0.6, level + 1.1, outer), 0.05)
    # Each flight is a pair of strings with treads between them, and a handrail.
    for lower, upper, start, end in ((0.0, STOREY + 0.1, x_to, x_from), (STOREY + 0.1, STOREY * 2 + 0.1, x_from, x_to)):
        for z in (z0 - 0.2, z0 - 1.1):
            stop.beam("metal", (start, lower, z), (end, upper, z), 0.09)
        stop.beam("metal", (start, lower + 1.0, outer), (end, upper + 1.0, outer), 0.05)
        for step in range(1, 10):
            share = step / 10
            stop.box("metal", (start + (end - start) * share, lower + (upper - lower) * share, z0 - 0.65), (0.3, 0.04, 0.9))
    stop.solid(((x_from + x_to) / 2, 3.4, z0 - 0.65), (x_to - x_from + 1.4, 6.8, 1.3))


def bike_rack(stop, x, z):
    for index in range(4):
        at = x + index * 0.7
        stop.beam("metal", (at, BELOW, z - 0.35), (at, 0.8, z - 0.35), 0.05)
        stop.beam("metal", (at, BELOW, z + 0.35), (at, 0.8, z + 0.35), 0.05)
        stop.beam("metal", (at, 0.8, z - 0.35), (at, 0.8, z + 0.35), 0.05)
    stop.solid((x + 1.05, 0.4, z), (2.4, 0.8, 0.8))


def grounds(stop):
    """The plot, laid out the way a small business park lays out an office. A mown lawn runs from behind the tower to
    the road. One drive comes in, its kerbs turning out into the road, and runs straight up to the building with four
    marked bays off its right side and a charging post at the two nearest the door. A walk comes in from the road
    apart from the drive and bends to a paved forecourt at the doors, which reaches left to take the bike stands.
    Shrubs and grasses grow in bark beds along three walls and beside the drive. At the back a service path runs from
    the foot of the fire stair, past the back door and the bin store, round to the car park."""
    # The lawn is laid first, so every other ground is drawn over it, and only ever as an apron. Stops.groundAt gives
    # the surface of the first ground it finds under a point, and a colour laid only by apron is made after every
    # colour laid by patch or path, so the asphalt, paving and beds are found before the lawn beneath them. Laid as a
    # patch or path, the lawn could make the car park drive like dirt.
    stop.apron("lawn", -15.0, 19.0, -9.8)
    stop.drives_like("lawn", "dirt")
    car_park(stop)
    entrance(stop)
    beds(stop)
    service_path(stop)
    bike_rack(stop, -10.0, 2.4)
    picnic_table(stop, -12.0, 9.6, 0.5)
    # Trees stand only at the corners, clear of every line from the road at 32 m to the glass: a small one on the
    # corner of the front lawn, a slim one at the road end of the bays, and a broad one screening the bin store.
    stop.tree("round", -14.2, 11.8, 0.85)
    stop.tree("tall", 15.6, 11.4, 1.05)
    stop.tree("round", 14.5, -7.5, 1.2)


def arc(centre, radius, start, end, steps=4):
    """Points along a circle round (x, z), from one angle to another in degrees: 0 points along x, 90 along z."""
    cx, cz = centre
    angles = [math.radians(start + (end - start) * step / steps) for step in range(steps + 1)]
    return [(cx + radius * math.cos(angle), cz + radius * math.sin(angle)) for angle in angles]


def car_park(stop):
    """The drive and the bays in asphalt, a kerb round them on the lawn side, the bays marked, the charging post."""
    left, right = DRIVE
    stop.apron("asphalt", left, right, PARKING["z0"])
    stop.patch("asphalt", [(right - 0.05, PARKING["z0"]), (PARKING["x1"], PARKING["z0"]),
                           (PARKING["x1"], PARKING["z1"]), (right - 0.05, PARKING["z1"])])
    # Where the drive meets the road its kerbs turn out on a radius of 1.8 m, so the asphalt widens into the road.
    # The road bows towards the plot, so the verge is at z 16.81 at the drive's left edge, 16.86 at x 1.0, 16.44 at
    # the right edge and 16.25 at x 11.1, worked from the loop's centre line. Each widening stops about 0.14 m short:
    # only an apron is laid to the verge exactly, and ground over the verge fails the check for things on roads.
    stop.patch("asphalt", [(left, 16.67)] + arc((1.0, 14.9), 1.8, 90, 0))
    stop.patch("asphalt", [(right, 16.3)] + arc((11.1, 14.3), 1.8, 180, 90))
    edge = KERB_WIDTH / 2
    # The kerb lies on the lawn side of the asphalt: up the drive's left side and round into the road; from the road
    # round the drive's right side to the bays; across the road end of the bays, down their heads, and along the ends
    # of the bays and the drive.
    stop.path("kerb", [(left - edge, PARKING["z0"] - edge), (left - edge, 14.9), (2.45, 16.18), (1.0, 16.6)], KERB_WIDTH)
    stop.path("kerb", [(11.1, 16.0), (9.65, 15.58), (right + edge, 14.3), (right + edge, PARKING["z1"] - edge)], KERB_WIDTH)
    stop.path("kerb", [(right, PARKING["z1"] + edge), (PARKING["x1"] + 2 * edge, PARKING["z1"] + edge)], KERB_WIDTH)
    stop.path("kerb", [(PARKING["x1"] + edge, PARKING["z1"] + 2 * edge), (PARKING["x1"] + edge, PARKING["z0"] - 2 * edge)], KERB_WIDTH)
    stop.path("kerb", [(PARKING["x1"] + 2 * edge, PARKING["z0"] - edge), (left - 2 * edge, PARKING["z0"] - edge)], KERB_WIDTH)
    # A painted line between each pair of bays.
    for index in range(1, 4):
        z = PARKING["z0"] + index * PARKING["width"]
        stop.path("kerb", [(right + 0.15, z), (PARKING["x1"], z)], 0.12)
    charging_post(stop, PARKING["x1"] + 0.65, PARKING["z0"] + PARKING["width"])


def charging_post(stop, x, z):
    """A charging post at the heads of two bays, facing them, with a cable on each side looped from its socket to the
    plug in its holster, and a teal light."""
    stop.box("stone", (x, (0.1 + BELOW) / 2, z), (0.5, 0.1 - BELOW, 0.62))
    stop.box("trim", (x + 0.03, 0.8, z), (0.26, 1.4, 0.44))
    face = x - 0.11
    stop.box("metal", (face, 0.95, z), (0.03, 0.6, 0.32))
    stop.box("glow_screen", (face, 1.36, z), (0.03, 0.06, 0.32))
    for side in (-1, 1):
        stop.box("metal", (face + 0.03, 0.95, z + side * 0.27), (0.1, 0.28, 0.1))
        low = (face - 0.06, 0.25, z + side * 0.36)
        stop.beam("metal", (x - 0.02, 0.6, z + side * 0.22), low, 0.035)
        stop.beam("metal", low, (face + 0.03, 0.82, z + side * 0.28), 0.035)
    stop.solid((x + 0.03, 0.75, z), (0.5, 1.5, 0.75))


def entrance(stop):
    """The forecourt at the doors in pale paving, reaching left to take the bike stands, and the walk from it to the
    road. The walk bends away from the drive, so people and cars come in apart."""
    stop.patch("kerb", [(-10.9, 1.2), (-10.9, 3.45), (-6.3, 3.45), (-5.5, 5.4), (DRIVE[0] - 0.05, 5.4), (DRIVE[0] - 0.05, 1.2)])
    stop.path("kerb", [(-1.3, 5.0), (-1.4, 8.8), (-3.4, 12.8), (-3.5, 15.6)], 1.8)
    # The last stretch to the road is an apron, the one kind of ground laid to the road's verge exactly.
    stop.apron("kerb", -4.4, -2.6, 15.0)


def beds(stop):
    """Bark beds of low shrubs and grasses: along the dark ground floor right of the doors, down the left wall and the
    tower, between the walk and the drive, and behind the heads of the bays."""
    stop.path("bed", [(DRIVE[0] - 0.05, 1.98), (7.7, 1.98)], 1.56)
    stop.path("bed", [(-8.65, 1.2), (-8.65, -8.9)], 1.8)
    stop.patch("bed", [(DRIVE[0] - 0.24, 5.42), (DRIVE[0] - 0.24, 12.4), (2.0, 12.9), (1.3, 12.6), (0.75, 10.4), (0.55, 7.8), (0.8, 5.42)])
    stop.path("bed", [(PARKING["x1"] + 1.2, 0.6), (PARKING["x1"] + 1.2, 13.3)], 1.9)
    stop.drives_like("bed", "dirt")
    for colour, x, z, radius, height in (
            ("shrub", 3.7, 1.95, 0.5, 0.65), ("grasses", 5.1, 2.05, 0.45, 0.9), ("shrub", 6.65, 1.95, 0.55, 0.7),
            ("shrub", -8.6, 0.1, 0.6, 0.8), ("grasses", -8.75, -3.0, 0.5, 0.95), ("shrub", -8.6, -6.4, 0.65, 0.85),
            ("shrub", 1.7, 6.3, 0.55, 0.75), ("grasses", 1.15, 7.8, 0.5, 0.95), ("shrub", 1.7, 9.3, 0.6, 0.8),
            ("grasses", 1.4, 11.2, 0.45, 0.9), ("shrub", 15.4, 3.3, 0.55, 0.7), ("grasses", 15.3, 8.9, 0.5, 0.95)):
        stop.bush(colour, (x, z), radius, height)


def service_path(stop):
    """The way out from the foot of the fire stair and the back door, round the corner to the car park. The bins go
    out the same way, from the store beside it."""
    stop.path("kerb", [(3.2, -6.9), (7.6, -6.9), (8.45, -6.0), (8.45, PARKING["z0"] + 0.1)], 1.5)
    bin_store(stop, 10.45, -6.9)


def bin_store(stop, x, z):
    """A timber store for two wheelie bins, open towards the path, its walls capped in steel."""
    stop.box("timber", (x + 1.05, (1.35 + BELOW) / 2, z), (0.1, 1.35 - BELOW, 2.0))
    stop.box("metal", (x + 1.05, 1.38, z), (0.14, 0.06, 2.04))
    for side in (-1, 1):
        stop.box("timber", (x, (1.35 + BELOW) / 2, z + side * 0.95), (2.2, 1.35 - BELOW, 0.1))
        stop.box("metal", (x, 1.38, z + side * 0.95), (2.24, 0.06, 0.14))
        stop.box("panel", (x + 0.55, (1.0 + BELOW) / 2, z + side * 0.45), (0.72, 1.0 - BELOW, 0.62))
        stop.box("metal", (x + 0.52, 1.04, z + side * 0.45), (0.8, 0.08, 0.68))
    stop.solid((x, 0.7, z), (2.3, 1.4, 2.1))


def picnic_table(stop, x, z, yaw):
    """A picnic table on the front lawn, where people from the office eat lunch outside: a timber top and benches on
    two steel frames."""
    along, across = (math.cos(yaw), -math.sin(yaw)), (math.sin(yaw), math.cos(yaw))

    def at(a, b, up):
        return (x + along[0] * a + across[0] * b, up, z + along[1] * a + across[1] * b)

    stop.box("timber", at(0, 0, 0.74), (1.8, 0.06, 0.78), yaw=yaw)
    for side in (-1, 1):
        stop.box("timber", at(0, side * 0.62, 0.44), (1.8, 0.05, 0.28), yaw=yaw)
    for end in (-0.65, 0.65):
        for side in (-1, 1):
            stop.beam("metal", at(end, side * 0.78, BELOW), at(end, side * 0.2, 0.71), 0.06)
        stop.beam("metal", at(end, -0.78, 0.4), at(end, 0.78, 0.4), 0.05)
    stop.solid((x, 0.4, z), (1.9, 0.8, 1.75), yaw)
