# ABOUTME: Builds the /play island in Blender: one terrain mesh with a real sea floor, and the roads laid on it.
# ABOUTME: The game uses the same terrain mesh for the picture and for collision, so the two cannot disagree.
#
# Run: blender --background --factory-startup --python build_island.py -- --layout layout.json --output island.glb
# The layout file comes from play-assets/tools/export-layout.mjs.
#
# Names the game relies on:
#   ground                  the terrain, a square grid of GRID x GRID points
#   road_<id>_shoulder      the verge strip under a road
#   road_<id>_surface       the driving surface; carries the road's centre line as a custom property
#   road_<id>_marks         painted lines
#   lamp                    one street lamp, standing at the origin, its lantern reaching towards +z
#   lamp_places             an empty whose "places" property lists x, z and facing for every lamp
#   stop_<id>_lit           every part of one stop that the sun lights, coloured point by point
#   stop_<id>_<colour>      the parts of one stop that glow in one colour; its "glow" property says how many
#                           times brighter than white
#   stop_<id>_<colour>_flush  ground of another surface belonging to a stop, lying on the terrain like a road;
#                           its "flush" property is 1 for the lowest such surface of the stop, 2 for one over it,
#                           and its "surface" property says how it drives: "paved" or "dirt"
#   stop_<id>_solids        an empty whose "boxes" property lists the stop's solid boxes: centre x y z, size
#                           x y z and turn about y, seven numbers a box; its "place" is the stop's middle
#                           (x, y, z) and the turn about y that points its front at the road; a "mark_<name>"
#                           property is a place the game puts something of its own: centre x y z, the turn
#                           about y of the way it faces, then a width and a height
#   scenery_<n>             the trees, palms and rocks of one ninth of the island, coloured point by point
#   scenery_<n>_solids      an empty whose "boxes" property lists that ninth's trunks and boulders, as for a stop
# The terrain's colour attribute is data, not colour: R sand (zero inland, always), G grass richness, B wetness,
# A worn ground: nearness to a road, a stop's laid ground, the path across the island, the lagoon's muddy margin.

import argparse
import hashlib
import json
import math
import os
import sys
from pathlib import Path

import bpy
import numpy as np

# Blender would otherwise leave a __pycache__ folder beside the stop files.
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import landscape  # noqa: E402
import scenery  # noqa: E402
import stop_kit  # noqa: E402
import stop_contact  # noqa: E402
import stop_fcc  # noqa: E402
import stop_potato  # noqa: E402
import stop_circuit  # noqa: E402
import stop_todo  # noqa: E402
import stop_projects  # noqa: E402
import stop_security  # noqa: E402
import stop_career  # noqa: E402
import stop_awards  # noqa: E402

# The stops that are built, by the id of their place in worldData.js. A stop not listed here is still only a place.
# A stop faces the nearest paved road unless it says "any", which lets it face a dirt track.
STOP_BUILDERS = {
    # The university's building is the kept FCC model, stood by the game; only its grounds are built here.
    "education": {"build": stop_fcc.build},
    "contact": {"build": stop_contact.build},
    "awards": {"build": stop_awards.build},
    "career": {"build": stop_career.build},
    "security": {"build": stop_security.build},
    "projects": {"build": stop_projects.build},
    "todo": {"build": stop_todo.build},
    "circuit": {"build": stop_circuit.build},
    "potato": {"build": stop_potato.build, "faces": "any"},
}
GROUND_PATCH_STEP = 2.0   # a stop's own ground is laid in squares this size, the terrain's own cell

SPAN = 400.0          # metres covered by the terrain, centred on the island
GRID = 201            # points per side, so one cell is 2 m
WATER_Y = -0.55       # sea level, the same number the game uses
SEA_FLOOR_Y = -3.4
ROAD_SAMPLE_STEP = 1.5


def python_sources():
    """Hash the script and the Python modules the build loaded from beside it, including indirect imports."""
    script = Path(__file__).resolve()
    paths = {script}
    for module in tuple(sys.modules.values()):
        filename = getattr(module, "__file__", None)
        if not isinstance(filename, str) or not filename.endswith(".py"):
            continue
        # A module may live anywhere, and a link beside the script may lead outside its folder.
        path = Path(filename).resolve()
        if path.parent == script.parent and path.suffix == ".py":
            paths.add(path)

    hashes = {}
    for path in sorted(paths, key=lambda path: path.name):
        # Git may check out the same file with CRLF or LF. Keep every other character, including a lone CR.
        text = path.read_bytes().decode("utf-8").replace("\r\n", "\n")
        hashes[path.name] = hashlib.sha256(text.encode("utf-8")).hexdigest()
    return hashes


def main():
    args = parse_args()
    # Hash the bytes Blender actually reads, not a layout written back out after the stops widen their plots.
    layout_bytes = Path(args.layout).read_bytes()
    layout = json.loads(layout_bytes.decode("utf-8"))

    reset_scene()
    roads = [prepare_road(road) for road in layout["roads"]]
    xs = np.linspace(-SPAN / 2, SPAN / 2, GRID)
    gx, gz = np.meshgrid(xs, xs, indexing="xy")  # gx[row, col]: x varies along columns, z along rows

    road_distance = distance_to_roads(gx, gz, roads)
    ratio = coast_ratio(gx, gz, layout["islandRadius"])
    check_roads_are_on_flat_ground(roads, layout["islandRadius"])

    sites = plan_stops(layout["zones"], roads, layout["islandRadius"])
    height = terrain_height(gx, gz, ratio, road_distance, layout["zones"])
    report_slopes(gx, gz, height)
    data = terrain_data(gx, gz, ratio, height, road_distance, sites)
    ground = build_ground(gx, gz, height, data)

    sampler = HeightSampler(xs, height)
    for road in roads:
        road["mouth"] = mouth_line(road, roads)
    round_the_junctions(roads, sampler)
    for road in roads:
        build_road(road, [other for other in roads if other is not road], sampler)
    build_lamp()
    place_lamps(roads, sites)
    for site in sites:
        build_stop(site, roads, sampler)
    build_scenery(Surveyor(layout, roads, sites, sampler), sampler)

    # Wait for the last builder to finish importing. The sites are in build order, not STOP_BUILDERS order.
    ground["build_sources"] = json.dumps({
        "layout": hashlib.sha256(layout_bytes).hexdigest(),
        "python": python_sources(),
        "stops": [site["id"] for site in sites],
    }, separators=(",", ":"))

    export(args.output)
    if args.blend:
        bpy.ops.wm.save_as_mainfile(filepath=args.blend)
    print(f"island: {len(ground.data.vertices)} terrain points, {len(roads)} roads, "
          f"height {height.min():.2f} to {height.max():.2f} m")


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--layout", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--blend", default="")
    return parser.parse_args(argv)


def reset_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in list(bpy.data.meshes) + list(bpy.data.materials):
        block.user_clear()


