# ABOUTME: The Circuit stop of /play: pit garages, a timing tower with a glazed control room, and a gantry of start lights.
# ABOUTME: A pit lane behind a pit wall and red and white kerbs, a chequered line, tyres and a flag say the lap is timed here.
#
# Space: x to the right, y up, z towards the road, metres, seen from the road looking at the garages.
# The one accent colour is racing red; the chequers are plain black and white, and on the ground white on tarmac.

import math

from stop_kit import BELOW, WINDOW_LIGHT, Stop, flat, flat_roof, on_wall

PITS = {"x0": -8.5, "x1": 2.0, "z0": -6.5, "z1": -1.0, "top": 3.7}
TOWER = {"x0": 2.0, "x1": 5.4, "z0": -6.0, "z1": -1.6, "top": 6.2}
GANTRY_X = 7.6
# The pit lane. A lap passes the stop from right to left, so the lane leaves the loop at the right-hand end, runs
# in front of the garages behind a pit wall and rejoins the loop at the left-hand end. Either end is a way in from
# the loop, seven metres wide with nothing standing in it.
APRON_BACK = -1.7      # the back edge of the lane, under the fronts of the garages and the tower
WORK_LINE = 3.4        # between the working lane in front of the garages and the fast lane
WALL_Z = 8.0           # the middle of the pit wall
WALL_HALF = 10.6       # the pit wall runs this far either side of the middle
ENTRY = (13.0, 20.0)   # where the lane leaves the loop
EXIT = (-19.0, -12.0)  # where it rejoins the loop
MOUTH_Z = 7.8          # the line from which each end runs straight out to the loop's verge


def build():
    stop = Stop("circuit")
    stop.colour("wall", "#ecebe6")
    stop.colour("panel", "#31343b")
    stop.colour("stone", "#a9a8a3")
    stop.colour("trim", "#f6f5f0")
    stop.colour("roof", "#474b53")
    stop.colour("metal", "#1f2025")
    stop.colour("steel", "#70767e")
    stop.colour("red", "#d2271c")
    stop.colour("glow_window", WINDOW_LIGHT[0], glow=WINDOW_LIGHT[1])
    stop.colour("glow_inside", "#ffb469", glow=1.15)
    stop.colour("glow_red", "#ff2a18", glow=4.5)
    # Ground: the lane's tarmac, mown run-off, kerb red and white paint.
    stop.colour("tarmac", "#64666d")
    stop.colour("runoff", "#55935a")
    stop.colour("kerb_red", "#d2271c")
    stop.colour("paint", "#ece9e1")

    garages(stop)
    tower(stop)
    gantry(stop)
    flag(stop, -10.2, 0.6)
    tool_cart(stop, -4.6, 0.3)
    grounds(stop)
    return stop


