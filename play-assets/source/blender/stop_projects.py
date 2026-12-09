# ABOUTME: The Projects stop of /play: a workshop under a saw-tooth roof, its shutter half up on a lit interior.
# ABOUTME: A gantry crane holds a crate outside, a flue and a dust collector stand at the back: things get made here.
#
# Space: x to the right, y up, z towards the road, metres, seen from the road looking at the shutter.
# The one accent colour is safety orange.

from stop_kit import BELOW, FLOOR, WINDOW_LIGHT, Stop, flat, on_wall, walls, window

SHED = {"x0": -8.0, "x1": 6.0, "z0": -7.0, "z1": 0.0, "eaves": 5.0}
TEETH = 4
TOOTH_RISE = 1.9
# What the yard is laid round, one number each for the building and its ground: the drive is centred on the
# shutter, and the crane and the dust collector each stand on a slab of their own.
SHUTTER_X = -4.2
GANTRY = (9.4, 3.0)
DUST_COLLECTOR = (3.0, -8.8)


def build():
    stop = Stop("projects")
    stop.colour("wall", "#7f9d70")
    stop.colour("brick", "#7d4b3b")
    stop.colour("stone", "#aaa8a2")
    stop.colour("trim", "#e9ebea")
    stop.colour("roof", "#4a525c")
    stop.colour("metal", "#25272d")
    stop.colour("steel", "#6d747c")
    stop.colour("orange", "#ee7a18")
    stop.colour("wood", "#8a6338")
    stop.colour("card", "#b58c58")
    # Ground costs a draw call a colour, so there are four: cast concrete, crushed stone, the soil of a bed, and the
    # dark of saw-cut joints and oil.
    stop.colour("concrete", "#b8b4aa")
    stop.colour("gravel", "#8d877d")
    stop.colour("soil", "#4d3c2c")
    stop.colour("grime", "#625f5a")
    stop.colour("shrub", "#5a9663")
    stop.colour("shrub_olive", "#72a15b")
    stop.colour("glow_window", WINDOW_LIGHT[0], glow=WINDOW_LIGHT[1])
    stop.colour("glow_inside", "#ffb469", glow=1.15)

    shed(stop)
    store(stop)
    shutter(stop, SHUTTER_X)
    gantry(stop, *GANTRY)
    flue(stop, -6.6, -7.4)
    dust_collector(stop, *DUST_COLLECTOR)
    pallets(stop, -9.4, 2.6)
    grounds(stop)
    return stop


def shed(stop):
    x0, x1, z0, z1, eaves = (SHED[key] for key in ("x0", "x1", "z0", "z1", "eaves"))
    walls(stop, x0, x1, z0, z1, eaves, plinth="stone", base="brick", band="steel")
    # The saw-tooth roof: each tooth has an upright glazed face that lets the north light in, and a long slope.
    width = (x1 - x0) / TEETH
    for tooth in range(TEETH):
        left = x0 + tooth * width
        stop.prism("roof", [(left, eaves), (left + width, eaves), (left, eaves + TOOTH_RISE)], z0, z1)
        stop.box("glow_window", (left - 0.02, eaves + TOOTH_RISE * 0.52, (z0 + z1) / 2), (0.05, TOOTH_RISE * 0.7, z1 - z0 - 0.8))
        for z in (z0 + 0.4, (z0 + z1) / 2, z1 - 0.4):
            stop.box("metal", (left - 0.05, eaves + TOOTH_RISE * 0.52, z), (0.05, TOOTH_RISE * 0.7, 0.07))
        stop.box("steel", (left - 0.03, eaves + TOOTH_RISE + 0.04, (z0 + z1) / 2), (0.16, 0.08, z1 - z0 + 0.3))
    # Upright ribs make the walls read as sheet steel.
    for wall, start, end in ((("front", z1), x0, x1), (("back", z0), x0, x1), (("left", x0), z0, z1), (("right", x1), z0, z1)):
        count = int((end - start) / 1.4)
        for index in range(1, count):
            stop.box("steel", on_wall(wall, start + (end - start) * index / count, FLOOR + 0.98 + (eaves - FLOOR - 1.0) / 2, 0.02), flat(wall, 0.06, eaves - FLOOR - 1.0, 0.04))
    front, right, back = ("front", z1), ("right", x1), ("back", z0)
    # A door for people, with a lamp over it, and two windows.
    stop.box("metal", on_wall(front, 1.2, FLOOR + 1.15, 0.05), (1.2, 2.3, 0.06))
    stop.box("orange", on_wall(front, 1.2, FLOOR + 1.1, 0.09), (1.0, 2.1, 0.04))
    stop.box("glow_window", on_wall(front, 1.2, FLOOR + 1.55, 0.12), (0.5, 0.6, 0.02))
    stop.box("glow_window", on_wall(front, 1.2, FLOOR + 2.65, 0.14), (0.34, 0.12, 0.16))
    window(stop, front, 3.9, FLOOR + 1.2, 1.6, 1.4, lintel="steel")
    window(stop, right, -2.2, FLOOR + 1.2, 1.6, 1.4, lintel="steel")
    window(stop, right, -5.0, FLOOR + 1.2, 1.6, 1.4, lintel="steel")
    for along in (-5.5, -1.5):
        window(stop, back, along, FLOOR + 2.4, 1.8, 1.0, lintel="steel")
    stop.box("metal", on_wall(back, 4.2, FLOOR + 1.15, 0.05), (1.2, 2.3, 0.06))


