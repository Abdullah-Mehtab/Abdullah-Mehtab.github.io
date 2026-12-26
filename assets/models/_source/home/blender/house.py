# ABOUTME: Puts the house together, and says from where each part of it is looked at.
import math
from kit import *
from plan import *
from things import *

FOV = 28
def away(high): return high / 2 / math.tan(math.radians(FOV / 2))
def view(x, y, high): return {'at': (x, y, away(high)), 'look': (x, y, 0), 'fov': FOV}
def room_view(number): x, y = PLACE[number]; return view(x, y + 1.45, 4.4)

VIEWS = {'house': view(0, 6.42, 16.4), 'yard': view(0, 3.2, 7.4), 'steps': {**view(0.2, 2.2, 4.4), 'at': (0.2, 2.6, 4.0), 'look': (0.2, 2.0, -5)}, 'roofs': view(-3, 9.5, 9), 'street': view(4, 7.0, 20.5), 'gate': view(16, 3.0, 7),
         'study': room_view(STUDY), 'bedroom': room_view(BEDROOM), 'workshop': room_view(WORKSHOP), 'kitchen': room_view(KITCHEN), 'garage': room_view(GARAGE), 'hall': room_view(HALL)}

DOOR = (2.72, 0, 3.6, 2.1)      # the doors to the courtyard and its galleries: from the front, bottom, to, top


def rooms():
    def one(number, wall, floor, door=0, **more):
        """A room's walls. door: the side its door to the courtyard is on, -1 left, 1 right, 0 for none."""
        with at(*PLACE[number], 0), room(number):
            if door:
                more['left' if door < 0 else 'right'] = [DOOR]
                with room(STAIRS): opening(DOOR[0], DOOR[2], 2.1, door)          # its lining is seen from the courtyard and lit by it
            shell(wall, floor, **more)
    one(STUDY, 'wallStudy', 'floorWood', 1, back=[(0.3, 0.95, 1.3, 2.15)]); one(BEDROOM, 'wallBed', 'floorTerrazzo', -1, back=[(3.35, 1.0, 4.35, 2.1)])
    one(WORKSHOP, 'wallShop', 'floorConcrete', -1); one(KITCHEN, 'wallKitchen', 'floorTile', 1, back=[(1.05, 1.15, 2.25, 2.1)]); one(GARAGE, 'wallGarage', 'floorConcrete', skirting=None); one(HALL, 'wallHall', 'floorTile', right=[(0.75, 0, 1.75, 2.15)])


def build(only=''):
    wanted = [w for w in only.split(',') if w]
    rooms()
    import importlib
    for name in ('front', 'courtyard', 'roof', 'study', 'bedroom', 'workshop', 'kitchen', 'garage', 'hall', 'street'):
        if wanted and name not in wanted: continue
        try: made = importlib.import_module(name)
        except ModuleNotFoundError as missing:
            if missing.name != name: raise
            continue
        made.build()
