# ABOUTME: What the page never shows of the house itself and whoever roams it does see: the doors onto the terraces, the stairs from there to the roof, the inner side of every front wall, the balcony behind, the way out of the stair well.
# ABOUTME: Everything here only exists in the house that Cassie is played in. The page's own scripts are in assets/models/_source/home/blender/. The back wall is backwall.py's, the roofs are rooftop.py's.
from masonry import *
from front import LINE

OUT = REAR + 0.2                                    # how deep the outer face of the back wall lies
STAIR = (4.35, 18, 0.225, 0.98)                     # the stairs on both terraces: from how deep, how many steps, how deep each is, how wide they are
SHUT = 0.8                                          # how wide the doors to the terraces are
ARCADE = ((0, 2.75, 0.85), (STOREY, 2.55, 0.80))          # its two floors as courtyard.py has them: how high they lie, how high the arches are, how much of that is curved


def door_leaf(w, h, col='wood', edge='woodDark'):
    """One leaf of a panelled door, hung at its left edge, seen from both sides: a frame, and three panels that stand back in it."""
    bar, rails = 0.10, (0, 0.62, 1.26, h - 0.12); box(w - 0.02, h - 0.02, 0.022, w / 2, 0.01, 0, edge, c=0.004)
    for x in (bar / 2, w - bar / 2): box(bar, h, 0.045, x, 0, 0, col, c=0.006)
    for y in rails: box(w - 2 * bar + 0.004, 0.12, 0.045, w / 2, y, 0, col, c=0.006)
    for low, high in zip(rails, rails[1:]): box(w - 2 * bar - 0.05, high - low - 0.17, 0.036, w / 2, low + 0.145, 0, col, c=0.011)
    for s in (-1, 1): ball(0.028, w - 0.07, 1.02, s * 0.05, 'brass', 16, 10)


def terrace_door(s, z0):
    """The way from a room upstairs onto the terrace beside it: the lining of the opening on both sides, a step, and the door standing open against the wall outside."""
    x, m, h = s * TOWER, -(z0 + SHUT / 2), 2.1
    with room(ROOF):
        for side in (-1, 1): box(0.27, h, 0.07, x, STOREY, m + side * (SHUT / 2 + 0.03), 'woodDark', c=0.008)
        box(0.27, 0.08, SHUT + 0.2, x, STOREY + h, m, 'woodDark', c=0.008); box(0.30, 0.035, SHUT, x, STOREY - 0.012, m, 'stone', c=0.006)
        with at(x + s * 0.10, STOREY + 0.02, m - SHUT / 2 - 0.04, ry=90 - s * 8 if s > 0 else 90 + 8): door_leaf(SHUT - 0.03, h - 0.05)
        eaves_at = STOREY + h + 0.34
        with at(x, 0, m, ry=90 * s): eaves(-0.75, 0.75, eaves_at, 0, 0.5, 2); lantern(0.86 if s < 0 else 1.62, STOREY + 1.75, 0, 7)          # beside the opening; on the right the open leaf comes first


