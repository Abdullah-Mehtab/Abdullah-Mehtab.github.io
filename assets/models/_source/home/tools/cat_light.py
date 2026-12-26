# ABOUTME: Boils the light that arrives along Cassie's way (blender/probes.py) down to what the page needs: for each lamp one direction and an even rest.
# ABOUTME: Usage: python -I cat_light.py <got.npz> <cat-light.json> [metres between steps]
import json, sys
import numpy as np

got = np.load(sys.argv[1]); every = float(sys.argv[3]) if len(sys.argv) > 3 else 0.25; sides = got['sides']; n = len(got['sky'])
SUN = -np.array([0.5, -0.62, -0.6]); SUN /= np.linalg.norm(SUN)
# Smoothed along the way, so that no grain of the bake flickers over her while she walks.
def even(a, wide=0.9):
    k = np.arange(-3, 4); w = np.exp(-(k / wide) ** 2 / 2); p = np.pad(a, [(3, 3)] + [(0, 0)] * (a.ndim - 1), mode='edge'); return sum(w[i] * p[i:len(p) - 6 + i] for i in range(7)) / w.sum()
many = np.random.default_rng(3).normal(size=(900, 3)); many /= np.linalg.norm(many, axis=1)[:, None]


# The visitor stands in front of the house and only ever sees the sides of her that face them: those have to be right, even beside a lamp that is too near to be told as one direction.
SEEN = np.sqrt(0.06 + 0.94 * np.clip(0.30 + 0.85 * sides[:, 2], 0, 1))[:, None]


def rest(light):
    """An even part and a slope: light = c + g . side."""
    return np.linalg.lstsq(np.hstack([np.ones((len(sides), 1)), sides]) * SEEN, light.T * SEEN, rcond=None)[0].T


def aimed(light, ways):
    """One lamp out of the best of the given ways, and the rest. The slope of the rest is kept small: what looks like a lamp should be told as one."""
    best = None
    for way in ways:
        A = np.hstack([np.maximum(sides @ way, 0)[:, None], np.ones((len(sides), 1)), sides]); pull = np.diag([0, 0, .35, .35, .35]); B = A * SEEN; x = np.linalg.solve(B.T @ B + pull * 0.4, B.T @ (light * SEEN[:, 0]))
        if x[0] < 0 or x[1] < 0: x = np.r_[0, rest(light[None])[0]]
        miss = (((A @ x - light) * SEEN[:, 0]) ** 2).sum()
        if best is None or miss < best[0]: best = (miss, x, way)
    return best


lamps, sun, left = [], [], []
for i in range(n):
    light = got['lamps'][i].astype('f8'); _, _, way = aimed(light, many); near = way + many * 0.16; near /= np.linalg.norm(near, axis=1)[:, None]; miss, x, way = aimed(light, near[:300])
    lamps.append(np.r_[way * x[0], x[1:]]); left.append(np.sqrt(miss / (SEEN ** 2).sum()) / max(light.mean(), 1e-6))
    miss, x, _ = aimed(got['sun'][i].astype('f8'), [SUN]); sun.append(x)
columns = np.hstack([even(np.array(lamps)), even(rest(got['sky'].astype('f8'))), even(np.array(sun)), even(rest(got['screens'].astype('f8')))])          # 7, 4, 5, 4
most = np.abs(columns).max(axis=0); most[most == 0] = 1; whole = np.rint(columns / most * 999).astype(int)
json.dump({'every': every, 'steps': n, 'sun': [round(float(v), 4) for v in SUN], 'most': [round(float(v), 5) for v in most], 'light': whole.reshape(-1).tolist()}, open(sys.argv[2], 'w'), separators=(',', ':'))
print(f'{n} steps; the lamps told as one direction and a rest miss by {np.median(left) * 100:.0f}% (median), {np.quantile(left, .9) * 100:.0f}% (worst tenth)')
print('lamp strength', np.round(np.quantile(np.linalg.norm(columns[:, :3], axis=1), [.1, .5, .9]), 3), 'even part', np.round(np.quantile(columns[:, 3], [.1, .5, .9]), 3))
