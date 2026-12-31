"""Step 3: photographs of model landscapes, path traced with Cycles: backgrounds of the pages, the places of the souvenir photos, clouds.
Run: python -I art/scenes.py <name> [<name> ...]"""
import bpy, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.append("/usr/lib/python3/dist-packages")
from shape import *
from PIL import Image as PImage
OUT = HERE + "/../src/art/"; TMP = HERE + "/in/"
def base():
    bpy.ops.wm.open_mainfile(filepath=TMP + "world.blend"); s = bpy.context.scene
    for o in list(s.objects): o.hide_render = True; o.location = (0, -500, 0)
    s.render.engine = "CYCLES"; s.cycles.samples = 40; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.view_settings.view_transform = "Standard"; s.render.image_settings.file_format = "PNG"; return s
def mat(name, rough=.85, bump=.35, scale=1.4, attr=True, color=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough
    im = n.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(OUT + "surface.webp", check_existing=True); im.image.colorspace_settings.name = "Non-Color"; im.projection = "BOX"; im.projection_blend = .3; co = n.nodes.new("ShaderNodeTexCoord"); mp = n.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (scale,) * 3; n.links.new(co.outputs["Object"], mp.inputs[0]); n.links.new(mp.outputs[0], im.inputs[0]); sp = n.nodes.new("ShaderNodeSeparateColor"); n.links.new(im.outputs[0], sp.inputs[0])
    if attr: c = n.nodes.new("ShaderNodeVertexColor"); c.layer_name = "Color"; hs = n.nodes.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = .98; hs.inputs["Hue"].default_value = .494; n.links.new(c.outputs[0], hs.inputs["Color"]); src = hs.outputs[0]
    else: c = n.nodes.new("ShaderNodeRGB"); c.outputs[0].default_value = (*srgb(color), 1); src = c.outputs[0]
    mr = n.nodes.new("ShaderNodeMapRange"); mr.inputs[3].default_value = .74; mr.inputs[4].default_value = 1.26; n.links.new(sp.outputs[0], mr.inputs[0]); mx = n.nodes.new("ShaderNodeVectorMath"); mx.operation = "SCALE"; n.links.new(src, mx.inputs[0]); n.links.new(mr.outputs[0], mx.inputs["Scale"]); n.links.new(mx.outputs[0], b.inputs["Base Color"])
    bp = n.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .04; n.links.new(sp.outputs[0], bp.inputs["Height"]); n.links.new(bp.outputs[0], b.inputs["Normal"]); return m
def sky(s, top, low, sun=(.75, -.62, 0), power=3.6, warm=(1, .93, .8), fill=.85):
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; n = w.node_tree; bg = n.nodes["Background"]; bg.inputs[1].default_value = fill * 1.22; co = n.nodes.new("ShaderNodeTexCoord"); sx = n.nodes.new("ShaderNodeSeparateXYZ"); r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .0; r.color_ramp.elements[0].color = (*srgb(low), 1); r.color_ramp.elements[1].position = .42; r.color_ramp.elements[1].color = (*srgb(top), 1); n.links.new(co.outputs["Generated"], sx.inputs[0]); n.links.new(sx.outputs[2], r.inputs[0]); n.links.new(r.outputs[0], bg.inputs[0])
    l = bpy.data.lights.new("s", "SUN"); l.energy = power; l.angle = .06; l.color = warm; o = bpy.data.objects.new("s", l); o.rotation_euler = sun; s.collection.objects.link(o)
def put(name, x, y, z=0, s=1., r=0., m=None, lean=0.):
    o = bpy.data.objects[name].copy(); o.data = o.data.copy(); o.hide_render = False; o.location = (x, y, z); o.scale = (s,) * 3; o.rotation_euler = (0, lean, r); bpy.context.scene.collection.objects.link(o); o.data.materials.clear(); o.data.materials.append(m); return o
def ground(h, a, b, m, size=26, res=110, sea=-.35, sand="#f1dcae"):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=res, y_segments=res, size=size)
    for v in bm.verts: v.co.z = h(v.co.x, v.co.y)
    me = bpy.data.meshes.new("g"); bm.to_mesh(me); bm.free(); me.shade_smooth(); ca = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT"); A, B, S = (Vector(srgb(c)) for c in (a, b, sand))
    for i, v in enumerate(me.vertices): t = max(0, min(1, .5 + noise.noise(v.co * .33) * .9 + v.co.z * .12)); c = A.lerp(B, t); k = max(0, min(1, (v.co.z - sea - .12) / .22)); c = S.lerp(c, k); ca.data[i].color = (*c, 1)
    o = bpy.data.objects.new("g", me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); return o
def water(z, deep="#0f6a70", light="#46a9a4"):
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, z)); o = bpy.context.object; m = mat("sea", .22, .25, .22, False, deep); o.data.materials.append(m)
def shot(s, at, look, lens, w, h, name, fstop=0, focus=8, q=80, alpha=False):
    c = bpy.data.cameras.new("c"); c.lens = lens; o = bpy.data.objects.new("c", c); o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(o); s.camera = o
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus
    s.render.film_transparent = alpha; s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = TMP + name + ".png"; bpy.ops.render.render(write_still=True); PImage.open(TMP + name + ".png").save(OUT + name + ".webp", quality=q)
