# ABOUTME: The wires of the street: a loose bundle that runs along the six fronts from hook to hook, single lines from the page's pole over the road, what goes from there into the houses, and the two tin boxes with the meters between houses C and D.
# ABOUTME: And two lamps that hang on them: the second one for the street, at the joint of D and E, and a bulb on the neighbour's wall over the hand pump. Nobody meets a wire, and nobody gets up to a hook.
from pieces import *

SEAT = 0.068                                    # so high over the middle of its plate a wire is tied to its hook
POLE = (EDGE + 8.4, 0.70)                       # the page's pole (blender/street.py), and how high the wires lie on the insulators of its two arms
LOW_ARM, HIGH_ARM = 6.47, 7.07
# The hooks along the fronts: x and y in the world, how far the wall stands out there, how long the iron is. On B they sit on the piers of its balconies; beside D the iron is long, because the bundle has to pass before a cornice and a drain pipe.
HOOKS = {'A left': (-17.85, 7.08, 0.014, 0.15), 'A right': (-12.35, 7.08, 0.014, 0.15), 'B left': (-11.75, 6.98, 0.50, 0.15), 'B right': (-5.25, 6.98, 0.50, 0.15), 'C left': (-4.35, 6.98, 0, 0.15),
         'C right': (1.47, 6.86, 0, 0.30), 'D right': (9.15, 6.72, 0, 0.34), 'E road': (15.50, 6.95, 0, 0.15), 'F left': (16.62, 6.95, 0, 0.28), 'F right': (23.15, 6.95, 0, 0.15)}
# Under the balcony of E the bundle lies on the wall: x, y, how far out, the pier in its middle among it.
CLIPS = ((10.35, 6.27, 0.026), (12.70, 6.28, 0.128), (15.00, 6.26, 0.026))
# At both ends of E it bends round the lower edge of the band that stands out over them.
EDGES = ((9.95, 6.40, 0.180), (15.28, 6.40, 0.180))
# What goes from a hook into its house: beside the plate, over it, out from the wall it sits on.
ENTERS = {'A right': (-0.11, -0.34, 0), 'D right': (0.03, -0.40, 0.062), 'E road': (0.08, -0.33, 0), 'F left': (-0.28, -0.05, 0)}
# The four wires of the bundle: how thick, what colour, where each lies on an insulator (what hangs lower lies lower, so none passes through another), and how much more than the thick one it sags, as a part of that one's sag.
WIRES = ((0.0110, 'black', (0, 0.014), 0), (0.0060, 'charcoal', (0.014, -0.002), 0.22), (0.0055, 'black', (-0.016, -0.006), 0.50), (0.0045, 'cementDark', (0.002, -0.020), 0.80))


def hook(arm=0.15, col='ivory', enters=None):
    """Where a wire reaches a wall: an iron plate, a rod that comes out and bends up, and a porcelain knob with a waist. enters: where from there a thinner one goes on into the house, as far beside the plate, over it, and out from its wall. Gives back where the wire lies, in the world."""
    with numbered(SLICK):
        box(0.10, 0.14, 0.018, 0, -0.07, 0.007, 'rustDark', skip='k'); tube([(0, 0, 0.004), (0, 0, arm - 0.030), (0, 0.012, arm - 0.006), (0, 0.045, arm)], 0.008, 'rustDark', 5, ends=False)
        lathe([(0.012, 0.036), (0.033, 0.046), (0.019, SEAT), (0.031, 0.088), (0.0, 0.101)], 0, 0, arm, col, 12)
    if enters: into_the_house((0, SEAT, arm), *enters)
    return world(0, SEAT, arm)


def into_the_house(a, x, y, z):
    """What leaves a hook for one house: down from the knob to the wall, a loop where the rain drips off, and in through a piece of porcelain."""
    with numbered(AIRY): tube(bend([a, (x, y + 0.10, z + 0.022), (x, y - 0.050, z + 0.048), (x, y - 0.004, z + 0.040), (x, y, z + 0.004)], 2), 0.0055, 'black', 5, ends=False)
    with numbered(SLICK): cyl(0.019, 0.032, x, y, z, 'ivory', 8, rx=90, caps='t')


def on_front(name):
    x, y, out, arm = HOOKS[name]
    with at(x, y, FRONTS - out, ry=180): return hook(arm, 'leather' if name in ('B right', 'E road') else 'ivory', ENTERS.get(name))


def between(a, b, drop, lies, steps, slack=(0, 0), tie=0):
    """The way of one wire from one place to the next. lies: how far beside and over the middle of the bundle it is tied. tie: the step at which all of them are strapped together; before it and behind it this one hangs lower than the others by as much as slack says."""
    a, b = Vector(a), Vector(b); way = []
    for k in range(steps + 1):
        t = k / steps; u, more = (k / tie, slack[0]) if k < tie else ((k - tie) / (steps - tie), slack[1]); close = 0.5 if tie and k == tie else 1
        way.append(tuple(a.lerp(b, t) + Vector((0, lies[1] * close - 4 * drop * t * (1 - t) - 4 * more * u * (1 - u), lies[0] * close))))
    return way


