#!/usr/bin/env python3
"""Makes Assets/Resources/earth.bytes, the real Earth for the globe, from public domain data. Needs numpy, scipy, Pillow. usage: earth.py FOLDER
FOLDER holds (none of it is in the repository, see ASSET_CREDITS.md):
  ne_10m_land.geojson, ne_10m_minor_islands.geojson, ne_10m_lakes.geojson, ne_10m_antarctic_ice_shelves_polys.geojson, ne_50m_land.geojson   https://github.com/nvkelso/natural-earth-vector, tag v5.1.2, folder geojson
  NE1_50M_SR.tif                                                       https://naturalearth.s3.amazonaws.com/50m_raster/NE1_50M_SR.zip
  tiles/X_Y.png (X, Y = 0 to 7)                                        https://s3.amazonaws.com/elevation-tiles-prod/terrarium/3/X/Y.png (ETOPO1 and GMTED2010 only)
The file: coast 2048 x 1024, one byte: 128 = coast, more = land, 1.5 degrees to either end. Then color of the land 1024 x 512 x 4: red, green, blue, depth of the sea. Then height 361 x 181, one byte.
Every layer goes from west to east and from NORTH to south."""
import glob, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree
Image.MAX_IMAGE_PIXELS = None; SRC = sys.argv[1]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FAR = 1.5
def rings(name, keep=lambda p: True):
    for f in json.load(open(f"{SRC}/{name}.geojson"))["features"]:
        if f["geometry"] and keep(f["properties"]):
            g = f["geometry"]; yield from (g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]])
BIG = {"Great Bear Lake", "Great Slave Lake", "Lake Winnipeg", "Lake Erie", "Lake Ontario", "Lake Superior", "Lake Michigan", "Lake Huron", "Lake Ladoga", "Lake Baikal", "Lake Malawi", "Lake Tanganyika", "Lake Victoria", "Vänern", "Lake Onega", "Lago Titicaca", "Lake Balkhash"}
def km2(p): a = np.radians(np.array([q[:2] for q in p[0]])); return abs(((a[1:, 0] - a[:-1, 0]) * (np.sin(a[1:, 1]) + np.sin(a[:-1, 1]))).sum()) / 2 * 6371 ** 2
land = [p for p in list(rings("ne_10m_land")) + list(rings("ne_10m_minor_islands")) if km2(p) > 250]  # smaller islands would be less than one dot on the screen
lakes = list(rings("ne_10m_lakes", lambda p: p.get("name") in BIG))
def fill(polys, W, H):
    """True inside the polygons, holes left out"""
    im = Image.new("L", (W, H)); d = ImageDraw.Draw(im)
    for p in polys:
        for k, r in enumerate(p): d.polygon([((x + 180) / 360 * W - 0.5, (90 - y) / 180 * H - 0.5) for x, y in (q[:2] for q in r)], fill=0 if k else 1)
    return np.array(im, bool)
def edge(polys):
    """Points along the coast, at most 0.03 degrees apart; the cuts at 180 degrees and at the south pole are no coast"""
    out = []
    for p in polys:
        for r in p:
            a = np.array([q[:2] for q in r], float); b, c = a[:-1], a[1:]; ok = ~(((abs(b[:, 0]) > 179.99) & (abs(c[:, 0]) > 179.99)) | ((b[:, 1] < -89) | (c[:, 1] < -89))); b, c = b[ok], c[ok]; n = np.maximum(1, np.ceil(np.hypot(*(c - b).T) / 0.03)).astype(int)
            i = np.repeat(np.arange(len(n)), n); t = np.arange(len(i)) - np.repeat(np.cumsum(n) - n, n); out.append(b[i] + (c[i] - b[i]) * (t / n[i])[:, None])
    return np.vstack(out)
