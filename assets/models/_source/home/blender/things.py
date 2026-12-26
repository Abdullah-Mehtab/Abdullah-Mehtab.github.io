# ABOUTME: Things that stand in more than one room: walls with openings, windows, doors, chairs, lamps, fans, books, plants, cushions.
import math, random
from kit import *
from plan import *


def panel(origin, u, v, wide, high, col, holes=(), glow=0):
    """A flat wall from origin along u and v, looking along u x v, with rectangular holes given as (u0, v0, u1, v1)."""
    us = sorted({0, wide, *[h[0] for h in holes], *[h[2] for h in holes]}); vs = sorted({0, high, *[h[1] for h in holes], *[h[3] for h in holes]})
    o, u, v = Vector(origin), Vector(u), Vector(v); verts, faces, ids = [], [], {}
    def corner(a, b):
        if (a, b) not in ids: ids[(a, b)] = len(verts); verts.append(tuple(o + u * a + v * b))
        return ids[(a, b)]
    for a0, a1 in zip(us, us[1:]):
        for b0, b1 in zip(vs, vs[1:]):
            m, n = (a0 + a1) / 2, (b0 + b1) / 2
            if any(h[0] < m < h[2] and h[1] < n < h[3] for h in holes): continue
            faces.append((corner(a0, b0), corner(a1, b0), corner(a1, b1), corner(a0, b1)))
    add(verts, faces, col, keep=True, glow=glow)


def shell(wall, floor, ceiling='ceiling', wide=BAY, back=(), left=(), right=(), side=None, deep=DEEP, skirting='woodDark'):
    """A room open to the front: floor, ceiling, back and side walls. Holes are given as (from the left or the front, bottom, ..., top)."""
    h = wide / 2; side = side or wall
    with weight(0.62):
        panel((-h, 0, 0), (1, 0, 0), (0, 0, -1), wide, deep, floor)
        panel((-h, 0, -deep), (1, 0, 0), (0, 1, 0), wide, CLEAR, wall, back)
        panel((-h, 0, 0), (0, 0, -1), (0, 1, 0), deep, CLEAR, side, left)
        panel((h, 0, -deep), (0, 0, 1), (0, 1, 0), deep, CLEAR, side, [(deep - b, c, deep - a, d) for a, c, b, d in right])
    with weight(0.4): panel((-h, CLEAR, -deep), (1, 0, 0), (0, 0, 1), wide, deep, ceiling)
    if skirting:
        spans, x = [], 0
        for a, c, b, d in sorted(back):
            if c < 0.1: spans.append((x, a)); x = b
        spans.append((x, wide))
        for a, b in spans: box(b - a, 0.09, 0.02, -h + (a + b) / 2, 0, -deep + 0.01, skirting)
        for holes, sx in ((left, -1), (right, 1)):
            spans, z = [], 0
            for a, c, b, d in sorted(holes):
                if c < 0.1: spans.append((z, a)); z = b
            spans.append((z, deep))
            for a, b in spans: box(0.02, 0.09, b - a, sx * (h - 0.01), 0, -(a + b) / 2, skirting)


def opening(z0, z1, high, sx, wide=BAY, col='woodDark', deep=WALL):
    """The lining of a doorway in a side wall. sx is -1 for the left wall of the room, 1 for the right one."""
    x = sx * (wide / 2 + deep / 2)
    panel((x - deep / 2, 0, -z0), (1, 0, 0), (0, 0, -1), deep, z1 - z0, 'woodDark')     # the threshold
    box(deep + 0.05, 0.06, z1 - z0 + 0.12, x, high, -(z0 + z1) / 2, col)
    for z in (z0 - 0.03, z1 + 0.03): box(deep + 0.05, high, 0.06, x, 0, -z, col)


def shut_door(sx, z0=2.74, z1=3.58, high=2.08, wide=BAY, col='woodDark', leaf_='wood'):
    """A closed door in a side wall. sx is -1 for the left wall of the room, 1 for the right one."""
    m, long = -(z0 + z1) / 2, z1 - z0; x = sx * wide / 2
    box(0.05, high, long, x - sx * 0.026, 0, m, leaf_, c=0.006); box(0.08, 0.07, long + 0.16, x - sx * 0.041, high, m, col, c=0.006); [box(0.08, high, 0.07, x - sx * 0.041, 0, -z, col, c=0.006) for z in (z0 - 0.04, z1 + 0.04)]
    for y, h in ((0.16, 0.62), (0.94, 0.94)): box(0.014, h, long - 0.24, x - sx * 0.055, y, m, col, c=0.005)
    ball(0.03, x - sx * 0.075, 0.98, -z0 - 0.09, 'brass', 12, 8)