TREES = {"round": ["n_round0", "n_round1", "n_round2"], "pine": ["n_pine0", "n_pine1"], "palm": ["n_palm0", "n_palm1"], "cactus": ["n_cactus"]}
def scatter(rnd, h, kinds, n, box, m, keep, lo=1.3, hi=2.1, sea=-.35):
    L = []; x0, x1, y0, y1 = box
    for _ in range(n * 12):
        if len(L) >= n: break
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1); z = h(x, y)
        if z < sea + .3 or keep(x, y) or any((x - a) ** 2 + (y - b) ** 2 < .8 for a, b in L): continue
        L.append((x, y)); put(rnd.choice(TREES[rnd.choice(kinds)]), x, y, z - .02, rnd.uniform(lo, hi), rnd.uniform(0, 6), m, rnd.uniform(-.09, .09))
def clouds(rnd, m, n=7, y=24, tint=None):
    for i in range(n): put(f"n_cloud{i % 3}", (i - (n - 1) / 2) * 5.6 + rnd.uniform(-1.5, 1.5), y + rnd.uniform(-3, 5), 4.6 + rnd.uniform(0, 6.6), rnd.uniform(1.7, 3.1), rnd.uniform(-.3, .3), m)
# top and low sky, two greens, trees, landmarks to the left and right in the distance, houses
PAGE = {"day": ("#1d7982", "#f3e6b8", "#b3b257", "#e6cf82", ["round"], ["lm_paris", "lm_rio"], "europe"), "gold": ("#a8641f", "#f6d68c", "#d3a14a", "#ecca7c", ["palm"], ["lm_cairo", "lm_athens"], "nafrica"), "mini": ("#218c8d", "#f3eebf", "#cfae5e", "#ead391", ["palm", "round"], ["v_balloon", "v_balloon"], "latin"), "bad": ("#28434f", "#9fae9f", "#6f8060", "#a39f6c", ["pine"], ["lm_baikal", "n_peak0"], "north"), "tour": ("#176a75", "#f6e6b0", "#aeb052", "#ecd488", ["round", "palm"], ["lm_tokyo", "lm_newyork"], "oceania")}
def page(name):
    top, low, a, b, kinds, (L, Rr), reg = PAGE[name]; s = base(); rnd = random.Random(name); m = mat("p"); g = mat("g", .95, .5, .5); cl = mat("c", .95, .1, .3); sky(s, top, low, fill=.75 if name == "bad" else .9, power=2.4 if name == "bad" else 3.6)
    def h(x, y): d = abs(x) / 5.5; return -.55 + 1.5 * min(1.6, d) ** 2 * (.35 + .65 * min(1, max(0, (y + 9) / 12))) + noise.noise(Vector((x * .22, y * .22, len(name)))) * .8 - max(0, (y - 9) * .16)
    ground(h, a, b, g); water(-.42); clouds(rnd, cl)
    scatter(rnd, h, kinds, 46, (-12, 12, -3, 13), m, lambda x, y: abs(x) < 1.6 and y < 5, 1.4, 2.4, -.42)
    for x, y, n, z in ((-4.2, 5.2, L, 2.0), (4.4, 6.0, Rr, 1.9)): put(n, x, y, h(x, y) + (2.6 if n == "v_balloon" else .1), z, rnd.uniform(-.4, .4), m)
    if name != "mini": put("x_pin", -2.2, 3.6, h(-2.2, 3.6), 1.5, 0, m, .12); put("x_pin", 6.4, 5.4, h(6.4, 5.4), 1.3, 0, m, -.1)
    if name == "mini": put("v_balloon", 1.6, 13, 5.6, 1.5, .3, m); put("v_balloon", -7, 10, 5.2, 1.3, 1, m)
    for i, (x, y) in enumerate(((-2.9, 1.6), (3.0, 2.2), (-5.6, .6), (5.8, 1.6))): put(f"b_{reg}_{i % 3}", x, y, h(x, y) + .12, 1.25, (.5 if x < 0 else -.5), m)
    for x, y, n in ((-3.5, -7.2, 0), (3.4, -7.4, 1), (-2.7, -7.9, 2)): put(TREES[kinds[0]][n % len(TREES[kinds[0]])], x, y, -1.3, 2.2, n, m)  # close to the lens, out of focus
    shot(s, (0, -12.5, 2.4), (0, 4, 2.75), 35, 960, 960, "d-" + name, 1.1, 15)
