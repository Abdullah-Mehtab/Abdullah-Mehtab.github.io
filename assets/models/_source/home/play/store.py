# ABOUTME: The store across the road, the one shop Cassie walks into: open sacks at the door, a counter with its goods in an open front, jars and a balance, shelves up to over a man's head, and full sacks at the back that make a bed.
# ABOUTME: Goods are told apart by their shape: bars, bottles, round tins, square tins, eggs, bags, onions in a net. The wall round the opening, the steps, the shutter and the board belong to front_c.py.
from pieces import *

# The room is drawn as one stands in the street and looks in: x to the right, z towards the street, so that whatever stands in it has z below 0. Its floor is 0.
ACROSS, BACK, CEILING = STORE['wide'] / 2, -STORE['deep'], STORE['high']                          # half as wide as the room is, its back wall, its ceiling
OPEN, HEAD, THRESHOLD = (STORE_DOOR[1] - STORE_DOOR[0]) / 2, STORE_DOOR[2] - STORE['at'][1], STORE['at'][2] - FRONTS          # the opening: half as wide, how high, how thick the wall round it
DADO = 1.06                                                    # up to here the walls have oil paint
TOP_OF_COUNTER, COUNTER = 0.90, (0.0, 1.80, -1.20, -0.60)      # x from, to, z from, to
BOARDS, DEPTH, UPRIGHTS = (0.03, 0.45, 0.87, 1.29, 1.71, 2.13), 0.40, (-1.085, 0.60, 2.285)          # the shelves: the top of each board, how deep they are, the middle of each upright
ROW = BACK + DEPTH - 0.035                                     # the goods stand a little behind the edge of the boards
SOME_LIGHT = 0.7                                               # for goods on the shelves and in the counter, which nobody looks at from nearer than half a metre


# ---- many of one kind ----------------------------------------------------------------------------------------------------

def many(line, spots, col, seg=12, sides=None, top=True, field=None, foot=False):
    """One turned shape in many places, as one body. line: (radius, height) from the foot up. spots: x, y, z, and where wanted size, turn, squash, lean. col: one colour, or one for each step of the line.
    sides: how many of its sides are drawn, the middle one towards the street: nobody sees from behind what stands in a row on a shelf. field: which step has a label in front, how many sides wide it is, its colour. foot: it has an underside, for what may lie on its side one day."""
    v, f, cols, first_face = [], [], [], len(FACES); steps = [col] * len(line) if isinstance(col, str) else [*col, col[-1]]; n = sides or seg; corners = n if n == seg else n + 1
    for x, y, z, *more in spots:
        size, turn, squash, lean = (*more, *(1, 0, (1, 1, 1), 0)[len(more):]); m = T(x, y, z, ry=turn, rz=lean, s=tuple(size * q for q in squash)); rows = []
        for r, h in line:
            first = len(v)
            if r < 1e-6: rows.append([first] * (n + 1)); v.append(tuple(m @ Vector((0, h, 0)))); continue
            for k in range(corners): a = 2 * math.pi * (k - n / 2) / seg; v.append(tuple(m @ Vector((r * math.sin(a), h, r * math.cos(a)))))
            rows.append([first + k % corners for k in range(n + 1)])
        for j, (a, b) in enumerate(zip(rows, rows[1:])):
            for k in range(n):
                face = tuple(dict.fromkeys((a[k], a[k + 1], b[k + 1], b[k])))
                if len(face) > 2: f.append(face); cols.append(field[2] if field and j == field[0] and abs(2 * k - n + 1) < field[1] else steps[j])
        if foot: f.append(tuple(dict.fromkeys(reversed(rows[0])))); cols.append(steps[0])
        if top and line[-1][0] > 1e-6:          # its top is round all the same: one sees that from above
            first, (r, h) = len(v), line[-1]; behind = [2 * math.pi * (k - n / 2) / seg for k in range(n + 1, seg)]; v += [tuple(m @ Vector((r * math.sin(a), h, r * math.cos(a)))) for a in behind]; f.append((*dict.fromkeys(rows[-1]), *range(first, len(v)))); cols.append(steps[-1])
    add(v, f, steps[0], smooth=True, keep=True)
    for face, col in zip(FACES[first_face:], cols): face['col'] = PALETTE[col]


def pile(w, d, thick, n, col, x, y, z, r, out=0.004, cut=0.004, ry=0, edge=None):
    """Things of one size laid on each other, their front at z and w wide: n of them, none quite over the next, and a groove between each two. edge: the colour of their cut edges in front, for what is wrapped in paper."""
    line, first = [(-d, 0)], len(FACES)
    for k in range(n): o = r.uniform(-out, 0); line += [(o - cut, k * thick), (o, k * thick + cut), (o, (k + 1) * thick - cut)]
    with at(x, y, z, ry=ry): prism([*line, (-cut - out, n * thick), (-d, n * thick)], w, -w / 2, 0, 0, col, ry=-90)
    for k, face in enumerate(FACES[first:first + 3 * n + 1]):
        if edge and k and k % 3 != 2: face['col'] = PALETTE[edge]


# The side of a sweet that one sees, in metres round its middle, and how far it may be turned: a toffee in its paper, a biscuit, a ball of sugar.
TOFFEE = [((-0.011, -0.0105), (0.011, -0.0105), (0.011, 0.0105), (-0.011, 0.0105)), ((0.011, 0), (0.020, -0.0095), (0.020, 0.0095)), ((-0.011, 0), (-0.020, 0.0095), (-0.020, -0.0095))], 24
BISCUIT, SUGAR = (([tuple((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n)) for k in range(n))], 180) for r, n in ((0.0205, 7), (0.0165, 6)))


def heap(place, wide, high, across, up, sweet, colours, q, closed=False, size=1.0):
    """Sweets behind glass or in a box, only the side one sees of each: rows that lie in the gaps of the row below, none quite straight, each sweet in another of these colours than the one beside it and the one below. place: gives the spot for so many metres across and up. closed: the rows go all round."""
    v, f, cols, chosen, first = [], [], [], [], len(FACES); (faces, most), step, rise = sweet, wide / across, high / up
    for j in range(up):
        for c in range(across - (j % 2 and not closed)):
            x, y, a, s = (c + 0.5 + j % 2 / 2 + q.uniform(-0.06, 0.06)) * step, (j + 0.5 + q.uniform(-0.05, 0.05)) * rise, math.radians(q.uniform(-most, most)), size * q.uniform(0.90, 1.0); chosen.append(q.choice([col for col in colours if col not in (*chosen[-1:], *chosen[-across:][:1])]))
            for face in faces: f.append(tuple(range(len(v), len(v) + len(face)))); cols.append(chosen[-1]); v += [place(x + s * (b * math.cos(a) - h * math.sin(a)), y + s * (b * math.sin(a) + h * math.cos(a))) for b, h in face]
    add(v, f, colours[0], keep=True)
    for face, col in zip(FACES[first:], cols): face['col'] = PALETTE[col]


# What is printed on a tin or a bottle: how high it is, half a side of the tin being 1, and then from left to right how far from the middle, counted in sides, and from where to where it goes there, half its height being 1.
ROUND = 3.4, ((-0.90, -0.40, 0.40), (-0.5, -0.86, 0.86), (0, -1, 1), (0.5, -0.86, 0.86), (0.90, -0.40, 0.40))
LEAF = 4.6, ((-0.72, -0.35, -0.10), (-0.5, -0.62, 0.22), (0, -0.90, 1), (0.5, -0.62, 0.22), (0.72, -0.35, -0.10))
DROP = 4.4, ((-0.80, -0.65, -0.25), (-0.5, -0.92, 0.10), (0, -1, 1), (0.5, -0.92, 0.10), (0.80, -0.65, -0.25))


