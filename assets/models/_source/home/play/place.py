# ABOUTME: Where everything stands that only a player of the cat sees: the street before the house, the yard behind it, the neighbours, the roofs, the far city, and the seat of every single thing. In metres.
# ABOUTME: Every script of this folder asks here and nowhere else, so that nothing stands in something else and no wall is lower than it has to be. The house itself is measured in plan.py.
import math
from kit import *
from plan import *

# ---- how sharp the light is ----------------------------------------------------------------------------------------------
# weight() multiplies the dots of light to the metre. A thing one stands beside gets all of them, walls and floors as many as those of the rooms (things.shell), what is higher than anybody gets fewer, the roofs one looks at over a wall as many as
# a shadow needs, and what is further away gets none of its own. How many dots to the metre that comes to, tools/build-play.sh lay says; the last list of this file says how much of that each script may use.
THING, WALL, HIGH, ACROSS, FAR_OFF = 1.0, 0.62, 0.4, 0.08, 0

# ---- what she can do -----------------------------------------------------------------------------------------------------
# From leap.js and roam.js, rounded up to what really happens: she gets hold of an edge 2.45 m higher than her feet, jumps 2.95 m far, steps 0.26 m high, and slips through a gap of 0.17 m. Everything that has to hold her is measured against these.

# ---- the street ----------------------------------------------------------------------------------------------------------
# From the house (z FACE) to the fronts across the road. The road, its kerb and the pavement before the house are the page's own.
WEST, EAST = -18.5, 23.5                    # the iron gate, the house across the other end
ROAD, PAVED, GROUND = -0.10, -0.002, 0.0    # how high they lie
KERB, LIP = 2.3, 10.50                      # the asphalt goes from here to here
DRAIN, DEEP_DRAIN = (10.58, 10.88), -0.22   # the open drain and its bottom: low enough for water, high enough for her to step out
APRON, FRONTS, BACKS = 10.96, 12.3, 21.3    # the strip before the houses, their faces, and how deep they are
# The six houses across the road: from, to, height to the very top. The third is low, so that one sees over it from the roof.
PLOTS = {'A': (-18.5, -12.1, 10.4), 'B': (-12.1, -4.9, 9.9), 'C': (-4.9, 1.5, 7.5), 'D': (1.5, 9.3, 10.4), 'E': (9.3, 16.1, 9.9), 'F': (16.1, 23.5, 10.4)}
# Slabs over the drain before their doors: from, to.
SLABS = ((-17.9, -15.3), (-14.9, -13.1), (-10.4, -7.6), (-6.7, -5.8), (-4.1, -0.5), (0.4, 1.4), (7.5, 8.9), (11.7, 13.7), (17.5, 19.0))
# The room of the store, and how it opens to the street: from, to, how high.
STORE, STORE_DOOR = {'at': (-2.3, 0.16, 12.5), 'wide': 4.8, 'deep': 3.8, 'high': 2.88}, (-4.1, -0.5, 2.45)
# Between these two heights whatever stands out from a front could be hooked from the ground. Nothing there may look like a place to lie: flat on the wall, behind its face, or a slope steeper than 60 degrees.
BARE = (1.9, 3.6)