# ---- shape of the island -------------------------------------------------------------------------------------

def outline_radius(angle, island_radius):
    """Distance from the centre to the waterline in a given direction. Three slow waves give the coast its
    bays, plus a headland to the north, a shallow bay to the west and a shelf to the south."""
    def bump(center, width):
        delta = np.arctan2(np.sin(angle - center), np.cos(angle - center))
        return np.exp(-(delta ** 2) / width)

    wave = 0.052 * np.sin(angle * 3.0 + 0.4) + 0.038 * np.cos(angle * 5.0 - 0.8) + 0.018 * np.sin(angle * 9.0 + 1.7)
    shape = 0.92 + wave + 0.09 * bump(math.pi * 0.5, 0.28) - 0.04 * bump(math.pi * 0.96, 0.18) + 0.045 * bump(math.pi * 1.48, 0.22)
    return island_radius * shape


def coast_ratio(x, z, island_radius):
    """0 at the centre of the island, 1 at the waterline, above 1 out at sea."""
    return np.hypot(x, z) / outline_radius(np.arctan2(z, x), island_radius)


def smoothstep(low, high, value):
    t = np.clip((value - low) / (high - low), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def rolling(x, z):
    """Slow, low hills. Fixed sine waves, so every build gives the same island."""
    return (np.sin(x * 0.031 + 1.3) * np.cos(z * 0.027 - 0.4) * 0.55
            + np.sin((x + z) * 0.019 + 2.1) * 0.35
            + np.cos(x * 0.011 - z * 0.043 + 0.7) * 0.25)


FLAT_UNTIL = 0.935    # the land is level out to this share of the way to the waterline


def report_slopes(x, z, height):
    """Prints the steepest slope of dry land, in degrees, and where it is: the car drives anywhere on the island."""
    rise_z, rise_x = np.gradient(height, SPAN / (GRID - 1))
    degrees = np.degrees(np.arctan(np.hypot(rise_x, rise_z)))
    dry = height > WATER_Y + 0.05
    worst = np.unravel_index(np.argmax(np.where(dry, degrees, 0.0)), degrees.shape)
    print(f"island: steepest dry land {degrees[worst]:.1f} degrees at x={x[worst]:.0f} z={z[worst]:.0f}; "
          f"highest point {height.max():.2f} m")


def terrain_height(x, z, ratio, road_distance, zones):
    # The coast: level land, a beach that slopes to the waterline, then the sea bed falling away.
    beach = smoothstep(FLAT_UNTIL, 1.0, ratio)
    sea = smoothstep(1.0, 1.28, ratio)
    height = WATER_Y * beach + (SEA_FLOOR_Y - WATER_Y) * sea
    coast = height.copy()

    # Inland hills, kept away from roads and stops so driving surfaces and building sites stay level.
    stop_distance = np.full_like(x, 1e9)
    for zone in zones:
        stop_distance = np.minimum(stop_distance, np.hypot(x - zone["x"], z - zone["z"]) - zone["radius"])
    clear_of_roads = smoothstep(LEVEL_BY_ROADS, 30.0, road_distance)
    clear_of_stops = smoothstep(LEVEL_BY_STOPS, 22.0, stop_distance)
    inland = 1.0 - smoothstep(0.78, 0.9, ratio)
    lagoon_gap = landscape.lagoon_gap(x, z)
    off_the_lagoon = smoothstep(landscape.LAGOON_BANK, 25.0, lagoon_gap)
    hills = (rolling(x, z) * 0.5 + 0.5) * 2.2 * clear_of_roads * clear_of_stops * inland * off_the_lagoon

    # The down and the knolls. They are not multiplied by the ramps above, which would turn a 6 m hill into a
    # bank of 30 degrees beside a road. They are held under a slope that rises from the edge of the level ground,
    # then smoothed, so beside a road or a plot the land can only climb gently.
    level_gap = np.minimum(road_distance - LEVEL_BY_ROADS, stop_distance - LEVEL_BY_STOPS)
    cap = np.maximum(level_gap, 0.0) * math.tan(math.radians(GENTLEST_RISE_FROM_LEVEL))
    relief = np.minimum(landscape.relief(x, z) * inland, cap)
    relief = smoothed(relief, 2) * smoothstep(0.0, 2.0, level_gap)
    # Where the old swells and the new relief meet, the higher one is the land: adding them would stack slopes.
    height = height + smoothed(np.maximum(hills, relief), 1) * smoothstep(0.0, 2.0, level_gap)
    # The lagoon is carved last, down to the one sea level.
    carved = np.minimum(height, landscape.lagoon_ground(lagoon_gap, WATER_Y))
    check_the_land(x, z, carved, coast, road_distance, stop_distance, lagoon_gap)
    return carved


LEVEL_BY_ROADS = 9.0             # metres beyond a road's edge that stay exactly level
LEVEL_BY_STOPS = 4.0             # metres beyond a stop's plot that stay exactly level
GENTLEST_RISE_FROM_LEVEL = 9.0   # degrees: how steeply new relief may climb away from level ground
STEEPEST_DRY_LAND = 12.0         # degrees: the car climbs this at grass speed; the build stops above it


def smoothed(values, times):
    """Each point averaged with its eight neighbours, `times` over: rounds off creases a couple of cells wide."""
    for _ in range(times):
        padded = np.pad(values, 1, mode="edge")
        values = sum(padded[1 + dr:padded.shape[0] - 1 + dr, 1 + dc:padded.shape[1] - 1 + dc] for dr in (-1, 0, 1) for dc in (-1, 0, 1)) / 9.0
    return values


def check_the_land(x, z, height, coast, road_distance, stop_distance, lagoon_gap):
    """Stops the build if the land has become something the car, a road or a stop cannot use."""
    rise_z, rise_x = np.gradient(height, SPAN / (GRID - 1))
    degrees = np.degrees(np.arctan(np.hypot(rise_x, rise_z)))
    dry = height > WATER_Y + 0.05
    worst = np.unravel_index(np.argmax(np.where(dry, degrees, 0.0)), degrees.shape)
    if degrees[worst] > STEEPEST_DRY_LAND:
        raise SystemExit(f"The land is {degrees[worst]:.1f} degrees steep at x={x[worst]:.0f} z={z[worst]:.0f}; "
                         f"the car is only sure of {STEEPEST_DRY_LAND}. Lower or widen what stands there.")
    must_be_level = (road_distance < LEVEL_BY_ROADS - 1.0) | (stop_distance < LEVEL_BY_STOPS - 1.0)
    off_level = np.abs(height - coast) * must_be_level
    worst = np.unravel_index(np.argmax(off_level), off_level.shape)
    if off_level[worst] > 0.002:
        raise SystemExit(f"The ground by a road or on a stop's plot is {off_level[worst]:.3f} m off level at "
                         f"x={x[worst]:.0f} z={z[worst]:.0f}. Something inland reaches too close to it.")
    floor = WATER_Y - landscape.LAGOON_DEPTH
    in_lagoon = lagoon_gap < 0
    if in_lagoon.any() and height[in_lagoon].min() < floor - 0.01:
        raise SystemExit(f"The lagoon is {WATER_Y - height[in_lagoon].min():.2f} m deep; it is meant to be "
                         f"{landscape.LAGOON_DEPTH} m, shallow enough to wade.")


def terrain_data(x, z, ratio, height, road_distance, sites):
    wobble = np.sin(x * 0.21 + 0.6) * np.cos(z * 0.17 - 1.1) * 0.012 + np.sin((x - z) * 0.09) * 0.01
    sand = smoothstep(0.9, 0.955, ratio + wobble)
    richness = np.clip(rolling(x * 1.7 + 40.0, z * 1.7 - 25.0) * 0.5 + 0.5, 0.0, 1.0)
    wet = 1.0 - smoothstep(0.0, 0.5, np.abs(height - WATER_Y))
    wet = np.maximum(wet, smoothstep(0.0, 0.4, WATER_Y - height))
    near_road = 1.0 - smoothstep(0.4, 4.5, road_distance)
    # The land inside the loop shows in the paint as well as in the light, because beyond the blades round the car
    # the ground is only paint, and this light shades a slope of under ten degrees very little. Slopes turned to
    # the evening sun are lighter, slopes turned from it and the floor of the wood are deeper.
    rise_z, rise_x = np.gradient(height, SPAN / (GRID - 1))
    to_sun = -(rise_x * landscape.TOWARDS_SUN[0] + rise_z * landscape.TOWARDS_SUN[1])
    raised = smoothstep(0.3, 1.2, landscape.relief(x, z))
    richness = np.clip(richness + raised * (np.tanh(to_sun * 7.0) * 0.38 + 0.08)
                       - 0.28 * landscape.inside(x, z, landscape.WOOD), 0.0, 1.0)
    # The path is worn earth with no blades on it, and so is a narrow margin of mud round the lagoon. Both are
    # painted into this channel, which the ground and the grass already read as worn ground. Neither is sand:
    # the sand channel stays zero inland, which is how the sea tells its own water from the lagoon's.
    worn = 1.0 - smoothstep(landscape.PATH_HALF_WIDTH * 0.6, landscape.PATH_HALF_WIDTH + 1.3, landscape.path_gap(x, z))
    lagoon_gap = landscape.lagoon_gap(x, z)
    mud = (1.0 - smoothstep(1.2, 2.6, np.abs(lagoon_gap - 0.6))) * 0.8
    near_road = np.maximum(near_road, np.maximum(worn, mud))
    # A built stop's plot counts as beside a road: no grass on it, worn earth round it.
    for site in sites:
        across_plot = (x - site["x"]) * site["right"][0] + (z - site["z"]) * site["right"][1]
        along_plot = (x - site["x"]) * site["front"][0] + (z - site["z"]) * site["front"][1]
        for x0, x1, z0, z1 in site["stop"].clear:
            outside = np.maximum(np.maximum(x0 - across_plot, across_plot - x1), np.maximum(z0 - along_plot, along_plot - z1))
            near_road = np.maximum(near_road, 1.0 - smoothstep(-0.5, 1.5, outside))
        # Ground the stop lays by patch, path or disc keeps grass out from under itself. Grass comes back a little
        # over a metre out, so a blade never stands through the edge of a paving where the 2 m grid blends.
        near = np.hypot(across_plot, along_plot) < site["stop"].reach() + 6.0
        for outlines in site["stop"].patches.values():
            for outline in outlines:
                outside = stop_kit.distance_to_outline(across_plot[near], along_plot[near], outline)
                near_road[near] = np.maximum(near_road[near], 1.0 - smoothstep(0.5, 2.5, outside))
        for runs in site["stop"].paths.values():
            for points, width in runs:
                outside = stop_kit.distance_to_strip(across_plot[near], along_plot[near], points, width)
                near_road[near] = np.maximum(near_road[near], 1.0 - smoothstep(0.5, 2.5, outside))
    return np.stack([sand, richness, wet, near_road], axis=-1)


# ---- roads ---------------------------------------------------------------------------------------------------

def prepare_road(road):
    points = np.array(road["points"], dtype=float)
    center = catmull_rom(points, road["closed"])
    return {**road, "center": center}


def catmull_rom(points, closed):
    """A smooth line through the control points, sampled about every ROAD_SAMPLE_STEP metres."""
    count = len(points)
    samples = []
    segments = count if closed else count - 1
    for index in range(segments):
        if closed:
            p0, p1, p2, p3 = (points[(index + offset) % count] for offset in (-1, 0, 1, 2))
        else:
            p1, p2 = points[index], points[index + 1]
            p0 = points[index - 1] if index > 0 else p1 + (p1 - p2)
            p3 = points[index + 2] if index + 2 < count else p2 + (p2 - p1)
        steps = max(2, int(math.ceil(np.linalg.norm(p2 - p1) / ROAD_SAMPLE_STEP)))
        for step in range(steps):
            t = step / steps
            samples.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                                  + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not closed:
        samples.append(points[-1])
    return np.array(samples)


def distance_to_roads(x, z, roads):
    """For every terrain point, how far its nearest road edge is. Negative means on the road."""
    best = np.full(x.shape, 1e9)
    flat = np.stack([x.ravel(), z.ravel()], axis=1)
    for road in roads:
        center = road["center"]
        nearest = np.full(len(flat), 1e9)
        for start in range(0, len(center), 64):
            chunk = center[start:start + 64]
            d = np.linalg.norm(flat[:, None, :] - chunk[None, :, :], axis=2).min(axis=1)
            nearest = np.minimum(nearest, d)
        best = np.minimum(best, nearest.reshape(x.shape) - road["width"] / 2)
    return best


def check_roads_are_on_flat_ground(roads, island_radius):
    for road in roads:
        center = road["center"]
        edge = road["width"] / 2 + road["shoulder"]
        radius = np.hypot(center[:, 0], center[:, 1]) + edge
        ratio = radius / outline_radius(np.arctan2(center[:, 1], center[:, 0]), island_radius)
        if ratio.max() > FLAT_UNTIL:
            worst = center[int(ratio.argmax())]
            raise SystemExit(f"Road {road['id']} reaches the beach slope at x={worst[0]:.1f} z={worst[1]:.1f} "
                             f"(ratio {ratio.max():.3f}, level land ends at {FLAT_UNTIL}). Move the road or the coast.")


class HeightSampler:
    def __init__(self, xs, height):
        self.xs = xs
        self.height = height

    def at(self, x, z):
        step = self.xs[1] - self.xs[0]
        fx = np.clip((x - self.xs[0]) / step, 0, len(self.xs) - 1.001)
        fz = np.clip((z - self.xs[0]) / step, 0, len(self.xs) - 1.001)
        ix, iz = int(fx), int(fz)
        tx, tz = fx - ix, fz - iz
        h = self.height
        return ((h[iz, ix] * (1 - tx) + h[iz, ix + 1] * tx) * (1 - tz)
                + (h[iz + 1, ix] * (1 - tx) + h[iz + 1, ix + 1] * tx) * tz)


def ribbon(center, closed, half_width, sampler, offset=0.0):
    """A strip of the given half width following a centre line, lying on the terrain."""
    count = len(center)
    vertices, faces = [], []
    for index in range(count):
        before = center[(index - 1) % count] if closed or index > 0 else center[index]
        after = center[(index + 1) % count] if closed or index < count - 1 else center[index]
        tangent = after - before
        tangent = tangent / max(1e-9, np.linalg.norm(tangent))
        side = np.array([tangent[1], -tangent[0]])
        middle = center[index] + side * offset
        for sign in (-1.0, 1.0):
            p = middle + side * half_width * sign
            vertices.append(to_blender(p[0], sampler.at(p[0], p[1]), p[1]))
    last = count if closed else count - 1
    for index in range(last):
        a = index * 2
        b = ((index + 1) % count) * 2
        faces.append((a, a + 1, b + 1, b))
    return vertices, faces


def dashes(center, closed, sampler, others, length=2.2, gap=5.6, half_width=0.075):
    vertices, faces = [], []
    travelled, next_start = 0.0, gap
    count = len(center)
    for index in range(count - (0 if closed else 1)):
        a, b = center[index], center[(index + 1) % count]
        segment = np.linalg.norm(b - a)
        if travelled + segment >= next_start:
            tangent = (b - a) / max(1e-9, segment)
            side = np.array([tangent[1], -tangent[0]])
            start = a + tangent * (next_start - travelled)
            end = start + tangent * length
            next_start += length + gap
            if not (clear_of_other_roads(start, others) and clear_of_other_roads(end, others)):
                travelled += segment
                continue
            base = len(vertices)
            for point in (start - side * half_width, start + side * half_width, end + side * half_width, end - side * half_width):
                vertices.append(to_blender(point[0], sampler.at(point[0], point[1]), point[1]))
            faces.append((base, base + 1, base + 2, base + 3))
        travelled += segment
    return vertices, faces


# Driving surface and verge colours. Every paved road shares one asphalt, so where two roads overlap at a junction
# nothing shows. The dirt track is drawn under the paved roads.
ASPHALT = ((0.118, 0.120, 0.150), (0.205, 0.200, 0.215))
DIRT = ((0.300, 0.215, 0.140), (0.330, 0.250, 0.170))
EDGE_MARK_INSET = 0.22        # how far inside the asphalt edge the painted edge line runs
EDGE_MARK_HALF_WIDTH = 0.06


def mouth_line(road, roads):
    """The road's centre line, pulled back at any end that finishes on another road, so the line stops at the
    other road's edge. Used to find where this road opens into others."""
    center = road["center"]
    if road["closed"]:
        return center
    keep = np.ones(len(center), dtype=bool)
    for other in roads:
        if other is road:
            continue
        for end in (center[0], center[-1]):
            if np.linalg.norm(other["center"] - end, axis=1).min() < 1.0:
                keep &= np.linalg.norm(center - end, axis=1) > other["width"] / 2
    return center[keep] if keep.any() else center


def clear_of_other_roads(point, others):
    """True when a painted mark at this point would not lie on another road's surface or across its opening."""
    for other in others:
        if np.linalg.norm(other["mouth"] - point, axis=1).min() < other["width"] / 2 + 0.45:
            return False
    return True


def edge_line(center, closed, sampler, others, offset, edge_sign, cuts, half_width=EDGE_MARK_HALF_WIDTH):
    """A painted line along one edge of the road, left out wherever another road joins or crosses, and along a
    rounded corner, where the corner's own curved line takes over."""
    count = len(center)
    vertices, faces = [], []
    previous = None
    for index in range(count + (1 if closed else 0)):
        i = index % count
        before = center[(i - 1) % count] if closed or i > 0 else center[i]
        after = center[(i + 1) % count] if closed or i < count - 1 else center[i]
        tangent = after - before
        tangent = tangent / max(1e-9, np.linalg.norm(tangent))
        side = np.array([tangent[1], -tangent[0]])
        middle = center[i] + side * offset
        if not clear_of_other_roads(middle, others) or any(cut(middle, edge_sign) for cut in cuts):
            previous = None
            continue
        pair = []
        for sign in (-1.0, 1.0):
            p = middle + side * half_width * sign
            pair.append(len(vertices))
            vertices.append(to_blender(p[0], sampler.at(p[0], p[1]), p[1]))
        if previous is not None:
            faces.append((previous[0], previous[1], pair[1], pair[0]))
        previous = pair
    return vertices, faces


# ---- rounded junction corners ----------------------------------------------------------------------------------

CORNER_RADIUS = 4.0           # the curve a road's edge takes into the road it joins
CORNER_LONGEST_RUN = 9.0      # a corner never starts further than this from where the two edges would meet
CORNER_STEPS = 10


def unit(vector):
    return vector / max(1e-9, np.linalg.norm(vector))


def add_shape(vertices, faces, shape):
    base = len(vertices)
    vertices += shape[0]
    faces += [tuple(index + base for index in face) for face in shape[1]]


def lay_flat_shape(points, faces, sampler):
    """Game-space points (x, z) laid on the terrain, with every face wound the way the road ribbons are."""
    wound = []
    for face in faces:
        a, b, c = (points[index] for index in face[:3])
        turns = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])
        wound.append(tuple(face) if turns < 0 else tuple(reversed(face)))
    return [to_blender(p[0], sampler.at(p[0], p[1]), p[1]) for p in points], wound