def window(x, y, w, h, z=-DEEP, frame_col='white', bars=(1, 1), curtain=None, sill=True, open_by=0.75):
    """A window in a back wall, over a hole of the same size. (x, y) is the middle of its bottom edge."""
    with at(x, y, z):
        with part('panes', 0, 0, -0.09, moves=False): sheet(w, h, 0, h / 2, 0, 'glass')
        f = 0.05
        for sx in (-1, 1): box(f, h, 0.1, sx * (w / 2 - f / 2), 0, -0.05, frame_col, c=0.006)
        for b in (0, h - f): box(w, f, 0.1, 0, b, -0.05, frame_col, c=0.006)
        for i in range(bars[0]): box(0.03, h, 0.05, -w / 2 + w * (i + 1) / (bars[0] + 1), 0, -0.06, frame_col)
        for i in range(bars[1]): box(w, 0.03, 0.05, 0, h * (i + 1) / (bars[1] + 1), -0.06, frame_col)
        if sill: box(w + 0.16, 0.035, 0.16, 0, -0.035, 0.05, frame_col, c=0.008)
        if curtain:
            tube([(-w / 2 - 0.22, h + 0.12, 0.09), (w / 2 + 0.22, h + 0.12, 0.09)], 0.012, 'metalDark', 6)
            for sx in (-1, 1):
                wide = (w / 2 + 0.2) * (1 - open_by) + 0.12
                fold = lambda u, v: (0, 0, 0.03 * math.sin(u * math.pi * 7) * (1 - 0.25 * v))
                sheet(wide, h + 0.32, sx * (w / 2 + 0.2 - wide / 2), h / 2 - 0.05, 0.09, curtain, nx=22, ny=2, shape=fold, both=True, uv=False)


def pendant(name, x, z, drop, r=0.2, col='charcoal', power=26, high=CLEAR, shape='cone', inside='cream'):
    """A lamp hung from the ceiling on a wire, its light under the shade. It is a part of its own, so that the page can swing it from its hook."""
    y = high - drop
    cyl(0.04, 0.025, x, high - 0.025, z, col, 12)
    with part(name, x, high - 0.02, z), at(0, 0.02 - drop, 0):
        tube([(0, drop - 0.02, 0), (0, 0.16, 0)], 0.006, 'black', 5)
        if shape == 'cone':
            lathe([(r, 0), (r * 0.36, 0.13), (r * 0.2, 0.17), (0.02, 0.18)], col=col, seg=22)
            lathe([(r * 0.97, 0.002), (r * 0.33, 0.125), (0.0, 0.14)], col=inside, seg=22, glow=1)
        elif shape == 'globe': ball(r, col='shade', seg=28, rings=18, glow=2); mark('glow', 0, 0, 0, size=r)
        elif shape == 'drum':
            lathe([(r, 0), (r, r * 1.05)], col='shade', seg=24, glow=2); lathe([(r * 0.97, 0.002), (r * 0.97, r * 1.04)], col='shade', seg=24, glow=2)
        if shape != 'globe': ball(0.042, 0, 0.035, 0, 'bulb', 10, 6, glow=3)
    lamp('point', x, y - (r + 0.06 if shape == 'globe' else 0.03), z, power, 0.07)


def fan(name, x, z, high=CLEAR, drop=0.34, r=0.62, col='cream'):
    """The ceiling fan of every room in Lahore: three blades on a rod. The blades turn on the page."""
    cyl(0.055, 0.05, x, high - 0.05, z, col, 14); cyl(0.013, drop, x, high - drop, z, col, 8)
    with part(name, x, high - drop, z):
        lathe([(0.02, 0.06), (0.09, 0.045), (0.11, 0.0), (0.09, -0.045), (0.03, -0.06), (0, -0.06)], col=col, seg=18)
        for k in range(3):
            with at(ry=120 * k):
                box(0.16, 0.012, 0.035, 0.15, -0.012, 0, 'brass')
                with at(0.2, 0, 0, rx=9):
                    prism([(0, -0.045), (r - 0.24, -0.068), (r - 0.2, -0.05), (r - 0.2, 0.05), (r - 0.24, 0.068), (0, 0.045)], 0.008, 0, 0.004, 0, col, rx=-90)


def chair(x, z, ry=0, col='wood', seat='clothBlue', y=0):
    """A plain wooden chair. It looks towards +z before it is turned."""
    with at(x, y, z, ry=ry):
        for sx in (-1, 1):
            box(0.038, 0.45, 0.038, sx * 0.19, 0, 0.18, col, c=0.005); box(0.038, 0.92, 0.038, sx * 0.19, 0, -0.19, col, c=0.005, rx=-4)
        box(0.44, 0.03, 0.43, 0, 0.44, 0, col, c=0.008); rbox(0.41, 0.05, 0.39, 0, 0.465, 0.005, seat, r=0.024, seg=2, puff=0.012)
        for h in (0.62, 0.74, 0.86): box(0.36, 0.05, 0.016, 0, h, -0.215 - (h - 0.45) * 0.07, col, c=0.004)
        for sx in (-1, 1): box(0.022, 0.022, 0.34, sx * 0.19, 0.2, 0, col)


