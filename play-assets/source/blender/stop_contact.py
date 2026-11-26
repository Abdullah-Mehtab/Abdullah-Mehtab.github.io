# ABOUTME: The Contact stop of /play: a small post and telegraph office with a red and white radio mast.
# ABOUTME: Everything on the plot belongs to sending a message: the mast, the dish, the wires, the post box, the phone box.
#
# Space: x to the right, y up, z towards the road, metres, seen from the road looking at the front door.
# The one accent colour is post-box red.

import math

from stop_kit import Stop

FLOOR = 0.35          # the top of the plinth the building stands on
BELOW = -0.4          # how far anything that touches the ground reaches under it, so no corner can float

# The main hall and the lower wing beside it, as left, right, back and front walls.
HALL = {"x0": -7.0, "x1": 3.5, "z0": -5.5, "z1": 1.5, "eaves": 4.65, "rise": 2.6}
WING = {"x0": 3.5, "x1": 9.0, "z0": -4.5, "z1": 0.5, "top": 3.5}
MAST = (10.4, -9.0)    # to one side of the yard, so a van can still back up to the loading platform


def build():
    stop = Stop("contact")
    stop.colour("wall", "#e9d9b8")
    stop.colour("brick", "#8a4a37")
    stop.colour("stone", "#b9b0a2")
    stop.colour("trim", "#f3ecdc")
    stop.colour("roof", "#4b5568")
    stop.colour("red", "#c8321f")
    stop.colour("metal", "#24242c")
    stop.colour("wood", "#6b4a30")
    stop.colour("card", "#b08a5a")
    stop.colour("paving", "#9b9287")
    stop.colour("yard", "#7f766a")
    # Lit glass is only a little brighter than white: enough to glow, not enough to hide its glazing bars.
    stop.colour("glow_window", "#ffcf87", glow=1.4)
    stop.colour("glow_clock", "#fff2d0", glow=1.25)
    stop.colour("glow_beacon", "#ff3a22", glow=5.0)

    hall(stop)
    wing(stop)
    porch(stop)
    loading_dock(stop)
    mast(stop)
    telegraph_line(stop)
    post_box(stop, 1.4, 5.3)
    phone_box(stop, -8.6, 2.3)

    # The ground of the plot: paving from the front wall to the road, and a service yard round the back.
    stop.apron("paving", -9.8, 12.2, HALL["z1"])
    stop.patch("yard", [(-8.2, HALL["z1"]), (12.6, HALL["z1"]), (12.6, -11.4), (-8.2, -11.4)])
    stop.keep_clear(-11.3, 14.0, -12.8, 11.5)
    return stop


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


def window(stop, wall, along, sill, width, height, lit="glow_window"):
    """A lit window: glass, a frame of four bars, two glazing bars, a sill below and a brick lintel above."""
    middle = sill + height / 2
    stop.box(lit, on_wall(wall, along, middle, 0.02), flat(wall, width, height, 0.04))
    for up in (sill - 0.06, sill + height + 0.06):
        stop.box("trim", on_wall(wall, along, up, 0.045), flat(wall, width + 0.24, 0.12, 0.09))
    for side in (-1, 1):
        stop.box("trim", on_wall(wall, along + side * (width / 2 + 0.06), middle, 0.045), flat(wall, 0.12, height, 0.09))
    stop.box("trim", on_wall(wall, along, middle, 0.04), flat(wall, 0.06, height, 0.07))
    stop.box("trim", on_wall(wall, along, sill + height * 0.62, 0.04), flat(wall, width, 0.06, 0.07))
    stop.box("stone", on_wall(wall, along, sill - 0.17, 0.1), flat(wall, width + 0.44, 0.1, 0.2))
    stop.box("brick", on_wall(wall, along, sill + height + 0.24, 0.03), flat(wall, width + 0.34, 0.2, 0.06))