def round_the_junctions(roads, sampler):
    """Where a road ends on another road, each of its two edges curves into the other road's edge instead of
    meeting it at a point. Every such corner gets an asphalt patch, a verge patch and a curved edge line, and
    the straight edge lines of both roads stop where the curve begins."""
    for road in roads:
        road["corner_surfaces"], road["corner_verges"], road["corner_marks"], road["edge_cuts"] = [], [], [], []
    for road in roads:
        if road["closed"]:
            continue
        center = road["center"]
        for end_index, inward in ((0, 1), (len(center) - 1, -1)):
            end = center[end_index]
            for other in roads:
                if other is road:
                    continue
                line = other["center"]
                gaps = np.linalg.norm(line - end, axis=1)
                nearest = int(gaps.argmin())
                if gaps[nearest] >= 1.0:
                    continue
                count = len(line)
                before = line[(nearest - 1) % count] if other["closed"] or nearest > 0 else line[nearest]
                after = line[(nearest + 1) % count] if other["closed"] or nearest < count - 1 else line[nearest]
                along_other = unit(after - before)
                # Which way this road leaves the junction: towards the first point of it well clear of the other road.
                index = end_index
                while 0 <= index + inward < len(center) and np.linalg.norm(center[index] - end) < other["width"] / 2 + 3.0:
                    index += inward
                away = unit(center[index] - end)
                across_other = np.array([along_other[1], -along_other[0]])
                if away @ across_other < 0:
                    across_other = -across_other
                if away @ across_other < 0.2:
                    continue  # the two roads run almost side by side here; there is no corner to round
                for side in (-1, 1):
                    round_one_corner(road, other, end, away, side, side * inward, along_other, across_other, line[nearest], sampler)


