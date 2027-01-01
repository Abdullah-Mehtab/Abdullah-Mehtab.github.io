# ABOUTME: Turns the page's Blender scripts into those of the house that Cassie can roam: small things stand loose, doors lead onto the terraces and into the yard, and what is not solid says so.
# ABOUTME: Usage: python loosen.py <the page's blender folder> <folder to write into>, which tools/build-play.sh does. What only a player sees (the scripts beside this one: the back of the house, the yard, the street, the far city) is copied beside them. It says so when a line of the page's scripts is not there any more.
import glob, os, shutil, sys
page, demo = sys.argv[1:]; os.makedirs(demo, exist_ok=True); [shutil.copy(f, demo) for f in glob.glob(page + '/*.py') + [page + '/palette.json'] + [f for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '*.*')) if not f.endswith('loosen.py')]]
def edit(name, *pairs):
    p = os.path.join(demo, name); s = open(p, encoding='utf-8').read()
    for a, b in pairs:
        if s.count(a) != 1: raise SystemExit(f'{name}: found {s.count(a)} times: {a[:90]}')
        s = s.replace(a, b)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)

# Two files are made of all this: the house, and what stands round it (called the city). Both are lit together, and each has a sheet of light of its own. Out there every body belongs to a part with a name of its own, because the page leaves out of the drawing what is out of sight.
edit('kit.py', ("'number': 0}\n", "'number': 0, 'set': 'house'}\n"), ("'keep': keep, 'number': _state['number']})", "'keep': keep, 'number': _state['number'], 'set': _state['set']})"), ("PALETTE[col], shade, _state['room']))", "PALETTE[col], shade, _state['room'], _state['set']))"), ("    PARTS[name] = {", "    if name in PARTS and _state['set'] != 'house': raise SystemExit(f'two parts are called {name}')\n    PARTS[name] = {"), ("'room': _state['room'], **more})", "'room': _state['room'], 'set': _state['set'], **more})"),
    ("@contextmanager\ndef weight(value):", "@contextmanager\ndef town():\n    \"\"\"What is built inside belongs to what stands round the house and not to the house.\"\"\"\n    before = _state['set']; _state['set'] = 'city'\n    try: yield\n    finally: _state['set'] = before\n\n\n@contextmanager\ndef weight(value):"))
edit('bake.py', ("SEEN = os.path.join(WORK, 'seen.json')", "SEEN = os.path.join(WORK, 'seen.json')\nSET = os.environ.get('HOUSE_SET', 'house')          # which of the two this is about: the other one throws its shadows and nothing else"),
    ("    order = sorted(shown, key=lambda f: ghost(f))", "    hidden += [f for f in shown if f['set'] != SET and not ghost(f)]; shown = [f for f in shown if f['set'] == SET]\n    order = sorted(shown, key=lambda f: ghost(f))"),
    ("kit.PARTS, palette, kit.MARKS)", "kit.PARTS, palette, [{k: v for k, v in m.items() if k != 'set'} for m in kit.MARKS if m['set'] == SET])"),
    ("table['leaves'] = pack.leaves(folder, kit.LEAVES, light)", "mine = [i for i, l in enumerate(kit.LEAVES) if l[6] == SET]; table['leaves'] = pack.leaves(folder, [kit.LEAVES[i] for i in mine], None if light is None else light[mine]) if mine else None"),
    ("import kit, pack\n", "import kit, pack, sheet as sheets\n"), ("o = main.body('shown', order, mats); lay_out(o, 2048); write(o, args[0], [f['number_of'] for f in order])", "o = main.body('shown', order, mats); sheets.lay_out(o, int(os.environ.get('SHEET', 3072)), hidden); write(o, args[0], [f['number_of'] for f in order])"),
    ("    return order, solid, hidden\n", "    return sheets.cut_marks(order), solid, hidden\n"), ("    order, _, _ = bodies(main, mats);", "    order, _, hidden = bodies(main, mats);"), ("    o = main.body('shown', order, mats); lay_out(o, size)\n", "    o = main.body('shown', order, mats); sheets.lay_out(o, size, hidden)\n"),
    ("    guides = {}; s.cycles.samples = 8; picked()", "    guides = {}; s.cycles.samples = 8; picked(); print(f'{SET}: {len(order)} faces to light, {len(hidden)} that only throw shadows', flush=True)"))