def walls(stop, x0, x1, z0, z1, top, solid=True):
    """Four walls as one block, with a stone plinth and a brick base course standing a little proud of it."""
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("wall", (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth))
    stop.box("stone", (centre_x, (FLOOR + BELOW) / 2, centre_z), (width + 0.5, FLOOR - BELOW, depth + 0.5))
    stop.box("brick", (centre_x, FLOOR + 0.45, centre_z), (width + 0.08, 0.9, depth + 0.08))
    stop.box("trim", (centre_x, FLOOR + 0.93, centre_z), (width + 0.14, 0.07, depth + 0.14))
    if solid:
        stop.solid((centre_x, top / 2, centre_z), (width + 0.3, top, depth + 0.3))


def hall(stop):
    x0, x1, z0, z1, eaves, rise = (HALL[key] for key in ("x0", "x1", "z0", "z1", "eaves", "rise"))
    ridge_x, middle_z, depth = (x0 + x1) / 2, (z0 + z1) / 2, z1 - z0
    walls(stop, x0, x1, z0, z1, eaves)
    stop.box("trim", (ridge_x, eaves - 0.1, middle_z), (x1 - x0 + 0.12, 0.16, depth + 0.12))

    # The gable faces the road. The loft is one solid piece of wall, and the two roof slopes lie on it.
    stop.prism("wall", [(x0, eaves), (x1, eaves), (ridge_x, eaves + rise)], z0, z1)
    slope = rise / (ridge_x - x0)
    overhang = 0.5
    low = eaves - slope * overhang
    length = math.hypot(ridge_x - x0 + overhang, eaves + rise - low)
    angle = math.atan(slope)
    for side in (-1, 1):
        outer_x = ridge_x + side * (ridge_x - x0 + overhang)
        stop.box("roof", ((ridge_x + outer_x) / 2, (low + eaves + rise) / 2 + 0.09, middle_z), (length + 0.1, 0.14, depth + 0.9), roll=-side * angle)
        stop.box("trim", (outer_x - side * 0.05, low + 0.02, middle_z), (0.12, 0.2, depth + 0.9), roll=-side * angle)
    stop.box("metal", (ridge_x, eaves + rise + 0.15, middle_z), (0.3, 0.14, depth + 0.94))

    # A clock in the gable, as on any post office, showing ten past ten.
    clock = (ridge_x, eaves + 0.95)
    stop.frustum("metal", (clock[0], clock[1], z1), (clock[0], clock[1], z1 + 0.1), 0.8, sides=18)
    stop.frustum("glow_clock", (clock[0], clock[1], z1 + 0.1), (clock[0], clock[1], z1 + 0.13), 0.7, sides=18)
    for length, thickness, lean in ((0.36, 0.075, math.radians(60)), (0.56, 0.05, math.radians(-60))):
        stop.box("metal", (clock[0] - math.sin(lean) * length / 2, clock[1] + math.cos(lean) * length / 2, z1 + 0.15), (thickness, length, 0.03), roll=lean)
    stop.frustum("metal", (clock[0], clock[1], z1 + 0.13), (clock[0], clock[1], z1 + 0.18), 0.06, sides=8)

    front, back, left = ("front", z1), ("back", z0), ("left", x0)
    window(stop, front, 1.9, FLOOR + 1.0, 1.5, 1.9)
    window(stop, front, -6.2, FLOOR + 1.0, 0.9, 1.9)
    window(stop, left, -0.6, FLOOR + 1.0, 1.3, 1.9)
    window(stop, left, -3.7, FLOOR + 1.0, 1.3, 1.9)
    for along in (-5.2, -2.7, -0.2):
        window(stop, back, along, FLOOR + 1.9, 1.0, 1.1)
    # A rainwater pipe down the back corner, and a vent in the back of the loft.
    stop.frustum("metal", (x0 + 0.35, 0.0, z0 - 0.1), (x0 + 0.35, eaves - 0.1, z0 - 0.1), 0.055, sides=6)
    stop.box("metal", (ridge_x, eaves + 0.9, z0 - 0.03), (0.7, 0.5, 0.06))
    for index in range(4):
        stop.box("trim", (ridge_x, eaves + 0.72 + index * 0.12, z0 - 0.07), (0.6, 0.04, 0.04))


