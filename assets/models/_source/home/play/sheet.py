# ABOUTME: Lays every face out on the sheet of light, as large as it matters, and never thinner than a dot can see. Small things have one place for their top and one for each side, round ones a strip all round, long thin ones a strip from end to end, and what only colours a wall is shown in the light of that wall.
# ABOUTME: What has no weight (what nobody reaches, far roofs) shares a few tiles that say how bright the sky and the sun are on a face that looks that way.
import math, time
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.geometry import normal
from mathutils.bvhtree import BVHTree
from kit import LAMPS, THIN

DOTS, GAP, TILE, SIDES = 2.4, 2.4, 8, 16            # the least width of a face on the sheet; the gap between two; how large a tile is; and how many ways round the compass a wall may look
STREET, YARD, BACKWALL = Vector((0, -3, 1.5)), Vector((6.5, 13, 1.5)), 9.2          # the middle of what lies before the house and behind it, and where the inner face of its back wall is, in Blender's axes
SHADES = {}          # what lay_out leaves for cleaning the light: how dark each piece is in the picture the denoiser goes by, and which strips are narrow


def lay_out(o, size, others=()):
    """others: the faces of the other set, the house's for the street and the other way round. They get no light here, but they stand before some of these."""
    mesh = o.data; light = mesh.uv_layers.new(name='light'); mesh.uv_layers.active = light; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); t = time.time(); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); print(f'unwrapped in {time.time() - t:.0f}s')
    bm = bmesh.new(); bm.from_mesh(mesh); bm.faces.ensure_lookup_table(); bm.verts.index_update(); uv = bm.loops.layers.uv['light']; dens = bm.faces.layers.float['dens']; done, islands, bare = set(), [], []
    flat = laid_flat(bm); follows, alike, places, balls, drums, rods = followers(bm, others, flat)
    rod_of = {f.index: k for k, (some, _, _) in enumerate(rods) for f in some}
    # What lies on something that has no light of its own for this face shares what that one has.
    for i, base in list(flat.items()):
        if base.index in rod_of: rods[rod_of[base.index]][0].append(bm.faces[i]); del flat[i]
        elif base.index in follows or base.index in alike: follows[i] = follows.get(base.index, base.index); del flat[i]
    for ball in balls: unroll(ball, uv, follows)
    for side, line in drums: unwind(side, uv, line)
    laid, lent = {}, {*follows.values(), *alike}; done |= {*follows, *flat, *(f.index for some, _, _ in rods for f in some)}
    for k, (_, chosen, along) in enumerate(rods): lay_along(chosen, along, uv); islands.append(measured(chosen, uv, dens, k))
    for start in bm.faces:
        if start.index in done: continue
        if start[dens] <= 0: done.add(start.index); bare.append(start); continue
        stack, island = [start], []; done.add(start.index)
        while stack:
            f = stack.pop(); island.append(f)
            for loop in f.loops:
                other = loop.link_loop_radial_next; g = other.face
                if g is f or g.index in done or g[dens] <= 0 or f.index in lent or g.index in lent: continue          # whoever lends its light has a piece of its own: beside a narrow edge that runs the other way it would be too thin for a dot
                a, b = loop[uv].uv, loop.link_loop_next[uv].uv; c, d = other[uv].uv, other.link_loop_next[uv].uv
                if ((a - d).length < 1e-6 and (b - c).length < 1e-6) or ((a - c).length < 1e-6 and (b - d).length < 1e-6): done.add(g.index); stack.append(g)
        islands.append(measured(island, uv, dens))
    wide, much = np.array([i[6] for i in islands]), np.array([i[1] for i in islands])
    def dots_of(d): return np.minimum(np.maximum(wide * much[:, None] * d, DOTS), size * 0.45)
    # As many dots to the metre as still fit.
    low, high, where, t = 4.0, 400.0, None, time.time()
    for _ in range(12): m = math.sqrt(low * high); got = on_shelves(dots_of(m) + GAP, size, size - TILE); low, high, where = (m, high, got) if got else (low, m, where)
    if not where: raise SystemExit(f'{len(islands)} pieces do not fit onto a sheet of {size} dots')
    dots = dots_of(low); print(f'{low:.1f} dots to the metre at full weight, {len(islands)} islands, {len(bare)} faces without a place of their own, {len(follows)} that share one, {len(flat)} that lie flat on another; laid out in {time.time() - t:.0f}s, {100 * (dots + GAP).prod(1).sum() / size ** 2:.0f} % of the sheet is used')
    lend_nothing = []; r = np.random.default_rng(1); shades = SHADES['sheet'] = np.ones((size, size), 'f4'); SHADES['narrow'], SHADES['strips'] = [], []
    for (island, s, k, mid, turn, least, real, rod), p, at, lies in zip(islands, dots, *where):
        (x, y), (w, h) = at.astype(int), np.ceil((p[::-1] if lies else p) + GAP).astype(int); shades[y:y + h, x:x + w] = r.uniform(0.35, 1.0)
        if min(w, h) <= 6 < max(w, h):
            SHADES['narrow'].append((x, y, w, h))
            if rod is None: SHADES['strips'].append((x, y, w, h, [f.index for f in island]))
        by = p / real * k          # from the sheet as it is to dots, each way by itself
        def on_sheet(q): q = ((np.array(q) - mid) @ turn - least) * by; return ((q[::-1] if lies else q) + at + GAP / 2) / size
        for f in island:
            for loop in f.loops: loop[uv].uv = on_sheet(loop[uv].uv[:])
        if rod is not None:
            some, chosen, along = rods[rod]; t = [v.co.dot(along) for f in chosen for v in f.verts]
            for f in some: laid[f.index] = [on_sheet((min(max(loop.vert.co.dot(along), min(t)), max(t)), NARROW / 2)) for loop in f.loops]; f in chosen or lend_nothing.append(f.index)
    for i, base in flat.items():
        # The three corners of the wall's face that span the most, and from them where any place in its plane lies on the sheet.
        loops = list(base.loops); a = loops[0]; b = max(loops, key=lambda q: (q.vert.co - a.vert.co).length); u = b.vert.co - a.vert.co; c = max(loops, key=lambda q: (q.vert.co - a.vert.co).cross(u).length); v = c.vert.co - a.vert.co; uu, vv, m = u.dot(u), v.dot(v), u.dot(v)
        for loop in bm.faces[i].loops: d = loop.vert.co - a.vert.co; du, dv = d.dot(u), d.dot(v); loop[uv].uv = a[uv].uv + ((b[uv].uv - a[uv].uv) * (du * vv - dv * m) + (c[uv].uv - a[uv].uv) * (dv * uu - du * m)) / (uu * vv - m * m)
    keep, lying = {f.index for f in bare}, sorted(flat); bm.to_mesh(mesh); bm.free()
    n = len(mesh.loops); pos = np.empty(n * 2, 'f4'); light = mesh.uv_layers['light']; light.uv.foreach_get('vector', pos); pos = pos.reshape(-1, 2); face = np.empty(n, 'i4'); starts, totals = np.empty(len(mesh.polygons), 'i4'), np.empty(len(mesh.polygons), 'i4'); mesh.polygons.foreach_get('loop_start', starts); mesh.polygons.foreach_get('loop_total', totals)
    for i, (a, b) in enumerate(zip(starts, totals)): face[a:a + b] = i
    if keep:
        way = np.empty(len(mesh.polygons) * 3, 'f4'); mesh.polygons.foreach_get('normal', way); tile = np.array([tile_of(*w) for w in way.reshape(-1, 3)]); tiled = np.isin(face, list(keep)); pos[tiled, 0] = (tile[face[tiled]] + 0.5) * TILE / size; pos[tiled, 1] = 1 - TILE / 2 / size
    def lends(i):
        """Where on the sheet a face lends its light: its middle, or a third of the way along its longest edge."""
        a, b = starts[i], totals[i]; middle = pos[a:a + b].mean(0)
        if i not in places: return middle
        k, way = longest([mesh.vertices[mesh.loops[q].vertex_index].co for q in range(a, a + b)]); return middle + (pos[a + (k + 1) % b] - pos[a + k]) * way * places[i]
    even = {i: lends(i) for i in {*follows.values(), *alike}}
    for i, first in follows.items(): pos[starts[i]:starts[i] + totals[i]] = even[first]
    # What lies flat on a wall is not computed: it is shown in the light that the wall has there.
    baked = pos.copy()
    for i in (*lying, *lend_nothing): baked[starts[i]:starts[i] + totals[i]] = pos[starts[i]]
    light.uv.foreach_set('vector', baked.ravel())
    # What the page gets. The face that lends its light keeps its place on the sheet, or nothing would be computed for it, but on a round body it is shown as even as the others, or it would stand out as a patch.
    for i in alike: pos[starts[i]:starts[i] + totals[i]] = even[i]
    # A rod shows the middle of its strip, all round the same and from one end to the other as it was computed.
    for i, line in laid.items(): pos[starts[i]:starts[i] + totals[i]] = line
    mesh.uv_layers.new(name='shown').uv.foreach_set('vector', pos.ravel()); mesh.uv_layers.active = mesh.uv_layers['light']