# A cloth has two faces in one place. Both sides are cut along the same line and lie a millimetre apart: a fold cut crosswise on its other side lies partly before itself, and every second flank of a curtain was black.
edit('kit.py', ("            f.append(tuple(q)); t.append([(i / nx, j / ny), ((i + 1) / nx, j / ny), ((i + 1) / nx, (j + 1) / ny), (i / nx, (j + 1) / ny)])\n", '''            q_ = [(i / nx, j / ny), ((i + 1) / nx, j / ny), ((i + 1) / nx, (j + 1) / ny), (i / nx, (j + 1) / ny)]
            for corners in (((0, 1, 2), (0, 2, 3)) if both else ((0, 1, 2, 3),)): f.append(tuple(q[k] for k in corners)); t.append([q_[k] for k in corners])
    behind = []
    if both:
        turned = [Vector() for _ in v]
        for a, b, c in f:
            n = (Vector(v[b]) - Vector(v[a])).cross(Vector(v[c]) - Vector(v[a]))
            for k in (a, b, c): turned[k] += n
        behind = [tuple(Vector(p) - n.normalized() * 0.001) for p, n in zip(v, turned)]
'''), ("        if both: add(v, f, col,", "        if both: add(behind, f, col,"))
edit('kit.py', ("_next_group = [1]\n", "_next_group = [1]\n# Numbers that say to solid.js: nothing meets it (wires, leaves), it is in the way but nobody stands on it (points of a battlement), claws hold on it (bark), it is a ladder. To house.js: it has floodlights of its own, it is water that lies still. And to bake.py: it lies flat on something and throws no shadow on it, or its edge would be a black line.\n# What nobody meets goes out of the picture when the camera is right before it, because a cloth or a leaf would fill it. A wire, a pipe, a paper on a wall or a strap does not, so they have a number of their own (LINE), which tube and lathe give to whatever is thin.\nAIRY, SLICK, CLIMB, LADDER, FLOODLIT, STILL, THIN, LINE = 255, 254, 253, 251, 250, 249, 248, 247\ndef slim(r): return LINE if _state['number'] == AIRY and r < 0.04 else _state['number']\n"),
    ("        add(v, f, col, smooth=smooth, glow=glow)\n\n\ndef cyl(", "        with numbered(slim(max(r for r, _ in profile))): add(v, f, col, smooth=smooth, glow=glow)\n\n\ndef cyl("), ("    add(v, f, col, smooth=smooth, glow=glow)\n\n\ndef bend(", "    with numbered(slim(r)): add(v, f, col, smooth=smooth, glow=glow)\n\n\ndef bend("), ('@contextmanager\ndef numbered(value):', '''_loose = [0]
def loose(kind, x, y, z, high, wide, **turn):
    """Something that stands loose and falls when Cassie pushes it: a part of its own that stands on the point given. kind: what it is made of, which is how it sounds. high, wide: its height and half its width, in metres. Its name says all of that to the page."""
    _loose[0] += 1; return part(f'loose{_loose[0]}_{kind}_{round(high * 1000)}_{round(wide * 1000)}', x, y, z, **turn)


def stands(kind, high, wide):
    """Something larger, drawn round its own foot, that carries her and is in her way until she knocks it over: a chair, a stool, a plant in its tin. solid.js keeps such a thing apart from the walls. high, wide: as above."""
    _loose[0] += 1; return part(f'stands{_loose[0]}_{kind}_{round(high * 1000)}_{round(wide * 1000)}')


def holds(w, h, z=0.014):
    """The face of a ladder as claws feel it: nothing of it is drawn. As wide as w, as high as h, from the foot up."""
    MARKS.append({'what': 'holds', 'at': [round(a, 3) for a in world(0, h / 2, z)], 'corners': [[round(a, 3) for a in world(*p)] for p in ((-w / 2, 0, z), (w / 2, 0, z), (w / 2, h, z), (-w / 2, h, z))], 'room': _state['room'], 'set': _state['set']})


@contextmanager
def numbered(value):'''))
# Whoever walks through the rooms gets near to where two pieces of furniture end in one plane.
edit('build.py', ("        import probes\n", "        import lamps, probes; lamps.write(os.path.join(os.path.dirname(ARGS[2]), 'lamps.json'), kit.LAMPS)\n"))
edit('build.py', ("import kit\n\nARGS", "import kit, planes\n\nARGS"), ("turned_outwards(kit.FACES)\n    print('faces'", "turned_outwards(kit.FACES); planes.settle(kit.FACES)\n    print('faces'"))
# The border round what is baked is ours (sheet.py, spread).
edit('bake.py', ("s.render.bake.margin = 5; ", "s.render.bake.margin = 0; "), ("image.colorspace_settings.name = 'Non-Color'\n", "image.colorspace_settings.name = 'Non-Color'; sheets.empty(image, size)\n"),
    ("guides[what] = sheet(what); bpy.ops.object.bake(type=what, margin=5, use_clear=False, **more)", "guides[what] = sheet(what); bpy.ops.object.bake(type=what, margin=0, use_clear=False, **more)"))
edit('bake.py', ("'truck', 'stitch')", "'truck', 'stitch', 'loose', 'stands', 'hung', 'lever', 'spill')"), ("'light': uv('light')", "'light': uv('shown')"), ("face['glow'] >= 2 or face['part']", "face['glow'] >= 2 or face['number'] in (kit.THIN, kit.STILL) or face['part']"))
# All the lights first, because only all of them together say which dots are hidden, and then each is cleaned. The shapes are written after that: a hidden edge is shown in the light of its neighbour.
edit('bake.py', ("write(o, folder); tree = main.foliage(mats)", "whole = o.copy(); whole.data = o.data.copy(); tree = main.foliage(mats)"), ("    on_leaves = {}\n", "    on_leaves, baked = {}, {}\n"), ('''        image = sheet(name); picked()
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=5, use_clear=False)
        grey = np.maximum(cleaned(image, size, guides), 0)
        np.save(os.path.join(WORK, f'light-{name}.npy'), grey.astype('f4')); print(f'{name}: {time.time() - t:.0f}s, median {np.median(grey[grey > 0]):.3f}, 99% under {np.quantile(grey[grey > 0], 0.99):.3f}, most {grey.max():.2f}', flush=True)
        if name != 'screens': on_leaves[name] = leaf_light(tree); print(f'  on the leaves: median {np.median(on_leaves[name]):.3f}, most {on_leaves[name].max():.2f}', flush=True)
''', '''        baked[name] = sheet(name); picked()
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0, use_clear=False); print(f'{name}: {time.time() - t:.0f}s', flush=True)
        if name != 'screens': on_leaves[name] = leaf_light(tree); print(f'  on the leaves: median {np.median(on_leaves[name]):.3f}, most {on_leaves[name].max():.2f}', flush=True)
    s.cycles.samples = 1; ways = {}
    for what, more in (('POSITION', {}), ('NORMAL', {'normal_space': 'OBJECT'})): ways[what] = sheet(what); picked(); bpy.ops.object.bake(type=what, margin=0, use_clear=False, **more)
    got, bright = sheets.reached(baked.values(), size); got &= ~sheets.covered(whole.data, hidden, ways['POSITION'], ways['NORMAL'], bright, size); near = sheets.nearest(got); sheets.hem(whole.data, got, bright); write(whole, folder); [sheets.spread(guides[what], size, near, False, what == 'DIFFUSE') for what in guides]
    for name, image in baked.items():
        sheets.spread(image, size, near); grey = sheets.paint_tiles(sheets.even_out(sheets.bordered(np.maximum(cleaned(image, size, guides), 0), near), name), name)
        np.save(os.path.join(WORK, f'light-{name}.npy'), grey.astype('f4')); print(f'{name}: median {np.median(grey[grey > 0]):.3f}, 99% under {np.quantile(grey[grey > 0], 0.99):.3f}, most {grey.max():.2f}', flush=True)
'''))
# Places are whole numbers from one end of the house or the city to the other. What lies far off is written twenty times smaller and grown again by its own matrix, so that the cups on the tables close by do not get crooked for its sake.
# A part that stands still is written in the metres of the place, whatever frame it was opened in. What moves inside it hangs there in those metres too.
edit('pack.py', ("                if inside is not None: pivot = ", "                if inside is not None and (parts[inside]['moves'] or parts[inside]['inside'] is not None): pivot = "), ("def house(folder, corner, tri, parts, palette, marks, extra=None):", "FAR, ROUND, GROWN = 47, (-12.5, 0, 2), 20          # further than so many metres from this point is far off\n\n\ndef house(folder, corner, tri, parts, palette, marks, extra=None):"),
    ("names = list(parts); place = corner['place']; low = place.min(0) - 0.01; span = float((place.max(0) - low).max() + 0.01)", "names = list(parts); place = corner['place']; per = np.repeat(tri['part'], 3); far = {i for i, n in enumerate(names) if not parts[n]['moves'] and parts[n]['inside'] is None and (per == i).any() and np.abs(place[per == i] - ROUND).max() > FAR}; close = place[~np.isin(per, list(far))]; low = close.min(0) - 0.01; span = float((close.max(0) - low).max() + 0.01)"),
    ("        info = parts[names[p]] if p >= 0 else None; mine =", "        info = parts[names[p]] if p >= 0 else None\n        if p in far: info = {**info, 'pivot': np.diag([GROWN, GROWN, GROWN, 1.0])}\n        mine ="),
    ("own = info is not None and (info['moves'] or info['inside'] is not None);", "own = info is not None and (info['moves'] or info['inside'] is not None or p in far);"),
    # A part that is lit like the faces of one colour in another part (like, set by whoever draws it).
    ("        facing = facing / np.maximum(", "        if info and 'like' in info: corner['light'][at] = corner['light'][np.repeat((tri['part'] == names.index(info['like'][0])) & (tri['col'] == info['like'][1]), 3)].mean(0)\n        facing = facing / np.maximum("))
