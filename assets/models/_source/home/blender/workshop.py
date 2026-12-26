# ABOUTME: The workshop: a long bench under a board of tools, with one small object from each of the films, and a robot that follows its line on the floor.
from things import *


def tools():
    """The tools on the board, simple outlines hung on pegs."""
    def driver(x, y, c_, l=0.2): cyl(0.016, 0.09, x, y - 0.09, 0.03, c_, 9, c=0.004); cyl(0.0045, l - 0.09, x, y - l, 0.03, 'steel', 6)
    for i, c_ in enumerate(('red', 'yellow', 'blue', 'red')): driver(-1.02 + i * 0.075, 0.86, c_, (0.24, 0.2, 0.17, 0.14)[i])
    with at(-0.58, 0.62, 0.03):      # hammer
        cyl(0.013, 0.27, 0, -0.02, 0, 'wood', 8); box(0.13, 0.036, 0.034, 0, 0.24, 0, 'metalDark', c=0.006)
    for x in (-0.36, -0.2):          # pliers
        with at(x, 0.72, 0.028):
            for s in (-1, 1): tube(bend([(s * 0.035, -0.14, 0), (s * 0.028, -0.05, 0), (s * 0.008, 0.02, 0), (-s * 0.008, 0.075, 0)], 4), 0.009, 'red' if x < -0.3 else 'blue', 7)
            cyl(0.014, 0.012, 0, 0.01, -0.004, 'steel', 10, rx=90)
    with at(0.02, 0.72, 0.03): lathe([(0.075, 0), (0.075, 0.035), (0.045, 0.035), (0.045, 0)], col='black', seg=22, rx=90); lathe([(0.072, 0.004), (0.072, 0.031)], col='yellow', seg=22, rx=90)
    with at(0.26, 0.62, 0.03):       # a saw
        prism([(-0.14, 0.02), (0.2, -0.02), (0.2, 0.03), (-0.14, 0.12)], 0.006, col='steel'); box(0.1, 0.13, 0.024, -0.18, 0.0, 0, 'wood', c=0.012)
    for i in range(4): tube([(0.62 + i * 0.07, 0.86, 0.03), (0.62 + i * 0.07, 0.72 - i * 0.02, 0.03)], 0.008, 'steel', 7);
    for i in range(4): lathe([(0.017, 0), (0.017, 0.012), (0.008, 0.012), (0.008, 0)], 0.62 + i * 0.07, 0.715 - i * 0.02, 0.036, 'steel', 12, rx=90)
    for i, (c_, x) in enumerate((('red', -0.98), ('black', -0.8), ('green', -0.62), ('yellow', -0.44))):   # reels of wire
        with at(x, 0.24, 0.02): lathe([(0.055, 0), (0.055, 0.008), (0.03, 0.008), (0.03, 0.05), (0.055, 0.05), (0.055, 0.058)], col='woodLight', seg=16, rx=90); lathe([(0.046, 0.009), (0.046, 0.049)], col=c_, seg=16, rx=90)
    for k in range(3): tube([(0.16 + k * 0.2, 0.36 - 0.01 * k, 0.03), (0.16 + k * 0.2, 0.12, 0.03)], 0.007, 'metal', 7);
    for k in range(3): box(0.03, 0.06, 0.02, 0.16 + k * 0.2, 0.3, 0.03, 'charcoal', c=0.004)
    with at(0.86, 0.3, 0.03): lathe([(0.09, 0), (0.09, 0.014), (0.07, 0.014), (0.07, 0)], col='steel', seg=22, rx=90); box(0.024, 0.16, 0.014, 0, -0.24, 0, 'wood', c=0.005)