def cut_marks(faces):
    """Cuts what only colours a wall (THIN) where one piece of that wall ends and the next begins: each piece has a place of its own on the sheet. faces: as kit.py keeps them. Gives them back with the pieces in the place of what was cut."""
    rest, corners, sides, bodies, beside, count = [f for f in faces if f['number'] != THIN], [], [], {}, {}, [0]
    for i, f in enumerate(rest): sides.append(range(len(corners), len(corners) + len(f['v']))); corners += f['v']; bodies.setdefault(f['group'], []).append(i)
    tree = BVHTree.FromPolygons(corners, sides); pairs = lambda some: zip(some, some[1:] + some[:1]); edge = lambda a, b: (min(a, b), max(a, b))
    def under(p, n): _, way, i, _ = tree.ray_cast(p + n * 0.001, -n, 0.025); return i if i is not None and way.dot(n) > 0.9995 else None
    def goes_on(i, a, b, n):
        """Whether the wall goes on in the same plane beyond this edge of its face i."""
        group = rest[i]['group']
        if group not in beside:
            beside[group] = {}
            for k in bodies[group]: [beside[group].setdefault(edge(*e), []).append(k) for e in pairs(list(rest[k]['ids']))]
        return any(k != i and normal(rest[k]['v']).dot(n) > 0.9995 for k in beside[group][edge(a, b)])
    def border(f):
        """An outer edge of the wall behind this face that runs across the face: a place on it, and the way across."""
        v = f['v']; n, middle = normal(v), sum(v, Vector()) / len(v)
        for i in {under(p.lerp(middle, 0.01), n) for p in v} - {None}:
            for (a, one), (b, two) in pairs(list(zip(rest[i]['ids'], rest[i]['v']))):
                along = (two - one).normalized(); across = along.cross(n); far, on = [(p - one).dot(across) for p in v], [(p - one).dot(along) for p in v]
                if min(far) < -0.004 and max(far) > 0.004 and max(on) > 0 and min(on) < (two - one).length and not goes_on(i, a, b, n): return one, across
    def halves(f, at, across):
        far, uv = [(p - at).dot(across) for p in f['v']], f['uv'] or [(0, 0)] * len(f['v']); new = {}
        for s in (1, -1):
            v, t, ids = [], [], []
            for k, j in pairs(list(range(len(far)))):
                if far[k] * s >= 0: v.append(f['v'][k]); t.append(uv[k]); ids.append(f['ids'][k])
                if far[k] * far[j] < 0:
                    q = far[k] / (far[k] - far[j]); v.append(f['v'][k].lerp(f['v'][j], q)); t.append(tuple(x + (y - x) * q for x, y in zip(uv[k], uv[j])))
                    if (k, j) not in new: count[0] += 1; new[k, j] = f'cut{count[0]}'
                    ids.append(new[k, j])
            if len(v) > 2: yield {**f, 'v': v, 'ids': ids, 'uv': t if f['uv'] else f['uv']}
    out = []
    for f in faces:
        todo = [f] if f['number'] == THIN else []
        if not todo: out.append(f)
        while todo:
            g = todo.pop(); found = border(g)
            if found: todo += halves(g, *found)
            else: out.append(g)
            if len(todo) > 500: raise SystemExit('a mark on a wall is cut again and again')
    return out


def measured(island, uv, dens, rod=None):
    """What the packing has to know of some faces that lie side by side on the sheet: how much light they get, how much larger they are in the place, how they are turned to lie straight, and their long way and short way in metres."""
    area = max(sum(f.calc_area() for f in island), 1e-12); s = sum(f[dens] * f.calc_area() for f in island) / area; pts = np.array([loop[uv].uv[:] for f in island for loop in f.loops]); on = max(sum(abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1]))) / 2 for c in ([loop[uv].uv[:] for loop in f.loops] for f in island)), 1e-18)
    mid = pts.mean(0); _, axes = np.linalg.eigh(np.cov((pts - mid).T) + np.eye(2) * 1e-18); best = None
    if rod is not None: return island, 0.6 * s, 1.0, mid, np.eye(2), (pts - mid).min(0), np.maximum(pts.max(0) - pts.min(0), 1e-5), rod
    for turn in (axes, np.eye(2)):
        q = (pts - mid) @ turn; size_ = q.max(0) - q.min(0)
        if best is None or size_[0] * size_[1] < best[0] - 1e-15: best = (size_[0] * size_[1], turn, q.min(0), size_)
    k = math.sqrt(area / on); return island, s, k, mid, best[1], best[2], np.maximum(best[3] * k, 1e-5), None


