# ABOUTME: The eight known places of the city as one sees them from the roofs, one to three kilometres away: four slim towers and three domes, a needle over a long wall, four short towers with balconies, two white points beside a shell, a brick front with a clock tower, a white block under a swinging roof, a station like a fort.
# ABOUTME: All in true metres in the frame that place.known() gives, x to the right and z towards the house. They are 5 to 34 dots high in the picture, so only the outline counts, and no face lies closer than about 4 m before another one of a different colour: the depth of the picture could not tell them apart.
from pieces import *

# From where somebody may look at them: from the back edge of the roofs to the street's side, up to the top of the pavilion's dome, all of it shrunk towards EYE as the places are.
LOOKERS = [Vector((EYE[0] + x / SMALLER, EYE[1] + y / SMALLER, EYE[2] + z / SMALLER)) for x in (-20, 20) for y in (-1, 4) for z in (-20, 20)]


# ---- shapes with nothing at their backs ----------------------------------------------------------------------------------

def shown(v, faces, col, smooth=False, glow=0):
    """Draws the faces that somebody can see from the house and leaves the others out: nobody ever walks round a known place. They have to look outwards already."""
    p = [world(*q) for q in v]; faces = [f for f in faces if any((p[f[1]] - p[f[0]]).cross(p[f[2]] - p[f[0]]).dot(e - p[f[0]]) > 0 for e in LOOKERS)]
    if faces: add(v, faces, col, smooth, glow=glow, keep=True)


