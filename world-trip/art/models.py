"""Step 2: Blender shapes every model of the world and writes src/art/world.glb. Run: python -I art/models.py (needs the module bpy)"""
import bpy, bmesh, json, math, os, random, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from shape import *
clear(); sk = json.load(open(HERE + "/in/sketch.json")); tops = {}
ROOFS = ["#c25b3c", "#a94a35", "#5f7386", "#4b5563", "#b08a4c", "#9c7a44", "#a5493a", "#d9a23c", "#3f5566", "#4f6b5e", "#c85f34", "#8a6a3e", "#c9563f", "#5c8f9a", "#6a5a52", "#4d5f6d", "#c2583a", "#b0482f", "#d8603c"]
from colorsys import rgb_to_hsv, hsv_to_rgb
def vivid(c):  # the family of a sunny travel poster
    h, s, v = rgb_to_hsv(*to_s(c)); s = min(1, s * 1.16 + (.02 if s > .1 else 0)); v = min(1, v * 1.05); return [((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in hsv_to_rgb(h, s, v)]
for name, m in sk.items():
    M = Model(); rnd = random.Random(name)
    for p in m["parts"]:
        part(M, p["p"], p["c"], rnd, roofs=ROOFS if name[0] == "b" or name in ("lm_havana", "lm_buenosaires", "lm_reykjavik") else ())
    M.c = [vivid(c) for c in M.c]; lim = 2300 if name.startswith("lm") else 620 if name[0] == "b" else 1500; finish(M, name, limit=lim)
# ---- nature: grown and carved here, no sketch ----
def blob(spheres, bumps, seed, voxel, tris, squash=1.):
    """balls melted into one body, then dented by noise: a crown of leaves or a cloud"""
    bm = bmesh.new()
    for x, y, z, r in spheres: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r, matrix=Matrix.Translation((x, y, z)))
    me = bpy.data.meshes.new("t"); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new("t", me); bpy.context.scene.collection.objects.link(ob); r = ob.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel; r.use_smooth_shade = True
    s = ob.modifiers.new("s", "SMOOTH"); s.iterations = 4; dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob); bm = bmesh.new(); bm.from_mesh(m2); bm.normal_update(); o = Vector((seed * 5.3, seed * 1.9, seed * 7.7))
    for v in bm.verts:
        amt = 0
        for f, a in bumps: amt += (abs(noise.noise(v.co * f + o)) * 2 - .6) * a
        v.co += v.normal * amt
    me = bpy.data.meshes.new("t2"); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new("t2", me); bpy.context.scene.collection.objects.link(ob); d = ob.modifiers.new("d", "DECIMATE"); d.ratio = min(1, tris / len(me.polygons)); dg = bpy.context.evaluated_depsgraph_get(); m3 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob); bm = bmesh.new(); bm.from_mesh(m3); bmesh.ops.triangulate(bm, faces=bm.faces); return bm
def stem(M, pts, col, sides=6, rnd=.5):
    bm = bmesh.new(); rings = []
    for i, (x, y, z, r) in enumerate(pts): rings.append([bm.verts.new((x + math.cos(a) * r * (1 + .12 * math.sin(a * 3 + i)), y + math.sin(a) * r, z)) for a in [k * 2 * math.pi / sides for k in range(sides)]])
    for a, b in zip(rings, rings[1:]):
        for k in range(sides): bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
    bm.faces.new(rings[-1]); bmesh.ops.triangulate(bm, faces=bm.faces); M.take(bm, srgb(col), WOOD, rnd)
def grade(lo, hi, z0, z1):
    A, B = Vector(srgb(lo)), Vector(srgb(hi)); return lambda v: tuple(A.lerp(B, max(0, min(1, (v.co.z - z0) / (z1 - z0) + noise.noise(v.co * 6) * .35))))
