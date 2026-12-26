# ABOUTME: The old bedroom: the first PC with its glass screen, an opened console on the rug, posters, a bed under the window.
from things import *


def old_pc(x, z):
    with at(x, 0, z):
        # a computer trolley of the kind everybody had
        for sx in (-1, 1): box(0.028, 0.74, 0.56, sx * 0.55, 0.04, 0, 'woodLight', c=0.004); box(0.05, 0.04, 0.6, sx * 0.55, 0, 0, 'black')
        box(1.16, 0.026, 0.62, 0, 0.77, 0, 'woodLight', c=0.005); box(1.08, 0.02, 0.4, 0, 0.12, -0.04, 'woodLight'); box(1.08, 0.36, 0.012, 0, 0.4, -0.26, 'woodLight')
        box(1.075, 0.018, 0.34, 0, 0.655, 0.15, 'woodLight', c=0.004)
        # the monitor
        with at(-0.17, 0.796, -0.02):
            cyl(0.14, 0.025, 0, 0, 0, 'beige', 24, c=0.006); cyl(0.07, 0.035, 0, 0.025, 0, 'beige', 18)
            rbox(0.47, 0.42, 0.1, 0, 0.055, 0.13, 'beige', r=0.022, seg=2); rbox(0.42, 0.37, 0.2, 0, 0.075, -0.01, 'beige', r=0.05, seg=2); rbox(0.28, 0.26, 0.2, 0, 0.11, -0.15, 'beige', r=0.05, seg=2)
            box(0.385, 0.3, 0.012, 0, 0.13, 0.178, 'charcoal', c=0.004)
            with part('oldScreen', 0, 0.28, 0.1885, moves=False, paint='oldScreen'):
                sheet(0.36, 0.274, nx=10, ny=8, col='screen', glow=4, shape=lambda u, v: (0, 0, 0.014 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)))
            box(0.03, 0.012, 0.01, 0.16, 0.087, 0.181, 'cream'); ball(0.005, 0.12, 0.093, 0.184, 'green', 6, 4, glow=2)
            for k in range(3): box(0.012, 0.008, 0.01, -0.16 + k * 0.022, 0.089, 0.181, 'cream')
        # keys and mouse on the pull-out shelf
        with at(-0.17, 0.673, 0.24, ry=2):
            rbox(0.44, 0.028, 0.155, 0, 0, 0, 'beige', r=0.01, seg=1)
            with part('oldKeys'):
                for row in range(5):
                    n = (13, 13, 12, 11, 7)[row]; wide = 0.4 / n
                    for k in range(n):
                        if row == 4 and k in (2, 3, 4) and k != 3: continue
                        w = wide * 0.86 if not (row == 4 and k == 3) else wide * 2.7
                        with numbered(1 + row * 13 + k): box(w, 0.011, 0.021, -0.2 + (k + 0.5) * wide, 0.028, -0.052 + row * 0.026, 'cream')
        with at(0.19, 0.673, 0.24, ry=-12): box(0.2, 0.004, 0.17, 0, 0, 0.0, 'blueDark'); rbox(0.056, 0.032, 0.1, 0, 0.004, 0.01, 'beige', r=0.015, seg=2)
        # the tower with its two drives
        with at(0.36, 0.14, 0.02):
            rbox(0.185, 0.42, 0.44, 0, 0, 0, 'beige', r=0.012, seg=1)
            for h, t in ((0.345, 0.042), (0.295, 0.042)): box(0.15, t, 0.008, 0, h, 0.219, 'cream', c=0.002); box(0.13, 0.004, 0.008, 0, h + 0.012, 0.223, 'charcoal')
            box(0.1, 0.022, 0.008, 0, 0.245, 0.219, 'charcoal'); cyl(0.016, 0.01, 0.045, 0.17, 0.219, 'cream', 14, rx=90); ball(0.005, -0.045, 0.18, 0.224, 'green', 6, 4, glow=2)
            for k in range(6): box(0.1, 0.005, 0.006, 0, 0.05 + k * 0.014, 0.219, 'charcoal')
        for sx, y in ((0.27, 0.796), (-0.5, 0.796)):
            with at(sx, y, 0.06, ry=-sx * 18): rbox(0.095, 0.2, 0.1, 0, 0, 0, 'beige', r=0.012, seg=1); cyl(0.034, 0.006, 0, 0.13, 0.05, 'charcoal', 16, rx=90); cyl(0.02, 0.006, 0, 0.06, 0.05, 'charcoal', 14, rx=90)
        # a stack of discs on a spindle
        cyl(0.062, 0.012, 0.45, 0.796, 0.1, 'black', 18); cyl(0.06, 0.07, 0.45, 0.808, 0.1, 'steel', 20); cyl(0.007, 0.1, 0.45, 0.808, 0.1, 'white', 8)
        lamp('area', -0.17, 1.08, 0.26, 14, (0.34, 0.26), layer='screens', aim=(-0.17, 0.98, 1.2))
        cable([(-0.17, 1.0, -0.26), (-0.1, 0.8, -0.32), (0.2, 0.35, -0.3), (0.36, 0.3, -0.22)])