def round_one_corner(road, other, end, away, side, edge_sign, along_other, across_other, anchor, sampler):
    out = np.array([away[1], -away[0]]) * side                    # from this road's middle towards the edge
    onward = along_other if along_other @ out > 0 else -along_other  # along the other road, away from this one

    def edges_meet(inset_here, inset_there):
        start = end + out * (road["width"] / 2 + inset_here)
        reach = (other["width"] / 2 + inset_there - (start - anchor) @ across_other) / (away @ across_other)
        return start + away * reach

    corner = edges_meet(0.0, 0.0)
    half_angle = math.acos(float(np.clip(away @ onward, -1.0, 1.0))) / 2
    if half_angle < 0.05 or half_angle > math.pi / 2 - 0.05:
        return
    run = min(CORNER_RADIUS / math.tan(half_angle), CORNER_LONGEST_RUN)
    radius = run * math.tan(half_angle)
    between = unit(away + onward)
    middle = corner + between * (radius / math.sin(half_angle))
    first = math.atan2(*(corner + away * run - middle)[::-1])
    last = math.atan2(*(corner + onward * run - middle)[::-1])
    sweep = math.atan2(math.sin(last - first), math.cos(last - first))

    def curve(at_radius):
        return [middle + at_radius * np.array([math.cos(first + sweep * step / CORNER_STEPS), math.sin(first + sweep * step / CORNER_STEPS)])
                for step in range(CORNER_STEPS + 1)]

    def fan(at_radius):
        # From a point just inside the junction out to the curve, so the patch overlaps the roads it joins.
        points = [corner - between * 0.5] + curve(at_radius)
        return lay_flat_shape(points, [(0, index, index + 1) for index in range(1, CORNER_STEPS + 1)], sampler)

    road["corner_surfaces"].append(fan(radius))
    verge = min(road["shoulder"], other["shoulder"])
    # A dirt track has no kerb to curve; its worn mouth is the surface patch alone.
    if radius - verge > 0.2 and road["hierarchy"] != "dirt":
        road["corner_verges"].append(fan(radius - verge))

    # The straight edge lines of both roads give way to the curve between its two ends.
    def on_this_road(point, sign):
        return sign == edge_sign and (point - corner) @ away < run and np.linalg.norm(point - corner) < run + road["width"] + 4

    def on_the_other_road(point, sign):
        beside = (point - anchor) @ across_other
        return (0 < beside < other["width"] / 2 + 0.5 and -(road["width"] + 1.0) < (point - corner) @ onward < run
                and np.linalg.norm(point - corner) < run + road["width"] + 4)

    road["edge_cuts"].append(on_this_road)
    other["edge_cuts"].append(on_the_other_road)

    if road["hierarchy"] != "dirt" and other["hierarchy"] != "dirt":
        # The curved edge line, with a short straight tail at each end that laps over the straight lines.
        tail = ROAD_SAMPLE_STEP + 0.2
        inner = curve(radius + EDGE_MARK_INSET - EDGE_MARK_HALF_WIDTH)
        outer = curve(radius + EDGE_MARK_INSET + EDGE_MARK_HALF_WIDTH)
        inner = [inner[0] + away * tail] + inner + [inner[-1] + onward * tail]
        outer = [outer[0] + away * tail] + outer + [outer[-1] + onward * tail]
        points = [point for pair in zip(inner, outer) for point in pair]
        faces = [(2 * index, 2 * index + 1, 2 * index + 3, 2 * index + 2) for index in range(len(inner) - 1)]
        road["corner_marks"].append(lay_flat_shape(points, faces, sampler))