NARROW = 0.01          # how wide the strip of a rod is drawn before it is laid out: on the sheet it is as wide as a dot can see


def lay_along(chosen, along, uv):
    """A strip for a long thin thing: its long way is that of the thing, across it goes from edge to edge of the faces that lend their light. Each face is measured across its own long way: a rope hangs through, and measured across the way of the whole rope its corners would lie crossed, with no room between them for a dot."""
    for f in chosen:
        own = max((b.co - a.co for a, b in (e.verts for e in f.edges)), key=lambda edge: abs(edge.dot(along))); side = own.cross(f.normal).normalized(); middle = sum(v.co.dot(side) for v in f.verts) / len(f.verts)
        for loop in f.loops: loop[uv].uv = loop.vert.co.dot(along), NARROW if loop.vert.co.dot(side) > middle else 0.0
        at = [loop[uv].uv for loop in f.loops]; room = (max(p.x for p in at) - min(p.x for p in at)) * NARROW
        if f.calc_area() > 1e-6 and abs(sum(p.x * q.y - q.x * p.y for p, q in zip(at, at[1:] + at[:1]))) / 2 < 0.3 * room: raise SystemExit(f'a strip is laid out crossed and would get no light: a face at {tuple(round(c, 2) for c in f.calc_center_median())} of a thing that goes {tuple(round(c, 2) for c in along)}')


def laid_flat(bm):
    """What only colours a wall, a floor or a road (THIN) and lies on one level piece of it: {face: the face under it}. It throws no shadow, so what falls on the wall there is right for it too. With a light of its own every stain would have a border, and grain that is not the wall's."""
    number, dens = bm.faces.layers.int['number'], bm.faces.layers.float['dens']; rest = [f for f in bm.faces if f[number] != THIN]; tree = BVHTree.FromPolygons([v.co for v in bm.verts], [[v.index for v in f.verts] for f in rest]); piece, found = {}, {}
    def under(p, n):
        """Which level piece of wall is right behind this place, and which of its faces."""
        _, way, i, _ = tree.ray_cast(p + n * 0.001, -n, 0.025)
        if i is None or way.dot(n) < 0.9995 or rest[i][dens] <= 0: return None, None
        if rest[i].index not in piece:
            stack, piece[rest[i].index] = [rest[i]], rest[i].index
            while stack:
                f = stack.pop()
                for g in {g for e in f.edges for g in e.link_faces}:
                    if g.index not in piece and g.normal.dot(n) > 0.9995 and abs((g.verts[0].co - f.verts[0].co).dot(n)) < 0.0005: piece[g.index] = piece[f.index]; stack.append(g)
        return piece[rest[i].index], rest[i]
    for f in bm.faces:
        if f[number] != THIN or f[dens] <= 0: continue
        middle, corners = f.calc_center_median(), [v.co for v in f.verts]; places = [middle] + [p + (middle - p).normalized() * 0.004 for p in corners] + [(a + b) / 2 + (middle - (a + b) / 2).normalized() * 0.004 for a, b in zip(corners, corners[1:] + corners[:1])]
        got = [under(p, f.normal) for p in places]
        if got[0][0] is not None and all(g[0] == got[0][0] for g in got): found[f.index] = max((g[1] for g in got), key=lambda g: g.calc_area())
    return found


def unroll(ball, uv, follows):
    """The skin of a ball in one piece, as on a map of the world round its pole: cut into patches it would show their borders. The faces at its foot, where the map ends, take their light from the next one."""
    middle = middle_of(ball); foot, rest = [], []
    for f in ball:
        ways = [(loop.vert.co - middle).normalized() for loop in f.loops]; (foot if f.normal.z < -0.9 or min(w.z for w in ways) < -0.97 else rest).append(f)
        for loop, w in zip(f.loops, ways): down, a = math.acos(max(-1.0, min(1.0, w.z))), math.atan2(w.y, w.x); loop[uv].uv = down * math.cos(a), down * math.sin(a)
    for f in foot: follows[f.index] = min(rest, key=lambda g: (g.calc_center_median() - f.calc_center_median()).length).index


def middle_of(faces): return sum((v.co for f in faces for v in f.verts), Vector()) / sum(len(f.verts) for f in faces)


def axis_of(faces):
    """Where the axis of a round thing that stands upright goes through the ground. Of what is drawn all round that is the middle. Of what stands on a shelf only the front is drawn, and its axis is where the ways its faces look meet, seen from above, the larger ones counting more."""
    middle = middle_of(faces); way = np.array([f.normal[:2] for f in faces]) * np.sqrt([[f.calc_area()] for f in faces])
    if np.linalg.norm((way * np.linalg.norm(way, axis=1)[:, None]).sum(0)) < 0.2 * (way ** 2).sum(): return middle
    at = np.array([(f.calc_center_median() - middle)[:2] for f in faces]); beside = np.stack((-way[:, 1], way[:, 0]), 1); return middle + Vector((*np.linalg.lstsq(beside, (beside * at).sum(1), rcond=1e-3)[0], 0))


def upright(faces):
    """Whether these faces are the side of a round thing that stands upright: nearly all look straight away from its axis, or straight to it."""
    axis = axis_of(faces); out = lambda f: abs((f.calc_center_median() - axis).to_2d().normalized().dot(f.normal.to_2d().normalized())); return sum(f.calc_area() for f in faces if out(f) > 0.9) > 0.85 * sum(f.calc_area() for f in faces)


def looks_out(f, axis): return (f.calc_center_median() - axis).to_2d().dot(f.normal.to_2d()) >= 0


def once(faces, axis):
    """Whether the side of a round thing goes up only once: under a rolled rim two faces lie behind each other, and as a strip they would lie on each other."""
    rows = {}
    for f in faces: c = f.calc_center_median() - axis; high = [v.co.z for v in f.verts]; rows.setdefault(round(math.atan2(c.y, c.x) * 20 + 0.137), []).append((min(high), max(high)))
    return all(b[0] > a[1] - 0.1 * (a[1] - a[0]) - 1e-4 for row in rows.values() for a, b in zip(sorted(row), sorted(row)[1:]))