def garages(stop):
    x0, x1, z0, z1, top = (PITS[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("wall", (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth), solid=True)
    stop.box("stone", (centre_x, (0.12 + BELOW) / 2, centre_z), (width + 0.3, 0.12 - BELOW, depth + 0.3))
    stop.box("red", (centre_x, top - 0.28, centre_z), (width + 0.1, 0.3, depth + 0.1))
    flat_roof(stop, x0, x1, z0, z1, top, height=0.2, cap="steel")
    # A rail round the roof, which is where a lap is watched from.
    for index in range(8):
        x = x0 + 0.3 + index * (width - 0.6) / 7
        stop.box("steel", (x, top + 0.75, z1 - 0.2), (0.05, 1.1, 0.05))
    stop.beam("steel", (x0 + 0.3, top + 1.28, z1 - 0.2), (x1 - 0.3, top + 1.28, z1 - 0.2), 0.06)
    stop.beam("steel", (x0 + 0.3, top + 0.8, z1 - 0.2), (x1 - 0.3, top + 0.8, z1 - 0.2), 0.04)

    front, back, left = ("front", z1), ("back", z0), ("left", x0)
    # Three garage doors. The middle one is up, with the lit garage and its racks showing; the others are down.
    for index, along in enumerate((-6.8, -3.3, 0.2)):
        stop.box("panel", on_wall(front, along, 1.5, 0.02), (3.0, 3.0, 0.05))
        if index == 1:
            stop.box("glow_inside", on_wall(front, along, 1.25, 0.05), (2.8, 2.4, 0.02))
            for up in (0.7, 1.4, 2.1):
                stop.box("metal", on_wall(front, along + 0.7, up, 0.07), (1.1, 0.07, 0.02))
            stop.box("metal", on_wall(front, along + 0.7, 1.25, 0.07), (0.07, 2.4, 0.02))
            for dx in (0.4, 0.75, 1.05):
                stop.frustum("metal", on_wall(front, along + dx, 1.62, 0.07), on_wall(front, along + dx, 1.62, 0.09), 0.14, sides=8)
            stop.box("metal", on_wall(front, along - 0.8, 0.5, 0.07), (0.8, 0.9, 0.02))
            stop.box("steel", on_wall(front, along, 2.7, 0.07), (2.8, 0.55, 0.05))
        else:
            stop.box("steel", on_wall(front, along, 1.45, 0.05), (2.8, 2.8, 0.04))
            for slat in range(9):
                stop.box("panel", on_wall(front, along, 0.25 + slat * 0.31, 0.075), (2.8, 0.03, 0.02))
        stop.box("red", on_wall(front, along, 3.08, 0.06), (3.1, 0.1, 0.08))
    # Back, on the paddock: a door, the middle garage's shutter rolled up on its lit bay, a high window, and steps up
    # to the roof.
    stop.box("panel", on_wall(back, -6.8, 1.15, 0.03), (1.1, 2.2, 0.06))
    stop.box("panel", on_wall(back, -3.3, 1.45, 0.02), (2.6, 2.9, 0.05))
    stop.box("glow_inside", on_wall(back, -3.3, 1.2, 0.05), (2.4, 2.3, 0.02))
    for up in (0.8, 1.5):
        stop.box("metal", on_wall(back, -3.9, up, 0.07), (1.0, 0.07, 0.02))
    stop.box("metal", on_wall(back, -3.9, 1.15, 0.07), (0.07, 2.2, 0.02))
    stop.box("steel", on_wall(back, -3.3, 2.62, 0.07), (2.4, 0.45, 0.05))
    stop.box("red", on_wall(back, -3.3, 3.08, 0.06), (2.7, 0.1, 0.08))
    stop.box("panel", on_wall(back, -1.0, 2.6, 0.02), (1.7, 0.8, 0.05))
    stop.box("glow_window", on_wall(back, -1.0, 2.6, 0.05), (1.5, 0.6, 0.02))
    for step in range(10):
        stop.box("steel", (x0 - 0.5, 0.2 + step * 0.36, z0 + 0.4 + step * 0.42), (0.9, 0.06, 0.42))
    for z, height in ((z0 + 0.2, 0.0), (z0 + 4.4, top)):
        stop.beam("steel", (x0 - 0.95, BELOW, z), (x0 - 0.95, height + 1.1, z), 0.05)
    stop.beam("steel", (x0 - 0.95, 1.1, z0 + 0.2), (x0 - 0.95, top + 1.1, z0 + 4.4), 0.05)
    stop.beam("steel", (x0 - 0.5, BELOW, z0 + 0.2), (x0 - 0.5, top, z0 + 4.4), 0.1)
    stop.solid((x0 - 0.5, top / 2, z0 + 2.3), (1.0, top, 4.4))
    stop.box("panel", on_wall(left, -2.2, 2.4, 0.02), (0.05, 0.8, 1.6))
    stop.box("glow_window", on_wall(left, -2.2, 2.4, 0.05), (0.02, 0.6, 1.4))


def tower(stop):
    """The timing tower: a slim shaft, a band of chequers, and a control room with glass all round that
    overhangs it, under a flat cap."""
    x0, x1, z0, z1, top = (TOWER[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("wall", (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth), solid=True)
    stop.box("red", (centre_x, 1.6, z1 + 0.03), (0.9, 3.2, 0.06))
    stop.box("panel", (centre_x, 1.15, z1 + 0.05), (0.8, 2.1, 0.06))
    # Chequers round the top of the shaft.
    size = 0.42
    for rank in range(2):
        for index in range(int(width / size)):
            colour = "metal" if (index + rank) % 2 == 0 else "trim"
            for z in (z1 + 0.02, z0 - 0.02):
                stop.box(colour, (x0 + (index + 0.5) * size + 0.02, top - 0.3 - rank * size, z), (size, size, 0.04))
        for index in range(int(depth / size)):
            colour = "metal" if (index + rank) % 2 == 0 else "trim"
            stop.box(colour, (x1 + 0.02, top - 0.3 - rank * size, z0 + (index + 0.5) * size + 0.1), (0.04, size, size))
    # The control room.
    room_low, room_top, over = top, top + 2.6, 0.7
    stop.box("panel", (centre_x, room_low + 0.25, centre_z), (width + 2 * over, 0.5, depth + 2 * over))
    stop.box("glow_window", (centre_x, room_low + 1.4, centre_z), (width + 2 * over - 0.1, 1.8, depth + 2 * over - 0.1))
    for sx in (-1, 1):
        for sz in (-1, 1):
            stop.box("metal", (centre_x + sx * (width / 2 + over - 0.04), room_low + 1.4, centre_z + sz * (depth / 2 + over - 0.04)), (0.1, 1.8, 0.1))
    for offset in (-1.2, 0.0, 1.2):
        for z in (centre_z + depth / 2 + over, centre_z - depth / 2 - over):
            stop.box("metal", (centre_x + offset, room_low + 1.4, z), (0.06, 1.8, 0.04))
    stop.box("roof", (centre_x, room_top - 0.2, centre_z), (width + 2 * over + 0.7, 0.2, depth + 2 * over + 0.7))
    stop.box("red", (centre_x, room_top - 0.05, centre_z), (width + 2 * over + 0.5, 0.1, depth + 2 * over + 0.5))
    stop.frustum("metal", (centre_x + 0.8, room_top, centre_z), (centre_x + 0.8, room_top + 2.4, centre_z), 0.03, 0.012, sides=5)
    stop.frustum("steel", (centre_x - 0.6, room_top, centre_z - 0.5), (centre_x - 0.6, room_top + 0.7, centre_z - 0.5), 0.05, sides=6)
    stop.frustum("trim", (centre_x - 0.6, room_top + 0.7, centre_z - 0.5), (centre_x - 0.45, room_top + 0.9, centre_z - 0.2), 0.1, 0.45, sides=10)


def gantry(stop):
    """A beam across the pull-in on two posts, carrying five red start lights."""
    near, far, height = 0.2, 9.4, 5.2
    for z in (near, far):
        stop.box("steel", (GANTRY_X, (height + BELOW) / 2, z), (0.3, height - BELOW, 0.3), solid=True)
        stop.box("red", (GANTRY_X, 0.6, z), (0.34, 1.0, 0.34))
        stop.beam("steel", (GANTRY_X, height - 1.2, z), (GANTRY_X, height, z + (1.1 if z == near else -1.1)), 0.12)
    stop.box("steel", (GANTRY_X, height + 0.2, (near + far) / 2), (0.4, 0.4, far - near + 0.6))
    stop.box("panel", (GANTRY_X, height - 0.5, (near + far) / 2), (0.3, 0.8, 4.6))
    for index in range(5):
        z = (near + far) / 2 - 1.76 + index * 0.88
        for side in (-1, 1):
            stop.frustum("glow_red", (GANTRY_X + side * 0.15, height - 0.5, z), (GANTRY_X + side * 0.19, height - 0.5, z), 0.26, sides=10)
    for z in ((near + far) / 2 - 2.0, (near + far) / 2 + 2.0):
        stop.beam("steel", (GANTRY_X, height, z), (GANTRY_X, height - 0.2, z), 0.08)


def flag(stop, x, z):
    """A chequered flag, stiff in the wind, on a pole."""
    stop.frustum("steel", (x, BELOW, z), (x, 6.6, z), 0.07, 0.04, sides=8)
    size = 0.36
    for column in range(5):
        for line in range(4):
            wave = math.sin(column * 0.9) * 0.1
            stop.box("metal" if (column + line) % 2 == 0 else "trim", (x + 0.1 + (column + 0.5) * size, 6.4 - (line + 0.5) * size, z + wave), (size, size, 0.04), yaw=-0.25 * math.cos(column * 0.9))
    stop.solid((x, 1.5, z), (0.3, 3.0, 0.3))


def tyres(stop, x, z, count):
    """A stack of tyres, the top one painted red."""
    for index in range(count):
        colour = "red" if index == count - 1 else "metal"
        stop.frustum(colour, (x, index * 0.24, z), (x, index * 0.24 + 0.22, z), 0.36, sides=10)
        stop.frustum("panel", (x, index * 0.24 + 0.22, z), (x, index * 0.24 + 0.225, z), 0.2, sides=8)
    stop.solid((x, count * 0.12, z), (0.74, count * 0.24, 0.74))


def tool_cart(stop, x, z):
    """A red tool chest on wheels and a trolley jack, left out in front of the open garage."""
    stop.box("red", (x, 0.62, z), (0.9, 0.8, 0.5), solid=True)
    for up in (0.4, 0.62, 0.84):
        stop.box("metal", (x, up, z + 0.255), (0.8, 0.03, 0.02))
    for dx in (-0.36, 0.36):
        stop.frustum("metal", (x + dx, 0.11, z - 0.2), (x + dx, 0.11, z + 0.2), 0.11, sides=8)
    stop.box("steel", (x + 1.5, 0.12, z + 0.5), (1.0, 0.14, 0.34), yaw=0.4)
    stop.beam("steel", (x + 1.1, 0.2, z + 0.67), (x + 0.7, 0.95, z + 0.84), 0.05)


def grounds(stop):
    """The ground of the pits. The pit lane leaves the loop at the right-hand end, where a lap arrives, runs in front
    of the garages and rejoins the loop at the left-hand end; a pit wall keeps it from the loop, with mown run-off
    and red and white kerbs on the loop's side. Behind the garages is the paddock, reached by a drive round the
    left-hand end, where the team's van stands."""
    # Ground laid later is drawn over ground laid earlier, so it goes down in this order: tarmac, run-off, kerb red,
    # white paint.
    # The lane: the working lane in front of the garages and the tower, and the fast lane beside the wall.
    lane_front = WALL_Z - 0.3
    middle = (APRON_BACK + lane_front) / 2
    stop.path("tarmac", [(-11.0, middle), (8.6, middle)], lane_front - APRON_BACK)
    # The entry sweeps out from beyond the gantry to the loop, wide enough for a car turning in.
    stop.patch("tarmac", [(8.2, APRON_BACK), (9.3, -1.5), (10.1, -0.8), (10.7, 0.5), (11.3, 1.8), (12.4, 2.8),
                          (14.3, 3.5), (16.4, 4.1), (18.2, 5.0), (19.4, 6.1), (19.9, 7.1), (ENTRY[1], MOUTH_Z + 0.1),
                          (8.2, MOUTH_Z + 0.1)])
    # The exit, the drive down past the flag and the stairs, and the paddock behind the garages, in one piece.
    stop.patch("tarmac", [(-10.6, MOUTH_Z + 0.1), (EXIT[0], MOUTH_Z + 0.1), (-18.8, 6.9), (-18.1, 5.8), (-16.9, 4.8),
                          (-15.6, 3.9), (-15.0, 2.6), (-15.0, -10.8), (-14.5, -12.6), (-12.8, -13.6), (-10.5, -13.9),
                          (2.6, -13.7), (4.6, -13.0), (5.6, -11.8), (5.8, -10.0), (5.8, -5.9), (-10.6, -5.9)])
    for x0, x1 in (ENTRY, EXIT):
        stop.apron("tarmac", x0, x1, MOUTH_Z)

    # Between the two ends of the lane: mown run-off from the wall to the kerbs, following the bend of the loop, and
    # kerbs along the loop's edge, red and white in turns with red at both ends.
    stop.path("runoff", [(EXIT[1], 9.1), (-6.0, 9.5), (0.0, 9.65), (6.0, 9.55), (ENTRY[0], 9.15)], 2.9)
    stop.apron("kerb_red", EXIT[1], ENTRY[0], 9.6, edge=0.9)
    stripe = (ENTRY[0] - EXIT[1]) / 21
    for index in range(1, 21, 2):
        stop.apron("paint", EXIT[1] + index * stripe, EXIT[1] + (index + 1) * stripe, 9.6, edge=0.9)

    # The start line under the gantry, across both lanes: white squares, with the tarmac for the dark ones.
    size = 0.6
    for rank in range(2):
        for index in range(rank, 14, 2):
            x, z = GANTRY_X - size + rank * size, -0.9 + index * size
            stop.patch("paint", [(x, z), (x + size, z), (x + size, z + size), (x, z + size)])
    # The line between the working lane and the fast lane, and a box in front of each garage door.
    stop.path("paint", [(-10.4, WORK_LINE), (GANTRY_X - size, WORK_LINE)], 0.15)
    for door in (-6.8, -3.3, 0.2):
        for side in (-1, 1):
            stop.path("paint", [(door + side * 1.4, -0.7), (door + side * 1.4, WORK_LINE)], 0.15)

    pit_wall(stop)
    # A set of four tyres against the pier beside the open garage, ready for the car.
    tyres(stop, -1.55, -0.4, 4)
    team_van(stop, -8.4, -10.7, math.pi + 0.08)
    # Only the paddock is kept clear: it marks the back of the plot, so the island's trees stand behind it, and the
    # lawn round the lane keeps its grass.
    stop.keep_clear(-14.0, 4.5, -12.6, -6.0)


def pit_wall(stop):
    """A low concrete wall between the fast lane and the loop, sloped like a racing barrier and capped in red, with a
    cushion of tyres at its nose, which faces the laps coming along the loop."""
    section = [(-0.3, BELOW), (0.3, BELOW), (0.3, 0.1), (0.1, 0.86), (-0.1, 0.86), (-0.3, 0.1)]
    stop.prism("stone", [(WALL_Z + across, up) for across, up in section], -WALL_HALF, WALL_HALF, axis="x")
    stop.box("red", (0.0, 0.9, WALL_Z), (2 * WALL_HALF + 0.02, 0.08, 0.24))
    stop.solid((0.0, 0.45, WALL_Z), (2 * WALL_HALF, 0.9, 0.6))
    for offset, count in ((0.4, 3), (1.12, 3), (1.84, 2)):
        tyres(stop, WALL_HALF + offset, WALL_Z, count)


def team_van(stop, x, z, yaw):
    """The team's van in the paddock, its ramp down behind it: how the car and its tyres came to the circuit."""
    c, s = math.cos(yaw), math.sin(yaw)

    def at(along, up, across):
        # A point of the van: along it from its middle towards the cab, up, and across it.
        return (x + along * c + across * s, up, z - along * s + across * c)

    stop.box("roof", at(-0.7, 2.0, 0.0), (5.8, 2.5, 2.3), yaw=yaw)
    stop.box("red", at(-0.94, 1.5, 0.0), (5.28, 0.3, 2.34), yaw=yaw)
    stop.box("metal", at(-3.62, 1.9, 0.0), (0.04, 2.2, 2.0), yaw=yaw)
    stop.box("roof", at(2.725, 1.575, 0.0), (2.05, 1.75, 2.16), yaw=yaw)
    stop.box("metal", at(3.76, 1.95, 0.0), (0.04, 0.8, 1.9), yaw=yaw)
    for side in (-1, 1):
        stop.box("metal", at(2.9, 1.95, side * 1.09), (1.2, 0.7, 0.03), yaw=yaw)
    stop.box("steel", at(3.8, 0.55, 0.0), (0.12, 0.3, 2.2), yaw=yaw)
    stop.box("steel", at(-4.6, 0.375, 0.0), (2.14, 0.06, 1.9), yaw=yaw, roll=math.atan2(0.75, 2.0))
    for along in (-2.4, 2.6):
        for side in (-1, 1):
            stop.frustum("metal", at(along, 0.38, side * 0.86), at(along, 0.38, side * 1.14), 0.38, sides=8)
    stop.solid(at(0.1, 1.625, 0.0), (7.4, 3.25, 2.3), yaw)