def build_road(road, others, sampler):
    paved = road["hierarchy"] != "dirt"
    surface_colour, shoulder_colour = ASPHALT if paved else DIRT
    half = road["width"] / 2
    center, closed = road["center"], road["closed"]

    vertices, faces = ribbon(center, closed, half + road["shoulder"], sampler)
    for shape in road["corner_verges"]:
        add_shape(vertices, faces, shape)
    shoulder = make_object(f"road_{road['id']}_shoulder", vertices, faces, material("road_verge" if paved else "road_dirt_verge", shoulder_colour))
    shoulder["paved"] = 1 if paved else 0

    vertices, faces = ribbon(center, closed, half, sampler)
    for shape in road["corner_surfaces"]:
        add_shape(vertices, faces, shape)
    surface = make_object(f"road_{road['id']}_surface", vertices, faces, material("road_asphalt" if paved else "road_dirt", surface_colour))
    surface["paved"] = 1 if paved else 0
    surface["road_id"] = road["id"]
    surface["hierarchy"] = road["hierarchy"]
    surface["width"] = road["width"]
    surface["closed"] = 1 if closed else 0
    surface["centerline"] = [round(float(value), 3) for point in center for value in point]

    if paved:
        vertices, faces = dashes(center, closed, sampler, others)
        for sign in (-1.0, 1.0):
            edge_vertices, edge_faces = edge_line(center, closed, sampler, others, sign * (half - EDGE_MARK_INSET), sign, road["edge_cuts"])
            add_shape(vertices, faces, (edge_vertices, edge_faces))
        for shape in road["corner_marks"]:
            add_shape(vertices, faces, shape)
        marks = make_object(f"road_{road['id']}_marks", vertices, faces, material("road_mark", (0.82, 0.74, 0.58)))
        marks["paved"] = 1


# ---- stops -----------------------------------------------------------------------------------------------------

def distance_to_line(point, line, closed):
    """How far a point is from a line of joined points."""
    starts = line if closed else line[:-1]
    ends = np.roll(line, -1, axis=0) if closed else line[1:]
    spans = ends - starts
    share = np.clip(((point - starts) * spans).sum(axis=1) / np.maximum(1e-9, (spans * spans).sum(axis=1)), 0.0, 1.0)
    return float(np.linalg.norm(starts + spans * share[:, None] - point, axis=1).min())


