# ABOUTME: Turns the house's shapes into Blender meshes, then takes a look (preview), bakes the light, or writes the files the page loads.
# ABOUTME: Run by blender --background; everything after -- is: preview <view,view,...> [width height samples] | lay <folder> | bake [size samples lights folder] | probes <steps.json> <out.npz> [samples]
import json, math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import kit

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WORK = os.environ['HOUSE_WORK']
palette = json.load(open(os.path.join(HERE, 'palette.json'), encoding='utf-8'))
kit.set_palette([p[0] for p in palette])

ONLY = os.environ.get('HOUSE_ONLY', '')     # build only these rooms while one of them is being made


def linear(hex_colour):
    out = []
    for i in (1, 3, 5):
        c = int(hex_colour[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1)


# The page is x right, y up, z towards the viewer. Blender is x right, y away, z up.
TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
def B(p): return Vector((p.x, -p.z, p.y))


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def materials():
    made = []
    for name, colour, _ in palette:
        m = bpy.data.materials.new(name); m.use_nodes = True
        nodes = m.node_tree.nodes; nodes.clear()
        out = nodes.new('ShaderNodeOutputMaterial'); diffuse = nodes.new('ShaderNodeBsdfDiffuse')
        diffuse.inputs['Color'].default_value = linear(colour)
        m.node_tree.links.new(diffuse.outputs[0], out.inputs[0])
        if name in ('bulb', 'shade'):
            glow = nodes.new('ShaderNodeEmission'); glow.inputs['Color'].default_value = linear(colour)
            glow.inputs['Strength'].default_value = 3 if name == 'bulb' else 1.2; glow.name = 'glow'
            ray = nodes.new('ShaderNodeLightPath'); mix = nodes.new('ShaderNodeMixShader')
            # Seen as bright, but gives no light: the lamps do that, so that a bulb never counts twice.
            m.node_tree.links.new(ray.outputs['Is Camera Ray'], mix.inputs[0]); m.node_tree.links.new(diffuse.outputs[0], mix.inputs[1])
            m.node_tree.links.new(glow.outputs[0], mix.inputs[2]); m.node_tree.links.new(mix.outputs[0], out.inputs[0])
        made.append(m)
    return made


def turned_outwards(faces):
    """Turns every face of every body to look out of it. It needs the whole bodies: of a box with sides missing nobody can tell which way is out,
    so this comes before the faces that are never seen are taken away."""
    bm = bmesh.new(); known, turn = {}, []
    for face in faces:
        if face['keep']: continue
        corners = []
        for i, p in zip(face['ids'], face['v']):
            key = (face['group'], i)
            if key not in known: known[key] = bm.verts.new(B(p))
            corners.append(known[key])
        if len(set(corners)) < 3: continue
        f = bm.faces.new(corners); f.normal_update(); turn.append((face, f, f.normal.copy()))
    bmesh.ops.recalc_face_normals(bm, faces=[f for _, f, _ in turn]); n = 0
    for face, f, was in turn:
        if f.normal.dot(was) >= 0: continue
        n += 1; face['v'] = face['v'][::-1]; face['ids'] = face['ids'][::-1]; face['uv'] = face['uv'] and face['uv'][::-1]
    bm.free(); print(f'{n} of {len(turn)} faces turned to look outwards')


def body(name, faces, mats):
    """One Blender mesh out of a list of faces that turned_outwards() has been over."""
    bm = bmesh.new()
    layers = {k: bm.faces.layers.int.new(k) for k in ('room', 'part', 'glow', 'group', 'number')}
    dens = bm.faces.layers.float.new('dens')
    uv = bm.loops.layers.uv.new('picture')
    known, dropped = {}, 0
    part_index = {n: i for i, n in enumerate(kit.PARTS)}
    for face in faces:
        corners = []
        for i, p in zip(face['ids'], face['v']):
            key = (face['group'], i)
            if key not in known: known[key] = bm.verts.new(B(p))
            corners.append(known[key])
        if len(set(corners)) < 3: dropped += 1; continue
        try: f = bm.faces.new(corners)
        except ValueError:
            # The same corners the other way round (a sheet with two sides) need corners of their own.
            corners = [bm.verts.new(c.co) for c in corners]; f = bm.faces.new(corners)
        f.material_index = face['col']; f.smooth = face['smooth']
        f[layers['room']] = face['room']; f[layers['part']] = part_index.get(face['part'], -1); f[layers['glow']] = face['glow']; f[layers['group']] = face['group']; f[layers['number']] = face['number']
        f[dens] = face['weight']
        if face['uv']:
            for loop, t in zip(f.loops, face['uv']): loop[uv].uv = t
    mesh = bpy.data.meshes.new(name); bm.to_mesh(mesh); bm.free()
    for m in mats: mesh.materials.append(m)
    mesh.set_sharp_from_angle(angle=math.radians(42))
    o = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(o)
    return o


def foliage(mats, name='leaves'):
    """All leaves as one mesh of small flat pieces, four corners each, in the order of kit.LEAVES."""
    v, f = [], []
    for at, long, wide, *_ in kit.LEAVES: i = len(v); v += [B(at - long), B(at + wide), B(at + long), B(at - wide)]; f.append((i, i + 1, i + 2, i + 3))
    mesh = bpy.data.meshes.new(name); mesh.from_pydata([p[:] for p in v], [], f)
    for m in mats: mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index', [l[3] for l in kit.LEAVES]); o = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(o); return o


def lamps(layer, power=1.0, colour=(1, 1, 1)):
    made = []
    for i, l in enumerate(kit.LAMPS):
        if l['layer'] != layer: continue
        kind = {'point': 'POINT', 'spot': 'SPOT', 'area': 'AREA'}[l['kind']]
        data = bpy.data.lights.new(f'{layer}{i}', kind); data.energy = l['power'] * power; data.color = colour
        if kind == 'AREA':
            data.shape = 'RECTANGLE'; data.size, data.size_y = l['size'] if isinstance(l['size'], tuple) else (l['size'],) * 2
        else: data.shadow_soft_size = l['size']
        if kind == 'SPOT': data.spot_size = math.radians(l['spread'] or 70); data.spot_blend = 0.6
        o = bpy.data.objects.new(data.name, data); o.location = B(l['at'])
        if l['aim'] is not None:
            o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (B(l['aim']) - B(l['at'])).to_track_quat('-Z', 'Y')
        bpy.context.scene.collection.objects.link(o); made.append(o)
    return made


def sun(power, colour=(1, 1, 1), towards=(0.5, -0.62, -0.6), soft=2.5):
    data = bpy.data.lights.new('sun', 'SUN'); data.energy = power; data.color = colour; data.angle = math.radians(soft)
    o = bpy.data.objects.new('sun', data); o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = B(Vector(towards)).to_track_quat('-Z', 'Y')
    bpy.context.scene.collection.objects.link(o); return o


def sky(strength, colour=(1, 1, 1), seen=None):
    w = bpy.data.worlds.new('sky'); bpy.context.scene.world = w; w.use_nodes = True
    n = w.node_tree.nodes; n.clear(); out = n.new('ShaderNodeOutputWorld'); a = n.new('ShaderNodeBackground')
    a.inputs[0].default_value = (*colour, 1); a.inputs[1].default_value = strength
    if seen:
        b = n.new('ShaderNodeBackground'); b.inputs[0].default_value = (*seen, 1); ray = n.new('ShaderNodeLightPath'); mix = n.new('ShaderNodeMixShader')
        w.node_tree.links.new(ray.outputs['Is Camera Ray'], mix.inputs[0]); w.node_tree.links.new(a.outputs[0], mix.inputs[1]); w.node_tree.links.new(b.outputs[0], mix.inputs[2]); w.node_tree.links.new(mix.outputs[0], out.inputs[0])
    else: w.node_tree.links.new(a.outputs[0], out.inputs[0])


def quiet_render(samples):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03; s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 4; s.cycles.use_denoising = True
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('HOUSE_THREADS', '4'))
    if os.environ.get('HOUSE_GPU'):
        prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == 'OPTIX'
        if not any(d.use for d in prefs.devices): raise SystemExit('no graphics card that Cycles can use')
        s.cycles.device = 'GPU'
    s.view_settings.view_transform = 'AgX' if os.environ.get('HOUSE_VIEW', 'AgX') == 'AgX' else 'Standard'


