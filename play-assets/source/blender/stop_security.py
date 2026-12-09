# ABOUTME: The Security stop of /play: a low concrete operations building inside a fence, behind a striped barrier.
# ABOUTME: A radome and an aerial mast on the roof, slit windows, a guard hut and cameras on poles say what is watched here.
#
# Space: x to the right, y up, z towards the road, metres, seen from the road looking at the gate.
# The one accent colour is warning amber.

import math

from stop_kit import BELOW, HEDGE, LAMP_LIGHT, Stop, flat, flat_roof, on_wall

BLOCK = {"x0": -7.0, "x1": 5.0, "z0": -6.5, "z1": -0.5, "top": 6.6}
PLANT = {"x0": 5.0, "x1": 8.6, "z0": -5.6, "z1": -1.6, "top": 3.2}
FENCE = {"x0": -10.0, "x1": 11.0, "z0": -9.2, "z1": 5.2}
GATE = (-2.6, 2.6)
DOOR = -1.2           # the middle of the front door, along the front wall
# The drive from the road to the gate: a lane reaching this far each side of the middle, widening between these two
# distances out from the middle to a mouth this far each side at the road, with concrete kerbs this wide along it.
LANE = 3.2
MOUTH = 6.0
FLARE = (7.3, 9.9)
KERB_WIDTH = 0.3


def build():
    stop = Stop("security")
    stop.colour("wall", "#8a97a3")
    stop.colour("panel", "#33373e")
    stop.colour("stone", "#9c9b96")
    stop.colour("trim", "#eceee9")
    stop.colour("roof", "#44484f")
    stop.colour("metal", "#23252b")
    stop.colour("fence", "#5d626a")
    stop.colour("amber", "#f0a51c")
    stop.colour("gravel", "#8a8478")
    stop.colour("concrete", "#bcbdb8")
    stop.colour("tarmac", "#55575e")
    stop.colour("soil", "#4a3b2c")
    stop.colour("shrub", HEDGE)
    stop.colour("glow_window", "#cfe6ff", glow=1.25)
    stop.colour("glow_screen", "#1f8fff", glow=1.5)
    stop.colour("glow_alert", "#ff9a1f", glow=1.5)
    stop.colour("glow_flood", LAMP_LIGHT[0], glow=LAMP_LIGHT[1])
    stop.colour("glow_amber", "#ffb22e", glow=4.0)
    stop.colour("glow_red", "#ff3a22", glow=4.0)

    block(stop)
    plant_room(stop)
    radome(stop, -3.2, -3.6)
    aerial(stop, 2.6, -4.6)
    fence(stop)
    gate(stop)
    guard_hut(stop, 4.6, 3.6)
    # A pole inside each corner of the fence: the front two look out at the road, the back two at the land behind.
    for x, z, facing in ((-9.2, 4.4, 1), (10.2, 4.4, 1), (-9.2, -8.4, -1), (10.2, -8.4, -1)):
        camera_pole(stop, x, z, towards=-1 if x < 0 else 1, facing=facing)
    grounds(stop)
    return stop