def tower(x, z, seg, *bands, smooth=False, turn=0.0):
    """Something round or with so many sides, standing at x and z. bands: from below, each its colour, its glow and its outline as (radius, height). One of eight sides looks to the front when turn is 22.5."""
    for col, glow, *line in bands:
        v = [(r * math.cos(a), h, r * math.sin(a)) for r, h in line for a in [2 * math.pi * k / seg + math.radians(turn) for k in range(seg)]]; f = []
        for i, ((r, _), (r_, _)) in enumerate(zip(line, line[1:])):
            for k in range(seg): a, b, c, d = i * seg + k, (i + 1) * seg + k, (i + 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg; f.append((a, b, d) if r_ == 0 else (a, b, c) if r == 0 else (a, b, c, d))
        with at(x, 0, z): shown(v, f, col, smooth, glow)


def block(w, h, d, x=0, y=0, z=0, col='farBrick', ry=0, glow=0, front=True):
    """A box with sharp edges, standing on y with its middle over x and z. It always has its top, because something may stand on it. Without its front where that is drawn by itself."""
    X, Z = w / 2, d / 2; v = [(-X, 0, -Z), (X, 0, -Z), (X, h, -Z), (-X, h, -Z), (-X, 0, Z), (X, 0, Z), (X, h, Z), (-X, h, Z)]
    with at(x, y, z, ry=ry): shown(v, [(1, 0, 3, 2), (0, 4, 7, 3), (5, 1, 2, 6), *([(4, 5, 6, 7)] if front else [])], col, glow=glow); add(v[2:4] + v[6:], [(3, 2, 0, 1)], col, glow=glow, keep=True)


# ---- the mosques ---------------------------------------------------------------------------------------------------------

def badshahi():
    """One sees it from a corner, 60 degrees beside the way the gate looks. In here x is its north and z the side of the gate."""
    red, pale = 'farSandstone', 'farDome'
    with at(ry=60):
        for x in (-85, 85):
            for z in (-85, 85): tower(x, z, 8, (red, 0, (4.1, 0), (3.7, 16.4), (4.7, 17.8), (3.4, 18.6)), (red, 1, (3.4, 18.6), (3.2, 29.2), (4.2, 30.6), (3.0, 31.4), (2.8, 43.4), (3.7, 44.9), (2.0, 45.2), (2.0, 48.4), (3.2, 48.8)), (pale, 1, (3.2, 48.8), (2.7, 49.2), (2.6, 50.8), (1.7, 52.3), (0, 53.75)))
        block(5, 6.0, 161.5, -82.5, 0, -0.75, red); block(5, 1.5, 161.5, -82.5, 6.0, -0.75, 'farTrim'); block(163, 7.5, 5, 0, 0, 82.5, 'farTrim')
        # The hall with its portal, its three domes and its own four towers.
        block(84, 15.4, 25.5, 0, 0, -72, red); block(17.5, 22.7, 12, 0, 0, -61, red, front=False, glow=1); line = [(5.7, 0), (5.7, 10.5), (4.2, 15), (0, 18.1), (-4.2, 15), (-5.7, 10.5), (-5.7, 0)]
        with at(0, 0, -55): flat(line[::-1], 0, 'charcoal'); flat([(-8.75, 0), *line[::-1], (8.75, 0), (8.75, 22.7), (-8.75, 22.7)], 0, red, glow=1)
        for s in (-1, 1): block(1.6, 4.7, 1.6, s * 7.95, 22.7, -55.8, red, glow=1)
        tower(0, -72, 12, (pale, 1, (9.9, 15.4), (9.9, 20), (10.75, 23.5), (9.9, 27.5), (7, 31.8), (3.2, 34.9), (1.0, 38), (0, 42.2)), smooth=True)
        for s in (-1, 1): tower(s * 24.5, -72, 10, (pale, 1, (7.85, 15.4), (8.25, 19.4), (7.6, 22.8), (4.9, 26.4), (2.0, 28.4), (0.8, 30), (0, 33.9)), smooth=True)
        for x in (-42, 42):
            for z in (-59.3, -84.5): tower(x, z, 6, (red, 0, (2.3, 0), (2.3, 21.2), (3.0, 22.4), (1.6, 22.7), (1.6, 24.9), (2.4, 25.2)), (pale, 1, (2.4, 25.2), (2.1, 26.8), (0, 28.5)))
        # The gate stands on steps: a square block with a higher middle and a post with a small dome on each corner.
        block(20, 15, 19, 0, 0, 88, red); block(11, 3.6, 11, 0, 15, 88, red)
        for x in (-9, 9):
            for z in (79.5, 96.5): tower(x, z, 5, (red, 0, (1.3, 15), (1.3, 20.4), (2.0, 21.2), (1.0, 21.5), (1.0, 22.6), (1.7, 22.8)), (pale, 1, (1.7, 22.8), (1.3, 23.8), (0, 25)))


def wazir_khan():
    """Four short thick towers in two pairs over a long block. In here x goes along it to the gate and z is its south side."""
    brick, pale = 'farBrick', 'farDome'
    with at(ry=-15):
        block(85, 9, 48.5); block(12.8, 11, 39.6, -36.2, 0, 0); block(6, 14.5, 11, -30.5, 0, 0)
        # Of the five domes in a row three are enough: from here they stand almost behind one another.
        tower(-37.5, 0, 10, (pale, 1, (4.6, 11), (4.6, 12.8), (3.9, 14.6), (2.2, 16.1), (0.6, 16.9), (0, 17.8)), smooth=True)
        for z in (-15.8, 15.8): tower(-37.5, z, 9, (pale, 0, (3.9, 11), (3.6, 12.5), (2.2, 14.0), (0, 15.2)), smooth=True)
        block(17, 13, 20, 33, 0, 0); tower(33, 0, 10, (pale, 0, (4.6, 13), (4.4, 15), (3.0, 16.9), (0.7, 18), (0, 19)), smooth=True)
        # From brick over ochre to the pale tiles in even steps, and lit from the foot up: a band that is much brighter than its shaft makes small lighthouses of them.
        for x in (-25.7, 25.7):
            for z in (-1, 1):
                block(8.4, 1.4, 8.4, x, 9, z * 20.05)
                tower(x, z * 21.6, 8, ('farFort', 1, (2.6, 10.4), (2.45, 17.6)), (pale, 1, (2.45, 17.6), (2.45, 21.2), (3.25, 22.6)), (brick, 1, (3.25, 22.6), (3.25, 23.7), (1.65, 23.8), (1.65, 26.3), (2.5, 26.7)), (pale, 1, (2.5, 26.7), (1.65, 27.2), (1.65, 28.9), (1.2, 30.3), (0.35, 31.0), (0, 32.6)))


def data_darbar():
    """Two needles, and behind them a shell much wider than high, whose front is nearly all glass."""
    white, n = 'farCream', 10; around = [math.pi * (1 - k / n) for k in range(n + 1)]; outer = [(22 * math.cos(a), 12 * math.sin(a) ** 0.8 if 0 < k < n else 0) for k, a in enumerate(around)]; inner = [(14.5 * math.cos(a), 9.6 * math.sin(a) ** 0.6 if 0 < k < n else 0) for k, a in enumerate(around)]
    with at(ry=30):
        with at(0, 0, -8): add([(x, y, 0) for x, y in outer + inner], [(k, n + 1 + k, n + 2 + k, k + 1) for k in range(n)], white, keep=True, glow=1); flat(inner[::-1], 0, 'metalDark')
        rows = [(1.0, 0), (0.86, 14.3), (0.5, 24.2), (0.15, 27.7)]; v = [(x * s, y * s ** 0.7, -8 - back) for s, back in rows for x, y in outer]
        shown(v, [(i * (n + 1) + k, i * (n + 1) + k + 1, (i + 1) * (n + 1) + k + 1, (i + 1) * (n + 1) + k) for i in range(len(rows) - 1) for k in range(n)], white, True)
        for x in (-23, 23): tower(x, 0, 8, (white, 1, (1.4, 0), (1.1, 25)), ('charcoal', 0, (1.1, 25), (1.1, 27.2), (2.1, 29), (2.1, 29.8), (1.0, 29.9)), (white, 1, (1.0, 29.9), (0.95, 33.2)), ('farDome', 0, (0.95, 33.2), (0, 42)))
        block(23.6, 6.6, 22.3, -2, 0, 70, white); tower(-2, 70, 10, ('greenDark', 0, (3.3, 6.6), (3.3, 7.8), (2.6, 9.2), (0.9, 10.2), (0, 12.6)), smooth=True)


# ---- the needle and the fort ---------------------------------------------------------------------------------------------

def minar():
    """It opens like a flower at its foot, gets thin fast and then hardly at all, and carries two rings and a small dome."""
    col = 'farMinar'; tower(0, 0, 8, (col, 0, (31, 0), (31, 4.5), (25, 4.5), (25, 8), (13, 8)), turn=22.5)
    tower(0, 0, 10, (col, 1, (13.3, 8), (9.4, 10.4), (7.6, 13.4), (8.6, 16.4), (11.0, 18.4), (5.4, 18.6)))
    tower(0, 0, 9, (col, 1, (5.4, 18.6), (4.5, 21.4), (3.9, 24.8), (3.2, 31), (2.8, 40), (2.6, 49), (3.7, 51.2), (3.7, 53.8), (2.25, 53.9), (2.25, 59.2), (2.6, 59.6), (2.6, 61.3), (1.5, 61.4), (1.4, 66.8)), ('metalDark', 0, (1.4, 66.8), (1.2, 68.4), (0, 70)), smooth=True)


def fort():
    """A long even wall that turns a corner towards the house, a little brick gate with two round towers, and a few flat roofs and trees that look over it. The great gate and the wall of pictures look the other way."""
    # The wall ends at x -233, before the true corner: so there is sky between it and the last tower of the mosque. Its first piece is the lowest, because the needle rises behind it and one has to see the flower at its foot down to the waist.
    brick = 'farFort'; line = ((-233, 50, 11), (-72, 204, 13.5), (1, 271, 13.5), (70, 207, 13), (100, 170, 0), (120, 150, 13), (190, 96, 11), (262, 52, 10), (274, 18, 0))          # from left to right: x, z and how high the wall to the next point is
    for (x, z, high), (x_, z_, _) in zip(line, line[1:]):
        if not high: continue
        # Its lamps stand at the foot of the two walls that meet at the corner. What they reach has to come over the last roofs, which hide 8 m.
        long = math.hypot(x_ - x, z_ - z); way = ((x_ - x) / long, 0, (z_ - z) / long); lit = 10 if 1 in (x, x_) else 0
        for a, b, glow in ((0, lit, 1), (lit, high, 0)):
            if b > a: panel((x, a, z), way, (0, 1, 0), long, b - a, brick, glow=glow)
    for x, z, r, h in ((-233, 50, 4.5, 12.5), (-72, 204, 4.5, 14), (1, 271, 8, 15), (70, 207, 5, 14.5), (190, 96, 5.5, 14), (262, 52, 4.5, 12)): tower(x, z, 9, (brick, 0, (r, 0), (r * 0.9, h)), smooth=True)
    block(28, 17, 14, 110, 0, 160, brick, ry=45, glow=1); [tower(110 + s * 11, 160 - s * 11, 9, (brick, 1, (6, 0), (5.4, 18.5)), smooth=True) for s in (-1, 1)]
    block(62, 20, 20, 23, 0, 23, 'farWall', ry=-45); block(42, 18.5, 40, 74, 0, 36, brick, ry=-45); block(30, 22, 12, -20, 0, -60, 'farTrim', ry=-45)
    # Three groups of trees, each of three uneven crowns: one even cap would be a green dome. None stands between x -90 and -130, where the needle is.
    for x, z, r, top, seg, turn in ((-164, 60, 7, 19.5, 6, 10), (-154, 62, 7, 17.5, 7, 35), (-145, 58, 5, 14.5, 6, 50), (-62, 80, 5, 16.5, 6, 20), (-54, 78, 8, 18.5, 7, 0), (-43, 82, 6, 20.5, 6, 40), (140, 30, 9, 19, 7, 15), (151, 32, 6, 16.5, 6, 0), (160, 28, 7, 18, 6, 30)):
        tower(x, z, seg, ('leafDark', 0, (0.7 * r, 0), (r, top - 1.1 * r), (0.8 * r, top - 0.4 * r), (0.3 * r, top - 0.1), (0, top)), turn=turn)


# ---- what the railway years and after have built -------------------------------------------------------------------------

def post_office():
    """Two brick fronts that meet at a corner, a thick clock tower over that corner, and the same low dome again on four slim towers."""
    brick = 'farBrick'
    def front(half, n, wide, back, top, gable):
        """A wall of two storeys from -half to half and up to top, its upper row of n arches, a flat gable over the middle and the wing behind it."""
        # The arches lie beside the wall between them and not on it. The wall goes on into the towers at its ends.
        step = 2 * half / n; end = half + 1.5; ends = [-end, *[-half + step * (k + a) for k in range(n) for a in (0.22, 0.78)], end]
        [panel((-end, y, 0), (1, 0, 0), (0, 1, 0), 2 * end, high, brick) for y, high in ((0, 6.2), (9, top - 9))]
        for k, (a, b) in enumerate(zip(ends, ends[1:])): panel((a, 6.2, 0), (1, 0, 0), (0, 1, 0), b - a, 2.8, 'metalDark' if k % 2 else brick, glow=0 if k % 2 else 1)
        flat([(-8, top), (8, top), (0, gable)], 0, brick, glow=1); block(wide, top, back, 0, 0, -back / 2, brick, front=False)
    with at(11.5, 0, 19, ry=11.5): front(32, 16, 70.4, 18, 11, 13.8)
    with at(-34.5, 0, 15.5, ry=-42):
        front(13, 7, 30, 16, 11.2, 14); root = 2 ** 0.5
        tower(0, -9, 4, (brick, 0, (6.2 * root, 11), (5.6 * root, 19.1), (5.8 * root, 19.3)), (brick, 1, (5.8 * root, 19.3), (5.6 * root, 22.8)), (brick, 0, (5.6 * root, 22.8), (6.0 * root, 23.2)), turn=45)
        tower(0, -9, 12, (brick, 0, (6.0, 23.2), (5.0, 23.5), (4.9, 24.7), (4.1, 26.2), (2.6, 27.2), (0.9, 27.7), (0.8, 29), (0, 29.4)), smooth=True)
    for x, z in ((-46, 5), (-23, 25), (46, 12), (40, -10)): tower(x, z, 8, (brick, 0, (3.1, 0), (3.0, 10.8), (3.4, 11.3), (2.8, 11.7)), (brick, 1, (2.8, 11.7), (2.8, 16.2)), (brick, 0, (2.8, 16.2), (3.3, 16.7), (3.1, 17.5), (2.5, 17.5), (2.1, 18.3), (1.0, 18.8), (0.6, 19.0), (0, 19.8)), turn=22.5)


def wapda():
    """A white block striped with windows on a wide low one. What makes it is the roof: a thin plate whose sides bend in and whose corners swing up and out."""
    white, glass = 'farCream', 'metalDark'
    # In truth it is turned by 8 degrees. Then the far corner of the roof shows beside the near one, lower and with a notch between them, and from so far that looks like a broken roof.
    with at(ry=2):
        block(78, 8, 78, 0, 0, 0, 'farWall'); block(78, 2.4, 78, 0, 8, 0, white)
        for k in range(6):
            block(66, 1.2, 66, 0, 10.4 + k * 3.52, 0, glass)
            if k < 5: block(66, 2.32, 66, 0, 11.6 + k * 3.52, 0, white, glow=1)
        # The edge of the roof, side by side round the four: u goes along a side, far says how near the corner one is.
        edge = []
        for side in range(4):
            c, s = math.cos(math.pi / 2 * side), math.sin(math.pi / 2 * side)
            for k in range(6): u = 1 - k / 3; far = u * u; x, z = 39.5 * u, 35 + 4.5 * far; edge.append((x * c - z * s, 28.9 + 2.4 * far, x * s + z * c))
        m = len(edge); under = [(x * k, 29, z * k) for x, _, z in edge for k in (32 / max(abs(x), abs(z)),)]; over = [(x, y + 1.1, z) for x, y, z in edge]; inner = [(x * 0.55, 30.6, z * 0.55) for x, _, z in edge]
        for low, high, col, glow in ((under, edge, 'farRoof', 0), (edge, over, white, 1), (over, inner, 'farWall', 0)): shown(low + high, [f for k in range(m) for a, b, c, d in ((k, m + k, m + (k + 1) % m, (k + 1) % m),) for f in ((a, b, c), (a, c, d))], col, glow=glow)
        tower(0, 0, 14, (white, 0, (20, 30), (20, 33.6)), (glass, 0, (20, 33.6), (20, 34.8)), (white, 0, (20, 34.8), (24.5, 34.9), (24.2, 36), (9.2, 37.6)), ('farTrim', 0, (9.2, 37.6), (8.2, 39.4), (5.6, 40.9), (2.4, 41.6), (0, 41.7)), smooth=True)


def station():
    """Long and low like a fort, two slim clock towers close together over its middle, and thick round towers with flat tops towards its ends."""
    brick, slate = 'farBrick', 'farWall'
    with at(ry=17):
        for w, h, d, x, z in ((174, 12, 6, 0, -20), (62, 8.7, 22, -2, 11), (40, 7.5, 13, 0, 26.5), (63, 8, 36, 107.5, 22), (58, 8, 60, -112, 24)): block(w, h, d, x, 0, z)
        block(20, 13.8, 16, 0, 0, -12, glow=1)
        for s in (-1, 1):
            # The clock fills one of the eight sides, the one that looks to the front.
            tower(s * 6.9, 0, 8, (brick, 0, (2.2, 0), (2.2, 16), (2.6, 17)), (brick, 1, (2.6, 17), (2.6, 17.9)), (brick, 1, (2.6, 19.8), (2.6, 20.7), (2.95, 20.9)), (slate, 0, (2.95, 20.9), (0.25, 25), (0, 27.6)), turn=22.5); wide = 2.6 * math.sin(math.pi / 8); deep = 2.6 * math.cos(math.pi / 8)
            with at(s * 6.9, 17.9, 0): panel((-wide, 0, deep), (1, 0, 0), (0, 1, 0), 2 * wide, 1.9, 'white', glow=2); shown([(e * a, y, b) for y in (0, 1.9) for a, b in ((wide, deep), (deep, wide), (deep, -wide)) for e in (-1, 1)], [(1, 3, 9, 7), (3, 5, 11, 9), (2, 0, 6, 8), (4, 2, 8, 10)], brick, glow=1)
            tower(s * 21.7, 33, 8, (brick, 0, (1.45, 0), (1.45, 8.8), (1.65, 9.4), (1.65, 12.0), (1.95, 12.2)), (slate, 0, (1.95, 12.2), (0.15, 14.7), (0, 15.7)), turn=22.5)
            tower(s * 6.9, -20, 6, (brick, 0, (1.3, 12), (1.3, 17.8), (1.5, 18)), ('rust', 0, (1.5, 18), (0, 22)))
            tower(s * 88, 14, 10, (brick, 0, (3.8, 0), (3.7, 14), (4.1, 14.8), (4.1, 17)), smooth=True); tower(s * 79, 14, 9, (brick, 0, (2.3, 0), (2.25, 16.5), (2.5, 17.3), (2.5, 19.5)), smooth=True)


# ---- all of them ---------------------------------------------------------------------------------------------------------

def build():
    mark('eye', *EYE, smaller=SMALLER)          # the page moves them along with the camera from here (city.js)
    for name, draw in (('knownBadshahi', badshahi), ('knownMinar', minar), ('knownFort', fort), ('knownWazirKhan', wazir_khan), ('knownDataDarbar', data_darbar), ('knownGpo', post_office), ('acrossWapda', wapda), ('knownStation', station)):
        with known(name), part(name, moves=False), numbered(FLOODLIT), weight(FAR_OFF): draw()
