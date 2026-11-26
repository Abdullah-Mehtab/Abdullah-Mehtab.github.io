# ABOUTME: The shapes a /play stop is modelled from, and the record of what is solid and where grass must not grow.
# ABOUTME: A stop is described in its own space: x to the right, y up, z towards the road it faces, in metres.
#
# A stop file makes a Stop, names its colours, and calls box, frustum, beam, prism and patch. build_island.py then
# stands the result on the island, facing the nearest road, and writes one object per colour.

import math

import numpy as np


def linear(hex_colour):
    """A colour written the way a designer writes it (sRGB hex) as the linear values Blender wants."""
    channels = [int(hex_colour[index:index + 2], 16) / 255 for index in (1, 3, 5)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels)


def turn(yaw=0.0, pitch=0.0, roll=0.0):
    """Turning about y (yaw), then x (pitch), then z (roll)."""
    cy, sy, cx, sx, cz, sz = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    about_y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    about_x = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    about_z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return about_y @ about_x @ about_z


def across(direction):
    """Two directions square to the given one and to each other."""
    direction = direction / np.linalg.norm(direction)
    helper = np.array([0.0, 1.0, 0.0]) if abs(direction[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
    first = np.cross(helper, direction)
    first = first / np.linalg.norm(first)
    return first, np.cross(direction, first)


class Stop:
    def __init__(self, stop_id):
        self.id = stop_id
        self.colours = {}    # name -> {"colour": linear rgb, "glow": times brighter than white, or None}
        self.shapes = {}     # colour name -> (points, faces), every shape closed
        self.patches = {}    # colour name -> list of outlines lying flat on the ground
        self.aprons = []     # ground of another surface running out to the road: (colour name, x0, x1, z_near)
        self.solids = []     # boxes the car cannot pass: (centre, size, yaw)
        self.clear = []      # rectangles where no grass grows: (x0, x1, z0, z1)

    def colour(self, name, hex_colour, glow=None):
        self.colours[name] = {"colour": linear(hex_colour), "glow": glow}

    def _add(self, name, points, faces):
        if name not in self.colours:
            raise KeyError(f"The stop {self.id} uses the colour {name} before naming it.")
        held_points, held_faces = self.shapes.setdefault(name, ([], []))
        base = len(held_points)
        held_points += [tuple(float(value) for value in point) for point in points]
        held_faces += [tuple(index + base for index in face) for face in faces]

    def box(self, name, centre, size, yaw=0.0, pitch=0.0, roll=0.0, solid=False):
        """A block. Solid means the car cannot pass through it; only an upright block can be solid."""
        centre = np.array(centre, dtype=float)
        half = np.array(size, dtype=float) / 2
        rotation = turn(yaw, pitch, roll)
        points = [centre + rotation @ (half * np.array([sx, sy, sz])) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        self._add(name, points, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
        if solid:
            if pitch or roll:
                raise ValueError("Only an upright block can be solid.")
            self.solid(centre, size, yaw)

    def solid(self, centre, size, yaw=0.0):
        self.solids.append((tuple(float(v) for v in centre), tuple(float(v) for v in size), float(yaw)))

    def frustum(self, name, start, end, start_radius, end_radius=None, sides=10):
        """A round bar from one point to another, the same thickness all along or tapering."""
        start, end = np.array(start, dtype=float), np.array(end, dtype=float)
        end_radius = start_radius if end_radius is None else end_radius
        first, second = across(end - start)
        points = []
        for centre, radius in ((start, start_radius), (end, end_radius)):
            for index in range(sides):
                angle = index / sides * math.tau
                points.append(centre + (first * math.cos(angle) + second * math.sin(angle)) * radius)
        faces = [(index, sides + index, sides + (index + 1) % sides, (index + 1) % sides) for index in range(sides)]
        faces += [tuple(range(sides - 1, -1, -1)), tuple(range(sides, sides * 2))]
        self._add(name, points, faces)

    def beam(self, name, start, end, thickness):
        """A square bar from one point to another."""
        start, end = np.array(start, dtype=float), np.array(end, dtype=float)
        first, second = across(end - start)
        half = thickness / 2
        points = [centre + first * half * a + second * half * b for centre in (start, end) for a in (-1, 1) for b in (-1, 1)]
        self._add(name, points, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])

    def prism(self, name, outline, depth_from, depth_to, axis="z"):
        """A flat outline, given as (across, up) pairs, pushed through from one depth to another. With axis "z"
        the outline lies in the x-y plane; with axis "x" it lies in the z-y plane."""
        count = len(outline)
        points = []
        for depth in (depth_from, depth_to):
            for a, up in outline:
                points.append((a, up, depth) if axis == "z" else (depth, up, a))
        faces = [(index, (index + 1) % count, count + (index + 1) % count, count + index) for index in range(count)]
        faces += [tuple(range(count - 1, -1, -1)), tuple(range(count, count * 2))]
        self._add(name, points, faces)

    def patch(self, name, outline):
        """A flat piece of ground of another surface, given as (x, z) corners in order. It is laid on the terrain
        itself, so it has no height and no edge to bump over."""
        if name not in self.colours:
            raise KeyError(f"The stop {self.id} uses the colour {name} before naming it.")
        self.patches.setdefault(name, []).append([(float(x), float(z)) for x, z in outline])

    def apron(self, name, x0, x1, z_near):
        """Ground of another surface from a line across the plot out to the edge of the road's verge, however
        the road bends. This is where a car pulls in."""
        if name not in self.colours:
            raise KeyError(f"The stop {self.id} uses the colour {name} before naming it.")
        self.aprons.append((name, float(min(x0, x1)), float(max(x0, x1)), float(z_near)))

    def reach(self):
        """How far from its own middle the stop's ground extends."""
        return max(math.hypot(x, z) for x0, x1, z0, z1 in self.clear for x in (x0, x1) for z in (z0, z1))

    def keep_clear(self, x0, x1, z0, z1):
        self.clear.append((min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1)))

    def triangles(self):
        return sum(len(face) - 2 for _, faces in self.shapes.values() for face in faces)
