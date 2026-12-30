# ABOUTME: Makes play/urdu.json out of what words.mjs shaped: every word as closed outlines without overlaps, so that Blender can fill them. The strokes of Nastaliq run into each other, so each word is painted large and its rim traced.
# ABOUTME: Usage: python words.py <words from words.mjs> <play/urdu.json> [a picture to look at]. In the file a word is one em high in its measure: x to the right, y up from the line it stands on; wide, low and high are its size.
import json, sys
import cv2
import numpy as np

SIZE, EDGE, FINE = 700, 24, 2.4                         # dots to the em, a rim round the picture, and how far (in dots) the outline may be from the traced one


def area(p): x, y = p[:, 0], p[:, 1]; return float((x * np.roll(y, -1) - np.roll(x, -1) * y).sum() / 2)


words = json.load(open(sys.argv[1], encoding='utf-8')); out, rows = {}, []
for english, w in words.items():
    k = SIZE / w['em']; glyphs = [[np.array(l, float) * k for l in g] for g in w['glyphs']]; pts = np.concatenate([l for g in glyphs for l in g]); low, high = pts.min(0), pts.max(0); wide, tall = (np.ceil(high - low) + 2 * EDGE).astype(int); sheet = np.zeros((tall, wide), np.uint8)
    to = lambda l: np.stack([l[:, 0] - low[0] + EDGE, high[1] - l[:, 1] + EDGE], 1)
    for g in glyphs:
        # A glyph's outer rims all turn one way and its holes the other. The largest of them is a rim.
        turns = np.sign(area(max(g, key=lambda l: abs(area(l))))); solid = np.zeros_like(sheet); holes = np.zeros_like(sheet)
        for l in g: cv2.fillPoly(solid if np.sign(area(l)) == turns else holes, [np.round(to(l) * 16).astype(np.int32)], 255, cv2.LINE_8, 4)
        sheet |= solid & ~holes
    loops, _ = cv2.findContours(sheet, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); kept = []
    for l in loops:
        if cv2.contourArea(l) < 40: continue
        p = cv2.approxPolyDP(l, FINE, True)[:, 0].astype(float)
        if len(p) >= 3: kept.append([[round((x - EDGE + low[0]) / SIZE, 4), round((high[1] - (y - EDGE)) / SIZE, 4)] for x, y in p])
    flat = np.array([p for l in kept for p in l]); out[english] = {'urdu': w['urdu'], 'loops': [[[round(x - float(flat[:, 0].min()), 4), y] for x, y in l] for l in kept], 'wide': round(float(np.ptp(flat[:, 0])), 4), 'low': round(float(flat[:, 1].min()), 4), 'high': round(float(flat[:, 1].max()), 4)}
    rows.append((english, out[english])); print(f"{english:12s} {len(kept):2d} outlines, {sum(map(len, kept)):4d} corners, {out[english]['wide']:.2f} wide, {out[english]['low']:.2f} to {out[english]['high']:.2f}")
json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if len(sys.argv) > 3:
    # Drawn from the finished outlines, a rim and its holes in one go, as Blender will fill them.
    cell, across = (560, 300), 4; page = np.full((cell[1] * -(-len(rows) // across), cell[0] * across, 3), (40, 40, 170), np.uint8)
    for n, (english, w) in enumerate(rows):
        x0, y0 = (n % across) * cell[0], (n // across) * cell[1]; s = min(170 / (w['high'] - w['low']), 480 / w['wide'], 190); cv2.fillPoly(page, [np.array([[(x0 + 40 + x * s) * 16, (y0 + 40 + (w['high'] - y) * s) * 16] for x, y in l], np.int32) for l in w['loops']], (235, 245, 250), cv2.LINE_AA, 4); cv2.putText(page, english, (x0 + 40, y0 + cell[1] - 24), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (200, 220, 160), 2, cv2.LINE_AA)
    cv2.imwrite(sys.argv[3], page)