def printed(spot, r, seg, y, picture, col):
    """A fruit, a leaf or a drop on what many() has drawn at this spot, its middle at y, folded as the sides are. It needs no letters and belongs to no maker."""
    x, foot, z, _, turn = spot; high, line = picture; m = T(x, foot + y, z, ry=turn); out, bent = r + 0.0035, 2 * math.pi / seg; half, flat_, v = out * math.sin(bent / 2), out * math.cos(bent / 2), []          # so far before the tin that the two do not flicker
    for a, low, up in line:
        over = max(0, abs(a) - 0.5) * 2 * half; across = min(abs(a), 0.5) * 2 * half + over * math.cos(bent)          # over its edge it goes on along the next side
        v += [tuple(m @ Vector((math.copysign(across, a), h * high * half / 2, flat_ - over * math.sin(bent)))) for h in (low, up)]
    with numbered(THIN): add(v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(len(line) - 1)], col, keep=True)


# ---- the room ------------------------------------------------------------------------------------------------------------

def wall(x, z, way, wide, low=0.0):
    """A wall as shops paint it: a dark foot, oil paint as high as goods and shoulders rub, a line, and lime over it."""
    for a, b, col in ((0, 0.10, 'cementDark'), (0.10, DADO, 'windowGreen'), (DADO, DADO + 0.03, 'steelGreen'), (DADO + 0.03, CEILING, 'lime')):
        if b > low:
            with weight(0.45 if col == 'lime' else WALL): panel((x, max(a, low), z), way, (0, 1, 0), wide, b - max(a, low), col)


def bare_room():
    """Floor, walls, ceiling. The floor was cast in fields with a strip between them."""
    with weight(WALL):
        panel((-ACROSS, 0, THRESHOLD), (1, 0, 0), (0, 0, -1), 2 * ACROSS, THRESHOLD - BACK, 'floorTerrazzo', [(0, 0, ACROSS - OPEN, THRESHOLD), (ACROSS + OPEN, 0, 2 * ACROSS, THRESHOLD)])
        wall(-ACROSS, BACK, (1, 0, 0), ACROSS + UPRIGHTS[0]); wall(UPRIGHTS[0], BACK, (1, 0, 0), UPRIGHTS[-1] - UPRIGHTS[0], BOARDS[-1] - 0.03); wall(UPRIGHTS[-1], BACK, (1, 0, 0), ACROSS - UPRIGHTS[-1])          # nobody sees the wall behind the shelves
        wall(-ACROSS, 0, (0, 0, -1), -BACK); wall(ACROSS, BACK, (0, 0, 1), -BACK); [wall(x, 0, (-1, 0, 0), ACROSS - OPEN) for x in (ACROSS, -OPEN)]
        panel((OPEN, HEAD, 0), (-1, 0, 0), (0, 1, 0), 2 * OPEN, CEILING - HEAD, 'lime')
        with numbered(THIN): [panel((x - 0.004, 0.008, THRESHOLD), (1, 0, 0), (0, 0, -1), 0.008, THRESHOLD - BACK, 'cementDark') for x in (-1.2, 0.0, 1.2)]; [panel((-ACROSS, 0.008, z), (1, 0, 0), (0, 0, -1), 2 * ACROSS, 0.008, 'cementDark') for z in (-1.2, -2.4)]
    with weight(HIGH): panel((-ACROSS, CEILING, BACK), (1, 0, 0), (0, 0, 1), 2 * ACROSS, -BACK, 'ceiling')


def sachets(x, n, col, seal, turn):
    """A string of small bags as they come from the maker, each filled in its middle and pressed shut above and below, where it hangs on the next. seal: the colour of what is pressed."""
    def shape(u, v): k = round(v * 3 * n); step = k % 3; return ((u - 0.5) * (0.080 if step else 0.052), ((k - step) / 3 + (0, 0.14, 0.86)[step] - n) * 0.090, 0.010 * (step > 0) + 0.02 * (1 - v) * math.sin(v * 3 + x * 9))
    with at(x, 2.218, -0.50, ry=turn, rz=turn * 0.12): first = len(FACES); cloth(shape, 1, 3 * n, col)
    for k, face in enumerate(FACES[first:]):          # two to a row, three rows to a bag, on both sides
        if k // 2 % 3 != 1: face['col'] = PALETTE[seal]


def on_the_ceiling():
    """The tin box the shutter rolls up into, a batten with hooks, on it a rod with strings of sachets, and two bulbs on cords."""
    with weight(HIGH): box(2 * OPEN + 0.12, 0.34, 0.32, 0, HEAD + 0.02, -0.162, 'metalDark', c=0.02)
    with numbered(SLICK):
        box(3.90, 0.030, 0.060, 0, CEILING - 0.030, -0.50, 'wood', c=0.005)
        for x in (-0.60, 0.62, 1.74): tube([(x, CEILING - 0.028, -0.50), (x, CEILING - 0.070, -0.50), (x + 0.014, CEILING - 0.084, -0.50), (x + 0.028, CEILING - 0.070, -0.50)], 0.0035, 'metalDark', 5)
    with numbered(AIRY):
        tube([(0.52, 2.22, -0.50), (1.84, 2.225, -0.50)], 0.007, 'bamboo', 6); [tube([(x + 0.014, CEILING - 0.082, -0.50), (x + 0.012, 2.224, -0.50)], 0.0018, 'rope', 4) for x in (0.62, 1.74)]
        for x, n, col, seal, turn in ((0.60, 5, 'rust', 'ivory', 6), (0.755, 6, 'rust', 'ivory', -7), (0.91, 5, 'ivory', 'steelGreen', 4), (1.065, 7, 'boardGreen', 'lentil', 3), (1.22, 6, 'boardGreen', 'lentil', -4), (1.375, 5, 'ivory', 'steelGreen', -5), (1.53, 7, 'rust', 'ivory', 6), (1.685, 6, 'rust', 'ivory', -6)): sachets(x, n, col, seal, turn)
    for x, z in ((0.20, -0.44), (-0.45, -2.25)): bare_bulb(x, 2.26, z, 0.62, 28); many([(0.045, 0), (0.040, 0.018)], [(x, CEILING - 0.0185, z)], 'ivory')


def on_the_walls():
    """A board with switches at the right, coils of rope at the left, brooms in the corner."""
    with at(ACROSS, 1.34, -0.42, ry=-90), numbered(SLICK):
        box(0.24, 0.30, 0.024, 0, 0, 0.012, 'woodDark', c=0.004); [box(0.034, 0.048, 0.016, x, 0.20, 0.032, 'black') for x in (-0.070, 0, 0.070)]; box(0.075, 0.075, 0.020, 0, 0.045, 0.034, 'ivory', c=0.004)
        tube([(0, 0.298, 0.010), (0, CEILING - 1.341, 0.010)], 0.005, 'black', 5)
    with numbered(SLICK), at(-ACROSS, 1.86, -1.02, ry=90):
        for x, r, thick, col in ((-0.20, 0.100, 0.0062, 'rope'), (0.14, 0.085, 0.0054, 'jute')):
            cyl(0.006, 0.07, x, 0, 0, 'metalDark', 6, rx=90); coil(x, r, thick, col)
    with numbered(SLICK):
        for x, y, r in ((-1.98, 1.78, 0.20), (-1.53, 1.62, 0.155)):          # sieves for the grain
            with at(x, y, BACK, rx=90): lathe([(r, 0.001), (r, 0.075), (r - 0.007, 0.075), (r - 0.007, 0.026)], col='woodLight', seg=22); many([(r - 0.004, 0.026), (r - 0.004, 0.030)], [(0, 0, 0)], 'metal', 22)
        for x, z, lean, seed in ((-2.23, BACK + 0.13, 4, 1), (-2.00, BACK + 0.11, -5, 2)):
            with at(x, 0, z, rx=-3, rz=lean): broom(seed)


