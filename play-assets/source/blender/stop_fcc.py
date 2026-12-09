# ABOUTME: The grounds of the university stop of /play. The building itself is the kept FCC model and is not made here.
# ABOUTME: A brick court and an avenue walk at the door, shrub beds at the plinth, walks all round, benches and a tree seat.
#
# Space: x to the right, y up, z towards the road, metres, seen from the road looking at the entrance.
# The game stands the building on this stop's middle with its entrance towards the road (Zones.js).

import math

from stop_kit import BELOW, Stop

# The building's plinth, measured from the model: it reaches this far to each side, to the back and to the front.
PLINTH = {"x": 9.4, "back": -8.3, "front": 6.3}
# The court before the steps: a straight back hidden under the plinth, straight sides as far as `bend`, then a half
# circle of `radius` towards the road.
COURT = {"back": PLINTH["front"] - 0.6, "bend": 7.8, "radius": 5.2}
WALK = 2.0                     # half the width of the walk from the court to the road
PATH = 2.2                     # the width of the walks round the building
BED_OUT = PLINTH["x"] + 1.5    # how far out the planted beds reach on each side; the side walks run beyond them
TREE_SEAT = (15.9, 0.8)        # the raised seat round the big tree, beside the walk down the right-hand side


def build():
    stop = Stop("education")
    stop.colour("pavers", "#7a5244")      # brick paving, a little darker than the walls
    stop.colour("edging", "#d2c4a8")      # the plinth's limestone, along the walk and round the court
    stop.colour("bed", "#4a3a2d")         # the soil of the planted beds
    stop.colour("shrub", "#3f7f52")
    stop.colour("brickwork", "#a4634d")
    stop.colour("limestone", "#d8cbb2")
    stop.colour("earth", "#4a3a2d")
    stop.colour("teak", "#8a5d3b")
    stop.colour("iron", "#2a2b30")
    grounds(stop)
    return stop


def grounds(stop):
    """A college front, walked rather than parked on: a brick court at the steps, a walk to the road between slim
    avenue trees, shrub beds against the plinth, walks round the building that leave for the road at the junction
    corner, benches where people sit, and a raised round seat under a big tree beside the right-hand walk."""
    court(stop)
    walks(stop)
    beds(stop)
    tree_seat(stop, *TREE_SEAT)
    # A bench on three sides, each where someone would sit: on the court looking at the door, on the front lawn
    # looking out to the road, and beside the walk that people take from the boulevard.
    bench(stop, -3.75, 10.72, math.radians(128))
    bench(stop, 8.8, 10.05, 0.0)
    bench(stop, -13.75, -2.5, math.pi / 2)
    # The approach: two pairs of the slim trees that line a college drive, set out on the lawns so that they frame
    # the front of the building rather than hide its door.
    for x, z, size in ((-5.2, 12.2, 1.15), (-5.2, 15.8, 1.25), (5.2, 12.2, 1.2), (5.2, 15.8, 1.1)):
        stop.tree("tall", x, z, size)
    # No grass grows through the building.
    stop.keep_clear(-PLINTH["x"] - 0.2, PLINTH["x"] + 0.2, PLINTH["back"] - 0.2, PLINTH["front"] + 0.2)


def court(stop):
    """The brick court at the steps and the walk from it to the road, edged in the plinth's limestone. The walk's
    kerb is cut away where it meets the road, so its edging runs out to the verge and nothing lies across it."""
    back, bend, radius = COURT["back"], COURT["bend"], COURT["radius"]

    def round_edge(degrees):
        angle = math.radians(degrees)
        return (radius * math.cos(angle), bend + radius * math.sin(angle))

    stop.patch("pavers", [(-radius, back), (radius, back)] + [round_edge(degrees) for degrees in range(0, 181, 12)])
    stop.apron("pavers", -WALK, WALK, bend + 4.5)
    for sign in (-1, 1):
        # Round the front of the court from where the walk past the beds joins it to where the walk to the road
        # leaves it, then down both sides of that walk to the road.
        stop.path("edging", [(sign * x, z) for x, z in map(round_edge, (23, 33, 43, 53, 64))], 0.3)
        stop.apron("edging", sign * WALK, sign * (WALK + 0.3), bend + 4.6)