def pi_stand(x, y, z):
    """The little computer that does the work in Cyber Sentinel, on a stand, three times its real size so that it can be seen."""
    with at(x, y, z, ry=8):
        box(0.34, 0.02, 0.16, 0, 0, 0, 'woodDark', c=0.005)
        with at(0, 0.008, 0, rx=-16):
            box(0.3, 0.2, 0.01, 0, 0.012, 0, 'green', c=0.002)
            box(0.07, 0.07, 0.014, -0.03, 0.09, 0.01, 'steel', c=0.003); box(0.05, 0.05, 0.01, -0.12, 0.11, 0.009, 'black'); box(0.045, 0.03, 0.01, 0.05, 0.05, 0.009, 'black')
            for k in range(2): box(0.03, 0.05, 0.05, 0.133, 0.03 + k * 0.066, 0.02, 'steel', c=0.003)
            box(0.03, 0.05, 0.045, 0.133, 0.158, 0.02, 'steel', c=0.003)
            for k in range(16): box(0.007, 0.007, 0.016, -0.125 + k * 0.0135, 0.196, 0.012, 'brass');
            for k in range(3): box(0.03, 0.014, 0.012, -0.09 + k * 0.055, 0.014, 0.009, 'metal', c=0.002)
            for i, c_ in enumerate(('red', 'green')):
                with part(f'piLed{i}', 0.09 + i * 0.022, 0.19, 0.012): ball(0.006, col=c_, seg=8, rings=5, glow=4)
        cable([(0.155, 0.075, 0.02), (0.2, 0.07, 0.04), (0.27, 0.007, 0.06), (0.38, 0.007, 0.0), (0.44, 0.007, -0.14)], 0.007, 'blue')


def train(y, z):
    """An engine and two wagons on the shelf. The page moves them along it and through the walls."""
    with part('train', 0, y, z):
        with at(0.36, 0, 0):
            box(0.3, 0.03, 0.12, 0, 0.03, 0, 'black', c=0.004); cyl(0.052, 0.17, 0.015, 0.115, 0, 'red', 16, rz=-90, c=0.006) ; cyl(0.044, 0.01, 0.185, 0.115, 0, 'brass', 16, rz=-90)
            box(0.1, 0.135, 0.12, -0.09, 0.06, 0, 'red', c=0.006); box(0.13, 0.014, 0.145, -0.09, 0.195, 0, 'black', c=0.004); box(0.05, 0.05, 0.124, -0.09, 0.125, 0, 'shade', glow=2)
            cyl(0.014, 0.06, 0.14, 0.16, 0, 'black', 10, r2=0.02); lathe([(0.018, 0), (0.02, 0.02), (0, 0.035)], 0.07, 0.165, 0, 'brass', 10); ball(0.014, 0.196, 0.14, 0, 'bulb', 8, 6, glow=4)
            for x in (-0.1, 0.0, 0.1):
                for s in (-1, 1): cyl(0.027, 0.01, x, 0.027, s * 0.052 - 0.005 * (1 if s < 0 else 0), 'metalDark', 12, rx=90)
        for i, (x, c_) in enumerate(((0.03, 'blue'), (-0.27, 'yellow'))):
            with at(x, 0, 0):
                box(0.25, 0.022, 0.12, 0, 0.034, 0, 'black', c=0.004); box(0.23, 0.07, 0.115, 0, 0.056, 0, c_, c=0.005, skip='t'); box(0.21, 0.01, 0.1, 0, 0.098, 0, 'woodDark')
                for k in range(3): ball(0.03, -0.06 + k * 0.06, 0.112, 0, 'woodLight' if i else 'charcoal', 8, 6)
                for wx in (-0.075, 0.075):
                    for s in (-1, 1): cyl(0.024, 0.01, wx, 0.024, s * 0.052, 'metalDark', 12, rx=90)
                box(0.05, 0.01, 0.02, 0.15, 0.035, 0, 'metalDark')


def train_shelf(wide=BAY):
    """The shelf the train runs on, high along the back wall."""
    y, z = 2.36, -DEEP + 0.1
    box(wide, 0.022, 0.2, 0, y, z, 'wood', c=0.005)
    for k in range(6): prism([(0, 0), (0, -0.13), (0.13, 0)], 0.022, -wide / 2 + 0.5 + k * (wide - 1) / 5, y, z - 0.1, 'woodDark', ry=-90)
    for s in (-1, 1): box(wide, 0.008, 0.007, 0, y + 0.022, z + s * 0.045, 'steel')
    # a hole in the wall at each end: it goes through the whole floor
    for s in (-1, 1):
        arch = [(-0.098, 0), (0.098, 0), (0.098, 0.18)] + [(0.098 * math.cos(a), 0.18 + 0.09 * math.sin(a)) for a in [k * math.pi / 8 for k in range(1, 8)]] + [(-0.098, 0.18)]
        prism(arch, 0.004, s * (wide / 2 - 0.004), y + 0.022, z, 'black', ry=-90 * s)


