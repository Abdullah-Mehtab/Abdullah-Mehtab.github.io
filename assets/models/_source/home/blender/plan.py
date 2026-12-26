# ABOUTME: The haveli's measurements, in metres, and the numbers of its rooms. Everything else asks here; the page's copy is site/assets/js/scene/home/plan.js.
WALL, SLAB, DEEP, STOREY = 0.2, 0.42, 3.8, 3.3
BAY = 4.8                                    # how wide the rooms are inside
CLEAR = STOREY - SLAB                        # floor to ceiling
TOP = 2 * STOREY                             # the roofs of the two towers
FACE = 0.34                                  # how far the brick front stands before the rooms
YARD, BACK, REAR = 3.2, 7.4, 9.2             # the courtyard: half its width, how deep it is up to its arcade, and how deep the arcade's back wall lies
TOWER, EDGE = 8.3, 13.4                      # from the middle of the house to the outer side of a tower, and of the low wing beside it
OUTSIDE, STUDY, BEDROOM, STAIRS, WORKSHOP, KITCHEN, GARAGE, HALL, ROOF, STREET, FRONT = range(11)      # STAIRS is the whole courtyard, FRONT the brick front with its lanterns
HALF = BAY / 2
# Where each room stands: the middle of its floor.
PLACE = {STUDY: (-5.8, STOREY), BEDROOM: (5.8, STOREY), WORKSHOP: (5.8, 0.0), KITCHEN: (-5.8, 0.0), GARAGE: (-10.8, 0.0), HALL: (10.8, 0.0)}
# The stairs in the courtyard: they climb from the right to the left, with a landing half way, up to the gallery on the left.
STEPS, RUN, LANDING = 9, 0.24, 1.0           # how many times one steps up in a flight, how deep a tread is, how long the landing
RISE = STOREY / 2 / STEPS
STAIR_X, STAIR_Z, STAIR_WIDE = -2.25, -5.0, 1.25       # where the last step meets the gallery, their front, how wide they are
GALLERY = (2.25, 2.5)                        # the wooden gallery along each side of the courtyard: its open edge, and how far back it begins
