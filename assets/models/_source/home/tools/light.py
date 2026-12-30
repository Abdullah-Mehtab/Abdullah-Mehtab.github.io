# ABOUTME: Packs the four baked lights into a grey picture each, and writes into the house's table how bright white is in each and how bright each is on average.
# ABOUTME: Usage: python -I light.py <work folder> <models folder> [quality]
import json, os, sys
import numpy as np
from PIL import Image
work, models = sys.argv[1], sys.argv[2]; quality = int(sys.argv[3]) if len(sys.argv) > 3 else 80
most, even = [], []
for name in ('lamps', 'sky', 'sun', 'screens'):
    grey = np.load(os.path.join(work, f'light-{name}.npy')); lit = grey[grey > 1e-5]; file = os.path.join(models, f'light-{name}.webp')
    top = float(np.quantile(lit, 0.9985)) if lit.size else 1.0
    byte = (np.sqrt(np.clip(grey / top, 0, 1)) * 255 + 0.5).astype('u1'); most.append(round(top, 5)); even.append(round(float(np.clip(lit, 0, top).mean()), 5) if lit.size else 0)
    Image.fromarray(byte, 'L').save(file, quality=quality, method=6); print(name, 'white is', round(top, 3), 'average', even[-1], byte.shape, os.path.getsize(file) // 1024, 'KB')
table = json.load(open(os.path.join(models, 'house.json'))); table['light'], table['even'] = most, even
json.dump(table, open(os.path.join(models, 'house.json'), 'w'), separators=(',', ':'))
