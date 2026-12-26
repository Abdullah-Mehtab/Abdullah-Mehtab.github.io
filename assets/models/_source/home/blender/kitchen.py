# ABOUTME: The kitchen: counter, stove with the tea on it, table for two, and the fridge whose list runs down, over the floor, out of the house and into the garage.
from things import *
from workshop import train_shelf


def door(x, y, w, h, z, col='teal', knob=1):
    box(w - 0.02, h - 0.02, 0.022, x, y + 0.01, z, col, c=0.006); box(w - 0.12, h - 0.14, 0.008, x, y + 0.07, z + 0.012, col, c=0.003); cyl(0.013, 0.02, x + knob * (w / 2 - 0.05), y + h * (0.82 if y < 1 else 0.14), z + 0.011, 'brass', 10, rx=90)


LIST_X = 1.62          # the middle of the fridge, and of its list
WIDE = 0.5             # how wide the paper is


def ribbon(rows, start, whole):
    """A length of paper, written on both sides. rows: its left and its right edge, step by step, and how far along the paper each of the two is. start: how far down the writing it begins; whole: how long the writing is."""
    v = [p for l, r, *_ in rows for p in (l, r)]; faces, front, back = [], [], []; t = lambda d: 1 - (start + d) / whole
    for i, ((l0, r0, a, b), (l1, r1, c, d)) in enumerate(zip(rows, rows[1:])):
        k = 2 * i; piece = [(k, 0, a), (k + 2, 0, c), (k + 3, 1, d), (k + 1, 1, b)]
        # Beside a fold one edge stands still: a triangle, and not a square with two corners on each other, which the light would leave black.
        if math.dist(l0, l1) < 0.03: piece.pop(0)
        elif math.dist(r0, r1) < 0.03: piece.pop(3)
        faces.append(tuple(n for n, _, _ in piece)); front.append([(u, t(m)) for _, u, m in piece]); back.append([(1 - u, t(m)) for _, u, m in piece])
    add(v, faces, 'paper', smooth=True, uvs=front, keep=True); add(v, faces, 'paper', smooth=True, uvs=back, flip=True, keep=True)


def the_list(f):
    """From the fridge door down, over the floor and out of the arch, folded over to run along the front of the house, and folded again into the garage, where it ends beside the car. f: how deep the fridge door is."""
    half, turn, last = WIDE / 2, 0.95, PLACE[GARAGE][0] - PLACE[KITCHEN][0] - LIST_X + 1.5          # how far out it turns, and how far to the left it turns again, from the middle of the fridge
    with part('todoList', LIST_X, 0, 0, moves=False, paint='todo'):
        path = [(1.68, f - 0.002), (1.4, f + 0.004), (1.0, f + 0.002), (0.6, f + 0.004), (0.3, f + 0.012), (0.14, f + 0.03), (0.05, f + 0.08), (0.022, f + 0.17), (0.016, f + 0.32)]; n = 17; far = turn - half
        path += [(0.014 + 0.013 * (1 + math.sin(i * 1.35)) * min(1, (n - i) / 3), f + 0.32 + (far - f - 0.32) * i / n) for i in range(1, n + 1)]; d, rows = 0, []
        for i, (y, z) in enumerate(path): d += math.dist(path[i - 1], (y, z)) if i else 0; rows.append(((-half, y, z), (half, y, z), d, d))
        whole = d + WIDE; PARTS['todoList']['length'] = whole; ribbon([*rows, ((-half, 0.012, turn + half), (half, 0.016, far), d + WIDE, d)], 0, whole)
        # folded to the left: the paper lies on its face and shows its back, which he has written on as well
        x0, x1, n = -half, last + half, 21; rows = [((-half, 0.022, turn + half), (half, 0.034, far), WIDE, 0)]
        for i in range(n + 1): x = x0 + (x1 - x0) * i / n; y = 0.030 - 0.010 * min(1, i / 3) + 0.012 * (1 + math.sin(i * 1.7 + 1)) * min(1, i / 2, (n - i) / 2); rows.append(((x, y, turn + half), (x, y, far), WIDE + x0 - x, WIDE + x0 - x))
        d = WIDE + x0 - x1; rows.append(((last + half, 0.020, turn + half), (last - half, 0.022, far), d, d + WIDE)); ribbon(rows, whole - d - WIDE - 0.02, whole)
        # and into the garage, right side up again, to a loose curl at its end
        path = [(0.030, far), (0.030, far - 0.15), (0.022, 0.42), (0.018, 0.25), (0.026, 0.05), (0.034, -0.15), (0.020, -0.35), (0.018, -0.52), (0.035, -0.66), (0.08, -0.75), (0.15, -0.78), (0.215, -0.735), (0.225, -0.665), (0.185, -0.625)]; d, rows = WIDE, [((last + half, 0.021, turn + half), (last - half, 0.030, far), 0, WIDE)]
        for i, (y, z) in enumerate(path): d += math.dist(path[i - 1], (y, z)) if i else 0; rows.append(((last + half, y, z), (last - half, y, z), d, d))
        ribbon(rows, 1.4, whole)