def block(stop):
    x0, x1, z0, z1, top = (BLOCK[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("wall", (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth), solid=True)
    stop.box("stone", (centre_x, (0.5 + BELOW) / 2, centre_z), (width + 0.5, 0.5 - BELOW, depth + 0.5))
    # Shadow joints where the concrete was poured in lifts.
    for up in (1.7, 2.9, 4.2, 5.4):
        stop.box("panel", (centre_x, up, centre_z), (width + 0.04, 0.06, depth + 0.04))
    stop.box("stone", (centre_x, top - 0.15, centre_z), (width + 0.3, 0.3, depth + 0.3))
    flat_roof(stop, x0, x1, z0, z1, top, height=0.3, cap="stone")

    front, back, left, right = ("front", z1), ("back", z0), ("left", x0), ("right", x1)
    # Slit windows high in the walls: enough to see out, not enough to see in.
    for wall, places in ((front, (-4.6, 2.4)), (left, (-4.6, -2.2)), (back, (-4.4, -1.0, 2.4))):
        for along in places:
            stop.box("panel", on_wall(wall, along, 3.55, 0.02), flat(wall, 2.5, 0.62, 0.05))
            stop.box("glow_window", on_wall(wall, along, 3.55, 0.05), flat(wall, 2.3, 0.42, 0.02))
            for offset in (-0.58, 0.58):
                stop.box("metal", on_wall(wall, along + offset, 3.55, 0.07), flat(wall, 0.05, 0.42, 0.03))
    # The operations room, upstairs: one long window, and through it a wall of screens, a few of them showing
    # amber. This is the one place the building lets itself be looked into.
    stop.box("panel", on_wall(front, 0.6, 5.1, 0.02), (7.4, 1.9, 0.05))
    stop.box("metal", on_wall(front, 0.6, 5.1, 0.04), (7.1, 1.6, 0.03))
    for column in range(7):
        for line in range(2):
            alert = (column, line) in ((2, 1), (5, 0))
            stop.box("glow_alert" if alert else "glow_screen", on_wall(front, -2.4 + column * 1.0, 4.72 + line * 0.76, 0.06), (0.8, 0.56, 0.02))
    # A floodlight on each front corner of the roof, turned down on the yard.
    for x in (x0 + 0.5, x1 - 0.5):
        stop.box("metal", (x, top + 0.75, z1 - 0.2), (0.1, 0.9, 0.1))
        stop.box("metal", (x, top + 1.2, z1 + 0.1), (0.6, 0.34, 0.4), pitch=0.5)
        stop.box("glow_flood", (x, top + 1.12, z1 + 0.3), (0.48, 0.24, 0.04), pitch=0.5)
    # A steel door set in a deep frame, with a warning lamp over it and a keypad beside it.
    stop.box("panel", on_wall(front, DOOR, 1.55, 0.03), (1.9, 2.7, 0.06))
    stop.box("metal", on_wall(front, DOOR, 1.5, 0.08), (1.3, 2.4, 0.06))
    stop.box("amber", on_wall(front, DOOR, 2.82, 0.1), (1.5, 0.08, 0.06))
    stop.box("glow_amber", on_wall(front, DOOR, 3.1, 0.12), (0.26, 0.16, 0.16))
    stop.box("metal", on_wall(front, 0.1, 1.5, 0.06), (0.2, 0.3, 0.06))
    stop.box("glow_window", on_wall(front, 0.1, 1.56, 0.1), (0.12, 0.08, 0.01))
    # A plain back door.
    stop.box("panel", on_wall(back, 3.6, 1.45, 0.03), (1.2, 2.3, 0.06))
    stop.box("metal", on_wall(back, 3.6, 1.4, 0.07), (1.0, 2.1, 0.04))
    # Cable trays up the side wall to the roof.
    for along in (-1.0, -0.6):
        stop.box("metal", on_wall(right, along, 3.9, 0.06), (0.1, 1.5, 0.14))


def plant_room(stop):
    """The generator room: lower, with a louvred wall and an exhaust pipe."""
    x0, x1, z0, z1, top = (PLANT[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("wall", (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth), solid=True)
    stop.box("stone", (centre_x, top + 0.06, centre_z), (width + 0.2, 0.12, depth + 0.2))
    front, right = ("front", z1), ("right", x1)
    stop.box("panel", on_wall(front, centre_x, 1.7, 0.02), (2.4, 1.9, 0.05))
    for index in range(7):
        stop.box("fence", on_wall(front, centre_x, 0.92 + index * 0.26, 0.07), (2.3, 0.1, 0.08), pitch=0.5)
    stop.box("panel", on_wall(right, centre_z, 1.5, 0.02), (0.05, 2.2, 1.8))
    stop.box("metal", on_wall(right, centre_z, 1.5, 0.05), (0.04, 2.0, 0.06))
    stop.frustum("metal", (x1 - 0.6, top, z0 + 0.6), (x1 - 0.6, top + 1.6, z0 + 0.6), 0.14, sides=8)
    stop.frustum("metal", (x1 - 0.6, top + 1.6, z0 + 0.6), (x1 - 0.6, top + 1.7, z0 + 0.6), 0.2, sides=8)


def radome(stop, x, z):
    """A white ball on a short drum: the cover over a dish."""
    top = BLOCK["top"]
    radius = 2.1
    stop.frustum("stone", (x, top, z), (x, top + 0.7, z), 1.5, sides=12)
    middle = top + 0.7 + radius * 0.72
    bands = 6
    for band in range(bands):
        low = math.radians(-46 + (90 + 46) * band / bands)
        high = math.radians(-46 + (90 + 46) * (band + 1) / bands)
        stop.frustum("trim", (x, middle + radius * math.sin(low), z), (x, middle + radius * math.sin(high), z),
                     radius * math.cos(low), max(0.02, radius * math.cos(high)), sides=12)
    stop.frustum("metal", (x, middle + radius, z), (x, middle + radius + 0.5, z), 0.03, sides=5)
    stop.box("glow_red", (x, middle + radius + 0.55, z), (0.12, 0.12, 0.12))


def aerial(stop, x, z):
    """A short mast carrying flat aerials and a pair of whips."""
    top = BLOCK["top"]
    height = 6.4
    for dx, dz in ((-0.3, -0.3), (0.3, -0.3), (0.0, 0.3)):
        stop.beam("metal", (x + dx, top, z + dz), (x + dx * 0.4, top + height, z + dz * 0.4), 0.06)
    for level in range(1, 6):
        y = top + height * level / 6
        scale = 1 - 0.6 * level / 6
        corners = [(x - 0.3 * scale, y, z - 0.3 * scale), (x + 0.3 * scale, y, z - 0.3 * scale), (x, y, z + 0.3 * scale)]
        for index in range(3):
            stop.beam("metal", corners[index], corners[(index + 1) % 3], 0.035)
    for index in range(3):
        angle = index / 3 * math.tau
        stop.box("trim", (x + math.cos(angle) * 0.42, top + height - 1.0, z + math.sin(angle) * 0.42), (0.18, 1.2, 0.08), yaw=math.pi / 2 - angle)
    for dx, tall in ((-0.12, 2.2), (0.12, 1.5)):
        stop.frustum("metal", (x + dx, top + height, z), (x + dx, top + height + tall, z), 0.022, 0.01, sides=5)
    stop.box("glow_red", (x, top + height + 0.08, z + 0.1), (0.12, 0.12, 0.12))


def fence(stop):
    """A steel fence round the whole compound, open only at the gate. Its posts stand in a concrete kerb, its rails
    are flat bars, and three strands of barbed wire run along the arms that lean out from the tops of the posts."""
    x0, x1, z0, z1 = (FENCE[key] for key in ("x0", "x1", "z0", "z1"))
    height = 2.3

    def run(start, end):
        length = math.hypot(end[0] - start[0], end[1] - start[1])
        along_x = start[1] == end[1]
        # Outwards, away from the building: the arms lean that way, as on any fence meant to keep people out.
        out_x, out_z = (0.0, 1.0 if start[1] > 0 else -1.0) if along_x else (1.0 if start[0] > 0 else -1.0, 0.0)

        def lying(along, across):
            """A size lying along this run, as (x, z)."""
            return (along, across) if along_x else (across, along)

        posts = max(1, round(length / 2.6))
        for index in range(posts + 1):
            share = index / posts
            px, pz = start[0] + (end[0] - start[0]) * share, start[1] + (end[1] - start[1]) * share
            stop.box("fence", (px, (height + BELOW) / 2, pz), (0.12, height - BELOW, 0.12))
            stop.beam("fence", (px, height, pz), (px + out_x * 0.3, height + 0.4, pz + out_z * 0.3), 0.06)
        middle_x, middle_z = (start[0] + end[0]) / 2, (start[1] + end[1]) / 2
        rail_x, rail_z = lying(length, 0.03)
        for up in (0.5, 1.35, 2.2):
            stop.box("fence", (middle_x, up, middle_z), (rail_x, 0.1, rail_z))
        for share in (0.4, 0.7, 1.0):
            lean_x, lean_z, up = out_x * 0.3 * share, out_z * 0.3 * share, height + 0.4 * share
            stop.beam("metal", (start[0] + lean_x, up, start[1] + lean_z), (end[0] + lean_x, up, end[1] + lean_z), 0.025)
        kerb_x, kerb_z = lying(length + 0.3, 0.3)
        stop.box("stone", (middle_x, (0.25 + BELOW) / 2, middle_z), (kerb_x, 0.25 - BELOW, kerb_z))
        solid_x, solid_z = lying(length, 0.3)
        stop.solid((middle_x, height / 2, middle_z), (solid_x, height, solid_z))

    run((x0, z1), (GATE[0], z1))
    run((GATE[1], z1), (x1, z1))
    run((x0, z0), (x1, z0))
    run((x0, z0), (x0, z1))
    run((x1, z0), (x1, z1))


def gate(stop):
    """A barrier arm across the way in, striped amber and dark, on a heavy post with a lamp."""
    z = FENCE["z1"]
    post_x = GATE[0] + 0.1
    stop.box("panel", (post_x, (1.15 + BELOW) / 2, z), (0.5, 1.15 - BELOW, 0.5), solid=True)
    stop.box("amber", (post_x, 1.19, z), (0.56, 0.08, 0.56))
    stop.box("glow_amber", (post_x, 1.34, z), (0.2, 0.2, 0.2))
    length, pieces = GATE[1] - GATE[0] - 0.3, 6
    for index in range(pieces):
        centre = post_x + 0.25 + (index + 0.5) * length / pieces
        stop.box("amber" if index % 2 == 0 else "panel", (centre, 0.98, z), (length / pieces, 0.14, 0.1))
    stop.box("fence", (GATE[1] - 0.05, (1.0 + BELOW) / 2, z), (0.14, 1.0 - BELOW, 0.14))
    stop.solid(((GATE[0] + GATE[1]) / 2, 0.6, z), (GATE[1] - GATE[0], 1.2, 0.3))


def guard_hut(stop, x, z):
    """A hut beside the gate with glass on three sides and a floodlight on its roof."""
    stop.box("wall", (x, (2.5 + BELOW) / 2, z), (2.2, 2.5 - BELOW, 2.0), solid=True)
    stop.box("panel", (x, 0.55, z), (2.26, 1.1, 2.06))
    stop.box("roof", (x, 2.56, z + 0.15), (2.8, 0.12, 2.7))
    stop.box("glow_window", (x, 1.75, z + 1.02), (1.7, 1.0, 0.03))
    stop.box("glow_window", (x - 1.115, 1.75, z), (0.03, 1.0, 1.5))
    stop.box("metal", (x, 1.75, z + 1.04), (0.06, 1.0, 0.03))
    stop.box("metal", (x + 1.115, 1.1, z + 0.1), (0.04, 2.0, 0.9))
    stop.beam("metal", (x - 0.8, 2.62, z + 0.9), (x - 1.0, 3.0, z + 1.3), 0.05)
    stop.box("glow_amber", (x - 1.03, 3.02, z + 1.36), (0.3, 0.16, 0.16))


def camera_pole(stop, x, z, towards, facing=1):
    """A pole inside a corner of the fence with a camera and, at its top, a floodlight, both turned out over the
    ground beyond the fence (facing 1 looks towards the road, -1 away from it). A guarded site shines its lights
    outwards, so the guard sees out and anyone outside sees only glare."""
    top = 6.1
    stop.frustum("fence", (x, BELOW, z), (x, top, z), 0.1, 0.065, sides=8)
    stop.beam("fence", (x, 4.3, z), (x + towards * 0.1, 4.3, z + facing * 0.6), 0.06)
    stop.box("trim", (x + towards * 0.1, 4.16, z + facing * 0.75), (0.2, 0.2, 0.5), yaw=towards * facing * 0.25, pitch=facing * 0.35)
    stop.box("glow_red", (x + towards * 0.12, 4.2, z + facing * 1.0), (0.04, 0.04, 0.02))
    aim = math.atan2(towards * 0.48, facing * 0.88)
    stop.beam("fence", (x, top - 0.1, z), (x + math.sin(aim) * 0.42, top - 0.1, z + math.cos(aim) * 0.42), 0.07)
    floodlight(stop, (x + math.sin(aim) * 0.55, top - 0.2, z + math.cos(aim) * 0.55), aim)
    stop.solid((x, top / 2, z), (0.26, top, 0.26))


def floodlight(stop, centre, aim):
    """A floodlight housing tilted down, its lit face turned by aim about the upright (0 faces the road)."""
    tilt, reach = 0.5, 0.21
    x, y, z = centre
    stop.box("metal", centre, (0.6, 0.34, 0.4), yaw=aim, pitch=tilt)
    face = (x + math.sin(aim) * math.cos(tilt) * reach, y - math.sin(tilt) * reach, z + math.cos(aim) * math.cos(tilt) * reach)
    stop.box("glow_flood", face, (0.48, 0.24, 0.04), yaw=aim, pitch=tilt)


def grounds(stop):
    """The ground of the compound and of the way in. A guarded site keeps a strip of bare gravel along both sides of
    its fence, so nothing grows there that anyone could hide in, and from far off the strip shows where the fence
    runs. Inside, the yard is pale concrete. Outside, a tarmac drive edged with concrete kerbs narrows from the road
    to the barrier, over a stop line and the striped plate of a road blocker lying flush in front of the arm. There
    are no hedges and no trees: a guarded site keeps nothing by its fence to climb or to hide behind."""
    # Each colour of ground lies over the colours first laid before it: gravel, then concrete, tarmac and paint.
    x0, x1, z0, z1 = (FENCE[key] for key in ("x0", "x1", "z0", "z1"))
    out, inside = 2.0, 1.1
    for strip in ((x0 - out, x1 + out, z1 - inside, z1 + out), (x0 - out, x1 + out, z0 - out, z0 + inside),
                  (x0 - out, x0 + inside, z0 - out, z1 + out), (x1 - inside, x1 + out, z0 - out, z1 + out)):
        stop.patch("gravel", rectangle(*strip))
    # Gravel is loose under a tyre, as the farm track is. Grass and the island's trees keep off it.
    stop.drives_like("gravel", "dirt")
    stop.keep_clear(x0 - out, x1 + out, z0 - out, z1 + out)

    # The yard, from a metre inside the fence to under the building's plinth, and out through the gate to meet the
    # drive. Its pieces overlap a little, so no seam can open between them.
    edge = 1.0
    front, back, left, right = BLOCK["z1"] + 0.1, BLOCK["z0"] - 0.1, BLOCK["x0"] - 0.1, BLOCK["x1"] + 0.1
    stop.patch("concrete", [(x0 + edge, front), (x1 - edge, front), (x1 - edge, z1 - edge), (GATE[1], z1 - edge),
                            (GATE[1], z1 + 0.1), (GATE[0], z1 + 0.1), (GATE[0], z1 - edge), (x0 + edge, z1 - edge)])
    stop.patch("concrete", rectangle(x0 + edge, x1 - edge, z0 + edge, back))
    for side_from, side_to in ((x0 + edge, left), (right, x1 - edge)):
        stop.patch("concrete", rectangle(side_from, side_to, back - 0.2, front + 0.2))

    # The drive. Concrete goes down a kerb wider all round, so once the tarmac lies on it only the kerbs show.
    stop.apron("concrete", -LANE - KERB_WIDTH, LANE + KERB_WIDTH, z1)
    stop.apron("concrete", -MOUTH - KERB_WIDTH, MOUTH + KERB_WIDTH, FLARE[1])
    stop.apron("tarmac", -LANE, LANE, z1)
    stop.apron("tarmac", -MOUTH, MOUTH, FLARE[1])
    for side in (-1, 1):
        stop.patch("concrete", flare(side, KERB_WIDTH))
        stop.patch("tarmac", flare(side, 0.0))

    # Paint: the line where a car waits for the guard, then the plate of a road blocker, lowered and lying flush in
    # front of the barrier, striped amber like the arm. Each stripe is 0.4 wide measured along x + z, with 0.4 of
    # tarmac between, from one corner of the plate to the other.
    stop.patch("amber", rectangle(-LANE, LANE, 6.85, 7.15))
    plate = rectangle(-2.4, 2.4, 5.55, 6.55)
    lowest, highest = -2.4 + 5.55, 2.4 + 6.55
    for index in range(int((highest - lowest) / 0.8)):
        start = lowest + 0.15 + index * 0.8
        stop.patch("amber", cut(cut(plate, 1.0, 1.0, -start), -1.0, -1.0, start + 0.4))
    # A walkway painted across the yard from the gate to the door: the way someone on foot is shown in.
    for x in (DOOR - 0.7, DOOR + 0.7):
        stop.patch("amber", rectangle(x - 0.06, x + 0.06, BLOCK["z1"] + 0.7, z1 - 0.25))

    # Bollards keep a car off the fence beside the gate, more of them in front of the guard hut. A car is wider than
    # the gap between two, so one solid box holds a row, and no part of it is more than 0.44 m from a bollard.
    for row in ((4.1, 5.2, 6.3, 7.4), (-4.1, -5.2, -6.3)):
        for x in row:
            bollard(stop, x, 5.9)
        stop.solid(((row[0] + row[-1]) / 2, 0.5, 5.9), (abs(row[-1] - row[0]) + 0.24, 1.0, 0.24))

    # The step up to the door, and a planter either side of it: what a guarded building plants by its walls is low,
    # and in planters heavy enough to stop a vehicle as well.
    stop.box("stone", (DOOR, (0.22 + BELOW) / 2, BLOCK["z1"] + 0.45), (2.4, 0.22 - BELOW, 0.4), solid=True)
    planter(stop, -6.8, DOOR - 1.6, ((-6.1, 0.52), (-4.8, 0.58), (-3.5, 0.5)))
    planter(stop, DOOR + 1.8, 3.4, ((1.3, 0.55), (2.7, 0.5)))
    fuel_tank(stop, 7.15, -7.0)


def rectangle(x_from, x_to, z_from, z_to):
    """The corners of a rectangle of ground, in order."""
    return [(x_from, z_from), (x_to, z_from), (x_to, z_to), (x_from, z_to)]


def flare(side, push):
    """The ground on one side of the drive (side -1 left, 1 right) where it widens from the lane to the mouth, out to
    an edge that swings smoothly from the one width to the other. push moves that edge out square to itself, so a
    kerb laid with it keeps its width round the swing."""
    rise = FLARE[1] - FLARE[0]
    edge = []
    for step in range(9):
        share = step / 8
        slope = 6 * share * (1 - share) * (MOUTH - LANE) / rise
        size = math.hypot(1.0, slope)
        x = LANE + (MOUTH - LANE) * share * share * (3 - 2 * share) + push / size
        z = FLARE[0] + rise * share - push * slope / size
        edge.append((side * x, z))
    inner = side * (LANE - 0.2)
    return [(inner, FLARE[0])] + edge + [(side * (MOUTH + push), FLARE[1] + 0.2), (inner, FLARE[1] + 0.2)]


def cut(outline, a, b, c):
    """The part of a convex outline of (x, z) corners where a * x + b * z + c is not below zero."""
    kept = []
    for index, point in enumerate(outline):
        before = outline[index - 1]
        was, now = a * before[0] + b * before[1] + c, a * point[0] + b * point[1] + c
        if (was < 0) != (now < 0):
            share = was / (was - now)
            kept.append((before[0] + (point[0] - before[0]) * share, before[1] + (point[1] - before[1]) * share))
        if now >= 0:
            kept.append(point)
    return kept


def bollard(stop, x, z):
    """A black steel bollard with an amber band near its top."""
    stop.frustum("metal", (x, BELOW, z), (x, 0.95, z), 0.11, sides=8)
    stop.frustum("amber", (x, 0.7, z), (x, 0.8, z), 0.118, sides=8)


def planter(stop, x_from, x_to, shrubs):
    """A low concrete planter against the front wall with soil on top, and shrubs in it given as (x, radius)."""
    z_from, z_to = BLOCK["z1"] + 0.25, BLOCK["z1"] + 1.25
    middle_x, middle_z = (x_from + x_to) / 2, (z_from + z_to) / 2
    stop.box("stone", (middle_x, (0.6 + BELOW) / 2, middle_z), (x_to - x_from, 0.6 - BELOW, z_to - z_from), solid=True)
    stop.box("soil", (middle_x, 0.62, middle_z), (x_to - x_from - 0.24, 0.05, z_to - z_from - 0.24))
    for x, radius in shrubs:
        # The kit stands a shrub on the ground, so it is made tall enough to rise about half a metre over the rim.
        stop.bush("shrub", (x, middle_z), radius, height=radius * 2.0)


def fuel_tank(stop, x, z):
    """The generator's diesel: a steel tank on two saddles inside a low concrete wall that would hold a leak, and
    the pipe that carries the fuel through the back wall of the generator room."""
    length, radius, high = 2.6, 0.55, 0.45
    width, depth = length + 0.8, 1.9
    stop.frustum("fence", (x - length / 2, 1.05, z), (x + length / 2, 1.05, z), radius, sides=10)
    for along in (-0.8, 0.8):
        stop.box("stone", (x + along, (0.75 + BELOW) / 2, z), (0.3, 0.75 - BELOW, 0.9))
    for across in (-depth / 2, depth / 2):
        stop.box("stone", (x, (high + BELOW) / 2, z + across), (width, high - BELOW, 0.14))
    for along in (-width / 2, width / 2):
        stop.box("stone", (x + along, (high + BELOW) / 2, z), (0.14, high - BELOW, depth))
    stop.beam("metal", (x + 0.6, 1.45, z + 0.3), (x + 0.6, 1.45, PLANT["z0"]), 0.06)
    stop.solid((x, 0.8, z), (width + 0.14, 1.6, depth + 0.14))