def plan_stops(zones, roads, island_radius):
    """Where each built stop stands and which way it faces: on its place from worldData.js, its front to the
    nearest paved road. The plot is also made level, by widening the stop's place to cover it."""
    sites = []
    for zone in zones:
        entry = STOP_BUILDERS.get(zone["id"])
        if not entry:
            continue
        faced = [road for road in roads if entry.get("faces") == "any" or road["hierarchy"] != "dirt"]
        origin = np.array([zone["x"], zone["z"]], dtype=float)
        road = min(faced, key=lambda road: np.linalg.norm(road["center"] - origin, axis=1).min())
        nearest = road["center"][int(np.linalg.norm(road["center"] - origin, axis=1).argmin())]
        front = unit(nearest - origin)
        stop = entry["build"]()
        # Dirt holds the car to about a third of its speed on a road. That belongs at the end of a dirt track; in
        # the grounds of a stop on a paved road it reads as the car failing whenever it nears a building.
        if stop.surfaces and road["hierarchy"] != "dirt":
            raise SystemExit(f"The stop {zone['id']} stands on a paved road and marks ground as {sorted(set(stop.surfaces.values()))}: "
                             f"{sorted(stop.surfaces)}. Only a stop on a dirt track lays ground that slows the car.")
        # No grass grows through an apron: its whole run, out to the road's verge, is kept clear.
        to_verge = np.linalg.norm(nearest - origin) - road["width"] / 2 - road["shoulder"]
        for _, x0, x1, z_near, _ in stop.aprons:
            stop.keep_clear(x0 - 0.4, x1 + 0.4, z_near, to_verge + 1.5)
        reach = stop.reach()
        edge = (np.hypot(*origin) + reach) / outline_radius(math.atan2(origin[1], origin[0]), island_radius)
        if edge > FLAT_UNTIL:
            raise SystemExit(f"The stop {zone['id']} reaches the beach slope (ratio {edge:.3f}, level land ends at {FLAT_UNTIL}). Move it or make it smaller.")
        zone["radius"] = max(zone["radius"], reach)
        sites.append({"id": zone["id"], "stop": stop, "x": origin[0], "z": origin[1], "front": front,
                      "right": np.array([front[1], -front[0]]), "turn": math.atan2(front[0], front[1])})
    return sites


def build_stop(site, roads, sampler):
    stop = site["stop"]
    origin = np.array([site["x"], site["z"]])
    ground = sampler.at(origin[0], origin[1])

    def on_island(x, z):
        return origin + site["right"] * x + site["front"] * z

    # Everything the sun lights is one object, coloured point by point; each glowing colour is its own.
    lit_points, lit_faces, lit_colours = [], [], []
    for name, (points, faces) in stop.shapes.items():
        placed = []
        for x, y, z in points:
            p = on_island(x, z)
            placed.append(to_blender(p[0], ground + y, p[1]))
        if stop.colours[name]["glow"] is not None:
            make_stop_object(f"stop_{stop.id}_{name}", placed, faces, stop, name, closed=True)
            continue
        base = len(lit_points)
        lit_points += placed
        lit_faces += [tuple(index + base for index in face) for face in faces]
        lit_colours += [stop.colours[name]["colour"]] * len(placed)
    lit = make_coloured_object(f"stop_{stop.id}_lit", lit_points, lit_faces, lit_colours, smooth=False)
    lit["stop"] = stop.id
    turn_faces_outwards(lit)

    # Each colour of ground is one object: its patches, paths and aprons, as corners in the stop's own space and faces.
    flat = {}

    def lay(name, corners, faces):
        held_corners, held_faces = flat.setdefault(name, ([], []))
        base = len(held_corners)
        held_corners += corners
        held_faces += [tuple(index + base for index in face) for face in faces]

    for name, outlines in stop.patches.items():
        for outline in outlines:
            corners, triangles = stop_kit.triangulate(outline)
            lay(name, *stop_kit.subdivide(corners, triangles, GROUND_PATCH_STEP))
    for name, runs in stop.paths.items():
        for points, width in runs:
            lay(name, *stop_kit.strip(points, width, GROUND_PATCH_STEP))
    paved = [road for road in roads if road["hierarchy"] != "dirt"]
    for name, x0, x1, z_near, edge in stop.aprons:
        columns = max(1, int(math.ceil((x1 - x0) / GROUND_PATCH_STEP)))
        # The plot is level, so a few rows carry an apron to the road; a kerb line is one row.
        rows = 3 if edge is None else 1
        grid = []
        for c in range(columns + 1):
            x = x0 + (x1 - x0) * c / columns
            # March towards the road until the edge of its verge.
            z = z_near
            while min(distance_to_line(on_island(x, z + 0.05), road["center"], road["closed"]) - road["width"] / 2 - road["shoulder"] for road in paved) > 0.06:
                z += 0.05
                if z > z_near + 60:
                    raise SystemExit(f"The stop {stop.id} has no road in front of its apron at x={x:.1f}.")
            if z - z_near < 0.5:
                raise SystemExit(f"The stop {stop.id} stands too close to the road for an apron at x={x:.1f}.")
            start = z_near if edge is None else z - edge
            grid.append([(x, start + (z - start) * r / rows) for r in range(rows + 1)])
        lay(name, [corner for column in grid for corner in column],
            [(c * (rows + 1) + r, c * (rows + 1) + r + 1, (c + 1) * (rows + 1) + r + 1, (c + 1) * (rows + 1) + r)
             for c in range(len(grid) - 1) for r in range(rows)])
    for name, (corners, faces) in flat.items():
        points = []
        for x, z in corners:
            p = on_island(x, z)
            points.append(to_blender(p[0], sampler.at(p[0], p[1]), p[1]))
        # The number says which ground lies over which where two of a stop's surfaces overlap.
        laid = make_stop_object(f"stop_{stop.id}_{name}_flush", points, faces, stop, name, closed=False)
        laid["flush"] = 1 + stop.ground_order.index(name)
        laid["surface"] = stop.surfaces.get(name, "paved")

    boxes = []
    for centre, size, yaw in stop.solids:
        p = on_island(centre[0], centre[2])
        boxes += [round(float(value), 3) for value in (p[0], ground + centre[1], p[1], size[0], size[1], size[2], site["turn"] + yaw)]
    holder = bpy.data.objects.new(f"stop_{stop.id}_solids", None)
    bpy.context.scene.collection.objects.link(holder)
    holder["boxes"] = boxes
    holder["place"] = [round(float(origin[0]), 3), round(float(ground), 3), round(float(origin[1]), 3), round(float(site["turn"]), 4)]
    for name, (centre, size, yaw) in stop.marks.items():
        p = on_island(centre[0], centre[2])
        holder[f"mark_{name}"] = [round(float(value), 3) for value in (p[0], ground + centre[1], p[1], site["turn"] + yaw, size[0], size[1])]
    print(f"island: stop {stop.id}: {stop.triangles()} triangles, {len(stop.solids)} solid boxes, faces the road at {site['turn']:.2f} rad")