R = random.Random(4)
for i, (sp, a, b) in enumerate([([(0, 0, .5, .24), (-.17, .06, .41, .17), (.17, -.05, .43, .18), (.04, .05, .66, .16)], "#2f8a3a", "#a4dc52"), ([(.03, 0, .46, .2), (-.02, .04, .66, .19), (.05, -.03, .83, .13), (-.13, .08, .47, .13)], "#2c7f45", "#8fd05a"), ([(-.12, 0, .4, .2), (.14, .05, .37, .22), (.02, -.12, .47, .17)], "#4a9a34", "#c4e45c")]):
    M = Model(); lean = [.05, -.04, .03][i]; stem(M, [(0, 0, -.06, .085), (lean * .4, 0, .06, .055), (lean, .01, .24, .042), (lean, 0, .4, .03)], "#8a5a36"); bm = blob(sp, [(7, .028), (15, .013)], i + 1, .03, 235); M.take(bm, grade(a, b, .28, .78), LEAF, .3 + i * .2); finish(M, f"n_round{i}", ao=.75)
for i in range(2):
    M = Model(); stem(M, [(0, 0, -.06, .07), (.01, 0, .3, .045)], "#7d5638"); H = [.86, .7][i]; n = [4, 3][i]
    for k in range(n):
        u = k / n; bm = bmesh.new(); r = (.32 - .2 * u) * (1 + i * .15); z = .12 + u * H * .82; s = 9; top = bm.verts.new((R.uniform(-.012, .012), R.uniform(-.012, .012), z + H * .4)); mid = [bm.verts.new((math.cos(a) * r * .55, math.sin(a) * r * .55, z + H * .13)) for a in [(j + .5 * k) * 2 * math.pi / s for j in range(s)]]; rim = [bm.verts.new((math.cos(a) * r * (1.12 if j % 2 else .86) * R.uniform(.93, 1.08), math.sin(a) * r * (1.12 if j % 2 else .86), z - (.035 if j % 2 else 0) + R.uniform(-.012, .012))) for j, a in enumerate([(j + .5 * k) * 2 * math.pi / s for j in range(s)])]; low = bm.verts.new((0, 0, z + .05))
        for j in range(s): q = (j + 1) % s; bm.faces.new((mid[j], mid[q], top)); bm.faces.new((rim[j], rim[q], mid[q], mid[j])); bm.faces.new((rim[q], rim[j], low))
        bmesh.ops.triangulate(bm, faces=bm.faces); M.take(bm, grade(["#1f6b47", "#2b7a3c"][i], ["#5fbb6c", "#86c852"][i], z - .03, z + H * .34), LEAF, .2 + .2 * k)
    finish(M, f"n_pine{i}", ao=.8)
for i in range(2):
    M = Model(); b = [.13, -.1][i]; H = [.68, .55][i]; stem(M, [(0, 0, -.06, .062), (b * .25, 0, H * .35, .042), (b * .6, 0, H * .7, .034), (b, 0, H, .03)], "#c08a50"); n = [8, 7][i]
    for j in range(n):
        a = j * 2 * math.pi / n + R.uniform(-.2, .2); L = R.uniform(.34, .44); bm = bmesh.new(); prev = None; droop = R.uniform(.75, 1.15)
        for s in range(5):
            u = s / 4; d = u * L; z = H + .02 + math.sin(u * 2.2) * .1 * 1.2 - u * u * .24 * droop; w = [.02, .055, .06, .042, .004][s]; q = [bm.verts.new((b + math.cos(a) * d + math.cos(a + math.pi / 2) * o * w, math.sin(a) * d + math.sin(a + math.pi / 2) * o * w, z - abs(o) * w * .55)) for o in (-1, 0, 1)]
            if prev:
                for t in (0, 1): bm.faces.new((prev[t], prev[t + 1], q[t + 1], q[t]))
            prev = q
        bmesh.ops.triangulate(bm, faces=bm.faces); M.take(bm, grade("#1e8f4c", "#7fdc58", H - .16, H + .12), LEAF, j / n)
    for x, y in ((.03, .02), (-.03, .015), (.0, -.035)): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=.032, matrix=Matrix.Translation((b + x, y, H - .02))); M.take(bm, srgb("#8a5a30"), WOOD, .4)
    finish(M, f"n_palm{i}", ao=.7)