def coil(x, r, thick, col):
    """A rope wound up to be sold: six turns over a hook, a little apart and none of them quite round, bound together below, and one end that hangs down."""
    q = random.Random(round(1000 * r) + 5); middle = 0.006 + thick - r
    for k in range(6):
        out = r + thick * (2.3 * (k % 3) + q.uniform(-0.15, 0.25)); wide, z, b = 0.90 + q.uniform(-0.012, 0.012), 0.012 + thick * (1.1 + 2.2 * (k // 3) + 0.22 * k), q.uniform(0, 6.3)
        tube([(x + wide * out * math.sin(a), middle - 0.6 * (out - r) + out * math.cos(a), z + 0.35 * thick * math.sin(2 * a + b)) for a in [2 * math.pi * j / 18 for j in range(18)]], thick, col, 5, closed=True)
    with at(x + 0.10 * r, middle - r - 3.2 * thick, 0.012 + 2.2 * thick, rz=6): box(4.5 * thick, 8.5 * thick, 5.6 * thick, 0, -2.6 * thick, 0, 'potato', c=0.8 * thick)
    tube(bend([(x + 0.34 * r, middle - 0.99 * r, 0.012 + 3.0 * thick), (x + 0.52 * r, middle - 1.38 * r, 0.012 + 2.2 * thick), (x + 0.40 * r, middle - 1.95 * r, 0.012 + 1.2 * thick), (x + 0.62 * r, middle - 2.45 * r, 0.012 + 1.1 * thick)], 3), thick, col, 5)


def broom(seed):
    """A broom of stiff grass as every house has it, standing on its handle: bound tight below, a loose tuft above, its stalks as long as they grew."""
    q = random.Random(seed); lathe([(0.015, 0), (0.021, 0.03), (0.021, 0.45)], col='rope', seg=12); lathe([(0.021, 0.385), (0.026, 0.420), (0.021, 0.465)], col='boardRed', seg=12)
    v, f = [], []
    with at(s=(1, 1, 0.7)): lathe([(0.021, 0.45), (0.038, 0.62), (0.060, 0.84), (0.050, 0.88)], col='rope', seg=16, caps='t')
    for k in range(28):          # the stalks round that core, in two layers, each bent a little its own way
        a, out, tall = 2.4 * k + q.uniform(-0.1, 0.1), 0.007 + 0.006 * (k % 2), q.uniform(0.92, 1.06); i = len(v)
        for r, y, w in ((0.021 + out, 0.46, 0.007), (0.042 + out, 0.64, 0.013), (0.070 + out, tall - 0.13, 0.017), (0.100 + out + q.uniform(-0.02, 0.02), tall, 0.004)):
            for s in (1, -1): v.append((r * math.sin(a) + s * w * math.cos(a), y, 0.7 * (r * math.cos(a) - s * w * math.sin(a))))
        f += [(i + 2 * j + 1, i + 2 * j, i + 2 * j + 2, i + 2 * j + 3) for j in range(3)]
    add(v, f, 'bamboo', smooth=True, keep=True)


# ---- the sacks at the door -----------------------------------------------------------------------------------------------

def standing_sack(r, high, goods, grain, heap, seed, stripe=False):
    """A sack that stands open, rolled down to a thick rim and full to the brim: no two alike, wider below its middle than at its foot, a seam up its side. grain, of what lies on the heap one by one: line, how many, how large, squash, how far it leans."""
    q = random.Random(seed); n = 20; a_, b_, c_ = (q.uniform(0, 6.283) for _ in range(3))
    body = ((0.86, 0), (0.99, 0.05), (1.04, high * 0.30), (1.00, high * 0.62), (0.93, high - 0.055)); roll = ((0.95, high - 0.056), (1.055, high - 0.042), (1.075, high - 0.015), (1.00, high + 0.006), (0.86, high - 0.010))
    def spot(k, a, y):          # a place on the cloth: so far out, in this direction, so high
        d = r * k * (1 + 0.030 * math.sin(2 * a + a_) + 0.022 * math.sin(3 * a + b_ + 4 * y) + 0.018 * math.sin(7 * a + c_) * (0.4 < y / high < 0.92)); return d * math.cos(a), y + (0.010 * math.sin(2 * a + b_) + 0.006 * math.sin(5 * a + a_)) * (y > high * 0.8), -d * math.sin(a)
    rows = body + roll; add([spot(k, 2 * math.pi * j / n, y) for k, y in rows for j in range(n)], [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rows) - 1) if i != len(body) - 1 for j in range(n)], 'jute', smooth=True, keep=True)          # one body, so that the sheet of light gives each of its sides its own light
    many([(0.98, -0.030), (0.92, -0.006), (0.80, 0.012), (0.60, heap * 0.55), (0.26, heap * 0.93), (0, heap)], [(0, high, 0, 1, 0, (r, 1, r))], goods, n)
    line, count, size, squash, lying = (*grain, 0)[:5]; spots = []
    for _ in range(count): a, t = q.uniform(0, 6.283), q.uniform(0.05, 0.80); spots.append((r * t * math.cos(a), high + heap * (1 - (t / 0.86) ** 1.6) - size * 0.1, r * t * math.sin(a), size * q.uniform(0.8, 1.2), q.uniform(0, 360), squash, lying + q.uniform(-25, 25)))
    many(line, spots, goods, 4)
    with numbered(THIN): tube([spot(k * 1.012, q.uniform(-0.03, 0.03) - 0.9, y) for k, y in body[1:]], 0.005, 'rope', 5)
    if stripe:
        for a in (-1.95, -2.15): add([spot(k * 1.022, a + s, y) for k, y in body for s in (-0.030, 0.030)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(body) - 1)], 'steelBlue', smooth=True, keep=True)


def scoop():
    """A scoop bent from tin, half round, with a round handle. It looks to +z."""
    n, r, long = 8, 0.045, 0.15; half = [(math.cos(math.pi * (1 + k / n)), math.sin(math.pi * (1 + k / n))) for k in range(n + 1)]
    for q, within in ((r + 0.0022, False), (r - 0.0022, True)): add([(x * q, y * q, z) for z in (0, long) for x, y in half], [(k, k + 1, k + n + 2, k + n + 1) for k in range(n)], 'metal', smooth=True, flip=within, keep=True)
    prism([(x * r, y * r) for x, y in half], 0.004, 0, 0, 0.001, 'metal'); tube([(0, -0.012, 0), (0, 0.004, -0.03), (0, 0.010, -0.115)], 0.0085, 'metalDark', 8)


GRAIN = [(0, -1), (1, 0.1), (0, 1)]


def open_sacks():
    for z, high, goods, grain, heap, seed in ((-0.60, 0.52, 'lentil', (GRAIN, 3, 0.0065, (1.1, 0.7, 1.1)), 0.080, 3), (-1.15, 0.50, 'ivory', (GRAIN, 3, 0.0065, (0.6, 1.4, 0.6)), 0.085, 8), (-1.70, 0.54, 'chilli', (GRAIN, 24, 0.034, (0.27, 1, 0.27), 74), 0.080, 14)):
        with at(-2.10, 0, z): standing_sack(0.205, high, goods, grain, heap, seed, stripe=seed == 3)
    with at(-2.07, 0.612, -0.565, rx=24, ry=40): scoop()