def make_stop_object(name, points, faces, stop, colour_name, closed):
    colour = stop.colours[colour_name]
    # Materials are shared by name, so the name carries the stop: two stops may both call a colour "wall".
    obj = make_object(name, points, faces, material(f"stop_{stop.id}_{colour_name}", colour["colour"]))
    obj["stop"] = stop.id
    if colour["glow"] is not None:
        obj["glow"] = colour["glow"]
    if closed:
        turn_faces_outwards(obj)
    return obj


def turn_faces_outwards(obj):
    """Every shape of a stop is a closed shell, so this turns each of its faces outwards."""
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")


# ---- trees, palms and rocks ------------------------------------------------------------------------------------

SCENERY_SQUARES = 3          # the scenery is cut into this many squares each way, so a view draws only what it holds


class Surveyor:
    """Answers what scenery.plan asks about a point of the island."""

    def __init__(self, layout, roads, sites, sampler):
        self.roads, self.sampler, self.radius = roads, sampler, layout["islandRadius"]
        self.sites = []
        for site in sites:
            clear = site["stop"].clear
            x0, x1 = min(r[0] for r in clear), max(r[1] for r in clear)
            z0, z1 = min(r[2] for r in clear), max(r[3] for r in clear)
            origin = np.array([site["x"], site["z"]])
            # Places a tree may stand: a loose belt behind the stop, two deep, and beside it only towards its
            # back, so nothing stands between the road and its front. scenery.plan uses some of them, not all.
            local = [(x, z0 - 3.5) for x in np.arange(x0 - 2.0, x1 + 2.0, 5.0)]
            local += [(x, z0 - 10.0) for x in np.arange(x0 - 6.0, x1 + 6.0, 6.0)]
            for x in (x0 - 4.5, x1 + 4.5, x0 - 10.0, x1 + 10.0):
                local += [(x, z) for z in np.arange(z0 + 1.0, z0 + (z1 - z0) * 0.4, 6.0)]
            self.sites.append({**site, "backdrop": [tuple(origin + site["right"] * x + site["front"] * z) for x, z in local]})
        # A place with nothing built on it still keeps its ground: the start.
        self.places = [(zone["x"], zone["z"], zone["radius"] + 4.0) for zone in layout["zones"] if zone["id"] not in STOP_BUILDERS]

    def ratio(self, x, z):
        return float(coast_ratio(np.float64(x), np.float64(z), self.radius))

    def waterline(self, angle):
        return float(outline_radius(np.float64(angle), self.radius))

    def hill(self, x, z):
        return float(self.sampler.at(x, z))

    def road_gap(self, x, z):
        point = np.array([x, z])
        return min(distance_to_line(point, road["center"], road["closed"]) - road["width"] / 2 - road["shoulder"] for road in self.roads)

    def taken(self, x, z, margin):
        point = np.array([x, z])
        for site in self.sites:
            offset = point - np.array([site["x"], site["z"]])
            across_plot, along_plot = offset @ site["right"], offset @ site["front"]
            if any(x0 - margin <= across_plot <= x1 + margin and z0 - margin <= along_plot <= z1 + margin for x0, x1, z0, z1 in site["stop"].clear):
                return True
            # Nor on, or hard against, ground the stop has laid.
            if site["stop"].ground_corners():
                xs, zs = zip(*site["stop"].ground_corners())
                if min(xs) - margin <= across_plot <= max(xs) + margin and min(zs) - margin <= along_plot <= max(zs) + margin:
                    return True
        return any(math.hypot(x - px, z - pz) < reach + margin for px, pz, reach in self.places)

    def along(self, road, spacing, offset):
        """Points every `spacing` metres along a road, `offset` metres to the side its lamps stand on."""
        center = road["center"]
        count = len(center)
        travelled, wanted = 0.0, spacing / 2
        for index in range(count - (0 if road["closed"] else 1)):
            a, b = center[index], center[(index + 1) % count]
            segment = np.linalg.norm(b - a)
            while travelled + segment >= wanted:
                tangent = (b - a) / max(1e-9, segment)
                side = np.array([tangent[1], -tangent[0]])
                point = a + tangent * (wanted - travelled) + side * offset
                yield float(point[0]), float(point[1])
                wanted += spacing
            travelled += segment


def build_scenery(surveyor, sampler):
    pieces = scenery.plan(surveyor)
    # The trees a stop plants as part of its own design stand with the island's, so they look and behave alike.
    for site in surveyor.sites:
        for kind, x, z, size in site["stop"].trees:
            p = np.array([site["x"], site["z"]]) + site["right"] * x + site["front"] * z
            pieces.append(scenery.planted(kind, float(p[0]), float(p[1]), size))
    squares = {}
    for item in pieces:
        column = min(SCENERY_SQUARES - 1, int((item["x"] + SPAN / 2) / (SPAN / SCENERY_SQUARES)))
        row = min(SCENERY_SQUARES - 1, int((item["z"] + SPAN / 2) / (SPAN / SCENERY_SQUARES)))
        squares.setdefault(row * SCENERY_SQUARES + column, []).append(item)
    counts = {}
    for number, items in sorted(squares.items()):
        points, faces, colours, boxes = [], [], [], []
        for item in items:
            piece, ground = item["piece"], sampler.at(item["x"], item["z"])
            c, s = math.cos(item["turn"]), math.sin(item["turn"])
            base = len(points)
            for x, y, z in piece.points:
                points.append(to_blender(item["x"] + x * c + z * s, ground + y, item["z"] - x * s + z * c))
            faces += [tuple(index + base for index in face) for face in piece.faces]
            colours += piece.colours
            if piece.solid:
                centre, size = piece.solid
                boxes += [round(float(v), 3) for v in (item["x"], ground + centre[1], item["z"], size[0], size[1], size[2], item["turn"])]
            counts[item["kind"]] = counts.get(item["kind"], 0) + 1
        make_coloured_object(f"scenery_{number}", points, faces, colours, smooth=True)
        holder = bpy.data.objects.new(f"scenery_{number}_solids", None)
        bpy.context.scene.collection.objects.link(holder)
        holder["boxes"] = boxes
    triangles = sum(len(face) - 2 for item in pieces for face in item["piece"].faces)
    print(f"island: scenery: {', '.join(f'{count} {kind}' for kind, count in sorted(counts.items()))}; {triangles} triangles")


# ---- street lamps --------------------------------------------------------------------------------------------

LAMP_SPACING = 34.0          # metres between lamps along a road
LAMP_FROM_ROAD_EDGE = 0.9    # how far outside the verge a post stands
LAMP_CLEAR_OF_JUNCTION = 11.0


