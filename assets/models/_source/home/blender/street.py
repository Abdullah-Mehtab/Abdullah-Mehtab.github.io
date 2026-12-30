# ABOUTME: Outside: the pavement and the road, garden walls with bushes behind them, the gate with his name beside it, the letter box, the pole with everybody's wires, a street lamp.
from things import *
from masonry import coping
from tree import bush


def truck(x, z):
    """The delivery truck of the road at the foot of every page, in the round. It looks to the right; the page drives it."""
    arch = [(1.55 + 0.5 * math.cos(math.radians(a)), 0.42 + 0.5 * math.sin(math.radians(a))) for a in range(170, 9, -16)]
    with part('truck', x, -0.1, z):
        box(4.7, 0.14, 1.1, 0, 0.62, 0, 'charcoal', c=0.02)
        box(3.0, 1.95, 1.9, -0.82, 0.9, 0, 'white', c=0.03); box(3.02, 0.24, 1.92, -0.82, 2.6, 0, 'steel', c=0.03)
        for y in (1.16, 2.2): box(2.8, 0.03, 0.014, -0.82, y, 0.955, 'metal')
        for px in (-1.3, -0.35): box(0.03, 1.04, 0.014, px, 1.17, 0.955, 'metal')
        prism([(0.74, 0.5), *arch, (2.4, 0.5), (2.4, 1.24), (2.02, 1.4), (1.64, 2.2), (0.74, 2.2)], 1.8, 0, 0, 0.9, 'blue'); prism([(0.98, 1.42), (1.86, 1.42), (1.55, 2.05), (0.98, 2.05)], 0.02, 0, 0, 0.912, 'glass')
        with at(1.842, 1.805, 0, rz=25.4): box(0.02, 0.72, 1.5, 0, -0.36, 0, 'glass')          # the windscreen lies on the slope of the cab
        box(0.018, 0.62, 0.016, 0.88, 1.36, 0.9, 'blueDark'); box(0.12, 0.025, 0.03, 1.0, 1.22, 0.91, 'steel', c=0.005); box(0.09, 0.22, 0.1, 2.0, 1.5, 0.95, 'charcoal', c=0.02)
        for s in (-1, 1): box(0.05, 0.16, 0.26, 2.41, 0.82, s * 0.62, 'bulb', glow=3); box(0.05, 0.2, 0.2, -2.33, 0.98, s * 0.7, 'red')
        box(0.08, 0.2, 1.8, 2.41, 0.5, 0, 'steel', c=0.02)
    for name, wx in (('truckWheel1', x - 1.45), ('truckWheel2', x + 1.55)):
        with part(name, wx, 0.32, z):
            for s in (-1, 1):
                lathe([(0.2, -0.12), (0.38, -0.12), (0.42, -0.08), (0.42, 0.08), (0.38, 0.12), (0.2, 0.12), (0.18, 0.09), (0, 0.09)], 0, 0, s * 0.76, 'rubber', 22, rx=90)
                lathe([(0.2, 0.0), (0.2, 0.1), (0.15, 0.125), (0.05, 0.13), (0, 0.13)], 0, 0, 0.76, 'steel', 18, rx=90) if s > 0 else None
            for k in range(5):
                with at(0, 0, 0.885, rz=72 * k): cyl(0.022, 0.012, 0.11, 0, -0.004, 'charcoal', 8, rx=90)
            cyl(0.05, 1.5, 0, 0, -0.75, 'charcoal', 10, rx=90)


