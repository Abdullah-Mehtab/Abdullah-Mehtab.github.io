# ABOUTME: Lays out the city beyond the neighbours: which houses stand there, how high, what is on their roofs, which windows they have and where a lamp burns. It throws away whatever nobody can see from the house and writes the rest into play/far_blocks.json, one house to a line; play/faraway.py draws that list.
# ABOUTME: Usage: blender --background --factory-startup --python far_blocks.py [-- --check]          Then it says from how much of the left, the middle and the right roof, and of the dome, each of the eight known places is free. With --check it only looks at the list as it is, for instance after a house was moved by hand.
import json, math, os, random, sys
import numpy as np
home = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True; sys.path[:0] = [os.path.join(home, 'play'), os.path.join(home, 'blender')]
import place as P
OUT = os.path.join(home, 'play', 'far_blocks.json')
SOLE, WALL_HIGH = -0.30, 1.05          # how low the ground lies there, and how high the walls round the roofs are

# ---- who looks -------------------------------------------------------------------------------------------------------------

grid = lambda xs, ys, zs: [(x, y, z) for x in xs for y in ys for z in zs]
ROOFS = {'left': grid((-7.9, -6.6, -5.3, -4.0, -2.7), (7.1, 7.9), (-9.1, -6.5, -3.5, -0.5)), 'middle': grid((-2.4, -1.2, 0.0, 1.2, 2.4), (7.1, 7.9), (-9.1, -8.2, -7.5)), 'right': grid((2.7, 4.0, 5.3, 6.6, 7.9), (7.1, 7.9), (-9.1, -6.5, -3.5, -0.5))}
# The camera goes round her at a man's length while she sits on the top of the pavilion's dome.
DOME = [(-5.8 + 1.7 * math.cos(a), 10.6, -1.9 + 1.7 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]]
# Who else may see something of it: from the roofs' edges, the water tank, the street (through the gate as well), both terraces and the wing.
OTHERS = grid((-8.6, 0, 8.6), (7.9,), (-10.6, 1.4)) + [(6.7, 9.5, z) for z in (-3.4, -0.4)] + grid((-16.5, -11, -4, 4, 12, 20), (0.5, 1.8), (3.2, 6.6, 10.2)) + grid((-12.6, -9.2, 9.2, 12.6), (4.2, 5.1), (-8.4, -4.4, -0.6)) + grid((-7.6, -2.4), (3.5, 4.4), (-13.4, -10.2))
EYES = np.array(ROOFS['left'][::3] + ROOFS['middle'][::3] + ROOFS['right'][::3] + DOME + OTHERS)

# ---- the lines of view to the known places ------------------------------------------------------------------------------------

HALF = {'knownBadshahi': 118, 'knownMinar': 36, 'knownFort': 255, 'knownWazirKhan': 58, 'knownDataDarbar': 42, 'knownGpo': 55, 'acrossWapda': 48, 'knownStation': 165}          # half as wide as each looks from here, in true metres
FROM_DOME = ('knownGpo', 'knownStation')          # one sees these from the dome alone
SWEEP = [(x, z) for x in (-10.5, -3.5, 3.5, 10.5) for z in (-11.4, -5, 2.2)]


def way(name): a = math.radians(P.KNOWN[name][0] - P.NORTHWEST); return math.sin(a), -math.cos(a)


def in_line(corners, name):
    """Whether a house with these corners stands in the strip that sweeps from the whole roof (or from the dome) towards a known place."""
    ux, uz = way(name); far, half = P.KNOWN[name][1], HALF[name]; low, high = 1e9, -1e9
    for ex, ez in ([(x, z) for x, _, z in DOME] if name in FROM_DOME else SWEEP):
        for x, z in corners:
            x, z = x - ex, z - ez; along = x * ux + z * uz
            if along < 8: return False
            side = (x * -uz + z * ux) / along * far; low, high = min(low, side), max(high, side)
    return low < half and high > -half


# ---- houses as blocks ---------------------------------------------------------------------------------------------------------

