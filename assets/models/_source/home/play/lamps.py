# ABOUTME: The lamps as the game wants them: where each one is, how strong, and where it points, if it points anywhere. While Cassie is played she throws her shadow away from the one that lights her most (assets/js/scene/home/play/shadow.js).
# ABOUTME: Written beside the light on her (probes in build-play.sh). The light sheets only know how bright a place is and not who lights it.
import json, math


def rows(lamps):
    """x, y, z, watts; and for a lamp that points somewhere the way it points and how far from there its light reaches, as an angle. A lit surface shines ahead of itself and to both sides (0), four times as bright straight before it as a bulb of so many watts."""
    out = []
    for lamp in lamps:
        if lamp['layer'] != 'lamps': continue
        row = [round(float(v), 2) for v in lamp['at']] + [round(lamp['power'] * (4 if lamp['kind'] == 'area' else 1), 2)]
        if lamp['aim'] and lamp['kind'] != 'point':
            way = [b - a for a, b in zip(lamp['at'], lamp['aim'])]; long = math.sqrt(sum(v * v for v in way))
            row += [round(v / long, 3) for v in way] + [0 if lamp['kind'] == 'area' else round(math.radians((lamp['spread'] or 70) / 2), 3)]
        out.append(row)
    return sorted(out)


def write(path, lamps): json.dump(rows(lamps), open(path, 'w'), separators=(',', ':'))