def bed_of_sacks():
    """Full sacks on a few planks that keep them off the floor, and over them an empty one. It is as flat as a cushion on top, and it is what the shopkeeper sits on."""
    with at(-1.75, 0, -2.92):
        for x in (-0.33, 0.33): box(0.09, 0.115, 0.74, x, 0, 0, 'woodDark', c=0.006)
        for k in range(4): box(0.90, 0.045, 0.165, 0.006 * (-1) ** k, 0.115, -0.30 + k * 0.20, 'wood', c=0.006)
        for s, seed, turn in ((1, 21, 1.5), (-1, 22, -2)):
            with at(0.01 * s, 0.158, s * 0.205, ry=turn): full_sack(0.86, 0.215, 0.43, seed=seed)
        def shape(u, v):          # flat in the middle; at its rim it lies on the sacks, whose form is that of pieces.full_sack
            x, z = (u - 0.5) * 0.80, (0.5 - v) * 0.60; t, c = min(0.97, abs(x) / 0.43), min(1, max(0, abs(z) - 0.205) / 0.215) ** (1 / 0.72); full = (1 - t ** 3.4) ** 0.6; on = 0.158 + 0.215 * (0.5 - 0.17 * t ** 5 + full / 2 * (1 - c * c) ** 0.39) + 0.012
            k = min(1, max(0, abs(x) - 0.27) / 0.09 + max(0, abs(z) - 0.15) / 0.12); return x + 0.012 * math.sin(9 * z), 0.397 + (min(on, 0.397) - 0.397) * k + 0.002 * math.sin(11 * x + 7 * z), z + 0.010 * math.sin(8 * x)
        cloth(shape, 10, 6, 'clothCream'); nap(0.40)


def stool():
    """The shopkeeper's stool."""
    with at(1.0, 0, -2.10, ry=20):
        lathe([(0.145, 0), (0.160, 0.008), (0.160, 0.028), (0.150, 0.036)], 0, 0.385, 0, 'wood', 22, caps='tb'); foot = [(0.175 * math.cos(a), 0.175 * math.sin(a)) for a in [math.pi * (k / 2 + 0.25) for k in range(4)]]; at_ = lambda k, h: (foot[k % 4][0] * (1 - 0.36 * h / 0.39), h, foot[k % 4][1] * (1 - 0.36 * h / 0.39))
        for k in range(4): tube([at_(k, 0), at_(k, 0.39)], 0.015, 'woodDark', 8); tube([at_(k, 0.13 + 0.03 * (k % 2)), at_(k + 1, 0.13 + 0.03 * (k % 2))], 0.008, 'woodDark', 6, ends=False)


# ---- the counter ---------------------------------------------------------------------------------------------------------

def counter(within_reach):
    """Three bays in two rows behind a wooden frame, open to the street. They have no panes: the page draws glass as solid as wood, and nobody would see the goods."""
    x0, x1, z0, z1 = COUNTER; w, mid, depth, r = x1 - x0, (x0 + x1) / 2, (z0 + z1) / 2, random.Random(31); bar, foot, under = 0.045, 0.08, TOP_OF_COUNTER - 0.035; posts = (x0 + bar / 2, x0 + w / 3 + 0.004, x1 - w / 3 - 0.004, x1 - bar / 2)
    box(w - 0.06, foot, z1 - z0 - 0.06, mid, 0, depth, 'woodDark', c=0.004, skip='tb'); box(w, 0.035, z1 - z0, mid, under, depth, 'metal', c=0.013)          # the plinth, and a board with zinc beaten over its edges
    for x in posts: box(bar, under - foot + 0.004, bar, x, foot, z1 - 0.010 - bar / 2, 'wood', c=0.005)          # a little way into the cut edge of the top, which would leave a black gap over them
    for y in (foot, 0.44, under - bar): box(w - 2 * bar + 0.01, bar - 0.004 if y < 0.5 else bar + 0.005, 0.026, mid, y + 0.004 * (y == foot), z1 - (0.030 if y < 0.5 else 0.0265), 'wood', c=0.004)          # the uppermost goes up into the top, or one would look through between them, and as far forward as the posts: of the top's underside a finger's breadth would show otherwise, too narrow for its light
    for s, x in ((-1, x0), (1, x1)): box(0.022, under - foot, z1 - z0 - 0.065, x - s * 0.011, foot, depth - 0.022, 'wood', c=0.004)
    with weight(SOME_LIGHT): [box(w / 2 + 0.01, under - foot - 0.005, 0.016, x0 + w * (0.26 + 0.48 * k), foot + 0.01, z0 + 0.012 + 0.017 * k, 'wood', c=0.004, skip='f') for k in range(2)]          # two doors that slide past each other, for the shopkeeper
    low, up, back, face = foot + 0.030, 0.470, z1 - 0.34, z1 - 0.085
    with weight(SOME_LIGHT):
        panel((x0, foot, back), (1, 0, 0), (0, 1, 0), w, under - foot, 'cream')
        for y in (low, up): panel((x0, y, z1 - 0.02), (1, 0, 0), (0, 0, -1), w, 0.32, 'woodLight')
        for y in (0.445, under - 0.004): panel((x0, y, back), (1, 0, 0), (0, 0, 1), w, 0.32, 'wood')
        for x in posts[1:3]: panel((x - 0.007, foot, back), (0, 0, 1), (0, 1, 0), 0.30, under - foot, 'woodDark'); panel((x + 0.007, foot, back + 0.30), (0, 0, -1), (0, 1, 0), 0.30, under - foot, 'woodDark')
        for k, (col, *sweets) in enumerate((('boardRed', 'lentil', (4, 5, TOFFEE, ('amberGlass', 'ivory', 'steelGreen', 'chilli'))), ('steelGreen', 'ivory', (5, 6, SUGAR, ('ivory', 'pink', 'white', 'cloth'))), ('lentil', 'cork', (4, 5, TOFFEE, ('ivory', 'boardRed', 'cork', 'brass'))))): open_box(x0 + 0.137 + k * 0.183, up, face + 0.010, 0.168, col, *sweets, r)
        for k in range(4): pile(0.102, 0.15, 0.050, (5, 6, 4, 3)[k], 'boardRed', x0 + 0.70 + k * 0.110, up, face, r, ry=r.uniform(-2, 2), edge='cream')                          # matches, ten boxes in a paper
        tins(x0 + 1.257, up, 0.066, 0.235, 3, [(0, 'boardGreen'), (0.20, 'cream'), (0.80, 'boardGreen')], 'metal', r, (LEAF, 'steelGreen'), front=face, stands=within_reach)
        [pile(0.215, 0.22, 0.044, n, col, x0 + x, low, face, r, out=0.012, cut=0.010, ry=turn) for x, n, col, turn in ((0.190, 4, 'clothCream', 1), (0.440, 3, 'clothGreen', -2))]; pile(0.38, 0.20, 0.028, 6, 'rope', 1.47, low, face, r, out=0.010, cut=0.006)                  # bags of cloth, bags of paper
        box(0.36, 0.13, 0.22, 0.90, low, face - 0.12, 'steelBlue', c=0.006); box(0.366, 0.045, 0.226, 0.90, low + 0.128, face - 0.12, 'steelBlue', c=0.008); tube([(0.84, low + 0.172, face - 0.12), (0.85, low + 0.20, face - 0.12), (0.95, low + 0.20, face - 0.12), (0.96, low + 0.172, face - 0.12)], 0.004, 'metal', 6)          # the cash tin


def open_box(x, y, z, w, col, inside, sweets, q):
    """A box of sweets as the shopkeeper sets it out: cut open in front, its lid standing up behind. inside: the colour of what lies under the uppermost. sweets: as heap() takes them."""
    d, low, high = 0.180, 0.045, 0.150; a = math.atan2(high - low, d); long = math.hypot(d, high - low)
    with at(x, y, z, ry=q.uniform(-2, 2)):
        prism([(-d, 0), (0, 0), (0, low), (-d, high)], w, -w / 2, 0, 0, col, ry=-90); FACES[-6]['col'] = PALETTE[inside]          # its slope
        with numbered(THIN): heap(lambda b, h: (b - w / 2 + 0.006, low + (h + 0.006) * math.sin(a) + 0.0035, -(h + 0.006) * math.cos(a)), w - 0.012, long - 0.012, *sweets, q, size=0.88)
        with at(0, high, -d, rx=-14): box(w, 0.105, 0.004, 0, -0.003, 0.002, col)


