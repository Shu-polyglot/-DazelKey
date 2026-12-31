#!/usr/bin/env python3
"""Packs Art/Models/*.glb (made in Blender for this game) into one small file for the game: Assets/Resources/models.bytes.
Per model: name, corners as 16 bit steps, normals as bytes, sRGB colors, 16 bit indices. Mirrored for Unity's left-handed space, feet on zero. usage: models.py"""
import glob, json, os, struct
import numpy as np
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TYPE = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}; N = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
def load(path):
    b = open(path, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
    def acc(i, norm=False):
        a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t = np.dtype(TYPE[a["componentType"]]); k = N[a["type"]]; step = v.get("byteStride", t.itemsize * k); at = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        r = np.ndarray((a["count"], k), t, data, at, (step, t.itemsize)).astype("f8"); return r / np.iinfo(t).max if (a.get("normalized") or norm) and t.kind != "f" else r
    P, M, C, I = [], [], [], []; base = 0
    def mat(nd):
        if "matrix" in nd: return np.array(nd["matrix"], "f8").reshape(4, 4).T
        m = np.eye(4); x, y, z, w = nd.get("rotation", [0, 0, 0, 1]); m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(nd.get("scale", [1, 1, 1])); m[:3, 3] = nd.get("translation", [0, 0, 0]); return m
    def walk(i, up):
        nonlocal base; nd = j["nodes"][i]; m = up @ mat(nd)
        if "mesh" in nd:
            for p in j["meshes"][nd["mesh"]]["primitives"]:
                a = p["attributes"]; pos = acc(a["POSITION"]); nrm = acc(a["NORMAL"], True); col = acc(a["COLOR_0"], True)[:, :3] if "COLOR_0" in a else np.ones((len(pos), 3)); f = np.array(j["materials"][p["material"]].get("pbrMetallicRoughness", {}).get("baseColorFactor", [1, 1, 1, 1])[:3]) if "material" in p else 1
                if "COLOR_0" in a: f = 1
                P.append(pos @ m[:3, :3].T + m[:3, 3]); q = nrm @ np.linalg.inv(m[:3, :3]); M.append(q / np.maximum(1e-9, np.linalg.norm(q, axis=1, keepdims=True))); C.append(col * f); idx = acc(p["indices"]).astype(int).ravel(); I.append(idx + base); base += len(pos)
        for c in nd.get("children", []): walk(c, m)
    for r in j["scenes"][j.get("scene", 0)]["nodes"]: walk(r, np.eye(4))
    return np.vstack(P), np.vstack(M), np.vstack(C), np.concatenate(I)
out = bytearray(); files = sorted(glob.glob(HERE + "/Art/Models/*.glb")); out += struct.pack("<H", len(files)); total = 0
for f in files:
    p, n, c, i = load(f); lo, hi = p.min(0), p.max(0); mid = (lo + hi) / 2; name = os.path.basename(f)[:-4]
    p = p - [mid[0], lo[1], mid[2]]; size = max(hi[1] - lo[1], 1e-6); wide = max(hi[0] - lo[0], hi[2] - lo[2]); p /= max(size, wide)  # the largest side is 1
    p[:, 2] *= -1; n[:, 2] *= -1; i = i.reshape(-1, 3)[:, ::-1].ravel(); srgb = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - 0.055)
    key = np.hstack([np.round((p + [1, 0, 1]) * 30000).astype("<u2"), (np.round(n * 126).astype("i1")).view("u1").astype("<u2"), np.round(np.clip(srgb, 0, 1) * 255).astype("<u2")]); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); i = inv[i]
    nb = name.encode(); out += struct.pack("<B", len(nb)) + nb + struct.pack("<HI", len(u), len(i)) + u[:, :3].astype("<u2").tobytes() + u[:, 3:].astype("u1").tobytes() + i.astype("<u2").tobytes(); total += len(i) // 3; print(f"{name:14s} {len(u):5d} corners {len(i)//3:5d} triangles  {np.round(p.min(0),2)} {np.round(p.max(0),2)}")
open(HERE + "/Assets/Resources/models.bytes", "wb").write(out); print(len(files), "models", total, "triangles", len(out), "bytes")
