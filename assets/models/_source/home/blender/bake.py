# ABOUTME: Lays the house's faces out on one sheet, bakes four lights onto it (lamps, sky, sun, screens), cleans them, and writes what the page loads.
# ABOUTME: Faces listed as never seen (seen.json) still throw shadows and block light, but get no place on the sheet and are not written.
import json, math, os, time
import bpy, bmesh
import numpy as np
from mathutils import Vector
import kit, pack

LIGHTS = ('lamps', 'sky', 'sun', 'screens')
WORK = os.environ['HOUSE_WORK']
GHOSTS = ('fan', 'kite', 'flame', 'washing', 'train', 'robot', 'honour', 'lampStudy', 'lampShop', 'flag', 'pen', 'poster', 'truck', 'stitch')   # they move, so they throw no baked shadow
SEEN = os.path.join(WORK, 'seen.json')


def ghost(face):
    return face['col'] == kit.PALETTE['glass'] or face['glow'] >= 2 or face['part'].startswith(GHOSTS)


def faces_viewer(face):
    """Whether a face looks towards the front at all: the camera never stands behind the house."""
    v = face['v']; return (v[1] - v[0]).cross(v[2] - v[0]).normalized().z > -0.35


def bodies(main, mats):
    seen = set(json.load(open(SEEN))) if os.path.exists(SEEN) and not os.environ.get('HOUSE_ALL') else None
    # A triangle too small for the picture that looked for it is seen all the same, so whatever shares a corner with a seen one counts too.
    if seen is not None:
        near = {(kit.FACES[i]['group'], c) for i in seen for c in kit.FACES[i]['ids']}; seen |= {i for i, f in enumerate(kit.FACES) if any((f['group'], c) in near for c in f['ids']) and faces_viewer(f)}
    shown, hidden = [], []
    for i, f in enumerate(kit.FACES):
        f['number_of'] = i
        info = kit.PARTS.get(f['part']); rides = info and (info['moves'] or info['inside'])      # what moves, or hangs on something that does, may be seen from any side
        (shown if seen is None or rides or i in seen else hidden).append(f)
    print(f'faces shown {len(shown)}, only for shadows {len(hidden)}')
    order = sorted(shown, key=lambda f: ghost(f))
    solid = sum(1 for f in order if not ghost(f))
    return order, solid, hidden


def lay_out(o, size):
    """One sheet for every face shown, islands scaled by how much they matter, with a gap of three dots between them."""
    mesh = o.data; light = mesh.uv_layers.new(name='light'); mesh.uv_layers.active = light
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    t = time.time(); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); print(f'unwrapped in {time.time() - t:.0f}s')
    bpy.ops.object.mode_set(mode='OBJECT')
    bm = bmesh.new(); bm.from_mesh(mesh); bm.faces.ensure_lookup_table(); uv = bm.loops.layers.uv['light']; dens = bm.faces.layers.float['dens']
    done, islands = set(), []
    for start in bm.faces:
        if start.index in done: continue
        stack, island = [start], []; done.add(start.index)
        while stack:
            f = stack.pop(); island.append(f)
            for loop in f.loops:
                other = loop.link_loop_radial_next; g = other.face
                if g is f or g.index in done: continue
                a, b = loop[uv].uv, loop.link_loop_next[uv].uv; c, d = other[uv].uv, other.link_loop_next[uv].uv
                if ((a - d).length < 1e-6 and (b - c).length < 1e-6) or ((a - c).length < 1e-6 and (b - d).length < 1e-6): done.add(g.index); stack.append(g)
        area = max(sum(f.calc_area() for f in island), 1e-12); s = sum(f[dens] * f.calc_area() for f in island) / area; at = np.array([loop[uv].uv[:] for f in island for loop in f.loops]); on_sheet = max(sum(abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1]))) / 2 for c in ([loop[uv].uv[:] for loop in f.loops] for f in island)), 1e-18)
        long = float((at.max(0) - at.min(0)).max()) * math.sqrt(area / on_sheet); islands.append([island, area, s, area / max(long, 1e-9), long])
    # A face narrower than a dot of the sheet gets no light at all and turns black, so such a one is laid out larger than it matters: two dots wide.
    for _ in range(3): dots = size * math.sqrt(0.72 / sum(a * s * s for _, a, s, _, _ in islands)); [i.__setitem__(2, max(i[2], min(2.2 / (i[3] * dots), 1000 / (i[4] * dots), 12))) for i in islands]
    print(f'{dots:.0f} dots to the metre at full weight, {sum(1 for i in islands if i[3] * dots * i[2] < 1.9)} islands stay narrower than two')
    for island, _, s, _, _ in islands:
        if abs(s - 1) > 1e-3:
            for f in island:
                for loop in f.loops: loop[uv].uv *= s
    bm.to_mesh(mesh); bm.free()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    t = time.time(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', scale=True, margin_method='FRACTION', margin=3.0 / size, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')
    pos = np.empty(len(mesh.loops) * 2, 'f4'); light = mesh.uv_layers['light']; light.uv.foreach_get('vector', pos)
    print(f'{len(islands)} islands packed in {time.time() - t:.0f}s, the sheet runs from {pos.min():.3f} to {pos.max():.3f}')