def jars():
    """Three big jars of sweets: toffees in their papers, round biscuits, balls of sugar. Each stands loose, a hand from the edge at the shopkeeper's side."""
    r, q = 0.0825, random.Random(52)
    for x, inside, sweets, lid in ((0.27, 'lentil', (11, 6, TOFFEE, ('chilli', 'amberGlass', 'ivory', 'green')), 'boardRed'), (0.455, 'cork', (11, 5, BISCUIT, ('cork', 'potato', 'lentil', 'rope')), 'boardRed'), (0.64, 'ivory', (13, 6, SUGAR, ('white', 'ivory', 'pink', 'cloth')), 'metal')):
        with loose('jar', x, TOP_OF_COUNTER, -1.085, 0.283, r + 0.005):
            heap(lambda a, h: (r * math.sin(a / r), h, r * math.cos(a / r)), 2 * math.pi * r, 0.186, *sweets, q, closed=True); many([(r - 0.0042, 0), (r - 0.0042, 0.172)], [(0, 0, 0)], inside, 20, top=False)          # close behind the sweets, and the glass over and under them a little wider, so that they lie in the jar and not on it
            many([(r - 0.0042, 0.172), (r + 0.005, 0.172), (r + 0.005, 0.215), (0.060, 0.243), (0.060, 0.254)], [(0, 0, 0)], 'pipe', 14, top=False); many([(r + 0.005, 0), (r + 0.005, 0.011), (r - 0.0042, 0.011)], [(0, 0, 0)], 'pipe', 14, top=False, foot=True); many([(0.065, 0.250), (0.065, 0.283)], [(0, 0, 0)], lid, 14, foot=True)


# The balance of the bazaar: how high its beam hangs over the counter, how far its two ends are from the middle, how long the chains of the pans are.
BALANCE, PIN, ARM, CHAIN = (1.45, TOP_OF_COUNTER, -1.00), 0.53, 0.197, 0.385


def balance_post():
    """What of it stands still: the foot, and an iron post bent over like a walking stick."""
    with at(*BALANCE), numbered(SLICK):
        box(0.17, 0.012, 0.13, 0, 0, 0, 'metalDark', c=0.003); tube([(0, 0.010, 0), (0, PIN + 0.005, 0)] + [(0, PIN + 0.005 + 0.045 * math.sin(a), 0.045 - 0.045 * math.cos(a)) for a in [math.pi * k / 6 for k in range(1, 7)]], 0.009, 'steelBlue', 7)
        with at(0, PIN, 0.09): [box(0.012, 0.085, 0.003, 0, -0.082, s * 0.008, 'metalDark') for s in (-1, 1)]; tube([(0, 0, -0.012), (0, 0, 0.012)], 0.004, 'metalDark', 6)


def balance_moves():
    """What moves when a paw touches it (swings.js): the beam about its pin, and from its ends two brass pans on chains, level with each other because there is nothing in them. Each is drawn round the point it hangs on."""
    with at(*BALANCE):
        with part('hungBeam', 0, PIN, 0.09), at(0, -0.066, 0): prism([(-0.20, 0.012), (-0.193, -0.004), (-0.10, -0.012), (0, -0.020), (0.10, -0.012), (0.193, -0.004), (0.20, 0.012), (0.186, 0.006), (0.10, 0.008), (0.010, 0.022), (0.002, 0.060), (-0.002, 0.060), (-0.010, 0.022), (-0.10, 0.008), (-0.186, 0.006)], 0.006, 0, 0, 0.003, 'metalDark')
        for s, name in ((-1, 'hungPanOne'), (1, 'hungPanTwo')):
            with part(name, s * ARM, PIN - 0.066, 0.09):
                many([(0, 0), (0.068, 0.003), (0.095, 0.024), (0.092, 0.025), (0.066, 0.006), (0, 0.004)], [(0, -CHAIN, 0)], 'brass', 16)
                for k in range(3): a = 2 * math.pi * k / 3 + 0.5; tube([(0, 0, 0), (0.092 * math.cos(a), 0.024 - CHAIN, 0.092 * math.sin(a))], 0.0018, 'metalDark', 4)


def iron_weights():
    """Its four weights, from a small one to a large one, a hand's breadth from the edge of the counter."""
    for x, wide, narrow, high in ((1.31, 0.021, 0.017, 0.026), (1.40, 0.028, 0.022, 0.035), (1.505, 0.0355, 0.0275, 0.044), (1.635, 0.0445, 0.0345, 0.055)):
        with loose('iron', x, TOP_OF_COUNTER, -0.70, high, wide, ry=170 * x): lathe([(wide, 0), (narrow * 1.03, high - 0.004), (narrow * 0.90, high)], col='charcoal', seg=6, smooth=False, caps='bt')


def loose_tin():
    """A round tin with a lid, three centimetres from the edge: it waits for a paw."""
    with loose('tin', 0.08, TOP_OF_COUNTER, -0.90, 0.16, 0.05):
        lathe([(0.047, 0), (0.0495, 0.003), (0.0495, 0.045)], col='cream', seg=18, caps='b'); lathe([(0.0497, 0.045), (0.0497, 0.092)], col='rust', seg=18); lathe([(0.0495, 0.092), (0.0495, 0.138)], col='cream', seg=18); lathe([(0.0495, 0.136), (0.0520, 0.138), (0.0520, 0.156), (0.0480, 0.160), (0, 0.160)], col='cream', seg=18)


# ---- the shelves ---------------------------------------------------------------------------------------------------------

def board(x, y, z, wide, thick, deep, col, c=0.005):
    """A board that shows its front edge at z, its middle at x and its foot at y. Only the edges in front are cut: a box with all of them cut counts as round on the sheet of light, and all its sides get one light."""
    with at(x, y, z): prism([(-deep, 0), (-c, 0), (0, c), (0, thick - c), (-c, thick), (-deep, thick)], wide, -wide / 2, 0, 0, col, ry=-90)


def shelves():
    mid, wide = (UPRIGHTS[0] + UPRIGHTS[2]) / 2, UPRIGHTS[2] - UPRIGHTS[0] + 0.03
    with weight(HIGH):
        for y in BOARDS: board(mid, y - 0.03, BACK + DEPTH, wide, 0.03, DEPTH, 'cream')
        for x in UPRIGHTS:
            with at(x, 0.004, BACK + DEPTH - 0.007, rz=90): board((BOARDS[-1] - 0.034) / 2, -0.011, 0, BOARDS[-1] - 0.034, 0.022, DEPTH - 0.014, 'cream', 0.004)
        panel((UPRIGHTS[0], 0.03, BACK + 0.16), (1, 0, 0), (0, 1, 0), wide - 0.03, BOARDS[-1] - 0.06, 'woodDark')          # so near behind the goods that nobody gets in there


def tins(x, y, r, high, n, look, lid, q, picture=None, stacked=1, sold=(), front=ROW, stands=None):
    """Round tins from x on to the right, a finger of dark between them. look: the colours of its side, each with the part of its height at which it begins. picture: what is printed on it and in what colour. sold: which places are empty. stands: a list for those that stand loose, within reach of a paw; stand_loose() draws them, because each is a part of its own.
    Each is a body of its own: then the sheet of light lays its side out in one strip, and it is lighter in front than at its edges."""
    line = [(r, part * (high - 0.024)) for part, _ in look] + [(r, high - 0.024), (r * 1.035, high - 0.018), (r * 1.035, high - 0.001)]; low, up = line[1][1], line[2][1]
    for j in range(stacked):
        for k in range(n - j):
            spot = (x + r * 1.035 + k * (r * 2.07 + 0.013) + q.uniform(-0.002, 0.002), y + j * high, front - r - 0.004 - q.uniform(0, 0.012), 1, q.choice((-4, -2, 1, 3, 13)))
            if (j, k) in sold: continue
            if stands is not None: stands.append((line, spot, [*(c for _, c in look), lid, lid], picture and (r, 14, (low + up) / 2, *picture))); continue
            many(line, [spot], [*(c for _, c in look), lid, lid], 14, 9)
            if picture: printed(spot, r, 14, (low + up) / 2, *picture)