edit('things.py', ("    add(v, f, col, smooth=True, keep=True); add(v, f, col, smooth=True, flip=True, keep=True)", "    with numbered(AIRY): add(v, f, col, smooth=True, keep=True); add(v, f, col, smooth=True, flip=True, keep=True)"), ("    tube(bend(points, 7), r, col, 6)", "    with numbered(AIRY): tube(bend(points, 7), r, col, 6)"), ('''    lathe([(r * 0.8, 0), (r, 0.012), (r, h), (r * 0.88, h), (r * 0.86, h * 0.72), (0, h * 0.72)], x, y, z, col, 16, caps='b')
    cyl(r * 0.86, 0.002, x, y + h * 0.74, z, fill, 14, caps='t')
    with at(x, y, z, ry=ry): tube(''', '''    with loose('cup', x, y, z, h, r):
      lathe([(r * 0.8, 0), (r, 0.012), (r, h), (r * 0.88, h), (r * 0.86, h * 0.72), (0, h * 0.72)], 0, 0, 0, col, 16, caps='b')
      cyl(r * 0.86, 0.002, 0, h * 0.74, 0, fill, 14, caps='t')
      with at(ry=ry): tube('''))
# What stands loose here can fall over, and then one sees it from below: its outline begins in its middle, so that it is closed there.
edit('kitchen.py',
    ("cyl(0.055 - k * 0.006, h, x, 0.925, z + 0.2, c_, 16, c=0.006); cyl(0.056 - k * 0.006, 0.02, x, 0.925 + h, z + 0.2, 'woodLight', 16, c=0.004)",
     "\n            with loose('jar', x, 0.925, z + 0.2, h + 0.02, 0.055 - k * 0.006): cyl(0.055 - k * 0.006, h, 0, 0, 0, c_, 16, c=0.006); cyl(0.056 - k * 0.006, 0.02, 0, h, 0, 'woodLight', 16, c=0.004)"),
    ("ball(0.034, -1.55 + dx, 0.978, z + 0.34 + dz, c_, 12, 8, squash=(1, 0.86, 1))",
     "\n            with loose('soft', -1.55 + dx, 0.947, z + 0.34 + dz, 0.06, 0.034): ball(0.034, 0, 0.030, 0, c_, 12, 8, squash=(1, 0.86, 1))"),
    ("with at(0.68, 0.925, z + 0.26): cyl(0.045, 0.13", "with loose('jar', 0.68, 0.925, z + 0.26, 0.27, 0.05): cyl(0.045, 0.13"),
    ("with at(0.15, 0.965, z + 0.36): lathe([(0.075, 0), (0.09, 0.03)", "with loose('tin', 0.15, 0.965, z + 0.36, 0.2, 0.09): lathe([(0, 0), (0.075, 0), (0.09, 0.03)"),
    ("            for x, zz in ((-0.27, 0.14), (0.3, -0.05)): mark('steam', x, 0.835, zz, high=0.34, wide=0.045, count=14)\n", ''),
    ("with at(0.05, 0.755, 0.28): lathe([(0.05, 0), (0.12, 0.014)", "with loose('cup', 0.05, 0.755, 0.28, 0.03, 0.12): lathe([(0, 0), (0.05, 0), (0.12, 0.014)"),
    ("for s, c_ in ((-1, 'red'), (1, 'red')): lathe([(0.085, 0.006), (0.1, 0.012), (0.082, 0.06), (0.074, 0.06), (0.066, 0.024), (0, 0.024)], s * 0.125, 0, 0, c_, 22)\n            cyl(0.069, 0.002, 0.125, 0.045, 0, 'glass', 18)",
     "for s, c_ in ((-1, 'red'), (1, 'red')):\n                with loose('tin', s * 0.125, 0.006, 0, 0.054, 0.1):\n                    lathe([(0, 0), (0.085, 0), (0.1, 0.006), (0.082, 0.054), (0.074, 0.054), (0.066, 0.018), (0, 0.018)], 0, 0, 0, c_, 22)\n                    if s > 0: cyl(0.069, 0.002, 0, 0.039, 0, 'glass', 18)"))
