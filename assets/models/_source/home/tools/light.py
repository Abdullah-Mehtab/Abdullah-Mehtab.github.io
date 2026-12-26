# ABOUTME: Packs the four baked lights into one grey picture, a quarter each, and writes how bright white is in each into the house's table.
# ABOUTME: Usage: python -I light.py <work folder> <models folder> [quality]
import json, os, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
work, models = sys.argv[1], sys.argv[2]; quality = int(sys.argv[3]) if len(sys.argv) > 3 else 80
tiles, most = [], []
for name in ('lamps', 'sky', 'sun', 'screens'):
    grey = np.load(os.path.join(work, f'light-{name}.npy')); lit = grey[grey > 1e-5]
    top = float(np.quantile(lit, 0.9985)) if lit.size else 1.0
    tile = np.sqrt(np.clip(grey / top, 0, 1)); byte = (tile * 255 + 0.5).astype('u1')
    tiles.append(byte); most.append(round(top, 5)); print(name, 'white is', round(top, 3), 'median', round(float(np.median(lit)), 4) if lit.size else 0)
sheet = np.vstack([np.hstack(tiles[:2]), np.hstack(tiles[2:])])
Image.fromarray(sheet, 'L').save(os.path.join(models, 'light.webp'), quality=quality, method=6)
table = json.load(open(os.path.join(models, 'house.json'))); table['light'] = most
json.dump(table, open(os.path.join(models, 'house.json'), 'w'), separators=(',', ':'))
print(sheet.shape, os.path.getsize(os.path.join(models, 'light.webp')) // 1024, 'KB')