def build():
    with at(*PLACE[KITCHEN], 0), room(KITCHEN):
        z = -DEEP
        window(-0.75, 1.15, 1.2, 0.95, frame_col='white', sill=True)
        tube([(-1.38, 2.15, z), (-1.38, 2.15, z + 0.08), (-0.12, 2.15, z + 0.08), (-0.12, 2.15, z)], 0.01, 'brass', 7)
        sheet(1.24, 0.27, -0.75, 2.02, z + 0.083, 'cloth', nx=44, ny=2, shape=lambda u, v: (0, 0.012 * (1 - v) * math.sin(u * 63), 0.018 * math.sin(u * 63)), both=True, uv=False)
        # wall tiles, counter, cupboards
        with weight(0.8): panel((-HALF, 0.9, z + 0.006), (1, 0, 0), (0, 1, 0), 3.42, 0.62, 'tileKitchen', holes=[(1.05, 0.25, 2.25, 0.62)])
        front = z + 0.62
        box(3.42, 0.8, 0.58, -HALF + 1.71, 0.08, z + 0.29, 'teal'); box(3.42, 0.08, 0.5, -HALF + 1.71, 0, z + 0.27, 'black')
        box(3.44, 0.045, 0.64, -HALF + 1.72, 0.88, z + 0.32, 'white', c=0.008)
        for i in range(4): door(-HALF + 0.2775 + i * 0.555, 0.1, 0.55, 0.76, front - 0.03, knob=1 if i % 2 == 0 else -1)     # up to the stove
        door(-HALF + 3.12, 0.1, 0.58, 0.76, front - 0.03, knob=-1)
        # sink under the window
        box(0.62, 0.012, 0.42, -0.78, 0.925, z + 0.33, 'steel', c=0.003); box(0.5, 0.004, 0.32, -0.78, 0.936, z + 0.33, 'metalDark', c=0.001)
        tube(bend([(-0.78, 0.925, z + 0.17), (-0.78, 1.18, z + 0.17), (-0.78, 1.25, z + 0.24), (-0.78, 1.16, z + 0.33)], 5), 0.012, 'steel', 9); cyl(0.022, 0.03, -0.78, 0.925, z + 0.17, 'steel', 12)
        for s in (-1, 1): cyl(0.014, 0.05, -0.78 + s * 0.1, 0.93, z + 0.17, 'steel', 10);
        # stove, tea on the left ring, its flame blue
        with at(0.12, 0, 0):
            box(0.6, 0.8, 0.03, 0, 0.1, front - 0.035, 'ivory', c=0.006); box(0.46, 0.36, 0.012, 0, 0.22, front - 0.018, 'black', c=0.004); tube([(-0.2, 0.64, front - 0.03), (-0.2, 0.64, front + 0.02), (0.2, 0.64, front + 0.02), (0.2, 0.64, front - 0.03)], 0.01, 'steel', 8)
            for k in range(4): cyl(0.02, 0.024, -0.2 + k * 0.133, 0.78, front - 0.02, 'black', 12, rx=90, c=0.004)
            box(0.62, 0.02, 0.56, 0, 0.922, z + 0.34, 'steel', c=0.004)
            for x in (-0.15, 0.15):
                cyl(0.05, 0.012, x, 0.942, z + 0.36, 'black', 16);
                for k in range(4):
                    with at(x, 0.955, z + 0.36, ry=45 + 90 * k): box(0.07, 0.01, 0.01, 0.075, 0, 0, 'black')
            with part('flame', -0.15, 0.955, z + 0.36):
                for k in range(12):
                    with at(ry=30 * k): lathe([(0.006, 0), (0.007, 0.008), (0, 0.022)], 0.043, 0, 0, 'blue', 6, glow=4)
            with at(-0.15, 0.98, z + 0.36):   # the tea pan
                mark('steam', 0, 0.1, 0, high=0.75, wide=0.1, count=34)
                lathe([(0.075, 0), (0.092, 0.012), (0.098, 0.11), (0.104, 0.116), (0.092, 0.11), (0.086, 0.07), (0, 0.07)], col='steel', seg=24); cyl(0.086, 0.003, 0, 0.086, 0, 'terracotta', 22); tube([(0.1, 0.095, 0), (0.27, 0.115, 0.05)], 0.011, 'black', 8)
            with at(0.15, 0.965, z + 0.36): lathe([(0.075, 0), (0.09, 0.03), (0.085, 0.09), (0.05, 0.125), (0.02, 0.13), (0.012, 0.15), (0, 0.155)], col='red', seg=22); tube(bend([(-0.06, 0.11, 0), (-0.055, 0.2, 0), (0.055, 0.2, 0), (0.06, 0.11, 0)], 5), 0.008, 'black', 7); tube([(0.08, 0.05, 0), (0.135, 0.115, 0)], 0.014, 'red', 8, taper=[0.018, 0.009])
        # cupboards over the stove and left of the window
        for x, n in ((0.45, 2), (-1.98, 1)):
            w = 0.56 * n if n > 1 else 0.76
            box(w, 0.62, 0.32, x, 1.6, z + 0.16, 'teal', c=0.006)
            for k in range(n if n > 1 else 1): door(x + (k - (n - 1) / 2) * 0.56, 1.6, w / n, 0.62, z + 0.325, knob=(1 if k == 0 else -1))
        # things on the counter
        for k, (x, h, c_) in enumerate(((-2.2, 0.2, 'ivory'), (-2.05, 0.16, 'ivory'), (-1.92, 0.13, 'ivory'))): cyl(0.055 - k * 0.006, h, x, 0.925, z + 0.2, c_, 16, c=0.006); cyl(0.056 - k * 0.006, 0.02, x, 0.925 + h, z + 0.2, 'woodLight', 16, c=0.004)
        box(0.36, 0.022, 0.24, -1.55, 0.925, z + 0.34, 'woodLight', c=0.005, ry=8);
        for dx, dz, c_ in ((-0.06, 0.02, 'red'), (0.03, -0.03, 'red'), (0.08, 0.05, 'green')): ball(0.034, -1.55 + dx, 0.978, z + 0.34 + dz, c_, 12, 8, squash=(1, 0.86, 1))
        with at(0.68, 0.925, z + 0.26): cyl(0.045, 0.13, 0, 0, 0, 'terracotta', 14, c=0.006); [tube([(0, 0.08, 0), (0.05 * math.cos(a), 0.27, 0.05 * math.sin(a))], 0.006, 'woodLight', 6) for a in (0.3, 1.8, 3.2, 4.9)]
        # the fridge
        with at(LIST_X, 0, z + 0.42):
            w, h, d = 0.86, 1.82, 0.66
            rbox(w, h, d, 0, 0.05, 0, 'ivory', r=0.075, seg=3); box(w - 0.1, 0.05, d - 0.1, 0, 0, 0, 'black')
            box(w + 0.002, 0.012, 0.02, 0, 0.62, d / 2 - 0.006, 'metalDark')
            for y0, y1 in ((0.72, 1.1), (0.36, 0.56)): tube(bend([(-0.36, y0, d / 2), (-0.36, y0 + 0.02, d / 2 + 0.045), (-0.36, y1 - 0.02, d / 2 + 0.045), (-0.36, y1, d / 2)], 4), 0.012, 'steel', 8)
            box(0.2, 0.035, 0.008, 0, 1.76, d / 2 + 0.002, 'steel', c=0.003)
            for x, y, c_ in ((-0.2, 1.665, 'red'), (0.2, 1.665, 'blue')): cyl(0.02, 0.014, x, y, d / 2 + 0.006, c_, 12, rx=90, c=0.003)
            rbox(0.3, 0.17, 0.24, 0.2, h + 0.05, 0, 'woodLight', r=0.02, seg=1);
            lathe([(0.1, 0), (0.12, 0.05), (0.13, 0.11), (0.122, 0.11), (0.1, 0.02), (0, 0.02)], -0.18, h + 0.05, 0.05, 'tileKitchen', 20)
        the_list(z + 0.42 + 0.33 + 0.014)
        # the table, laid for two
        with at(-1.05, 0, -1.42):
            cyl(0.56, 0.035, 0, 0.72, 0, 'wood', 34, c=0.01); lathe([(0.05, 0.06), (0.06, 0.2), (0.045, 0.45), (0.09, 0.72)], col='woodDark', seg=14);
            for k in range(4):
                with at(ry=45 + 90 * k): tube(bend([(0.03, 0.16, 0), (0.18, 0.08, 0), (0.32, 0.015, 0)], 4), 0.024, 'woodDark', 8, taper=None)
            mug(-0.27, 0.755, 0.14, 'ivory', fill='terracotta', ry=150); mug(0.3, 0.755, -0.05, 'ivory', fill='terracotta', ry=10)
            for x, zz in ((-0.27, 0.14), (0.3, -0.05)): mark('steam', x, 0.835, zz, high=0.34, wide=0.045, count=14)
            with at(0.05, 0.755, 0.28): lathe([(0.05, 0), (0.12, 0.014), (0.125, 0.02), (0.05, 0.006), (0, 0.006)], col='tileKitchen', seg=24); [box(0.05, 0.012, 0.035, 0.04 * math.cos(a), 0.012 + 0.006 * i, 0.04 * math.sin(a), 'woodLight', c=0.003, ry=a * 50) for i, a in enumerate((0.2, 1.7, 3.0, 4.4))]
        chair(-1.92, -1.5, ry=82, seat='red'); chair(-0.22, -1.55, ry=-98, seat='red')
        # the cat's bowls
        with at(0.55, 0, -0.62):
            box(0.52, 0.006, 0.28, 0, 0, 0, 'clothBlue', c=0.002)
            for s, c_ in ((-1, 'red'), (1, 'red')): lathe([(0.085, 0.006), (0.1, 0.012), (0.082, 0.06), (0.074, 0.06), (0.066, 0.024), (0, 0.024)], s * 0.125, 0, 0, c_, 22)
            cyl(0.069, 0.002, 0.125, 0.045, 0, 'glass', 18)
        # a clock
        with at(-HALF + 0.004, 1.9, -1.9, ry=90): cyl(0.15, 0.03, 0, 0, 0, 'red', 28, rx=90, c=0.006); cyl(0.13, 0.003, 0, 0, 0.0305, 'ivory', 26, rx=90); box(0.008, 0.085, 0.003, 0.018, -0.01, 0.036, 'black', rz=-24); box(0.006, 0.11, 0.003, -0.03, -0.01, 0.038, 'black', rz=48)
        train_shelf()
        pendant('swingKitchen', -1.05, -1.42, 0.86, 0.23, 'red', 60)
        lamp('point', 0.5, 2.25, -1.9, 22, 0.14)