CATS = {"reflex": ("#1f747c", "#dcd8ae", "#b3b257", "#e6cf82", ["round"], ["v_balloon", "b_europe_1"]), "memory": ("#4b4a78", "#d9c9b4", "#8f9a5c", "#c4bb7c", ["pine", "round"], ["lm_athens", "b_easia_0"]), "quiz": ("#1c6a72", "#e2d8a8", "#d3ac54", "#ecd18c", ["palm"], ["lm_cairo", "b_nafrica_1"]), "luck": ("#1d7a63", "#dedfae", "#cfae5e", "#ead391", ["palm"], ["lm_havana", "b_latin_0"]), "social": ("#a5483c", "#f0cf9e", "#b3b257", "#e6cf82", ["round"], ["lm_tokyo", "b_seasia_1"]), "drawing": ("#b06f24", "#f5dc9a", "#b3b257", "#e6cf82", ["round"], ["lm_paris", "b_europe_0"]), "timing": ("#245f7c", "#d6d8b6", "#8f9f58", "#c9bf7c", ["pine"], ["lm_newyork", "b_namerica_2"])}
def cat(name):
    top, low, a, b, kinds, (L, Rr) = CATS[name]; s = base(); rnd = random.Random(name); m = mat("p"); g = mat("g", .95, .5, .5); cl = mat("c", .95, .1, .3); sky(s, top, low, fill=.9); h = lambda x, y: -.6 + .5 * (min(1.6, abs(x) / 4)) ** 2 + noise.noise(Vector((x * .3, y * .3, len(name) * 3.3))) * .5; ground(h, a, b, g); water(-1); clouds(rnd, cl, 6, 20)
    scatter(rnd, h, kinds, 40, (-10, 10, 1, 14), m, lambda x, y: False, 1.5, 2.5, -1); put(L, -2.6, 3.4, h(-2.6, 3.4) + (2.4 if L[0] == "v" else .1), 1.8, .3, m); put(Rr, 2.7, 2.6, h(2.7, 2.6) + .1, 1.9, -.4, m); shot(s, (0, -11, 3.6), (0, 3, 1.5), 34, 700, 900, "l-" + name, 1.4, 14.5, 78)
PHOTO = {"start": ("lm_tokyo", "round", "easia"), "france": ("lm_paris", "round", "europe"), "spain": ("lm_madrid", "round", "europe"), "greece": ("lm_athens", "pine", "europe"), "egypt": ("lm_cairo", "palm", "nafrica"), "kenya": ("lm_nairobi", "round", "safrica"), "india": ("lm_mumbai", "palm", "sasia"), "thailand": ("lm_bangkok", "palm", "seasia"), "china": ("lm_beijing", "pine", "easia"), "australia": ("lm_sydney", "round", "oceania"), "usa": ("lm_newyork", "round", "namerica"), "peru": ("lm_lima", "cactus", "latin"), "brazil": ("lm_rio", "palm", "latin")}
def photo(key):
    lm, tree, reg = PHOTO[key]; s = base(); rnd = random.Random(key); dry = key in ("egypt", "kenya", "peru", "india"); m = mat("p"); g = mat("g", .95, .55, .6); cl = mat("c", .95, .1, .3); sky(s, "#1f8790" if not dry else "#3a929a", "#f4ebc4" if not dry else "#ffe6ae", (.72, -.55, 0)); h = lambda x, y: -.12 + .1 * noise.noise(Vector((x * .5, y * .5, 1))) + max(0, abs(x) - 2.6) * .16 + max(0, y - 2.5) * .05; ground(h, "#d6a650" if dry else "#a3a855", "#eed08a" if dry else "#d3c57e", g, 18, 90, -9); clouds(rnd, cl, 6, 17)
    put(lm, .25, 0, .02, 1.0, .18, m); put("x_pin", 1.42, .25, .02, .62, 0, m, .14); scatter(rnd, h, [tree], 24, (-7, 7, 1.7, 10), m, lambda x, y: False, 1.1, 1.8, -9)
    for i, (x, y, z) in enumerate(((-2.0, 1.5, .8), (2.3, 1.9, .85), (-3.4, 3.0, .85))): put(f"b_{reg}_{i % 3}", x, y, h(x, y) + .1, z, .45 if x < 0 else -.45, m)
    shot(s, (0, -5.6, 1.18), (0, 0, .78), 58, 640, 640, "p-" + key, 1.6, 5.6, 82)
def cloudset():
    A = PImage.new("RGBA", (1024, 512))
    for i in range(4):
        s = base(); s.cycles.samples = 32; sky(s, "#8cc8f4", "#d5ecfb", (.9, -.7, 0), 3.4, (1, .97, .9), 1.0); m = mat("c", 1, .25, .35); rnd = random.Random(i + 3)
        for j in range(4 + i % 2): put(f"n_cloud{(i + j) % 3}", (j - 1.7) * .62 + rnd.uniform(-.2, .2), rnd.uniform(-.2, .4), rnd.uniform(0, .5) * (1 - abs(j - 1.7) / 2.6), rnd.uniform(.75, 1.2) * (1 - .2 * abs(j - 1.7) / 2), rnd.uniform(-.5, .5), m)
        shot(s, (0, -9, .45), (0, 0, .42), 62, 512, 256, "cl", alpha=True); A.paste(PImage.open(TMP + "cl.png"), ((i % 2) * 512, (i // 2) * 256))
    os.remove(OUT + "cl.webp"); A.save(OUT + "clouds.webp", quality=80, alpha_quality=85)
for n in sys.argv[1:]:
    k, _, v = n.partition(":"); {"page": page, "cat": cat, "photo": photo, "clouds": lambda _: cloudset()}[k](v); print("done", n, flush=True)
