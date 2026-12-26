# ABOUTME: The roofs: terraces over the two low wings with plants, lights and washing; on the towers a stone pavilion, and the water tank beside an aerial that caught a kite.
from masonry import *


def terrace(s):
    """The flat roof of a low wing, next to its tower."""
    y = STOREY; x0, x1 = sorted((s * TOWER, s * EDGE)); panel((x0, y, FACE), (1, 0, 0), (0, 0, -1), x1 - x0, FACE + REAR, 'roofTile')
    for z in (0.16, -3.7): battlement(x0, x1, y, z)
    with at(s * (EDGE - 0.11), 0, 0, ry=90): battlement(0.06, 3.58, y, 0)


def tower(s):
    """The roof of a tower, with a hole in the left one where she goes down to the gallery."""
    x0, x1 = sorted((s * YARD, s * TOWER)); holes = [(x0 * -1 - 5.3, FACE + 4.3, x0 * -1 - 3.9, FACE + 5.7)] if s < 0 else []
    panel((x0, TOP, FACE), (1, 0, 0), (0, 0, -1), x1 - x0, FACE + REAR, 'roofTile', holes); battlement(x0, x1, TOP, 0.16)
    for x in (s * (TOWER - 0.11), s * (YARD + 0.11)):
        with at(x, 0, 0, ry=90): battlement(0.06, 7.2, TOP, 0)


def way_down():
    """The stair well under that hole: lit, with a door to the gallery."""
    x0, x1, z0, z1 = -5.3, -YARD - 0.2, -4.3, -5.7; y, high = STOREY, STOREY
    for a, b, c, d in ((x0 - 0.06, x0 + 1.46, z0 + 0.06, z0 + 0.06), (x0 - 0.06, x0 + 1.46, z1 - 0.06, z1 - 0.06)): box(b - a, 0.16, 0.12, (a + b) / 2, TOP, c, 'stone', c=0.01)
    for x in (x0 - 0.06, x0 + 1.46): box(0.12, 0.16, z0 - z1 + 0.24, x, TOP, (z0 + z1) / 2, 'stone', c=0.01)
    panel((x0, y, z0), (1, 0, 0), (0, 0, -1), x1 - x0, z0 - z1, 'floorTile'); panel((x0, y, z1), (1, 0, 0), (0, 1, 0), x1 - x0, high, 'wallStair'); panel((x0, y, z0), (0, 0, -1), (0, 1, 0), z0 - z1, high, 'wallStair'); panel((x1, y, z0), (-1, 0, 0), (0, 1, 0), x1 - x0, high, 'wallStair')
    panel((x1, y, z1), (0, 0, 1), (0, 1, 0), z0 - z1, high, 'wallStair', [(-4.55 - 0.8 - z1, 0, -4.55 - z1, 2.1)]); lamp('point', -4.7, y + 2.5, -5.0, 9, 0.1)


def build():
    with room(ROOF):
        with weight(0.35):
            for s in (-1, 1): terrace(s); tower(s)
            panel((-YARD, TOP, -BACK), (1, 0, 0), (0, 0, -1), 2 * YARD, REAR - BACK, 'roofTile'); battlement(-YARD, YARD, TOP, -BACK - 0.16); way_down()
        pavilion(-5.8, TOP, -1.9)
        # the tank, and the aerial with a kite caught in it
        tank(6.7, TOP, -1.9); ax, az = 4.6, -1.9; cyl(0.02, 3.0, ax, TOP, az, 'metal', 8); tube([(ax - 0.5, TOP + 2.7, az), (ax + 0.55, TOP + 2.7, az)], 0.012, 'metal', 6)
        for i in range(7): tube([(ax - 0.45 + i * 0.15, TOP + 2.7, az - 0.26 + i * 0.012), (ax - 0.45 + i * 0.15, TOP + 2.7, az + 0.26 - i * 0.012)], 0.007, 'metal', 5)
        with part('kite', ax - 0.42, TOP + 2.52, az + 0.16):
            with at(rz=24, rx=-12, ry=-14):
                k = 0.42; add([(0, k, 0), (-k, 0, 0.02), (0, -k, 0), (k, 0, 0.02)], [(0, 1, 2), (0, 2, 3)], 'kite', keep=True, glow=1); add([(0, k, -0.004), (-k, 0, 0.016), (0, -k, -0.004), (k, 0, 0.016)], [(2, 1, 0), (3, 2, 0)], 'kite', keep=True)
                add([(0, -k, 0.002), (-0.12, -k - 0.16, 0.002), (0.12, -k - 0.16, 0.002)], [(0, 1, 2)], 'ivory', keep=True); tube([(0, k, 0.004), (0, -k, 0.004)], 0.005, 'woodLight', 4); tube(bend([(-k, 0, 0.022), (0, 0.2, 0.006), (k, 0, 0.022)], 5), 0.005, 'woodLight', 4)
                tube(bend([(0, -k * 0.2, 0.012), (0.10, -k - 0.35, 0.05), (-0.04, -k - 0.80, 0.03), (0.09, -k - 1.25, 0.05)], 5), 0.004, 'ivory', 4)
        # bulbs on a wire from the pavilion's corner through the crown of the tree to the aerial
        px, py, pz = -5.8 + 1.56, TOP + 1.90, -1.9 + 1.44; ball(0.02, px, py, pz, 'brass', 8, 5); lights_on_string((px, py, pz), (ax, TOP + 2.35, az), 0.80, 17, 1.5)
        # the terraces: plants, bulbs on a wire from the tower to a pole at the corner
        for x, z, size, seed in ((-12.6, -0.7, 0.8, 3), (-9.2, -0.8, 0.7, 4), (9.3, -0.7, 0.8, 5), (12.5, -0.8, 0.9, 6)): plant(x, STOREY, z, size, 14, seed, r_pot=0.18)
        for s in (-1, 1): cyl(0.03, 1.95, s * 13.1, STOREY, -0.6, 'metalDark', 8); lights_on_string((s * 13.1, STOREY + 1.92, -0.6), (s * TOWER, STOREY + 2.7, -0.6), 0.45, 9, 1.1)
        # washing, at the back of the right one
        for x in (9.5, 12.9): cyl(0.026, 1.95, x, STOREY, -2.9, 'metal', 8)
        tube(sag((9.5, STOREY + 1.9, -2.9), (12.9, STOREY + 1.9, -2.9), 0.1, 14), 0.006, 'white', 5)
        for i, (x, w, h, colour) in enumerate([(10.05, 0.5, 0.72, 'ivory'), (10.75, 0.46, 0.6, 'clothBlue'), (11.45, 0.62, 0.95, 'cloth'), (12.2, 0.4, 0.55, 'teal')]):
            with part(f'washing{i}', x, STOREY + 1.82, -2.9):
                sheet(w, h, 0, -h / 2, 0.01, colour, nx=8, ny=6, shape=lambda u, v, k=i: (0, 0, 0.03 * math.sin(u * 8 + k) * (1 - v)), both=True, uv=False)
                for s in (-1, 1): box(0.014, 0.05, 0.02, s * w * 0.4, -0.02, 0.01, 'woodLight')