def robot(x, z):
    """The line follower of 2022: two wheels, two eyes, a battery."""
    with part('robot', x, 0, z):
        box(0.2, 0.012, 0.15, 0, 0.045, 0, 'woodLight', c=0.003); box(0.2, 0.012, 0.15, 0, 0.1, 0, 'woodLight', c=0.003)
        for sx in (-0.08, 0.08):
            for sz in (-0.055, 0.055): cyl(0.005, 0.045, sx, 0.056, sz, 'brass', 7)
        for s in (-1, 1): cyl(0.042, 0.022, -0.045, 0.042, s * 0.086 - (0.022 if s < 0 else 0) + (0.0), 'yellow', 16, rx=90); cyl(0.032, 0.026, -0.045, 0.042, s * 0.088 - (0.026 if s < 0 else 0), 'black', 14, rx=90)
        cyl(0.006, 0.19, -0.045, 0.042, -0.095, 'steel', 8, rx=90)
        box(0.09, 0.03, 0.06, -0.03, 0.058, 0, 'black', c=0.004); box(0.075, 0.012, 0.055, 0.0, 0.112, 0, 'blue', c=0.002); box(0.03, 0.02, 0.09, 0.088, 0.112, 0, 'green', c=0.002)
        for s in (-1, 1): cyl(0.016, 0.022, 0.1, 0.13, s * 0.024, 'steel', 12, rz=-90)
        ball(0.008, -0.06, 0.12, 0.05, 'red', 8, 5, glow=4)
        cable([(-0.05, 0.112, 0.03), (-0.02, 0.15, 0.05), (0.03, 0.13, 0.03)], 0.004, 'red'); cable([(-0.05, 0.112, -0.03), (-0.01, 0.16, -0.045), (0.05, 0.13, -0.03)], 0.004, 'black')


def robot_path(t):
    """The line on the floor. The page drives the robot along the same one (robotLine in way.js)."""
    a = 2 * math.pi * t
    return 0.62 + 1.32 * math.cos(a) * (1 + 0.10 * math.cos(2 * a)), -0.92 + 0.44 * math.sin(a) + 0.11 * math.sin(2 * a)


