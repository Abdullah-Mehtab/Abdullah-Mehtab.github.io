# ABOUTME: The Never-Ending List stop of /play: a small studio with a list on a roll of paper that never stops unrolling.
# ABOUTME: The paper comes off a roll on the roof, down the wall and out across the lawn, row after row of boxes to tick.
#
# Space: x to the right, y up, z towards the road, metres, seen from the road looking at the studio window.
# The one accent colour is the yellow of a pencil and a sticky note.

import math

from stop_kit import BELOW, FLOOR, KERB, WINDOW_LIGHT, Stop, on_wall, rounded, walls, window

STUDIO = {"x0": -6.0, "x1": 4.0, "z0": -6.0, "z1": 0.0, "back": 3.7, "front": 5.5}
PAPER_X, PAPER_WIDTH = -4.45, 3.2   # the sheet hangs at the left end of the front, clear of the door step
ROLL = 1.5    # the radius of the roll of paper lying on the roof: big enough to stand above the roofline from the road
ROW = 0.58
K = PAPER_WIDTH / 2.4   # the rows of the list are drawn to the width of the sheet
# The two edges of the drive, from the studio's front out to the road. The drive is laid to the same rounded line
# as the kerbs along its edges, so the paving and its kerbs cannot part.
LEFT_KERB = [(-2.65, 0.25), (-2.65, 2.6), (-2.3, 4.4), (-1.4, 5.9), (-0.7, 7.5), (-0.7, 9.2), (-1.6, 10.3), (-1.6, 11.75)]
RIGHT_KERB = [(3.9, 0.25), (4.25, 1.4), (5.0, 2.9), (5.9, 3.75), (6.6, 4.4), (6.9, 6.2), (7.3, 8.2), (7.9, 9.4),
              (8.8, 10.3), (8.8, 11.75)]


def build():
    stop = Stop("todo")
    stop.colour("wall", "#46548f")
    stop.colour("kerb", KERB)
    stop.colour("brick", "#8c5a3c")
    stop.colour("stone", "#b4aea2")
    stop.colour("trim", "#fbfaf4")
    stop.colour("roof", "#474b54")
    stop.colour("metal", "#26272d")
    stop.colour("wood", "#c9a06a")
    stop.colour("yellow", "#f2c12e")
    stop.colour("lawn", "#5a8442")
    stop.colour("paviors", "#9c6a4f")
    stop.colour("bed", "#5f4637")
    stop.colour("shrub", "#5a8f5c")
    stop.colour("bloom", "#e2b93b")
    stop.colour("glow_window", WINDOW_LIGHT[0], glow=WINDOW_LIGHT[1])
    # A ticked box is filled with yellow marker ink, which stays yellow in shade.
    stop.colour("glow_tick", "#ffc61e", glow=0.95)

    studio(stop)
    paper_roll(stop)
    pencil(stop)
    grounds(stop)
    return stop


