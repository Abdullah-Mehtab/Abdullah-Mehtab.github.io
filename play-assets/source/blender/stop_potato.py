# ABOUTME: The Potato Farm stop of /play: a small farm built from blocks, in our own colours and shapes.
# ABOUTME: Raised rows of soil and a water channel, plants from sprout to full grown, a hut, a scarecrow and a tree, on ground laid in blocks.
#
# Space: x to the right, y up, z towards the track, metres, seen from the end of the farm track.
# The one accent colour is the gold-brown of a potato. Everything is a block, on purpose.

import math

from stop_kit import BELOW, LAMP_LIGHT, WINDOW_LIGHT, Stop

FIELD = {"x0": -8.4, "x1": 1.6, "z0": -7.2, "z1": 0.4}
ROWS_Z = (-0.9, -2.5, -4.7, -6.3)
HUT = {"x0": 2.8, "x1": 6.4, "z0": -5.4, "z1": -2.0, "top": 2.8}


def build():
    stop = Stop("potato")
    stop.colour("soil", "#5b3a22")
    stop.colour("wet", "#3f2a1a")
    stop.colour("water", "#3f7fa8")
    stop.colour("leaf", "#62a23c")
    stop.colour("dark_leaf", "#417b2d")
    stop.colour("potato", "#d1a24a")
    stop.colour("wood", "#9b7243")
    stop.colour("plank", "#bb9058")
    stop.colour("thatch", "#5c4831")
    stop.colour("stone", "#9d9a92")
    stop.colour("metal", "#2a2a2e")
    stop.colour("yard", "#7d5f3d")
    stop.colour("daub", "#e9dfc6")
    stop.colour("eye", "#4a3018")
    stop.colour("russet", "#a9743c")
    stop.colour("glow_window", WINDOW_LIGHT[0], glow=WINDOW_LIGHT[1])
    stop.colour("glow_lamp", LAMP_LIGHT[0], glow=LAMP_LIGHT[1])

    field(stop)
    fence(stop)
    hut(stop)
    scarecrow(stop, -3.6, -3.6)
    crate(stop, 2.9, 1.6)
    lantern(stop, 0.9, 1.3)
    giant_potato(stop, 4.9, 3.2)
    counter_sign(stop, -4.6, 8.3, 1.0)
    stop.colour("path", "#958069")
    stop.colour("furrow", "#4a3220")
    stop.colour("log", "#6a5034")
    stop.colour("canopy", "#56994f")
    stop.colour("straw", "#d8b450")
    stop.colour("flower", "#e8c04a")
    grounds(stop)
    return stop


def field(stop):
    x0, x1 = FIELD["x0"] + 0.6, FIELD["x1"] - 0.6
    length = x1 - x0
    for z in ROWS_Z:
        stop.box("soil", ((x0 + x1) / 2, (0.28 + BELOW) / 2, z), (length, 0.28 - BELOW, 1.0))
        stop.box("wet", ((x0 + x1) / 2, 0.285, z), (length - 0.2, 0.01, 0.34))
    # The water channel down the middle, between stone edges, fed from a trough at one end.
    stop.box("stone", ((x0 + x1) / 2, (0.16 + BELOW) / 2, -3.6), (length, 0.16 - BELOW, 1.0))
    stop.box("water", ((x0 + x1) / 2, 0.165, -3.6), (length - 0.3, 0.02, 0.6))
    stop.box("plank", (x1 + 0.25, 0.45, -3.6), (0.5, 0.5, 1.0))
    stop.box("water", (x1 + 0.25, 0.71, -3.6), (0.34, 0.02, 0.8))

    # Plants at every stage: sprouts at one end of each row, full grown at the other.
    count = 9
    for line, z in enumerate(ROWS_Z):
        for index in range(count):
            x = x0 + (index + 0.5) * length / count
            stage = (index + line) * 4 // (count + len(ROWS_Z) - 1)
            if stage == 0:
                stop.box("leaf", (x, 0.37, z), (0.16, 0.18, 0.16))
            elif stage == 1:
                stop.box("leaf", (x, 0.45, z), (0.34, 0.34, 0.34))
                stop.box("dark_leaf", (x, 0.68, z), (0.18, 0.14, 0.18))
            elif stage == 2:
                stop.box("dark_leaf", (x, 0.5, z), (0.5, 0.44, 0.5))
                stop.box("leaf", (x, 0.8, z), (0.3, 0.2, 0.3))
            else:
                stop.box("dark_leaf", (x, 0.54, z), (0.62, 0.52, 0.62))
                stop.box("leaf", (x, 0.9, z), (0.36, 0.22, 0.36))
                # Full grown: the potatoes are pushing out of the soil.
                for dx, dz in ((0.36, 0.2), (-0.3, -0.28)):
                    stop.box("potato", (x + dx, 0.33, z + dz), (0.2, 0.14, 0.16))


