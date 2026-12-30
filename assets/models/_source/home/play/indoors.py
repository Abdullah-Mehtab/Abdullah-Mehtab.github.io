# ABOUTME: What a player finds in the house and the page does not have: the brass bell on the stone ring round the courtyard's tree that puts everything back, a clay lamp beside it, and the light switches of kitchen and garage at a height where a cat gets to them.
# ABOUTME: Each lever and the knob of the bell are parts of their own, drawn round the point they turn on or sink from; press.js moves them.
from pieces import *


def bell():
    """A desk bell as it stands on the counter of a hotel, on a red foot so that one sees it from the door: one paw on its knob, and it rings."""
    lathe([(0, 0), (0.098, 0), (0.104, 0.006), (0.104, 0.017), (0.098, 0.023), (0, 0.023)], col='red', seg=32); lathe([(0.082, 0.022), (0.082, 0.031), (0.072, 0.034)], col='charcoal', seg=32)
    lathe([(0.0745, 0.033), (0.0765, 0.040), (0.0735, 0.058), (0.0640, 0.075), (0.0480, 0.088), (0.0270, 0.096), (0.0130, 0.0985), (0.0130, 0.1030), (0, 0.1030)], col='brass', seg=32)


def knob():
    lathe([(0, 0), (0.0060, 0), (0.0060, 0.012), (0.0160, 0.014), (0.0190, 0.020), (0.0160, 0.027), (0.0080, 0.031), (0, 0.032)], col='brass', seg=18)


def clay_lamp():
    """A diya: a saucer of clay with oil in it, its wick in the spout, and the flame."""
    lathe([(0, 0), (0.021, 0), (0.036, 0.008), (0.047, 0.026), (0.043, 0.028), (0.032, 0.015), (0, 0.013)], col='terracotta', seg=22); cyl(0.036, 0.002, 0, 0.0145, 0, 'yellow', 20, caps='t')
    prism([(-0.013, 0), (0.013, 0), (0.007, 0.024), (-0.007, 0.024)], 0.006, -0.003, 0.0215, 0.036, 'terracotta', rx=-90)
    with numbered(AIRY): tube([(0, 0.020, 0.030), (0, 0.031, 0.050)], 0.0022, 'cloth', 5); lathe([(0, 0), (0.0052, 0.007), (0.0062, 0.013), (0.0040, 0.023), (0, 0.034)], 0, 0.030, 0.050, 'bulb', 10, glow=3)
    lamp('point', 0, 0.075, 0.060, 1.6, 0.02); mark('glow', 0, 0.046, 0.050, size=0.022)


MIDDLE = 0.0925          # so high over the foot of its board the switch sits


def switch(high):
    """A board of white enamel on the wall with one round switch, and the pipe with its wires, which goes up so high from the middle of that."""
    box(0.125, 0.185, 0.018, 0, -MIDDLE, 0.009, 'ivory', c=0.005); [cyl(0.0045, 0.002, x, y, 0.018, 'metalDark', 8, rx=90) for x in (-0.048, 0.048) for y in (-0.078, 0.078)]
    lathe([(0, 0), (0.046, 0), (0.046, 0.008), (0.040, 0.020), (0.026, 0.027), (0.011, 0.028), (0, 0.028)], 0, 0, 0.0175, 'charcoal', 26, rx=90)
    with numbered(LINE): tube([(0, 0.088, 0.011), (0, high, 0.011)], 0.0095, 'ivory', 8); [box(0.034, 0.012, 0.0225, 0, y, 0.0112, 'metal', c=0.003) for y in (0.150, high - 0.080)]


def lever():
    """What a paw moves: down is on. It is drawn pointing up."""
    lathe([(0, 0), (0.0062, 0), (0.0078, 0.018), (0.0105, 0.036), (0.0085, 0.044), (0, 0.047)], col='ivory', seg=12)


def build():
    with room(STAIRS), weight(THING):
        with part('indoorBell', moves=False):
            with seat('bell'): bell()
            with seat('clayLamp'): clay_lamp()
        with seat('bell'), part('leverBell', 0, 0.1015, 0): knob()
    for name, where in (('Kitchen', KITCHEN), ('Garage', GARAGE)):
        *_, high = SEATS[f'switch{name}']
        with room(where), weight(THING), seat(f'switch{name}'), at(0, MIDDLE, 0):
            with part(f'indoor{name}', moves=False): switch(high - MIDDLE)
            with part(f'lever{name}', 0, 0, 0.040, rx=118): lever()
