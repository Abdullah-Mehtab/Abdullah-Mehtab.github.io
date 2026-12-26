# ABOUTME: The brick front: an arch before every room, columns, stone eaves over each floor, a lantern on every pier. The rooms are seen through it.
from masonry import *

LINE, FOOT = arch(4.44, 2.76, 9, 0.95)          # the arch before a room
OPEN = LINE[0][0]                               # half as wide as it is open


def room_arch(cx, y, x0, x1, number):
    """One room's arch and the wall over it, from x0 to x1."""
    over_arches(x0, x1, y + STOREY, FACE, [cx], [(px, y + py) for px, py in LINE], y + FOOT, 'brickOld'); rim(cx, y, LINE, FACE + 0.01, 0.032, 'stone')
    for s in (-1, 1): column(cx + s * 2.29, y, FACE + 0.02)
    # Its inside is lit by the room behind it.
    with room(number): lining(cx, y, LINE, FACE, 0, 'lime'); panel((cx - OPEN, y, FACE), (1, 0, 0), (0, 0, -1), 2 * OPEN, FACE, 'marble')
    if y > 0: box(2 * OPEN - 0.1, 0.05, 0.03, cx, y - 0.055, FACE + 0.015, 'stone')


def pier(x0, x1, y):
    """The wall between two arches up to where they spring, a stone foot and a stone band on it."""
    panel((x0, y, FACE), (1, 0, 0), (0, 1, 0), x1 - x0, FOOT, 'brickOld'); m, w = (x0 + x1) / 2, x1 - x0
    box(w + 0.01, 0.16, 0.10, m, y, FACE + 0.05, 'stone', c=0.01); box(w + 0.01, 0.07, 0.07, m, y + FOOT - 0.035, FACE + 0.035, 'stone', c=0.008)


def build():
    with room(FRONT), weight(0.45):
        for s in (-1, 1):
            side = lambda a, b: (min(s * a, s * b), max(s * a, s * b))          # the right half of the house is the left one mirrored
            wing, tower = (GARAGE, KITCHEN) if s < 0 else (HALL, WORKSHOP); up = STUDY if s < 0 else BEDROOM; far, near = s * 10.8, s * 5.8
            room_arch(far, 0, *side(EDGE, TOWER), wing); room_arch(near, 0, *side(TOWER, YARD), tower); room_arch(near, STOREY, *side(TOWER, YARD), up)
            for a, b, y in ((EDGE, 10.8 + OPEN, 0), (10.8 - OPEN, 5.8 + OPEN, 0), (5.8 - OPEN, YARD, 0), (TOWER, 5.8 + OPEN, STOREY), (5.8 - OPEN, YARD, STOREY)): pier(*side(a, b), y)
            # where the wing's wall meets the tower's
            box(0.10, STOREY - FOOT - 0.5, 0.04, s * TOWER, FOOT + 0.04, FACE + 0.02, 'stone', c=0.006)
            # the outer walls, the right one with the front door in it, and the tower's wall over the wing
            panel((s * EDGE, 0, FACE if s > 0 else -REAR), (0, 0, -s), (0, 1, 0), FACE + REAR, STOREY, 'brickOld', [(FACE + 0.75, -0.001, FACE + 1.75, 2.15)] if s > 0 else []); panel((s * TOWER, STOREY, FACE if s > 0 else -REAR), (0, 0, -s), (0, 1, 0), FACE + REAR, STOREY, 'brickOld')
            for y, a, b in ((STOREY, EDGE + 0.15, YARD - 0.15), (TOP, TOWER + 0.15, YARD - 0.15)): eaves(*side(a, b), y - 0.12, FACE - 0.02)
            # a stone band where the eaves meet the wall and the parapet begins
            for a, b, y in ((EDGE, TOWER, STOREY), (TOWER, YARD, TOP)): x0, x1 = side(a, b); box(x1 - x0 + 0.02, 0.10, 0.16, (x0 + x1) / 2, y - 0.035, FACE - 0.03, 'stone', c=0.012)
            for x, y in ((EDGE - 0.14, 0), (TOWER, 0), (YARD + 0.14, 0), (TOWER - 0.10, STOREY), (YARD + 0.14, STOREY)): lantern(s * x, y + 2.24, FACE)
