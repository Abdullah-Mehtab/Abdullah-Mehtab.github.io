# ABOUTME: Trees and bushes: trunks as part of the house, their leaves as a list of their own (kit.LEAVES), because the page moves them in the wind.
import math, random
from kit import *


def leaves(cx, cy, cz, rx, ry, rz, count, seed, size=0.13, hollow=0.45):
    """A bunch of leaves: small pieces lying every way, more of them towards the outside of the bunch, the dark ones below."""
    r = random.Random(seed)
    for _ in range(count):
        a, b, d = r.uniform(0, 2 * math.pi), r.uniform(-1, 1), hollow + (1 - hollow) * r.random() ** 0.5; s = math.sqrt(1 - b * b); at_ = (cx + rx * d * s * math.cos(a), cy + ry * d * b, cz + rz * d * s * math.sin(a))
        q = Vector((r.gauss(0, 1), r.gauss(0, 0.6), r.gauss(0, 1))).normalized(); u = q.cross(Vector((0, 1, 0)) if abs(q.y) < 0.8 else Vector((1, 0, 0))).normalized(); w = q.cross(u); t = r.uniform(0, 2 * math.pi); u, w = u * math.cos(t) + w * math.sin(t), w * math.cos(t) - u * math.sin(t)
        light = 0.5 + 0.5 * b + r.uniform(-0.35, 0.35); leaf_at(at_, u * (size * r.uniform(0.6, 1.3)), w * (size * r.uniform(0.28, 0.5)), 'leafDark' if light < 0.38 else 'leafMid' if light < 0.85 else 'leafLight', r.random())


def tree(x, y, z, tall, wide, seed=1, leafy=1.0, trunk=0.2, lean=0.0, size=0.13):
    """A tree whose trunk forks three times, with a bunch of leaves round each end."""
    r = random.Random(seed); ends = []
    def limb(a, way, long, thick, depth):
        b = a + way * long; mid = a.lerp(b, 0.5) + Vector((r.uniform(-1, 1), r.uniform(-0.4, 0.4), r.uniform(-1, 1))) * long * 0.07; line = bend([tuple(a), tuple(mid), tuple(b)], 3)
        tube(line, thick, 'bark', 10 if depth > 1 else 6, taper=[thick * (1 - 0.34 * i / (len(line) - 1)) for i in range(len(line))])
        if depth: ball(thick * 0.72, *b, 'bark', 10 if depth > 1 else 6, 7 if depth > 1 else 5)          # the fork, rounded
        if depth == 0: ends.append(b); return
        for k in range(3 if depth > 1 else 2):
            t = r.uniform(0, 6.28); side = Vector((math.cos(t), 0, math.sin(t))); new = (way * r.uniform(0.7, 1.0) + side * r.uniform(0.5, 0.95) + Vector((0, 0.18, 0))).normalized(); limb(b, new, long * r.uniform(0.55, 0.78), thick * 0.62, depth - 1)
    limb(Vector((x, y, z)), Vector((lean, 1, 0)).normalized(), tall * 0.40, trunk, 3); cx = sum(e.x for e in ends) / len(ends); far = max(abs(e.x - cx) for e in ends) or 1; k = wide / 2 / (far + 0.6)
    for i, e in enumerate(ends): leaves(cx + (e.x - cx) * min(1.6, max(0.8, k)), e.y + tall * 0.03, e.z, wide * r.uniform(0.12, 0.2), tall * r.uniform(0.07, 0.12), wide * r.uniform(0.12, 0.18), int(520 * leafy), seed * 100 + i, size)


def bush(x, y, z, wide, high, seed=1, size=0.10, count=1400):
    """A tall bush: stems that fan out from one root, with leaves round them."""
    r = random.Random(seed); leaves(x, y + high * 0.42, z, wide / 2, high / 2, wide * 0.35, count, seed, size, hollow=0.3)
    for k in range(9):
        a, lean = 2 * math.pi * k / 9 + r.uniform(-0.3, 0.3), r.uniform(0.35, 0.85); far = (wide / 2 * lean * math.cos(a), wide * 0.35 * lean * math.sin(a)); top = y + high * r.uniform(0.62, 0.86); line = bend([(x, 0, z), (x + far[0] * 0.25, y * 0.6, z + far[1] * 0.25), (x + far[0] * 0.7, (y + top) / 2, z + far[1] * 0.7), (x + far[0], top, z + far[1])], 3)
        tube(line, 0.03, 'bark', 5, taper=[0.034 * (1 - 0.75 * i / (len(line) - 1)) for i in range(len(line))])