edit('study.py', ("with at(0.09, top, 0.02): cyl(0.022, 0.03, 0, 0, 0, 'red', 14", "with loose('wood', 0.09, top, 0.02, 0.1, 0.022): cyl(0.022, 0.03, 0, 0, 0, 'red', 14"))
# Under the bench she could jump into the gap between two boxes and had no room there to turn round. The right one is as much wider as the gap was.
edit('workshop.py', ("(0.92, 0.76, 0.36, 'woodLight')", "(0.86, 0.88, 0.36, 'woodLight')"), ("cyl(0.045, 0.1, x, top, -0.18, 'glass', 14); cyl(0.04, 0.05, x, top + 0.004, -0.18, c_, 12); cyl(0.047, 0.02, x, top + 0.1, -0.18, ('red', 'yellow', 'blue')[k], 14, c=0.003)",
    "\n                with loose('jar', x, top, -0.18, 0.12, 0.046): cyl(0.045, 0.1, 0, 0, 0, 'glass', 14); cyl(0.04, 0.05, 0, 0.004, 0, c_, 12); cyl(0.047, 0.02, 0, 0.1, 0, ('red', 'yellow', 'blue')[k], 14, c=0.003)"))
# The quilt's end behind the foot of the bed: a flat strip that stands up there and was half inside the quilt. From the page it is a hand's breadth of blue, here one looks at it from a step away.
edit('bedroom.py', ("            sheet(1.02, 0.34, 0, 0.44, 1.108, 'quilt', nx=12, ny=3, shape=lambda u, v: (0, 0, 0.014 * math.sin(u * 26) * (1 - v)), both=True, uv=False)\n", ''))
edit('bedroom.py', ("        ball(0.037, 1.98, 0.037, -0.72, 'red', 14, 9)\n", "        with loose('ball', -1.92, 0, -0.62, 0.074, 0.037): ball(0.037, 0, 0.037, 0, 'red', 14, 9)\n"), ("with at(2.22, 0, -0.95, rz=-9, ry=-20):", "with at(-2.22, 0, -0.95, rz=9, ry=20):"))
edit('garage.py',
    ("cyl(0.06, 0.2, x, 1.58, z + 0.18, c_, 14, c=0.012); cyl(0.024, 0.02, x, 1.78, z + 0.18, 'charcoal', 10)", "\n            with loose('tin', x, 1.58, z + 0.18, 0.22, 0.06): cyl(0.06, 0.2, 0, 0, 0, c_, 14, c=0.012); cyl(0.024, 0.02, 0, 0.2, 0, 'charcoal', 10)"),
    ("            box(0.3, 0.12, 0.18, -0.08, 0.88, 0, 'blue', c=0.01); tube([(-0.2, 1.0, 0), (-0.2, 1.05, 0), (0.04, 1.05, 0), (0.04, 1.0, 0)], 0.009, 'black', 6)\n", "            with loose('tin', -0.08, 0.88, 0, 0.17, 0.13): box(0.3, 0.12, 0.18, 0, 0, 0, 'blue', c=0.01); tube([(-0.12, 0.12, 0), (-0.12, 0.17, 0), (0.12, 0.17, 0), (0.12, 0.12, 0)], 0.009, 'black', 6)\n"),
    ("        with at(-2.05, 0, -1.2):\n            lathe([(0.15, 0)", "        with loose('soft', -2.05, 0, -1.2, 0.42, 0.15):\n            lathe([(0, 0), (0.15, 0)"),
    ("lathe([(0.088, 0.15), (0.066, 0.25)], col='white', seg=20)", "lathe([(0.0870, 0.15), (0.0915, 0.15), (0.0670, 0.25), (0.0625, 0.25)], col='white', seg=20)"))          # its white band lay half inside the cone
edit('hall.py', ("with at(0.42, 0.82, 0.04): lathe([(0.05, 0), (0.13, 0.03)", "with loose('cup', 0.42, 0.82, 0.04, 0.07, 0.13): lathe([(0, 0), (0.05, 0), (0.13, 0.03)"))
edit('car.py', ("MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), *['..'] * 5, 'play', 'game-assets', 'sabre-turbo.glb')", "MODEL = 'play/game-assets/sabre-turbo.glb'"))
# What the page never shows: the inside of the shades, of the boxes that stand open and of the safe, both sides of the reels, and the truck from the house.
edit('kit.py', ("def box(w, h, d, x=0, y=0, z=0,", '''def inner_skin(profile, x=0, y=0, z=0, col='white', seg=22, glow=0):
    """The inside of a shade that is open below: turned like a lathe, but its faces look in and down, to whoever stands under it. profile: radius and height from the rim up to the middle."""
    v = [(x + r * math.cos(2 * math.pi * k / seg), y + h, z + r * math.sin(2 * math.pi * k / seg)) for r, h in profile for k in range(seg)]
    add(v, [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(len(profile) - 1) for k in range(seg)], col, smooth=True, glow=glow, keep=True)


def box_inside(w, d, top, thick, deep, col):
    """The inside of a box that is open above: its rim at the height top, its four walls so thick, its floor so far under the rim."""
    a, b = w / 2, d / 2; ring = lambda i, y: [(i - a, y, i - b), (a - i, y, i - b), (a - i, y, b - i), (i - a, y, b - i)]
    v = ring(0.005, top) + ring(thick, top) + ring(thick, top - deep); add(v, [(q + k, q + 4 + k, q + 4 + (k + 1) % 4, q + (k + 1) % 4) for q in (0, 4) for k in range(4)] + [(8, 11, 10, 9)], col, keep=True)


def box(w, h, d, x=0, y=0, z=0,'''))
edit('things.py', ("            lathe([(r * 0.97, 0.002), (r * 0.33, 0.125), (0.0, 0.14)], col=inside, seg=22, glow=1)", "            inner_skin([(r * 0.97, 0.002), (r * 0.33, 0.125), (0.015, 0.14)], col=inside, seg=22, glow=1)"))
edit('hall.py', ("lathe([(0.157, 0.312), (0.098, 0.519)], col='shade', seg=24, glow=2)", "inner_skin([(0.157, 0.312), (0.098, 0.519)], col='shade', seg=24, glow=2)"))
edit('bedroom.py', ("lathe([(0.117, 0.002), (0.073, 0.149)], 0, 0.64, 0, 'shade', 20, glow=2)", "inner_skin([(0.117, 0.002), (0.073, 0.149)], 0, 0.64, 0, 'shade', 20, glow=2)"),
    ("box(0.36, 0.05, 0.28, 0, 0, 0, 'charcoal', c=0.008, skip='t');", "box(0.36, 0.05, 0.28, 0, 0, 0, 'charcoal', c=0.008, skip='t'); box_inside(0.36, 0.28, 0.05, 0.012, 0.042, 'charcoal');"),
    ("box(0.36, 0.32, 0.5, 0, 0, 0, 'woodLight', c=0.006, skip='t');", "box(0.36, 0.32, 0.5, 0, 0, 0, 'woodLight', c=0.006, skip='t'); box_inside(0.36, 0.5, 0.32, 0.012, 0.308, 'woodLight');"))