def flight(s):
    """Brick stairs along the tower's wall, from the terrace up to the roof, with a low wall on their open side."""
    z0, n, run, wide = STAIR; rise = STOREY / n; x = s * (TOWER + wide / 2); end = n * run + 0.95; band_, over = 0.14, 0.012          # how thick the low wall is, and how far it stands out before the brick under the steps
    # What lies on the steps reaches from the tower's wall to the low wall and a centimetre into both, so that no two of all these faces lie in one plane.
    span = lambda into: (wide - into + 0.01, -s * (into + 0.01) / 2)
    with room(ROOF), at(x, STOREY, -z0):
        outline = [(0, 0)] + [p for k in range(n) for p in ((k * run, (k + 1) * rise), ((k + 1) * run, (k + 1) * rise))] + [(end, STOREY), (end, 0)]
        with at(wide / 2, 0, 0, ry=90): prism(outline, wide, col='brickOld', caps='fk')
        w, at_ = span(band_ - 0.01)
        for k in range(n): box(w, 0.035, run + 0.03, at_, (k + 1) * rise - 0.031, -(k + 0.5) * run - 0.006, 'stone', c=0.005)
        box(w, 0.030, 0.915, at_, STOREY - 0.026, -n * run - 0.4815, 'roofTile', c=0.004)
        # The low wall: a brick band that climbs with the steps, a stone on it, a post at its foot.
        o = s * (wide / 2 - (band_ - over) / 2); tilt = math.degrees(math.atan2(rise, run)); long = math.hypot(n * run, STOREY); band = [(0, 0.0), (0, 0.62), (n * run, STOREY + 0.62), (end + 0.012, STOREY + 0.62), (end + 0.012, 0.0)]
        with at(o + (band_ + over) / 2, 0, 0, ry=90): prism(band, band_ + over, col='brickOld', caps='fk')
        with at(o, 0.62, 0, rx=tilt): box(0.2, 0.05, long + 0.03, 0, 0, -long / 2 - 0.015, 'stone', c=0.008)
        box(0.21, 0.05, 0.99, o, STOREY + 0.624, -n * run - 0.485, 'stone', c=0.008); box(0.24, 0.86, 0.24, o, 0, 0.02, 'brickOld', c=0.008); coping(0.32, 0.06, 0.32, 0.24, o, 0.86, 0.02)
        # And across the end of the landing, as far forward as the wall at the back of the roof beside it (rooftop.py).
        w, at_ = span(band_ - 0.01); box(w, 0.62, 0.17, at_, STOREY, -end + 0.091, 'brickOld', c=0.006); w, at_ = span(0.167); box(w, 0.05, 0.218, at_, STOREY + 0.62, -end + 0.085, 'stone', c=0.008)          # its stone ends where the other one begins
        if s < 0: panel((-wide / 2, 0, -end - 0.050), (0, 0, 1), (0, 1, 0), 0.050, STOREY + 0.60, 'brickOld')          # on this side the neighbour's wall comes next, and without this there would be a slit between the two
    with room(ROOF), at(s * TOWER, 0, -z0 - 1.6, ry=90 * s): lantern(0, STOREY + 2.55, 0, 13)


def wall_with_arches(h, y, top, middles, line, col):
    """A wall as wide as 2h from the floor at y up to top, open under arches with these middles. It is one piece from top to bottom, or its light would show a border where the arches spring. line: arch(), as high as if its floor were at 0."""
    wide = line[0][0]; flat([(-h, y), *[p for cx in middles for p in ((cx - wide, y), *[(cx + px, y + py) for px, py in reversed(line)], (cx + wide, y))], (h, y), (h, top), (-h, top)], 0, col)


def inner_fronts():
    """The inside of the front wall. Nobody sees it from the street; from the room it goes round the arch and up to the ceiling."""
    for number, col in ((GARAGE, 'wallGarage'), (KITCHEN, 'wallKitchen'), (WORKSHOP, 'wallShop'), (HALL, 'wallHall'), (STUDY, 'wallStudy'), (BEDROOM, 'wallBed')):
        x, y = PLACE[number]
        with room(number), weight(0.5), at(x, 0, 0, ry=180): wall_with_arches(BAY / 2, y, y + CLEAR + 0.02, [0], LINE, col)
    # And that of the arcade, as whoever walks behind its arches sees it.
    with room(STAIRS), weight(0.5), at(0, 0, -BACK - 0.3, ry=180):
        for y, high, rise in ARCADE: wall_with_arches(YARD, y, y + STOREY - 0.2, (-2.1, 0.0, 2.1), arch(1.72, high, 5, rise)[0], 'lime')


