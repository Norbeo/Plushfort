#!/usr/bin/env python3
"""Découpe une planche de N sujets (fond déjà détouré en RGBA) en fichiers nommés, de gauche à droite.
Usage: slice_sheet.py sheet_rgba.png out_dir name1 name2 name3 name4 [--size 256]"""
import sys, argparse, numpy as np, cv2
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('names', nargs='+'); ap.add_argument('--size', type=int, default=256); ap.add_argument('--rows', type=int, default=1)
a = ap.parse_args(); im = Image.open(a.src).convert('RGBA'); arr = np.array(im)
m = (arr[..., 3] > 40).astype(np.uint8); m = cv2.dilate(m, np.ones((15, 15), np.uint8))
n, lab, st, cen = cv2.connectedComponentsWithStats(m, connectivity=8)
comps = sorted([i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 0.01 * m.size], key=lambda i: (int(cen[i][1] / (m.shape[0] / a.rows)), cen[i][0]))
if len(comps) != len(a.names): sys.exit(f'attendu {len(a.names)} sujets, trouvé {len(comps)}')
import os; os.makedirs(a.out, exist_ok=True)
for i, nm in zip(comps, a.names):
    x, y, w, h = st[i, :4]; own = Image.fromarray(((lab[y:y+h, x:x+w] == i) * 255).astype(np.uint8)); crop = im.crop((x, y, x + w, y + h)); ca = np.array(crop); ca[..., 3] = np.minimum(ca[..., 3], np.array(own)); crop = Image.fromarray(ca, 'RGBA'); s = a.size - 8; r = min(s / w, s / h)
    crop = crop.resize((max(1, round(w * r)), max(1, round(h * r))), Image.LANCZOS); can = Image.new('RGBA', (a.size, a.size), (0, 0, 0, 0))
    can.paste(crop, ((a.size - crop.width) // 2, a.size - 4 - crop.height), crop); can.save(os.path.join(a.out, nm + '.png')); print(nm)