edit('study.py', ("                lathe([(0.09, -0.118), (0.064, -0.035), (0, 0.0)], col='cream', seg=20, glow=1)", "                inner_skin([(0.09, -0.118), (0.064, -0.035), (0.012, 0.0)], col='cream', seg=20, glow=1)"),
    ("            with at(-0.29, 0.05, 0.25, ry=-38):", "            with at(0, 0.33, 0, rx=90): box_inside(0.62, 0.60, 0.25, 0.06, 0.16, 'metalDark')\n            with at(-0.29, 0.05, 0.25, ry=-38):"))
edit('workshop.py', ("(0.03, 0.05), (0.055, 0.05), (0.055, 0.058)], col='woodLight', seg=16, rx=90)", "(0.03, 0.05), (0.055, 0.05), (0.055, 0.058), (0.012, 0.058), (0.012, 0.030)], col='woodLight', seg=16, rx=90)"),
    ("lathe([(0.1, -0.03), (0.125, -0.02), (0.125, 0.015), (0.1, 0.025)], col='cream', seg=26);", "lathe([(0.1, -0.03), (0.125, -0.02), (0.125, 0.015), (0.1, 0.025)], col='cream', seg=26); inner_skin([(0.1, -0.03), (0.1, 0.025)], col='cream', seg=26);"))
edit('street.py', ("box(0.09, 0.22, 0.1, 2.0, 1.5, 0.95, 'charcoal', c=0.02)\n", """box(0.09, 0.22, 0.1, 2.0, 1.5, 0.95, 'charcoal', c=0.02)
        with at(s=(1, 1, -1)):
            for y in (1.16, 2.2): box(2.8, 0.03, 0.014, -0.82, y, 0.955, 'metal')
            for px in (-1.3, -0.35): box(0.03, 1.04, 0.014, px, 1.17, 0.955, 'metal')
            prism([(0.98, 1.42), (1.86, 1.42), (1.55, 2.05), (0.98, 2.05)], 0.02, 0, 0, 0.912, 'glass'); box(0.018, 0.62, 0.016, 0.88, 1.36, 0.9, 'blueDark'); box(0.12, 0.025, 0.03, 1.0, 1.22, 0.91, 'steel', c=0.005); box(0.09, 0.22, 0.1, 2.0, 1.5, 0.95, 'charcoal', c=0.02)
"""), ("""                lathe([(0.2, -0.12), (0.38, -0.12), (0.42, -0.08), (0.42, 0.08), (0.38, 0.12), (0.2, 0.12), (0.18, 0.09), (0, 0.09)], 0, 0, s * 0.76, 'rubber', 22, rx=90)
                lathe([(0.2, 0.0), (0.2, 0.1), (0.15, 0.125), (0.05, 0.13), (0, 0.13)], 0, 0, 0.76, 'steel', 18, rx=90) if s > 0 else None
            for k in range(5):
                with at(0, 0, 0.885, rz=72 * k): cyl(0.022, 0.012, 0.11, 0, -0.004, 'charcoal', 8, rx=90)
""", """              with at(0, 0, s * 0.76, ry=0 if s > 0 else 180):
                lathe([(0, -0.09), (0.18, -0.09), (0.2, -0.12), (0.38, -0.12), (0.42, -0.08), (0.42, 0.08), (0.38, 0.12), (0.2, 0.12), (0.18, 0.09), (0, 0.09)], col='rubber', seg=22, rx=90)
                lathe([(0.2, 0.0), (0.2, 0.1), (0.15, 0.125), (0.05, 0.13), (0, 0.13)], col='steel', seg=18, rx=90)
                for k in range(5):
                    with at(0, 0, 0.125, rz=72 * k): cyl(0.022, 0.012, 0.11, 0, -0.004, 'charcoal', 8, rx=90)
"""))
# One walks round the car here: it gets all four wheels, as large and as far out as the model has them, and its glass and the shadows over the wheels look outwards on both sides.
edit('car.py', ("""        for side in (-1, 1):
            mine = [w for w in wheels if w[2] > middle[2] and (w[0] - middle[0]) * side > 0]; tyre = max(mine, key=lambda w: w[3]); r = tyre[3] / 2; k = r / 0.47
            lathe([(0.3 * k, -0.13), (0.44 * k, -0.13), (r, -0.08), (r, 0.08), (0.44 * k, 0.13), (0.3 * k, 0.13), (0.28 * k, 0.09), (0, 0.09)], tyre[0] - middle[0], tyre[1] - ground, tyre[2] - middle[2], 'rubber', 22, rz=-90 * side)
""", """        for side, ahead in ((s, a) for s in (-1, 1) for a in (True, False)):
            tyre = max((w for w in wheels if (w[2] > middle[2]) == ahead and (w[0] - middle[0]) * side > 0), key=lambda w: w[3])
            with at(tyre[0] - middle[0], tyre[1] - ground, tyre[2] - middle[2], rz=-90 * side):
                lathe([(0, -0.17), (0.25, -0.17), (0.287, -0.243), (0.34, -0.265), (0.395, -0.240), (0.425, -0.185), (0.432, -0.10), (0.432, 0.10), (0.425, 0.185), (0.395, 0.240), (0.34, 0.265), (0.30, 0.250), (0.285, 0.170), (0, 0.170)], col='rubber', seg=28)
                lathe([(0, 0.157), (0.297, 0.157), (0.297, 0.190), (0.286, 0.203), (0.250, 0.206), (0.195, 0.198), (0, 0.196)], col='steel', seg=28); lathe([(0, 0.190), (0.187, 0.190), (0.178, 0.212), (0.100, 0.216), (0, 0.216)], col='metalDark', seg=24); lathe([(0, 0.210), (0.066, 0.210), (0.063, 0.232), (0.045, 0.237), (0, 0.238)], col='steel', seg=16)
"""), ("""                add([v[i] for i in used], [tuple(new[i] for i in f) for f in faces], col, glow=4 if col == 'bulb' else 0)
""", """                pts, tris, sheet_ = [Vector(v[i]) for i in used], [tuple(new[i] for i in f) for f in faces], name.startswith(('Glass_', 'WheelArch_'))
                if sheet_ and sum(((pts[b] - pts[a]).cross(pts[c] - pts[a]).dot(pts[a] - Vector((0, 0.7, 0))) for a, b, c in tris)) < 0: tris = [t[::-1] for t in tris]
                add(pts, tris, col, glow=4 if col == 'bulb' else 0, keep=sheet_)
"""))
# What only a player sees comes after the page's rooms. A script that is not there is an error here: the page's own list passes over it without a word.
edit('house.py', ("'garage', 'hall', 'street'):", "'garage', 'hall', 'street', 'finish', 'mango', 'city'):"), ("            if missing.name != name: raise\n            continue", "            raise SystemExit(f'there is no script {missing.name}.py')"),
    ("one(STUDY, 'wallStudy', 'floorWood', 1, back=", "one(STUDY, 'wallStudy', 'floorWood', 1, left=[(0.75, 0, 1.55, 2.1)], back="), ("one(BEDROOM, 'wallBed', 'floorTerrazzo', -1, back=", "one(BEDROOM, 'wallBed', 'floorTerrazzo', -1, right=[(0.22, 0, 1.02, 2.1)], back="))