def walks(stop):
    """A walk all the way round the building, just beyond its beds: past the beds to the court, down both sides and
    across the back. The one on the left carries on to the road at the junction corner, the way people come from
    the boulevard."""
    side = BED_OUT + PATH / 2        # the middle of each side walk
    front = PLINTH["front"] + 2.4    # the middle of the walks past the beds in front
    back = PLINTH["back"] - 1.0      # the middle of the walk along the back wall
    far = back - PATH / 2
    for sign in (-1, 1):
        stop.path("pavers", [(sign * 4.4, front), (sign * (side + PATH / 2), front)], PATH)
    stop.path("pavers", [(side, front + PATH / 2), (side, far)], PATH)
    stop.path("pavers", [(side + PATH / 2, back), (-side - PATH / 2, back)], PATH)
    stop.path("pavers", [(-side, far), (-side, 12.6), (-11.0, 15.2), (-11.0, 17.0)], PATH)
    stop.apron("pavers", -12.1, -9.9, 16.6)


def beds(stop):
    """Soil beds against the plinth, along its front either side of the court and down both sides of the building,
    planted with shrubs that stay below the ground-floor windows."""
    inner, front, back = PLINTH["x"] - 0.5, PLINTH["front"] + 1.3, PLINTH["back"] + 0.1
    stop.drives_like("bed", "dirt")
    for sign in (-1, 1):
        stop.patch("bed", [(sign * 5.0, COURT["back"]), (sign * 5.0, front), (sign * BED_OUT, front),
                           (sign * BED_OUT, back), (sign * inner, back), (sign * inner, COURT["back"])])
    # Set out the way a gardener would: closer together near the door, further apart down the sides, and not the
    # same on both sides.
    for x, z, radius in ((6.4, 6.8, 0.68), (8.0, 6.75, 0.75), (10.0, 6.6, 0.8), (10.15, 2.6, 0.7), (10.2, -1.9, 0.75),
                         (10.1, -6.3, 0.7), (-6.2, 6.85, 0.72), (-8.3, 6.7, 0.7), (-10.05, 6.4, 0.78),
                         (-10.2, 1.4, 0.75), (-10.1, -3.6, 0.7)):
        stop.bush("shrub", (x, z), radius)


def tree_seat(stop, x, z):
    """A big shade tree on a raised round seat: a brick drum with a limestone top and a ring of earth at the trunk,
    the platform students sit on between lectures, on paving that joins the walk beside it."""
    stop.disc("pavers", (x, z), 2.9)
    stop.frustum("brickwork", (x, BELOW, z), (x, 0.42, z), 1.8, sides=16)
    stop.frustum("limestone", (x, 0.42, z), (x, 0.5, z), 1.92, sides=16)
    stop.frustum("earth", (x, 0.5, z), (x, 0.53, z), 0.85, sides=10)
    # Two squares, one turned an eighth of a turn, hold the round seat; neither reaches 0.35 m past it.
    for turn in (0.0, math.pi / 4):
        stop.solid((x, 0.25, z), (3.2, 0.5, 3.2), turn)
    stop.tree("round", x, z, 1.6)


def bench(stop, x, z, facing):
    """A slatted bench on iron ends. `facing` is the way someone sitting on it looks: 0 is towards the road, a
    quarter turn is towards the right."""
    c, s = math.cos(facing), math.sin(facing)

    def at(along, up, out):
        return (x + c * along + s * out, up, z - s * along + c * out)

    stop.box("teak", at(0.0, 0.45, 0.02), (1.8, 0.07, 0.44), yaw=facing)
    stop.box("teak", at(0.0, 0.75, -0.21), (1.8, 0.3, 0.05), yaw=facing, pitch=-0.2)
    for end in (-1, 1):
        stop.box("iron", at(end * 0.8, (0.44 + BELOW) / 2, 0.02), (0.07, 0.44 - BELOW, 0.44), yaw=facing)
        stop.box("iron", at(end * 0.8, 0.51, -0.23), (0.07, 0.82, 0.06), yaw=facing)
    stop.solid((x, 0.45, z), (1.86, 0.9, 0.52), facing)