def outline(faces, axis):
    """How far each corner of something round lies along its outline, from one end of that to the other, in metres. None where the outline branches or breaks off, and none for what is not turned but bent."""
    rings, ring, near = [], {}, {}
    for v in {v for f in faces for v in f.verts}:
        at = ((v.co - axis).to_2d().length, v.co.z); k = next((k for k, q in enumerate(rings) if abs(q[0] - at[0]) + abs(q[1] - at[1]) < 0.0004), None)
        if k is None: k = len(rings); rings.append(at)
        if k > 60: return None
        ring[v] = k
    for f in faces:
        for e in f.edges:
            a, b = (ring[v] for v in e.verts)
            if a != b: near.setdefault(a, set()).add(b); near.setdefault(b, set()).add(a)
    ends = [k for k, to in near.items() if len(to) == 1]
    if len(ends) != 2 or any(len(to) > 2 for to in near.values()): return None
    at, before, long, far = min(ends, key=lambda k: rings[k][1]), None, 0.0, {}
    while at is not None:
        far[at] = long; after = next((k for k in near[at] if k != before), None); long += math.dist(rings[at], rings[after]) if after is not None else 0; before, at = at, after
    return {v: far[k] for v, k in ring.items()} if len(far) == len(rings) else None


def unwind(faces, uv, line=None):
    """The side of something round in one strip, cut open where nobody sees it from the middle of the street or the yard: at its back, or if it is an inside, at the front, and what is not drawn all round where it is open. In pieces it would show upright seams. line: how far each corner lies along the outline; without it the height counts."""
    axis = axis_of(faces); open_ = axis - middle_of(faces); away = open_ if open_.length > 1e-6 else (axis - (YARD if axis.y > BACKWALL else STREET)) * (1 if looks_out(faces[0], axis) else -1); cut = math.atan2(away.y, away.x); r = sum((v.co - axis).to_2d().length for f in faces for v in f.verts) / sum(len(f.verts) for f in faces); turn = lambda p: (math.atan2(p.y - axis.y, p.x - axis.x) - cut) % (2 * math.pi)
    for f in faces:
        here = turn(f.calc_center_median())
        for loop in f.loops: a = here if (loop.vert.co - axis).to_2d().length < 1e-5 else turn(loop.vert.co); a += 2 * math.pi * round((here - a) / (2 * math.pi)); loop[uv].uv = a * r, line[loop.vert] if line else loop.vert.co.z


def on_shelves(sizes, wide, high):
    """Puts rectangles on a sheet: the highest first, each lying on its long side, on the first shelf that has room for it. Gives back where each lies and whether it was turned, or None if they do not fit. Blender's own way of packing leaves two thirds of the sheet empty."""
    lies = sizes[:, 1] > sizes[:, 0]; w, h = sizes.max(1), sizes.min(1); at = np.empty_like(sizes); left, foot = np.empty(len(sizes)), np.empty(len(sizes)); n, top = 0, 0.0
    for i in np.lexsort((-w, -h)):
        free = left[:n] + w[i] <= wide; k = int(free.argmax()) if free.any() else n
        if k == n:
            if top + h[i] > high: return None
            left[n], foot[n] = 0.0, top; top += h[i]; n += 1
        at[i] = left[k], foot[k]; left[k] += w[i]
    return at, lies


def longest(corners):
    """The longest edge between these corners: its number, and its way along the axis it follows most, so that both long sides of a bar say the same."""
    n = len(corners); k = max(range(n), key=lambda q: (corners[(q + 1) % n] - corners[q]).length); way = corners[(k + 1) % n] - corners[k]; return k, 1 if max(way, key=abs) > 0 else -1


def round_about(faces, axis):
    """Which faces look away from this axis, and into how many of twelve directions the larger ones do: the cut edges of a box do not make it round."""
    a, b = [k for k in range(3) if k != axis]; away = [f for f in faces if abs(f.normal[axis]) <= 0.6]; edges = 0.2 * max((f.calc_area() for f in away), default=0); return away, len({round(math.atan2(f.normal[b], f.normal[a]) / (math.pi / 6)) % 12 for f in away if f.calc_area() > edges})