def fence(stop):
    """A post and rail fence round the field, with a gap for a gate in the front."""
    x0, x1, z0, z1 = (FIELD[key] for key in ("x0", "x1", "z0", "z1"))
    gate = (-1.0, 1.0)

    def run(start, end):
        horizontal = start[1] == end[1]
        length = abs(end[0] - start[0]) if horizontal else abs(end[1] - start[1])
        posts = max(1, round(length / 1.8))
        for index in range(posts + 1):
            share = index / posts
            stop.box("wood", (start[0] + (end[0] - start[0]) * share, (1.1 + BELOW) / 2, start[1] + (end[1] - start[1]) * share), (0.2, 1.1 - BELOW, 0.2))
        for up in (0.45, 0.85):
            middle = ((start[0] + end[0]) / 2, up, (start[1] + end[1]) / 2)
            stop.box("plank", middle, (length, 0.14, 0.1) if horizontal else (0.1, 0.14, length))
        stop.solid(((start[0] + end[0]) / 2, 0.55, (start[1] + end[1]) / 2), (length, 1.1, 0.2) if horizontal else (0.2, 1.1, length))

    run((x0, z1), (gate[0], z1))
    run((gate[1], z1), (x1, z1))
    run((x0, z0), (x1, z0))
    run((x0, z0), (x0, z1))
    run((x1, z0), (x1, z1))
    # The gate stands open.
    stop.box("plank", (gate[0] - 0.05, 0.65, z1 + 0.85), (0.1, 0.7, 1.7))
    stop.box("wood", (gate[0] - 0.05, 0.65, z1 + 0.85), (0.14, 0.12, 1.9), pitch=0.38)


