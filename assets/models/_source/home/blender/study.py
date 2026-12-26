# ABOUTME: The study upstairs: a desk with the signed letter and the report, and a plan of a building on the wall with a red thread through it.
from things import *


def desk_lamp(x, y, z, ry, name=None, col='charcoal', power=20):
    """An arm lamp. With a name its head is a part of its own, so that the page can turn it."""
    with at(x, y, z, ry=ry):
        cyl(0.085, 0.022, 0, 0, 0, col, 20, c=0.005)
        tube([(0, 0.02, 0), (-0.05, 0.27, 0)], 0.009, 'brass', 7); ball(0.018, -0.05, 0.27, 0, 'brass', 10, 6)
        tube([(-0.05, 0.27, 0), (0.17, 0.46, 0)], 0.009, 'brass', 7); ball(0.018, 0.17, 0.46, 0, 'brass', 10, 6)
        def head():
            with at(rz=-32):
                lathe([(0.095, -0.12), (0.07, -0.035), (0.032, 0.02), (0.02, 0.04), (0, 0.042)], col=col, seg=20)
                lathe([(0.09, -0.118), (0.064, -0.035), (0, 0.0)], col='cream', seg=20, glow=1); ball(0.03, 0, -0.06, 0, 'bulb', 10, 6, glow=3)
        if name:
            with part(name, 0.17, 0.46, 0): head()
        else:
            with at(0.17, 0.46, 0): head()
        lamp('spot', 0.13, 0.37, 0, power, 0.05, aim=(0.02, -0.1, 0.03), spread=120)