def followers(bm, others, marks=(), small=0.5, thin=0.09):
    """Which faces take their light from another face of the same body: {face: the one it follows}; which of those they follow are no larger than the rest; where on them the light is taken if not in the middle; the bodies that are balls; the sides of those that are round, each a strip, with its outline; and what is long and thin (all the faces of one of its sides, those of them that lend their light, and its long way). A body is small when no side of it is longer than `small`, and thin when two of them are shorter than `thin`. What looks up, what looks down and each of its four sides follow one of their own. What is in marks has its light from elsewhere."""
    group, dens, bodies, out, alike = bm.faces.layers.int['group'], bm.faces.layers.float['dens'], {}, {}, set(); places, balls, drums, rods = {}, [], [], []; many = len(bm.faces)
    corners, sides_ = [v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]
    for f in others: sides_.append(range(len(corners), len(corners) + len(f['v']))); corners += [Vector((v.x, -v.z, v.y)) for v in f['v']]
    tree = BVHTree.FromPolygons(corners, sides_); glow = bm.faces.layers.int['glow']; lamps = [l for l in LAMPS if l['layer'] == 'lamps']; blender = lambda p: Vector((p.x, -p.z, p.y)); stand, power = np.array([blender(l['at'])[:] for l in lamps]).reshape(-1, 3), np.array([l['power'] for l in lamps])
    def lamplight(at_, n):
        """What the three lamps that shine most on a face there give it, as far as nothing solid stands between: ten watts straight before it and a metre away count ten. Six is as good as any more."""
        off = stand - np.array(at_); far = np.maximum((off ** 2).sum(1), 0.04); falls = power * np.maximum(off @ np.array(n) / np.sqrt(far), 0) / far; got = 0.0
        for i in np.argsort(-falls)[:3]:
            if falls[i] < 0.2: break
            way = Vector(off[i]); long = way.length - 0.12; way.normalize(); lamp = lamps[i]
            if lamp['kind'] == 'spot' and lamp['aim'] is not None and way.angle(blender(lamp['at']) - blender(lamp['aim'])) > math.radians((lamp['spread'] or 70) / 2): continue
            start, left = at_ + n * 0.002, long
            for _ in range(4):
                hit = tree.ray_cast(start, way, left) if left > 0 else (None,)
                if hit[0] is None: got += falls[i]; break
                if hit[2] >= many or bm.faces[hit[2]][glow] < 2: break          # a lit shade throws no shadow (bake.py, ghost)
                start = hit[0] + way * 0.001; left -= hit[3] + 0.001
        return min(got, 6.0)
    def looks(f, small=True):
        """How much light a face can get: how far one sees from it, five looks of two metres; half as much again for each that goes on to the open sky; and what the lamps give it. A look that meets the back of a face ends inside of something and counts for nothing: in a hollow wall one sees far too, and yet it is dark there. From its middle, and on a long one from a third of the way to either end as well, because a plate may stand before the middle of a bar. Gives back the best of these places, and which that is.
        A face that another body lies on sees nothing: a look that began behind that would take the empty inside of a house for the open air."""
        n, middle, corners = f.normal, f.calc_center_median(), [l.vert.co for l in f.loops]; k, way = longest(corners); edge = (corners[(k + 1) % len(corners)] - corners[k]) * way; side = n.orthogonal().normalized(); other = n.cross(side); found = []
        for part in ((0.0, 0.3, -0.3) if edge.length > 0.6 else (0.0,)):
            at_ = middle + edge * part; far = 0
            if not any((i >= many or bm.faces[i][group] != f[group]) and abs(n.dot(way)) > 0.9 and (there - at_).dot(n) > -0.0003 for there, way, i, _ in tree.find_nearest_range(at_, 0.0045)):
                for way in (n, n + side * 0.8, n - side * 0.8, n + other * 0.8, n - other * 0.8): way.normalize(); hit = tree.ray_cast(at_ + n * 0.0005, way, 2.0); far += (hit[3] if hit[1].dot(way) < 0 else 0) if hit[0] is not None else 2.0 if tree.ray_cast(at_ + way * 2.0, way, 90.0)[0] is not None else 3.0
                far += lamplight(at_, n)
            found.append((far, part))
        # A handle may sit on one end of it: a corner that something stands on is dark, and on a small face that is half of its dots. A long one keeps its light from end to end, so there it does not matter.
        dark = sum(tree.ray_cast(middle.lerp(v, 0.7) + n * 0.0005, n, 0.06)[0] is not None for v in corners) / len(corners) if small else 0; far, part = max(found, key=lambda q: q[0]); return far * (1 - 0.8 * dark), part
    BEST = 21          # what looks() says of a face that has nothing before it and a lamp over it
    def towards(f): at_ = f.calc_center_median(); return ((YARD if at_.y > BACKWALL else STREET) - at_).normalized()          # where the lamps are and whoever plays
    def leader(some, even=False):
        """The one the others follow: how much light it can get, times how large it is beside them, and a little more if it looks towards the middle of the street or the yard, where the lamps and the players are. The largest alone would not do: a rim hides it in the tyre, a pot stands on it. Nor would the one that sees most: that can be a sliver of a cut edge. even: not the brightest but one between that and the darkest, for the handle of a cup, which would glow beside the cup if all of it had the light of the side towards the lamp."""
        most = max(1e-12, *(f.calc_area() for f in some))
        def counts(f): return min(1.0, 0.1 + 1.8 * f.calc_area() / most) * (1 + 0.15 * f.normal.dot(towards(f)))
        best, top, all_ = None, -1.0, []
        for much, i in sorted(((counts(f), k) for k, f in enumerate(some)), reverse=True):
            if much * BEST <= top and not even: break          # not even with nothing before it
            far, place = looks(some[i]); all_.append((much * far, i, place))
            if much * far > top: best, top, part = some[i], much * far, place
        if even: _, i, part = min(all_, key=lambda q: abs(q[0] - 0.65 * top)); best = some[i]
        if best.calc_area() < 0.6 * sum(f.calc_area() for f in some): alike.add(best.index)
        if part: places[best.index] = part
        return best.index
    def lenders(some, along):
        """Which faces of a long thin thing lend it their light: those that look the way that gets most, and others where these leave a gap; of the front and the back of a wall rather the side where one plays, or the bars of a window would have the light of the room behind it. Where triangles make up one side of a board all of them do: of one alone the pointed end is narrower than a dot of the sheet and stays black."""
        rows, taken, chosen, ends = {}, [], [], [v.co.dot(along) for f in some for v in f.verts]; least = max(0.004, 0.01 * (max(ends) - min(ends)))
        for f in some: rows.setdefault(tuple(round(c * 1.4) for c in f.normal), []).append(f)
        for row in sorted(rows.values(), key=lambda row: -sum(looks(f, False)[0] * f.calc_area() * (1 + 0.5 * math.copysign(f.normal.y, f.normal.y * towards(f).y)) for f in row)):
            for f in row:
                t = [v.co.dot(along) for v in f.verts]; a, b = min(t), max(t)
                if f in chosen or b - a <= least or any(min(b, d) - max(a, c) >= 0.25 * (b - a) for c, d in taken): continue
                side, stack = [], [f]
                while stack:
                    g = stack.pop()
                    if g not in side and g not in chosen: side.append(g); stack += [h for e in g.edges for h in e.link_faces if h in row and h.normal.dot(f.normal) > 0.9995 and abs((h.verts[0].co - f.verts[0].co).dot(f.normal)) < 0.0005]
                chosen += side; t = [v.co.dot(along) for g in side for v in g.verts]; taken.append((min(t), max(t)))
        return chosen
    def bent(faces, flat): return sum(f.calc_area() for f in flat) > 0.55 * sum(f.calc_area() for f in faces)
    def width(f): return f.calc_area() * (2 if len(f.verts) == 3 else 1) / max(e.calc_length() for e in f.edges)
    def slim(faces):
        """Whether something is thin whichever way it lies."""
        at = np.array([v.co[:] for f in faces for v in f.verts]); at = at @ np.linalg.eigh(np.cov(at.T))[1]; return np.sort(at.max(0) - at.min(0))[1] < 1.3 * thin
    def legs(faces):
        """The straight pieces of something thin: faces that touch and whose long sides go nearly the same way."""
        def way(f): e = max(f.edges, key=lambda e: e.calc_length()); return (e.verts[1].co - e.verts[0].co).normalized()
        left, found = set(faces), []
        while left:
            stack, leg = [max(left, key=lambda f: f.calc_area())], []; left.discard(stack[0])
            while stack: f = stack.pop(); leg.append(f); near = [g for e in f.edges for g in e.link_faces if g in left and abs(way(g).dot(way(f))) > 0.98]; left.difference_update(near); stack += near
            found.append(leg)
        return found
    def halved(flat):
        """The sides of a beam in two halves: the one that gets most light, and the one that is turned away from it, if that gets any light at all. A gate's frame stands in the sun on one side and in the shade on the other. What lies between the two goes with the one whose light is nearer to its own, or the bars of the gate would shine from the side and be dark from the front."""
        if len(flat) < 2: return [flat]
        gets = {f: looks(f, False)[0] for f in flat}; first = max(flat, key=lambda f: gets[f] * f.calc_area()); away = [f for f in flat if f.normal.dot(first.normal) < -0.5]
        if not away or max(gets[f] for f in away) <= 3: return [flat]
        dim = max(gets[f] for f in away); turned = [f for f in flat if f in away or f.normal.dot(first.normal) < 0.5 and abs(gets[f] - dim) < abs(gets[f] - gets[first])]
        return [[f for f in flat if f not in turned], turned]
    def thinly(faces, flat=None, turns=False):
        """The light of a small or a thin body, or of one straight piece of it: one for what looks up, one for what looks down, one for each side, or two if it is thin. A pipe has one for all of it: where it bends, the part that looks up would show as a patch."""
        at = np.array([v.co[:] for f in faces for v in f.verts]); long = np.sort(at.max(0) - at.min(0)); flat = [f for f in faces if abs(f.normal.z) <= 0.6] if flat is None else flat
        way = lambda f: round(math.atan2(f.normal.y, f.normal.x) / (math.pi / 2)) % 4; along = Vector(np.linalg.eigh(np.cov(at.T))[1][:, 2]) if long[2] > small else None
        for some in ((faces,) if turns and long[0] < 0.13 and bent(faces, flat) else ([f for f in faces if f.normal.z > 0.6], [f for f in faces if f.normal.z < -0.6], *([[f for f in flat if way(f) == k] for k in range(4)] if long[1] > thin and not turns else halved(flat) if long[0] > 0.028 and not turns else [flat]))):
            if not some: continue
            # A frame, a rail, a pipe: the light changes from one end to the other, not from edge to edge.
            t = [v.co.dot(along) for f in some for v in f.verts] if along else (0, 0)
            chosen = lenders(some, along) if max(t) - min(t) > small else []
            if chosen: rods.append((some, chosen, along)); continue
            first = leader(some, turns and long[1] <= thin); out.update({f.index: first for f in some if f.index != first})
    for f in bm.faces:
        if f[dens] > 0 and f.index not in marks: bodies.setdefault(f[group], []).append(f)
    for faces in bodies.values():
        if len(faces) < 3: continue
        at = np.array([v.co[:] for f in faces for v in f.verts]); long = np.sort(at.max(0) - at.min(0))
        # What is round (a pot, a jar, a drain pipe) has one strip of light all round it, and its inside another: four lights with hard edges between them would make a box of it. What is as thin as a rod has one light.
        flat, sides = round_about(faces, 2); turns = sides > 6
        # A wheel is round the other way: one light for its tread, one for either side.
        size_ = at.max(0) - at.min(0); wheel = next((axis for axis in (0, 1) if size_[axis] < 0.5 * min(size_[1 - axis], size_[2]) and size_[2] < 1.2 and round_about(faces, axis)[1] > 9), None)
        if wheel is not None:
            for some in (round_about(faces, wheel)[0], [f for f in faces if f.normal[wheel] > 0.6], [f for f in faces if f.normal[wheel] < -0.6]):
                if some: first = leader(some); out.update({f.index: first for f in some if f.index != first})
            continue
        # A ball is as high as it is wide, and most of it looks neither up nor to the side: a border between two lights would run across its skin. Each of its faces keeps its own, twice as fine as usual, because it is small. A dome is half of one: it has no foot.
        slants = sum(f.calc_area() for f in faces if 0.35 < abs(f.normal.z) < 0.93) / sum(f.calc_area() for f in faces); middle = middle_of(faces)
        if turns and (long[0] > 0.8 * long[2] and slants > 0.4 or long[0] > max(small, 0.4 * long[2]) and slants > 0.25 and all(f.normal.z > -0.9 and (f.calc_center_median() - middle).dot(f.normal) > 0 for f in faces)):
            if long[2] <= small:
                for f in faces: f[dens] *= 2
            balls.append(faces); continue
        if turns and min(size_[:2]) > 0.05 and upright(flat):
            axis = axis_of(flat); halves = lambda some: [half for half in ([f for f in some if looks_out(f, axis)], [f for f in some if not looks_out(f, axis)]) if half]
            # All but what is level, along the outline: a shoulder with a light of its own would show a hard edge.
            skins = halves([f for f in faces if abs(f.normal.z) < 0.9999]); lines = [outline(some, axis) for some in skins]
            if all(lines): drums += zip(skins, lines); flat, faces = [], [f for f in faces if abs(f.normal.z) >= 0.9999]
            else:
                strips = halves(flat)
                if all(once(some, axis) for some in strips): drums += [(some, None) for some in strips]; flat = []
        if long[2] > small and long[1] > thin and not turns and all(width(f) < thin for f in faces):
            # A rail that goes round a corner: each of its straight pieces is a thin thing by itself. The slats of a shutter lie beside each other and are none.
            pieces = legs(faces)
            if all(slim(leg) for leg in pieces): [thinly(leg) for leg in pieces]
            continue
        if long[2] > small and long[1] > thin:
            # A pipe that goes round a corner.
            if flat and turns and long[0] < 0.13: first = leader(flat); out.update({f.index: first for f in (faces if bent(faces, flat) else flat) if f.index != first})
            continue
        if faces: thinly(faces, flat, turns)
    return out, alike, places, balls, drums, rods