def stand_loose(those):
    """Tins that a paw can hook out of their row. They are seen from all sides then, so each has a back and an underside, and what is printed on it is there twice."""
    for line, (x, y, z, _, turn), look, picture in those:
        with loose('tin', x, y, z, line[-1][1], line[-1][0], ry=turn):
            many(line, [(0, 0, 0, 1, 180 / 14)], look, 14, foot=True)          # turned so that one of its sides looks forward, as in the row
            if picture: [printed((0, 0, 0, 1, half), *picture) for half in (0, 180)]


def bottles(x, y, r, high, n, glass, label, cap, q, picture, sold=()):
    """Bottles with a round shoulder, a paper label with a picture and a cap, each a body of its own like the tins."""
    line = [(r, 0), (r, high * 0.12), (r, high * 0.50), (r * 0.90, high * 0.62), (r * 0.44, high * 0.80), (r * 0.36, high * 0.93), (r * 0.50, high * 0.95), (r * 0.50, high)]
    for k in range(n):
        spot = (x + r + k * (2 * r + 0.011), y, ROW - r - 0.004 - q.uniform(0, 0.010), 1, q.uniform(-8, 8))
        if k not in sold: many(line, [spot], [glass] * 5 + [cap] * 2, 12, 7, top=False, field=(1, 5, label)); printed(spot, r, 12, high * 0.32, *picture)


def square_tin(x, y, z, turn, coat, sides=(0,)):
    """The tin that sixteen litres of cooking oil come in: its sides pressed, a rim above and below that has begun to rust, a wire handle."""
    w, high = 0.232, 0.325
    with at(x, y, z, ry=turn):
        c = 0.018; q = w / 2; flat_ = q - c
        for k in range(4):          # side by side and not one box, for the sake of its light (see board)
            with at(ry=90 * k): panel((-flat_, 0.01, q), (1, 0, 0), (0, 1, 0), 2 * flat_, high - 0.02, coat); panel((flat_, 0.01, q), (0.7071, 0, -0.7071), (0, 1, 0), c * 1.4142, high - 0.02, coat)
        [box(w + 0.006, 0.014, w + 0.006, 0, b, 0, 'metal' if b else 'rust', c=0.004) for b in (0, high - 0.014)]
        for side in sides:
            with at(ry=side): prism([(-0.075, 0.07), (0.075, 0.07), (0.085, 0.08), (0.085, 0.245), (0.075, 0.255), (-0.075, 0.255), (-0.085, 0.245), (-0.085, 0.08)], 0.005, 0, 0, w / 2 + 0.004, coat, caps='f')
        tube([(-0.05, high - 0.001, 0), (-0.045, high + 0.022, 0), (0.045, high + 0.022, 0), (0.05, high - 0.001, 0)], 0.0035, 'metalDark', 5)


# The signs on a carton, in metres from the foot of each.
ARROW, GOBLET = [((-0.007, 0), (0.007, 0), (0.007, 0.034), (-0.007, 0.034)), ((-0.018, 0.034), (0.018, 0.034), (0, 0.062))], [((-0.014, 0), (0.014, 0), (0.014, 0.006), (-0.014, 0.006)), ((-0.003, 0.006), (0.003, 0.006), (0.003, 0.028), (-0.003, 0.028)), ((-0.006, 0.028), (0.006, 0.028), (0.018, 0.062), (-0.018, 0.062))]


def cartons(y, row):
    """Cartons on one board, their short side in front: a strip of tape over the joint of the flaps and down in front, and in ink a line and the signs every carton has: this way up, and glass inside. row: x, how wide, how high, turn, the ink, the signs from the left edge on.
    All of them are one body: it is longer than half a metre, so the sheet of light gives every face a place of its own, and one sees how the light falls off towards the board above."""
    v, f, cols, first = [], [], [], len(FACES)
    for x, w, h, turn, _, _ in row:
        m = T(x, y, ROW - 0.016, ry=turn); across, up, i = (-w / 2, -0.026, 0.026, w / 2), (0, h - 0.065, h), len(v); v += [tuple(m @ Vector((a, b, 0))) for b in up for a in across] + [tuple(m @ Vector((a, b, -0.28))) for a, b in ((-w / 2, 0), (w / 2, 0), (-w / 2, h), (-0.026, h + 0.003), (0.026, h + 0.003), (w / 2, h))]
        for j in range(2):
            for k in range(3): f.append((i + 4 * j + k, i + 4 * j + k + 1, i + 4 * j + k + 5, i + 4 * j + k + 4)); cols.append('beige' if j and k == 1 else 'rope')
        f += [(i + 12, i, i + 4, i + 8, i + 14), (i + 3, i + 13, i + 17, i + 11, i + 7), (i + 8, i + 9, i + 15, i + 14), (i + 9, i + 10, i + 16, i + 15), (i + 10, i + 11, i + 17, i + 16)]; cols += ['rope', 'rope', 'rope', 'beige', 'rope']
    add(v, f, 'rope', keep=True)
    for face, col in zip(FACES[first:], cols): face['col'] = PALETTE[col]
    for x, w, h, turn, ink, signs in row:
        with at(x, y, ROW - 0.0125, ry=turn), numbered(THIN):
            for a, shape in [(0, [((0.004 - w / 2, 0.034), (w / 2 - 0.004, 0.034), (w / 2 - 0.004, 0.050), (0.004 - w / 2, 0.050))]), *((0.045 + 0.046 * k - w / 2, sign) for k, sign in enumerate(signs))]:
                for some in shape: add([(a + b, c + 0.062 * (a != 0), 0) for b, c in some], [tuple(range(len(some)))], ink, keep=True)


def bags(x, y, n, col, print_, q, step=0.161):
    """Bags of two kilos that lean on each other: full below, pressed flat and folded shut on top, a printed stripe round each. step: from one to the next.
    All of them are one body, like the cartons. It has to be longer than half a metre and deeper than 13 cm, or it counts as a roll and all of it gets one light: so their sides go on behind, where nobody sees them."""
    v, f, cols, first = [], [], [], len(FACES); skin = ((0.066, 0.040, 0), (0.074, 0.050, 0.025), (0.075, 0.052, 0.080), (0.074, 0.049, 0.130), (0.069, 0.036, 0.190), (0.066, 0.010, 0.226), (0.066, 0.008, 0.250)); round_ = ((-1, -1.5), (-1, 0.3), (-0.8, 0.92), (-0.3, 1), (0.3, 1), (0.8, 0.92), (1, 0.3), (1, -1.5))
    for k in range(n):
        m = T(x + 0.078 + k * step, y, ROW - 0.056 - q.uniform(0, 0.012), ry=q.uniform(-6, 6), rz=q.uniform(-1.5, 1.5), s=(1, q.uniform(0.90, 1.05), 1)); i = len(v)
        v += [tuple(m @ Vector((w * a, h, d * b))) for w, d, h in skin for a, b in round_]
        for j in range(6):
            for l in range(7): f.append((i + 8 * j + l, i + 8 * j + l + 1, i + 8 * j + l + 9, i + 8 * j + l + 8)); cols.append(print_ if j == 2 else col)
        f.append(tuple(range(i + 48, i + 56))); cols.append(col)
    add(v, f, col, smooth=True, keep=True)
    for face, c in zip(FACES[first:], cols): face['col'] = PALETTE[c]