def build():
    with at(*PLACE[WORKSHOP], 0), room(WORKSHOP):
        z = -DEEP
        # the board of tools
        with at(-0.62, 1.2, z):
            box(2.36, 1.0, 0.02, 0, 0, 0.012, 'cork', c=0.004);
            for a in (0, 0.965): box(2.44, 0.035, 0.035, 0, a, 0.02, 'woodDark')
            for s in (-1, 1): box(0.035, 1.0, 0.035, s * 1.2, 0, 0.02, 'woodDark')
            tools()
        # the bench
        with at(-0.5, 0, z + 0.44):
            box(3.1, 0.06, 0.78, 0, 0.84, 0, 'woodLight', c=0.01); box(3.0, 0.1, 0.04, 0, 0.74, 0.33, 'wood')
            for sx in (-1.44, -0.48, 0.48, 1.44): box(0.085, 0.84, 0.085, sx, 0, 0.3, 'wood', c=0.006); box(0.085, 0.84, 0.085, sx, 0, -0.3, 'wood')
            box(2.9, 0.03, 0.62, 0, 0.2, 0, 'wood')
            for x, w, h, c_ in ((-1.0, 0.7, 0.32, 'woodLight'), (-0.02, 0.6, 0.26, 'greenDark'), (0.92, 0.76, 0.36, 'woodLight')): box(w, h, 0.46, x, 0.23, 0.02, c_, c=0.008); box(0.16, 0.05, 0.01, x, 0.23 + h * 0.6, 0.253, 'black', c=0.003)
            top = 0.9
            # left: the monitor with the graph of alarms, the little computer in front of it
            with at(-1.12, top, -0.16, ry=7):
                box(0.24, 0.014, 0.16, 0, 0, 0, 'charcoal', c=0.004); box(0.04, 0.16, 0.03, 0, 0, -0.03, 'charcoal'); rbox(0.6, 0.38, 0.035, 0, 0.13, 0, 'black', r=0.012, seg=1)
                with part('sentinel', 0, 0.32, 0.0185, moves=False, paint='sentinel'): sheet(0.565, 0.345, col='screen', glow=4)
                lamp('area', 0, 0.32, 0.05, 6, (0.5, 0.3), layer='screens', aim=(0, 0.28, 1))
            pi_stand(-0.55, top, 0.12)
            # middle: a mat, the iron in its stand, a board under the glass
            box(0.62, 0.006, 0.42, 0.18, top, 0.1, 'teal', c=0.002)
            mark('steam', 0.4, top + 0.12, 0.02, high=0.6, wide=0.05, count=18)     # the iron smokes
            with at(0.42, top, 0.02, ry=-30): box(0.1, 0.02, 0.08, 0, 0, 0, 'black', c=0.004); lathe([(0.03, 0), (0.024, 0.05), (0.012, 0.1)], 0.02, 0.012, 0, 'metal', 12, rz=38); cyl(0.013, 0.13, -0.035, 0.083, 0, 'blue', 10, rz=38, c=0.004)
            box(0.16, 0.01, 0.11, 0.12, top + 0.006, 0.14, 'greenDark', ry=9);
            for k in range(5): box(0.02, 0.01, 0.02, 0.07 + k * 0.026, top + 0.016, 0.12 + (k % 2) * 0.035, 'black', ry=9)
            with at(0.0, top, -0.2):
                cyl(0.075, 0.025, 0, 0, 0, 'cream', 18, c=0.005); tube([(0, 0.02, 0), (-0.06, 0.32, 0.02)], 0.01, 'cream', 7); tube([(-0.06, 0.32, 0.02), (0.14, 0.46, 0.22)], 0.01, 'cream', 7)
                with part('lampShop', 0.14, 0.46, 0.22):
                    with at(rx=18): lathe([(0.1, -0.03), (0.125, -0.02), (0.125, 0.015), (0.1, 0.025)], col='cream', seg=26); cyl(0.1, 0.004, 0, -0.012, 0, 'glass', 24); lathe([(0.1, -0.024), (0.122, -0.021)], col='bulb', seg=26, glow=3)
                lamp('point', 0.14, 0.4, 0.23, 12, 0.08)
            # right: a street lamp from the home lab's street, a model the size of a bottle, and jars of screws
            with at(0.78, top, 0.06):
                box(0.34, 0.03, 0.24, 0, 0, 0, 'asphalt', c=0.004); box(0.11, 0.17, 0.1, -0.09, 0.03, -0.05, 'cream', c=0.003); prism([(-0.065, 0), (0.065, 0), (0, 0.06)], 0.11, -0.09, 0.2, 0.005, 'terracotta'); box(0.025, 0.05, 0.004, -0.09, 0.03, 0.001, 'woodDark')
                for dx in (-0.032, 0.032): box(0.022, 0.026, 0.004, -0.09 + dx, 0.12, 0.001, 'shade', glow=3)
                box(0.1, 0.13, 0.1, 0.08, 0.03, -0.05, 'clothBlue', c=0.003); prism([(-0.06, 0), (0.06, 0), (0, 0.055)], 0.11, 0.08, 0.16, 0.005, 'charcoal'); box(0.022, 0.026, 0.004, 0.08, 0.09, 0.001, 'shade', glow=3)
                cyl(0.004, 0.15, 0.005, 0.03, 0.07, 'metalDark', 6); tube([(0.005, 0.18, 0.07), (0.035, 0.18, 0.07)], 0.003, 'metalDark', 5); ball(0.009, 0.036, 0.173, 0.07, 'bulb', 8, 5, glow=4)
            for k, (x, c_) in enumerate(((1.12, 'steel'), (1.24, 'brass'), (1.36, 'metal'))): cyl(0.045, 0.1, x, top, -0.18, 'glass', 14); cyl(0.04, 0.05, x, top + 0.004, -0.18, c_, 12); cyl(0.047, 0.02, x, top + 0.1, -0.18, ('red', 'yellow', 'blue')[k], 14, c=0.003)
            mug(1.3, top, 0.2, 'red', ry=20)
        # the sheet with the points and the line through them
        with at(1.02, 1.36, z):
            with part('fitSheet', 0, 0.42, 0.004, moves=False, paint='fit', rz=1.4): sheet(0.72, 0.84, nx=6, ny=6, shape=lambda u, v: (0, 0, 0.02 * (abs(2 * u - 1) ** 3) * (1 - v)))
            for s in (-1, 1): cyl(0.009, 0.014, s * 0.33, 0.8, 0.0, 'red', 9, rx=90)
        # the rack of the home lab at the right
        with at(1.92, 0, z + 0.36):
            box(0.68, 1.42, 0.62, 0, 0.06, 0, 'black', c=0.01, skip='f'); box(0.62, 1.34, 0.02, 0, 0.1, 0.18, 'charcoal')
            for sx in (-1, 1):
                box(0.05, 1.42, 0.03, sx * 0.315, 0.06, 0.3, 'charcoal');
                for sz in (-0.24, 0.24): cyl(0.03, 0.06, sx * 0.26, 0, sz, 'rubber', 10)
            n = 0
            for i, (y, h, kind) in enumerate(((0.12, 0.2, 'server'), (0.34, 0.2, 'server'), (0.56, 0.1, 'server'), (0.68, 0.09, 'switch'), (0.79, 0.09, 'patch'), (0.92, 0.2, 'server'), (1.16, 0.26, 'shelf'))):
                box(0.58, h - 0.012, 0.1, 0, y, 0.25, ('metalDark', 'charcoal')[i % 2], c=0.004)
                if kind == 'server':
                    for k in range(4 if h > 0.15 else 3): box(0.1, h * 0.55, 0.01, -0.2 + k * 0.115, y + h * 0.2, 0.302, 'black', c=0.002)
                    with part(f'rackLed{n}', 0.24, y + h * 0.5, 0.304): box(0.012, 0.012, 0.004, col='green', glow=4)
                    n += 1
                if kind in ('switch', 'patch'):
                    for k in range(12): box(0.028, 0.024, 0.006, -0.23 + k * 0.04, y + 0.03, 0.302, 'black')
                    if kind == 'patch':
                        for k in (0, 2, 3, 6, 8, 11): cable([(-0.23 + k * 0.04, y + 0.04, 0.305), (-0.22 + k * 0.038, y - 0.01, 0.37), (-0.23 + (k * 0.8 + 1) * 0.04, y - 0.075, 0.306)], 0.006, ('blue', 'yellow', 'red')[k % 3])
            box(0.4, 0.12, 0.3, -0.05, 1.48, 0.05, 'woodLight', c=0.006, ry=6)
        # the stool, a bin, the robot's line on the floor
        with at(0.35, 0, -1.95): cyl(0.19, 0.045, 0, 0.6, 0, 'wood', 22, c=0.01); [tube([(0.1 * math.cos(a), 0.6, 0.1 * math.sin(a)), (0.2 * math.cos(a), 0, 0.2 * math.sin(a))], 0.014, 'metalDark', 7) for a in (0.8, 2.4, 3.9, 5.5)]; tube([(0.155 * math.cos(a), 0.24, 0.155 * math.sin(a)) for a in [k * math.pi / 8 for k in range(16)]], 0.009, 'metalDark', 6, closed=True)
        with at(-2.1, 0, -1.6): lathe([(0.15, 0), (0.19, 0.42), (0.185, 0.42), (0.145, 0.01), (0, 0.01)], col='metal', seg=20); ball(0.07, 0.03, 0.38, 0.02, 'paper', 7, 5); ball(0.06, -0.06, 0.4, 0.05, 'paper', 6, 5)
        track = [robot_path(k / 96) for k in range(96)]; wide = 0.026
        for side in (0,):
            v, f = [], []
            for k, (x, zz) in enumerate(track):
                nx, nz = track[(k + 1) % 96]; px, pz = track[k - 1]; ax, az = nx - px, nz - pz; l = math.hypot(ax, az); ox, oz = -az / l * wide, ax / l * wide
                v += [(x - ox, 0.004, zz - oz), (x + ox, 0.004, zz + oz)]
            for k in range(96): a, b = 2 * k, 2 * ((k + 1) % 96); f.append((a, a + 1, b + 1, b))
            add(v, f, 'black')
        robot(*robot_path(0))
        train_shelf();
        pendant('swingShop1', -1.05, -2.2, 0.62, 0.27, 'charcoal', 46); pendant('swingShop2', 0.55, -2.2, 0.62, 0.27, 'charcoal', 46)
        train(2.36 + 0.03, -DEEP + 0.1)