# Upstairs a door from each room onto the terrace beside it, downstairs one from the arcade into the yard behind the house, and one over it to a balcony.
edit('front.py', ("panel((s * TOWER, STOREY, FACE if s > 0 else -REAR), (0, 0, -s), (0, 1, 0), FACE + REAR, STOREY, 'brickOld')", "panel((s * TOWER, STOREY, FACE if s > 0 else -REAR), (0, 0, -s), (0, 1, 0), FACE + REAR, STOREY, 'brickOld', [(FACE + 0.22, -0.001, FACE + 1.02, 2.1)] if s > 0 else [(REAR - 1.55, -0.001, REAR - 0.75, 2.1)])"))
edit('courtyard.py', ("panel((-YARD, y, -REAR), (1, 0, 0), (0, 1, 0), 2 * YARD, STOREY, 'wallStair')", "panel((-YARD, y, -REAR), (1, 0, 0), (0, 1, 0), 2 * YARD, STOREY, 'wallStair', [(YARD - 0.62, -0.001, YARD + 0.62, 2.12) if y == 0 else (YARD - 0.55, -0.001, YARD + 0.55, 2.05)])"),
    ("    for cx in at_:\n        with at(cx, y, -REAR), weight(0.9):", "    for cx in (-2.1, 2.1):\n        with at(cx, y, -REAR), weight(0.9):"))
# What nobody meets, what nobody stands on, and what claws hold on.
edit('masonry.py', ("        for i in range(n): prism([(-step * 0.40, 0)", "        for i in range(n):\n          with numbered(SLICK): prism([(-step * 0.40, 0)"),
    ('    line = sag(a, b, drop, n * 2); tube(line, 0.007, \'black\', 5); r = 0.031\n    for k in range(n):\n        px, py, pz = line[2 * k + 1]; cyl(', '    line = sag(a, b, drop, n * 2); r = 0.031\n    with numbered(AIRY): tube(line, 0.007, \'black\', 5)\n    for k in range(n):\n        px, py, pz = line[2 * k + 1]\n        with numbered(AIRY): cyl('),
    # She sits beside the brass top of the pavilion, so its two bulbs are round.
    ("    lathe([(0.12, 0), (0.05, 0.08), (0.10, 0.18), (0.03, 0.27), (0.06, 0.36), (0, 0.55)], x, edge - 0.01 + 1.142 * h, z, 'brass', 12)", "    with numbered(SLICK): lathe([(0.124, 0), (0.118, 0.012), (0.094, 0.028), (0.067, 0.048), (0.050, 0.070), (0.048, 0.084), (0.060, 0.100), (0.082, 0.124), (0.096, 0.150), (0.100, 0.178), (0.093, 0.205), (0.073, 0.232), (0.046, 0.253), (0.032, 0.267), (0.030, 0.279), (0.040, 0.295), (0.054, 0.319), (0.060, 0.343), (0.054, 0.368), (0.038, 0.390), (0.023, 0.408), (0.015, 0.434), (0.010, 0.474), (0.005, 0.522), (0, 0.55)], x, edge - 0.01 + 1.142 * h, z, 'brass', 24)"),
    # The pipe that lets the water out when the tank is full comes down straight, held at its stand, and ends open over the roof.
    ("    tube(bend([(x, y + 0.95, z + 0.55), (x, y + 0.92, z + 0.72), (x + 0.16, y + 0.5, z + 0.85), (x + 0.2, y + 0.03, z + 0.86), (x + 0.4, y + 0.03, z + 1.3)], 5), 0.018, 'steel', 7)", """    p = z + 0.655
    with numbered(SLICK):
        tube(bend([(x, y + 0.945, z + 0.52), (x, y + 0.940, z + 0.60), (x, y + 0.905, p - 0.012), (x, y + 0.84, p), (x, y + 0.55, p), (x, y + 0.24, p), (x, y + 0.13, p + 0.006), (x, y + 0.075, p + 0.036), (x, y + 0.052, p + 0.105)], 3), 0.018, 'steel', 12, ends=False); cyl(0.0145, 0.003, x, y + 0.052, p + 0.104, 'black', 12, rx=108)
        for q, foot in ((0.765, 0.525), (0.372, 0.42)): box(0.026, 0.026, p - 0.016 - z - foot, x, y + q, (z + foot + p - 0.016) / 2, 'metalDark', skip='kf'); lathe([(0.0185, -0.002), (0.0215, 0.002), (0.0215, 0.024), (0.0185, 0.028)], x, y + q, p, 'metalDark', 12)"""),
    # She lies on the string beds, so their legs and rails are rounder and the web is woven.
    ("(0.035, 0.5), (0, 0.52)], sx, 0, sz, 'wood', 10)", "(0.035, 0.5), (0, 0.52)], sx, 0, sz, 'wood', 16)"), ("tube([(sx, 0.38, -0.42), (sx, 0.38, 0.42)], 0.028, 'wood', 8)", "tube([(sx, 0.38, -0.42), (sx, 0.38, 0.42)], 0.028, 'wood', 12)"), ("tube([(-0.92, 0.38, sz), (0.92, 0.38, sz)], 0.028, 'wood', 8)", "tube([(-0.92, 0.38, sz), (0.92, 0.38, sz)], 0.028, 'wood', 12)"), ("rbox(1.78, 0.03, 0.8, 0, 0.375, 0, 'cloth', r=0.012, seg=1)", "rbox(1.78, 0.03, 0.8, 0, 0.375, 0, 'clothCream', r=0.012, seg=1)"))
