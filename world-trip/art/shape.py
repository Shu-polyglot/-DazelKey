"""Shared by models.py and scenes.py: turns sketches into shaped models. Blender axes: x, -z, y of the game."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def srgb(h):
    h = h.lstrip("#"); return tuple(((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
def to_s(c): return [12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055 for v in (max(0., x) for x in c)]
PLAIN, WOOD, STONE, LEAF, ROOF, BRASS = 0, 1, 2, 3, 4, 5
def kind(c):
    r, g, b = to_s(c); hi, lo = max(r, g, b), min(r, g, b); s = (hi - lo) / (hi + 1e-6)
    if g >= r * .98 and g > b * 1.12 and s > .18: return LEAF
    if r > g > b and .3 < s < .78 and hi < .82 and (r - b) > .14 and (g - b) > .05: return WOOD
    if s < .2 and .25 < hi < .93: return STONE
    return PLAIN
class Model:
    """Collects finished parts as plain arrays: positions, colours, material kind, a random number for each part"""
    def __init__(s): s.v = []; s.f = []; s.c = []; s.k = []; s.r = []
    def take(s, bm, col, k, rnd):
        b = len(s.v); bm.verts.ensure_lookup_table(); bm.verts.index_update()
        for v in bm.verts: s.v.append(v.co.copy()); s.c.append(col(v) if callable(col) else col); s.k.append(k); s.r.append(rnd)
        for f in bm.faces: s.f.append([b + v.index for v in f.verts])
        bm.free()
def soft(bm, width, seg=1, angle=.55):
    e = [q for q in bm.edges if len(q.link_faces) == 2 and q.calc_face_angle(0) > angle and q.is_convex]
    if e and width > .0008: bmesh.ops.bevel(bm, geom=e, offset=width, segments=seg, profile=.6, affect="EDGES", clamp_overlap=True)
def wobble(bm, amp, freq, seed):
    o = Vector((seed * 1.7, seed * 3.1, seed * .7))
    for v in bm.verts: v.co += Vector(noise.noise_vector(v.co * freq + o)) * amp
def part(M, P, C, rnd, hand=.008, bevel=.02, roofs=()):
    """one solid of a sketch: welded, flat faces joined, edges bevelled, then a little crooked like something cut by hand"""
    P = np.array(P).reshape(-1, 3); C = np.array(C).reshape(-1, 3); bm = bmesh.new(); key = {}; col = {}; F = []
    for i in range(0, len(P), 3):
        q = []
        for j in range(3):
            p = P[i + j]; k = tuple(np.round(p, 3))
            if k not in key: v = bm.verts.new((p[0], -p[2], p[1])); key[k] = v; col[k] = C[i + j]
            q.append(key[k])
        if len(set(q)) == 3:
            try: bm.faces.new(q)
            except ValueError: pass
    bm.normal_update(); size = P.max(0) - P.min(0); small = sorted(size)[0]; mid = sorted(size)[1]; big = max(size); one = np.ptp(C, axis=0).max() < .02; base = tuple(C.mean(0)); pts = [(k, col[k]) for k in col]
    if one: bmesh.ops.dissolve_limit(bm, angle_limit=.02, verts=bm.verts, edges=bm.edges)
    if one and len(bm.faces) < 90 and mid > .02: soft(bm, min(bevel, max(small, .012) * .24), 2 if big > .55 and small > .12 else 1)
    a = rnd.uniform(-1, 1) * hand * 1.6 if big < .7 else 0; c = Vector(((P[:, 0].max() + P[:, 0].min()) / 2, -(P[:, 2].max() + P[:, 2].min()) / 2, P[:, 1].min())); q = Matrix.Rotation(a, 3, "Z") @ Matrix.Rotation(a * .6, 3, "X")
    for v in bm.verts: v.co = c + q @ (v.co - c)
    wobble(bm, min(hand, small * .22), 5., rnd.random() * 50); bmesh.ops.triangulate(bm, faces=bm.faces)
    h = "#%02x%02x%02x" % tuple(int(round(max(0, min(1, x)) * 255)) for x in to_s(base)); k = ROOF if any(sum((a - b) ** 2 for a, b in zip(base, srgb(z))) < .004 for z in roofs) else kind(base)
    if one: M.take(bm, base, k, rnd.random())
    else:
        A = np.array([p for p, _ in pts]); B = [tuple(x) for _, x in pts]; M.take(bm, lambda v: B[int(((A - np.array([v.co.x, v.co.z, -v.co.y])) ** 2).sum(1).argmin())], k, rnd.random())
RAYS = [Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)) for i in range(40) for z in [1 - (i + .5) / 20] for a in [i * 2.39996]]
def finish(M, name, ao=.9, ground=True, reach=.8, limit=None):
    """mesh with smooth or sharp edges by angle, occlusion baked into the colours (cool in the corners), kind and random number in the UVs"""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in M.v], [], M.f); me.update(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    n = len(M.v); at = me.attributes.new("c0", "FLOAT_VECTOR", "POINT"); at.data.foreach_set("vector", np.array(M.c, np.float32).ravel()); a2 = me.attributes.new("kr", "FLOAT_VECTOR", "POINT"); a2.data.foreach_set("vector", np.array([(k, r, 0) for k, r in zip(M.k, M.r)], np.float32).ravel())
    if limit and len(me.polygons) > limit:
        d = ob.modifiers.new("d", "DECIMATE"); d.ratio = limit / len(me.polygons); dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = me = m2; me.name = name
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(47)); n = len(me.vertices); C = np.zeros(n * 3, np.float32); me.attributes["c0"].data.foreach_get("vector", C); C = C.reshape(-1, 3); K = np.zeros(n * 3, np.float32); me.attributes["kr"].data.foreach_get("vector", K); K = K.reshape(-1, 3)
    V = [v.co.copy() for v in me.vertices]; F = [tuple(p.vertices) for p in me.polygons]
    if ground: z = min(v.z for v in V) - .001; b = len(V); V += [Vector((x, y, z)) for x, y in ((-9, -9), (9, -9), (9, 9), (-9, 9))]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    T = BVHTree.FromPolygons(V, F)
    for i, v in enumerate(me.vertices):
        N = v.normal; o = v.co + N * .012; open_ = tot = 0.
        for r in RAYS:
            d = r.dot(N)
            if d <= .05: continue
            tot += d; h = T.ray_cast(o, r, reach); open_ += d * (1 if h[0] is None else min(1, (h[3] / reach) ** .7))
        s = 1 - ao * (1 - (open_ / tot if tot else 1)); s = max(.18, s) ** 1.1; C[i] = C[i] * (s * np.array([1, 1, 1]) + (1 - s) * np.array([.16, .14, .3]) * .55)
    ca = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT"); ca.data.foreach_set("color", np.c_[C, np.ones(n)].astype(np.float32).ravel()); me.color_attributes.active_color = ca
    uv = me.uv_layers.new(name="UVMap"); L = np.zeros(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", L); uv.data.foreach_set("uv", np.c_[(K[L, 0] + .5) / 8, 1 - K[L, 1]].astype(np.float32).ravel())
    for a in ("c0", "kr"): me.attributes.remove(me.attributes[a])
    return ob