def empty(image, size):
    """Nothing is on the sheet yet: a dot below zero is one that no face has reached."""
    image.pixels.foreach_set(np.full(size * size * 4, -1.0, 'f4')); image.update()


def picture(image, size):
    px = np.empty(size * size * 4, 'f4'); image.pixels.foreach_get(px); return px.reshape(size, size, 4)[:, :, :3]


def reached(images, size):
    """Which dots any of these lights gets to at all, and how bright they are in all of them together. What none of them reaches is not dark but hidden: the strip of a wall above the ceiling, the foot of a post in the ground."""
    bright = sum(np.maximum(picture(image, size).max(2), 0) for image in images); return bright > 1e-6, bright


def covered(mesh, others, places, ways, bright, size):
    """Which dots are nearly black because something lies right on them or they are inside of something: the piece of a board behind a hinge, a wire where it runs through a bundle, the side of a column that is sunk into the wall. They are hidden as well, and what is seen of them would have a black border. mesh: the body as lay_out left it, others as there. places, ways: where each dot lies and which way it looks. bright: what reached() says."""
    sides, corners = [list(p.vertices) for p in mesh.polygons], [v.co.copy() for v in mesh.vertices]
    for f in others: sides.append(range(len(corners), len(corners) + len(f['v']))); corners += [Vector((v.x, -v.z, v.y)) for v in f['v']]
    tree = BVHTree.FromPolygons(corners, sides); known = bright > 1e-6; _, piece = np.unique(SHADES['sheet'], return_inverse=True); piece = piece.reshape(size, size); most = np.bincount(piece[known], bright[known], piece.max() + 1) / np.maximum(np.bincount(piece[known], minlength=piece.max() + 1), 1)
    rows, columns = np.nonzero(known & (bright < 0.08 * most[piece])); hidden = np.zeros((size, size), bool); at, way = picture(places, size), picture(ways, size) * 2 - 1
    def shut(start, w): hit = tree.ray_cast(start, w, 0.5); return hit[0] is not None and (hit[3] < 0.03 or hit[1].dot(w) > 0)          # the back of a face, from however far
    for y, x in zip(rows, columns):
        n = Vector(way[y, x])
        if n.length < 0.5: continue
        n.normalize(); a = n.orthogonal().normalized(); b = n.cross(a); start = Vector(at[y, x]) + n * 0.0005
        free = sum(not shut(start, w) for w in (n, *((n * 0.6 + a * c + b * d).normalized() for c, d in ((0.8, 0), (-0.8, 0), (0, 0.8), (0, -0.8), (0.4, 0.4), (-0.4, -0.4)))))
        hidden[y, x] = free < 2
    print(f'{len(rows)} dots are nearly black, on {hidden.sum()} of them something lies', flush=True); return hidden