def shutter(stop, x):
    """The big door: its shutter is rolled half way up, and under it the lit workshop shows its benches."""
    z1 = SHED["z1"]
    front = ("front", z1)
    width, height = 4.6, 4.0
    stop.box("orange", on_wall(front, x, FLOOR + height / 2, 0.04), (width + 0.4, height + 0.2, 0.08))
    stop.box("glow_inside", on_wall(front, x, FLOOR + 1.1, 0.09), (width, 2.2, 0.02))
    # What can be seen inside, as dark shapes against the light: a bench with a vice, shelves, a hanging lamp.
    stop.box("metal", on_wall(front, x - 1.1, FLOOR + 0.95, 0.11), (1.9, 0.1, 0.02))
    for leg in (-1.9, -0.3):
        stop.box("metal", on_wall(front, x + leg, FLOOR + 0.45, 0.11), (0.1, 0.9, 0.02))
    stop.box("metal", on_wall(front, x - 0.6, FLOOR + 1.16, 0.11), (0.3, 0.32, 0.02))
    for up in (0.7, 1.3, 1.9):
        stop.box("metal", on_wall(front, x + 1.5, FLOOR + up, 0.11), (1.3, 0.07, 0.02))
    stop.box("metal", on_wall(front, x + 1.5, FLOOR + 1.1, 0.11), (0.07, 2.2, 0.02))
    stop.box("metal", on_wall(front, x + 1.8, FLOOR + 1.52, 0.11), (0.4, 0.36, 0.02))
    stop.box("metal", on_wall(front, x + 1.2, FLOOR + 0.9, 0.11), (0.5, 0.3, 0.02))
    # The rolled part of the shutter, slat by slat, and its box at the top.
    stop.box("steel", on_wall(front, x, FLOOR + 3.1, 0.1), (width, 1.8, 0.06))
    for index in range(7):
        stop.box("metal", on_wall(front, x, FLOOR + 2.3 + index * 0.26, 0.135), (width, 0.03, 0.02))
    stop.box("steel", on_wall(front, x, FLOOR + height + 0.25, 0.2), (width + 0.3, 0.5, 0.4))
    # A ramp of paving up to the sill.
    stop.box("stone", (x, (FLOOR + BELOW) / 2, z1 + 0.5), (width, FLOOR - BELOW, 1.0), pitch=0.0)


def store(stop):
    """A lean-to store on the side, with gas bottles chained against it."""
    x0, x1, z0, z1, low, high = -11.0, -8.0, -6.0, -1.6, 2.6, 3.2
    stop.box("wall", ((x0 + x1) / 2, (low + BELOW) / 2, (z0 + z1) / 2), (x1 - x0, low - BELOW, z1 - z0), solid=True)
    stop.prism("wall", [(x0, low), (x1, low), (x1, high)], z0, z1)
    stop.box("roof", ((x0 + x1) / 2, (low + high) / 2 + 0.1, (z0 + z1) / 2), (x1 - x0 + 0.5, 0.1, z1 - z0 + 0.4), roll=0.197)
    stop.box("metal", ((x0 + x1) / 2, 1.15, z1 + 0.03), (1.6, 2.1, 0.06))
    for index, colour in enumerate(("orange", "steel", "orange")):
        x = x0 + 0.5 + index * 0.5
        stop.frustum(colour, (x, BELOW, z0 - 0.35), (x, 1.3, z0 - 0.35), 0.16, sides=8)
        stop.frustum("metal", (x, 1.3, z0 - 0.35), (x, 1.5, z0 - 0.35), 0.06, sides=6)
    stop.beam("metal", (x0 + 0.2, 1.0, z0 - 0.55), (x0 + 1.8, 1.0, z0 - 0.55), 0.03)
    stop.solid((x0 + 1.0, 0.75, z0 - 0.35), (1.6, 1.5, 0.5))