def bundle(seats):
    """Four wires of different thickness that leave every hook together. On the longer ways a strap holds them once more, and on both sides of it each hangs down as it likes."""
    clip, edge = ([Vector((x, y, FRONTS - out)) for x, y, out in line] for line in (CLIPS, EDGES)); r = random.Random(72)
    # From where to where, how far it hangs down in the middle, in how many pieces, and at which of them it is strapped. Before F it is pulled tight, or it would go through the end of the ledge there.
    ways = [(seats['A left'], seats['A right'], 0.17, 7, 4), (seats['A right'], seats['B left'], 0.05, 2, 0), (seats['B left'], seats['B right'], 0.20, 7, 3), (seats['B right'], seats['C left'], 0.06, 2, 0), (seats['C left'], seats['C right'], 0.18, 7, 3), (seats['C right'], seats['D right'], 0.25, 8, 5),
            (seats['D right'], edge[0], 0.03, 2, 0), (edge[0], clip[0], 0, 1, 0), (clip[0], clip[1], 0.036, 3, 0), (clip[1], clip[2], 0.032, 3, 0), (clip[2], edge[1], 0, 1, 0), (edge[1], seats['F left'], 0, 1, 0), (seats['F left'], seats['F right'], 0.09, 7, 4)]
    for thick, col, lies, much in WIRES:
        line = []
        for a, b, drop, steps, tie in ways: line += between(a, b, drop, lies, steps, [much * drop * r.uniform(0.6, 1.4) for _ in (0, 1)], tie)[bool(line):]
        with numbered(AIRY): tube(line, thick, col, 5)
    for a, b, drop, steps, tie in ways:
        if tie:
            p = Vector(between(a, b, drop, (0, 0.004), steps, tie=tie)[tie]); d = (b - a) * (0.016 / (b - a).length)
            with numbered(AIRY): tube([tuple(p - d), tuple(p + d)], 0.0195, 'charcoal', 7)
    with numbered(SLICK), weight(0.15):          # iron clips where it lies on the wall
        for q in clip: box(0.050, 0.060, 0.022, q.x, q.y - 0.030, q.z + 0.004, 'metalDark', skip='f')


def meter_boxes(seat_):
    """Two tin boxes one over the other on the pilaster of D, with a small pane before the meter, and three wires that come down to them beside the joint."""
    x, face = 1.70, FRONTS - 0.062
    with numbered(SLICK), at(x, 0, face, ry=180), weight(0.6):
        for y, col in ((1.10, 'shutterGrey'), (1.46, 'metal')):
            box(0.250, 0.300, 0.110, 0, y, 0.055, col, c=0.006, skip='k'); box(0.218, 0.262, 0.005, 0, y + 0.018, 0.1125, col, c=0.002, skip='k'); panel((-0.050, y + 0.165, 0.1195), (1, 0, 0), (0, 1, 0), 0.100, 0.070, 'paneDark')
            cyl(0.009, 0.008, 0.085, y + 0.100, 0.114, 'metalDark', 8, rx=90, caps='t'); [box(0.012, 0.050, 0.012, -0.113, y + h, 0.114, 'rustDark', skip='k') for h in (0.050, 0.210)]
        tube(bend([(0.03, 1.405, 0.055), (0.035, 1.43, 0.060), (0.03, 1.47, 0.055)], 2), 0.010, 'black', 6, ends=False)
    with numbered(AIRY):
        for k, thick in enumerate((0.0100, 0.0060, 0.0050)):
            a = 1.492 - 0.017 * k; tube([tuple(seat_ + Vector((0, 0.004 * k, 0.010 * k))), (a, 6.66 - 0.05 * k, FRONTS - 0.10), (a, 6.40, FRONTS - 0.020), (a + 0.006, 5.2, FRONTS - 0.020), (a - 0.005, 4.10, FRONTS - 0.030), (a + 0.004, 3.0, FRONTS - 0.020), (a, 1.95 - 0.02 * k, FRONTS - 0.022), (a + 0.05, 1.86 - 0.012 * k, FRONTS - 0.075), (x - 0.03 + 0.03 * k, 1.80, FRONTS - 0.115), (x - 0.03 + 0.03 * k, 1.75, FRONTS - 0.115)], thick, 'black', 5, ends=False)
    with numbered(SLICK), weight(0.15): [box(0.060, 0.016, 0.012, 1.476, y, FRONTS - 0.036, 'metal') for y in (5.75, 4.70, 3.55, 2.45)]


def line(a, b, drop, thick, col='black', steps=12):
    with numbered(AIRY): tube(sag(a, b, drop, steps), thick, col, 5, ends=False)