# ---- the yard behind the house, and the side yard behind the green gate ----------------------------------------------------
BACKWALL = -(REAR + 0.2)                    # the outer face of the house's back wall, -9.4
YARD_X, YARD_Z = (-1.6, 14.4), (BACKWALL, -17.06)          # its floor
YARD_WALL = (-17.06, -17.30, 1.75)          # the wall at its far end: face, back, height with its stone
TREE, TREE_SOIL = (3.10, 4.90, -11.30, -13.10), -0.022             # the open square of earth round the mango tree: x from, to, z from, to; how deep its earth lies
BUSH = (13.917, 14.783, -1.467, -2.333)                             # the same round the page's bush behind the green gate
KITCHEN_BED = (1.60, 4.40, -16.46, YARD_WALL[0], 0.05)             # the bed at the foot of the far wall, and how high its earth lies
SIDE_X, SIDE_Z = (EDGE, 19.73), (-0.62, -8.98)             # the side yard's floor
SIDE_WALL = 2.35                            # how high its two walls are with their stone
ARCH = (13.40, 14.40, -8.98, -9.22, 2.75, 0.80, 1.98)      # the wall between the two yards: x from, to, z from, to, how high; how wide and how high its arch is
# The low wing behind the left half of the house, a roof of its own that she can walk on: x from, to, z from, to, floor, top of the wall towards the yard. With a tall neighbour in its place the first thing one saw would be bare brick.
WING = (-TOWER, -1.6, -14.2, BACKWALL, 3.0, 3.35)

# ---- the neighbours ------------------------------------------------------------------------------------------------------
# x from, to, z from, to, the very top, the floor of their roofs. Bare brick with nothing on it: she stands at most at 7.27 beside the left ones (the wall of the stairs' landing) and at 3.35 before those behind. escapes.mjs says how much is missing at each.
# Those behind are lower than the house, or their walls would hide the horizon from its roof: a camera up there stands at 7.1 to 7.5.
NEIGHBOURS = {
    'left': (WEST, -EDGE - 0.02, BACKWALL, -0.24, 10.3, 9.1), 'leftBehind': (WEST, -TOWER, -17.4, BACKWALL, 10.3, 9.1),
    'behindWing': (-TOWER, -1.6, -27.0, -14.2, 6.3, 5.2), 'behindOne': (-1.6, 5.2, -30.0, -17.42, 6.3, 5.2), 'behindTwo': (5.2, 14.4, -30.0, -17.48, 6.3, 5.2),
    'right': (19.99, EAST, -9.24, -0.24, 9.9, 8.8), 'rightBehind': (14.4, EAST, -17.42, -9.24, 9.9, 8.8), 'end': (EAST, 33.0, -0.24, FRONTS, 9.9, 8.8)}
# The page's garden walls keep their place. The neighbours' faces stand on them at z -0.24, so that their stone is no ledge.
GARDEN_WALL = 1.98

# ---- the iron gate at the left end, and what lies behind it ---------------------------------------------------------------
GATE = {'x': WEST, 'piers': (2.05, 11.20), 'pier': 0.45, 'pier high': 3.5, 'low': 2.9, 'high': 3.9, 'bars': 0.13, 'wall': 3.3}          # bars so far apart from middle to middle, 22 mm thick
BEHIND_GATE = {'main road': (-50.0, -40.0), 'north': ((-23.2, WEST, 5.9), (-32.6, -23.2, 9.4), (-40.0, -32.6, 7.4)), 'south': ((-23.1, WEST, 5.2), (-32.0, -23.1, 6.3), (-40.0, -32.0, 6.3)), 'lamps': ((-40.8, 7.0, 6.6), (-49.2, 7.0, -7.0))}

# ---- the far city --------------------------------------------------------------------------------------------------------
# Straight back (-z) is this bearing, so +x is 45, the street's side 135, -x 225. It is the way from which one sees the most from the left roof, where the game begins.
NORTHWEST = 315
# Every known place: its bearing, how far it is, how high it stands, in metres. This house does not exist: the city is seen from a made-up place somewhere near its centre, and the numbers are rounded, so that nobody looks for the house on a map.
KNOWN = {'knownBadshahi': (318, 2500, 53.75), 'knownMinar': (325, 2750, 70), 'knownFort': (328, 2000, 17), 'knownWazirKhan': (345, 1250, 32.6), 'knownDataDarbar': (290, 2250, 42), 'knownGpo': (240, 1500, 29), 'acrossWapda': (185, 1500, 44.6), 'knownStation': (55, 1250, 27.6)}
# They are drawn this many times smaller and nearer, shrunk towards the place of an eye on the roof and not towards the ground, so that each stands as high in the picture as the true one. The page moves them with the camera (city.js), or they would slide past like toys.
SMALLER, EYE = 4, (0.0, 7.8, -5.0)


