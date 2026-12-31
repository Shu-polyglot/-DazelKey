"""Paints the surfaces by laying thousands of brush strokes, and cuts the paper pieces of the page. No outside pictures. Run: python -I art/paint.py"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../src/art/"); R = np.random.default_rng(7)
def strokes(n, count, L, W, angle, spread, depth=.5, wrap=True):
    """gouache: every stroke has its own tone, bristles and a dry end"""
    a = np.full((n, n), .5, np.float32)
    for _ in range(count):
        l, w = L * R.uniform(.6, 1.4), W * R.uniform(.6, 1.4); t = angle + R.normal(0, spread); m = int(l + w) + 3; y, x = np.mgrid[-m:m + 1, -m:m + 1].astype(np.float32) ; u = x * math.cos(t) + y * math.sin(t); v = -x * math.sin(t) + y * math.cos(t); v = v + (u / l) ** 2 * R.uniform(-.25, .25) * w
        br = gaussian_filter(R.random(64), 1.1); br = (br - br.min()) / np.ptp(br); b = np.interp((v / w + 1) * 31.5, np.arange(64), br); end = np.clip((1 - np.abs(u) / l) * 3.2 - (1 - b) * 1.1, 0, 1); k = np.clip((1 - np.abs(v) / w) * 5, 0, 1) * end * .8; tone = .5 + R.uniform(-1, 1) * depth + (b - .5) * .22
        cy, cx = R.integers(0, n, 2); iy = (np.arange(-m, m + 1) + cy) % n; ix = (np.arange(-m, m + 1) + cx) % n; s = np.ix_(iy, ix); a[s] = a[s] * (1 - k) + tone * k
    return a
def norm(a, s=.17): a = a - a.mean(); return np.clip(.5 + a / a.std() * s, 0, 1)
def tilenoise(n, f): g = R.random((f, f)); g = np.pad(g, 2, mode="wrap"); y, x = np.mgrid[0:n, 0:n] / n * f + 2 - .5; return map_coordinates(g, [y, x], order=3, mode="grid-wrap")
N = 512
def surface():
    brush = norm(strokes(N, 2600, 34, 9, .5, .55, .42) + .25 * tilenoise(N, 5))
    y, x = np.mgrid[0:N, 0:N] / N; ring = sum(np.sin(2 * np.pi * (x * f + .16 * tilenoise(N, 4) * f / 9 + p)) / f ** .5 for f, p in ((9, 0), (17, .3), (31, .7), (53, .1))); wood = norm(ring * .5 + strokes(N, 1500, 70, 2.5, math.pi / 2, .03, .5) * 1.6)
    g = tilenoise(N, 9) * .8 + tilenoise(N, 23) * .5 + tilenoise(N, 90) * .5 + tilenoise(N, 220) * .35; stone = norm(g + strokes(N, 900, 15, 11, 0, 3, .4) * .8)
    Image.fromarray((np.dstack([brush, wood, stone]) * 255).astype(np.uint8)).save(OUT + "surface.webp", quality=82); return brush
B = surface(); K = 3
def hexc(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
def outline(w, h, r, wob, seed, tails=0):
    """rounded shape cut out by hand: the scissors never run quite straight"""
    q = np.random.default_rng(seed); P = []
    for cx, cy, a in ((w - r, r, -90), (w - r, h - r, 0), (r, h - r, 90), (r, r, 180)):
        for i in range(9): t = math.radians(a + i * 11.25); P.append((cx + math.cos(t) * r, cy + math.sin(t) * r))
    D = []; n = len(P)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; m = max(1, int(math.dist(a, b) / 9))
        for j in range(m): D.append((a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m))
    D = np.array(D); nn = len(D); f = np.zeros((nn, 2)); t = np.arange(nn) / nn * 2 * np.pi
    for k in (3, 5, 8, 13, 21): f += np.c_[np.sin(t * k + q.uniform(0, 6)), np.cos(t * k + q.uniform(0, 6))] * wob * q.uniform(.3, 1) / k ** .35
    return D + f
def mask(size, poly, dx=0, dy=0): im = Image.new("L", size, 0); ImageDraw.Draw(im).polygon([(x + dx, y + dy) for x, y in poly], fill=255); return np.asarray(im, np.float32) / 255
def paper(name, w, h, box, r, face, side, thick=5, wob=1.6, seed=1, border=None, stripes=None, gloss=0, grain=.075, poly=None, aged=0):
    W, H = w * K, h * K; x0, y0, x1, y1 = [v * K for v in box]; P = (outline(x1 - x0, y1 - y0, r * K, wob * K * .5, seed) + [x0, y0]) if poly is None else np.array(poly) * K; top = mask((W, H), P); body = np.zeros_like(top)
    for i in range(0, thick * K + 1): body = np.maximum(body, mask((W, H), P, 0, i))
    b = np.tile(B, (H // N + 1, W // N + 1))[:H, :W] - .5; b2 = np.tile(np.roll(B.T, 131), (H // N + 1, W // N + 1))[:H, :W] - .5; b = np.asarray(Image.fromarray(((b + .5) * 255).astype(np.uint8)).resize((W, H)), np.float32) / 255 - .5
    col = np.ones((H, W, 3), np.float32) * hexc(face); y = np.mgrid[0:H, 0:W][0] / H; col *= (1.03 - .07 * y)[..., None]
    if stripes:
        for a, c in stripes: col = col * (1 - a[..., None]) + hexc(c) * a[..., None]
    if border:
        inset, bw, c = border; din = np.minimum(1, gaussian_filter(top, .1)); e1 = mask((W, H), (P - P.mean(0)) * [(x1 - x0 - 2 * inset * K) / (x1 - x0), (y1 - y0 - 2 * inset * K) / (y1 - y0)] + P.mean(0)); e2 = mask((W, H), (P - P.mean(0)) * [(x1 - x0 - 2 * (inset + bw) * K) / (x1 - x0), (y1 - y0 - 2 * (inset + bw) * K) / (y1 - y0)] + P.mean(0)); a = np.clip(e1 - e2, 0, 1) * np.clip(.86 + b * 1.1, 0, 1); col = col * (1 - a[..., None]) + hexc(c) * a[..., None]
    col *= (1 + b * grain * 2 + b2 * grain * .7)[..., None]
    blur = gaussian_filter(top, 2.2 * K); rim = np.clip(top - np.roll(np.roll(gaussian_filter(top, K * .8), int(1.6 * K), 0), int(.9 * K), 1), 0, 1); dark = np.clip(top - np.roll(np.roll(gaussian_filter(top, K), -int(2 * K), 0), -int(1 * K), 1), 0, 1); col = col + (255 - col) * (rim * .75)[..., None]; col *= (1 - dark * .16)[..., None]
    if aged:  # old paper: brown toward the edge, faint stains, fibres
        q = np.random.default_rng(seed + 50); m = gaussian_filter(top, 7 * K); e = np.clip((1 - m) * 1.9, 0, 1) * top; st = gaussian_filter(q.random((H, W)).astype(np.float32), 15 * K); st = (st - st.min()) / np.ptp(st); fi = gaussian_filter(q.random((H, W)).astype(np.float32), (.5 * K, 5 * K)); fi = (fi - fi.mean()) / fi.std(); k = np.clip(e * (.55 + st * .7) + np.clip(st - .62, 0, 1) * .5, 0, 1) * aged; col = col * (1 - k[..., None]) + hexc("#A9783A") * k[..., None]; col *= (1 + fi * .014 * aged)[..., None]
    if gloss: g = mask((W, H), (P - P.mean(0)) * [.9, .34] + P.mean(0) - [0, (y1 - y0) * .22]); col = col + (255 - col) * (gaussian_filter(g, 2 * K) * gloss * (.8 + b))[..., None]
    sd = np.ones_like(col) * hexc(side) * (1 + b * .3)[..., None]; low = np.clip(body - np.roll(body, -int(2.2 * K), 0), 0, 1); sd *= (1 - low * .3)[..., None]
    out = sd * (1 - top[..., None]) + col * top[..., None]; im = Image.fromarray(np.dstack([np.clip(out, 0, 255), body * 255]).astype(np.uint8), "RGBA"); im.resize((w, h), Image.LANCZOS).save(OUT + f"ui-{name}.webp", quality=88, alpha_quality=92)
sq = dict(w=216, h=216, box=(6, 5, 210, 204), r=22)
paper("paper", **sq, face="#F8EBCB", side="#B8945A", seed=1, grain=.045, aged=.55); paper("sun", **sq, face="#E9BC55", side="#96691F", seed=2, thick=6, gloss=.1); paper("pinkc", **sq, face="#B9352B", side="#6E1A14", seed=3, thick=6, border=(6, 2, "#E9BC55")); paper("ink", **sq, face="#1C636B", side="#0B353B", seed=4)
paper("tray", 216, 216, (6, 5, 210, 203), 24, "#F6E7C2", "#A57F45", 8, 2.6, 5, border=(9, 4, "#B07C2A"), aged=.8); paper("wood", 216, 216, (6, 5, 210, 202), 26, "#155F68", "#083038", 9, 2.4, 6, border=(8, 3, "#E2B04A")); paper("sign", 216, 216, (6, 5, 210, 202), 24, "#8A5530", "#4F2C14", 8, 2.4, 7)
def notch():
    P = outline(294, 200, 20, 1, 8) + [6, 6]; q = []
    for x, y in P:
        d = abs(y - 106)
        if d < 17: x = x + (17 ** 2 - d ** 2) ** .5 * (1 if x < 150 else -1)
        q.append((x, y))
    return q
def dash(): a = np.zeros((216 * K, 306 * K), np.float32); [a.__setitem__((slice(y * K, (y + 7) * K), slice(52 * K, 55 * K)), .55) for y in range(22, 190, 15)]; return a
paper("ticket", 306, 216, (6, 6, 300, 206), 20, "#F8EBCB", "#B8945A", 5, 1, 8, poly=notch(), stripes=[(dash(), "#B07C2A")], aged=.5)
pill = (270, 118, (6, 4, 264, 101), 47)
paper("btn", *pill, "#C8372D", "#771C15", 12, 1.6, 9, gloss=.3); paper("btn2", *pill, "#F6E7C2", "#A57F45", 11, 1.6, 10, aged=.45); paper("btn3", *pill, "#17707A", "#0A3C43", 12, 1.6, 11, gloss=.25); paper("btn0", *pill, "#CFC0A0", "#93805C", 9, 1.6, 12)
def ribbon(name, c, d, seed):
    q = np.random.default_rng(seed); W, H = 480, 116; tail = lambda s: [(240 + s * x, y) for x, y in ((150, 26), (236, 24), (212, 62), (236, 101), (150, 99))]; paper(name + "_t", W, H, (0, 0, W, H), 1, d, d, 3, poly=tail(1)); a = Image.open(OUT + f"ui-{name}_t.webp"); paper(name + "_t", W, H, (0, 0, W, H), 1, d, d, 3, poly=tail(-1)); a = Image.alpha_composite(a.convert("RGBA"), Image.open(OUT + f"ui-{name}_t.webp").convert("RGBA")); xs = np.linspace(34, 446, 40); up = [(x, 11 - 5 * math.sin((x - 34) / 412 * math.pi) + q.normal(0, .35)) for x in xs]; lo = [(x, y + 74 + q.normal(0, .35)) for x, y in up[::-1]]; paper(name + "_t", W, H, (34, 6, 446, 85), 1, c, d, 5, poly=up + lo, gloss=.12); a = Image.alpha_composite(a, Image.open(OUT + f"ui-{name}_t.webp").convert("RGBA")); a.save(OUT + f"ui-{name}.webp", quality=88); os.remove(OUT + f"ui-{name}_t.webp")
ribbon("ribbon", "#C23B30", "#7E211A", 1); ribbon("gold", "#E2B04A", "#96691F", 2); ribbon("blue", "#1F7F86", "#0C4A52", 3)
if __name__ == "__main__": print({f: os.path.getsize(OUT + f) // 1024 for f in sorted(os.listdir(OUT)) if f.endswith("webp")})