def gantry(stop, x, z):
    """A jib crane: one heavy steel column on a concrete foot, an orange boom reaching out over the yard with a
    brace under it, a trolley, a chain, and an engine block hanging from the hook."""
    post, top, reach = x - 2.2, 5.2, 4.6
    stop.box("stone", (post, (0.5 + BELOW) / 2, z), (1.3, 0.5 - BELOW, 1.3))
    stop.box("steel", (post, 0.5 + (top - 0.5) / 2, z), (0.5, top - 0.5, 0.5))
    stop.solid((post, top / 2, z), (1.3, top, 1.3))
    stop.box("orange", (post + reach / 2 - 0.3, top + 0.22, z), (reach + 0.6, 0.44, 0.36))
    stop.beam("steel", (post + 0.2, top - 2.0, z), (post + reach * 0.62, top + 0.02, z), 0.2)
    stop.box("metal", (post - 0.55, top + 0.22, z), (0.5, 0.6, 0.5))
    hook = post + reach - 0.6
    stop.box("metal", (hook, top - 0.08, z), (0.6, 0.24, 0.5))
    stop.beam("metal", (hook, top - 0.2, z), (hook, 2.9, z), 0.09)
    stop.box("metal", (hook, 2.74, z), (0.34, 0.32, 0.2))
    stop.box("orange", (hook, 2.5, z), (0.16, 0.2, 0.12))
    # The engine: a steel block, an orange cover on top, a round housing at one end.
    stop.box("steel", (hook, 1.9, z), (1.2, 0.8, 0.8), yaw=0.2)
    stop.box("orange", (hook, 2.34, z), (1.0, 0.14, 0.6), yaw=0.2)
    stop.frustum("metal", (hook + 0.55, 1.85, z - 0.12), (hook + 0.8, 1.85, z - 0.17), 0.36, sides=8)
    # A pallet below, waiting for it.
    stop.box("wood", (hook, (0.14 + BELOW) / 2, z + 0.1), (1.5, 0.14 - BELOW, 1.2))


def flue(stop, x, z):
    """A tall flue from the forge, with a rain cap."""
    stop.frustum("steel", (x, BELOW, z), (x, 9.2, z), 0.26, sides=10)
    for up in (3.0, 6.0):
        stop.frustum("metal", (x, up, z), (x, up + 0.12, z), 0.31, sides=10)
    stop.frustum("metal", (x, 9.2, z), (x, 9.3, z), 0.3, sides=10)
    stop.frustum("metal", (x, 9.5, z), (x, 9.75, z), 0.42, 0.06, sides=10)
    for dx in (-0.2, 0.2):
        stop.beam("metal", (x + dx, 9.3, z), (x + dx, 9.5, z), 0.03)
    stop.beam("steel", (x, 4.6, z), (x, 4.6, SHED["z0"]), 0.06)
    stop.solid((x, 2.0, z), (0.6, 4.0, 0.6))


def dust_collector(stop, x, z):
    """The dust collector: a drum over a cone on three legs, with a duct in through the back wall."""
    stop.frustum("steel", (x, 2.5, z), (x, 4.3, z), 0.8, sides=12)
    stop.frustum("steel", (x, 1.1, z), (x, 2.5, z), 0.18, 0.8, sides=12)
    stop.frustum("metal", (x, 4.3, z), (x, 4.5, z), 0.8, 0.3, sides=12)
    stop.frustum("orange", (x, 0.3, z), (x, 1.1, z), 0.32, sides=10)
    for dx, dz in ((-0.7, -0.5), (0.7, -0.5), (0.0, 0.8)):
        stop.beam("metal", (x + dx, BELOW, z + dz), (x + dx * 0.9, 3.0, z + dz * 0.9), 0.08)
    stop.beam("steel", (x, 4.0, z + 0.6), (x, 4.0, SHED["z0"]), 0.34)
    stop.solid((x, 2.2, z), (1.7, 4.4, 1.7))