def known(name):
    """The frame to draw a known place in: in its true metres, standing on 0, its front to the house. Inside, x runs to the right as one sees it."""
    bearing, far, _ = KNOWN[name]; a = math.radians(bearing - NORTHWEST); x, z = EYE[0] + far * math.sin(a), EYE[2] - far * math.cos(a); k = 1 / SMALLER
    return at(EYE[0] + (x - EYE[0]) * k, EYE[1] - EYE[1] * k, EYE[2] + (z - EYE[2]) * k, ry=-(bearing - NORTHWEST), s=k)


# ---- the seat of every thing ---------------------------------------------------------------------------------------------
# x, y, z, turn. A thing is drawn round its own foot at 0, 0, 0 and looks to +z, or to +x if it drives; the turn is what brings it round: 180 looks to -z, 90 to +x, -90 to -x. The numbers behind are the room it may take: along x, along z, up.
SEATS = {
    # the street
    'rickshaw': (-13.90, ROAD, 3.25, 0, 3.10, 1.36, 1.87), 'motorbike': (-9.00, GROUND, 11.55, 180, 1.96, 0.74, 1.06), 'fruitCart': (12.70, ROAD, 8.61, 0, 2.30, 1.06, 1.05),
    'teaStall': (5.90, GROUND, 11.55, 180, 2.0, 0.55, 1.25), 'benchLong': (5.90, ROAD, 9.55, 0, 1.50, 0.30, 0.43), 'benchShort': (4.35, ROAD, 9.25, 90, 1.10, 0.30, 0.43), 'stallGas': (4.62, GROUND, 11.73, 0, 0.32, 0.32, 0.62),
    'crateOne': (-4.37, GROUND, 11.775, 4, 0.50, 0.35, 0.30), 'crateTwo': (-4.37, GROUND, 11.325, -5, 0.50, 0.35, 0.30), 'drum': (23.08, ROAD, 10.12, 0, 0.58, 0.58, 0.88), 'tyres': (22.91, ROAD, 5.31, 0, 0.64, 0.64, 0.40),
    'football': (1.90, ROAD, 7.20, 0, 0.22, 0.22, 0.22),
    # in the house: the bell and the clay lamp on the stone ring round the courtyard's tree, and two light switches, on the tiles beside the stove and over the tool chest; the last number is how far up their pipe goes
    'bell': (-1.014, 0.43, -2.752, 0, 0.21, 0.21, 0.14), 'clayLamp': (-1.262, 0.43, -2.712, 0, 0.10, 0.11, 0.07), 'switchKitchen': (-4.92, 1.18, -3.794, 0, 0.13, 0.17, 0.42), 'switchGarage': (-8.40, 1.17, -2.66, -90, 0.13, 0.17, 1.71),
    # the yard: along the back wall of the house, from the left
    'sandals': (1.41, GROUND, -9.76, 0, 0.34, 0.40, 0.08), 'tinOne': (1.95, GROUND, -9.75, 4, 0.23, 0.23, 0.70), 'tinTwo': (2.86, GROUND, -9.77, -7, 0.23, 0.23, 0.70), 'tinThree': (3.92, GROUND, -9.74, 11, 0.23, 0.23, 0.85),          # so far apart that each can fall over without its plant going through the next
    'airConditioner': (5.55, 0.52, -9.60, 180, 0.80, 0.30, 0.56), 'gully': (7.60, GROUND, -9.72, 0, 0.32, 0.32, 0.03), 'socket': (8.36, 1.25, BACKWALL, 180, 0.12, 0.06, 0.12), 'washingMachine': (8.86, GROUND, -9.76, 180, 0.74, 0.46, 0.92),
    'tap': (9.85, 0.66, BACKWALL, 180, 0.10, 0.22, 0.12), 'tub': (9.85, GROUND, -9.84, 0, 0.62, 0.62, 0.30), 'ladder': (12.02, GROUND, BACKWALL, 180, 0.52, 0.50, 4.2),
    # along the left side: the wing's wall, then the neighbour's
    'plankDoor': (WING[1], GROUND, -11.70, 90, 0.96, 0.10, 2.05), 'chair': (-1.12, GROUND, -12.92, 82, 0.54, 0.54, 0.82), 'broom': (-1.44, GROUND, -13.50, 0, 0.20, 0.20, 1.10), 'pump': (-0.85, 0.07, -15.00, 0, 0.30, 1.40, 1.28), 'pumpSlab': (-0.85, GROUND, -14.85, 0, 1.30, 1.60, 0.11), 'bucket': (-0.85, 0.07, -14.56, 0, 0.32, 0.32, 0.28),
    # along its far wall, from the left
    'oldBricks': (-1.00, GROUND, -16.73, 3, 1.00, 0.60, 0.42), 'bicycle': (6.10, GROUND, -16.76, 0, 1.93, 0.60, 1.05), 'blueDrum': (7.76, GROUND, -16.72, 0, 0.58, 0.58, 0.93), 'gasBottle': (8.42, GROUND, -16.82, 0, 0.32, 0.32, 0.62),
    'flowerPots': (11.40, GROUND, -16.78, 0, 2.10, 0.40, 1.00), 'reedBlind': (14.14, GROUND, -16.82, 0, 0.30, 0.30, 2.05),
    # in the middle, and at the right side
    'mango': (4.10, GROUND, -12.30, 0, 0.62, 0.62, 6.55), 'charpai': (6.62, GROUND, -13.62, 8, 1.94, 0.94, 0.52), 'stool': (6.45, GROUND, -14.78, 0, 0.42, 0.42, 0.42), 'yardBulb': (6.15, 2.15, -12.90, 0, 0.26, 0.26, 0.20),
    'blindDoor': (YARD_X[1], GROUND, -13.30, -90, 1.30, 0.45, 2.30), 'wicket': (YARD_X[1], GROUND, -11.40, -90, 0.30, 0.01, 0.75), 'ball': (12.80, GROUND, -11.40, 0, 0.075, 0.075, 0.075),
    # the side yard
    'gasMeter': (EDGE, 1.02, -2.90, 90, 0.26, 0.20, 0.41), 'powerMeter': (EDGE, 1.06, -3.22, 90, 0.22, 0.17, 0.34), 'potAtMeters': (13.70, GROUND, -3.05, 0, 0.34, 0.34, 0.70), 'thara': (13.64, GROUND, -5.40, 90, 2.40, 0.48, 0.42), 'sidePipe': (EDGE, GROUND, -7.42, 90, 0.18, 0.28, 3.25),
    'bed': (19.45, GROUND, -6.00, 0, 0.56, 5.20, 0.32), 'crateThree': (15.05, GROUND, -8.70, 0, 0.50, 0.35, 0.29), 'crateFour': (15.07, 0.29, -8.71, 6, 0.50, 0.35, 0.29), 'crateFive': (15.64, GROUND, -8.68, -9, 0.50, 0.35, 0.29), 'lid': (16.40, GROUND, -3.70, 0, 0.78, 0.78, 0.01),
    # the roofs
    'loft': (5.20, TOP, -6.20, 180, 1.60, 0.80, 1.26), 'dish': (5.20, TOP, -7.55, 0, 0.30, 0.30, 0.05), 'grainTin': (5.62, TOP + 1.20, -6.48, 0, 0.09, 0.09, 0.13), 'saucer': (-7.35, TOP, -7.05, 0, 0.22, 0.22, 0.03), 'roofTap': (6.75, TOP, -9.02, 0, 0.24, 0.24, 0.45), 'pan': (6.75, TOP, -8.80, 0, 0.34, 0.34, 0.09),
    'roofCharpai': (-1.50, TOP, -8.20, 0, 1.94, 0.94, 0.52), 'mat': (-11.40, STOREY, -6.40, 12, 1.90, 1.20, 0.24),
    'heater': (-2.75, WING[4], -9.76, 180, 0.46, 0.46, 1.25), 'sack': (-2.80, WING[4], -10.52, -8, 0.78, 0.52, 0.06), 'cooler': (-6.60, WING[4], -9.90, 180, 0.76, 0.76, 0.92), 'roofLight': (-5.70, WING[4], -12.20, 0, 1.10, 0.90, 0.14), 'wingLantern': (-5.50, 4.70, BACKWALL, 180, 0.15, 0.40, 0.40)}
