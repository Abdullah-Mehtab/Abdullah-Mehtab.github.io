# ABOUTME: The front hall: the guest book on its stand, the hooks and the shoes, and the door that stands open to the street.
from things import *


def build():
    with at(*PLACE[HALL], 0), room(HALL):
        z = -DEEP
        # the stand with the guest book, in front
        with at(0.15, 0, -1.25):
            box(0.62, 0.05, 0.46, 0, 0, 0, 'woodDark', c=0.01); lathe([(0.1, 0.05), (0.055, 0.14), (0.045, 0.5), (0.045, 0.845)], col='woodDark', seg=16)
            with at(0, 0.88, -0.02, rx=42):
                box(0.8, 0.035, 0.54, 0, 0, 0, 'wood', c=0.008); box(0.8, 0.035, 0.03, 0, 0.03, 0.262, 'wood', c=0.006)
                box(0.66, 0.012, 0.44, 0, 0.035, -0.01, 'red', c=0.004)
                for s in (-1, 1):
                    bow = lambda u, v, k=s: (0, 0, 0.02 * math.sin(math.pi * min(1, (u if k > 0 else 1 - u) * 1.25 + 0.0)) + 0.004)
                    with part(f'book{"Left" if s < 0 else "Right"}', s * 0.156, 0.058, -0.01, moves=False, paint=f'book{"Left" if s < 0 else "Right"}'): sheet(0.312, 0.41, rx=-90, nx=8, ny=1, shape=bow)
                box(0.63, 0.018, 0.415, 0, 0.04, -0.01, 'paper', c=0.002)
                with part('pen', 0.2, 0.09, 0.09):
                    with at(ry=-32, rz=5): cyl(0.0075, 0.17, 0.085, 0, 0, 'black', 10, rz=90); cyl(0.0078, 0.05, 0.03, 0, 0, 'brass', 10, rz=90); lathe([(0, -0.022), (0.006, 0), (0.0075, 0.002)], -0.085, 0, 0, 'brass', 10, rz=-90)
        # a chest with a lamp and a mirror over it
        with at(-0.75, 0, z + 0.25):
            box(1.35, 0.04, 0.44, 0, 0.78, 0, 'wood', c=0.008); box(1.25, 0.36, 0.38, 0, 0.42, 0, 'wood', c=0.006)
            for sx in (-1, 1):
                for sz in (-0.15, 0.15): lathe([(0.018, 0), (0.03, 0.42)], sx * 0.58, 0, sz, 'woodDark', 8)
                box(0.58, 0.28, 0.012, sx * 0.31, 0.46, 0.193, 'woodLight', c=0.005); ball(0.016, sx * 0.31, 0.6, 0.208, 'brass', 10, 6)
            with at(-0.45, 0.82, 0): lathe([(0.075, 0), (0.08, 0.02), (0.03, 0.05), (0.055, 0.14), (0.05, 0.22), (0.014, 0.27), (0.014, 0.33), (0, 0.33)], col='teal', seg=20); lathe([(0.16, 0.31), (0.1, 0.52)], col='shade', seg=24, glow=2); lathe([(0.157, 0.312), (0.098, 0.519)], col='shade', seg=24, glow=2); ball(0.03, 0, 0.4, 0, 'bulb', 10, 6, glow=3); lamp('point', 0, 0.42, 0, 38, 0.09)
            with at(0.42, 0.82, 0.04): lathe([(0.05, 0), (0.13, 0.03), (0.15, 0.07), (0.142, 0.07), (0.12, 0.035), (0, 0.02)], col='ivory', seg=24); box(0.07, 0.012, 0.02, 0.02, 0.045, 0.0, 'brass', ry=30); cyl(0.02, 0.006, -0.03, 0.05, 0.02, 'steel', 12)
        with at(-0.75, 1.72, z):
            lathe([(0.36, 0), (0.4, 0.012), (0.4, 0.03), (0.35, 0.03), (0.35, 0.006)], col='brass', seg=40, rx=90); cyl(0.352, 0.012, 0, 0, 0.002, 'glass', 40, rx=90)
        # the hooks: a hood, a bag, a cap; under them the shoes
        with at(0.98, 0, z):
            box(1.2, 0.13, 0.025, 0, 1.68, 0.013, 'woodDark', c=0.006)
            for k in range(5): tube(bend([(-0.48 + k * 0.24, 1.74, 0.02), (-0.48 + k * 0.24, 1.72, 0.08), (-0.48 + k * 0.24, 1.77, 0.1)], 4), 0.009, 'brass', 6)
            hood = lambda u, v: (0.03 * math.sin(v * 5), 0, 0.055 * math.sin(math.pi * u) + 0.014 * math.sin(u * 17) * (1 - v))
            with at(-0.24, 1.16, 0.05): sheet(0.46, 0.92, 0, 0, 0, 'black', nx=16, ny=8, shape=hood, uv=False); rbox(0.24, 0.26, 0.12, 0, 0.34, 0.03, 'black', r=0.055, seg=3); [tube([(s * 0.03, 0.38, 0.091), (s * 0.034, 0.24, 0.078), (s * 0.036, 0.13, 0.062)], 0.005, 'white', 5) for s in (-1, 1)]; [rbox(0.11, 0.66, 0.08, s * 0.24, -0.34, 0.035, 'black', r=0.036, seg=2, rz=s * 5) for s in (-1, 1)]; rbox(0.28, 0.14, 0.02, 0, -0.32, 0.075, 'charcoal', r=0.008, seg=1)
            with at(0.25, 1.22, 0.06): rbox(0.32, 0.4, 0.14, 0, -0.1, 0.03, 'blueDark', r=0.05, seg=2); rbox(0.24, 0.18, 0.05, 0, -0.07, 0.11, 'blueDark', r=0.02, seg=2); [tube(bend([(s * 0.08, 0.28, 0.0), (s * 0.03, 0.42, 0.03), (0, 0.52, 0.05)], 4), 0.011, 'charcoal', 6) for s in (-1, 1)]
            box(1.15, 0.03, 0.34, 0, 0.3, 0.18, 'wood', c=0.006); box(1.15, 0.03, 0.34, 0, 0.06, 0.18, 'wood', c=0.006); [box(0.03, 0.33, 0.34, s * 0.56, 0, 0.18, 'wood') for s in (-1, 1)]
            for i, (x, y, c_) in enumerate(((-0.4, 0.09, 'leather'), (-0.08, 0.09, 'charcoal'), (0.28, 0.09, 'white'), (-0.3, 0.33, 'red'), (0.12, 0.33, 'black'))):
                for s in (-0.055, 0.055):
                    with at(x + s, y, 0.2): rbox(0.09, 0.05, 0.27, 0, 0, 0, c_, r=0.024, seg=1); rbox(0.086, 0.09, 0.13, 0, 0.01, -0.065, c_, r=0.03, seg=1)
        # the open door, its mat, umbrella stand, a tall plant
        with at(HALF, 0, -0.75 - 1.0):
            with at(0.02, 0, 0.0, ry=-80):
                box(0.05, 2.08, 0.96, 0, 0.02, 0.48, 'red', c=0.008)
                for s in (-1, 1): [box(0.012, 0.62, 0.6, s * 0.028, y, 0.48, 'red', c=0.006) for y in (0.24, 1.2)]; ball(0.032, s * 0.055, 1.02, 0.88, 'brass', 12, 8)
        opening(0.75, 1.75, 2.15, 1, col='woodDark'); shut_door(-1)
        box(0.62, 0.016, 0.9, HALF - 0.42, 0, -1.25, 'greenDark', c=0.004)
        with at(2.05, 0, -2.7): lathe([(0.12, 0), (0.14, 0.02), (0.14, 0.5), (0.13, 0.5), (0.125, 0.02), (0, 0.02)], col='teal', seg=20); [(cyl(0.028, 0.62, x, 0.1, zz, c_, 10, r2=0.012, rz=rz), tube(bend([(x - rz * 0.011, 0.72, zz), (x - rz * 0.013, 0.84, zz), (x - rz * 0.013 + 0.05, 0.87, zz), (x - rz * 0.013 + 0.08, 0.82, zz)], 4), 0.011, 'wood', 7)) for x, zz, rz, c_ in ((0.03, 0.02, -6, 'black'), (-0.04, -0.03, 7, 'red'))]
        plant(-2.02, 0, -1.5, 1.15, 15, 33, r_pot=0.2, wide=0.15, bow=1.0, pot='terracotta', away=(1, 0.2))
        pendant('swingHall', 0.15, -1.5, 0.62, 0.17, power=52, shape='globe')
        with at(1.98, 1.86, z): cyl(0.14, 0.03, 0, 0, 0, 'woodDark', 26, rx=90, c=0.006); cyl(0.12, 0.003, 0, 0, 0.0305, 'ivory', 26, rx=90); box(0.007, 0.075, 0.003, 0.02, -0.004, 0.036, 'black', rz=-52); box(0.006, 0.1, 0.003, 0, 0, 0.038, 'black')
