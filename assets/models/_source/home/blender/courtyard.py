# ABOUTME: The open courtyard between the two towers: brick stairs with six framed honours on their side, wooden galleries to the rooms upstairs, an arcade of two floors at the back, a neem tree, a string bed.
from masonry import *
from tree import tree

DOORS = (2.72, 3.6, 2.1)                     # the doors from the rooms, as in house.py: from the front, to, high


def side_wall(s):
    """One tower's wall to the courtyard, with the doors of its two rooms, and on the left the door she comes down from the roof by."""
    holes = [(z0, z1, y) for y in (0, STOREY) for z0, z1 in ((DOORS[0], DOORS[1]),)] + ([(4.55, 5.35, STOREY)] if s < 0 else []); u = lambda z: FACE + z if s < 0 else BACK - z
    cut = [(min(u(a), u(b)), y - (0.001 if not y else 0), max(u(a), u(b)), y + DOORS[2]) for a, b, y in holes]
    panel((s * YARD, 0, FACE if s < 0 else -BACK), (0, 0, s), (0, 1, 0), FACE + BACK, TOP, 'brickOld', cut)
    if s < 0:
        z0, z1 = 4.55, 5.35; x = -YARD - 0.1; panel((x - 0.1, STOREY, -z0), (1, 0, 0), (0, 0, -1), 0.2, z1 - z0, 'woodDark')          # the step and the lining of that door, as opening() makes them for a room
        box(0.25, 0.06, z1 - z0 + 0.12, x, STOREY + DOORS[2], -(z0 + z1) / 2, 'woodDark'); [box(0.25, DOORS[2], 0.06, x, STOREY, -z, 'woodDark') for z in (z0 - 0.03, z1 + 0.03)]


def arcade(y, high, rise):
    """One floor of the arcade: three arches, brass along them, columns between them, and the gallery behind with its lamps."""
    line, foot = arch(1.72, high, 5, rise); wide = line[0][0]; at_ = (-2.1, 0.0, 2.1); over_arches(-YARD, YARD, y + STOREY, -BACK, at_, [(px, y + py) for px, py in line], y + foot, 'lime')
    ends = [-YARD, *[cx + s * wide for cx in at_ for s in (-1, 1)], YARD]
    for a, b in zip(ends[::2], ends[1::2]): panel((a, y, -BACK), (1, 0, 0), (0, 1, 0), b - a, foot, 'lime')
    for cx in at_: lining(cx, y, line, -BACK, -BACK - 0.3, 'marble'); rim(cx, y, line, -BACK + 0.012, 0.024, 'brass', out=1.03, seg=5)
    for cx in (-1.05, 1.05): column(cx, y, -BACK + 0.04, foot + 0.1, 1.05, 'marble', 14)
    panel((-YARD, y, -BACK), (1, 0, 0), (0, 0, -1), 2 * YARD, REAR - BACK, 'floorTile'); panel((-YARD, y, -REAR), (1, 0, 0), (0, 1, 0), 2 * YARD, STOREY, 'wallStair'); panel((-YARD, y + STOREY - 0.2, -REAR), (1, 0, 0), (0, 0, 1), 2 * YARD, REAR - BACK, 'ceiling')
    panel((-YARD, y, -BACK), (0, 0, -1), (0, 1, 0), REAR - BACK, STOREY, 'wallStair'); panel((YARD, y, -REAR), (0, 0, 1), (0, 1, 0), REAR - BACK, STOREY, 'wallStair')
    # a carved double door in the back wall behind each arch, a lamp on the wall beside it
    for cx in at_:
        with at(cx, y, -REAR), weight(0.9):
            box(1.12, 2.02, 0.05, 0, 0, 0.025, 'woodDark')
            for s in (-1, 1):
                box(0.46, 1.86, 0.03, s * 0.245, 0.03, 0.055, 'wood', c=0.006)
                for yy, h in ((0.14, 0.46), (0.70, 0.46), (1.26, 0.52)): box(0.34, h, 0.012, s * 0.245, yy, 0.073, 'woodDark'); box(0.29, h - 0.05, 0.016, s * 0.245, yy + 0.025, 0.079, 'wood', c=0.007); ball(0.016, s * 0.245, yy + h / 2, 0.088, 'brass', 8, 5)
            for s in (-1, 1): tube([(s * 0.05 + 0.03 * math.cos(a), 1.02 + 0.03 * math.sin(a), 0.082) for a in [k * math.pi / 6 for k in range(12)]], 0.006, 'brass', 5, closed=True)
    for cx in (-1.05, 1.05): ball(0.10, cx, y + 2.28, -8.3, 'shade', 16, 12, glow=2); cyl(0.009, STOREY - 0.2 - 2.36, cx, y + 2.36, -8.3, 'black', 6); mark('glow', cx, y + 2.28, -8.24, size=0.1); lamp('point', cx, y + 2.1, -8.2, 13, 0.12)