M = Model(); bm = blob([(0, 0, z * .06, .085) for z in range(1, 9)] + [(.1, 0, .22, .045), (.15, 0, .25, .045), (.165, 0, .3, .045), (.165, 0, .37, .042), (-.1, 0, .3, .04), (-.14, 0, .34, .04), (-.145, 0, .42, .038)], [(18, .008)], 3, .02, 190); M.take(bm, grade("#2d8a4c", "#74cf66", .02, .55), LEAF, .5)
for x, z in ((0, .57), (.165, .42)): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=.03, matrix=Matrix.Translation((x, 0, z))); M.take(bm, srgb("#ff6a8a"), PLAIN, .2)
finish(M, "n_cactus", ao=.6)
for i in range(3):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=30, y_segments=30, size=1.05); tops_ = [[(0, 0, 1.2, .62), (.5, -.15, .72, .4), (-.42, .2, .6, .38)], [(-.1, .05, 1.0, .6), (.38, .2, .85, .42)], [(0, 0, .8, .66), (-.5, -.1, .55, .4), (.45, .3, .5, .36)]][i]; o = Vector((i * 9.1, 2, 0)); keep = []
    for v in bm.verts:
        h = 0
        for x, y, t, w in tops_: d = math.hypot(v.co.x - x, v.co.y - y) / w; h = max(h, t * max(0, 1 - d) ** 1.15)
        rid = 1 - abs(noise.noise(Vector((v.co.x * 3.1, v.co.y * 3.1, 0)) + o)) * 2.1; v.co.z = h * (.72 + .4 * rid) - .06 + noise.noise(v.co * 9 + o) * .03
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if max(v.co.z for v in f.verts) < -.03], context="FACES"); me = bpy.data.meshes.new("p"); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new("p", me); bpy.context.scene.collection.objects.link(ob); d = ob.modifiers.new("d", "DECIMATE"); d.ratio = 260 / len(me.polygons); dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob); bm = bmesh.new(); bm.from_mesh(m2); bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .5]); bmesh.ops.triangulate(bm, faces=bm.faces); top = max(t[2] for t in tops_)
    def rock(v, top=top): z = v.co.z / top + noise.noise(v.co * 7) * .14; return srgb("#ffffff") if z > .56 else srgb("#8d6f8f") if z > .4 else srgb("#b98a62") if z > .14 else srgb("#8fb84e")
    M = Model(); M.take(bm, rock, STONE, .5); finish(M, f"n_peak{i}", ao=.8, reach=.5)
for i, sp in enumerate([[(0, 0, .2, .42), (-.46, .04, .08, .3), (.48, -.03, .1, .33), (.2, .1, .42, .27), (-.82, 0, 0, .18), (.86, 0, .02, .2)], [(0, 0, .16, .36), (.42, .05, .12, .3), (-.36, -.04, .06, .26), (-.14, .06, .38, .22)], [(0, 0, .12, .3), (-.5, 0, .14, .34), (.44, 0, .08, .26), (-.3, .04, .4, .24), (.8, 0, 0, .16)]]):
    bm = blob(sp, [(3.4, .07), (8, .03)], i + 11, .06, 330)
    for v in bm.verts: v.co.z = v.co.z if v.co.z > -.06 else -.06 + (v.co.z + .06) * .25; v.co.y *= .85
    M = Model(); M.take(bm, grade("#cfe3f6", "#ffffff", -.1, .25), PLAIN, .5); finish(M, f"n_cloud{i}", ao=.35, ground=False)
for i in range(2):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.16); wobble(bm, .07, 5, 30 + i)
    for v in bm.verts: v.co.z = max(-.04, v.co.z * .8)
    M = Model(); M.take(bm, grade("#8f8a94", "#d9d2c6", -.05, .16), STONE, .3 + i * .4); finish(M, f"n_rock{i}", ao=.7, limit=60)
