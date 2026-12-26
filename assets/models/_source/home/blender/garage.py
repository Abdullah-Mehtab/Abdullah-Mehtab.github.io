# ABOUTME: The garage: the car of the driving page, nose out of the house, lamps on, with shelves and tyres round it.
from things import *
import car


def build():
    with at(*PLACE[GARAGE], 0), room(GARAGE):
        z = -DEEP
        with part('car', -0.1, 0, -1.25, moves=False): size = car.place(0, 0, 0, 4.5)
        # shelves along the back
        for y in (1.55, 2.0):
            box(4.2, 0.03, 0.34, 0, y, z + 0.17, 'metal');
            for x in (-1.9, -0.65, 0.65, 1.9): prism([(0, 0), (0, -0.2), (0.22, 0)], 0.02, x, y, z, 'metalDark', ry=-90)
        for x, w, h, c_ in ((-1.7, 0.42, 0.26, 'woodLight'), (-1.18, 0.34, 0.2, 'blue'), (0.95, 0.5, 0.24, 'woodLight'), (1.62, 0.4, 0.3, 'greenDark')): box(w, h, 0.26, x, 1.58, z + 0.17, c_, c=0.008)
        for x, c_ in ((-0.72, 'red'), (-0.56, 'yellow'), (-0.4, 'blue'), (0.3, 'steel'), (0.46, 'red')): cyl(0.06, 0.2, x, 1.58, z + 0.18, c_, 14, c=0.012); cyl(0.024, 0.02, x, 1.78, z + 0.18, 'charcoal', 10)
        for x, w, h, c_ in ((-1.4, 0.6, 0.3, 'cream'), (-0.7, 0.4, 0.22, 'red'), (0.1, 0.5, 0.28, 'woodLight'), (1.3, 0.7, 0.32, 'cream')): box(w, h, 0.28, x, 2.03, z + 0.17, c_, c=0.008)
        # tyres, a tool chest, a can, a jack
        with at(-1.95, 0, -2.6):
            for i in range(4): lathe([(0.2, 0), (0.31, 0.012), (0.335, 0.06), (0.335, 0.13), (0.31, 0.178), (0.2, 0.19), (0.19, 0.095), (0.2, 0)], 0.02 * (i % 2), 0.19 * i, 0.015 * i, 'rubber', 26)
        with at(1.88, 0, -2.75, ry=-10):
            box(0.62, 0.78, 0.44, 0, 0.1, 0, 'red', c=0.012);
            for i, y in enumerate((0.14, 0.34, 0.5, 0.64, 0.76)): box(0.56, 0.17 if i == 0 else 0.11, 0.014, 0, y, 0.222, 'red', c=0.004); box(0.4, 0.014, 0.02, 0, y + (0.13 if i == 0 else 0.085), 0.234, 'steel')
            for sx in (-0.24, 0.24): cyl(0.05, 0.03, sx, 0.05, 0.18, 'rubber', 14, rx=90)
            box(0.3, 0.12, 0.18, -0.08, 0.88, 0, 'blue', c=0.01); tube([(-0.2, 1.0, 0), (-0.2, 1.05, 0), (0.04, 1.05, 0), (0.04, 1.0, 0)], 0.009, 'black', 6)
        with at(1.86, 0, -1.35): box(0.3, 0.36, 0.17, 0, 0, 0, 'greenDark', c=0.02, ry=24); cyl(0.024, 0.05, 0.08, 0.36, 0.0, 'black', 10);
        with at(-2.05, 0, -1.2):
            lathe([(0.15, 0), (0.15, 0.02), (0.12, 0.02), (0.022, 0.42), (0, 0.42)], col='terracotta', seg=20); lathe([(0.088, 0.15), (0.066, 0.25)], col='white', seg=20)
        # the rolled up door over the opening, its rails
        box(BAY - 0.1, 0.34, 0.3, 0, CLEAR - 0.34, -0.22, 'metal', c=0.02)
        for k in range(3): box(BAY - 0.12, 0.012, 0.01, 0, CLEAR - 0.3 + k * 0.1, -0.066, 'metalDark')
        for s in (-1, 1): box(0.05, CLEAR - 0.3, 0.09, s * (HALF - 0.03), 0, -0.14, 'metalDark')
        # two strip lamps under the ceiling
        for x in (-1.2, 1.2):
            box(1.3, 0.05, 0.13, x, CLEAR - 0.42, -1.9, 'white', c=0.008); box(1.2, 0.03, 0.05, x, CLEAR - 0.45, -1.9, 'bulb', glow=3)
            for dx in (-0.5, 0.5): tube([(x + dx, CLEAR, -1.9), (x + dx, CLEAR - 0.372, -1.9)], 0.005, 'metalDark', 5)
            lamp('area', x, CLEAR - 0.48, -1.9, 46, (1.2, 0.12), aim=(x, 0, -1.9))
        # what falls in from the street, so that the car's nose and the list are not black against the lit room
        lamp('spot', 0, 2.9, 2.7, 46, 0.3, aim=(0, 0.4, 0.9), spread=74)
        # its headlamps, a light of their own
        nose = -1.25 + size['nose']
        for s in (-1, 1): lamp('spot', -0.1 + s * 0.6, 0.6, nose + 0.12, 60, 0.07, layer='screens', aim=(-0.1 + s * 0.62, 0.2, 4), spread=80)