def at_pole(high, x):
    """Where a wire lies on one of the pole's insulators, so far beside its middle."""
    return Vector((POLE[0] + x, high, POLE[1]))


def over_the_road(seats):
    """Two lines from the pole to house E, one to F, and one at the other end from house A to the neighbour on the left."""
    with at(-17.20, 7.10, -0.24): left = hook(enters=(0.16, -0.30, 0))
    line(at_pole(LOW_ARM, -0.30), seats['E road'], 0.44, 0.0060); line(at_pole(LOW_ARM, -0.65), seats['E road'] + Vector((-0.012, 0.012, 0)), 0.57, 0.0055, 'charcoal'); line(at_pole(LOW_ARM, 0.30), seats['F right'], 0.40, 0.0060); line(seats['A left'], left, 0.46, 0.0060)


def round_the_pole():
    """Two short lines to the house across the end, one to the neighbour on the right, and what was left over: rings that hang from the end of the lower arm, tied together at one place."""
    with at(EAST, 7.05, 1.05, ry=-90): one = hook(enters=(-0.10, -0.32, 0))
    with at(EAST, 6.93, 1.70, ry=-90): two = hook()
    with at(20.60, 6.86, -0.24): right = hook(enters=(-0.14, -0.28, 0))
    line(at_pole(HIGH_ARM, 0.30), one, 0.035, 0.0055, steps=4); line(at_pole(HIGH_ARM, 0.65), two, 0.030, 0.0055, 'charcoal', 4); line(at_pole(HIGH_ARM, -0.65), right, 0.035, 0.0055, steps=4); r = random.Random(71); px, pz = POLE
    with numbered(AIRY):
        for k in range(3):
            wide, long, lean = 0.150 + r.uniform(-0.012, 0.018), 0.205 + r.uniform(-0.020, 0.030), r.uniform(-0.12, 0.12)
            tube([(px - 0.735 - 0.010 * k + 0.030 * math.sin(2 * a), 6.345 - long * (1 - math.cos(a)), pz + wide * math.sin(a) * (1 - 0.18 * math.cos(a)) + lean * long * (1 - math.cos(a))) for a in [2 * math.pi * q / 16 for q in range(16)]], 0.0060, 'black', 4, closed=True)


def second_street_lamp(seat_):
    """The same lamp as at the other end of the street, on the pier at the left edge of house E, with a wire of its own from the bundle."""
    out = 0.10
    with front('E'), at(0, 0, out), weight(0.3): street_lamp(inside('E', 9.36), 5.90, 1.45, (inside('E', 10.2), ROAD, FRONTS - 7.6 - out))
    with numbered(AIRY): tube(bend([tuple(seat_), (9.36, 6.30, FRONTS - 0.36), (9.53, 5.86, FRONTS - 0.26), (9.56, 5.60, FRONTS - 0.150), (9.56, 5.52, FRONTS - 0.125)], 3), 0.0055, 'black', 5, ends=False)


def lamp_over_the_pump():
    """A bulb on the bare wall of the neighbour, so that whoever fetches water by night sees what he does. Its wire comes round the corner from the wing."""
    x, y, z = -1.62, 2.35, -15.30
    with at(x, y, z, ry=90): wall_bulb(8); lamp('spot', 0, -0.105, 0.30, 70, 0.06, aim=(-0.40, -y, 1.15), spread=100)          # the bell throws most of its light down, on the pump and its slab
    way = [(x + 0.012, y + 0.030, z + 0.030), (x + 0.012, y + 0.115, z + 0.16), (x + 0.012, y + 0.105, z + 0.55), (x + 0.012, y + 0.125, z + 0.96), (x + 0.030, y + 0.16, z + 1.075), (x + 0.032, y + 0.55, z + 1.12), (x + 0.034, y + 0.60, z + 1.17), (x + 0.022, y + 0.60, z + 1.19)]
    with numbered(AIRY): tube(bend(way, 2), 0.0050, 'black', 5, ends=False)
    with numbered(SLICK): [box(0.020, 0.024, 0.030, x + 0.010, y + 0.100 + h, z + q, 'metal') for q, h in ((0.36, 0.0), (0.76, 0.004))]; cyl(0.014, 0.024, x + 0.018, y + 0.60, z + 1.19, 'ivory', 10, rz=-90, caps='t')


def build():
    with part('acrossWires', moves=False), weight(0.25):
        seats = {name: on_front(name) for name in HOOKS}; bundle(seats)
        line(seats['E road'], seats['F left'], 0.09, 0.0060, steps=4)          # what comes over the road goes into the bundle here
    with part('acrossMeters', moves=False), weight(0.3): meter_boxes(seats['C right'])
    with part('acrossLines', moves=False), weight(0.25): over_the_road(seats)
    with part('streetWires', moves=False), weight(0.25): round_the_pole()
    with part('acrossLamp', moves=False): second_street_lamp(seats['D right'])
    with part('yardLamp', moves=False), weight(THING): lamp_over_the_pump()