def studio(stop):
    x0, x1, z0, z1, back, front = (STUDIO[key] for key in ("x0", "x1", "z0", "z1", "back", "front"))
    centre_x, centre_z, width, depth = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    walls(stop, x0, x1, z0, z1, back)
    # One roof plane, high at the front for the tall window and low at the back.
    stop.prism("wall", [(z0, back), (z1, back), (z1, front)], x0, x1, axis="x")
    slope = math.atan2(front - back, depth)
    stop.box("roof", (centre_x, (front + back) / 2 + 0.12, centre_z), (width + 0.8, 0.14, math.hypot(depth, front - back) + 0.9), pitch=-slope)
    stop.box("trim", (centre_x, front + 0.02, z1 + 0.42), (width + 0.8, 0.2, 0.1))

    # The studio window: a wall of lit glass in panes, with notes stuck all over the inside of it.
    wall = ("front", z1)
    glass_x, glass_w, sill, glass_h = 1.2, 4.8, FLOOR + 0.8, 3.7
    stop.box("glow_window", on_wall(wall, glass_x, sill + glass_h / 2, 0.02), (glass_w, glass_h, 0.04))
    for index in range(5):
        stop.box("metal", on_wall(wall, glass_x - glass_w / 2 + index * glass_w / 4, sill + glass_h / 2, 0.05), (0.08, glass_h, 0.06))
    for up in (0.0, 1.3, 2.5, glass_h):
        stop.box("metal", on_wall(wall, glass_x, sill + up, 0.05), (glass_w + 0.08, 0.08, 0.06))
    notes = [(-1.9, 0.5, 0), (-1.5, 0.95, 1), (-0.9, 0.4, 0), (-0.4, 1.9, 0), (0.1, 1.6, 1), (0.6, 2.1, 0), (1.3, 0.6, 0), (1.7, 1.0, 0),
             (2.2, 1.8, 1), (0.9, 2.95, 0), (-1.6, 2.9, 0), (2.4, 3.1, 0), (-0.2, 0.75, 1), (1.9, 0.35, 0)]
    for index, (dx, up, pale) in enumerate(notes):
        stop.box("trim" if pale else "yellow", on_wall(wall, glass_x + dx * 0.85, sill + up + 0.2, 0.045), (0.3, 0.3, 0.012), roll=(index % 5 - 2) * 0.06)
    # The door, beside the window.
    stop.box("metal", on_wall(wall, -1.85, FLOOR + 1.15, 0.03), (1.2, 2.3, 0.06))
    stop.box("yellow", on_wall(wall, -1.85, FLOOR + 1.1, 0.07), (1.0, 2.1, 0.04))
    stop.box("glow_window", on_wall(wall, -1.85, FLOOR + 1.6, 0.1), (0.5, 0.7, 0.02))
    stop.box("stone", (-1.85, (FLOOR + BELOW) / 2, z1 + 0.5), (1.6, FLOOR - BELOW, 1.0))

    window(stop, ("right", x1), -1.8, FLOOR + 1.0, 1.3, 1.7)
    window(stop, ("right", x1), -4.2, FLOOR + 1.0, 1.3, 1.7)
    window(stop, ("left", x0), -3.0, FLOOR + 1.0, 1.3, 1.7)
    for along in (-3.6, -0.6):
        window(stop, ("back", z0), along, FLOOR + 1.5, 1.4, 1.1)
    # The back: a door up one step, a cooling unit on the wall, two bins.
    stop.box("metal", on_wall(("back", z0), 2.5, FLOOR + 1.1, 0.04), (1.1, 2.2, 0.06))
    stop.box("stone", (2.5, (FLOOR + BELOW) / 2, z0 - 0.45), (1.5, FLOOR - BELOW, 0.9))
    stop.box("stone", on_wall(("back", z0), -5.0, 2.6, 0.3), (1.0, 0.7, 0.6))
    for x in (-1.7, -0.7):
        stop.box("roof", (x, (1.1 + BELOW) / 2, z0 - 0.5), (0.8, 1.1 - BELOW, 0.8))
        stop.box("metal", (x, 1.14, z0 - 0.5), (0.86, 0.08, 0.86))
    stop.solid((-1.2, 0.55, z0 - 0.5), (1.9, 1.1, 0.9))


def row(stop, centre, ticked, tilt=None):
    """One line of the list: a box to tick, filled yellow if it has been, and a stroke where the task is written.
    With no tilt the row is on the hanging sheet, facing the road; with one it lies on the sheet on the ground."""
    x, y, z = centre
    if tilt is None:
        stop.box("metal", (x - 0.82 * K, y, z + 0.004), (0.26 * K, 0.26 * K, 0.012))
        stop.box("glow_tick" if ticked else "trim", (x - 0.82 * K, y, z + 0.012), (0.17 * K, 0.17 * K, 0.012))
        stop.box("metal", (x + 0.26 * K, y, z + 0.004), (1.44 * K, 0.07, 0.012))
    else:
        stop.box("metal", (x - 0.82 * K, y + 0.004, z), (0.26 * K, 0.012, 0.26 * K), pitch=-tilt)
        stop.box("glow_tick" if ticked else "trim", (x - 0.82 * K, y + 0.012, z), (0.17 * K, 0.012, 0.17 * K), pitch=-tilt)
        stop.box("metal", (x + 0.26 * K, y + 0.004, z), (1.44 * K, 0.012, 0.07), pitch=-tilt)


def roof_top(z):
    """How high the top of the studio's roof stands over the line z of the plan."""
    rise = (STUDIO["front"] - STUDIO["back"]) / (STUDIO["z1"] - STUDIO["z0"])
    middle = (STUDIO["z0"] + STUDIO["z1"]) / 2
    return (STUDIO["front"] + STUDIO["back"]) / 2 + 0.12 + 0.07 * math.hypot(1.0, rise) + rise * (z - middle)