def gallery(s):
    """The wooden gallery from the doors upstairs back to the arcade, on carved brackets. On the left its rail is open where the stairs arrive."""
    edge, start = GALLERY; long = BACK - start; m = -(start + BACK) / 2; x = s * (YARD + edge) / 2; wide = YARD - edge
    box(wide, 0.10, long, x, STOREY - 0.10, m, 'planksWarm'); box(0.05, 0.20, long, s * edge, STOREY - 0.19, m, 'woodDark', c=0.006); box(wide, 0.20, 0.05, x, STOREY - 0.19, -start, 'woodDark', c=0.006)
    for k in range(4): z = -start - 0.35 - k * (long - 0.6) / 3; box(wide - 0.06, 0.09, 0.09, x, STOREY - 0.20, z, 'woodDark'); prism([(0, 0), (-0.62, 0), (-0.50, -0.10), (-0.20, -0.22), (-0.10, -0.50), (0, -0.62)] if s > 0 else [(0, 0), (0, -0.62), (0.10, -0.50), (0.20, -0.22), (0.50, -0.10), (0.62, 0)], 0.08, s * YARD, STOREY - 0.20, z + 0.04, 'woodDark')
    # a lamp under it, before the door of the room below
    lx, lz = s * (YARD + edge) / 2, -3.16; cyl(0.010, 0.51, lx, STOREY - 0.63, lz, 'black', 6); cyl(0.05, 0.02, lx, STOREY - 0.12, lz, 'black', 12); lathe([(0.11, 0), (0.07, 0.06), (0.02, 0.09)], lx, STOREY - 0.70, lz, 'black', 14); ball(0.075, lx, STOREY - 0.76, lz, 'shade', 14, 10, glow=2); mark('glow', lx, STOREY - 0.76, lz + 0.06, size=0.075); lamp('point', lx, STOREY - 0.92, lz + 0.06, 5, 0.08)
    def rail(a, b, along):
        """Posts, a hand rail and thin balusters from a to b: along the gallery's edge, or across its front end."""
        put = (lambda t: (s * edge, t)) if along else (lambda t: (t, -start)); long_ = b - a; n = max(2, round(long_ / 0.14)); (cx, cz) = put((a + b) / 2); size = (0.06, 0.05, long_) if along else (long_, 0.05, 0.06)
        for h in (0.84, 0.10): box(size[0], size[1] if h > 0.5 else 0.03, size[2], cx, STOREY + h, cz, 'wood', c=0.005 if h > 0.5 else 0)
        for i in range(n + 1):
            px, pz = put(a + long_ * i / n)
            if i in (0, n): box(0.08, 0.98, 0.08, px, STOREY, pz, 'wood', c=0.008); ball(0.05, px, STOREY + 1.02, pz, 'wood', 10, 7)
            else: lathe([(0.012, 0.12), (0.022, 0.30), (0.012, 0.46), (0.016, 0.84)], px, STOREY, pz, 'wood', 6)
    with weight(0.35):
        rail(*sorted((s * edge, s * (YARD - 0.05))), False)
        if s < 0: rail(STAIR_Z + 0.02, -start, True); rail(-BACK + 0.06, STAIR_Z - STAIR_WIDE - 0.02, True)
        else: rail(-BACK + 0.06, -start, True)


def treads():
    """Every tread as (from, to, height), from the gallery down to the ground, the landing among them."""
    out, x, y = [], STAIR_X, STOREY
    for k in range(2 * STEPS - 1): y -= RISE; wide = LANDING if k == STEPS - 1 else RUN; out.append((x, x + wide, y)); x += wide
    return out