def vec(lon, lat): lon, lat = np.radians(lon), np.radians(lat); return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], -1)
def grid(W, H): return np.meshgrid((np.arange(W) + 0.5) / W * 360 - 180, 90 - (np.arange(H) + 0.5) / H * 180)
# ---- coast: true distance on the ball
W, H = 2048, 1024; lon, lat = grid(W, H); S = 5; ice = list(rings("ne_10m_antarctic_ice_shelves_polys")); big = (fill(land, W * S, H * S) & ~fill(lakes, W * S, H * S)) | fill(ice, W * S, H * S); inside = big[S // 2::S, S // 2::S]; pts = np.vstack([edge(land + ice), edge(lakes)])
def dry(p): i = ((p[:, 0] + 180) / 360 * W * S - 0.5).round().astype(int); j = ((90 - p[:, 1]) / 180 * H * S - 0.5).round().astype(int); return sum(big[np.clip(j + b, 0, H * S - 1), (i + a) % (W * S)].astype(int) for a in (-2, 0, 2) for b in (-2, 0, 2)) # lines between land and ice shelf are no coast: everything around them is dry
pts = pts[dry(pts) < 9]
d = 2 * np.degrees(np.arcsin(np.minimum(1, cKDTree(vec(pts[:, 0], pts[:, 1])).query(vec(lon, lat), workers=-1)[0] / 2))); sd = np.where(inside, d, -d); coast = np.clip(np.round(128 + sd / FAR * 127), 0, 255).astype("u1")
# ---- height and depth in meters, from Mercator to even degrees
T = np.zeros((2048, 2048))
for x in range(8):
    for y in range(8): t = np.array(Image.open(f"{SRC}/tiles/{x}_{y}.png").convert("RGB"), float); T[y * 256:y * 256 + 256, x * 256:x * 256 + 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
def meters(lon, lat):
    y = (1 - np.arcsinh(np.tan(np.radians(np.clip(lat, -85, 85)))) / math.pi) / 2 * 2048 - 0.5; return ndimage.map_coordinates(T, [y, (lon + 180) / 360 * 2048 - 0.5], order=1, mode="grid-wrap")
# ---- color: the natural vegetation of Natural Earth I, given the strong colors of this world
CW, CH = 1024, 512; clon, clat = grid(CW, CH); raw = Image.open(glob.glob(f"{SRC}/**/NE1_50M_SR.tif", recursive=True)[0]).convert("RGB"); wide = np.array(raw.resize((CW * 2, CH * 2), Image.BOX), float); ok = ndimage.binary_erosion(big[::S, ::S], iterations=1) & (wide.min(-1) < 249)
P = 200; near = ndimage.distance_transform_edt(np.pad(~ok, ((0, 0), (P, P)), mode="wrap"), return_distances=False, return_indices=True)[:, :, P:-P]; wide = wide[near[0], (near[1] - P) % (CW * 2)]; lum = wide.mean(-1); calm = ndimage.gaussian_filter(lum, 9, mode="wrap"); shade = np.clip(1 + (lum / calm - 1) * 2.2, 0.72, 1.14)
soft = np.stack([ndimage.gaussian_filter(wide[..., k], 2.0, mode="wrap") for k in range(3)], -1)
KEY = np.array([[165, 198, 170], [185, 207, 178], [203, 217, 180], [229, 229, 190], [232, 226, 200], [236, 228, 214], [225, 211, 184], [212, 198, 184], [217, 219, 208], [203, 204, 205], [226, 233, 243], [241, 244, 248]], float)
TOY = np.array([[62, 146, 74], [92, 168, 78], [130, 192, 84], [186, 208, 102], [226, 204, 122], [243, 214, 146], [226, 170, 104], [204, 158, 112], [176, 184, 140], [176, 170, 156], [232, 242, 250], [250, 252, 254]], float)
w = 1 / (((soft[:, :, None] - KEY) ** 2).sum(-1) + 6) ** 2; col = (w[..., None] * TOY).sum(2) / w.sum(-1, keepdims=True) * shade[..., None]; col = np.clip(col, 0, 255); col = col.reshape(CH, 2, CW, 2, 3).mean((1, 3))
deep = np.maximum(0, -meters(clon, clat)); deep = np.where(clat > 84.5, 4000, deep); deep = np.clip(np.sqrt(ndimage.gaussian_filter(deep, 1.2, mode="wrap") / 7000), 0, 1) * 255; color = np.dstack([col, deep]); color = np.round(color / 2) * 2; color = np.clip(color, 0, 255).astype("u1")
# ---- height of the ground for the corners of the globe, one per degree: a soft step at the coast, mountains about 60 times too high
hlon, hlat = np.meshgrid(np.arange(361) - 180.0, 90 - np.arange(181.0)); fine = ndimage.gaussian_filter(np.maximum(0, meters(lon, lat)) * inside, 3.2, mode="wrap"); fine = np.where(lat < -84, 2800, fine)
def at(a, lo, la): h, w = a.shape; return ndimage.map_coordinates(np.pad(a, ((1, 1), (w // 2, w // 2)), mode="wrap"), [np.clip((90 - la) / 180 * h - 0.5, 0, h - 1) + 1, (lo + 180) / 360 * w - 0.5 + w // 2], order=1)
s = np.clip((at(sd, hlon, hlat) + 0.15) / 0.9, 0, 1); s = s * s * (3 - 2 * s); hgt = np.minimum(1, 0.14 * s + at(fine, hlon, hlat) / 1000 * 0.09 * s); hgt[:, 360] = hgt[:, 0]; hgt[0] = hgt[0].mean(); hgt[-1] = hgt[-1].mean(); height = np.round(hgt * 255).astype("u1")
open(HERE + "/Assets/Resources/earth.bytes", "wb").write(coast.tobytes() + color.tobytes() + height.tobytes())
# ---- is it the Earth? compared with the separately drawn 1:50 million map
area = np.cos(np.radians(lat)); mine = coast > 127; other = (fill(rings("ne_50m_land"), W, H) | fill(ice, W, H)) & ~fill(lakes, W, H); print("land %.1f %% of the globe (1:10m map without large lakes %.1f)" % (100 * (mine * area).sum() / area.sum(), 100 * (inside * area).sum() / area.sum())); print("same as the 1:50m map: %.2f %% of the globe; land in common %.1f %%" % (100 * ((mine == other) * area).sum() / area.sum(), 100 * ((mine & other) * area).sum() / ((mine | other) * area).sum()))
if len(sys.argv) > 2: Image.fromarray(np.where(mine[..., None], np.array(Image.fromarray(color[..., :3]).resize((W, H))), np.stack([30 - lat * 0, 150 - np.array(Image.fromarray(color[..., 3]).resize((W, H))) * 0.35, 210 - lat * 0], -1)).astype("u1")).save(sys.argv[2] + "/earth.png"); Image.fromarray(height).save(sys.argv[2] + "/height.png")