def paper_roll(stop):
    """The list: a fat roll of paper lying on the high front edge of the roof, its axle held in an A-frame at each
    end, the sheet coming off the front of it, hanging down the wall and running out across the lawn in slow waves.
    The first rows are ticked; the further it goes, the fewer are."""
    half = PAPER_WIDTH / 2
    rise = (STUDIO["front"] - STUDIO["back"]) / (STUDIO["z1"] - STUDIO["z0"])
    # The roll rests on the roof with its front just past the eaves, so the sheet falls clear of them.
    roll_z = STUDIO["z1"] - 0.45
    roll_y = roof_top(roll_z) + ROLL * math.hypot(1.0, rise)
    stop.frustum("trim", (PAPER_X - half, roll_y, roll_z), (PAPER_X + half, roll_y, roll_z), ROLL, sides=20)
    # Its cardboard core shows at both ends, and the axle runs through the core to the frames.
    stop.frustum("wood", (PAPER_X - half - 0.08, roll_y, roll_z), (PAPER_X + half + 0.08, roll_y, roll_z), 0.34, sides=10)
    stop.frustum("metal", (PAPER_X - half - 0.32, roll_y, roll_z), (PAPER_X + half + 0.32, roll_y, roll_z), 0.11, sides=8)
    for side in (-1, 1):
        x = PAPER_X + side * (half + 0.22)
        for foot_z in (roll_z - 0.95, roll_z + 0.75):
            stop.beam("metal", (x, roof_top(foot_z) - 0.04, foot_z), (x, roll_y + 0.08, roll_z), 0.1)

    # Down the wall, from the front of the roll.
    hang_z = roll_z + ROLL + 0.015
    foot = 0.5
    stop.box("trim", (PAPER_X, (roll_y + foot) / 2, hang_z), (PAPER_WIDTH, roll_y - foot, 0.03))
    count = int((roll_y - foot - 0.5) / ROW)
    made = 0
    for index in range(count):
        row(stop, (PAPER_X, roll_y - 0.45 - index * ROW, hang_z + 0.016), ticked=True)
        made += 1

    # Out across the ground: the sheet curves forward off the wall, then rides in waves to its loose end.
    points = [(hang_z, foot), (hang_z + 0.45, 0.14), (hang_z + 1.1, 0.05)]
    z = hang_z + 1.1
    for index in range(6):
        z += 1.25
        points.append((z, 0.05 + (0.2 if index % 2 == 0 else 0.0)))
    points.append((z + 0.5, 0.22))
    for (za, ya), (zb, yb) in zip(points, points[1:]):
        length = math.hypot(zb - za, yb - ya)
        tilt = math.atan2(yb - ya, zb - za)
        stop.box("trim", (PAPER_X, (ya + yb) / 2, (za + zb) / 2), (PAPER_WIDTH, 0.03, length + 0.02), pitch=-tilt)
        rows = int(length / ROW)
        for index in range(rows):
            share = (index + 0.5) / rows
            centre = (PAPER_X, ya + (yb - ya) * share + 0.016, za + (zb - za) * share)
            row(stop, centre, ticked=made < count + 5 and made % 4 != 3, tilt=tilt)
            made += 1
    # The loose end curls up.
    end_z, end_y = points[-1]
    stop.frustum("trim", (PAPER_X - half, end_y + 0.14, end_z + 0.05), (PAPER_X + half, end_y + 0.14, end_z + 0.05), 0.16, sides=10)


def pencil(stop):
    """A pencil the height of the building, leaning against its corner."""
    foot = (6.3, 0.0, 2.2)
    tip_from, head = 1.3, 7.6
    lean = (-0.26, 0.93, -0.26)
    size = math.sqrt(sum(value * value for value in lean))
    lean = tuple(value / size for value in lean)
    at = lambda distance: tuple(foot[i] + lean[i] * distance for i in range(3))  # noqa: E731
    stop.frustum("metal", at(0.0), at(0.32), 0.04, 0.13, sides=6)
    stop.frustum("wood", at(0.32), at(tip_from), 0.13, 0.46, sides=6)
    stop.frustum("yellow", at(tip_from), at(head - 0.9), 0.46, sides=6)
    stop.frustum("stone", at(head - 0.9), at(head - 0.4), 0.48, sides=6)
    stop.frustum("brick", at(head - 0.4), at(head), 0.44, sides=6)
    stop.solid((foot[0] - 0.4, 1.5, foot[2] - 0.4), (1.2, 3.0, 1.2))


