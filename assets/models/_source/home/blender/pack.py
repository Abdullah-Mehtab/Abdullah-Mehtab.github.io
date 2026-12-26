# ABOUTME: Writes the house as the page reads it: house.json, a table of its parts, and house.bin.gz, its corners and triangles packed small.
# ABOUTME: Plain numpy, so it runs inside Blender and outside it, and both write the same thing.
import gzip, json, os
import numpy as np

# What a corner carries, in this order: place (3), place on the light sheet (2), place in its picture (2), then colour, room, glow, number, and which way it faces (3).
WIDE, NARROW = 7, 7


def squeeze(corners, ids):
    """Each column as steps from one corner to the next, low bytes and high bytes apart; each triangle's corner as how far back it was first used. Both leave
    long runs of small numbers, which gzip packs well. house.js undoes it."""
    out = []; c = np.asarray(corners, 'i8')
    for k in range(WIDE + NARROW):
        bits = 16 if k < WIDE else 8; step = np.diff(c[:, k], prepend=0) & ((1 << bits) - 1)
        out.append((step & 255).astype('u1').tobytes())
        if bits == 16: out.append((step >> 8).astype('u1').tobytes())
    ids = np.asarray(ids, 'i8'); high = np.concatenate([[0], np.maximum.accumulate(ids)[:-1] + 1]); back = high - ids
    if (back < 0).any() or (back >= 1 << 24).any(): raise SystemExit('the corners are not numbered in the order they are used')
    for shift in (0, 8, 16): out.append(((back >> shift) & 255).astype('u1').tobytes())
    return b''.join(out)


def leaves(folder, list_, light=None):
    """The leaves of the trees, each as where it is, half its length and half its width, a colour, a shade, its room, and how much light it gets from the lamps, the sky and the sun.
    Coarse on purpose: a leaf half a centimetre off is still a leaf. leaves.js undoes it."""
    n = len(list_); at, long, wide = (np.array([[*l[k]] for l in list_], 'f8') for k in range(3)); low = at.min(0); span = float((at.max(0) - low).max()); reach = float(max(np.abs(long).max(), np.abs(wide).max()))
    place = (np.rint((at - low) / span * 4095).astype('i8') << 4); way = np.rint(np.hstack([long, wide]) / reach * 31).astype('i8') + 32
    light = np.ones((n, 3)) if light is None else light; most = [round(float(max(np.quantile(c, 0.999), 1e-4)), 5) for c in light.T]; lit = np.rint(np.sqrt(np.clip(light / most, 0, 1)) * 63).astype('i8') << 2
    rows = np.hstack([place & 255, place >> 8, way, np.array([[l[3], int(l[4] * 15.99) * 17, l[5]] for l in list_], 'i8'), lit]).astype('u1'); order = np.lexsort((place[:, 1] >> 10, place[:, 0] >> 10, rows[:, 14]))
    packed = gzip.compress(rows[order].T.tobytes(), 9); open(os.path.join(folder, 'house-leaves.bin.gz'), 'wb').write(packed); print(f'{n} leaves, {len(packed) // 1024} KB packed')
    return {'count': n, 'low': [round(float(v), 4) for v in low], 'span': round(span, 4), 'reach': round(reach, 5), 'most': most}


def bulbs(place, tri, parts, bulb):
    """The middle and size of every lit bulb that stands still: [x, y, z, radius, room, 1 if it goes with the room's screens and not its lamps]."""
    names = list(parts); out = []
    still = np.array([p < 0 or not parts[names[p]]['moves'] for p in tri['part']]); lit = (tri['col'] == bulb) & (tri['glow'] >= 3) & still
    for g in np.unique(tri['group'][lit]):
        mine = np.nonzero(lit & (tri['group'] == g))[0]; p = place.reshape(-1, 3, 3)[mine].reshape(-1, 3); low, high = p.min(0), p.max(0); size = high - low; long = int(size.argmax()); thick = float(np.sort(size)[1])
        # A tube glows along its length, not as one ball as wide as it is long.
        n = max(1, round(float(size[long]) / 0.24)) if size[long] > 3 * thick else 1
        for k in range(n):
            at = (low + high) / 2; at[long] = low[long] + size[long] * (k + 0.5) / n
            out.append([*(round(float(x), 3) for x in at), round(thick / 2 if n > 1 else float(size.max() / 2), 3), int(tri['room'][mine[0]]), int(tri['glow'][mine[0]] >= 4)])
    return out