def split(o, solid):
    """The faces from number `solid` on become a body of their own that throws no shadow. Both keep their places on the sheet."""
    g = o.copy(); g.data = o.data.copy(); bpy.context.scene.collection.objects.link(g); g.name = 'ghosts'
    for body, keep in ((o, lambda i: i < solid), (g, lambda i: i >= solid)):
        bm = bmesh.new(); bm.from_mesh(body.data); bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.index)], context='FACES'); bm.to_mesh(body.data); bm.free()
        body.data.set_sharp_from_angle(angle=math.radians(42))
    g.visible_shadow = False; g.visible_diffuse = False
    return g


def lay(main, mats, args):
    """Only lays the faces out and writes them, with a list of which face every triangle belongs to."""
    order, _, _ = bodies(main, mats); o = main.body('shown', order, mats); lay_out(o, 2048); write(o, args[0], [f['number_of'] for f in order]); foliage(args[0])


def bake(main, mats, args):
    size, samples = int(args[0]) if args else 2048, int(args[1]) if len(args) > 1 else 64
    lights = args[2].split(',') if len(args) > 2 else LIGHTS
    order, solid, hidden = bodies(main, mats)
    o = main.body('shown', order, mats); lay_out(o, size)
    folder = args[3] if len(args) > 3 else os.path.join(WORK, 'out'); write(o, folder); tree = main.foliage(mats)
    g = split(o, solid)
    if hidden: main.body('hidden', hidden, mats)
    main.quiet_render(samples); s = bpy.context.scene; s.cycles.use_adaptive_sampling = False; s.cycles.sample_clamp_indirect = 1.5; s.cycles.sample_clamp_direct = 0; s.render.bake.margin = 5; s.render.bake.margin_type = 'EXTEND'; s.render.bake.use_clear = False; s.render.bake.target = 'IMAGE_TEXTURES'
    nodes = []
    for m in mats:
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = n; n.select = True; nodes.append(n)
    def picked(): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); g.select_set(True); bpy.context.view_layer.objects.active = o
    def sheet(name):
        image = bpy.data.images.new(name, size, size, alpha=False, float_buffer=True); image.colorspace_settings.name = 'Non-Color'
        for n in nodes: n.image = image
        return image
    # What the denoiser goes by: a change of colour or of direction is an edge, everything else is grain.
    guides = {}; s.cycles.samples = 8; picked()
    for what, more in (('NORMAL', {}), ('DIFFUSE', {'pass_filter': {'COLOR'}})): guides[what] = sheet(what); bpy.ops.object.bake(type=what, margin=5, use_clear=False, **more)
    s.cycles.samples = samples
    on_leaves = {}
    for name in lights:
        t = time.time()
        for l in [x for x in bpy.data.objects if x.type == 'LIGHT']: bpy.data.objects.remove(l, do_unlink=True)
        main.sky(0.0)
        if name in ('lamps', 'screens'): main.lamps(name)
        elif name == 'sun': main.sun(3.0)
        elif name == 'sky': main.sky(1.0)
        image = sheet(name); picked()
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=5, use_clear=False)
        grey = np.maximum(cleaned(image, size, guides), 0)
        np.save(os.path.join(WORK, f'light-{name}.npy'), grey.astype('f4')); print(f'{name}: {time.time() - t:.0f}s, median {np.median(grey[grey > 0]):.3f}, 99% under {np.quantile(grey[grey > 0], 0.99):.3f}, most {grey.max():.2f}', flush=True)
        if name != 'screens': on_leaves[name] = leaf_light(tree); print(f'  on the leaves: median {np.median(on_leaves[name]):.3f}, most {on_leaves[name].max():.2f}', flush=True)
    if len(on_leaves) == 3: foliage(folder, np.stack([on_leaves[n] for n in ('lamps', 'sky', 'sun')], 1))


def foliage(folder, light=None):
    """Writes the leaves beside the house and says so in its table. Without a light they are all evenly lit."""
    f = os.path.join(folder, 'house.json'); table = json.load(open(f)); table['leaves'] = pack.leaves(folder, kit.LEAVES, light); json.dump(table, open(f, 'w'), separators=(',', ':'))