# ---- the instrument that holds the globe, and the pin of a hot spot. Unit: radius of the globe = 1 (pin: height 1.6) ----
def turned(profile, segs, z0=0.):
    """a shape from the lathe: profile = (radius, height) from the bottom up"""
    bm = bmesh.new(); ring = [[bm.verts.new((r * math.cos(a), r * math.sin(a), z + z0)) for a in (2 * math.pi * i / segs for i in range(segs))] for r, z in profile]
    for a, b in zip(ring, ring[1:]):
        for i in range(segs): j = (i + 1) % segs; bm.faces.new((a[i], a[j], b[j], b[i]))
    if profile[0][0] > .001: bm.faces.new(ring[0][::-1])
    if profile[-1][0] > .001: bm.faces.new(ring[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); return bm
def hoop(r0, r1, half, bev, segs):
    P = [(r0 + bev, -half), (r1 - bev, -half), (r1, -half + bev), (r1, half - bev), (r1 - bev, half), (r0 + bev, half), (r0, half - bev), (r0, -half + bev)]; bm = bmesh.new(); L = []
    for i in range(segs):
        a = 2 * math.pi * i / segs; w = 1 + .0016 * noise.noise(Vector((math.cos(a) * 3, math.sin(a) * 3, 1))); L.append([bm.verts.new((r * w * math.cos(a), h, r * w * math.sin(a))) for r, h in P])
    for i in range(segs):
        for k in range(8): a, b = L[i], L[(i + 1) % segs]; bm.faces.new((a[k], b[k], b[(k + 1) % 8], a[(k + 1) % 8]))
    bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
gold, deep, walnut = srgb("#D9A441"), srgb("#A87424"), srgb("#6B3F22")
M = Model(); M.take(hoop(1.0, 1.075, .028, .007, 120), gold, BRASS, .3); finish(M, "x_ring", ao=.2, ground=False)
M = Model()
M.take(turned([(.62, -1.62), (.66, -1.6), (.66, -1.545), (.6, -1.52), (.57, -1.5), (.4, -1.47), (.3, -1.44)], 40), walnut, WOOD, .4); M.take(turned([(.615, -1.527), (.63, -1.515), (.6, -1.498)], 40), gold, BRASS, .2)
M.take(turned([(.25, -1.45), (.26, -1.42), (.15, -1.39), (.1, -1.35), (.085, -1.3), (.14, -1.265), (.15, -1.24), (.1, -1.21), (.075, -1.17), (.11, -1.13), (.12, -1.09), (.09, -1.06)], 28), gold, BRASS, .5)
for s in (1, -1): M.take(turned([(.045, 1.0), (.05, 1.02), (.03, 1.05), (.03, 1.08), (.055, 1.105), (.06, 1.13), (.04, 1.16), (.0005, 1.175)] if s > 0 else [(.03, -1.02), (.04, -1.0), (.04, -.97)], 18), gold, BRASS, .6)
M.v = [Vector((p.x, p.y, p.z if p.z > -1.06 else -1.06 + (p.z + 1.06) * .52)) for p in M.v]; finish(M, "x_stand", ao=.8, ground=False)
M = Model(); M.take(turned([(.006, 0), (.022, .1), (.026, 1.05)], 8), srgb("#E9DCC0"), BRASS, .5); M.take(turned([(.05, .98), (.11, 1.0), (.12, 1.03), (.075, 1.07), (.07, 1.12)], 18), deep, BRASS, .4)
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=.3)
for v in bm.verts: v.co = Vector((v.co.x, v.co.y, v.co.z * .96 + 1.36))
wobble(bm, .008, 3, 4); M.take(bm, srgb("#D22B22"), PLAIN, .5); finish(M, "x_pin", ao=.5, ground=False, limit=420)
tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH"}; print(len(tri), "models", sum(tri.values()), "triangles"); print({k: v for k, v in tri.items() if k[0] in "nv"})
mat = bpy.data.materials.new("paint")
for o in bpy.context.scene.objects: o.data.materials.append(mat)
raw = HERE + "/in/world.glb"; bpy.ops.export_scene.gltf(filepath=raw, export_format="GLB", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_yup=True, export_texcoords=True, export_normals=True, export_materials="EXPORT", export_animations=False); json.dump({k: v["top"] for k, v in sk.items() if v.get("top")}, open(HERE + "/../src/art/tops.json", "w")); bpy.ops.wm.save_as_mainfile(filepath=HERE + "/in/world.blend"); print(os.path.getsize(raw) // 1024, "KB raw")