def balcony():
    """A jharokha: a wooden balcony on carved brackets, with three small arches and a roof that leans out."""
    w, d, y = 2.5, 0.95, STOREY
    with at(0, y, -OUT, ry=180):
        box(w, 0.09, d, 0, -0.09, d / 2, 'planksWarm', c=0.006); box(w + 0.06, 0.16, 0.06, 0, -0.17, d - 0.01, 'woodDark', c=0.006)
        # The brackets: under the beam a short end, then a belly, a hollow, and a foot that lies against the wall.
        belly = [p[:2] for p in bend([(d - 0.09, -0.185, 0), (d - 0.20, -0.245, 0), (0.56, -0.250, 0), (0.44, -0.345, 0), (0.31, -0.375, 0), (0.24, -0.480, 0), (0.17, -0.600, 0), (0.09, -0.690, 0), (0.075, -0.800, 0)], 3)]
        for x in (-w / 2 + 0.16, -w / 6, w / 6, w / 2 - 0.16): prism([(0, -0.09), (d - 0.06, -0.09), (d - 0.06, -0.17), *belly, (0.05, -0.86), (0, -0.86)], 0.10, x - 0.05, 0, 0, 'woodDark', ry=-90)
        for x in (-w / 2 + 0.06, -w / 6, w / 6, w / 2 - 0.06): box(0.10, 2.2, 0.10, x, 0, d - 0.07, 'wood', c=0.01)
        for x in (-w / 2 + 0.06, w / 2 - 0.06): box(0.10, 2.2, 0.10, x, 0, 0.06, 'wood', c=0.01)
        def rail(long, cx, cz, along):
            with at(cx, 0, cz, ry=0 if along else 90):
                box(long, 0.05, 0.07, 0, 0.60, 0, 'wood', c=0.006); box(long, 0.04, 0.05, 0, 0.07, 0, 'wood'); n = max(2, round(long / 0.13))
                for k in range(1, n): box(0.022, 0.50, 0.022, -long / 2 + k * long / n, 0.11, 0, 'wood')
        for cx in (-w / 3, 0, w / 3): rail(w / 3 - 0.10, cx, d - 0.07, True)
        for s in (-1, 1): rail(d - 0.18, s * (w / 2 - 0.06), d / 2, False)
        line = arch(w / 3 - 0.14, 0.42, 5, 0.34)[0]
        for cx in (-w / 3, 0, w / 3): rim(cx, 1.76, line, d - 0.05, 0.022, 'woodDark', seg=12)
        eaves(-w / 2 - 0.12, w / 2 + 0.12, 2.42, d - 0.1, 0.55, 4); box(w + 0.1, 0.22, d + 0.02, 0, 2.2, d / 2, 'wood', c=0.01); box(w + 0.2, 0.06, d + 0.1, 0, 2.42, d / 2, 'woodDark', c=0.01)
        ball(0.075, 0, 1.92, d / 2, 'shade', 20, 14, glow=2); cyl(0.008, 0.22, 0, 1.99, d / 2, 'black', 6); mark('glow', 0, 1.92, d / 2 + 0.06, size=0.075); lamp('point', 0, 1.72, d / 2, 11, 0.1)


def well():
    """A ladder in the lit stair well, so that whoever drops into it can climb out."""
    with room(ROOF), numbered(LADDER), at(-4.95, STOREY, -5.20, rx=-7):
        for x in (-0.19, 0.19): cyl(0.026, 3.75, x, 0, 0, 'bamboo', 12)
        for k in range(11): cyl(0.018, 0.44, -0.22, 0.28 + k * 0.32, 0, 'bamboo', 7, rz=-90)
        holds(0.42, 3.75)
    with room(ROOF): lantern(-4.45, STOREY + 2.1, -5.7, 15)


def skylight():
    """What such a well has over it in Lahore: panes in an iron frame that bring the light down by day and let it out at night. Whoever walks over the roof walks over it. It is open in the corner where the ladder comes up."""
    x0, x1, z0, z1, y = -5.3, -3.9, -4.3, -5.7, TOP + 0.10; hx, hz = -4.62, -5.02          # the hole in the roof as roof.py has it; from where the hatch is open
    with room(ROOF):
        xs, zs = (x0, -4.96, hx, -4.26, x1), (z1, -5.36, hz, -4.66, z0)
        for i, (a, b) in enumerate(zip(xs, xs[1:])):
            for k, (c, d) in enumerate(zip(zs, zs[1:])):
                if b > hx + 0.01 or c > hz - 0.01: box(b - a, 0.02, d - c, (a + b) / 2, y, (c + d) / 2, 'teal' if (i + k) % 3 == 1 else 'amberGlass', glow=1)
        for x, a, b in ((x0 + 0.02, hz, z0), (-4.96, hz, z0), (hx, z1, z0), (-4.26, z1, z0), (x1 - 0.02, z1, z0)): box(0.04, 0.045, b - a, x, y - 0.012, (a + b) / 2, 'metalDark', c=0.004)
        for z, a, b in ((z0 - 0.02, x0, x1), (-4.66, x0, x1), (hz, x0, x1), (-5.36, hx, x1), (z1 + 0.02, hx, x1)): box(b - a - 0.012, 0.034, 0.04, (a + b) / 2, y - 0.0065, z, 'metalDark', c=0.004)          # a little lower than the others where they cross


def build():
    for s in (-1, 1): flight(s)
    terrace_door(-1, 0.75); terrace_door(1, 0.22); inner_fronts(); well(); skylight()
    with room(FRONT): balcony()
