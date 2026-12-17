#!/usr/bin/env python3
"""Détourage par fond uni + dé-halo (despill).
Usage: chroma.py in.png out.png [--key #RRGGBB] [--tol 40]
Sans --key, la couleur de fond est lue dans les 4 coins. Sortie : PNG RGBA, bords nets, sans frange de couleur."""
import sys, argparse, numpy as np, cv2
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--key'); ap.add_argument('--tol', type=float, default=40)
a = ap.parse_args()
im = np.array(Image.open(a.src).convert('RGB')).astype(np.float32)
if a.key: k = np.array([int(a.key.lstrip('#')[i:i+2], 16) for i in (0, 2, 4)], np.float32)
else:
    c = np.concatenate([im[:6, :6].reshape(-1, 3), im[:6, -6:].reshape(-1, 3), im[-6:, :6].reshape(-1, 3), im[-6:, -6:].reshape(-1, 3)]); k = np.median(c, 0)
d = np.linalg.norm(im - k, axis=2)
t0, t1 = a.tol * 0.6, a.tol * 1.6
alpha = np.clip((d - t0) / (t1 - t0), 0, 1)
# garde seulement les composantes connectées au sujet (retire les îlots de fond)
m = (alpha > 0.5).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
keep = np.zeros_like(m)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 0.0005 * m.size: keep[lab == i] = 1
alpha *= cv2.dilate(keep, np.ones((3, 3), np.uint8))
alpha = cv2.GaussianBlur(alpha, (0, 0), 0.6)
# despill : retire la teinte du fond sur les pixels semi-transparents
edge = (alpha > 0.02) & (alpha < 0.98)
rgb = im.copy()
dom = int(np.argmax(k)) if k.max() - k.min() > 60 else -1
if dom >= 0:
    others = [i for i in range(3) if i != dom]; lim = rgb[..., others].mean(-1)
    over = np.maximum(rgb[..., dom] - lim, 0); rgb[..., dom] -= over * edge
# les bords reprennent la couleur du sujet proche (évite le liseré)
sub = cv2.erode((alpha > 0.98).astype(np.uint8), np.ones((3, 3), np.uint8))
for _ in range(2):
    blur = cv2.blur(rgb * sub[..., None], (5, 5)); w = cv2.blur(sub.astype(np.float32), (5, 5))[..., None] + 1e-6
    fill = blur / w; rgb = np.where(edge[..., None], fill, rgb)
out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(a.dst); print('ok', a.dst)