ONION, SKIN = [(0, -0.86), (0.95, -0.30), (0.97, 0.20), (0.64, 0.68), (0.13, 0.98), (0, 1.30)], ['onion'] * 4 + ['rope']          # with a dry tip


def onion_net(x, y, q):
    """Onions in a net that leans on the back of the shelf, tied at its neck."""
    z, spots = ROW - 0.13, []
    for row, n in enumerate((3, 3, 2)):
        for k in range(n): spots.append((x + (k - (n - 1) / 2) * 0.092 + q.uniform(-0.008, 0.008), y + 0.030 + row * 0.070, z + 0.055 - row * 0.012 + q.uniform(-0.01, 0.01), q.uniform(0.042, 0.049), q.uniform(0, 360), (1, 0.92, 1), q.uniform(-30, 30)))
    for spot in spots: many(ONION, [spot], SKIN, 8)
    with numbered(AIRY):
        for s in (-1, 1):
            for k in range(3):
                line = []
                for j in range(4): t = j / 3; a = s * (-1.15 + k * 0.72 + t * 0.9); wide = 0.165 * math.sin(math.pi * (0.16 + 0.80 * t)) ** 0.6 * (1 - 0.35 * t); line.append((x + wide * math.sin(a), y + 0.004 + t * 0.285, z - 0.01 + wide * 0.80 * math.cos(a)))
                tube(line, 0.0016, 'boardRed', 3, ends=False)


def hanging_net():
    """The same onions in a net that hangs on a long string from the hook at the ceiling, so low that she reaches it on her hind legs. Drawn round the hook, because it swings (swings.js): 15 onions, a net that lies round them, a tuft where it is tied. Round, because one stands right before it."""
    q, neck, foot = random.Random(77), -1.815, -2.200; spots = []
    for y, n, far in ((-2.150, 3, 0.046), (-2.080, 4, 0.064), (-2.008, 4, 0.062), (-1.940, 3, 0.046), (-1.880, 1, 0.0)):
        for k in range(n): a = 2 * math.pi * (k / n) + y * 9 + q.uniform(-0.12, 0.12); spots.append((far * math.cos(a), y - 0.040, far * math.sin(a), q.uniform(0.041, 0.047), q.uniform(0, 360), (1, 0.92, 1), q.uniform(-35, 35)))
    line = [(0, -0.86), (0.50, -0.76), (0.88, -0.42), (1.0, 0.0), (0.90, 0.42), (0.60, 0.74), (0.24, 0.94), (0.09, 1.10), (0, 1.36)]
    for spot in spots: many(line, [spot], ['onion'] * 6 + ['rope'] * 2, 12)
    # How wide the net is, from its foot to its neck.
    shape = ((0, 0.012), (0.05, 0.060), (0.14, 0.096), (0.30, 0.116), (0.50, 0.114), (0.68, 0.096), (0.82, 0.062), (0.92, 0.026), (1, 0.010))
    with numbered(AIRY):
        for s in (-1, 1):
            for k in range(8): tube([(wide * math.cos(a), foot + (neck - foot) * t, wide * math.sin(a)) for t, wide in shape for a in [s * 1.6 * t + 2 * math.pi * (k + 0.5 * (s > 0)) / 8]], 0.0014, 'boardRed', 3, ends=False)
        for k in range(7): a = 2 * math.pi * k / 7; tube([(0.008 * math.cos(a), neck, 0.008 * math.sin(a)), (0.030 * math.cos(a), neck + 0.045, 0.030 * math.sin(a)), (0.042 * math.cos(a), neck + 0.066, 0.042 * math.sin(a))], 0.0016, 'boardRed', 3, ends=False)
        tube([(0, neck - 0.005, 0), (0, -0.004, 0)], 0.0022, 'rope', 4); lathe([(0.011, neck - 0.008), (0.0145, neck), (0.011, neck + 0.008)], col='rope', seg=8)


def egg_trays(x, y, q):
    """Trays of grey pulp, one in the other, the upper one full but for three eggs."""
    w = 0.292; z = ROW - 0.006; pile(w, w, 0.047, 2, 'greyPlaster', x, y, z, q, out=0.003, cut=0.008); top = y + 0.094
    spots = [(x + (i - 2.5) * 0.0465, top + 0.012, z - 0.034 - j * 0.0465, 1, q.uniform(0, 90)) for j in range(4) for i in range(6)]; brown = [q.random() < 0.45 for _ in spots]
    for k, (spot, dark) in enumerate(zip(spots, brown)):
        if k not in (3, 9, 10): many([(0.0150, -0.013), (0.0215, -0.001), (0.0200, 0.013), (0.0130, 0.0255), (0, 0.0325)], [spot], 'cork' if dark else 'ivory', 8)          # three have been sold; each is a ball to the sheet of light


def radio():
    """The shopkeeper's radio on top of the shelves, from the seventies: a wooden case, cloth before a round loudspeaker, a dial, two knobs, a handle, an aerial pulled halfway out, and a wire to the socket behind it."""
    with at(1.46, BOARDS[-1], ROW - 0.075, ry=-7), numbered(SLICK):
        box(0.262, 0.160, 0.086, 0, 0.005, 0, 'wood', c=0.007); [box(0.030, 0.006, 0.070, x, 0, 0, 'black') for x in (-0.095, 0.095)]
        box(0.244, 0.142, 0.006, 0, 0.014, 0.0445, 'leather', c=0.002); box(0.140, 0.122, 0.006, -0.044, 0.024, 0.0485, 'jute', c=0.002)          # a dark front, and the cloth on it
        with at(-0.044, 0.085, 0.051, rx=90): lathe([(0.056, 0), (0.055, 0.008), (0.050, 0.008), (0.048, 0.004)], col='brass', seg=20); many([(0.049, 0.0045), (0.017, 0.0055), (0.014, 0.008), (0, 0.010)], [(0, 0, 0)], 'charcoal', 16)
        box(0.076, 0.052, 0.006, 0.072, 0.092, 0.0485, 'ivory', c=0.002); box(0.0025, 0.044, 0.003, 0.084, 0.096, 0.053, 'boardRed'); [box(0.0015, 0.010 if k % 2 else 0.018, 0.002, 0.042 + 0.010 * k, 0.120, 0.052, 'black', skip='kb') for k in range(7)]
        for x in (0.052, 0.092): lathe([(0.0145, 0), (0.0145, 0.004), (0.0125, 0.006), (0.0115, 0.017), (0, 0.018)], x, 0.052, 0.047, 'ivory', 14, rx=90)
        tube(bend([(-0.105, 0.160, 0), (-0.100, 0.192, 0), (-0.060, 0.205, 0), (0.060, 0.205, 0), (0.100, 0.192, 0), (0.105, 0.160, 0)], 2), 0.0055, 'black', 6)
        with numbered(AIRY), at(0.112, 0.160, -0.032, rz=-24): [tube([(0, a, 0), (0, b, 0)], r, 'steel', 6) for a, b, r in ((-0.004, 0.110, 0.0032), (0.108, 0.200, 0.0024), (0.198, 0.262, 0.0016))]; ball(0.0042, 0, 0.264, 0, 'steel', 8, 5)
        mark('radio', -0.044, 0.085, 0.060)
    with at(1.78, BOARDS[-1] + 0.10, BACK), numbered(SLICK):
        box(0.080, 0.080, 0.016, 0, 0, 0.008, 'ivory', c=0.004); box(0.036, 0.036, 0.024, 0, 0.018, 0.026, 'black', c=0.005); tube([(0, 0.078, 0.006), (0, CEILING - BOARDS[-1] - 0.101, 0.006)], 0.005, 'black', 5)
        with numbered(AIRY): tube(bend([(-0.35, -0.052, 0.292), (-0.33, -0.094, 0.215), (-0.18, -0.096, 0.13), (-0.05, -0.094, 0.10), (0, -0.050, 0.075), (0, 0.030, 0.036)], 4), 0.0028, 'black', 5)