def nearest(known, wide=14):
    """For every dot of the sheet the nearest one of its own piece that is known, as rows and columns, and which dots have one no further than so many dots away. A narrow strip is filled from end to end: it may be the light of a whole post, and only its foot stands in something."""
    size, mine = len(known), SHADES['sheet']; y, x = np.mgrid[0:size, 0:size].astype('i4'); row, column, far, NONE = y.copy(), x.copy(), np.where(known, 0, 1 << 20).astype('i4'), 1 << 20
    for _ in range(wide):
        for here, there in ((np.s_[1:], np.s_[:-1]), (np.s_[:-1], np.s_[1:]), (np.s_[:, 1:], np.s_[:, :-1]), (np.s_[:, :-1], np.s_[:, 1:])):
            r, c = row[there].copy(), column[there].copy(); d = np.where((far[there] < NONE) & (mine[there] == mine[here]), (r - y[here]) ** 2 + (c - x[here]) ** 2, NONE); closer = d < far[here]
            for old, new in ((row, r), (column, c), (far, d)): old[here][closer] = new[closer]
    there = far < NONE
    for x, y, w, h in SHADES['narrow']:
        # Only its own dots count: the last row of the strip may be the first of the next piece already, and that one is known.
        r, c, t, piece = (a[y:y + h, x:x + w] if w >= h else a[y:y + h, x:x + w].T for a in (row, column, there, mine)); own = piece == piece[len(piece) // 2, piece.shape[1] // 2]; lit = t & own; has = np.flatnonzero(lit.any(0))
        if not len(has): continue
        for k in np.flatnonzero(~lit.any(0)): q = has[np.abs(has - k).argmin()]; p, on = lit[:, q].argmax(), own[:, k]; r[on, k], c[on, k], t[on, k] = r[p, q], c[p, q], True
    return row, column, there


def hem(mesh, got, bright):
    """A cut edge at the foot of something may lie in the ground but for a hair, and then nearly none of its dots is reached. It is shown in the light that a larger face beside it has where the two meet, the brighter of them: the top of a gate's foot lies under the pier and is as hidden as its edge. The same for an edge narrower than a dot: it would have the light of whatever lies beside it on the sheet, and that may be the dark underside. mesh: the body as lay_out left it. got, bright: what reached() says."""
    bm = bmesh.new(); bm.from_mesh(mesh); bm.faces.ensure_lookup_table(); uv = bm.loops.layers.uv['shown']; many = edges = 0; size = len(got)
    def spans(f):
        """How long and how wide it is on the sheet, in dots."""
        p = [l[uv].uv * size for l in f.loops]; long = max((b - a).length for a, b in zip(p, p[1:] + p[:1])); return long, abs(sum(a.x * b.y - b.x * a.y for a, b in zip(p, p[1:] + p[:1]))) / 2 * (2 if len(p) == 3 else 1) / max(long, 1e-9)
    def light(places): return sum(bright[min(size - 1, max(0, int(q.y * size))), min(size - 1, max(0, int(q.x * size)))] for q in places) / len(places)
    def border(g, f):
        """Where the corners that g shares with f lie on the sheet, a dot inside of g: at the very edge the gap beside it would count as well."""
        p = [l[uv].uv for l in g.loops]; middle = sum(p, Vector((0, 0))) / len(p); a, b = max(zip(p, p[1:] + p[:1]), key=lambda e: (e[1] - e[0]).length); along = (b - a).normalized(); found = {}
        for l in g.loops:
            if l.vert in f.verts: off = l[uv].uv - middle; across = off - along * off.dot(along); found[l.vert] = l[uv].uv - across * min(1.0, 1.0 / max(across.length * size, 1e-6))
        return found
    def goes_on(f):
        """Whether it is only a splinter of a flat wall, as the cutting of a wall with holes leaves them: the same plane goes on beside it, on the sheet too. The light goes on with it, and moved elsewhere it would be a black line."""
        return any(g is not f and g.normal.dot(f.normal) > 0.9999 and all(min((a[uv].uv - b[uv].uv).length * size for a in v.link_loops if a.face is f for b in v.link_loops if b.face is g) < 0.5 for v in e.verts) for e in f.edges for g in e.link_faces)
    narrow = {}          # each edge narrower than a dot: how much light it has, and how much each larger face beside it, with where on that one it would be shown
    for f in bm.faces:
        long, wide = spans(f)
        if long < 3 or not 1e-4 < wide < 1.0 or goes_on(f): continue
        edge = max(f.edges, key=lambda e: e.calc_length()); middle = sum((q[uv].uv for q in f.loops), Vector((0, 0))) / len(f.loops); beside = []
        for g in {g for e in f.edges if e.calc_length() > 0.9 * edge.calc_length() for g in e.link_faces if g is not f and g.normal.dot(f.normal) > 0.3 and spans(g)[1] >= 1.5}:
            inside = border(g, f); ends = list(inside.values()); beside.append((light([ends[0].lerp(ends[-1], t) for t in (0.1, 0.3, 0.5, 0.7, 0.9)]), inside, g))
        narrow[f] = light([l[uv].uv.lerp(middle, t) for l in f.loops for t in (0.2, 0.7)]), beside
    left = set(narrow)
    while left:
        # The rim of something round is one edge all round. Were each piece of it to choose for itself, a stool would look as if bits were broken out of it.
        ring, stack = [], [left.pop()]
        while stack: f = stack.pop(); ring.append(f); most = max(e.calc_length() for e in f.edges); near = {g for e in f.edges if e.calc_length() < 0.9 * most for g in e.link_faces} & left; left -= near; stack += near
        shown = {f: max(narrow[f][1], key=lambda b: b[0], default=None) for f in ring}; whole = None
        if len(ring) > 5:
            axis = sum((b[2].normal for f in ring for b in narrow[f][1]), Vector()).normalized()
            for flat in (True, False):          # the seat of the stool on one side of its rim, what goes round it on the other
                kind = {f: next((b for b in narrow[f][1] if (abs(b[2].normal.dot(axis)) > 0.7) == flat), None) for f in ring}
                if all(kind.values()) and (whole is None or sum(b[0] for b in kind.values()) > sum(b[0] for b in shown.values())): shown, whole = kind, True
        gets, has = sum(b[0] for b in shown.values() if b), sum(narrow[f][0] for f in ring)
        for f, b in shown.items():
            if b is None or not (gets > 1.3 * has if whole else b[0] > 1.3 * narrow[f][0]): continue
            inside = b[1]; edges += 1
            for l in f.loops: l[uv].uv = inside[min(inside, key=lambda v: (v.co - l.vert.co).length)]
    for x, y, w, h, faces in SHADES['strips']:
        if got[y + 1:y + h - 1, x + 1:x + w - 1].mean() > 0.3: continue
        for f in (bm.faces[i] for i in faces):
            beside = [g for g in {l.link_loop_radial_next.face for l in f.loops} - {f} if g.calc_area() >= f.calc_area()]
            if not beside: continue
            meets = max(({l.vert: q for l in f.loops if (q := border(g, f).get(l.vert)) is not None} for g in beside), key=lambda there: light(list(there.values()))); many += 1
            for l in f.loops: l[uv].uv = meets[min(meets, key=lambda v: (v.co - l.vert.co).length)]
    bm.to_mesh(mesh); bm.free(); print(f'{many} hidden edges and {edges} narrow ones are shown in the light of the face beside them', flush=True)


def spread(image, size, near, mirrored=True, apart=False):
    """Fills the border round everything that has got its light, for the denoiser, which looks beyond the edge of a piece. The border is a mirror image: with every dot of it taken from the one at the edge, one noisy dot would make a streak, and the denoiser would take that for a shape.
    near: what nearest() says. mirrored: not for a picture without grain, which goes on as it is at the edge. apart: every piece gets a shade of its own. The denoiser goes by that and then does not mix the light of two pieces that only happen to lie beside each other."""
    px = np.empty(size * size * 4, 'f4'); image.pixels.foreach_get(px); px = px.reshape(size, size, 4); row, column, there = near; y, x = np.nonzero(there); r, c = row[y, x], column[y, x]
    if mirrored: over, beside = np.clip(2 * r - y, 0, size - 1), np.clip(2 * c - x, 0, size - 1); inside = (row[over, beside] == over) & (column[over, beside] == beside) & there[over, beside]; r, c = np.where(inside, over, r), np.where(inside, beside, c)
    full = np.zeros_like(px); full[y, x] = px[r, c]
    if apart: full[:, :, :3] *= SHADES['sheet'][..., None]
    full[:, :, 3] = 1; image.pixels.foreach_set(full.ravel()); image.update()


def bordered(grey, near):
    """The clean light with a border that goes on as it is at the edge: that is what one sees where a dot lies only half on a face."""
    row, column, there = near; return np.where(there, grey[row, column], 0)


def even_out(grey, name):
    """A strip only a few dots wide has grain that the denoiser cannot tell from light. Across it is made one, along it soft: over a few dots in the sun, which throws hard shadows, over a hand's breadth for the lamps and the sky, or the slats of a shutter would be spotted. name: which light it is.
    The last dots at either end are only a border, and one of them may be the first of the next piece already: with a lampshade there, a brick far away from it would shine."""
    wide = 9 if name in ('lamps', 'sky') else 3; soft = np.exp(-(np.arange(-wide, wide + 1) / (0.45 * wide)) ** 2 / 2); soft /= soft.sum()
    for x, y, w, h in SHADES['narrow']:
        piece, shade = (a[y:y + h, x:x + w] if w >= h else a[y:y + h, x:x + w].T for a in (grey, SHADES['sheet'])); edge = max(1, round(GAP / 2)); mine = shade == shade[len(shade) // 2, shade.shape[1] // 2]; across = slice(edge, max(edge + 1, len(piece) - edge)); own = np.flatnonzero(mine[across].all(0)); own = own[edge:len(own) - edge] if len(own) > 2 * edge else own
        line = np.interp(np.arange(piece.shape[1]), own, piece[across][:, own].mean(0)); piece[mine] = np.broadcast_to(np.convolve(np.pad(line, wide, 'edge'), soft, 'valid'), piece.shape)[mine]
    return grey


def tile_of(x, y, z):
    """Which tile a face takes its light from: 0 looks up, 1 down, the rest round the compass. In Blender's axes, z is up."""
    return 0 if z > 0.6 else 1 if z < -0.6 else 2 + int(round(math.atan2(y, x) / (2 * math.pi) * SIDES)) % SIDES


def paint_tiles(grey, name, towards=(0.5, -0.62, -0.6)):
    """What falls on such a face when nothing stands in the way, in the same measure as the bake. The picture's first row is its lowest."""
    size = grey.shape[0]; sun = np.array([towards[0], -towards[2], towards[1]]); sun = -sun / np.linalg.norm(sun)
    for i in range(2 + SIDES):
        a = 2 * math.pi * (i - 2) / SIDES; n = np.array([0, 0, 1.0]) if i == 0 else np.array([0, 0, -1.0]) if i == 1 else np.array([math.cos(a), math.sin(a), 0.12]); sees = max(0.0, float(n @ sun)); v = {'sky': (0.95, 0.12, 0.52)[min(i, 2)], 'sun': 3.0 / math.pi * sees, 'lamps': 0.012, 'screens': 0.0}[name]; grey[size - TILE:, i * TILE:(i + 1) * TILE] = v
    return grey