def hut(stop):
    """The farm hut: plank walls, a roof of stepped blocks, a door, a lit window, a chimney."""
    x0, x1, z0, z1, top = (HUT[key] for key in ("x0", "x1", "z0", "z1", "top"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    stop.box("daub", (centre_x, (top + BELOW) / 2, centre_z), (width, top - BELOW, depth), solid=True)
    stop.box("stone", (centre_x, (0.4 + BELOW) / 2, centre_z), (width + 0.2, 0.4 - BELOW, depth + 0.2))
    for x in (x0, x1):
        for z in (z0, z1):
            stop.box("wood", (x, top / 2 + 0.2, z), (0.3, top - 0.4, 0.3))
    # Logs along the top of every wall, and a post up the middle of the two walls the roads see, so the walls read as
    # daub set in a frame of logs, the way a block-built cottage is put together.
    for z in (z0, z1):
        stop.box("wood", (centre_x, top - 0.15, z), (width, 0.3, 0.3))
    for x in (x0, x1):
        stop.box("wood", (x, top - 0.15, centre_z), (0.3, 0.3, depth))
    stop.box("wood", (centre_x - 0.03, top / 2 + 0.2, z1), (0.3, top - 0.4, 0.3))
    stop.box("wood", (x1, top / 2 + 0.2, centre_z), (0.3, top - 0.4, 0.3))
    # The roof climbs in steps to a ridge, like a stair from each side.
    steps = 4
    for step in range(steps):
        inset = step * (width / 2 + 0.5) / steps
        stop.box("thatch", (centre_x, top + 0.2 + step * 0.4, centre_z), (width + 1.0 - 2 * inset, 0.4, depth + 0.8))
    stop.box("stone", (x1 - 0.9, top + 1.3, z0 + 0.9), (0.7, 2.2, 0.7))
    stop.box("metal", (x1 - 0.9, top + 2.44, z0 + 0.9), (0.8, 0.08, 0.8))
    stop.box("wood", (centre_x - 0.9, 1.25, z1 + 0.03), (1.0, 1.9, 0.08))
    stop.box("metal", (centre_x - 0.55, 1.2, z1 + 0.08), (0.1, 0.1, 0.04))
    stop.box("wood", (centre_x + 0.9, 1.7, z1 + 0.03), (1.1, 1.1, 0.06))
    stop.box("glow_window", (centre_x + 0.9, 1.7, z1 + 0.06), (0.86, 0.86, 0.02))
    stop.box("wood", (centre_x + 0.9, 1.7, z1 + 0.08), (0.08, 0.86, 0.02))
    stop.box("wood", (centre_x + 0.9, 1.7, z1 + 0.08), (0.86, 0.08, 0.02))
    stop.box("wood", (x0 - 0.03, 1.7, centre_z), (0.06, 1.1, 1.1))
    stop.box("glow_window", (x0 - 0.06, 1.7, centre_z), (0.02, 0.86, 0.86))
    stop.box("wood", (centre_x, 1.25, z0 - 0.03), (1.0, 1.9, 0.08))
    # Sacks and a barrel under the eaves at the back.
    stop.box("potato", (x0 + 0.6, 0.35, z0 - 0.5), (0.6, 0.7, 0.5))
    stop.box("potato", (x0 + 1.25, 0.25, z0 - 0.45), (0.5, 0.5, 0.45))
    stop.box("wood", (x1 - 0.5, 0.5, z0 - 0.5), (0.7, 1.0, 0.7))
    stop.box("metal", (x1 - 0.5, 0.75, z0 - 0.5), (0.74, 0.08, 0.74))


def giant_potato(stop, x, z):
    """A potato as tall as the car, built from blocks, on a block of soil: what the farm grows, at a size the
    road can read."""
    stop.box("soil", (x, (0.5 + BELOW) / 2, z), (2.6, 0.5 - BELOW, 2.2))
    # It lies on its side, longer than it is tall and lumpier at one end, with two green shoots breaking from
    # its top: upright and round it read as a biscuit.
    blocks = [((0.0, 1.25, 0.0), (2.6, 1.2, 1.5)), ((-1.45, 1.15, 0.05), (0.5, 0.8, 1.1)), ((1.5, 1.3, -0.05), (0.6, 0.9, 1.2)),
              ((0.3, 1.95, 0.0), (1.7, 0.3, 1.1)), ((0.1, 0.6, 0.05), (2.0, 0.25, 1.2)), ((0.0, 1.25, 0.8), (2.0, 0.8, 0.3)),
              ((0.1, 1.25, -0.8), (2.1, 0.85, 0.3))]
    for (dx, y, dz), size in blocks:
        stop.box("russet", (x + dx, y, z + dz), size)
    for dx, y in ((-0.7, 1.45), (0.85, 1.05)):
        stop.box("eye", (x + dx, y, z + 0.96), (0.12, 0.12, 0.04))
    for dx, tall in ((0.9, 0.5), (1.15, 0.32)):
        stop.box("leaf", (x + dx, 2.1 + tall / 2, z + 0.1), (0.14, tall, 0.14))
        stop.box("leaf", (x + dx + 0.12, 2.1 + tall, z + 0.1), (0.3, 0.1, 0.2))
    stop.solid((x, 1.1, z), (3.4, 2.2, 1.9))
    # A summoned potato pops out above the top of this one, clear of its solid box.
    stop.mark("spout", (x, 2.75, z))


def scarecrow(stop, x, z):
    """A scarecrow of blocks: a post, arms, a square head under a hat."""
    stop.box("wood", (x, (1.9 + BELOW) / 2, z), (0.14, 1.9 - BELOW, 0.14))
    stop.box("wood", (x, 1.45, z), (1.6, 0.12, 0.12))
    stop.box("plank", (x, 1.25, z), (0.6, 0.7, 0.3))
    stop.box("potato", (x, 1.95, z), (0.44, 0.44, 0.44))
    stop.box("thatch", (x, 2.2, z), (0.7, 0.08, 0.7))
    stop.box("thatch", (x, 2.36, z), (0.4, 0.26, 0.4))
    for dx in (-0.1, 0.1):
        stop.box("metal", (x + dx, 2.0, z + 0.225), (0.07, 0.07, 0.01))
    stop.solid((x, 1.0, z), (0.3, 2.0, 0.3))


def crate(stop, x, z):
    """A crate of potatoes by the gate, and a few that rolled off."""
    stop.box("wood", (x, (0.6 + BELOW) / 2, z), (1.1, 0.6 - BELOW, 0.9), solid=True)
    for up in (0.2, 0.45):
        stop.box("plank", (x, up, z), (1.14, 0.12, 0.94))
    for dx, dz, size in ((-0.3, -0.2, 0.26), (0.05, 0.15, 0.3), (0.32, -0.15, 0.24), (-0.1, -0.05, 0.22), (0.28, 0.22, 0.2)):
        stop.box("potato", (x + dx, 0.66, z + dz), (size, size * 0.7, size * 0.8), yaw=dx * 2)
    for dx, dz in ((0.9, 0.5), (1.2, -0.1)):
        stop.box("potato", (x + dx, 0.08, z + dz), (0.26, 0.18, 0.2), yaw=dz)


def counter_sign(stop, x, z, yaw):
    """A board on two posts on the grass past the end of the track, turned to face whoever drives in. The game writes
    on it how many potatoes have been grown; the board here is blank. The track comes in from the right, so the sign
    stands to the left of its end, clear of the track and its verge."""
    across = (math.cos(yaw), -math.sin(yaw))
    out = (math.sin(yaw), math.cos(yaw))

    def at(along, forward):
        return x + across[0] * along + out[0] * forward, z + across[1] * along + out[1] * forward

    # The posts stand behind the board, so the whole board and the face on it show from the front.
    for along in (-0.85, 0.85):
        px, pz = at(along, -0.11)
        stop.box("wood", (px, (2.5 + BELOW) / 2, pz), (0.16, 2.5 - BELOW, 0.16), yaw=yaw)
    bx, bz = at(0, 0.02)
    stop.box("plank", (bx, 1.85, bz), (2.1, 1.15, 0.1), yaw=yaw)
    stop.box("wood", (bx, 2.48, bz), (2.3, 0.1, 0.16), yaw=yaw)
    stop.solid((x, 1.25, z), (2.0, 2.5, 0.24), yaw)
    stop.keep_clear(x - 1.8, x + 1.8, z - 1.8, z + 1.8)
    # The face the number is drawn on stands a little proud of the board.
    fx, fz = at(0, 0.08)
    stop.mark("counter", (fx, 1.85, fz), (1.9, 0.95), yaw)


def lantern(stop, x, z):
    """A lantern on a post beside the gate."""
    stop.box("wood", (x, (2.2 + BELOW) / 2, z), (0.16, 2.2 - BELOW, 0.16))
    stop.box("wood", (x + 0.3, 2.1, z), (0.6, 0.12, 0.12))
    stop.box("metal", (x + 0.5, 1.98, z), (0.04, 0.14, 0.04))
    stop.box("glow_lamp", (x + 0.5, 1.75, z), (0.26, 0.3, 0.26))
    stop.box("metal", (x + 0.5, 1.92, z), (0.34, 0.05, 0.34))
    stop.solid((x, 1.1, z), (0.24, 2.2, 0.24))


# ---- the grounds ------------------------------------------------------------------------------------------------
# The farm's ground is laid in whole blocks a metre square, the way a block-built world is made, so wherever it meets
# the grass its edge steps. A run of blocks is (x0, z0, x1, z1). Runs of one ground overlap where that is simpler:
# they are one colour on a level plot, so the overlap cannot be seen.

# Trodden path blocks in the farm track's own colour, carrying the track on from where it ends: a wide place in front
# of the gate where a cart turns, frayed a block at a time where wheels and feet stray, then a walk past the lantern
# and the crate to the hut door. The corner at (0, 8) stops 0.37 m short of the square end of the track, and no run
# reaches the track or its verge. This is not an apron: build_island.py runs an apron out to a paved road, and this
# stop faces a dirt one.
PATH_RUNS = [(-3, 8, -1, 9), (-4, 6, 0, 8), (-5, 6, -4, 7), (-5, 3, 2, 6), (-6, 4, -5, 5), (2, 3, 3, 6),
             (-2, 1, 2, 3), (-3, 2, -2, 3), (-1, 0, 4.2, 1), (3.2, -1.9, 4.2, 0)]
# Packed earth round the hut, where the work is done: the dooryard, the side the straw is stacked on, the back yard
# by the sacks and the barrel, and a worn spur out of the back door.
YARD_RUNS = [(1, -7, 7, 2), (2, 2, 4, 3), (7, -7, 8, -2), (4, -8, 6, -7), (4, -9, 5, -8)]
# The farm's own tree, beside the hut's front corner on the side of the main road, where the island plants no tree.
OAK = (8.6, -2.4)


def grounds(stop):
    """The farm's ground and what stands on it outside the field: the yard, the path across it, the tilled field, a
    step to the door, a bed under the window, straw against the wall and a tree of blocks."""
    # Each ground lies over the one laid before it: the path over the yard, the field over both where they run in
    # under its fence.
    for name, runs in (("yard", YARD_RUNS), ("path", PATH_RUNS)):
        for x0, z0, x1, z1 in runs:
            stop.patch(name, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
        stop.drives_like(name, "dirt")
    # The field is tilled farmland, darker than its raised rows, so it reads as ridges and furrows.
    x0, x1, z0, z1 = (FIELD[key] for key in ("x0", "x1", "z0", "z1"))
    stop.patch("furrow", [(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
    stop.drives_like("furrow", "dirt")
    # No grass in the field or round the hut. Behind each, the rectangle runs a metre past the ground, no further than
    # the ground's own grass margin reaches, so it shows nothing more and keeps the island's trees a metre further back.
    stop.keep_clear(x0, x1, z0 - 1.0, z1)
    stop.keep_clear(1.0, 8.0, -8.0, -2.0)

    door_step(stop)
    flower_bed(stop)
    hay_stack(stop)
    oak(stop, *OAK)


def door_step(stop):
    """A stone step up to the hut door, whose sill is on the plinth, 0.4 m above the yard."""
    door_x = (HUT["x0"] + HUT["x1"]) / 2 - 0.9
    stop.box("stone", (door_x, (0.2 + BELOW) / 2, HUT["z1"] + 0.3), (1.0, 0.2 - BELOW, 0.4), solid=True)


def flower_bed(stop):
    """A bed under the front window, from the post beside the door to the corner post and a block deep, edged with
    logs: two leaf blocks and two dandelions, the one garden the farmhouse keeps."""
    x0, x1 = (HUT["x0"] + HUT["x1"]) / 2 + 0.15, HUT["x1"] + 0.05
    back, front = HUT["z1"] + 0.1, HUT["z1"] + 1.0
    middle = (x0 + x1) / 2
    stop.box("log", (middle, (0.3 + BELOW) / 2, front - 0.1), (x1 - x0, 0.3 - BELOW, 0.2))
    for x in (x0 + 0.1, x1 - 0.1):
        stop.box("log", (x, (0.3 + BELOW) / 2, back + 0.35), (0.2, 0.3 - BELOW, 0.7))
    stop.box("soil", (middle, (0.24 + BELOW) / 2, back + 0.35), (x1 - x0 - 0.4, 0.24 - BELOW, 0.7))
    stop.box("canopy", (x0 + 0.45, 0.49, back + 0.25), (0.5, 0.5, 0.5))
    stop.box("leaf", (x1 - 0.55, 0.56, back + 0.38), (0.64, 0.64, 0.6))
    for x in (x0 + 0.31, x0 + 0.75):
        stop.box("leaf", (x, 0.38, front - 0.28), (0.05, 0.28, 0.05))
        stop.box("flower", (x, 0.56, front - 0.28), (0.14, 0.1, 0.14))
    stop.solid((middle, 0.3, (back + front) / 2), (x1 - x0, 0.6, front - back))


def hay_stack(stop):
    """Straw in bales against the side of the hut that faces the main road, kept to mulch the rows and to cover the
    stored potatoes against frost: three in a row and a fourth on the last, each tied round its middle."""
    x, front = HUT["x1"] + 0.65, HUT["z1"]
    for along, bottom, top in ((0.6, BELOW, 0.9), (1.55, BELOW, 0.9), (2.5, BELOW, 0.9), (2.5, 0.9, 1.8)):
        stop.box("straw", (x, (bottom + top) / 2, front - along), (0.9, top - bottom, 0.9))
        stop.box("thatch", (x, top - 0.45, front - along), (0.94, 0.12, 0.94))
    stop.solid((x, 0.45, front - 1.075), (0.9, 0.9, 1.85))
    stop.solid((x, 0.9, front - 2.5), (0.9, 1.8, 0.9))


def oak(stop, x, z):
    """A tree of blocks, as a block-built world grows one: a square trunk, two broad layers of leaves with their
    corners left out, a narrower layer and a cross on top. Two corners are filled, one low and one high, so the crown
    is not regular. Only the trunk is solid: the crown starts 4 m up."""
    stop.box("log", (x, (4.4 + BELOW) / 2, z), (0.9, 4.4 - BELOW, 0.9), solid=True)
    for size in ((5.0, 2.0, 3.0), (3.0, 2.0, 5.0)):
        stop.box("canopy", (x, 5.0, z), size)
    stop.box("canopy", (x - 2.0, 4.5, z - 2.0), (1.0, 1.0, 1.0))
    stop.box("canopy", (x + 2.0, 5.5, z + 2.0), (1.0, 1.0, 1.0))
    stop.box("leaf", (x, 6.5, z), (3.0, 1.0, 3.0))
    for size in ((3.0, 1.0, 1.0), (1.0, 1.0, 3.0)):
        stop.box("leaf", (x, 7.5, z), size)
