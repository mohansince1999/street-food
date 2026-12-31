"""Cut the plates and loose ingredients out of the reference frames as transparent images.

Every menu panel in the recording shows one plate and a couple of ingredients on a flat colour,
which makes them easy to lift: anything that is not the panel colour is foreground, and pixels
that are just a darker version of the panel colour are shadow.

usage: python3 -I cutouts.py <framesDir> <outDir> [preview.jpg]
"""
import sys, os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

D, OUT = sys.argv[1], sys.argv[2]
PREVIEW = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)

# world -> frame in which its panel is fully on screen, and the rows the panel occupies
PANELS = {
    'pomodoro': (555, 40, 600),
    'basilico': (590, 40, 680),
    'limone': (625, 40, 640),
    'tartufo': (656, 60, 700),
    'nero': (695, 40, 700),
    'carbonara': (730, 40, 560),
}
LEFT = 600  # the copy starts to the right of this


def F(n):
    return np.asarray(Image.open(f'{D}/f_{n:04d}.jpg').convert('RGB'), dtype=np.float32)


def panel_colour(a, y0, y1):
    """The flat colour of the panel: the median of a clean strip between plate and copy."""
    strip = a[y0 + 40:y1 - 40, LEFT - 40:LEFT - 8].reshape(-1, 3)
    return np.median(strip, axis=0)


def matte(a, bg):
    """alpha (0..1) of real foreground, and shadow strength (0..1), per pixel."""
    dist = np.linalg.norm(a - bg, axis=2)
    # how well a pixel is explained as k * bg (a shadow), and that k
    k = (a @ bg) / float(bg @ bg)
    resid = np.linalg.norm(a - k[..., None] * bg, axis=2)
    is_shadow = (resid < 14) & (k > 0.42) & (k < 1.03)
    alpha = np.clip((dist - 16) / 30, 0, 1)
    alpha[is_shadow] = 0
    shadow = np.where(is_shadow, np.clip(1 - k, 0, 1), 0)
    return alpha, shadow


def label(mask):
    """Connected components of a boolean mask (4-neighbour). Returns list of (area, x0, y0, x1, y1, pixels)."""
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    out = []
    ys, xs = np.nonzero(mask)
    for sy, sx in zip(ys, xs):
        if seen[sy, sx]:
            continue
        q = deque([(sy, sx)]); seen[sy, sx] = True
        pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True; q.append((ny, nx))
        p = np.array(pts)
        out.append((len(pts), p[:, 1].min(), p[:, 0].min(), p[:, 1].max(), p[:, 0].max(), p))
    return sorted(out, key=lambda c: -c[0])


def opened(mask, size):
    """Remove strokes thinner than `size` px from a boolean mask (outlined lettering, specks)."""
    m = Image.fromarray((mask * 255).astype(np.uint8))
    m = m.filter(ImageFilter.MinFilter(size)).filter(ImageFilter.MaxFilter(size))
    return np.asarray(m) > 127


def grown(mask, size):
    return np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(size))) > 127