def camera(at, look, fov, w, h, shift=0.0):
    data = bpy.data.cameras.new('camera'); o = bpy.data.objects.new('camera', data); bpy.context.scene.collection.objects.link(o)
    o.location = B(Vector(at)); o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = (B(Vector(look)) - B(Vector(at))).to_track_quat('-Z', 'Y')
    data.sensor_fit = 'VERTICAL'; data.angle_y = math.radians(fov); data.shift_x = shift
    s = bpy.context.scene; s.camera = o; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100


def main():
    clear()
    import house
    house.build(ONLY)
    mats = materials(); turned_outwards(kit.FACES)
    print('faces', len(kit.FACES), 'parts', len(kit.PARTS), 'lamps', len(kit.LAMPS), 'leaves', len(kit.LEAVES))
    command = ARGS[0] if ARGS else 'preview'
    if command == 'preview':
        body('house', kit.FACES, mats); foliage(mats)
        w, h, spp = (int(a) for a in (ARGS[2:5] or (960, 600, 32))); light = os.environ.get('HOUSE_LIGHT', 'night')
        if light == 'night':
            lamps('lamps', 2.75, (1, 0.70, 0.40)); lamps('screens', 1.6, (0.42, 0.7, 1)); sun(1.2, (0.66, 0.78, 1)); sky(0.36, (0.55, 0.69, 1), seen=(0.006, 0.012, 0.028))
        elif light == 'day':
            sun(3.2, (1, 0.93, 0.82)); sky(0.9, (0.85, 0.92, 1), seen=(0.8, 0.87, 0.95)); lamps('lamps', 0.3, (1, 0.8, 0.55))
        else: sky(1.0, (1, 1, 1), seen=(0.9, 0.9, 0.9))
        quiet_render(spp)
        for name in ARGS[1].split(','):
            view = house.VIEWS[name]; camera(view['at'], view['look'], view['fov'], w, h, view.get('shift', 0))
            out = os.path.join(WORK, f'look-{name}{os.environ.get("HOUSE_TAG", "")}.png'); bpy.context.scene.render.filepath = out; bpy.ops.render.render(write_still=True); print('looked', out)
    elif command in ('bake', 'lay'):
        import bake
        getattr(bake, command)(sys.modules['__main__'], mats, ARGS[1:])
    elif command == 'probes':
        import probes
        probes.probes(sys.modules['__main__'], mats, ARGS[1:])
    else: raise SystemExit(f'no such command: {command}')


try: main()
except BaseException:
    import traceback
    print('FAILED', traceback.format_exc(), flush=True); sys.stdout.flush(); os._exit(1)
sys.stdout.flush()
