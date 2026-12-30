# ABOUTME: What several things of the street, the yard and the roofs have in common, made as carefully as the furniture in the rooms: wheels, pots, sacks, crates, glasses, cloth, fallen plaster, pipes, meters, shutters, doors, windows, boards with words.
# ABOUTME: Everything is drawn round its own foot at 0, 0, 0. What hangs on a wall has the wall at z 0 and comes out of it towards +z; at an opening the wall's face is z 0 as well and the opening goes back from it.
import json, os
import kit
from masonry import *
from place import *


# ---- small helps ---------------------------------------------------------------------------------------------------------

def ring(r, n=28, y=0.0, squash=1.0):
    """The points of a circle that lies flat, for tube(closed=True)."""
    return [(r * math.cos(2 * math.pi * k / n), y, r * squash * math.sin(2 * math.pi * k / n)) for k in range(n)]


def hoop(r, n=28, z=0.0):
    """The points of a circle that stands up and looks to +z."""
    return [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for k in range(n)]


def halo(x, y, z, size):
    """The soft light round a bulb. In the house the page finds its bulbs by itself, out of doors each one has to say where it is."""
    if kit._state['set'] != 'house': mark('glow', x, y, z, size=size)


def nap(y, turn=0.0):
    """Says that a cat may sleep here: over the middle of what is being drawn, so high, lying along +x after this turn (in radians)."""
    a, b = world(0, 0, 0), world(math.cos(turn), 0, -math.sin(turn)); mark('nap', 0, y, 0, turn=round(math.atan2(a.z - b.z, b.x - a.x), 3))


def rattles(x0, x1, z=0.0):
    """Tin that rattles when a paw hits it, from x0 to x1 (play.js, paw)."""
    b = world(x1, 0.3, z); mark('rattles', x0, 0.3, z, to=[round(q, 3) for q in (b.x, b.y, b.z)])


def reveal(x0, x1, y0, y1, deep, col, sill=None):
    """The inside of an opening in a wall: both sides, the top and the foot, as deep as the wall is thick."""
    panel((x0, y0, 0), (0, 0, -1), (0, 1, 0), deep, y1 - y0, col); panel((x1, y0, -deep), (0, 0, 1), (0, 1, 0), deep, y1 - y0, col)
    panel((x0, y1, -deep), (1, 0, 0), (0, 0, 1), x1 - x0, deep, col); panel((x0, y0, 0), (1, 0, 0), (0, 0, -1), x1 - x0, deep, sill or col)


# ---- turned things -------------------------------------------------------------------------------------------------------

def vessel(outer, wall, x=0, y=0, z=0, col='terracotta', seg=22, floor=None, **turn):
    """A turned thing one can look into. outer: its outside as (radius, height) from the foot to the rim; wall: how thick it is; floor: how high its bottom lies inside."""
    floor = floor or wall; low = next(((a, b) for a, b in zip(outer, outer[1:]) if a[1] <= floor <= b[1] and b[1] > a[1]), (outer[0], outer[1])); k = (floor - low[0][1]) / max(low[1][1] - low[0][1], 1e-6); r = low[0][0] + (low[1][0] - low[0][0]) * k - wall
    lathe([*outer, *[(max(q - wall, 0.002), h) for q, h in reversed(outer) if h > floor + 1e-4], (r, floor), (0, floor)], x, y, z, col, seg, caps='b', **turn)


def tea_glass(tea='chai', full=0.62):
    """The small ribbed glass that tea is drunk from: tea up to so much of it, and thick clear glass over that. 95 mm high, 72 wide."""
    h = 0.095; line = lambda y: 0.027 + 0.009 * (y / h) ** 1.3; top = 0.010 + (h - 0.010) * full
    lathe([(0.022, 0), (0.0265, 0.004), (0.0275, 0.010)], col='glass', seg=20, caps='b'); lathe([(0.0275, 0.010), (line(0.03), 0.03), (line(top), top)], col=tea, seg=20)
    lathe([(line(top), top), (line(h), h), (line(h) - 0.003, h), (line(top) - 0.003, top + 0.001)], col='glass', seg=20); cyl(line(top) - 0.003, 0.001, 0, top, 0, tea, 20, caps='t')