def pallets(stop, x, z):
    """Timber waiting by the door: a stack of pallets with planks leaning on it."""
    for index in range(4):
        stop.box("wood", (x, 0.08 + index * 0.17, z), (1.2, 0.13, 1.0), yaw=0.05 * index)
    stop.box("wood", (x - 0.2, 1.05, z - 0.62), (0.16, 2.2, 0.05), roll=0.0, pitch=-0.28)
    stop.box("wood", (x + 0.2, 1.0, z - 0.62), (0.16, 2.1, 0.05), pitch=-0.3)
    stop.solid((x, 0.4, z), (1.3, 0.8, 1.1))


def grounds(stop):
    """The yard of a working shop: a cast concrete drive from the road to the shutter, crushed stone either side where
    stock is kept and trucks turn to the crane, a slab under the crane, a bed under the office window and a service
    path round the back. Lawn and long grass come up to the stone; nothing is paved that is not used."""
    front = SHED["z1"]
    left, right = SHUTTER_X - 3.4, SHUTTER_X + 3.4    # the drive: the door's width and room to open a van each side
    corner = SHED["x1"] + 0.25                          # the outside of the plinth at the shop's front right corner
    gantry_x, gantry_z = GANTRY
    collector_x, collector_z = DUST_COLLECTOR

    # The stone and the concrete meet edge to edge and never overlap: the car is told what it drives on by the first
    # piece of ground found at a point, whichever is drawn on top.
    # Stone to the left, where the steel and the timber are kept, up to the store's front and round its side.
    stop.patch("gravel", [(left, front + 0.1), (left, 5.8), (-8.6, 5.6), (-9.8, 5.3), (-11.0, 5.0), (-12.1, 4.9),
                          (-12.9, 4.4), (-13.1, 3.0), (-13.0, 1.2), (-12.9, -0.6), (-12.4, -1.5), (-11.0, -1.55),
                          (-8.3, -1.55), (-8.3, front + 0.1)])
    stop.drives_like("gravel", "dirt")
    # Stone to the right: the way a truck swings from the drive to the crane, worn into a curve.
    stop.patch("gravel", [(right, front + 1.6), (corner, front + 1.6), (corner, gantry_z + 1.9), (5.0, 5.4), (3.6, 5.9),
                          (2.0, 6.3), (0.5, 6.6), (right, 6.8)])
    # A path round the back, past the gas bottles and the foot of the flue, to the dust collector's slab.
    stop.path("gravel", [(-12.0, -0.4), (-12.0, -6.2), (-10.8, -7.0), (-8.9, -7.1), (-7.0, -8.2),
                         (collector_x - 2.0, -8.3)], 1.8)

    # The drive, cast straight from the shutter to the road. Its mouth splays out both ways, so a van can swing in
    # from either direction along the road.
    stop.apron("concrete", left, right, front + 0.1)
    for inner, outer in ((left, left - 1.8), (right, right + 1.8)):
        stop.patch("concrete", [(inner, 9.0), (inner, 10.8), (outer, 10.8)])
        stop.apron("concrete", inner, outer, 10.8)
    # A strip along the wall from the drive to the side door.
    stop.patch("concrete", [(right, front + 0.1), (2.5, front + 0.1), (2.5, front + 1.6), (right, front + 1.6)])
    # The slab the crane stands on, from the line of the shop's front.
    stop.patch("concrete", [(corner, front + 0.25), (gantry_x + 3.2, front + 0.25), (gantry_x + 3.2, gantry_z + 1.9),
                            (corner, gantry_z + 1.9)])
    # The dust collector's slab, out to the back door, where the bin under the collector is emptied.
    stop.patch("concrete", [(collector_x - 2.0, SHED["z0"] - 0.2), (collector_x + 1.9, SHED["z0"] - 0.2),
                            (collector_x + 1.9, collector_z - 1.5), (collector_x - 2.0, collector_z - 1.5)])

    raised_bed(stop, 2.5, corner, front)

    # The drive was cast in bays, a saw cut down its middle and two across it, and the crossing at the road is a slab
    # of its own. The crane's slab has one joint across it.
    for z in (4.6, 9.0):
        stop.path("grime", [(left, z), (right, z)], 0.08)
    stop.path("grime", [(SHUTTER_X, front + 1.0), (SHUTTER_X, 9.0)], 0.08)
    stop.path("grime", [(gantry_x, front + 0.25), (gantry_x, gantry_z + 1.9)], 0.08)
    # Oil dropped where vans stand at the door while they are worked on.
    for stain in (((-0.25, 2.55), (0.25, 2.3), (0.8, 2.45), (1.0, 2.85), (0.7, 3.2), (0.1, 3.25), (-0.3, 2.95)),
                  ((-1.75, 6.45), (-1.4, 6.25), (-1.05, 6.4), (-1.0, 6.75), (-1.35, 6.95), (-1.7, 6.8))):
        stop.patch("grime", [(SHUTTER_X + dx, z) for dx, z in stain])

    for side in (-1, 1):
        bollard(stop, SHUTTER_X + side * 2.75, front + 0.55)
    stock_rack(stop, -12.2, 0.2, 4.1)
    # Scrub at the sides of the plot, where nobody drives or mows.
    for x, z, radius, height, colour in ((-13.7, 4.3, 0.6, 1.0, "shrub"), (-13.9, 1.4, 0.5, 0.8, "shrub_olive"),
                                         (13.4, 3.4, 0.55, 0.9, "shrub")):
        stop.bush(colour, (x, z), radius, height)

    # The shop and the store. The ground above keeps its own grass off, but the island plants its belt of trees
    # behind the back of these rectangles: without this one the back would be the start of the drive, and the belt
    # would fall on the stop's own ground, where no tree may stand.
    stop.keep_clear(-11.2, corner + 0.15, SHED["z0"] - 0.4, front + 0.3)