def goods(within_reach):
    """One kind beside the other, shoulder to shoulder, each board with other outlines than the next. within_reach: gets the tins on the board that she reaches standing up."""
    q = random.Random(77); a, b, c, d, e, top = BOARDS; left, right = UPRIGHTS[0] + 0.03, UPRIGHTS[1] + 0.03
    onion_net(left + 0.17, a, q); [square_tin(left + 0.50 + k * 0.255, a, ROW - 0.128, (1.5, -2)[k], ('metal', 'boardGreen')[k]) for k in range(2)]
    cartons(a, [(left + 1.08, 0.32, 0.31, 2, 'leather', (ARROW, ARROW)), (left + 1.43, 0.34, 0.27, -1.5, 'rust', (GOBLET, ARROW)), (right + 0.27, 0.50, 0.33, 1, 'steelGreen', (ARROW, ARROW, GOBLET)), (right + 0.77, 0.44, 0.27, -2, 'leather', ()), (right + 1.32, 0.56, 0.32, 1, 'rust', (ARROW, ARROW))])
    for k in range(5): pile(0.106, 0.19, 0.055, (5, 6, 6, 4, 5)[k], ('ochreFront', 'ochreFront', 'lime', 'ochreFront', 'lime')[k], left + 0.065 + k * 0.113, b, ROW, q)
    tins(left + 0.60, b, 0.058, 0.15, 4, [(0, 'rust'), (0.24, 'cream'), (0.80, 'rust')], 'metal', q, (LEAF, 'steelGreen'), 2, sold=((1, 1),), stands=within_reach)
    tins(left + 1.137, b, 0.075, 0.27, 3, [(0, 'boardGreen'), (0.25, 'ivory'), (0.75, 'boardGreen')], 'metal', q, (DROP, 'lentil'), stands=within_reach)
    tins(right + 0.02, b, 0.078, 0.22, 3, [(0, 'windowGreen'), (0.24, 'ivory'), (0.44, 'leather'), (0.58, 'ivory'), (0.80, 'windowGreen')], 'boardGreen', q, stands=within_reach)
    tins(right + 0.545, b, 0.082, 0.27, 6, [(0, 'wine'), (0.12, 'cream'), (0.78, 'wine')], 'brass', q, (LEAF, 'brass'), sold=((0, 4),), stands=within_reach)
    egg_trays(left + 0.16, c, q); pile(0.292, 0.28, 0.034, 6, 'greyPlaster', left + 0.475, c, ROW - 0.008, q, out=0.006, cut=0.005, ry=3)
    tins(left + 0.632, c, 0.075, 0.26, 3, [(0, 'lentil'), (0.28, 'leather'), (0.66, 'lentil')], 'brass', q); tins(left + 1.137, c, 0.075, 0.24, 3, [(0, 'leather'), (0.40, 'cream'), (0.58, 'lentil'), (0.68, 'leather')], 'metal', q)
    bags(right + 0.02, c, 5, 'cream', 'steelGreen', q); tins(right + 0.85, c, 0.070, 0.22, 5, [(0, 'chilli'), (0.26, 'cream'), (0.92, 'chilli')], 'metal', q, (ROUND, 'chilli'))
    bottles(left + 0.01, d, 0.0415, 0.25, 6, 'amberGlass', 'ivory', 'metal', q, (ROUND, 'orange')); bottles(left + 0.57, d, 0.042, 0.29, 5, 'greenDark', 'cream', 'brass', q, (LEAF, 'steelGreen'), sold=(3,)); bottles(left + 1.06, d, 0.0475, 0.31, 5, 'leather', 'beige', 'boardRed', q, (DROP, 'lentil'))
    bottles(right + 0.02, d, 0.0475, 0.31, 5, 'wine', 'ivory', 'metal', q, (ROUND, 'wine')); tins(right + 0.60, d, 0.088, 0.25, 5, [(0, 'greenDark'), (0.12, 'beige'), (0.86, 'greenDark')], 'beige', q, (ROUND, 'orange'))
    for k in range(5): pile(0.118, 0.15, 0.050, (6, 7, 5, 6, 3)[k], 'boardRed' if k < 3 else 'lentil', left + 0.07 + k * 0.124, e, ROW, q, cut=0.007, ry=q.uniform(-2, 2), edge='cream')
    bags(left + 0.67, e, 3, 'ivory', 'rust', q, 0.178)
    cartons(e, [(left + 1.41, 0.42, 0.30, 2, 'steelGreen', (GOBLET, ARROW, ARROW)), (right + 0.24, 0.44, 0.28, -1, 'rust', ()), (right + 0.72, 0.44, 0.24, 2, 'leather', (ARROW, ARROW)), (right + 1.31, 0.62, 0.31, 1, 'leather', (ARROW, ARROW))])
    lathe([(0.118, 0), (0.135, 0.15), (0.148, 0.158), (0.130, 0.154), (0, 0.030)], 2.08, top, ROW - 0.17, 'metal', 18, caps='b')


# ---- before the shop -----------------------------------------------------------------------------------------------------

def full_crate(col, second, under, line, size, squash, lying, seed):
    """A crate with what one buys by the kilo in it, heaped up in its middle but nowhere over the rim, because she steps on that."""
    q = random.Random(seed); crate(seed=seed); panel((-0.22, 0.20, 0.145), (1, 0, 0), (0, 0, -1), 0.44, 0.29, under); spots = []
    for turn, out, wide in ((0, 0.145, 0.44), (90, 0.22, 0.29), (180, 0.145, 0.44), (270, 0.22, 0.29)):          # what one sees between the laths
        with at(ry=turn): panel((-wide / 2, 0.013, out), (1, 0, 0), (0, 1, 0), wide, 0.187, under)
    for j, n in enumerate((4, 5, 4)):
        for k in range(n): x, z = (k - (n - 1) / 2) * 0.098 + q.uniform(-0.010, 0.010), (j - 1) * 0.094 + q.uniform(-0.009, 0.009); s = size * q.uniform(0.88, 1.10); spots.append((x, 0.214 + 0.022 * (1 - (x / 0.22) ** 2) * (j == 1) + q.uniform(-0.006, 0.006), z, s, q.uniform(0, 360), squash, lying + q.uniform(-14, 14)))
    for k, spot in enumerate(spots): many(line, [spot], (col, second)[k % 2], 14)          # each is a ball to the sheet of light


def build():
    x, y, z = STORE['at']; within_reach = []
    with at(x, y, z, ry=180):
        with part('acrossStoreRoom', moves=False): bare_room(); on_the_ceiling(); on_the_walls()
        with part('acrossStoreShelves', moves=False):
            shelves()
            with weight(SOME_LIGHT): goods(within_reach)
            radio()
        with part('acrossStoreCounter', moves=False): counter(within_reach); balance_post(); stool(); [square_tin(2.20, y, z, turn, coat, (0, -90)) for y, z, turn, coat in ((0, -2.52, 4, 'metal'), (0.325, -2.52, -3, 'boardGreen'))]
        with part('acrossStoreSacks', moves=False): open_sacks(); bed_of_sacks()
        loose_tin(); iron_weights(); balance_moves(); jars()
        with weight(SOME_LIGHT): stand_loose(within_reach)
        with part('hungNet', -0.600 + 0.014, CEILING - 0.082, -0.50): hanging_net()
    with part('acrossStoreCrates', moves=False):
        with seat('crateOne'): full_crate('potato', 'rope', 'soil', [(0, -0.90), (0.96, -0.22), (0.95, 0.30), (0.62, 0.78), (0, 1)], 0.047, (0.98, 1.13, 0.97), 80, 41)
        with seat('crateTwo'): full_crate(SKIN, ['farBrick'] * 4 + ['rope'], 'wine', ONION, 0.048, (1, 0.90, 1), 0, 42)
