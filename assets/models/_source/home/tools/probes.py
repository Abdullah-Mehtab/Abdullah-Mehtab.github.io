# ABOUTME: Boils the light at every place where Cassie can stand (blender: probes) down to a lamp's direction and an even rest for each of the four lights, the same twenty numbers as along her ways.
# ABOUTME: Usage: python -I probes.py <steps.json> <got.npz> <probes.json>. Whoever plays her sees her from every side, so all sides count alike.
import json, sys
import numpy as np
at = np.array(json.load(open(sys.argv[1]))); got = np.load(sys.argv[2]); sides = got['sides']; n = len(at)
SUN = -np.array([0.5, -0.62, -0.6]); SUN /= np.linalg.norm(SUN)
many = np.random.default_rng(3).normal(size=(500, 3)); many /= np.linalg.norm(many, axis=1)[:, None]
flat = np.hstack([np.ones((len(sides), 1)), sides])
def rest(light): return np.linalg.lstsq(flat, light.T, rcond=None)[0].T
# For every way a lamp could come from, the best mix of it with an even part and a slope, solved for all places at once.
def aimed(light, ways):
    best_miss, best = np.full(len(light), np.inf), np.zeros((len(light), 7))
    for way in ways:
        A = np.hstack([np.maximum(sides @ way, 0)[:, None], flat]); x = np.linalg.solve(A.T @ A + np.diag([0, 0, .35, .35, .35]) * 0.6, A.T @ light.T).T; bad = (x[:, 0] < 0) | (x[:, 1] < 0); x[bad, 0] = 0; x[bad, 1:] = rest(light[bad]) if bad.any() else x[bad, 1:]
        miss = ((x @ A.T - light) ** 2).sum(1); better = miss < best_miss; best_miss[better] = miss[better]; best[better, :3] = way * x[better, :1]; best[better, 3:] = x[better, 1:]
    return best, best_miss
lamps, miss = aimed(got['lamps'].astype('f8'), many); sun, _ = aimed(got['sun'].astype('f8'), [SUN]); sun = np.c_[np.linalg.norm(sun[:, :3], axis=1), sun[:, 3:]]
columns = np.hstack([lamps, rest(got['sky'].astype('f8')), sun, rest(got['screens'].astype('f8'))])
# A lamp right beside a place would otherwise be as bright as the sun.
top = np.quantile(np.abs(columns), 0.997, axis=0); columns = np.clip(columns, -top, top)
most = np.abs(columns).max(axis=0); most[most == 0] = 1; whole = np.rint(columns / most * 999).astype(int)
# The same rooms as in probes.js. The stair well under the hole in the roof lies inside the study and has a lamp of its own.
def room(x, y, z): return 95 if z > 12.4 and -4.8 < x < 0.2 else 90 if z > 0.5 else 91 if z < -9.3 or x > 13.4 else 80 if y > 6.4 else 19 if y > 3.1 and -5.4 < x < -3.3 and -5.8 < z < -4.2 else (10 if y > 3.1 else 0) + (1 if x < -8.3 else 2 if x < -3.2 else 3 if x < 3.2 else 4 if x < 8.3 else 5)
json.dump({'sun': [round(float(v), 4) for v in SUN], 'steps': n, 'every': 1, 'most': [round(float(v), 5) for v in most], 'at': [round(float(v), 2) for p in at for v in p], 'room': [room(*p) for p in at], 'light': whole.reshape(-1).tolist()}, open(sys.argv[3], 'w'), separators=(',', ':'))
print(f'{n} places; the lamps miss by {np.median(np.sqrt(miss / len(sides)) / np.maximum(got["lamps"].mean(1), 1e-6)) * 100:.0f}% (median)')
