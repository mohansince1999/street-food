"""The larger pieces of scenery: the painted ceramic plate behind the board, the dining-room
photograph, and the olive-wood surface of the board.

usage: python3 -I scenery.py <framesDir> <outDir>
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

D, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)


def F(n):
    return Image.open(f'{D}/f_{n:04d}.jpg').convert('RGB')


# ---- painted plate: as the last world arrives (frame 392) its upper part is in clear view on a
# flat orange. Bowls hide the middle and the lower part, so those are rebuilt from the clean part
# using the plate's own symmetry (mirror, and a quarter turn). On the page they sit behind the
# board anyway.
a = np.asarray(F(392), dtype=np.float32)
CLEAN_Y = 276
bgc = np.median(a[60:110, 300:340].reshape(-1, 3), axis=0)
fg = np.linalg.norm(a - bgc, axis=2) > 46
pts = []
for y in range(100, CLEAN_Y):
    xs = np.nonzero(fg[y, 300:840])[0]
    if len(xs) > 40:
        pts += [(300 + xs[0], y), (300 + xs[-1], y)]
pts = np.array(pts, dtype=np.float64)
A = np.stack([pts[:, 0], pts[:, 1], np.ones(len(pts))], axis=1)
sol, *_ = np.linalg.lstsq(A, -(pts[:, 0] ** 2 + pts[:, 1] ** 2), rcond=None)
cx, cy = -sol[0] / 2, -sol[1] / 2
r = float(np.sqrt(cx * cx + cy * cy - sol[2]))
print('ceramic circle', round(cx, 1), round(cy, 1), round(r, 1))
S_ = int(2 * r + 8)
yy, xx = np.mgrid[0:S_, 0:S_].astype(np.float64)
dx, dy = xx - S_ / 2, yy - S_ / 2
rad = np.hypot(dx, dy)
ang = np.degrees(np.arctan2(dx, -dy))            # 0 = straight up
sign = np.where(ang < 0, -1.0, 1.0)
aa = np.abs(ang)
aa = np.where(aa > 90, 180 - aa, aa)             # lower half mirrors the upper half
limit = np.degrees(np.arccos(np.clip((cy - CLEAN_Y + 3) / np.maximum(rad, 1), -1, 1)))   # widest clean angle at this radius
aa = np.where(aa > limit, np.abs(90 - aa), aa)   # beyond it, borrow from a quarter turn away
aa = np.minimum(aa, limit)
sx = np.clip(np.round(cx + rad * np.sin(np.radians(aa)) * sign).astype(int), 0, a.shape[1] - 1)
sy = np.clip(np.round(cy - rad * np.cos(np.radians(aa))).astype(int), 0, CLEAN_Y - 1)
full = a[sy, sx]
full[rad < 54] = np.array([247, 241, 228], dtype=np.float32)   # the hidden centre: plain glaze
alpha = np.clip((r - 1.5 - rad) / 1.6, 0, 1)
im = np.dstack([full, alpha * 255]).astype(np.uint8)
Image.fromarray(im, 'RGBA').save(f'{OUT}/ceramic.webp', quality=90, method=6)
print('ceramic', im.shape)

# ---- dining room: one frame of the photograph, with the overlaid copy lifted off ----
im = F(764).crop((0, 52, 1152, 650))
a = np.asarray(im, dtype=np.float32)
mx, mn = a.max(axis=2), a.min(axis=2)
sat = (mx - mn) / np.maximum(mx, 1)
text = np.zeros(mx.shape, dtype=bool)
# (x0, y0, x1, y1, minimum brightness, maximum saturation) for each piece of overlaid copy
for x0, y0, x1, y1, lum, smax in [
    (24, 170, 800, 304, 105, 0.34),     # MORE THAN DINNER. (part of it is still fading in)
    (24, 300, 440, 372, 78, 0.30),      # the ghosted italic line
    (24, 390, 520, 476, 140, 0.26),     # paragraph
    (24, 132, 280, 164, 140, 0.30),     # section label
    (24, 500, 140, 546, 84, 0.40),      # IL PASSE
    (990, 500, 1152, 546, 84, 0.40),    # LIVE FROM THE KITCHEN
]:
    text[y0:y1, x0:x1] |= (mx[y0:y1, x0:x1] > lum) & (sat[y0:y1, x0:x1] < smax)
zone = np.ones(text.shape, dtype=bool)
m = Image.fromarray(((text & zone) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))
keep = 1.0 - np.asarray(m, dtype=np.float32) / 255.0
out = a.copy()
done = keep > 0.98
for rad in (6, 14, 30, 60):
    num = np.asarray(Image.fromarray((a * keep[..., None]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad)), dtype=np.float32)
    den = np.asarray(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad)), dtype=np.float32) / 255.0
    ok = ~done & (den > 0.15)
    out[ok] = (num / np.maximum(den, 1e-3)[..., None])[ok]
    done |= ok
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f'{OUT}/sala.webp', quality=84, method=6)
print('sala', out.shape)

# ---- olive wood: generated, so it is seamless from above and can spin under the plates ----
N = 1100
rng = np.random.default_rng(5)


def noise(gy, gx):
    g = rng.random((gy + 2, gx + 2)).astype(np.float32)
    return np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), dtype=np.float32) / 255


yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / N
# grain runs across the board in long waves that bunch up and spread out
wave = 0.12 * np.sin(xx * 2 * np.pi * 0.8 + 0.6) + 0.34 * (noise(3, 2) - 0.5) + 0.14 * (noise(6, 3) - 0.5)
spread = 0.55 + 0.9 * noise(2, 2)                                     # band spacing varies over the board
phase = (yy + wave) * 9.0 * spread + 1.3 * (0.6 * noise(22, 3) + 0.4 * noise(50, 5)) + 0.8 * noise(4, 3)
saw = phase - np.floor(phase)                                         # each growth band: dark edge, then lightening
edge = np.clip(saw / 0.10, 0, 1) * np.clip((1 - saw) / 0.04, 0, 1)    # 0 on the dark line itself
shade = 0.35 + 0.65 * saw ** 0.7
tone = np.clip(0.5 + 0.7 * (noise(4, 2) - 0.5) + 0.25 * (noise(18, 3) - 0.5), 0, 1)
dark, mid, light = np.array([104, 44, 10.0]), np.array([186, 96, 26.0]), np.array([244, 170, 70.0])
base = mid * (1 - tone[..., None]) + light * tone[..., None]
body = dark * (1 - shade[..., None]) * 0.55 + base * (0.45 + 0.55 * shade[..., None])
rgb = dark * (1 - edge[..., None]) + body * edge[..., None]
rgb = np.clip(rgb + ((noise(240, 10) - 0.5) * 14)[..., None], 0, 255)
Image.fromarray(rgb.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1)).save(f'{OUT}/wood.webp', quality=84, method=6)
print('wood', rgb.shape)