edit('tree.py', ("line = bend([tuple(a), tuple(mid), tuple(b)], 3)\n        tube(line, thick", "line = bend([tuple(a), tuple(mid), tuple(b)], 3)\n        with numbered(CLIMB if depth else AIRY): tube(line, thick"),
    ("        if depth: ball(thick * 0.72", "        if depth:\n          with numbered(CLIMB): ball(thick * 0.72"), ("        tube(line, 0.03, 'bark', 5, taper", "        if x < 19 or max(p[0] for p in line) < 19.66:\n          with numbered(AIRY): tube(line, 0.03, 'mangoBark', 7, taper"),
    # Its foot is hidden behind a wall on the page. Seen from the yard nine stems in one point would look like a broken umbrella, so they stand beside each other. Of the bush at the garden wall five would stand in that wall, and it has the other four.
    ("line = bend([(x, 0, z), (x + far[0] * 0.25, y * 0.6, z + far[1] * 0.25),", "line = bend([(x + 0.13 * math.cos(a), -0.05, z + 0.11 * math.sin(a)), (x + 0.10 * math.cos(a) + far[0] * 0.15, y * 0.6, z + 0.08 * math.sin(a) + far[1] * 0.15),"))
# The walls of the stair well are brick, so that one sees where one is from close by, and go up behind the cut edge of the stone round its hole, or that edge would be a black line from inside.
edit('roof.py', ("-5.3, -YARD - 0.2, -4.3, -5.7; y, high = STOREY, STOREY", "-5.3, -YARD - 0.2, -4.3, -5.7; y, high = STOREY, STOREY + 0.011"), ("x1 - x0, high, 'wallStair'); panel((x0, y, z0), (0, 0, -1), (0, 1, 0), z0 - z1, high, 'wallStair'); panel((x1, y, z0), (-1, 0, 0), (0, 1, 0), x1 - x0, high, 'wallStair')", "x1 - x0, high, 'brickOld'); panel((x0, y, z0), (0, 0, -1), (0, 1, 0), z0 - z1, high, 'brickOld'); panel((x1, y, z0), (-1, 0, 0), (0, 1, 0), x1 - x0, high, 'brickOld')"), ("z0 - z1, high, 'wallStair', [(-4.55", "z0 - z1, high, 'brickOld', [(-4.55"), ("; lamp('point', -4.7, y + 2.5, -5.0, 9, 0.1)", ""))
# The road, its lines, the kerb and the pavement are drawn once more by groundwork.py, finer and only as long as the street is. The garden walls end where the street ends, and the neighbours' houses stand on them: of the bushes behind them two are left, cut where the wall is.
# The pole's wires go to houses (cabling.py), and nobody climbs on what hangs at it.
# The round top of the letterbox ends in the plane of its box, front and back: whoever walks past sees the two take turns.
edit('street.py', ("cyl(0.13, 0.44, 0, 1.24, -0.22, 'red', 24, rx=90)", "cyl(0.13, 0.444, 0, 1.24, -0.222, 'red', 24, rx=90)"))
edit('street.py', ("""        with weight(0.22):
            panel((EDGE, -0.002, FACE), (1, 0, 0), (0, 0, -1), 6.5, 9 + FACE, 'pavement')
            panel((-far, -0.1, 18), (1, 0, 0), (0, 0, -1), 2 * far, 15.7, 'asphalt')
        with weight(0.4): panel((-far, -0.002, 2.3), (1, 0, 0), (0, 0, -1), 2 * far, 2.3 - FACE, 'pavement'); [panel((x, -0.002, FACE), (1, 0, 0), (0, 0, -1), wide, FACE + 0.3, 'pavement') for x, wide in ((-far, far - EDGE), (EDGE + 6.5, far - EDGE - 6.5))]
        panel((-far, -0.1, 2.3), (1, 0, 0), (0, 1, 0), 2 * far, 0.1, 'stone')
        with weight(0.4):
            for k in range(-11, 12): panel((k * 2.7 - 0.7, -0.097, 6.0), (1, 0, 0), (0, 0, -1), 1.4, 0.13, 'white')
""", ''),
    ("        long = far - gx - 2.97; box(long, wall, 0.24, far - long / 2, 0, -0.4, 'brickOld'); coping(long, 0.08, 0.36, 0.24, far - long / 2, wall, -0.4)", "        east, west = 23.5, 18.5; long = east - gx - 2.97; box(long, wall, 0.24, east - long / 2, 0, -0.4, 'brickOld'); coping(long, 0.08, 0.36, 0.24, east - long / 2, wall, -0.4)"),
    ("        box(far - EDGE, wall, 0.24, -(far + EDGE) / 2, 0, -0.4, 'brickOld'); coping(far - EDGE, 0.08, 0.36, 0.24, -(far + EDGE) / 2, wall, -0.4)", "        box(west - EDGE, wall, 0.24, -(west + EDGE) / 2, 0, -0.4, 'brickOld'); coping(west - EDGE, 0.08, 0.36, 0.24, -(west + EDGE) / 2, wall, -0.4)"),
    ("((-15.0, -1.8, 2.8, 3.3, 39), (-18.6, -2.0, 3.0, 2.7, 43), (14.35, -1.9, 1.5, 2.7, 44), (19.7, -1.9, 2.8, 3.2, 41), (23.4, -2.1, 3.0, 2.6, 45)): bush(x, 1.2, z, wide, high, seed)", "((14.35, -1.9, 1.5, 2.7, 44), (19.7, -1.9, 2.8, 3.2, 41)): bush(x, 1.2, z, wide, high, seed)\n        LEAVES[:] = [l for l in LEAVES if not (l[0].x > 19.66 and l[0].z > -4)]"),
    ("top = 1.60 + 0.75 * math.sin(math.pi * (k + 0.5) / 7); tube(", "top = 1.60 + 0.75 * math.sin(math.pi * (k + 0.5) / 7)\n            with numbered(AIRY): tube("),
    ("            with at(x, y, zz, rx=r.uniform(-60, 60), ry=r.uniform(0, 360), rz=r.uniform(-40, 40)):", "            with numbered(AIRY), at(x, y, zz, rx=r.uniform(-60, 60), ry=r.uniform(0, 360), rz=r.uniform(-40, 40)):"),
    ("        with at(px, 0, pz):\n            cyl(0.13, 7.6,", "        with numbered(SLICK), at(px, 0, pz):\n            cyl(0.13, 7.6,"),
    ("        for k in range(4): tube(sag((px - 0.6 + k * 0.4, 7.05 - 0.6 * (k % 2), pz), (px + 13, 7.6 - 0.5 * (k % 3), pz - 1.5), 0.9, 14), 0.011, 'black', 5)\n", ''))