def leaf_light(tree):
    """How much light each leaf gives back: two thirds of what falls on the side the visitor sees, one third of what shines through from the other."""
    s = bpy.context.scene; mesh = tree.data; n = len(mesh.polygons); got = mesh.color_attributes.get('got') or mesh.color_attributes.new('got', 'FLOAT_COLOR', 'POINT'); mesh.color_attributes.active_color = got; found = []
    bpy.ops.object.select_all(action='DESELECT'); tree.select_set(True); bpy.context.view_layer.objects.active = tree; s.render.bake.target = 'VERTEX_COLORS'
    for _ in range(2):
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); px = np.empty(n * 16, 'f4'); mesh.color_attributes['got'].data.foreach_get('color', px); found.append(px.reshape(n, 4, 4)[:, :, :3].mean(axis=(1, 2))); mesh.flip_normals()
    s.render.bake.target = 'IMAGE_TEXTURES'; way = np.empty(n * 3, 'f4'); mesh.polygons.foreach_get('normal', way); towards = way.reshape(n, 3)[:, 1] < 0          # Blender's y points away from the visitor
    return np.where(towards, 0.66 * found[0] + 0.34 * found[1], 0.34 * found[0] + 0.66 * found[1])


def cleaned(image, size, guides):
    """The baked light without its grain, by the denoiser that Blender's compositor has. A scene of its own, with nothing in it to draw."""
    s = bpy.data.scenes.new('clean'); s.use_nodes = True; tree = s.node_tree; tree.nodes.clear(); s.render.resolution_x = s.render.resolution_y = size; s.render.resolution_percentage = 100; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('HOUSE_THREADS', '4'))
    take, clean, put = tree.nodes.new('CompositorNodeImage'), tree.nodes.new('CompositorNodeDenoise'), tree.nodes.new('CompositorNodeOutputFile'); take.image = image
    for what, socket in (('NORMAL', 'Normal'), ('DIFFUSE', 'Albedo')): n = tree.nodes.new('CompositorNodeImage'); n.image = guides[what]; tree.links.new(n.outputs['Image'], clean.inputs[socket])
    put.base_path = WORK; put.format.file_format = 'OPEN_EXR'; put.format.color_depth = '32'; put.file_slots[0].path = 'clean-'; tree.links.new(take.outputs['Image'], clean.inputs['Image']); tree.links.new(clean.outputs['Image'], put.inputs[0])
    done = os.path.join(WORK, f'clean-{s.frame_current:04d}.exr'); os.path.exists(done) and os.remove(done); bpy.ops.render.render(scene='clean')
    if not os.path.exists(done): raise SystemExit('the denoiser wrote nothing: ' + done)
    back = bpy.data.images.load(done); px = np.empty(size * size * 4, 'f4'); back.pixels.foreach_get(px); bpy.data.images.remove(back); bpy.data.scenes.remove(s); return px.reshape(size, size, 4)[:, :, :3].mean(axis=2)


def write(o, folder, numbers=None):
    """Hands the laid out mesh to pack.py. numbers: which face of the house each face of the mesh is; written beside it for tools/seen.mjs."""
    mesh = o.data; mesh.calc_loop_triangles(); n = len(mesh.loop_triangles)
    loops, face = np.empty(n * 3, 'i4'), np.empty(n, 'i4'); mesh.loop_triangles.foreach_get('loops', loops); mesh.loop_triangles.foreach_get('polygon_index', face)
    vert = np.empty(len(mesh.loops), 'i4'); mesh.loops.foreach_get('vertex_index', vert)
    def page(flat): a = flat.reshape(-1, 3); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype('f8')      # Blender's axes to the page's
    co = np.empty(len(mesh.vertices) * 3, 'f4'); mesh.vertices.foreach_get('co', co); facing = np.empty(len(mesh.loops) * 3, 'f4'); mesh.corner_normals.foreach_get('vector', facing)
    def uv(name): a = np.empty(len(mesh.loops) * 2, 'f4'); mesh.uv_layers[name].uv.foreach_get('vector', a); return a.reshape(-1, 2)[loops]
    def attr(name): a = np.empty(len(mesh.polygons), 'i4'); mesh.attributes[name].data.foreach_get('value', a); return a[face]
    col = np.empty(len(mesh.polygons), 'i4'); mesh.polygons.foreach_get('material_index', col)
    palette = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'palette.json')))
    owners, _, _ = pack.house(folder, {'place': page(co)[vert[loops]], 'faces': page(facing)[loops], 'light': uv('light'), 'picture': uv('picture')},
                              {'col': col[face], **{k: attr(k) for k in ('room', 'glow', 'number', 'part', 'group')}}, kit.PARTS, palette, kit.MARKS)
    if numbers: np.array(numbers, '<u4')[face[owners]].tofile(os.path.join(folder, 'faces.bin'))
