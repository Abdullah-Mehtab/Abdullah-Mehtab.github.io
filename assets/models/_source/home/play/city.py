# ABOUTME: Everything that stands round the house while the cat is played: the street before it, the yard behind it, the neighbours, what lies on the roofs, and the city far away; and the few things in the house that only a player finds. Each has a script of its own; this one only calls them.
# ABOUTME: Where a thing stands is said in place.py and nowhere else. The mango tree and the bushes are not here: only the house's own file has leaves (mango.py).
import importlib
from kit import *
from plan import FRONT

SCRIPTS = ('groundwork', 'closings', 'backwall', 'rooftop', 'yard_walls', 'yard_rest', 'yard_work', 'pump', 'front_a', 'front_b', 'front_c', 'front_d', 'front_e', 'front_f', 'store', 'teastall', 'fruitcart', 'rickshaw', 'twowheelers', 'indoors', 'cabling', 'faraway', 'known_places')


def build():
    with town(), room(FRONT):
        for name in SCRIPTS: importlib.import_module(name).build()
    lost = [f for f in FACES if f['set'] != 'house' and f['part'] == 'house']
    if lost: raise SystemExit(f"{len(lost)} faces out of doors belong to no part, the first at {tuple(round(a, 2) for a in lost[0]['v'][0])}: the page could not leave them out of the drawing")
