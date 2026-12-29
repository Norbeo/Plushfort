#!/usr/bin/env python3
"""Détourage par remplissage depuis le bord + découpe par sujet : ne troue jamais l'intérieur d'un personnage dont une couleur ressemble au fond.
Usage : cutout.py planche.png dossier nom1 nom2 ... [--rows N] [--size 256]   (ordre de lecture)"""
import argparse, os, numpy as np, cv2
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('names', nargs='+'); ap.add_argument('--rows', type=int, default=1); ap.add_argument('--size', type=int, default=256); a = ap.parse_args()
im = np.array(Image.open(a.src).convert('RGB')).astype(np.float32); H, W = im.shape[:2]
k = np.median(np.concatenate([im[:8].reshape(-1, 3), im[-8:].reshape(-1, 3), im[:, :8].reshape(-1, 3), im[:, -8:].reshape(-1, 3)]), 0)
d = np.linalg.norm(im - k, axis=2)
near = (d < 46).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(edge))
for i in range(1, n):                                   # vrais trous (entre bras et corps) : grande zone, quasi exactement la couleur du fond
    if i not in edge and st[i, 4] > 250:
        m = lab == i
        if np.median(d[m]) < 16: bg |= m
fg = (~bg).astype(np.uint8); fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
core = cv2.erode(fg, np.ones((5, 5), np.uint8)); alpha = cv2.GaussianBlur(cv2.erode(fg, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 0.9)
rgb = im.copy(); ring = (core == 0) & (alpha > 0.01)     # liseré : reprend la couleur du sujet juste à côté
bl = cv2.blur(rgb * core[..., None], (11, 11)); w = cv2.blur(core.astype(np.float32), (11, 11))[..., None]; rgb = np.where((ring & (w[..., 0] > 0))[..., None], bl / np.maximum(w, 1e-6), rgb)
grow = (alpha > 0.5).astype(np.uint8); n, lab, st, cen = cv2.connectedComponentsWithStats(grow, connectivity=8)
big = [i for i in range(1, n) if st[i, 4] > 0.012 * W * H]
assert len(big) == len(a.names), f'attendu {len(a.names)} sujets, trouvé {len(big)}'
big.sort(key=lambda i: st[i, 1] + st[i, 3] / 2); per = -(-len(big) // a.rows); big = [i for r in range(a.rows) for i in sorted(big[r * per:(r + 1) * per], key=lambda i: cen[i][0])]
own = {i: lab == i for i in big}
for j in range(1, n):                                    # petits morceaux détachés (étincelles) : rattachés au sujet le plus proche
    if j not in big and st[j, 4] > 150: own[min(big, key=lambda i: np.hypot(*(cen[i] - cen[j])))] |= lab == j
os.makedirs(a.out, exist_ok=True)
for i, nm in zip(big, a.names):
    al = alpha * own[i]; ys, xs = np.where(al > 0.1); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    p = np.dstack([rgb[y0:y1, x0:x1] * al[y0:y1, x0:x1, None], al[y0:y1, x0:x1] * 255]); s = (a.size - 8) / max(p.shape[:2]); p = cv2.resize(p, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    p[..., :3] = p[..., :3] / np.maximum(p[..., 3:] / 255, 1e-3); q = np.zeros((a.size, a.size, 4), np.float32); h, w2 = p.shape[:2]; q[a.size - 4 - h:a.size - 4, (a.size - w2) // 2:(a.size - w2) // 2 + w2] = p
    Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(a.out, nm + '.png')); print(nm, p.shape[:2])