def turned(x, z, turn): c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn)); return x * c + z * s, -x * s + z * c
def place_of(h, u, v): x, z = turned(u, v, h['turn']); return h['x'] + x, h['z'] + z
def corners(h, more=0): return [place_of(h, a * (h['w'] / 2 + more), b * (h['d'] / 2 + more)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


# How high each thing on a roof is, and how much ground it takes: x, z, up. faraway.py draws them as large as this says.
SIZE = {'stair': (2.2, 2.6, 2.3), 'stairTank': (2.2, 2.6, 3.52), 'tank': (0.9, 0.9, 1.21), 'standTank': (1.0, 1.0, 2.05), 'cementTank': (1.6, 1.0, 1.5), 'piers': (0, 0, 1.6), 'washing': (3.0, 0.3, 1.5), 'shed': (2.5, 1.9, 1.95), 'hatch': (0.9, 1.1, 0.3), 'frame': (2.2, 2.4, 6.4), 'dish': (1.6, 0.6, 1.9), 'aerial': (1.2, 0.1, 2.6), 'halfWall': (0, 0, 1.4), 'mast': (0.9, 0.9, 9.0)}
BLOCKS = ('stair', 'stairTank', 'shed', 'tank', 'standTank', 'cementTank')          # those one cannot see through


def boxes(houses):
    """All that stands in the way of a look: middle, half its size, turn. The house itself, its neighbours and the fronts come from place.py."""
    out = [((x0 + x1) / 2, top / 2, (z0 + z1) / 2, (x1 - x0) / 2, top / 2, (z1 - z0) / 2, 0) for x0, x1, z0, z1, top, _ in P.NEIGHBOURS.values()]
    out += [((x0 + x1) / 2, top / 2, (P.FRONTS + P.BACKS) / 2, (x1 - x0) / 2, top / 2, (P.BACKS - P.FRONTS) / 2, 0) for x0, x1, top in P.PLOTS.values()]
    out += [((x0 + x1) / 2, top / 2, (a + b) / 2, (x1 - x0) / 2, top / 2, (b - a) / 2, 0) for side, a, b in (('north', P.BACKWALL, -0.24), ('south', P.FRONTS, P.BACKS)) for x0, x1, top in P.BEHIND_GATE[side]]
    out += [(0, P.TOP / 2, (P.BACKWALL + P.FACE) / 2, P.TOWER, P.TOP / 2, (P.FACE - P.BACKWALL) / 2, 0)]          # the towers of the house, without what stands on them
    for h in houses:
        # Up to its roof a house is solid; the low wall round it hides only what lies behind it, and it is so near to that that it counts as solid too.
        out.append((h['x'], (h['top'] + SOLE) / 2, h['z'], h['w'] / 2, (h['top'] - SOLE) / 2, h['d'] / 2, h['turn']))
        for kind, u, v, *_ in h['on']:
            if kind in BLOCKS: x, z = place_of(h, u, v); a, b, c = SIZE[kind]; out.append((x, h['top'] - WALL_HIGH + c / 2, z, a / 2, c / 2, b / 2, h['turn']))
    return np.array(out, float)


BINS = 3600          # so many directions round an eye


def horizon(eye, blocks):
    """What stands round an eye: for every direction the blocks in it, by how far away their far side is, and how high all those up to there reach. They stand on the ground, so whatever lies behind one and lower than its top as seen from here is hidden."""
    c, s = np.cos(np.radians(blocks[:, 6])), np.sin(np.radians(blocks[:, 6])); x, z = eye[0] - blocks[:, 0], eye[2] - blocks[:, 2]; ox, oz = x * c - z * s, x * s + z * c; w, d = blocks[:, 3], blocks[:, 5]
    # In which directions a block can stand at all: between its outermost corners, seen from its middle. Round an eye that is over it that is everywhere.
    middle = np.arctan2(-z, -x); turn = [(np.arctan2(-z + a * w * -s + b * d * c, -x + a * w * c + b * d * s) - middle + math.pi) % (2 * math.pi) - math.pi for a in (-1, 1) for b in (-1, 1)]; over = (np.abs(ox) < w + 0.05) & (np.abs(oz) < d + 0.05)
    low, high = (np.where(over, q, m) for q, m in ((-math.pi, np.min(turn, 0)), (math.pi, np.max(turn, 0)))); first = np.floor((middle + low) / (2 * math.pi) * BINS).astype(int); many = np.minimum(np.ceil((high - low) / (2 * math.pi) * BINS).astype(int) + 2, BINS); k = np.repeat(np.arange(len(blocks)), many); i = np.repeat(first, many) + np.arange(len(k)) - np.repeat(np.cumsum(many) - many, many); a = i * 2 * math.pi / BINS; i %= BINS
    ux, uz = np.cos(a), np.sin(a); near, far = np.full(len(k), 0.05), np.full(len(k), 1e9)
    for o, q, half in ((ox, ux * c[k] - uz * s[k], w), (oz, ux * s[k] + uz * c[k], d)): q = np.where(np.abs(q) < 1e-9, 1e-9, q); m, n = (-half[k] - o[k]) / q, (half[k] - o[k]) / q; near, far = np.maximum(near, np.minimum(m, n)), np.minimum(far, np.maximum(m, n))
    ok = near < far; i, k, near, far = i[ok], k[ok], near[ok], far[ok]; up = blocks[k, 1] + blocks[k, 4] - eye[1]; high = np.maximum(up / near, up / far); order = np.lexsort((far, i)); i, far, high = i[order], far[order], high[order]
    # The highest so far in each direction: all directions in one list, each lifted over the one before.
    lift = i * 1e4; return i * 1e4 + np.minimum(far, 9e3), np.maximum.accumulate(high + lift) - lift, i


def free(eye, points, sky):
    """Which of these points one sees from there."""
    key, high, i = sky; d = points - eye; far = np.hypot(d[:, 0], d[:, 2]); b = np.rint(np.arctan2(d[:, 2], d[:, 0]) / (2 * math.pi) * BINS).astype(int) % BINS; k = np.searchsorted(key, b * 1e4 + np.minimum(far, 9e3) - 0.03) - 1; there = (k >= 0) & (i[np.maximum(k, 0)] == b); return ~there | (d[:, 1] / far > high[np.maximum(k, 0)])


def seen(points, blocks):
    """From how many of the eyes each of these points is seen. points: where, and which way the wall they lie on looks (or nothing)."""
    where = np.array([p for p, _ in points], float); looks = np.array([n or (0, 0, 0) for _, n in points], float); out = np.zeros(len(where), int); any_way = np.abs(looks).sum(1) == 0
    for eye in EYES: out += (any_way | (((eye - where) * looks).sum(1) > 0.02)) & free(eye, where, horizon(eye, blocks))
    return out


# ---- the houses near by, one by one --------------------------------------------------------------------------------------------
# part, x from, to, z from, to, the very top, colour of the side towards the house, of its other sides, of the low wall round its roof, what stands on the roof and in which corner (n is away behind the house, s towards the street across, w left, e right), windows: how many to a side.

R, B, S, G, L, C, D, K, O = 'brickRaw', 'brickBack', 'wallShop', 'greyPlaster', 'limeGrey', 'cementPale', 'cement', 'beige', 'ochreFront'
NEAR = (
    # behind the wing and the yard, where everything has to stay low
    ('nearBack', -8.2, -1.75, -37.6, -27.2, 5.0, R, R, G, (('stair', 'nw'), ('washing', 's')), 0), ('nearBack', -1.4, 5.5, -41.4, -30.1, 5.7, L, B, L, (('tank', 'ne'), ('hatch', 'w')), 1), ('nearBack', 5.7, 11.9, -39.2, -30.1, 4.7, B, B, B, (('stair', 'ne'),), 1),
    ('nearBack', 12.1, 20.6, -42.8, -30.1, 6.0, G, G, R, (('cementTank', 'nw'),), 1), ('nearBack', 20.8, 27.3, -40.6, -30.2, 4.9, R, G, R, (('stair', 'nw', 1), ('tank', 'e')), 1), ('nearBack', 27.5, 34.4, -43.8, -30.2, 5.7, K, R, K, (('dish', 'w'),), 1),
    ('nearBack', 14.6, 20.9, -29.9, -17.6, 5.2, B, B, B, (('tank', 'nw'), ('halfWall', 'n')), 0), ('nearBack', 21.1, 27.4, -29.9, -17.7, 6.1, G, G, G, (('washing', 'n'),), 1), ('nearBack', 27.6, 34.4, -29.9, -17.6, 4.8, C, R, C, (('stair', 'ne'),), 1),
    ('nearBack', -13.2, -8.5, -28.2, -17.6, 5.6, B, B, B, (('tank', 'nw'),), 0), ('nearBack', -18.3, -13.4, -28.4, -17.6, 4.9, G, G, R, (('stair', 'nw'),), 1),
    ('nearBack', -13.7, -8.4, -44.2, -28.5, 4.8, C, G, C, (('stair', 'ne', 1),), 1), ('nearBack', -19.4, -13.9, -42.0, -28.6, 6.0, R, R, R, (('tank', 'nw'), ('halfWall', 'n')), 1), ('nearBack', -27.4, -19.6, -44.6, -29.2, 5.2, L, R, L, (('stair', 'ne'), ('aerial', 'w')), 1),
    # further left the line to Data Darbar is past, and they may rise
    ('nearBack', -27.6, -18.6, -29.0, -17.6, 5.9, R, R, G, (('hatch', 'e'),), 1), ('nearBack', -30.3, -18.7, -17.4, -9.6, 5.0, G, G, G, (('stair', 'nw'), ('shed', 'ne')), 1), ('nearBack', -40.0, -30.5, -19.0, -9.6, 8.3, K, R, K, (('tank', 'ne'),), 2),
    ('nearBack', -39.8, -32.4, -30.6, -19.2, 9.7, B, B, B, (('stairTank', 'nw'),), 2), ('nearBack', -32.2, -27.8, -30.4, -19.2, 7.0, G, R, G, (('washing', 'n'),), 1), ('nearBack', -33.4, -27.6, -43.8, -30.6, 6.2, S, S, C, (('tank', 'e'), ('hatch', 'w')), 1), ('nearBack', -40.0, -33.6, -44.6, -30.8, 11.3, D, G, D, (('stair', 'ne'),), 2),
    # beside the neighbour on the right
    ('nearRight', 23.7, 34.2, -17.4, -8.9, 13.2, B, B, B, (('stairTank', 'nw'),), 2), ('nearRight', 23.7, 34.2, -8.7, -0.5, 10.8, G, G, G, (('piers', 'w'),), 2),
    # across the street, behind the six fronts
    ('acrossNear', -7.7, -1.5, 23.2, 33.8, 11.5, R, R, G, (('stair', 'se'),), 1), ('acrossNear', -1.3, 5.5, 22.7, 32.4, 8.7, G, B, G, (('stairTank', 'se', 1), ('washing', 'n')), 3), ('acrossNear', -11.3, -7.9, 22.8, 33.0, 12.9, L, R, B, (('standTank', 'ne'),), 2), ('acrossNear', 5.7, 13.2, 23.4, 34.2, 13.6, B, B, C, (('stair', 'nw'),), 2),
    ('acrossNear', 13.4, 20.2, 22.8, 33.2, 10.6, K, K, K, (('tank', 'nw'),), 2), ('acrossNear', 20.4, 28.0, 23.0, 34.0, 13.4, R, R, R, (('piers', 'n'),), 2), ('acrossNear', 28.2, 34.4, 22.6, 33.4, 10.2, G, G, G, (('stair', 'nw'),), 2),
    ('acrossNear', -12.4, -4.7, 36.4, 47.6, 14.0, G, B, G, (('stairTank', 'nw'),), 3), ('acrossNear', -4.5, 3.2, 35.6, 46.4, 11.4, S, S, S, (('dish', 'ne'),), 3), ('acrossNear', 3.4, 10.6, 36.2, 47.8, 14.6, C, R, C, (('tank', 'nw'),), 3), ('acrossNear', 10.8, 18.0, 35.8, 46.8, 12.4, R, R, R, (('stair', 'ne'),), 2), ('acrossNear', 18.2, 26.2, 36.4, 47.8, 14.8, G, R, G, (('piers', 'n'),), 2), ('acrossNear', 26.4, 34.4, 35.8, 47.0, 11.8, B, B, B, (('stairTank', 'nw'),), 2),
    # over the gate, in the line to WAPDA House
    ('acrossNear', -40.0, -31.5, 21.9, 33.0, 6.1, R, R, R, (('tank', 'nw'),), 1), ('acrossNear', -31.3, -24.5, 21.9, 32.2, 4.7, G, G, G, (('stair', 'se'),), 1), ('acrossNear', -24.3, -15.0, 21.9, 33.0, 5.9, L, B, L, (('hatch', 'e'),), 1),
    ('acrossNear', -40.0, -33.1, 35.4, 47.0, 5.2, K, K, K, (('stair', 'sw'),), 1), ('acrossNear', -32.9, -26.6, 34.8, 46.2, 6.2, B, B, B, (('halfWall', 'n'),), 1), ('acrossNear', -26.4, -19.7, 35.2, 47.8, 4.8, G, R, G, (('stair', 'se'),), 1), ('acrossNear', -19.5, -12.6, 35.6, 46.8, 11.9, D, D, D, (('stair', 'nw'),), 2),
    # the row across the main road, which looks to it: seen through the gate, and over it
    ('nearLeft', -59.4, -50.1, -44.8, -36.7, 7.5, G, G, G, (('stair', 'nw'),), 2), ('nearLeft', -59.4, -50.0, -36.5, -28.3, 11.6, R, R, C, (('tank', 'e'),), 2), ('nearLeft', -59.4, -50.2, -28.1, -20.2, 7.3, K, K, K, (('washing', 'e'),), 2), ('nearLeft', -59.4, -50.0, -20.0, -11.6, 8.8, B, B, B, (('stair', 'nw'),), 2),
    ('nearLeft', -59.4, -50.1, -11.4, -2.6, 11.2, L, R, L, (('stairTank', 'nw'),), 3), ('nearLeft', -59.4, -50.0, -2.4, 6.3, 7.6, S, S, G, (('washing', 'e'), ('stair', 'sw')), 3), ('nearLeft', -59.4, -50.2, 6.5, 15.0, 10.6, G, B, G, (('standTank', 'ne'),), 3), ('nearLeft', -59.4, -50.0, 15.2, 23.0, 5.4, O, O, O, (('tank', 'ne'),), 2),
    ('nearLeft', -59.4, -50.1, 23.2, 31.4, 6.1, R, R, R, (('hatch', 'e'),), 2), ('nearLeft', -59.4, -50.0, 31.6, 40.2, 4.9, G, G, G, (('stair', 'nw'),), 2), ('nearLeft', -59.4, -50.1, 40.4, 48.8, 6.2, B, B, B, (('tank', 'ne'),), 2))


def by_hand():
    out = []
    for part, x0, x1, z0, z1, top, front, side, wall, on, many in NEAR:
        h = {'part': part, 'x': round((x0 + x1) / 2, 2), 'z': round((z0 + z1) / 2, 2), 'w': round(x1 - x0, 2), 'd': round(z1 - z0, 2), 'turn': 0, 'top': top, 'front': front, 'side': side, 'wall': wall, 'on': [], 'near': 1, 'many': many}
        for kind, corner, *lit in on: h['on'].append(stands(h, kind, corner, *lit))
        out.append(h)
    return out


def stands(h, kind, corner, lit=0):
    """A thing in a corner of a roof, or in the middle of one side of it: against the low wall, never out in the open. It comes back as its kind, its place on the roof, and a number: along which side it goes, or whether the door of a stair is lit."""
    a, b, _ = SIZE[kind]; u = (h['w'] / 2 - 0.26 - a / 2) * (1 if 'e' in corner else -1 if 'w' in corner else 0.15); v = (h['d'] / 2 - 0.26 - b / 2) * (1 if 's' in corner else -1 if 'n' in corner else 0.2); along = lit
    if kind in ('piers', 'halfWall'): u, v = 0, 0; along = 'nesw'.index(corner)          # these go along a whole side
    if kind == 'washing': u, v, along = (h['w'] / 2 - 0.9 if corner == 'e' else 0.1), (-h['d'] / 2 + 1.0 if corner == 'n' else h['d'] / 2 - 1.0 if corner == 's' else 0), 1 if corner == 'e' else 2 if h['part'].startswith('across') else 0          # it hangs towards the house
    return [kind, round(u, 2), round(v, 2), along]


# ---- the rows behind them ------------------------------------------------------------------------------------------------------

EDGE_OF_ALL, MAIN_ROAD = 248, (-51.5, -38.6)
TALL = ((-16.4, -93.3, 9.8), (-26.3, -129.4, 11.4), (-31.3, -169.1, 13.6), (-44.3, -227.7, 12.4), (-19.6, -206.0, 12.2), (104.0, -236.0, 14.2))          # taller ones between the lines, so that the back does not become a carpet
BRICKS, RENDERS = (R, R, B, 'farBrick', 'farBrick'), (G, G, L, L, C, D, 'farWall', K, 'farCream')


def touch(a, b):
    """Whether two houses stand in each other."""
    if math.hypot(a['x'] - b['x'], a['z'] - b['z']) > (math.hypot(a['w'], a['d']) + math.hypot(b['w'], b['d'])) / 2: return False
    p, q = corners(a, -0.2), corners(b, -0.2)
    for one in (a, b):
        for ux, uz in (turned(1, 0, one['turn']), turned(0, 1, one['turn'])):
            s, t = [x * ux + z * uz for x, z in p], [x * ux + z * uz for x, z in q]
            if max(s) <= min(t) or max(t) <= min(s): return False
    return True


def rows(r, houses):
    """Straight rows a lane apart, cut into blocks of a few houses. Each block is turned a little its own way, because no lane here runs straight for long."""
    out = []; lines = [('farBack', -51.5 - 12.5 * k) for k in range(16)] + [('acrossFar', 55.5 + 12.5 * k) for k in range(16)] + [('farLeft', -65.5 - 12.5 * k) for k in range(15)] + [('farRight', 40.5 + 12.5 * k) for k in range(17)]
    for part, at_ in lines:
        far = abs(at_); along = part in ('farBack', 'acrossFar'); reach = min(far + 8, EDGE_OF_ALL)
        if far > 118 and round((far - 51) / 12.5) % 2: continue
        s = -reach + r.uniform(0, 6)
        while s < reach:
            many, turn, shift = r.randint(3, 6), r.uniform(-7, 7), r.uniform(-1.4, 1.4); wide = [r.uniform(6.2, 10.4) + far * 0.012 for _ in range(many)]; pivot = s + sum(wide) / 2; u = -sum(wide) / 2; last = 0
            for w in wide:
                deep = r.uniform(8.6, 11); mid, u = u + w / 2, u + w
                if r.random() < 0.13: continue          # a yard, or a house that has fallen down
                x, z = turned(mid, 0, turn if along else turn + 90); x, z = (pivot + x, at_ + shift + z) if along else (at_ + shift + x, pivot + z); h = {'part': part, 'x': round(x, 2), 'z': round(z, 2), 'w': round(w - 0.1, 2), 'd': round(deep, 2), 'turn': round(turn if along else turn + (90 if part == 'farLeft' else -90), 1), 'on': [], 'near': 0}
                h['turn'] = (h['turn'] + 180) % 360 - 180; c = corners(h); away = math.hypot(x, z + 5)
                if away > EDGE_OF_ALL or any(MAIN_ROAD[0] < a < MAIN_ROAD[1] for a, _ in c) or c[0][0] < MAIN_ROAD[0] < c[1][0]: continue
                if not all(max(abs(a + 12.5), abs(b - 2)) > 47.2 for a, b in c) or away > 222 and in_line(c, 'knownStation'): continue
                line = [n for n in P.KNOWN if in_line(c, n)]; low = [n for n in line if n not in FROM_DOME]
                for _ in range(9):
                    top = r.choice((4.1, 4.5, 4.8, 5.5, 6.0)) + r.uniform(-0.35, 0.25) if low else r.choice((6.6, 7.4, 8.6)) + r.uniform(-0.3, 0.4) if line else r.choice((6.9, 7.4, 9.0, 10.4, 10.6, 11.8, 13.2)) + r.uniform(-0.4, 0.5) + 0.012 * max(0, away - 70)
                    if abs(top - last) > 0.7: break
                last = top; h.update(top=round(min(top, 6.25 if low else 9.4 if line else 15.6), 2))
                if not any(touch(h, o) for o in houses + out): out.append(h)
            s += sum(wide) + r.uniform(2.2, 4.5)
    for x, z, top in TALL:
        h = {'part': 'farBack', 'x': x, 'z': z, 'w': round(r.uniform(7.4, 8.4), 2), 'd': 8.6, 'turn': round(r.uniform(-4, 4), 1), 'on': [], 'near': 0, 'top': top}; lines_ = [n for n in P.KNOWN if in_line(corners(h), n) and n not in FROM_DOME]
        if lines_: print(f'the taller house at {x}, {z} stands before {", ".join(lines_)}')
        out = [o for o in out if not touch(h, o)] + [h]
    for h in out: h['low'] = any(in_line(corners(h), n) for n in P.KNOWN if n not in FROM_DOME)
    return out


def furnish(r, houses):
    """Colours, and one or two things to a roof, none like that of the house beside it."""
    kinds, last, brick = ('stair', 'stair', 'stair', 'stairTank', 'tank', 'tank', 'standTank', 'cementTank', 'piers', 'halfWall', None, None, None), None, 0
    for h in houses:
        if h['near']: continue
        away = math.hypot(h['x'], h['z'] + 5); brick = r.random() < (0.72 if brick < 0 else 0.34); one, two = r.choice(BRICKS), r.choice(RENDERS); h['front'], h['side'] = (one, one) if brick else (two, r.choice((two, two, one))); h['wall'] = r.choice((h['front'], h['front'], two)); h['many'] = r.choice((0, 1, 1, 2, 2, 3)); brick = 1 if brick else -1; room = 6.4 - (h['top'] - WALL_HIGH) if h['low'] else 99
        ways = [k for k in kinds if k != last and (k is None or SIZE[k][2] <= room)]; kind = r.choice(ways) if ways else None; last = kind or last
        # Away behind the house one sees the far corners of a roof, wherever it stands: those are the ones over the low wall.
        if kind: h['on'].append(stands(h, kind, r.choice(('nw', 'ne') if kind not in ('piers', 'halfWall') else ('n',)), int(r.random() < 0.17)))
        if kind and away < 110 and r.random() < 0.3 and kind not in ('tank', 'stairTank', 'standTank'): h['on'].append(stands(h, 'tank', r.choice(('w', 'e'))))
    for x, z in ((-75, -128), (118, -118)): h = min((h for h in houses if not h['near'] and not h['low']), key=lambda h: math.hypot(h['x'] - x, h['z'] - z)); h['on'] = [stands(h, 'frame', 'nw')]          # two tall frames for pigeons against the sky, away from the lines of view
    h = min((h for h in houses if h['part'] == 'farRight'), key=lambda h: math.hypot(h['x'] - 54, h['z'] + 11)); h['top'] = 13.2; h['on'] = [['mast', 0.5, 0.5, 0]]


def windows(r, houses):
    """Windows as (how far along the side from its left end, how high its sill lies, how wide, how high, lit), in rows one over the other, a floor apart. A side against another house has none."""
    for h in houses:
        h['windows'] = {}; lamp = r.random() < (0.42 if h['near'] else 0.36); floor = h['top'] - WALL_HIGH
        for side in 'snew':
            wide = h['w'] if side in 'sn' else h['d']; many = h['many'] if (side == 's' or (side == 'e' and h['part'] == 'nearLeft') or (side == 'n' and h['part'] == 'acrossNear')) else r.choice((0, 0, 1)); many = min(many, int(wide / 2.2)); out = []; w, high = r.choice(((0.9, 1.2), (1.1, 1.2), (0.8, 1.0), (1.4, 1.1)))
            if h['part'] == 'nearLeft' and side == 'e': w, high = 1.1, 1.3
            for n in range(1, 5):
                y = floor - 3.05 * n + 0.95
                if y < (3.6 if h['part'] == 'nearLeft' else 0.6): break
                for q in range(many):
                    if r.random() < 0.22: continue
                    out.append([round(wide * (q + 0.5) / many - w / 2 + (r.uniform(-0.25, 0.25) if n == 1 else 0), 2), round(y, 2), w, high, int(lamp and r.random() < 0.40)])
            h['windows'][side] = out


def lived_in(r, houses):
    """What the chance above left bare: a tall house that rises clear over the others gets windows on the side towards ours and something on its roof, and more doors and windows are lit, about one in five. The low walls round the roofs across the street get a row of slots or a pattern of holes."""
    for h in houses:
        away, side = math.hypot(h['x'], h['z'] + 5), facing(h)
        if not h['near'] and h['top'] > 9 and away < 240 and h['on'][:1] != [['mast', 0.5, 0.5, 0]]:
            some, wide = h['windows'][side], h['w'] if side in 'sn' else h['d']
            if len(some) < 3:
                many, burns, w, high = r.choice((2, 2, 3)), r.random() < 0.5, *r.choice(((0.9, 1.2), (1.1, 1.2), (1.4, 1.1))); some[:] = [[round(wide * (q + 0.5) / many - w / 2, 2), round(h['top'] - WALL_HIGH - 3.05 * n + 0.95, 2), w, high, int(burns and r.random() < 0.35)] for n in range(1, 4) if h['top'] - WALL_HIGH - 3.05 * n > 0 for q in range(many) if r.random() < 0.85]
            if not h['on'] and not h['low']: h['on'].append(stands(h, r.choice(('stair', 'stairTank')), r.choice(('nw', 'ne'))))
        for t in h['on']:
            if t[0] in ('stair', 'stairTank') and not h['near'] and r.random() < 0.2: t[3] = 1
        for some in h['windows'].values():
            for t in some: t[4] = int(t[4] or r.random() < (0.3 if h['part'] == 'acrossNear' else 0.15))
    for (x, z), kind in SLOTS.items(): min(houses, key=lambda h: math.hypot(h['x'] - x, h['z'] - z))['slots'] = kind


# Which of the houses near by have holes in the low wall round their roof, to let the wind through: near which place, on which side, and whether they stand in rows of upright slots or in the shape of a diamond.
SLOTS = {(-4.6, 28.5): 'n rows', (-9.6, 27.9): 'n diamond', (9.4, 28.8): 'n rows', (29, -13.1): 'w diamond', (29, -4.6): 'w rows'}
LOOKS = {'s': (0, 1), 'n': (0, -1), 'e': (1, 0), 'w': (-1, 0)}


def on_side(h, side, along, y, out=0.0):
    """A place on one side of a house: how far from its left end, as one stands before it, and how high."""
    u = along - (h['w'] if side in 'sn' else h['d']) / 2; a, b = h['w'] / 2 + out, h['d'] / 2 + out; u, v = {'s': (u, b), 'n': (-u, -b), 'e': (a, -u), 'w': (-a, u)}[side]; x, z = place_of(h, u, v); nx, nz = turned(*LOOKS[side], h['turn']); return (x, y, z), (nx, 0, nz)


def facing(h): return max('snew', key=lambda side: -sum(a * b for a, b in zip(turned(*LOOKS[side], h['turn']), (h['x'], h['z'] + 5))))          # the side of a house that looks to ours


def thin_out(houses):
    """Leaves out every house, every side of one, every thing on a roof and every window that nobody sees. Which sides are seen is what the list of windows says: a side that is not in it is not drawn."""
    blocks, points, whose = boxes(houses), [], []
    for i, h in enumerate(houses):
        for side in 'snew':
            wide = h['w'] if side in 'sn' else h['d']
            for a in (0.03, 0.25, 0.5, 0.75, 0.97):
                for y in (h['top'] - 0.05, h['top'] - 1.2, h['top'] - 3): points.append(on_side(h, side, a * wide, y)); whose.append((i, side))
        for j, (kind, u, v, _) in enumerate(h['on']):
            x, z = place_of(h, u, v); a, b, c = SIZE[kind]
            for y in (0.98, 0.7): points += [((x, h['top'] - WALL_HIGH + c * y, z), None)]; whose.append((i, j))
    # A far wall of which one sees a corner now and then is left out as well: what stands behind it fills the gap.
    often = {}; [often.__setitem__(w, often.get(w, 0) + int(n)) for w, n in zip(whose, seen(points, blocks))]; far = [math.hypot(h['x'], h['z'] + 5) > 105 for h in houses]; sides, things = {}, {w for w, n in often.items() if not isinstance(w[1], str) and n > 2 * far[w[0]]}; [sides.setdefault(i, set()).add(j) for (i, j), n in often.items() if isinstance(j, str) and n > 10 * far[i]]
    for i, h in enumerate(houses): h['on'] = [t for j, t in enumerate(h['on']) if (i, j) in things or t[0] in BLOCKS and any(q == i for q, _ in things)]
    for i, h in enumerate(houses): h['windows'] = {side: h['windows'][side] for side in 'snew' if side in sides.get(i, facing(h) if h['on'] else '')}
    houses = [h for h in houses if h['on'] or h['windows']]; blocks, points, whose = boxes(houses), [], []
    for i, h in enumerate(houses):
        for side, some in h['windows'].items():
            for j, (a, y, w, high, _) in enumerate(some): points.append(on_side(h, side, a + w / 2, y + high * 0.8, 0.02)); whose.append((i, side, j))
    good = {w for w, yes in zip(whose, seen(points, blocks)) if yes}
    for i, h in enumerate(houses): h['windows'] = {side: [t for j, t in enumerate(some) if (i, side, j) in good] for side, some in h['windows'].items()}
    return houses


# ---- the last band of roofs, and the lamps --------------------------------------------------------------------------------------

LAST = ((1180, 0), (1130, 1), (1085, 2))          # how far the three tiers stand, in true metres


def last_band(r, houses):
    """Upright faces side by side all round the eye: tier, bearing from and to in degrees, the true top, the colour, lit. In the lines of view they stay lower."""
    out = []
    for far, tier in LAST:
        a = 0.0; last = 0
        while a < 360:
            wide = math.degrees((r.uniform(13, 24) if tier == 0 else r.uniform(24, 40)) / far); mid = a + wide / 2; low = any(abs((mid - P.KNOWN[n][0] + 180) % 360 - 180) < math.degrees(HALF[n] / P.KNOWN[n][1]) + 0.8 for n in P.KNOWN) or 319 < mid < 330
            top = (r.uniform(5.6, 7.7) if low else r.choice((8, 9.5, 11, 12, 14.5)) + r.uniform(0, 1.4)) if tier == 0 else r.uniform(1.4, 3.4) if tier == 1 else r.uniform(-5, -2.6)
            if abs(top - last) < 0.5: top += 0.7 if top + 0.7 < 7.8 or not low else -0.9
            last = top; out.append([tier, round(a, 3), round(min(a + wide, 360), 3), round(top, 2), r.choice(('farWall', 'farWall', 'farRoof', 'farBrick', 'farBrick', 'cement', 'farCream')), int(tier < 2 and r.random() < 0.09)]); a += wide
    # What the rows before it hide is left out.
    at_ = lambda b, far, y: ((P.EYE[0] + far * math.sin(math.radians(b - P.NORTHWEST)), y, P.EYE[2] - far * math.cos(math.radians(b - P.NORTHWEST))), None); steps = (0.02, 0.27, 0.5, 0.73, 0.98); points = [at_(a + (b - a) * q, LAST[tier][0], top - down) for tier, a, b, top, *_ in out for q in steps for down in (0.2, 2, 5)]; look = seen(points, boxes(houses)).reshape(len(out), -1).sum(1) > 3; return [f for f, yes in zip(out, look) if yes]


def lamps(r, houses):
    """Where a lamp burns outside: on a wall that somebody sees, with the way that wall looks, and in two straight lines along the main road, in step with the two that closings.py draws there."""
    blocks, points = boxes(houses), []
    for h in houses:
        for side in 'snew':
            wide = h['w'] if side in 'sn' else h['d']; y = r.uniform(2.6, 3.4); y = min(max(y, h['top'] - WALL_HIGH - r.choice((0.7, 3.7))), 7.6); along = r.uniform(0.2, 0.8) * wide
            if not any(a - 0.3 < along < a + w + 0.3 and low - 0.3 < y < low + high + 0.3 for a, low, w, high, _ in h['windows'].get(side, ())): points.append(on_side(h, side, along, y))
    inside = lambda p: any(abs(a) < b[3] and abs(c) < b[5] and p[1] < b[1] + b[4] for b in blocks for a, c in (turned(p[0] - b[0], p[2] - b[2], -b[6]),))          # the lane may be so narrow that the lamp would hang in the next house
    look = seen([((p[0] + 0.3 * n[0], p[1], p[2] + 0.3 * n[2]), n) for p, n in points], blocks); good = [(p, n) for (p, n), yes in zip(points, look) if yes and not inside((p[0] + 0.3 * n[0], p[1], p[2] + 0.3 * n[2]))]; near = [q for q in good if math.hypot(q[0][0], q[0][2]) < 62]; rest = [q for q in good if q not in near]; r.shuffle(near); r.shuffle(rest)
    road = [[x, y, round(z + 40 * k, 2), 0.70] for x, y, z in P.BEHIND_GATE['lamps'] for k in range(-6, 7) if k]
    return [[round(q, 2) for q in p] + [size, round(n[0], 3), round(n[2], 3)] for some, size in ((near[:24], 0.45), (rest[:110], 0.70)) for p, n in some] + road


def last_lamps(r):
    """Those between the last rows and the known places, denser towards the main road: bearing, how far and how high in true metres."""
    out = []
    while len(out) < 138:
        b = r.uniform(0, 360)
        if r.random() < 0.3 + 0.7 * math.exp(-((b - 225 + 180) % 360 - 180) ** 2 / 3000): out.append([round(b, 2), round(r.uniform(700, 1060)), round(r.uniform(-8, 9), 1)])
    return out


# ---- what is free ----------------------------------------------------------------------------------------------------------------

def crowns(r, houses):
    """Trees that grow out of yards, so that there is something else than boxes: x, z, how wide, how high. Each stands in the gap nearest to where it is wanted."""
    out = []
    for x, z, wide, top in ((-17, -56, 5.6, 6.1), (30, -60, 5.0, 5.9), (62, -78, 6.6, 6.3), (-63, -66, 6.4, 9.0), (43, 38, 6.0, 9.2)):
        spots = [(x + a, z + b) for a in np.arange(-22, 22.1, 1) for b in np.arange(-14, 14.1, 1) if max(abs(x + a + 12.5), abs(z + b - 2)) > 47.5 + wide * 0.55]; gap = lambda p: min(max(abs(a) - h['w'] / 2, abs(b) - h['d'] / 2) for h in houses for a, b in (turned(p[0] - h['x'], p[1] - h['z'], -h['turn']),)); good = [p for p in spots if gap(p) > 0.9] or [max(spots, key=gap)]
        a, b = min(good, key=lambda p: math.dist(p, (x, z))); out.append([round(float(a), 1), round(float(b), 1), wide, top, r.randint(1, 99)])
    return out


def say(houses):
    """From how much of each roof every known place is free: a place counts as seen when a third of it is."""
    blocks = boxes(houses); skies = {e: horizon(np.array(e), blocks) for e in sum(ROOFS.values(), DOME)}; print(f'{"":18}' + ''.join(f'{n:>8}' for n in (*ROOFS, 'dome')) + '   of 100 places')
    for name, (bearing, far, high) in P.KNOWN.items():
        ux, uz = way(name); x, z = P.EYE[0] + far * ux, P.EYE[2] + far * uz; points = [(x - uz * HALF[name] * a * 0.9, high * q, z + ux * HALF[name] * a * 0.9) for a in (-1, -0.5, 0, 0.5, 1) for q in ((0.9,) if name == 'knownFort' else (0.35, 0.6, 0.9))]; line = f'{name:18}'
        for where in (*ROOFS.values(), DOME):
            n = [free(np.array(e), np.array(points), skies[e]).mean() > 0.33 for e in where]; line += f'{100 * np.mean(n):8.0f}'
        print(line)
    high = [(h['x'], h['z'], h['top']) for h in houses if any(in_line(corners(h), n) for n in P.KNOWN if n not in FROM_DOME) and max([h['top']] + [h['top'] - WALL_HIGH + SIZE[k][2] for k, *_ in h['on']]) > 6.95]; [print('stands over the lines of view:', *h) for h in high]


def write(all_):
    """One house to a line, so that a hand can find it and move it."""
    line = lambda a: json.dumps(a, separators=(', ', ': '))
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f: f.write('{\n' + ',\n'.join(f'"{k}": [\n' + ',\n'.join(line(a) for a in v) + '\n]' for k, v in all_.items()) + '\n}\n')


if __name__ == '__main__':
    if '--check' in sys.argv: say(json.load(open(OUT, encoding='utf-8'))['houses']); sys.exit()
    r = random.Random(1226); houses = by_hand(); houses += rows(r, houses); laid = len(houses)
    for h in houses: h.setdefault('low', any(in_line(corners(h), n) for n in P.KNOWN if n not in FROM_DOME))
    furnish(r, houses); windows(r, houses); lived_in(random.Random(18), houses); houses = thin_out(houses); lit = lamps(random.Random(7), houses)
    for h in houses: h.pop('many'); h.pop('low')
    write({'houses': houses, 'trees': crowns(random.Random(5), houses), 'last': last_band(random.Random(31), houses), 'lamps': lit, 'lastLamps': last_lamps(random.Random(32))}); print(f'{laid} houses laid out, {len(houses)} kept: ' + ', '.join(f'{p} {sum(h["part"] == p for h in houses)}' for p in sorted({h['part'] for h in houses}))); say(houses)