edit('roof.py', ("tube([(ax - 0.5, TOP + 2.7, az), (ax + 0.55, TOP + 2.7, az)], 0.012, 'metal', 6)\n        for i in range(7): tube(", "\n        with numbered(AIRY): tube([(ax - 0.5, TOP + 2.7, az), (ax + 0.55, TOP + 2.7, az)], 0.012, 'metal', 6)\n        for i in range(7):\n          with numbered(AIRY): tube("),
    ("        tube(sag((9.5, STOREY + 1.9, -2.9), (12.9, STOREY + 1.9, -2.9), 0.1, 14), 0.006, 'white', 5)", "        with numbered(AIRY): tube(sag((9.5, STOREY + 1.9, -2.9), (12.9, STOREY + 1.9, -2.9), 0.1, 14), 0.006, 'white', 5)"),
    # The terraces are one: the low wall across them stops short of the tower, and leaves a way through beside it.
    ("    for z in (0.16, -3.7): battlement(x0, x1, y, z)", "    battlement(x0, x1, y, 0.16); a, b = sorted((s * (TOWER + 1.15), s * EDGE)); battlement(a, b, y, -3.7)"),
    # She walks here, so the roofs get as much light as the floors of the rooms.
    ("        with weight(0.35):\n            for s in (-1, 1): terrace(s); tower(s)", "        with weight(0.62):\n            for s in (-1, 1): terrace(s); tower(s)"))
# New colours, after the page's own, so that those keep their numbers.
import json
more = [
    # walls and grounds
    ["cement", "#8a8a86", "concrete"], ["cementDark", "#6c6b69", "concrete"], ["cementPale", "#a5a39b", "concrete"], ["greyPlaster", "#908b7f", "plaster"], ["plasterDamp", "#827d72", "plaster"], ["limeGrey", "#a69c88", "plaster"], ["ochreWall", "#c69a4e", "plaster"], ["ochreFront", "#c8a566", "plaster"],
    ["brickRaw", "#8f5a45", "brick"], ["brickBack", "#9a6349", "brick"], ["brickOne", "#9a6349", "none"], ["brickDamp", "#86543b", "smallbrick"], ["brickSoot", "#975e43", "smallbrick"], ["brickPale", "#a8815f", "smallbrick"], ["yardBrick", "#927a68", "brick"], ["yardDamp", "#786758", "brick"], ["yardWet", "#5f5248", "brick"], ["wingTile", "#8f6a55", "rooftiles"], ["roofWet", "#80563f", "rooftiles"],
    ["kerb", "#a79f93", "none"], ["gutter", "#4a4744", "concrete"], ["dust", "#6f675b", "concrete"], ["roadDust", "#4a4743", "concrete"], ["floorDirt", "#7b7368", "concrete"], ["asphaltDark", "#2e3135", "concrete"], ["roadDamp", "#34373c", "concrete"], ["roadFilm", "#42423f", "concrete"], ["waterDark", "#262b30", "none"], ["tileWhite", "#cfd3d6", "walltiles"], ["tileBlue", "#5d6c94", "none"], ["paneDark", "#2b343d", "none"],
    # iron, wood and paint
    ["rust", "#8d4a35", "none"], ["ironOld", "#5f5a56", "none"], ["ironWorn", "#77706a", "none"], ["rustDark", "#673324", "none"], ["shutterRust", "#86452f", "none"], ["shutterGrey", "#868a8c", "none"], ["shutterGreen", "#41685a", "none"], ["steelGreen", "#3f5b4b", "none"], ["steelBlue", "#40607a", "none"], ["wine", "#5e2f36", "none"], ["windowGreen", "#6f927a", "none"], ["doorBlue", "#5d7f95", "none"],
    ["boardRed", "#8f2f28", "none"], ["boardGreen", "#29483a", "none"], ["pipe", "#a3a8ab", "none"], ["zinc", "#767c82", "none"], ["hose", "#c9a92c", "none"], ["rickshaw", "#7fb13c", "none"], ["bamboo", "#b59a5d", "grain"], ["mangoBark", "#6f5c4c", "bark"], ["amberGlass", "#e2a13a", "none"],
    # cloth, rope and goods
    ["rope", "#a58a5c", "none"], ["jute", "#a98f62", "weave"], ["clothCream", "#dcd2ba", "weave"], ["clothRed", "#9c4038", "weave"], ["clothGreen", "#4f6f5c", "weave"], ["tarpaulin", "#6b694c", "weave"], ["chai", "#b9764a", "none"], ["orange", "#d9822b", "none"], ["lentil", "#c98b3a", "none"], ["chilli", "#a2342a", "none"], ["onion", "#9a5a5c", "none"], ["potato", "#b0946a", "none"],
    # what is far away
    ["farWall", "#77706a", "none"], ["farRoof", "#5f5a56", "none"], ["farBrick", "#7f5a4b", "none"], ["farSandstone", "#a85f47", "none"], ["farTrim", "#d9c7a8", "none"], ["farDome", "#b39a80", "none"], ["farMinar", "#7f7a73", "none"], ["farCream", "#a39c8e", "none"], ["farFort", "#a06f52", "none"]]
f = os.path.join(demo, 'palette.json'); colours = json.load(open(f, encoding='utf-8')); names = {c[0] for c in colours}; assert not names & {m[0] for m in more} and len({m[0] for m in more}) == len(more), 'a colour is there already'; json.dump(colours + more, open(f, 'w', encoding='utf-8', newline='\n'), indent=1)
print('ready:', demo)