def bucket(r=0.15, high=0.28, col='zinc', water=None):
    """A bucket of zinc: three pressed rings, a rolled rim, two ears and a wire handle that has fallen to one side."""
    k = r / 0.15; side = lambda y: 0.105 * k + 0.045 * k * y / high; body = [(side(0) - 0.004, 0), (side(0), 0.006)]
    for y in (0.35, 0.62, 0.88): body += [(side(y * high - 0.012), y * high - 0.012), (side(y * high) + 0.004, y * high), (side(y * high + 0.012), y * high + 0.012)]
    vessel([*body, (r, high)], 0.004, col=col, seg=24, floor=0.012); tube(ring(r + 0.001, 24, high), 0.006, col, 6, closed=True)
    for s in (-1, 1): box(0.012, 0.045, 0.034, s * (r - 0.002), high - 0.062, 0, col, c=0.004)
    tube([(r * 1.04 * math.cos(a), high - 0.035 + 0.055 * math.sin(a) * 0.5, r * 1.12 * math.sin(a)) for a in [math.pi * k / 10 for k in range(11)]], 0.0035, 'metal', 5)
    if water:
        with numbered(STILL): cyl(side(water) - 0.005, 0.002, 0, water, 0, 'waterDark', 24, caps='t')


# ---- what goods come in --------------------------------------------------------------------------------------------------

def crate(w=0.50, h=0.29, d=0.35, col='woodLight', seed=1):
    """A light fruit crate: thin laths nailed to four corner posts, a hand's breadth of air between them."""
    r = random.Random(seed); rows = 3; high = h * 0.25; step = (h - high) / (rows - 1)
    for sx in (-1, 1):
        for sz in (-1, 1): box(0.028, h - 0.006, 0.028, sx * (w / 2 - 0.026), 0, sz * (d / 2 - 0.026), 'wood')
    for k in range(rows):
        y = k * step
        for s in (-1, 1):
            box(w, high, 0.010, r.uniform(-0.002, 0.002), y, s * (d / 2 - 0.006), col, c=0.002, rz=r.uniform(-0.5, 0.5)); box(0.010, high, d - 0.024, s * (w / 2 - 0.006), y, 0, col, c=0.002, rx=r.uniform(-0.5, 0.5))
            for e in (-1, 1): box(0.006, 0.006, 0.004, e * (w / 2 - 0.026), y + high / 2, s * d / 2, 'metalDark')
    for k in range(4): box(w - 0.03, 0.009, (d - 0.07) / 4, 0, 0.004, -d / 2 + 0.035 + (k + 0.5) * (d - 0.07) / 4, col, c=0.002)