def raised_bed(stop, x0, x1, front):
    """A bed against the front wall under the office window, edged with old sleepers and planted with low shrubs that
    stay below the sill."""
    stop.patch("soil", [(x0, front + 0.1), (x1, front + 0.1), (x1, front + 1.6), (x0, front + 1.6)])
    stop.drives_like("soil", "dirt")
    top = 0.22
    for x, z, width, depth in (((x0 + x1) / 2, front + 1.5, x1 - x0, 0.2), (x0 + 0.1, front + 0.82, 0.2, 1.16),
                               (x1 - 0.1, front + 0.82, 0.2, 1.16)):
        stop.box("wood", (x, (top + BELOW) / 2, z), (width, top - BELOW, depth))
        stop.solid((x, top / 2, z), (width, top, depth))
    for x, z, radius, height, colour in ((x0 + 0.65, front + 0.8, 0.5, 0.8, "shrub"),
                                         (x0 + 1.55, front + 0.95, 0.55, 0.95, "shrub_olive"),
                                         (x0 + 2.45, front + 0.75, 0.45, 0.7, "shrub"),
                                         (x0 + 3.15, front + 0.9, 0.5, 0.85, "shrub_olive")):
        stop.bush(colour, (x, z), radius, height)


def bollard(stop, x, z):
    """A steel post filled with concrete and painted orange, that keeps a reversing van off the shutter's frame."""
    stop.frustum("orange", (x, BELOW, z), (x, 1.0, z), 0.13, sides=8)
    stop.frustum("metal", (x, 1.0, z), (x, 1.12, z), 0.13, 0.05, sides=8)
    stop.solid((x, 0.56, z), (0.26, 1.12, 0.26))


def stock_rack(stop, x, z0, z1):
    """A cantilever rack at the edge of the yard: three columns with arms reaching into the yard, and lengths of box
    section, tube and flat bar lying on the arms, each cut to its own length."""
    top, reach = 2.5, 1.2
    for z in (z0 + 0.3, (z0 + z1) / 2, z1 - 0.3):
        stop.box("orange", (x, (top + BELOW) / 2, z), (0.2, top - BELOW, 0.22))
        stop.box("orange", (x + reach / 2, (0.12 + BELOW) / 2, z), (reach + 0.2, 0.12 - BELOW, 0.22))
        for level in (0.75, 1.45, 2.15):
            stop.box("orange", (x + reach / 2 + 0.05, level, z), (reach, 0.09, 0.12))
    for across, start, end in ((0.35, z0 - 0.05, z1 + 0.05), (0.8, z0 + 0.15, z1 - 0.1)):
        stop.box("metal", (x + across, 0.875, (start + end) / 2), (0.16, 0.16, end - start))
    for across, start, end in ((0.3, z0 - 0.1, z1), (0.55, z0 + 0.1, z1 + 0.1), (0.8, z0, z1 - 0.2)):
        stop.frustum("steel", (x + across, 1.555, start), (x + across, 1.555, end), 0.06, sides=6)
    for across, start, end in ((0.4, z0 + 0.2, z1 - 0.05), (0.75, z0 + 0.05, z1 + 0.1)):
        stop.box("metal", (x + across, 2.22, (start + end) / 2), (0.22, 0.05, end - start))
    stop.solid((x + reach / 2, top / 2, (z0 + z1) / 2), (reach + 0.3, top, z1 - z0 + 0.3))