# Pots with plants on the roofs: x, y, z, how high the plant is, seed.
ROOF_POTS = ((1.35, TOP, -8.88, 0.7, 51), (2.05, TOP, -8.88, 0.9, 52), (3.35, TOP, -8.88, 0.6, 53), (4.00, TOP, -8.60, 0.8, 54), (-7.40, TOP, -0.60, 0.7, 55), (-12.80, STOREY, -8.60, 0.9, 31), (-10.20, STOREY, -8.70, 0.7, 32), (10.30, STOREY, -8.65, 0.95, 41), (11.36, STOREY, -8.65, 0.6, 42), (12.68, STOREY, -8.65, 0.85, 43))
LADDER_GAP = (11.62, 12.42)                 # so wide the wall of the right terrace is open where the yard's ladder arrives
STAIRS_ARRIVE = (8.02, 8.98)                # so deep, on both towers, the battlement beside the terrace is open where the stairs come up to the roof
CLAY_POTS = (3.40, 6.90, 11.00, 12.60)      # four of them stand on the yard's far wall, waiting for a paw
# Where the flock is at home: before the loft, and where it goes when somebody chases it from there. birds.js has the same two.
FLOCK = ((5.20, TOP, -7.75, 1.0), (-6.75, TOP, -6.70, 1.0))