def full_sack(w=0.72, h=0.22, d=0.42, cloth_='jute', seed=1):
    """A full sack that lies on its side: full in the middle, flat where it is sewn up at both ends, its four corners pulled out like ears, and flat below where it lies."""
    r = random.Random(seed); n, m = 20, 16; a_, b_ = (r.uniform(0, 6.3) for _ in range(2)); v = []
    for i in range(m + 1):
        t = math.sin(math.pi * (i / m - 0.5)); full = max(0.09, (1 - abs(t) ** 3.4) ** 0.6); wide = d * (0.90 + 0.10 * abs(t) ** 6); mid = h * (0.5 - 0.17 * abs(t) ** 5)
        for k in range(n):
            q = 2 * math.pi * k / n; c, s = math.cos(q), math.sin(q); ear = 0.030 * abs(t) ** 14 * abs(c) ** 6; lump = 1 + 0.030 * math.sin(3 * t + 2 * q + a_) + 0.022 * math.sin(7 * t - q + b_) * (1 - abs(t) ** 6)
            v.append((w / 2 * t + math.copysign(ear, t), max(0.0, mid + h * full / 2 * math.copysign(abs(s) ** 0.78, s) * lump), wide / 2 * math.copysign(abs(c) ** 0.72, c)))
    add(v, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(m) for k in range(n)] + [tuple(range(n)), tuple(m * n + k for k in range(n))], cloth_, smooth=True)
    for i in (1, m - 1): tube([(x, y + 0.0015, z) for x, y, z in v[i * n:i * n + n // 2 + 1]], 0.0030, 'ivory', 5)          # the thread it is sewn up with


# ---- cloth, plaster ------------------------------------------------------------------------------------------------------

def cloth(shape, nx, ny, col, back=None, gap=0.003):
    """A piece of cloth, seen from both sides. shape(u, v) gives the place of every point, u from left to right and v from the lower edge up; laid flat like that it looks to +z.
    Its two sides lie a few millimetres apart and bend along the same lines: two faces in one place would take each other's light."""
    p = [[Vector(shape(i / nx, j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]; flat_, out = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            n = (p[j][min(i + 1, nx)] - p[j][max(i - 1, 0)]).cross(p[min(j + 1, ny)][i] - p[max(j - 1, 0)][i]); flat_.append(p[j][i]); out.append(n.normalized() * gap if n.length > 1e-12 else Vector((0, 0, gap)))
    f = [t for j in range(ny) for i in range(nx) for k in (j * (nx + 1) + i,) for t in ((k, k + 1, k + nx + 2), (k, k + nx + 2, k + nx + 1))]
    add([tuple(a + n) for a, n in zip(flat_, out)], f, col, smooth=True, keep=True); add([tuple(a - n) for a, n in zip(flat_, out)], [tuple(reversed(t)) for t in f], back or col, smooth=True, keep=True)


def ragged(w, h, r, n=28, rough=0.09, square=0.62):
    """The rim of a patch nobody has cut straight: a rounded rectangle about 0, as wide as w and as high as h. square: 1 is a circle, less has corners. r: the chance numbers of whoever draws it."""
    out, p = [], 2 / square
    for k in range(n): a = 2 * math.pi * (k + r.uniform(-0.3, 0.3)) / n; c, s = math.cos(a), math.sin(a); q = (abs(c) ** p + abs(s) ** p) ** (-1 / p) * (1 + r.uniform(-rough, rough * 0.4)); out.append((w / 2 * q * c, h / 2 * q * s))
    return out


def plaster(x, y, w, h, col, r, thick=0.013, n=28, rough=0.09, square=0.62):
    """Plaster that is still on a wall where the rest has fallen: a sheet with a broken rim as thick as a finger. Its middle is at x and y, the wall at z 0. The other way round it does for a place that was mended."""
    prism([(x + a, y + b) for a, b in ragged(w, h, r, n, rough, square)], thick, 0, 0, thick, col, caps='f')


def stain(x, z, w, d, col, r, y=0.004, n=30, rough=0.14, square=0.9):
    """Something dark or pale that lies on the ground and has no height: water, oil, a mended place. It has run there, so its rim is one soft line and not a broken one."""
    waves = [(k, r.uniform(0, 2 * math.pi), r.uniform(0.6, 1) / k ** 0.7) for k in (2, 3, 4, 5)]; p, out = 2 / square, []
    for k in range(n): a = 2 * math.pi * k / n; c, s = math.cos(a), math.sin(a); q = (abs(c) ** p + abs(s) ** p) ** (-1 / p) * (1 - rough * 0.7 + rough * sum(m * math.sin(j * a + b) for j, b, m in waves)); out.append((w / 2 * q * c, d / 2 * q * s))
    with numbered(THIN), at(x, y, z, rx=-90): flat(out, 0, col)


# ---- wheels --------------------------------------------------------------------------------------------------------------

def spoked_wheel(r, thick, spokes=18, hub=0.026, wide=0.075, rim='steel', tyre='rubber', sides=34):
    """A wheel with wire spokes that rolls along x, its middle at 0. r: up to the outside of the tyre; thick: half as thick as the tyre is; wide: the hub, from end to end. The spokes cross, as real ones do."""
    q = r - 1.75 * thick; tube(hoop(r - thick, sides), thick, tyre, 8, closed=True)
    lathe([(q - 0.35 * thick, -0.62 * thick), (q + 0.30 * thick, -0.90 * thick), (q + 0.30 * thick, 0.90 * thick), (q - 0.35 * thick, 0.62 * thick), (q - 0.60 * thick, 0), (q - 0.35 * thick, -0.62 * thick)], col=rim, seg=sides, rx=90)
    cyl(hub * 0.62, wide, 0, 0, -wide / 2, rim, 12, rx=90); [cyl(hub, 0.006, 0, 0, s * wide * 0.36 - 0.003, rim, 14, rx=90) for s in (-1, 1)]
    for k in range(spokes):
        a = 2 * math.pi * k / spokes; lean, s = (0.62 if k % 4 < 2 else -0.62), (1 if k % 2 else -1); tube([(hub * 0.92 * math.cos(a), hub * 0.92 * math.sin(a), s * wide * 0.36), (q * math.cos(a + lean), q * math.sin(a + lean), 0)], 0.0018, rim, 4, ends=False)


def disc_wheel(r, wide, hub=0.56, rim='steel', sides=30, nuts=4):
    """A small thick wheel on a pressed steel rim that rolls along x, its middle at 0, as a rickshaw has it. hub: how much of its radius the rim takes."""
    w, q = wide / 2, r * hub; lathe([(q, -w * 0.92), (r * 0.80, -w), (r * 0.94, -w * 0.94), (r, -w * 0.62), (r, w * 0.62), (r * 0.94, w * 0.94), (r * 0.80, w), (q, w * 0.92)], col='rubber', seg=sides, rx=90)
    lathe([(0, -w * 0.60), (q * 0.72, -w * 0.62), (q * 0.90, -w * 0.95), (q, -w * 0.95), (q, w * 0.95), (q * 0.92, w * 0.95), (q * 0.80, w * 0.42), (q * 0.55, w * 0.30), (q * 0.36, w * 0.55), (q * 0.20, w * 0.62), (0, w * 0.62)], col=rim, seg=22, rx=90)
    for k in range(nuts): a = 2 * math.pi * k / nuts + 0.4; cyl(0.009, 0.012, q * 0.55 * math.cos(a), q * 0.55 * math.sin(a), w * 0.29, 'metalDark', 6, rx=90)


# ---- what hangs on every wall --------------------------------------------------------------------------------------------

def drain_pipe(top, foot=0.16, r=0.055, col='pipe', out=0.075):
    """A grey drain pipe down a wall: sockets where one length meets the next, iron clamps, and a bent shoe at its foot. Nobody climbs it."""
    with numbered(SLICK):
        cyl(r, top - foot - 0.10, 0, foot + 0.10, out, col, 18)
        y = foot + 1.75
        while y < top - 0.4: lathe([(r, -0.050), (r * 1.22, -0.046), (r * 1.22, 0.040), (r * 1.10, 0.050), (r, 0.050)], 0, y, out, col, 18); y += 1.95
        y = foot + 1.05
        while y < top - 0.3:
            lathe([(r + 0.001, -0.014), (r + 0.007, -0.014), (r + 0.007, 0.014), (r + 0.001, 0.014)], 0, y, out, 'metalDark', 18); box(0.020, 0.026, max(out - r, 0.012), 0, y - 0.013, (out - r) / 2, 'metalDark')
            if y < 2.4: [cyl(0.006, 0.010, s * (r + 0.012), y, out + 0.004, 'metalDark', 6, rx=90) for s in (-1, 1)]; [box(0.022, 0.026, 0.010, s * (r + 0.012), y - 0.013, out, 'metalDark', c=0.002) for s in (-1, 1)]          # its two screws, where somebody sees them
            y += 1.95
        tube(bend([(0, foot + 0.15, out), (0, foot + 0.02, out), (0, foot - 0.035, out + 0.045), (0, foot - 0.065, out + 0.125)], 3), r + 0.005, col, 18)          # the shoe goes over the pipe


def gas_meter(high, inlet=(0.115, 0.05, 1), col='metal'):
    """A gas meter at a house's door, its foot at 0 and so high over the ground: a pressed tub hung from two necks on its top, a rim where its halves meet, a counter in front, and the stiff yellow pipe that brings the gas out of the ground.
    inlet: how far beside the meter that pipe comes up, how far before the wall, and at which neck it ends (-1 left, 1 right)."""
    w, d, deep, c = 0.195, 0.135, 0.074, 0.022; round_ = [(-w / 2 + c, d / 2), (w / 2 - c, d / 2), (w / 2, d / 2 - c), (w / 2, -d / 2 + c), (w / 2 - c, -d / 2), (-w / 2 + c, -d / 2), (-w / 2, -d / 2 + c), (-w / 2, d / 2 - c)]
    rows = [(0.80, 0.0), (0.95, 0.012), (1.0, 0.036), (1.0, 0.124), (1.055, 0.124), (1.055, 0.137), (0.985, 0.137), (0.985, 0.200), (0.90, 0.214)]; hx, hz, s = inlet
    with numbered(SLICK):
        add([(px * k, h, deep + pz * k) for k, h in rows for px, pz in round_], [(j * 8 + (k + 1) % 8, (j + 1) * 8 + (k + 1) % 8, (j + 1) * 8 + k, j * 8 + k) for j in range(len(rows) - 1) for k in range(8)] + [tuple(range(8)), tuple(8 * len(rows) - 1 - k for k in range(8))], col, smooth=True)
        box(0.090, 0.045, 0.028, 0.022, 0.148, deep + d / 2 + 0.009, 'metalDark', skip='k'); sheet(0.064, 0.020, 0.022, 0.172, deep + d / 2 + 0.0275, 'ivory', uv=False)
        for t in (-1, 1): cyl(0.021, 0.018, t * 0.055, 0.212, deep, 'metalDark', 6)
        tube([(-s * 0.055, 0.228, deep), (-s * 0.055, 0.292, deep), (-s * 0.055, 0.315, deep - 0.022), (-s * 0.055, 0.315, 0)], 0.0135, 'metalDark', 6, ends=False); tube([(s * 0.055, 0.228, deep), (s * 0.055, 0.278, deep), (hx - (hx - s * 0.055) * 0.25, 0.302, (deep + 3 * hz) / 4), (hx, 0.278, hz), (hx, 0.225, hz)], 0.0135, 'metalDark', 6)
    with numbered(AIRY): tube([(hx + 0.012 * s, -high - 0.01, hz + 0.012), (hx - 0.004 * s, -high * 0.55, hz + 0.004), (hx, 0.262, hz)], 0.0165, 'hose', 7)


def power_meter(up=1.0):
    """The meter that counts the current: a dark box with a round glass, its seal, and the cable that goes up from it."""
    with numbered(SLICK): rbox(0.18, 0.27, 0.115, 0, 0.045, 0.060, 'metalDark', r=0.012, seg=2); lathe([(0.070, 0), (0.074, 0.012), (0.066, 0.030), (0.040, 0.040), (0, 0.043)], 0, 0.21, 0.112, 'glass', 22, rx=90); box(0.060, 0.022, 0.004, 0, 0.217, 0.1545, 'ivory'); box(0.10, 0.055, 0.030, 0, 0, 0.040, 'metalDark', c=0.004)
    with numbered(AIRY): tube(bend([(-0.03, 0.31, 0.05), (-0.03, 0.40, 0.030), (-0.05, 0.31 + up * 0.5, 0.012), (-0.03, 0.31 + up, 0.012)], 5), 0.006, 'black', 6); tube(bend([(0.03, 0.31, 0.05), (0.035, 0.42, 0.028), (0.02, 0.31 + up * 0.5, 0.012), (0.05, 0.31 + up, 0.012)], 5), 0.006, 'black', 6)


def hook_plate():
    """Where the wires reach a house: an iron plate, a bent rod, and the white insulator they are tied to. The wire's end is at (0, 0.075, 0.150). It hangs high up, so it is plain."""
    with numbered(SLICK): box(0.10, 0.14, 0.008, 0, -0.07, 0.004, 'rust'); tube(bend([(0, 0, 0.006), (0, 0, 0.085), (0, 0.008, 0.130), (0, 0.040, 0.150)], 2), 0.008, 'rust', 6); lathe([(0.016, 0), (0.030, 0.010), (0.018, 0.030), (0.027, 0.048), (0.012, 0.064), (0, 0.066)], 0, 0.036, 0.150, 'ivory', 10)


def wall_socket(col='ivory'):
    """A plug point on a wall, out in the open under a small tin roof."""
    with numbered(SLICK): box(0.095, 0.095, 0.030, 0, 0, 0.015, col, c=0.005); [cyl(0.006, 0.002, x, y, 0.0305, 'black', 8, rx=90) for x, y in ((-0.018, 0.036), (0.018, 0.036), (0, 0.064))]; prism([(0, 0), (0.040, -0.074), (0.045, -0.071), (0.006, 0.004)], 0.130, -0.065, 0.155, 0, 'metalDark', ry=-90)


def bare_bulb(x, y, z, drop, power, r=0.032, shade=None):
    """A bulb that hangs on its cord, its middle at (x, y, z), the cord so long. shade: the colour of a small enamel plate over it. A lamp is three things: the glass one sees, the light it gives, and the soft halo."""
    with numbered(AIRY):
        tube([(x, y + drop, z), (x, y + 0.080, z)], 0.0045, 'black', 5); lathe([(0.014, 0.030), (0.017, 0.034), (0.017, 0.066), (0.009, 0.080)], x, y, z, 'brass', 12); ball(r, x, y, z, 'bulb', 16, 10, squash=(1, 1.12, 1), glow=3)
        if shade: lathe([(0.125, 0.022), (0.128, 0.026), (0.095, 0.052), (0.040, 0.078), (0.020, 0.084)], x, y, z, shade, 24); inner_skin([(0.124, 0.022), (0.092, 0.047), (0.038, 0.072), (0.010, 0.077)], x, y, z, seg=24, glow=1)
    halo(x, y, z, r); lamp('point', x, y - r - 0.035, z, power, 0.05)


def street_lamp(x, y, z, aim, foot=0.20):
    """A lamp for the street on an iron arm that comes out of a wall. x, y, z: where the lamp hangs; foot: how far the plate on the wall lies to its left. Its light goes to the place aim. The arm gets the weight that whoever draws it has set."""
    f = x - foot
    with numbered(SLICK):
        box(0.090, 0.50, 0.012, f, y - 0.84, 0.020, 'metalDark', skip='k'); line = bend([(f, y - 0.42, 0.014), (f + 0.06, y - 0.36, 0.45), (f + 0.13, y - 0.18, 0.98), (x - 0.02, y + 0.17, 1.36), (x, y + 0.27, z - 0.05), (x, y + 0.15, z)], 2); tube(line, 0.020, 'metalDark', 8, ends=False); tube([(f, y - 0.79, 0.022), (f + 0.075, y - 0.31, 0.60)], 0.012, 'metalDark', 6, ends=False)
        lathe([(0.205, -0.012), (0.200, 0.012), (0.100, 0.120), (0.032, 0.165)], x, y, z, 'metalDark', 22); lathe([(0.17, 0), (0.205, -0.012)], x, y, z, 'white', 22, glow=1)
    cyl(0.17, 0.01, x, y - 0.006, z, 'bulb', 22, glow=4, caps='b'); halo(x, y - 0.02, z, 0.12); lamp('spot', x, y - 0.055, z, 760, 0.16, aim=aim, spread=104)


def wall_bulb(power, col='greenDark'):
    """A bulb under a deep bell of tin on a bent iron arm that comes out of the wall. The bell is so steep that nobody lies on it."""
    with numbered(SLICK):
        cyl(0.045, 0.012, 0, 0, 0, col, 12, rx=90, caps='t'); tube(bend([(0, 0, 0.010), (0, 0.10, 0.060), (0, 0.14, 0.17), (0, 0.10, 0.27), (0, 0.045, 0.29)], 2), 0.010, col, 5, ends=False)
        lathe([(0.012, 0.062), (0.040, 0.040), (0.074, -0.034), (0.080, -0.052)], 0, 0, 0.29, col, 16); inner_skin([(0.077, -0.051), (0.036, 0.032), (0.004, 0.038)], 0, 0, 0.29, seg=16, glow=1); cyl(0.013, 0.045, 0, -0.004, 0.29, 'brass', 7, caps='b'); ball(0.032, 0, -0.034, 0.29, 'bulb', 12, 7, glow=3)
    halo(0, -0.034, 0.30, 0.032); lamp('point', 0, -0.105, 0.30, power, 0.06)


# ---- doors, windows, shutters --------------------------------------------------------------------------------------------

def slatted(w, h, col='shutterRust', pitch=0.077, deep=0.012):
    """A roller shutter that is let down: slat over slat, each bent outwards a little. Its foot is at 0, it looks to +z."""
    n = max(2, round(h / pitch)); p = h / n; line = [(0.0, 0.0)] + [q for k in range(n) for q in ((deep, (k + 0.16) * p), (deep, (k + 0.78) * p), (0.0, (k + 1) * p))]; m = len(line)
    add([(x, y, z) for x in (-w / 2, w / 2) for z, y in line], [(k, k + m, k + m + 1, k + 1) for k in range(m - 1)], col, keep=True)


def shut_shop(w, h, col='shutterRust', deep=0.10):
    """A closed shop: the shutter in its two rails, a bar at its foot with a padlock at each end, set back in the opening."""
    p = h / max(2, round(h / 0.077))
    with at(0, 0, -deep):
        slatted(w - 0.06, h, col, p); rattles(-w / 2 + 0.1, w / 2 - 0.1, 0.012)
        for s in (-1, 1): box(0.045, h, 0.055, s * (w / 2 - 0.0225), 0, 0.012, 'metalDark', c=0.005)
        box(w - 0.09, 0.055, 0.030, 0, 0.004, 0.016, 'metalDark', c=0.006)
        for s in (-1, 1): x = s * (w / 2 - 0.17); tube([(x + 0.018 * math.cos(a), 0.052 + 0.026 * math.sin(a), 0.038) for a in [math.pi * k / 8 for k in range(9)]], 0.0035, 'steel', 6); box(0.046, 0.040, 0.018, x, 0.014, 0.040, 'brass', c=0.004)


def leaf_of_door(w, h, col='wood', edge='woodDark', panels=3):
    """One leaf of an old wooden door, hung at its left edge, the wall behind it: a frame, and panels that stand back in it."""
    deep = 0.045; bar = min(0.10, w * 0.17); box(w - 0.02, h - 0.02, deep * 0.6, w / 2, 0.01, -0.004, edge, c=0.004); [box(bar, h, deep, x, 0, 0, col, c=0.006) for x in (bar / 2, w - bar / 2)]; rows = [h * k / panels for k in range(panels + 1)]
    for k, y in enumerate(rows): b = bar * (1.5 if k == 0 else 1.0); box(w - 2 * bar, b, deep, w / 2, min(max(y - b / 2, 0), h - b), 0, col, c=0.006)
    for low, high in zip(rows, rows[1:]): box(w - 2 * bar - 0.05, high - low - bar - 0.05, 0.020, w / 2, low + bar / 2 + 0.030, 0.008, col, c=0.009)


def louvre(w, h, col='windowGreen', slats=None, tilt=34):
    """A leaf of a shutter with slanting slats, hung at its left edge, seen from both sides."""
    bar, n = 0.042, slats or max(5, round(h / 0.062)); [box(bar, h, 0.030, x, 0, 0, col, c=0.004) for x in (bar / 2, w - bar / 2)]; [box(w - 2 * bar, bar, 0.030, w / 2, y, 0, col, c=0.004) for y in (0, h * 0.5 - bar / 2, h - bar)]
    for low, high in ((bar, h * 0.5 - bar / 2), (h * 0.5 + bar / 2, h - bar)):
        m = max(2, round(n / 2)); [box(w - 2 * bar, (high - low) / m * 1.05, 0.007, w / 2, low + (k + 0.02) * (high - low) / m, 0, col, rx=-tilt) for k in range(m)]


def window_in(w, h, deep=0.10, wood='woodDark', lit=False, bars=(1, 1), sill='stone', curtain=None):
    """A window in an opening of a wall, its foot at 0: frame, bars, panes that are dark or have a lamp behind them, a sill that stands out a hand's breadth."""
    with at(0, 0, -deep):
        f = 0.055; [box(f, h, 0.06, s * (w / 2 - f / 2), 0, 0, wood, c=0.005) for s in (-1, 1)]; [box(w - 2 * f, f, 0.06, 0, y, 0, wood, c=0.005) for y in (0, h - f)]
        sheet(w - 2 * f, h - 2 * f, 0, h / 2, -0.012, 'shade' if lit else 'paneDark', uv=False, glow=2 if lit else 0)
        for i in range(bars[0]): box(0.030, h - 2 * f, 0.040, -w / 2 + w * (i + 1) / (bars[0] + 1), f, 0, wood, c=0.004)
        for i in range(bars[1]): box(w - 2 * f, 0.028, 0.028, 0, h * (i + 1) / (bars[1] + 1) - 0.014, 0, wood, c=0.004)
        if curtain: sheet(w * 0.42, h - 2 * f, -w * 0.25, h / 2, -0.006, curtain, nx=14, ny=1, shape=lambda u, v: (0, 0, 0.004 * math.sin(u * 22)), uv=False, glow=2 if lit else 0)
    if sill: box(w + 0.14, 0.055, deep + 0.075, 0, -0.051, (0.075 - deep) / 2, sill, c=0.009)          # a little higher than the foot of the opening, or the two would lie in one plane


# ---- words ---------------------------------------------------------------------------------------------------------------
# The Urdu words over the shops and on the walls: outlines that tools/words.mjs and tools/words.py have made, because Blender does not join these letters. Only real words, no name of any shop. DRAWN holds the keys of those that are on a board or a wall;
# HOUSE_WORDS=all draws every one that a script asks for.
_urdu = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'urdu.json'), encoding='utf-8'))
DRAWN, _shapes = {'TAILORS', 'GROCERY STORE', 'CLOTH HOUSE', 'BOOK DEPOT', 'BAKERY', 'TEA STALL', 'NO PARKING', 'NO POSTERS', 'TO LET'}, {}


def word_shape(key):
    """A word one high, its middle at 0 and its foot at 0: its corners, its faces, all of them looking to +z, and how wide it is."""
    import bpy
    if key not in _shapes:
        c = bpy.data.curves.new('word', 'CURVE'); c.dimensions, c.fill_mode = '2D', 'BOTH'
        for loop in _urdu[key]['loops']:
            s = c.splines.new('POLY'); s.points.add(len(loop) - 1); s.use_cyclic_u = True
            for p, (px, py) in zip(s.points, loop): p.co = (px, py, 0, 1)
        o = bpy.data.objects.new('word', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh()
        v = [tuple(p.co[:2]) for p in m.vertices]; f = [tuple(q.vertices) for q in m.polygons]; e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(c)
        if not f: raise SystemExit(f'{key}: no face came of its outline')
        turned = lambda q: sum(v[a][0] * v[b][1] - v[b][0] * v[a][1] for a, b in zip(q, q[1:] + q[:1])) < 0; f = [tuple(reversed(q)) if turned(q) else q for q in f]
        low, top = [min(p[i] for p in v) for i in (0, 1)], [max(p[i] for p in v) for i in (0, 1)]; k = 1 / (top[1] - low[1]); _shapes[key] = [((p[0] - (low[0] + top[0]) / 2) * k, (p[1] - low[1]) * k) for p in v], f, (top[0] - low[0]) * k
    return _shapes[key]


def word(key, high, x=0, y=0, z=0.006, col='ivory', wide=None):
    """A painted word, so high, its middle at x and its foot at y, looking to +z. wide: the most room it may take; it gets smaller rather than longer."""
    if key not in DRAWN and os.environ.get('HOUSE_WORDS') != 'all': return
    v, f, long = word_shape(key); k = min(high, wide / long) if wide else high
    with numbered(THIN): add([(x + px * k, y + (high - k) / 2 + py * k, z) for px, py in v], f, col, keep=True)


def board(w, h, key, col='boardRed', ink='ivory', lean=0, deep=0.030):
    """A painted tin board over a shop, flat on its wall, with one word on it. Its foot is at 0. Nobody can stand on it."""
    with numbered(SLICK), at(rx=lean):
        box(w, h, deep, 0, 0, deep / 2, col, c=0.004); t = 0.016
        for s in (-1, 1): box(t, h, 0.012, s * (w / 2 - t / 2), 0, deep + 0.004, 'metalDark', c=0.002); box(w - 2 * t, t, 0.012, 0, 0 if s < 0 else h - t, deep + 0.004, 'metalDark', c=0.002)
        word(key, h * 0.66, 0, h * 0.17, deep + 0.004, ink, w - 0.24)


# ---- door steps, weeds ---------------------------------------------------------------------------------------------------

def doorstep(w, d, h, body='brickOld', top='stone', slabs=3, seed=1, over=0.03):
    """The platform before a door that people sit on in the evening: brick, and on it a stone in a few slabs, worn round at their edges. Its back is at z 0."""
    r = random.Random(seed); box(w, h - 0.05, d, 0, 0, d / 2, body, c=0.008, skip='bk'); s = (w + 2 * over) / slabs
    for k in range(slabs): box(s - 0.005, 0.05 + r.uniform(-0.003, 0.0), d + over, -w / 2 - over + (k + 0.5) * s, h - 0.05, (d + over) / 2, top, c=0.013, ry=r.uniform(-0.15, 0.15))


def tuft(x, y, z, r, high=0.11, col=None, blades=5):
    """Weeds at the foot of a wall. All blades are one body, so that they share one light. r: the chance numbers of whoever draws it."""
    v, f = [], []
    for _ in range(blades):
        a = r.uniform(0, 6.283); h = high * r.uniform(0.6, 1.15); lean, w = h * r.uniform(0.25, 0.8), 0.006 + 0.022 * h; px, pz = x + r.uniform(-0.04, 0.04), z + r.uniform(-0.03, 0.03); dx, dz = math.cos(a), math.sin(a)
        for q0, q1, w0, w1, y0, y1 in ((0, 0.42, w, w * 0.8, -0.005, h * 0.62), (0.42, 1, w * 0.8, 0.0006, h * 0.62, h)):
            c = [Vector((px + dx * lean * q - dz * s, y + yy, pz + dz * lean * q + dx * s)) for q, s, yy in ((q0, w0, y0), (q0, -w0, y0), (q1, -w1, y1), (q1, w1, y1))]; n = (c[1] - c[0]).cross(c[3] - c[0]).normalized() * 0.0016; k = len(v); v += [tuple(p + n) for p in c] + [tuple(p - n) for p in c]; f += [(k, k + 1, k + 2, k + 3), (k + 7, k + 6, k + 5, k + 4)]
    with numbered(AIRY): add(v, f, col or r.choice(('leafMid', 'green', 'leafLight', 'greenDark')), keep=True)