def house(folder, corner, tri, parts, palette, marks, extra=None):
    """corner: place, faces, light and picture, three rows to a triangle. tri: col, room, glow, number, part, group, one to a triangle; part is a number in
    `parts` or -1. What moves is written round its own pivot, what stands still in the house's metres."""
    os.makedirs(folder, exist_ok=True); names = list(parts); place = corner['place']; low = place.min(0) - 0.01; span = float((place.max(0) - low).max() + 0.01)
    rows, index, table, owners, first = [], [], [], [], 0
    present = [i for i in range(len(names)) if (tri['part'] == i).any()]; there = {names[i] for i in present}
    def holder(name):
        """What a part hangs on. A holder without a shape of its own is not written, so then it is whatever that one hangs on; else its things would end up at the middle of the house."""
        up = parts[name]['inside']
        while up is not None and up not in there: up = parts[up]['inside']
        return up
    for p in [-1] + sorted(present, key=lambda i: (parts[names[i]]['paint'] is not None, i)):
        info = parts[names[p]] if p >= 0 else None; mine = np.nonzero(tri['part'] == p)[0]; at = (mine[:, None] * 3 + np.arange(3)).ravel(); pts, facing = place[at], corner['faces'][at]
        own = info is not None and (info['moves'] or info['inside'] is not None); base = low
        if own:
            back = np.linalg.inv(np.array([list(r) for r in info['pivot']], 'f8')); pts = pts @ back[:3, :3].T + back[:3, 3]; facing = facing @ back[:3, :3].T; base = np.array([-span / 2] * 3)
            if np.abs(pts).max() > span / 2: raise SystemExit(f'{names[p]} reaches further from its pivot than the house is wide')
        facing = facing / np.maximum(np.linalg.norm(facing, axis=1, keepdims=True), 1e-9); each = np.repeat(mine, 3); picture = corner['picture'][at] if info and info['paint'] else np.zeros((len(at), 2))
        keys = np.c_[np.clip(np.round((pts - base) / span * 65535), 0, 65535), np.clip(np.round(corner['light'][at] * 65535), 0, 65535), np.clip(np.round(picture * 65535), 0, 65535),
                     tri['col'][each], tri['room'][each], tri['glow'][each], tri['number'][each], np.round(facing * 127)].astype('i8')
        _, where_, which = np.unique(keys, axis=0, return_index=True, return_inverse=True); which = which.ravel()
        order = np.argsort(where_); rank = np.empty(len(order), 'i8'); rank[order] = np.arange(len(order))      # numbered in the order they are first used
        entry = {'name': names[p] if p >= 0 else 'house', 'start': sum(len(i) for i in index), 'count': len(at)}
        rows.append(keys[np.sort(where_)]); index.append(first + rank[which]); owners.append(mine); first += len(order)
        if info:
            inside = holder(names[p]); entry.update(room=int(info['room']), moves=bool(info['moves']), paint=info['paint'], inside=inside)
            if own:
                pivot = np.array([list(r) for r in info['pivot']], 'f8')
                if inside is not None: pivot = np.linalg.inv(np.array([list(r) for r in parts[inside]['pivot']], 'f8')) @ pivot
                entry['at'] = [round(float(v), 5) for v in pivot.T.ravel()]
            if 'length' in info: entry['length'] = round(info['length'], 4)
        table.append(entry)
    corners, ids = np.concatenate(rows), np.concatenate(index); blob = squeeze(corners, ids); packed = gzip.compress(blob, 9)
    out = {'corners': len(corners), 'triangles': len(ids) // 3, 'glows': bulbs(place, tri, parts, [c[0] for c in palette].index('bulb')), 'low': [round(float(v), 5) for v in low], 'span': round(span, 5), 'parts': table, 'marks': marks, 'palette': palette, **(extra or {})}
    open(os.path.join(folder, 'house.bin.gz'), 'wb').write(packed); json.dump(out, open(os.path.join(folder, 'house.json'), 'w'), separators=(',', ':'))
    print(f'written: {len(corners)} corners, {len(ids) // 3} triangles, {len(table)} parts, {len(out["glows"])} bulbs, {len(blob) // 1024} KB plain, {len(packed) // 1024} KB packed')
    return np.concatenate(owners), corners, ids
