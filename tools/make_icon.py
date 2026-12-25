#!/usr/bin/env python3
"""Compose l'icône : héros en gros plan derrière un rempart, sur rayons. Usage : make_icon.py planche.jpg x0,y0,x1,y1 mur.png sortie_dossier [teinte] cx,cy,largeur du cadre [zone à restaurer x0,y0,x1,y1]"""
import sys, subprocess, numpy as np, cv2, os
from PIL import Image
src, box, wall, out = sys.argv[1:5]; hue = sys.argv[5] if len(sys.argv) > 5 else 'violet'
x0, y0, x1, y1 = map(int, box.split(',')); fx, fy, fw = map(float, sys.argv[6].split(','))   # centre du visage et largeur visible, en pixels de la planche
os.makedirs(out, exist_ok=True); os.makedirs('/tmp/ic', exist_ok=True); S = 1024
Image.open(src).convert('RGB').crop((x0, y0, x1, y1)).save('/tmp/ic/_c.png')
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'chroma.py'), '/tmp/ic/_c.png', '/tmp/ic/_h.png', '--tol', '62'], check=True)
IN, OUT = {'violet': ((150, 92, 255), (52, 20, 120)), 'bleu': ((70, 190, 255), (16, 60, 150)), 'rouge': ((255, 120, 70), (140, 20, 50))}[hue]
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); cx, cy = S / 2, S * 0.46; r = np.hypot(xx - cx, yy - cy) / (S * 0.72); t = np.clip(r, 0, 1)[..., None]
bg = np.float32(IN) * (1 - t) + np.float32(OUT) * t
a = (np.arctan2(yy - cy, xx - cx) / (2 * np.pi) * 14) % 1; ray = cv2.GaussianBlur((a < 0.5).astype(np.float32), (0, 0), 1.6)[..., None]
bg = np.clip(bg + ray * 34 * (1 - t * 0.4), 0, 255); bg = Image.fromarray(bg.astype(np.uint8)).convert('RGBA')
h = Image.open('/tmp/ic/_h.png'); k = S / fw
if len(sys.argv) > 7:      # zone à reprendre telle quelle dans la planche (la langue rose est mangée par le détourage)
    q = list(map(int, sys.argv[7].split(','))); h.paste(Image.open(src).convert('RGBA').crop(q), (q[0] - x0, q[1] - y0))
n = np.array(h).astype(np.float32); al = n[..., 3:] / 255; n[..., :3] *= al                       # agrandissement en alpha prémultiplié : pas de liseré
n = cv2.resize(n, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); n = np.clip(n, 0, 255); al = n[..., 3:] / 255
rgb = n[..., :3] / np.maximum(al, 1e-3); rgb = rgb + 0.7 * (rgb - cv2.GaussianBlur(rgb, (0, 0), 2.2)); h = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), n[..., 3]]).astype(np.uint8))
fg = Image.new('RGBA', (S, S)); px, py = int(S / 2 - (fx - x0) * k), int(S * 0.50 - (fy - y0) * k)
A = np.array(Image.new('L', (S, S))); m = Image.new('L', (S, S)); m.paste(h.getchannel('A'), (px, py)); m = np.array(m)
big = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))); big = cv2.GaussianBlur(big, (0, 0), 1.5)          # liseré blanc façon autocollant
fg.paste(Image.new('RGBA', (S, S), (255, 255, 255, 255)), (0, 0), Image.fromarray(big)); fg.alpha_composite(h.crop((max(0, -px), max(0, -py), max(0, -px) + S, max(0, -py) + S)), (max(0, px), max(0, py)))
w = Image.open(wall).convert('RGBA'); w = w.crop(w.getbbox()); ww = int(S * 1.12); wh = int(w.height * ww / w.width); w = w.resize((ww, wh), Image.LANCZOS); top = int(S * 0.79)
sh = Image.new('RGBA', (S, S)); sh.paste((20, 6, 40, 150), (int(-S * .06), top - 16), w.getchannel('A')); fg.alpha_composite(Image.fromarray(cv2.GaussianBlur(np.array(sh), (0, 0), 14)))
fg.paste(w, (int(-S * 0.06), top), w)
bg.convert('RGB').save(out + '/icon-background.png'); fg.save(out + '/icon-foreground.png'); f = bg.copy(); f.alpha_composite(fg); f.convert('RGB').save(out + '/icon-only.png')