def build():
    with at(*PLACE[BEDROOM], 0), room(BEDROOM):
        window(1.45, 1.0, 1.0, 1.1, curtain='cloth', open_by=0.62)
        old_pc(-0.72, -DEEP + 0.5)
        chair(0.2, -2.42, ry=208, col='woodDark', seat='red')
        # posters: drawn by the page
        for name, x, y, w, h, t in (('poster1', -1.62, 1.92, 0.5, 0.7, -1.5), ('poster2', -0.66, 2.04, 0.86, 0.59, 0.8), ('poster3', 0.32, 1.92, 0.5, 0.7, 1.8)):
            with part(name, x, y + h / 2, -DEEP + 0.006):
                with part(name + 'p', 0, -h / 2, 0.0, moves=False, paint=name, rz=t): sheet(w, h, nx=6, ny=2, shape=lambda u, v: (0, 0, 0.012 * (abs(2 * u - 1) ** 3)))
        # the bed along the right wall
        with at(1.72, 0, -DEEP + 1.36):
            box(1.12, 0.14, 2.3, 0, 0.18, 0, 'woodDark', c=0.01); box(1.16, 0.95, 0.06, 0, 0, -1.17, 'woodDark', c=0.015); box(1.16, 0.52, 0.06, 0, 0, 1.17, 'woodDark', c=0.015)
            for sx in (-1, 1):
                for sz in (-1.12, 1.12): box(0.07, 0.2, 0.07, sx * 0.52, 0, sz, 'woodDark')
            rbox(1.04, 0.2, 2.2, 0, 0.32, 0, 'white', r=0.06, seg=2)
            rbox(1.12, 0.12, 1.55, 0, 0.445, 0.32, 'quilt', r=0.05, seg=3, puff=0.015)
            rbox(0.72, 0.15, 0.42, -0.02, 0.5, -0.82, 'ivory', r=0.07, seg=3, puff=0.03, rx=8)
            sheet(1.02, 0.34, 0, 0.44, 1.108, 'quilt', nx=12, ny=3, shape=lambda u, v: (0, 0, 0.014 * math.sin(u * 26) * (1 - v)), both=True, uv=False)
        # a bat and a ball in the corner
        with at(2.22, 0, -0.95, rz=-9, ry=-20):
            box(0.108, 0.55, 0.045, 0, 0.0, 0, 'woodLight', c=0.012); tube([(0, 0.54, 0), (0, 0.86, 0)], 0.017, 'red', 9)
        ball(0.037, 1.98, 0.037, -0.72, 'red', 14, 9)
        # the rug, and on it the console with its lid off: taking it apart to see how it works
        with at(-0.35, 0, -1.2, ry=4):
            rbox(2.3, 0.014, 1.5, 0, 0, 0, 'rug', r=0.006, seg=1)
            with at(-0.35, 0.014, 0.08, ry=14):
                box(0.36, 0.05, 0.28, 0, 0, 0, 'charcoal', c=0.008, skip='t'); box(0.33, 0.004, 0.25, 0, 0.012, 0, 'greenDark'); cyl(0.06, 0.006, -0.06, 0.018, -0.02, 'steel', 22); cyl(0.014, 0.014, -0.06, 0.018, -0.02, 'black', 12)
                box(0.07, 0.02, 0.07, 0.09, 0.016, 0.05, 'black'); box(0.05, 0.012, 0.03, 0.1, 0.016, -0.06, 'black'); box(0.02, 0.02, 0.09, 0.145, 0.016, 0.01, 'metal'); box(0.09, 0.014, 0.02, -0.06, 0.016, 0.09, 'yellow')
            with at(0.24, 0.014, -0.16, ry=-31, rz=0): box(0.36, 0.022, 0.28, 0, 0, 0, 'charcoal', c=0.008); cyl(0.11, 0.004, -0.02, 0.022, 0, 'black', 26); box(0.05, 0.006, 0.012, 0.12, 0.022, 0.1, 'steel')
            for x, z, a, c_ in ((0.12, 0.34, 35, 'red'), (0.62, 0.28, -20, 'yellow')):
                with at(x, 0.024, z, ry=a): cyl(0.012, 0.09, 0, 0, 0, c_, 9, rz=90, c=0.003); cyl(0.0035, 0.11, 0.0, 0, 0, 'steel', 6, rz=-90)
            r = random.Random(3)
            for _ in range(9): cyl(0.006, 0.004, r.uniform(-0.1, 0.5), 0.014, r.uniform(0.05, 0.4), 'steel', 7)
            # the pad, its cable round it
            with at(0.68, 0.014, -0.12, ry=24):
                rbox(0.15, 0.034, 0.07, 0, 0, 0, 'black', r=0.015, seg=2)
                for sx in (-1, 1): rbox(0.05, 0.034, 0.09, sx * 0.062, 0, 0.032, 'black', r=0.016, seg=2, ry=sx * 16); cyl(0.013, 0.014, sx * 0.03, 0.032, 0.02, 'charcoal', 12)
                for dx, dz, c_ in ((0, -0.011, 'green'), (0.011, 0, 'red'), (0, 0.011, 'blue'), (-0.011, 0, 'pink')): cyl(0.0046, 0.004, 0.056 + dx, 0.033, dz, c_, 8)
                cable([(0, 0.016, -0.035), (0.03, 0.006, -0.16), (-0.22, 0.006, -0.24), (-0.42, 0.006, -0.1), (-0.62, 0.006, 0.02)], 0.005)
        # a shelf of game boxes over the bed head, and a box of discs on the floor
        with at(-2.14, 0, -1.75):
            box(0.36, 0.32, 0.5, 0, 0, 0, 'woodLight', c=0.006, skip='t'); books(-0.14, 0.05, 0.2, 0.28, 31, high=(0.18, 0.19), deep=(0.13, 0.14), lean=False)
        with at(-1.62, 0.0, -DEEP + 0.22):
            box(0.5, 0.9, 0.36, 0, 0, 0, 'woodLight', c=0.006);
            for i, y in enumerate((0.06, 0.34, 0.62)): box(0.44, 0.24, 0.012, 0, y, 0.184, 'wood', c=0.004); ball(0.014, 0, y + 0.12, 0.196, 'brass', 8, 6)
            books(-0.22, 0.9, 0.16, 0.28, 44, high=(0.185, 0.195), deep=(0.13, 0.14));
            rbox(0.12, 0.06, 0.1, 0.15, 0.9, 0.1, 'charcoal', r=0.01, seg=1)
        # the light by the bed
        with at(0.92, 0, -DEEP + 0.3):
            box(0.4, 0.5, 0.38, 0, 0, 0, 'woodDark', c=0.008); box(0.34, 0.18, 0.012, 0, 0.27, 0.193, 'wood', c=0.004); ball(0.012, 0, 0.36, 0.205, 'brass', 8, 6)
            lathe([(0.05, 0), (0.055, 0.012), (0.014, 0.03), (0.014, 0.16), (0, 0.16)], 0, 0.5, 0, 'brass', 14)
            lathe([(0.12, 0), (0.075, 0.15)], 0, 0.64, 0, 'shade', 20, glow=2); lathe([(0.117, 0.002), (0.073, 0.149)], 0, 0.64, 0, 'shade', 20, glow=2)
            ball(0.03, 0, 0.7, 0, 'bulb', 10, 6, glow=3); lamp('point', 0, 0.74, 0.02, 34, 0.08)
            books(-0.17, 0.5, 0.17, 0.1, 51, high=(0.17, 0.2), lean=False)
        fan('fanBed', -0.2, -1.6)
        lamp('point', -0.4, 2.25, -1.6, 20, 0.12)
