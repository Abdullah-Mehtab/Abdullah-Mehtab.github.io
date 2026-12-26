# ABOUTME: Asks the house how much light arrives at every step of Cassie's way, and from where, for each of the four lights apart (lamps, sky, sun, screens).
# ABOUTME: A tiny white ball at each step is baked like the house itself, so the numbers are in the house's own measure. Run by build.py: probes <steps.json> <out.npz>
import json, os, time
import bpy, bmesh
import numpy as np
import kit
from bake import LIGHTS, ghost

HIGH = 0.33          # the middle of her body over the ground, in metres
BALL = 0.02


def probes(main, mats, args):
    steps = np.array(json.load(open(args[0])), 'f8'); samples = int(args[2]) if len(args) > 2 else 256
    main.body('house', [f for f in kit.FACES if not ghost(f)], mats); main.foliage(mats)
    white = bpy.data.materials.new('ball'); white.use_nodes = True; white.node_tree.nodes.clear(); out, d = white.node_tree.nodes.new('ShaderNodeOutputMaterial'), white.node_tree.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value = (1, 1, 1, 1); white.node_tree.links.new(d.outputs[0], out.inputs[0])
    one = bmesh.new(); bmesh.ops.create_icosphere(one, subdivisions=2, radius=1.0); sides = np.array([v.co[:] for v in one.verts]); faces = np.array([[v.index for v in f.verts] for f in one.faces]); one.free()
    at = np.stack([steps[:, 0], -steps[:, 2], steps[:, 1] + HIGH], 1); n, m = len(at), len(sides)           # Blender's axes
    mesh = bpy.data.meshes.new('balls'); mesh.from_pydata((at[:, None] + sides[None] * BALL).reshape(-1, 3).tolist(), [], (faces[None] + (np.arange(n) * m)[:, None, None]).reshape(-1, 3).tolist()); mesh.materials.append(white); mesh.shade_smooth()
    o = bpy.data.objects.new('balls', mesh); bpy.context.scene.collection.objects.link(o); o.visible_shadow = o.visible_diffuse = False; got = mesh.color_attributes.new('got', 'FLOAT_COLOR', 'POINT'); mesh.color_attributes.active_color = got
    main.quiet_render(samples); s = bpy.context.scene; s.cycles.use_adaptive_sampling = False; s.cycles.sample_clamp_indirect = 1.5; s.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; found = {}
    for name in LIGHTS:
        t = time.time()
        for l in [x for x in bpy.data.objects if x.type == 'LIGHT']: bpy.data.objects.remove(l, do_unlink=True)
        main.sky(0.0)
        if name in ('lamps', 'screens'): main.lamps(name)
        elif name == 'sun': main.sun(3.0)
        else: main.sky(1.0)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); px = np.empty(n * m * 4, 'f4'); mesh.color_attributes['got'].data.foreach_get('color', px); found[name] = px.reshape(n, m, 4)[:, :, :3].mean(axis=2)
        print(f'{name}: {time.time() - t:.0f}s, median {np.median(found[name]):.3f}, most {found[name].max():.2f}', flush=True)
    np.savez(args[1], sides=np.stack([sides[:, 0], sides[:, 2], -sides[:, 1]], 1), **found)                    # the page's axes again