def stairs():
    """Two flights in one line with a landing between them, solid brick with an arched way through under the upper one, stone treads, an iron rail with a wooden hand rail."""
    steps = treads(); foot_x = steps[-1][1]; line, spring = arch(1.44, 1.95, 5, 0.62); cx = -1.22; wide = line[0][0]
    outline = [(STAIR_X, 0), *[p for a, b, y in steps for p in ((a, y), (b, y))], (foot_x, 0), (cx + wide, 0), *[(cx + px, py) for px, py in line], (cx - wide, 0)]
    prism(outline, STAIR_WIDE, 0, 0, STAIR_Z, 'brickOld'); rim(cx, 0, line, STAIR_Z + 0.012, 0.024, 'stone', out=1.03, seg=5)
    for a, b, y in steps: box(b - a + 0.035, 0.035, STAIR_WIDE + 0.06, (a + b) / 2 + 0.012, y - 0.031, STAIR_Z - STAIR_WIDE / 2, 'marble', c=0.006)
    # the rail goes over both flights and the landing, which stays open below it, so that whoever sits there can be seen
    z = STAIR_Z - 0.05; left, right, half = steps[STEPS - 1]; end = foot_x - RUN / 2
    with weight(0.35):
        for x, y in ((left + 0.03, half), (right, half), (end, RISE)): box(0.07, 0.98, 0.07, x, y, z, 'wood', c=0.008); ball(0.048, x, y + 1.02, z, 'wood', 10, 7)
        for p, q in (((STAIR_X, STOREY + 0.86), (left, half + 0.92)), ((left, half + 0.92), (right, half + 0.92)), ((right, half + 0.92), (end, RISE + 0.90))): tube([(*p, z), (*q, z)], 0.024, 'wood', 8)
        for a, b, y in steps[:STEPS - 1] + steps[STEPS:-1]: cyl(0.010, 0.87, (a + b) / 2, y, z, 'metalDark', 6)
    # six honours, framed, on the brick below the landing: one, two and three in a row, as the steps go down
    k = 0
    for row in range(3):
        for i in range(row + 1):
            k += 1
            with part(f'honour{k}', 0.02 + i * 0.47, 1.525 - row * 0.38, STAIR_Z + 0.002): frame(0.34, 0.25, 0, -0.17, 0.0, 'brass', bar=0.018, deep=0.02, name=f'honour{k}p', paint='honour')


def balcony():
    """The covered wooden balcony in the middle of the upper floor."""
    z = -BACK; box(2.5, 0.12, 0.95, 0, STOREY - 0.12, z + 0.47, 'woodDark', c=0.01); box(2.8, 0.10, 1.2, 0, STOREY + 2.5, z + 0.5, 'woodDark', c=0.02); box(2.4, 0.07, 0.07, 0, STOREY + 0.86, z + 0.86, 'wood', c=0.01); box(2.4, 0.035, 0.05, 0, STOREY + 0.03, z + 0.86, 'wood')
    for x in (-1.18, -0.4, 0.4, 1.18): box(0.09, 2.5, 0.09, x, STOREY, z + 0.86, 'wood', c=0.01)
    for x in (-0.9, 0, 0.9): prism([(0, 0), (0.62, 0), (0.50, -0.10), (0.20, -0.22), (0.10, -0.50), (0, -0.62)], 0.09, x - 0.045, STOREY - 0.12, z, 'woodDark', ry=-90)
    line, foot = arch(0.68, 0.9, 3, 0.32)
    with weight(0.35):
        for i in range(21):
            x = -1.12 + i * 0.112
            if min(abs(x - a) for a in (-1.18, -0.4, 0.4, 1.18)) > 0.05: lathe([(0.011, 0), (0.021, 0.2), (0.011, 0.4), (0.015, 0.8)], x, STOREY + 0.05, z + 0.86, 'wood', 6)
        for cx in (-0.79, 0, 0.79): over_arches(cx - 0.345, cx + 0.345, STOREY + 2.5, z + 0.87, [cx], [(px, STOREY + 1.55 + py) for px, py in line], STOREY + 1.55 + foot, 'wood'); lining(cx, STOREY + 1.55 + foot, [(px, py - foot) for px, py in line], z + 0.87, z + 0.84, 'wood')


def build():
    with room(STAIRS):
        with weight(0.5):
            panel((-YARD, 0, FACE), (1, 0, 0), (0, 0, -1), 2 * YARD, FACE + BACK, 'brickOld')
            for s in (-1, 1): side_wall(s)
            arcade(0, 2.75, 0.85); arcade(STOREY, 2.55, 0.80); stairs(); balcony()
            for s in (-1, 1): gallery(s)
        eaves(-YARD, YARD, TOP - 0.1, -BACK, 0.8, 6)
        # the neem tree in its round bench
        with weight(0.8): lathe([(0.75, 0), (0.75, 0.36)], -1.25, 0, -3.4, 'lime', 44); lathe([(0.75, 0.36), (0.80, 0.36), (0.80, 0.43), (0.58, 0.43), (0.58, 0.34)], -1.25, 0, -3.4, 'stone', 44); cyl(0.60, 0.02, -1.25, 0.36, -3.4, 'soil', 30, caps='t'); tree(-1.25, 0.05, -3.4, 10.2, 7.0, 21, 0.75, 0.21, 0.05)
        string_bed(1.9, 0, -1.3, 8); tea_and_lantern(0.62, 0, -1.12, 14)
        plant(-2.72, 0, -0.62, 0.9, 15, 18, r_pot=0.2); plant(2.9, 0, -2.2, 0.62, 13, 19, r_pot=0.15, away=(-1, 0.4))
        lights_on_string((-YARD, 5.6, -0.9), (YARD, 5.6, -0.9), 0.75, 11, 2.2); lights_on_string((-YARD, 4.35, -2.6), (YARD, 5.0, -2.6), 0.6, 10, 1.8)