def wing(stop):
    x0, x1, z0, z1, top = (WING[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    walls(stop, x0, x1, z0, z1, top)
    # A flat roof behind a low parapet.
    stop.box("roof", (centre_x, top + 0.06, centre_z), (width, 0.12, depth))
    for along, across_wall, size in (((centre_x, z1 - 0.09), None, (width + 0.1, 0.4, 0.18)), ((centre_x, z0 + 0.09), None, (width + 0.1, 0.4, 0.18)),
                                     ((x1 - 0.09, centre_z), None, (0.18, 0.4, depth + 0.1))):
        stop.box("wall", (along[0], top + 0.2, along[1]), size)
        stop.box("trim", (along[0], top + 0.43, along[1]), (size[0] + 0.06, 0.06, size[2] + 0.06))

    # The counter window to the road, under a red awning, with a shelf to write on.
    front, right = ("front", z1), ("right", x1)
    window(stop, front, 6.4, FLOOR + 0.95, 2.6, 1.3)
    stop.box("red", (6.4, FLOOR + 2.72, z1 + 0.42), (3.1, 0.07, 0.95), pitch=math.radians(24))
    for side in (-1, 1):
        stop.beam("metal", (6.4 + side * 1.45, FLOOR + 2.5, z1 + 0.82), (6.4 + side * 1.45, FLOOR + 2.15, z1 + 0.04), 0.04)
    stop.box("stone", (6.4, FLOOR + 0.7, z1 + 0.2), (2.9, 0.07, 0.4))
    window(stop, right, -2.0, FLOOR + 1.2, 1.2, 1.2)
    # A meter cupboard on the side wall.
    stop.box("metal", (x1 + 0.13, 1.3, -3.7), (0.26, 0.9, 0.6))
    stop.box("trim", (x1 + 0.27, 1.5, -3.7), (0.02, 0.2, 0.3))

    # On the roof: a satellite dish looking up at the sky, two whip aerials and the cooling unit.
    foot = (7.5, top + 0.12, -2.7)
    head = (7.5, top + 1.0, -2.7)
    stop.frustum("metal", foot, head, 0.07, sides=6)
    aim = (0.28, 0.74, 0.61)
    stop.frustum("trim", head, tuple(head[i] + aim[i] * 0.34 for i in range(3)), 0.14, 0.95, sides=14)
    stop.beam("metal", head, tuple(head[i] + aim[i] * 0.95 for i in range(3)), 0.035)
    stop.box("metal", tuple(head[i] + aim[i] * 0.98 for i in range(3)), (0.12, 0.12, 0.12))
    for x, z, height in ((8.6, -4.1, 2.4), (8.6, -3.5, 1.7)):
        stop.frustum("metal", (x, top + 0.4, z), (x, top + 0.4 + height, z), 0.03, 0.012, sides=5)
    stop.box("stone", (4.7, top + 0.47, -3.3), (1.15, 0.7, 0.75))
    stop.frustum("metal", (4.7, top + 0.47, -2.925), (4.7, top + 0.47, -2.9), 0.27, sides=10)


def porch(stop):
    z1 = HALL["z1"]
    door_x = -2.7
    # The floor, two steps down to the paving, two columns and the canopy with its red edge.
    stop.box("stone", (door_x, (FLOOR + BELOW) / 2, z1 + 1.35), (5.4, FLOOR - BELOW, 2.7), solid=True)
    for index, height in enumerate((FLOOR * 2 / 3, FLOOR / 3)):
        stop.box("stone", (door_x, (height + BELOW) / 2, z1 + 2.7 + 0.17 + index * 0.34), (4.4, height - BELOW, 0.34))
    for side in (-1, 1):
        x = door_x + side * 2.45
        stop.box("trim", (x, FLOOR + 1.35, z1 + 2.45), (0.26, 2.7, 0.26), solid=True)
        stop.box("stone", (x, FLOOR + 0.07, z1 + 2.45), (0.4, 0.14, 0.4))
        stop.box("stone", (x, FLOOR + 2.64, z1 + 2.45), (0.4, 0.12, 0.4))
    stop.box("trim", (door_x, FLOOR + 2.82, z1 + 1.45), (5.8, 0.24, 3.0))
    stop.box("roof", (door_x, FLOOR + 2.96, z1 + 1.45), (5.9, 0.06, 3.1))
    stop.box("red", (door_x, FLOOR + 2.8, z1 + 2.97), (5.84, 0.13, 0.06))
    for side in (-1, 1):
        stop.box("red", (door_x + side * 2.92, FLOOR + 2.8, z1 + 1.47), (0.06, 0.13, 3.0))

    # The double door: red leaves with a lit pane each, a lit fanlight over them, a pale surround.
    front = ("front", z1)
    stop.box("metal", on_wall(front, door_x, FLOOR + 1.3, 0.02), (2.0, 2.6, 0.05))
    for side in (-1, 1):
        stop.box("red", on_wall(front, door_x + side * 0.47, FLOOR + 1.1, 0.06), (0.9, 2.2, 0.06))
        stop.box("glow_window", on_wall(front, door_x + side * 0.47, FLOOR + 1.6, 0.1), (0.5, 0.8, 0.02))
        stop.box("metal", on_wall(front, door_x + side * 0.1, FLOOR + 1.05, 0.11), (0.05, 0.3, 0.05))
        stop.box("trim", on_wall(front, door_x + side * 1.1, FLOOR + 1.35, 0.06), (0.18, 2.7, 0.12))
    stop.box("glow_window", on_wall(front, door_x, FLOOR + 2.4, 0.06), (1.86, 0.3, 0.04))
    stop.box("trim", on_wall(front, door_x, FLOOR + 2.72, 0.06), (2.4, 0.2, 0.12))
    # A lamp under the canopy.
    stop.box("metal", (door_x, FLOOR + 2.66, z1 + 1.4), (0.3, 0.06, 0.3))
    stop.box("glow_window", (door_x, FLOOR + 2.58, z1 + 1.4), (0.22, 0.1, 0.22))


def loading_dock(stop):
    x0, x1, z0 = WING["x0"], WING["x1"], WING["z0"]
    middle = 6.3
    # The platform a van backs up to, with a rubber edge, steps at one end, and the shutter above it.
    stop.box("stone", (middle, (0.9 + BELOW) / 2, z0 - 0.8), (4.6, 0.9 - BELOW, 1.6), solid=True)
    stop.box("metal", (middle, 0.78, z0 - 1.63), (4.6, 0.16, 0.06))
    for index, height in enumerate((0.6, 0.3)):
        stop.box("stone", (middle - 2.3 - 0.2 - index * 0.4, (height + BELOW) / 2, z0 - 0.8), (0.4, height - BELOW, 1.2))
    back = ("back", z0)
    stop.box("stone", on_wall(back, middle, 2.05, 0.03), (2.7, 2.3, 0.06))
    for index in range(8):
        stop.box("metal", on_wall(back, middle, 1.0 + index * 0.3, 0.065), (2.6, 0.035, 0.02))
    stop.box("trim", on_wall(back, middle, 3.27, 0.05), (2.9, 0.14, 0.1))
    stop.box("glow_window", on_wall(back, middle + 1.9, 2.75, 0.1), (0.4, 0.12, 0.16))
    # Parcels waiting on the platform.
    stop.box("card", (4.75, 1.17, z0 - 0.75), (0.62, 0.54, 0.52), yaw=0.2)
    stop.box("card", (4.72, 1.62, z0 - 0.72), (0.44, 0.36, 0.42), yaw=-0.3)
    stop.box("card", (5.55, 1.12, z0 - 1.05), (0.72, 0.44, 0.56), yaw=-0.12)
    stop.box("trim", (4.75, 1.445, z0 - 0.75), (0.64, 0.012, 0.08), yaw=0.2)
    stop.box("trim", (5.55, 1.345, z0 - 1.05), (0.74, 0.012, 0.08), yaw=-0.12)


def mast(stop):
    """A lattice radio mast in red and white bands, with a red light on top and two relay drums."""
    x, z = MAST
    height, sections = 17.0, 8
    base_radius, top_radius = 1.0, 0.2

    def corner(level, index):
        share = level / sections
        radius = base_radius + (top_radius - base_radius) * share
        angle = index / 3 * math.tau + math.pi / 2
        return (x + math.cos(angle) * radius, share * height, z + math.sin(angle) * radius)

    for level in range(sections):
        band = "red" if level % 2 == 0 else "trim"
        for index in range(3):
            lower, upper = corner(level, index), corner(level + 1, index)
            if level == 0:
                lower = (lower[0], BELOW, lower[2])
            stop.beam(band, lower, upper, 0.1)
            stop.beam(band, corner(level + 1, index), corner(level + 1, (index + 1) % 3), 0.05)
            stop.beam(band, corner(level, index), corner(level + 1, (index + 1) % 3), 0.045)
    for index in range(3):
        foot = corner(0, index)
        stop.box("stone", (foot[0], (0.3 + BELOW) / 2, foot[2]), (0.5, 0.3 - BELOW, 0.5))
    stop.solid((x, 3.0, z), (2.2, 6.0, 2.2))

    # The top: a small deck, the warning light, a whip aerial and three flat aerials.
    stop.frustum("metal", (x, height, z), (x, height + 0.08, z), 0.36, sides=8)
    stop.frustum("metal", (x, height + 0.08, z), (x, height + 0.5, z), 0.05, sides=6)
    stop.box("glow_beacon", (x, height + 0.62, z), (0.24, 0.26, 0.24))
    stop.frustum("metal", (x + 0.2, height + 0.08, z), (x + 0.2, height + 2.2, z), 0.025, 0.01, sides=5)
    for index in range(3):
        angle = index / 3 * math.tau + math.pi / 6
        stop.box("trim", (x + math.cos(angle) * 0.5, height - 1.5, z + math.sin(angle) * 0.5), (0.2, 1.3, 0.09), yaw=math.pi / 2 - angle)
    # Warning lights half way up, one on each leg.
    for index in range(3):
        leg = corner(4, index)
        stop.box("glow_beacon", (leg[0], leg[1], leg[2]), (0.16, 0.16, 0.16))
    # Two relay drums, one looking over the road and one along the coast.
    for level, towards in ((6.2, (0.25, 0.0, 1.0)), (5.3, (-1.0, 0.0, -0.35))):
        size = math.hypot(towards[0], towards[2])
        aim = (towards[0] / size, 0.0, towards[2] / size)
        centre = (x, level / sections * height, z)
        face = tuple(centre[i] + aim[i] * 0.75 for i in range(3))
        stop.beam("metal", centre, face, 0.07)
        stop.frustum("trim", tuple(centre[i] + aim[i] * 0.62 for i in range(3)), tuple(centre[i] + aim[i] * 0.95 for i in range(3)), 0.55, sides=14)

    # The equipment cabinet at its foot, with the cable up to the mast.
    cabinet_x, cabinet_z = x + 1.3, z + 2.6
    stop.box("stone", (cabinet_x, (1.4 + BELOW) / 2, cabinet_z), (1.1, 1.4 - BELOW, 0.6), solid=True)
    stop.box("metal", (cabinet_x, 1.43, cabinet_z), (1.2, 0.06, 0.7))
    for side in (-1, 1):
        stop.box("metal", (cabinet_x + side * 0.27, 0.75, cabinet_z + 0.31), (0.48, 1.1, 0.02))
    stop.box("glow_beacon", (cabinet_x - 0.4, 1.22, cabinet_z + 0.325), (0.05, 0.05, 0.03))
    stop.beam("metal", (cabinet_x, 1.3, cabinet_z - 0.3), (x + 0.3, 2.6, z + 0.5), 0.05)


def telegraph_line(stop):
    """Two wooden poles by the road carrying the wires in, one span between them and a drop to the building."""
    poles = ((-9.7, 7.9), (11.7, 7.5))
    tops = []
    for x, z in poles:
        stop.frustum("wood", (x, BELOW, z), (x, 7.2, z), 0.14, 0.09, sides=8)
        stop.solid((x, 3.5, z), (0.34, 7.0, 0.34))
        for height, reach in ((6.7, 0.85), (6.1, 0.6)):
            stop.box("wood", (x, height, z), (reach * 2, 0.1, 0.1))
            for side in (-1, 1):
                stop.frustum("trim", (x + side * (reach - 0.1), height + 0.05, z), (x + side * (reach - 0.1), height + 0.19, z), 0.05, 0.035, sides=6)
        tops.append((x, z))

    def wire(start, end, sag):
        pieces = 7
        for index in range(pieces):
            a, b = index / pieces, (index + 1) / pieces
            p = [tuple(start[i] + (end[i] - start[i]) * t for i in range(3)) for t in (a, b)]
            p = [(point[0], point[1] - 4 * sag * t * (1 - t), point[2]) for point, t in zip(p, (a, b))]
            stop.beam("metal", p[0], p[1], 0.025)

    (ax, az), (bx, bz) = tops
    for height, reach in ((6.89, 0.75), (6.29, 0.5)):
        wire((ax + reach, height, az), (bx - reach, height, bz), 0.55)
    # The drop from the first pole to a bracket on the gable, and from the second to the wing's roof.
    bracket = (HALL["x0"] + 0.6, HALL["eaves"] + 0.35, HALL["z1"] + 0.06)
    stop.box("metal", bracket, (0.3, 0.06, 0.12))
    wire((ax + 0.75, 6.89, az), bracket, 0.35)
    wire((bx - 0.75, 6.89, bz), (8.6, WING["top"] + 2.75, -4.1), 0.3)


def post_box(stop, x, z):
    """A red pillar box by the path to the door."""
    stop.frustum("metal", (x, BELOW, z), (x, 0.12, z), 0.27, sides=12)
    stop.frustum("red", (x, 0.12, z), (x, 1.25, z), 0.23, sides=12)
    stop.frustum("red", (x, 1.25, z), (x, 1.33, z), 0.28, sides=12)
    stop.frustum("red", (x, 1.33, z), (x, 1.47, z), 0.28, 0.1, sides=12)
    stop.box("metal", (x, 1.02, z + 0.225), (0.2, 0.035, 0.03))
    stop.box("trim", (x, 0.8, z + 0.228), (0.14, 0.18, 0.012))
    stop.solid((x, 0.75, z), (0.56, 1.5, 0.56))


def phone_box(stop, x, z):
    """A red telephone box with lit glass on all four sides."""
    stop.box("stone", (x, (0.08 + BELOW) / 2, z), (1.06, 0.08 - BELOW, 1.06))
    for sx in (-1, 1):
        for sz in (-1, 1):
            stop.box("red", (x + sx * 0.46, 1.18, z + sz * 0.46), (0.1, 2.2, 0.1))
    for yaw, dx, dz in ((0.0, 0.0, 0.47), (0.0, 0.0, -0.47), (math.pi / 2, 0.47, 0.0), (math.pi / 2, -0.47, 0.0)):
        stop.box("red", (x + dx, 0.36, z + dz), (0.84, 0.56, 0.05), yaw=yaw)
        stop.box("glow_window", (x + dx, 1.32, z + dz), (0.84, 1.36, 0.03), yaw=yaw)
        stop.box("red", (x + dx, 2.14, z + dz), (0.84, 0.28, 0.05), yaw=yaw)
        stop.box("red", (x + dx, 1.32, z + dz), (0.04, 1.36, 0.05), yaw=yaw)
        stop.box("red", (x + dx, 1.55, z + dz), (0.84, 0.04, 0.05), yaw=yaw)
    stop.box("red", (x, 2.35, z), (1.1, 0.14, 1.1))
    stop.box("red", (x, 2.47, z), (0.8, 0.1, 0.8))
    stop.solid((x, 1.2, z), (1.06, 2.4, 1.06))