BOOKS = ['blueDark', 'red', 'ivory', 'greenDark', 'wood', 'teal', 'charcoal', 'cream', 'terracotta', 'blue', 'leather', 'yellow']


def books(x, y, z, wide, seed, high=(0.2, 0.29), deep=(0.15, 0.2), lean=True):
    """A row of books from x to x + wide, spines to the viewer, standing on y, their front at z."""
    r = random.Random(seed); at_x = 0
    while True:
        t = r.uniform(0.018, 0.045); h = r.uniform(*high); d = r.uniform(*deep)
        if at_x + t > wide: break
        tilt = -9 if (lean and at_x + t + 0.05 > wide) else 0
        box(t * 0.96, h, d, x + at_x + t / 2, y, z - d / 2 - r.uniform(0, 0.02), r.choice(BOOKS), rz=tilt)
        at_x += t


def shelf_unit(x, z, w, h, d, shelves, col='wood', back='woodDark'):
    """An open bookcase standing against the wall behind it, its front at z."""
    for sx in (-1, 1): box(0.03, h, d, x + sx * (w / 2 - 0.015), 0, z - d / 2, col, c=0.004)
    box(w - 0.06, h - 0.04, 0.012, x, 0.02, z - d + 0.006, back)
    for y in shelves: box(w - 0.06, 0.026, d - 0.012, x, y, z - d / 2 + 0.006, col, c=0.003)


def leaf(length, wide, bow, col='green', steps=4):
    """One long leaf that leaves the middle upwards and bends over. Two sided."""
    v, f = [], []
    for i in range(steps + 1):
        t = i / steps; w = wide * math.sin(math.pi * min(0.15 + t * 0.85, 1)) ** 0.8 / 2
        a = bow * t; y = length * (math.sin(a) / max(bow, 1e-3) if bow else t); z = length * ((1 - math.cos(a)) / max(bow, 1e-3) if bow else 0)
        v += [(-w, y, z), (0, y - w * 0.25, z), (w, y, z)] if i < steps else [(0, y, z)]
    for i in range(steps):
        a = 3 * i
        f += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)] if i < steps - 1 else [(a, a + 1, a + 3), (a + 1, a + 2, a + 3)]          # it ends in a point
    add(v, f, col, smooth=True, keep=True); add(v, f, col, smooth=True, flip=True, keep=True)


def plant(x, y, z, high=0.55, leaves=13, seed=1, pot='terracotta', r_pot=0.13, col=('green', 'greenDark'), wide=0.07, bow=1.3, away=None):
    """A plant in a pot. away is the open side (x, z) of one that stands by a wall: no leaf grows into the wall."""
    r = random.Random(seed)
    lathe([(r_pot * 0.72, 0), (r_pot, r_pot * 1.55), (r_pot * 1.1, r_pot * 1.55), (r_pot * 1.1, r_pot * 1.8), (r_pot * 0.94, r_pot * 1.8), (r_pot * 0.9, r_pot * 1.55), (0, r_pot * 1.55)], x, y, z, pot, 18)
    for k in range(leaves):
        turn = 360 * k / leaves * 2.4 + r.uniform(-20, 20); a = math.radians(turn); lean = r.uniform(2, 32); size = high * r.uniform(0.6, 1.1), wide * r.uniform(0.8, 1.2), bow * r.uniform(0.6, 1.2), r.choice(col)
        if away and math.sin(a) * away[0] + math.cos(a) * away[1] < -0.12: turn += 180
        with at(x, y + r_pot * 1.5, z, ry=turn):
            with at(rx=lean): leaf(*size)


def mug(x, y, z, col='white', r=0.04, h=0.09, ry=30, fill='leather'):
    lathe([(r * 0.8, 0), (r, 0.012), (r, h), (r * 0.88, h), (r * 0.86, h * 0.72), (0, h * 0.72)], x, y, z, col, 16, caps='b')
    cyl(r * 0.86, 0.002, x, y + h * 0.74, z, fill, 14, caps='t')
    with at(x, y, z, ry=ry): tube(bend([(r * 0.95, h * 0.82, 0), (r * 1.65, h * 0.72, 0), (r * 1.6, h * 0.35, 0), (r * 0.92, h * 0.2, 0)], 4), 0.006, col, 6)


def cable(points, r=0.007, col='black'):
    tube(bend(points, 7), r, col, 6)


def papers(x, y, z, w, d, sheets, seed, col='paper', ry=0, spread=4):
    """A pile of paper."""
    r = random.Random(seed)
    for i in range(sheets): box(w, 0.0035, d, x + r.uniform(-0.004, 0.004), y + i * 0.0036, z + r.uniform(-0.004, 0.004), col, ry=ry + r.uniform(-spread, spread))