def seat(name):
    """The frame of a thing: draw it round its own foot."""
    x, y, z, turn, *_ = SEATS[name]; return at(x, y, z, ry=turn)


def front(letter):
    """The frame of a house across the road: its middle at 0, its face at z 0, and it looks to the street. Its right as one stands before it is +x inside this frame and -x in the world, so words and photos come out the right way round."""
    x0, x1, _ = PLOTS[letter]; return at((x0 + x1) / 2, GROUND, FRONTS, ry=180)


def inside(letter, x):
    """Where a place of the world lies along such a front."""
    x0, x1, _ = PLOTS[letter]; return (x0 + x1) / 2 - x


# ---- what each script may use --------------------------------------------------------------------------------------------
# Triangles, and square metres of light at full weight (area times weight, squared weight). Together they have to stay under what one sheet holds.
MAY_USE = {
    'groundwork': (22500, 310), 'closings': (17500, 185), 'backwall': (15500, 52), 'rooftop': (20500, 55), 'yard_walls': (11000, 45), 'yard_rest': (14000, 30), 'yard_work': (18300, 28), 'pump': (4500, 6), 'mango': (8500, 0),
    'front_a': (13500, 27), 'front_b': (10500, 28), 'front_c': (7500, 20), 'front_d': (14000, 38), 'front_e': (10500, 34), 'front_f': (11000, 30), 'store': (34300, 62), 'teastall': (8200, 12), 'fruitcart': (14500, 12), 'rickshaw': (10500, 24), 'twowheelers': (14600, 12),
    'indoors': (3000, 1.5), 'cabling': (7500, 6), 'faraway': (15200, 80), 'known_places': (4500, 0)}