def tapered_column(y0, y1, r0, r1, sides=8):
    vertices, faces = [], []
    for y, r in ((y0, r0), (y1, r1)):
        for index in range(sides):
            angle = index / sides * math.tau
            vertices.append((math.cos(angle) * r, y, math.sin(angle) * r))
    for index in range(sides):
        after = (index + 1) % sides
        faces.append((index, sides + index, sides + after, after))
    faces.append(tuple(range(sides - 1, -1, -1)))
    faces.append(tuple(range(sides, sides * 2)))
    return vertices, faces


def block(center, size):
    cx, cy, cz = center
    hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
    vertices = [(cx + sx * hx, cy + sy * hy, cz + sz * hz) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return vertices, faces


def build_lamp():
    """A plain street lamp: a foot, a slim post, an arm reaching over the road and a lantern hanging from it."""
    metal_parts = [
        tapered_column(0.0, 0.28, 0.17, 0.12),
        tapered_column(0.28, 4.05, 0.085, 0.055),
        block((0.0, 4.1, 0.72), (0.09, 0.09, 1.6)),
        block((0.0, 4.02, 1.5), (0.5, 0.1, 0.62)),
    ]
    glass_parts = [block((0.0, 3.9, 1.5), (0.38, 0.14, 0.5))]
    vertices, faces, face_materials = [], [], []
    for material_index, parts in enumerate((metal_parts, glass_parts)):
        for part_vertices, part_faces in parts:
            base = len(vertices)
            vertices += [to_blender(*vertex) for vertex in part_vertices]
            faces += [tuple(index + base for index in face) for face in part_faces]
            face_materials += [material_index] * len(part_faces)
    lamp = make_object("lamp", vertices, faces, material("lamp_metal", (0.06, 0.06, 0.08)))
    lamp.data.materials.append(material("lamp_glass", (1.0, 0.8, 0.5)))
    for polygon, material_index in zip(lamp.data.polygons, face_materials):
        polygon.material_index = material_index
    # Some of the hand-listed faces wind inwards; this turns every face outwards.
    bpy.context.view_layer.objects.active = lamp
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def on_a_stop(point, sites):
    """True when a point lies on the plot of a built stop."""
    for site in sites:
        offset = point - np.array([site["x"], site["z"]])
        x, z = offset @ site["right"], offset @ site["front"]
        if any(x0 <= x <= x1 and z0 <= z <= z1 for x0, x1, z0, z1 in site["stop"].clear):
            return True
    return False


def place_lamps(roads, sites):
    """Lamps stand along one side of every paved road, evenly spaced, and keep clear of junctions and of the
    plots of built stops, where one would stand in the way in."""
    places = []
    for road in roads:
        if road["hierarchy"] == "dirt":
            continue
        others = [other for other in roads if other is not road]
        center = road["center"]
        count = len(center)
        travelled, next_lamp = 0.0, LAMP_SPACING / 2
        for index in range(count - (0 if road["closed"] else 1)):
            a, b = center[index], center[(index + 1) % count]
            segment = np.linalg.norm(b - a)
            if travelled + segment >= next_lamp:
                tangent = (b - a) / max(1e-9, segment)
                side = np.array([tangent[1], -tangent[0]])
                on_road = a + tangent * (next_lamp - travelled)
                post = on_road + side * (road["width"] / 2 + road["shoulder"] + LAMP_FROM_ROAD_EDGE)
                next_lamp += LAMP_SPACING
                near_other = min(np.linalg.norm(other["center"] - on_road, axis=1).min() for other in others)
                on_another = any(np.linalg.norm(other["center"] - post, axis=1).min() < other["width"] / 2 + other["shoulder"] + 0.6 for other in others)
                if near_other >= LAMP_CLEAR_OF_JUNCTION and not on_another and not on_a_stop(post, sites):
                    toward_road = on_road - post
                    places += [round(float(post[0]), 3), round(float(post[1]), 3), round(math.atan2(toward_road[0], toward_road[1]), 4)]
            travelled += segment
    holder = bpy.data.objects.new("lamp_places", None)
    bpy.context.scene.collection.objects.link(holder)
    holder["places"] = places
    print(f"island: {len(places) // 3} lamps")


# ---- Blender objects -----------------------------------------------------------------------------------------

def to_blender(x, y, z):
    """Game space has y up and z towards the viewer. Blender has z up; the exporter turns it back."""
    return (float(x), float(-z), float(y))


def material(name, colour):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    created = bpy.data.materials.new(name)
    created.use_nodes = True
    shader = created.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*colour, 1.0)
    shader.inputs["Roughness"].default_value = 0.9
    return created


def make_object(name, vertices, faces, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def make_coloured_object(name, vertices, faces, colours, smooth):
    """An object whose colour is written on its points, so parts of many colours are still one object."""
    obj = make_object(name, vertices, faces, material("painted", (1.0, 1.0, 1.0)))
    attribute = obj.data.color_attributes.new(name="colour", type="FLOAT_COLOR", domain="POINT")
    attribute.data.foreach_set("color", np.array([(*colour, 1.0) for colour in colours], dtype=np.float32).ravel())
    obj.data.color_attributes.active_color = attribute
    for polygon in obj.data.polygons:
        polygon.use_smooth = smooth
    return obj


def build_ground(x, z, height, data):
    rows, cols = x.shape
    vertices = [to_blender(x[r, c], height[r, c], z[r, c]) for r in range(rows) for c in range(cols)]
    faces = []
    for r in range(rows - 1):
        for c in range(cols - 1):
            a = r * cols + c
            # Wound so the face normal points up in game space.
            faces.append((a, a + cols, a + cols + 1, a + 1))
    ground = make_object("ground", vertices, faces, material("ground", (0.2, 0.45, 0.2)))
    ground["grid"] = GRID
    ground["span"] = SPAN
    ground["water_y"] = WATER_Y
    attribute = ground.data.color_attributes.new(name="terrain", type="FLOAT_COLOR", domain="POINT")
    attribute.data.foreach_set("color", data.reshape(-1, 4).astype(np.float32).ravel())
    ground.data.color_attributes.active_color = attribute
    for polygon in ground.data.polygons:
        polygon.use_smooth = True
    return ground


def export(path):
    wanted = {
        "filepath": path,
        "export_format": "GLB",
        "export_extras": True,
        "export_yup": True,
        "export_apply": True,
        "export_normals": True,
        "export_texcoords": False,
        "export_materials": "EXPORT",
        "export_vertex_color": "ACTIVE",
        "export_all_vertex_colors": False,
        "export_active_vertex_color_when_no_material": True,
        "export_cameras": False,
        "export_lights": False,
        "export_animations": False,
    }
    known = {prop.identifier for prop in bpy.ops.export_scene.gltf.get_rna_type().properties}
    skipped = sorted(set(wanted) - known)
    if skipped:
        print(f"island: this Blender's glTF exporter has no option named {', '.join(skipped)}")
    bpy.ops.export_scene.gltf(**{key: value for key, value in wanted.items() if key in known})


main()