def build():
    with at(*PLACE[STUDY], 0), room(STUDY):
        window(-1.6, 0.95, 1.0, 1.2, curtain='clothBlue')
        # the rug and the desk, which stands free so that everything on it can be seen
        with at(0.35, 0, -1.62): rbox(3.0, 0.016, 2.1, 0, 0, 0, 'rug', r=0.007, seg=1)
        with at(0.45, 0, -1.92):
            box(1.95, 0.045, 0.86, 0, 0.72, 0, 'wood', c=0.01)
            for sx in (-1, 1):
                box(0.44, 0.66, 0.74, sx * 0.7, 0.06, 0, 'wood', c=0.008); box(0.46, 0.06, 0.76, sx * 0.7, 0, 0, 'woodDark')
                box(0.36, 0.5, 0.012, sx * 0.7, 0.14, 0.375, 'woodDark', c=0.006); box(0.3, 0.44, 0.012, sx * 0.7, 0.17, 0.381, 'wood', c=0.006)
            box(0.98, 0.42, 0.03, 0, 0.28, 0.16, 'woodDark')
            top = 0.765
            desk_lamp(-0.72, top, -0.1, 10, name='lampStudy')
            # the letter that gives permission, signed and stamped, with the pen beside it
            box(0.44, 0.006, 0.33, -0.22, top, 0.16, 'leather', c=0.002, ry=4)
            with part('letter', -0.22, top + 0.0095, 0.16, moves=False, paint='letter', ry=4): sheet(0.215, 0.29, rx=-90, col='paper')
            with at(-0.02, top + 0.012, 0.16, ry=-24): cyl(0.0055, 0.15, 0, 0, 0.075, 'blueDark', 8, rx=-90); cyl(0.0058, 0.03, 0, 0, 0.075, 'brass', 8, rx=-90)
            with at(0.09, top, 0.02): cyl(0.022, 0.03, 0, 0, 0, 'red', 14, c=0.004); cyl(0.012, 0.045, 0, 0.03, 0, 'woodDark', 10); ball(0.017, 0, 0.082, 0, 'woodDark', 10, 6)
            # the report, bound
            with at(0.36, top, 0.13, ry=-7):
                papers(0, 0.002, 0, 0.21, 0.29, 7, 5, spread=1.2); box(0.215, 0.005, 0.295, 0, 0.029, 0, 'blueDark', c=0.001)
                with part('report', 0, 0.0352, 0, moves=False, paint='report'): sheet(0.21, 0.29, rx=-90)
            mug(-0.53, top, 0.24, 'ivory', ry=200)
            papers(-0.45, top, -0.24, 0.21, 0.29, 9, 2, ry=12)
        chair(0.4, -2.62, ry=6, seat='leather')
        # the plan of the building on a cork board, the thread is drawn by the page
        with at(-0.2, 1.05, -DEEP):
            box(1.72, 1.24, 0.03, 0, 0, 0.015, 'cork');
            for a in (0, 1.24 - 0.045): box(1.81, 0.045, 0.045, 0, a, 0.022, 'woodDark', c=0.006)
            for sx in (-1, 1): box(0.045, 1.24, 0.045, sx * 0.88, 0, 0.022, 'woodDark', c=0.006)
            with part('planBoard', 0.02, 0.62, 0.034, moves=False, paint='plan', rz=-0.6): sheet(1.36, 0.98)
            for x, y, w, h, t in ((-0.76, 1.02, 0.12, 0.09, 5), (0.79, 0.94, 0.1, 0.13, -6), (0.8, 0.3, 0.11, 0.09, 8), (-0.77, 0.24, 0.1, 0.12, -4)):
                sheet(w, h, x, y, 0.033, 'yellow' if t > 5 else 'paper', rz=t, uv=False); cyl(0.007, 0.012, x, y + h * 0.4, 0.034, 'red', 8, rx=90)
        # two certificates, and one more frame over the shelf
        for i, (x, y) in enumerate([(1.12, 2.12), (1.12, 1.66)]):
            with part(f'cert{i + 1}', x, y + 0.17, -DEEP + 0.004): frame(0.44, 0.31, 0, -0.17, 0, 'black', name=f'cert{i + 1}p', paint=f'cert{i + 1}')
        # his own sentence, embroidered, over the bookcase
        with part('stitch', 1.92, 2.62, -DEEP + 0.004): frame(0.6, 0.426, 0, -0.213, 0, 'woodLight', bar=0.035, name='stitchp', paint='stitch')
        # the bookcase, with a row of padlocks: the closed ones and the ones that are open
        with at(1.92, 0, -DEEP):
            w, d = 0.84, 0.32
            shelf_unit(0, d, w, 1.98, d, [0.05, 0.45, 0.84, 1.23, 1.62, 1.95])
            books(-0.38, 0.476, d - 0.02, 0.5, 7); books(-0.38, 0.076, d - 0.02, 0.74, 9, high=(0.24, 0.33)); books(-0.06, 1.256, d - 0.02, 0.44, 12, high=(0.2, 0.28))
            books(-0.38, 1.646, d - 0.02, 0.3, 15, high=(0.18, 0.26)); box(0.3, 0.2, 0.22, 0.2, 1.646, d - 0.14, 'cream', c=0.01)
            for i in range(5):
                x = -0.3 + i * 0.15; opened = i in (1, 3, 4)
                with at(x, 0.866, d - 0.1, ry=(-8, 14, 3, -12, 6)[i]):
                    rbox(0.085, 0.075, 0.034, 0, 0, 0, 'brass' if i != 2 else 'steel', r=0.012, seg=2)
                    up = 0.028 if opened else 0
                    with at(0.026 if opened else 0, 0, 0, ry=38 if opened else 0):
                        o = -0.026 if opened else 0
                        tube(bend([(-0.026 + o, 0.07, 0), (-0.026 + o, 0.105 + up, 0), (o, 0.133 + up, 0), (0.026 + o, 0.105 + up, 0), (0.026 + o, 0.07 + (0.034 if opened else 0), 0)], 4), 0.0075, 'steel', 7)
            with at(0.26, 0.476, d - 0.13): lathe([(0.07, 0), (0.075, 0.02), (0.02, 0.05), (0.015, 0.12), (0, 0.12)], col='brass', seg=16); ball(0.09, 0, 0.2, 0, 'teal', 18, 12)
            box(0.24, 0.13, 0.2, -0.24, 1.256, d - 0.13, 'greenDark', c=0.006)
        # a safe under the window, its door a hand open
        with at(-1.62, 0, -DEEP + 0.4):
            box(0.62, 0.6, 0.5, 0, 0.03, 0, 'charcoal', c=0.012, skip='f'); box(0.6, 0.03, 0.48, 0, 0, 0, 'black'); box(0.5, 0.48, 0.01, 0, 0.09, 0.1, 'black')
            with at(-0.29, 0.05, 0.25, ry=-38):
                box(0.56, 0.56, 0.05, 0.28, 0, 0.0, 'metalDark', c=0.01); cyl(0.055, 0.03, 0.3, 0.32, 0.025, 'steel', 20, rx=90, c=0.006)
                for k in range(3):
                    with at(0.3, 0.32, 0.06, rz=60 * k): box(0.15, 0.014, 0.014, 0, -0.007, 0, 'steel')
                cyl(0.03, 0.02, 0.44, 0.36, 0.025, 'black', 16, rx=90)
        plant(-2.08, 0, -2.5, 0.95, 13, 21, r_pot=0.19, wide=0.12, bow=1.2, pot='ivory', away=(1, 0))
        pendant('swingStudy', 0.45, -1.85, 0.78, 0.25, 'greenDark', 62)
        fan('fanStudy', -1.05, -1.6, drop=0.22)