def grounds(stop):
    """The plot, laid out as a small studio's would be. The list unrolls across a mown lawn on the left; a drive of
    brick paviors comes in on the right between pale kerbs to a court at the glass; low shrubs grow under the glass
    and round the foot of the pencil, which stands in them like a stake in a bed; a path goes round the right side
    to the yard at the back door, where the spare rolls of paper are left."""
    # The lawn, mown short, from near the road round the left end of the studio. The drive is laid over its edge.
    stop.patch("lawn", [(-0.2, 0.25), (-6.25, 0.25), (-6.25, -6.05), (-7.6, -6.2), (-9.3, -4.4), (-10.5, -1.4), (-10.9, 2.4),
                        (-10.4, 6.2), (-8.9, 9.2), (-6.6, 10.9), (-3.4, 11.4), (-1.3, 10.9), (-0.2, 9.6)])
    # The drive and the court at the glass are one surface, and its mouth runs out to the road.
    stop.patch("paviors", rounded(LEFT_KERB) + rounded(RIGHT_KERB)[::-1])
    stop.apron("paviors", LEFT_KERB[-1][0], RIGHT_KERB[-1][0], 10.2)
    # A path leaves the drive, goes round the pencil's bed and along the right wall to the yard at the back door.
    stop.path("paviors", [(6.3, 5.6), (8.0, 5.2), (9.0, 3.6), (9.1, 1.4), (8.3, -0.6), (6.6, -1.6), (5.3, -2.6), (5.1, -4.6),
                          (5.15, -6.2), (4.6, -7.0)], 1.5)
    stop.patch("paviors", [(-6.6, -6.25), (4.4, -6.25), (5.5, -6.7), (5.4, -7.9), (3.0, -8.4), (-1.2, -8.3), (-1.9, -9.2),
                           (-2.3, -10.4), (-4.4, -10.7), (-6.4, -10.4), (-7.1, -9.0), (-6.9, -7.2)])
    # A strip of bed under the glass, its shrubs kept below the sill, and the bed round the corner that the pencil
    # is stuck in.
    stop.patch("bed", [(-1.0, 0.25), (3.75, 0.25), (3.95, 0.7), (3.5, 1.2), (0.6, 1.25), (-0.7, 1.15), (-1.0, 0.8)])
    stop.patch("bed", [(3.75, 0.25), (4.1, 1.3), (4.9, 2.8), (6.0, 3.6), (7.2, 3.5), (7.9, 2.5), (7.8, 1.2), (7.0, 0.1),
                       (6.0, -0.7), (4.25, -0.9), (4.25, 0.25)])
    # Pale kerbs along both edges of the drive, and the dropped kerb where it crosses into the road.
    stop.path("kerb", LEFT_KERB, 0.3)
    stop.path("kerb", RIGHT_KERB, 0.3)
    stop.apron("kerb", LEFT_KERB[-1][0], RIGHT_KERB[-1][0], 10.2, edge=0.35)
    # Shrubs in the beds. Three are in yellow flower, the yellow of the notes on the glass and of the pencil.
    for x, z, radius, colour in ((-0.35, 0.72, 0.42, "shrub"), (0.95, 0.78, 0.48, "bloom"), (2.15, 0.7, 0.4, "shrub"),
                                 (3.25, 0.8, 0.46, "shrub"), (4.85, 1.7, 0.5, "shrub"), (5.6, 2.75, 0.5, "bloom"),
                                 (6.95, 2.95, 0.5, "shrub"), (7.25, 1.35, 0.45, "shrub"), (6.35, 0.35, 0.5, "shrub"),
                                 (5.0, -0.35, 0.44, "bloom")):
        stop.bush(colour, (x, z), radius)
    # One tree on the lawn, on the far side of the sheet from the pencil.
    stop.tree("round", -8.8, 3.8, 1.0)
    spare_rolls(stop)
    # Under the studio itself; every other piece of ground keeps grass off by itself.
    stop.keep_clear(-6.5, 4.5, -6.5, 0.4)


def spare_rolls(stop):
    """Two fresh rolls of paper for the list, delivered to the back door and left in the yard side by side, chocked
    on their outer sides, their ends to the road behind the studio."""
    radius = 0.85
    for x, back_end in ((-5.1, -10.0), (-3.3, -9.75)):
        front_end, axle = back_end + PAPER_WIDTH, radius - 0.03
        stop.frustum("trim", (x, axle, back_end), (x, axle, front_end), radius, sides=16)
        stop.frustum("wood", (x, axle, back_end - 0.05), (x, axle, front_end + 0.05), 0.3, sides=10)
        stop.frustum("metal", (x, axle, back_end - 0.07), (x, axle, front_end + 0.07), 0.16, sides=8)
        stop.solid((x, 0.835, back_end + PAPER_WIDTH / 2), (1.95, 1.67, PAPER_WIDTH + 0.2))
    for x, z in ((-5.93, -9.3), (-5.93, -7.5), (-2.47, -9.05), (-2.47, -7.25)):
        stop.box("wood", (x, 0.1, z), (0.28, 0.32, 0.42))