def fill_holes(mask):
    """Everything not reachable from the border through background becomes foreground."""
    h, w = mask.shape
    outside = np.zeros_like(mask, dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if not mask[y, x] and not outside[y, x]:
                outside[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if not mask[y, x] and not outside[y, x]:
                outside[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not mask[ny, nx] and not outside[ny, nx]:
                outside[ny, nx] = True; q.append((ny, nx))
    return ~outside


def fit_ellipse(pts):
    """Axis-aligned ellipse through boundary points, ignoring points that do not belong (robust)."""
    x = pts[:, 1].astype(np.float64); y = pts[:, 0].astype(np.float64)
    keep = np.ones(len(x), dtype=bool)
    for _ in range(6):
        A = np.stack([x[keep] ** 2, y[keep] ** 2, x[keep], y[keep]], axis=1)
        sol, *_ = np.linalg.lstsq(A, np.ones(keep.sum()), rcond=None)
        a, b, c, d = sol
        cx, cy = -c / (2 * a), -d / (2 * b)
        k = 1 + a * cx * cx + b * cy * cy
        rx, ry = np.sqrt(k / a), np.sqrt(k / b)
        r = np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
        keep = np.abs(r - 1) < 0.05
    return cx, cy, rx, ry


def boundary(mask):
    """Outer outline only: the first and last foreground pixel of every row and column."""
    m = mask.astype(bool)
    pts = []
    for y in np.nonzero(m.any(axis=1))[0]:
        xs = np.nonzero(m[y])[0]; pts += [(y, xs[0]), (y, xs[-1])]
    for x in np.nonzero(m.any(axis=0))[0]:
        ys = np.nonzero(m[:, x])[0]; pts += [(ys[0], x), (ys[-1], x)]
    return np.array(pts)


def unmix(rgb, alpha, bg):
    """Take the panel colour back out of soft edge pixels, so cutouts carry no coloured fringe."""
    a = np.clip(alpha, 0.05, 1)[..., None]
    return np.clip((rgb - (1 - a) * bg) / a, 0, 255)


def save(rgb, alpha, path):
    im = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    im = Image.fromarray(im, 'RGBA')
    im.save(path, quality=88, method=6)
    return im


tiles = []
for name, (n, y0, y1) in PANELS.items():
    a = F(n)
    H, W = a.shape[:2]
    bg = panel_colour(a, y0, y1)
    alpha, _ = matte(a, bg)
    region = np.zeros((H, W), dtype=bool); region[y0:y1, 0:LEFT] = True
    fg = opened((alpha > 0.5) & region, 7)
    half = np.asarray(Image.fromarray((fg * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.BILINEAR)) > 127
    comps = label(half)

    # ---- the plate: the largest blob, trimmed to its rim ----
    pts = boundary(np.isin(np.arange(half.size).reshape(half.shape), comps[0][5][:, 0] * half.shape[1] + comps[0][5][:, 1]))
    cx, cy, rx, ry = [v * 2 for v in fit_ellipse(pts)]
    yy, xx = np.mgrid[0:H, 0:W]
    e = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    soft = np.clip((alpha - 0.3) / 0.7, 0, 1) * (e < 1.05)
    solid = fill_holes((soft > 0.5) | (e < 0.94))
    pa = np.maximum(soft, solid.astype(np.float32) * (e < 1.05))
    # a clean, synthetic contact shadow instead of the recording's own (which has lettering in it)
    sh = Image.new('L', (W, H + 80), 0)
    ImageDraw.Draw(sh).ellipse([cx - rx * 0.97, cy + ry * 0.2 - ry * 0.97, cx + rx * 0.97, cy + ry * 0.2 + ry * 0.97], fill=150)
    sh = np.asarray(sh.filter(ImageFilter.GaussianBlur(rx * 0.07)), dtype=np.float32)[:H + 80] / 255.0
    canvas_rgb = np.zeros((H + 80, W, 3), dtype=np.float32); canvas_rgb[:H] = unmix(a, pa, bg)
    canvas_a = np.zeros((H + 80, W), dtype=np.float32); canvas_a[:H] = pa
    out_a = canvas_a + sh * (1 - canvas_a)
    out_rgb = canvas_rgb * (canvas_a / np.maximum(out_a, 1e-4))[..., None]
    pad = int(rx * 0.12)
    bx0, by0, bx1, by1 = int(max(0, cx - rx - pad)), int(max(0, cy - ry - pad)), int(min(W, cx + rx + pad)), int(cy + ry * 1.2 + pad * 1.6)
    im = save(out_rgb[by0:by1, bx0:bx1], out_a[by0:by1, bx0:bx1], f'{OUT}/plate-{name}.webp')
    tiles.append((f'plate-{name}', im))
    print(name, 'frame', n, 'ellipse', [round(float(v), 1) for v in (cx, cy, rx, ry)], 'ratio', round(float(ry / rx), 3), 'size', im.size)


# ---- loose ingredients: explicit boxes, each on a flat colour ----
# mode 'matte'  : anything that is not the background colour
#      'hull'   : same, then filled across rows and columns (for things the colour of their panel)
#      'dark'   : plain colour distance, for things darker than their panel (no shadow test)
#      'ellipse': a round slice the colour of its panel; the box itself is the ellipse
INGREDIENTS = [
    ('tomato', 555, (60, 64, 200, 218), 'hull'),
    ('basil', 590, (60, 70, 196, 206), 'matte'),
    ('pinenuts', 590, (466, 490, 584, 590), 'matte'),
    ('lemon', 225, (918, 60, 1010, 164), 'ellipse'),
    ('porcini', 656, (464, 496, 586, 632), 'matte'),
    ('truffle', 660, (56, 72, 200, 194), 'dark'),
    ('prawn', 695, (56, 52, 192, 200), 'matte'),
    ('guanciale', 730, (468, 412, 584, 518), 'matte'),
    ('egg', 722, (60, 196, 198, 303), 'hull'),
    ('basil-2', 930, (972, 162, 1102, 298), 'matte'),
    ('chilli', 930, (556, 150, 654, 236), 'matte'),
    ('parmesan', 930, (146, 480, 232, 566), 'matte'),
]
for name, n, (x0, y0, x1, y1), mode in INGREDIENTS:
    a = F(n)[y0:y1, x0:x1]
    ring = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)])
    bg = np.median(ring, axis=0)
    if mode == 'ellipse':
        h_, w_ = a.shape[:2]
        yy, xx = np.mgrid[0:h_, 0:w_]
        e = np.sqrt(((xx - w_ / 2) / (w_ / 2 - 2)) ** 2 + ((yy - h_ / 2) / (h_ / 2 - 2)) ** 2)
        ia = np.clip((1 - e) * (w_ / 2) / 1.5, 0, 1)
        im = save(a, ia, f'{OUT}/ing-{name}.webp')
        tiles.append((f'ing-{name}', im)); print('   ingredient', name, im.size)
        continue
    alpha, _ = matte(a, bg)
    if mode == 'dark':
        alpha = np.clip((np.linalg.norm(a - bg, axis=2) - 22) / 26, 0, 1)
    m = opened(alpha > 0.5, 5)
    comps = label(m)
    if not comps:
        print('   nothing found for', name); continue
    comp = np.zeros(m.shape, dtype=bool); comp[comps[0][5][:, 0], comps[0][5][:, 1]] = True
    near = grown(comp, 11)
    soft = np.clip((alpha - 0.3) / 0.7, 0, 1) * near
    solid = fill_holes(soft > 0.5) & near
    if mode == 'hull':
        rows = np.zeros_like(solid); cols = np.zeros_like(solid)
        for y in np.nonzero(solid.any(axis=1))[0]:
            xs = np.nonzero(solid[y])[0]; rows[y, xs[0]:xs[-1] + 1] = True
        for x in np.nonzero(solid.any(axis=0))[0]:
            ys = np.nonzero(solid[:, x])[0]; cols[ys[0]:ys[-1] + 1, x] = True
        solid = rows & cols
    ia = np.maximum(soft, solid.astype(np.float32))
    ia = np.asarray(Image.fromarray((ia * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)), dtype=np.float32) / 255
    ys, xs = np.nonzero(ia > 0.05)
    c = (max(0, xs.min() - 3), max(0, ys.min() - 3), min(ia.shape[1], xs.max() + 4), min(ia.shape[0], ys.max() + 4))
    im = save(unmix(a, ia, bg)[c[1]:c[3], c[0]:c[2]], ia[c[1]:c[3], c[0]:c[2]], f'{OUT}/ing-{name}.webp')
    tiles.append((f'ing-{name}', im))
    print('   ingredient', name, im.size)

if PREVIEW:
    sc = 0.5
    W_ = 1500
    x = y = rowh = 0
    sheet = Image.new('RGB', (W_, 1400), (40, 40, 60))
    d = ImageDraw.Draw(sheet)
    for label_, im in tiles:
        t = im.resize((max(1, int(im.width * sc)), max(1, int(im.height * sc))), Image.LANCZOS) if label_.startswith('plate') else im
        if x + t.width > W_:
            x = 0; y += rowh + 8; rowh = 0
        card = Image.new('RGB', t.size, (30, 120, 200) if label_.startswith('ing') else (120, 60, 160))
        card.paste(t, (0, 0), t)
        sheet.paste(card, (x, y + 14)); d.text((x + 2, y + 1), label_, fill='white')
        x += t.width + 8; rowh = max(rowh, t.height + 14)
    sheet.crop((0, 0, W_, y + rowh + 10)).save(PREVIEW, quality=90)
    print('preview', PREVIEW)