def build():
    with room(STREET):
        far, wall = 30, 1.9
        with weight(0.22):
            panel((EDGE, -0.002, FACE), (1, 0, 0), (0, 0, -1), 6.5, 9 + FACE, 'pavement')
            panel((-far, -0.1, 18), (1, 0, 0), (0, 0, -1), 2 * far, 15.7, 'asphalt')
        with weight(0.4): panel((-far, -0.002, 2.3), (1, 0, 0), (0, 0, -1), 2 * far, 2.3 - FACE, 'pavement'); [panel((x, -0.002, FACE), (1, 0, 0), (0, 0, -1), wide, FACE + 0.3, 'pavement') for x, wide in ((-far, far - EDGE), (EDGE + 6.5, far - EDGE - 6.5))]
        panel((-far, -0.1, 2.3), (1, 0, 0), (0, 1, 0), 2 * far, 0.1, 'stone')
        with weight(0.4):
            for k in range(-11, 12): panel((k * 2.7 - 0.7, -0.097, 6.0), (1, 0, 0), (0, 0, -1), 1.4, 0.13, 'white')
        # the wall and the gate on the right
        gx = EDGE + 1.55
        for x in (gx, gx + 2.75):
            box(0.44, 2.15, 0.44, x, 0, -0.4, 'brickOld'); coping(0.56, 0.09, 0.56, 0.44, x, 2.15, -0.4); box(0.50, 0.16, 0.50, x, 0, -0.4, 'stone', c=0.01)
            cyl(0.05, 0.05, x, 2.24, -0.4, 'metalDark', 12); ball(0.13, x, 2.41, -0.4, 'shade', 24, 16, glow=2); mark('glow', x, 2.41, -0.4, size=0.13)
            lamp('point', x, 2.41, -0.16, 7, 0.12)
        box(1.31, wall, 0.24, EDGE + 0.665, 0, -0.4, 'brickOld'); coping(1.31, 0.08, 0.36, 0.24, EDGE + 0.665, wall, -0.4)
        long = far - gx - 2.97; box(long, wall, 0.24, far - long / 2, 0, -0.4, 'brickOld'); coping(long, 0.08, 0.36, 0.24, far - long / 2, wall, -0.4)
        # and the garden wall on the left, on past the edge of the picture
        box(far - EDGE, wall, 0.24, -(far + EDGE) / 2, 0, -0.4, 'brickOld'); coping(far - EDGE, 0.08, 0.36, 0.24, -(far + EDGE) / 2, wall, -0.4)
        for x, z, wide, high, seed in ((-15.0, -1.8, 2.8, 3.3, 39), (-18.6, -2.0, 3.0, 2.7, 43), (14.35, -1.9, 1.5, 2.7, 44), (19.7, -1.9, 2.8, 3.2, 41), (23.4, -2.1, 3.0, 2.6, 45)): bush(x, 1.2, z, wide, high, seed)
        def leaf_of_gate(w):
            for x in (0.03, w - 0.03): box(0.05, 1.7, 0.05, x, 0.08, 0, 'greenDark', c=0.004)
            for y in (0.08, 0.72, 1.74): box(w, 0.05, 0.05, w / 2, y, 0, 'greenDark', c=0.004)
            box(w - 0.1, 0.6, 0.012, w / 2, 0.12, 0, 'greenDark')
            for k in range(1, 8): cyl(0.011, 1.0, k * w / 8, 0.76, 0, 'greenDark', 8); lathe([(0.02, 0), (0.026, 0.02), (0, 0.09)], k * w / 8, 1.78, 0, 'brass', 8)
            with at(w / 2, 1.24, 0.0): tube([(0.2 * math.cos(a), 0.2 * math.sin(a), 0) for a in [k * math.pi / 10 for k in range(20)]], 0.012, 'brass', 6, closed=True)
        with at(gx + 0.22, 0, -0.42, ry=52): leaf_of_gate(1.14)
        with at(gx + 2.53, 0, -0.42, s=(-1, 1, 1)):
            with at(ry=38): leaf_of_gate(1.14)
        # his name by the gate, a bell, the letter box
        with part('nameplate', gx, 1.42, -0.172, moves=False, paint='nameplate'): sheet(0.36, 0.24)
        box(0.4, 0.28, 0.014, gx, 1.28, -0.182, 'black', c=0.004); box(0.06, 0.1, 0.02, gx, 1.06, -0.175, 'white', c=0.006); cyl(0.016, 0.014, gx, 1.12, -0.168, 'red', 12, rx=90)
        with at(EDGE + 0.75, 0, 0.25):
            cyl(0.035, 1.05, 0, 0, 0, 'woodDark', 10)
            rbox(0.26, 0.26, 0.44, 0, 1.03, 0, 'red', r=0.03, seg=2); cyl(0.13, 0.44, 0, 1.24, -0.22, 'red', 24, rx=90); box(0.17, 0.02, 0.012, 0, 1.22, 0.222, 'black')
            with part('flag', 0.135, 1.18, 0.05): box(0.012, 0.2, 0.02, 0, 0, 0, 'steel'); box(0.012, 0.07, 0.11, 0, 0.13, 0.05, 'yellow', c=0.003)
        # flowers over the wall, on the stems that carry them
        r = random.Random(12)
        for k in range(7):
            sx = EDGE + 0.2 + k * 0.17; top = 1.60 + 0.75 * math.sin(math.pi * (k + 0.5) / 7); tube(bend([(EDGE + 0.55 + 0.03 * k, 0, -0.22), (EDGE + 0.5 + 0.06 * k, 0.7, -0.22), (sx, 1.45, -0.20), (sx - 0.03, top, -0.2)], 4), 0.012, 'woodDark', 6)
        for k in range(260):
            a, b = r.uniform(-1, 1), r.uniform(0, 1); x = EDGE + 0.62 + a * 0.75; y = 1.30 + 1.15 * (1 - a * a) ** 0.5 * b + r.uniform(-0.1, 0.1); zz = -0.42 + r.uniform(0.05, 0.34) * (1.1 - b * 0.6)
            with at(x, y, zz, rx=r.uniform(-60, 60), ry=r.uniform(0, 360), rz=r.uniform(-40, 40)):
                s = r.uniform(0.045, 0.085); c_ = 'pink' if r.random() < 0.55 else r.choice(('green', 'greenDark'))
                v = [(0, 0, 0), (-s * 0.6, s * 0.6, 0.01), (0, s * 1.5, 0), (s * 0.6, s * 0.6, 0.01)]; add(v, [(0, 3, 2, 1)], c_, keep=True); add(v, [(0, 1, 2, 3)], c_, keep=True)
        # the lamp post by the gate
        with at(gx + 3.7, 0, 1.0):
            lathe([(0.12, 0), (0.12, 0.12), (0.06, 0.3), (0.042, 3.9)], col='metalDark', seg=14); tube(bend([(0, 3.85, 0), (-0.1, 4.25, 0.05), (-0.55, 4.4, 0.1), (-0.95, 4.32, 0.14)], 6), 0.03, 'metalDark', 9)
            lathe([(0.2, 0), (0.1, 0.12), (0.03, 0.16)], -0.95, 4.16, 0.14, 'metalDark', 18); cyl(0.17, 0.01, -0.95, 4.155, 0.14, 'bulb', 18, glow=4)
            lamp('spot', -0.95, 4.1, 0.14, 420, 0.16, aim=(-1.1, 0, 0.35), spread=112)
        # the pole at the far end of the wall, with everybody's wires
        px, pz = EDGE + 8.4, 0.7
        with at(px, 0, pz):
            cyl(0.13, 7.6, 0, 0, 0, 'concretePole', 12, r2=0.08)
            for y in (6.9, 6.3): box(1.5, 0.09, 0.09, 0, y, 0, 'metalDark')
            for y in (6.99, 6.39):
                for x in (-0.65, -0.3, 0.3, 0.65): lathe([(0.03, 0), (0.05, 0.03), (0.03, 0.06), (0.045, 0.1), (0, 0.13)], x, y, 0, 'ivory', 10)
            with at(0.0, 4.6, 0.22): rbox(0.6, 0.78, 0.5, 0, 0, 0, 'metal', r=0.05, seg=1); [box(0.03, 0.56, 0.12, -0.25 + k * 0.1, 0.1, 0.28, 'metal') for k in range(6)]; [lathe([(0.03, 0), (0.05, 0.04), (0.03, 0.08), (0.05, 0.12), (0, 0.17)], x, 0.78, 0, 'ivory', 9) for x in (-0.18, 0, 0.18)]
            for k in range(5): tube([(0.2 * math.cos(a), 5.6 + 0.03 * k + 0.05 * math.sin(3 * a + k), 0.2 * math.sin(a)) for a in [j * math.pi / 8 for j in range(16)]], 0.012, 'black', 5, closed=True)
        for k in range(4): tube(sag((px - 0.6 + k * 0.4, 7.05 - 0.6 * (k % 2), pz), (px + 13, 7.6 - 0.5 * (k % 3), pz - 1.5), 0.9, 14), 0.011, 'black', 5)
        truck(EDGE + 4.9, 3.75); lamp('spot', EDGE + 4.6, 4.6, 8.2, 420, 0.5, aim=(EDGE + 4.8, 1.2, 3.75), spread=58)
