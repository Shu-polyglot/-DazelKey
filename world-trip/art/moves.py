"""The skeleton of the travelers and how they move: keyed here as a Blender armature, exported as glTF clips (src/art/moves.glb). Run: python -I art/moves.py
Every bone points up in its rest pose, so its axes are the axes of the game: x right, y up, z forward."""
import bpy, math, os
from mathutils import Euler, Quaternion, Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); FPS = 30; REST = .3
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = FPS
BONES = [("inner", None, (0, 0, 0)), ("chest", "inner", (0, .3, 0)), ("head", "chest", (0, .61, 0)), ("arm0", "chest", (-.14, .56, 0)), ("arm1", "chest", (.14, .56, 0)), ("elbow0", "arm0", (-.18, .45, 0)), ("elbow1", "arm1", (.18, .45, 0)), ("leg0", "inner", (-.06, .28, 0)), ("leg1", "inner", (.06, .28, 0)), ("knee0", "leg0", (-.06, .15, 0)), ("knee1", "leg1", (.06, .15, 0))]
arm = bpy.data.armatures.new("rig"); ob = bpy.data.objects.new("rig", arm); s.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode="EDIT")
for n, p, (x, y, z) in BONES:
    b = arm.edit_bones.new(n); b.head = (x, -z, y); b.tail = (x, -z, y + .1); b.roll = 0
    if p: b.parent = arm.edit_bones[p]
bpy.ops.object.mode_set(mode="POSE"); ob.animation_data_create()
def quat(x, y, z): return (Matrix.Rotation(x, 3, "X") @ Matrix.Rotation(y, 3, "Y") @ Matrix.Rotation(z, 3, "Z")).to_quaternion()
def side(n): return -1 if n.endswith("0") else 1
BASE = {n: (0, 0, 0) for n, _, _ in BONES}; BASE.update(arm0=(0, 0, -REST), arm1=(0, 0, REST), elbow0=(-.22, 0, 0), elbow1=(-.22, 0, 0))
def clip(name, sec, keys, loop=False):
    """keys: {bone: [(time 0..1, x, y, z), ...]}; "up" moves the whole body. Bezier curves between the keys, so nothing starts or stops like a machine."""
    a = bpy.data.actions.new(name); ob.animation_data.action = a; L = sec * FPS
    for n, _, _ in BONES:
        b = ob.pose.bones[n]; b.rotation_mode = "QUATERNION"; K = keys.get(n) or [(0, *BASE[n])]; K = sorted(K); last = None
        if loop:
            if K[0][0] > 0: t, *r = K[-1]; K = [(t - 1, *r)] + K
            K = K + [(K[1][0] + 1 if K[0][0] < 0 else 1, *(K[1][1:] if K[0][0] < 0 else K[0][1:]))]
        for t, *r in K:
            q = quat(*r)
            if last and last.dot(q) < 0: q = -q
            last = q; b.rotation_quaternion = q; b.keyframe_insert("rotation_quaternion", frame=t * L)
    b = ob.pose.bones["inner"]; U = sorted(keys.get("up") or [(0, 0, 0, 0)])
    if loop and U[0][0] == 0: U = U + [(1, *U[0][1:])]
    for t, x, y, z in U: b.location = (x, y, z); b.keyframe_insert("location", frame=t * L)
    a.use_frame_range = True; a.frame_start = 0; a.frame_end = L; tr = ob.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, a); tr.mute = True; ob.animation_data.action = None
def shift(K, d): return sorted(((t + d) % 1, *r) for t, *r in K)
# ---- walk: contact .25, weight comes down .32, passing .5, push off .75. The leg on the ground moves back evenly, so the foot stays where it is. ----
leg = [(0, -.3, 0, 0), (.125, -.62, 0, 0), (.25, -.66, 0, 0), (.375, -.36, 0, 0), (.5, -.05, 0, 0), (.625, .26, 0, 0), (.75, .56, 0, 0), (.875, .26, 0, 0)]
knee = [(0, 1.1, 0, 0), (.125, .5, 0, 0), (.25, .05, 0, 0), (.36, .26, 0, 0), (.5, .1, 0, 0), (.64, .14, 0, 0), (.75, .5, 0, 0), (.875, 1.0, 0, 0)]
def swing(z): return [(.04, -.02, 0, z), (.29, .5, 0, z * 1.25), (.54, -.02, 0, z), (.79, -.62, 0, z * .8)]
el = [(.08, -.42, 0, 0), (.33, -.2, 0, 0), (.58, -.45, 0, 0), (.84, -.85, 0, 0)]
clip("walk", 1, {"leg0": leg, "leg1": shift(leg, .5), "knee0": knee, "knee1": shift(knee, .5), "arm0": swing(-REST), "arm1": [(t, x, y, -z) for t, x, y, z in shift(swing(-REST), .5)], "elbow0": el, "elbow1": shift(el, .5),
  "inner": [(0, .07, .0, .0), (.25, .05, -.05, .055), (.5, .07, 0, 0), (.75, .05, .05, -.055)], "chest": [(.03, 0, 0, 0), (.28, .02, .15, -.05), (.53, 0, 0, 0), (.78, .02, -.15, .05)], "head": [(.06, -.05, 0, 0), (.31, .0, -.09, .03), (.56, -.05, 0, 0), (.81, .0, .09, -.03)], "up": [(0, 0, .036, 0), (.12, 0, .02, 0), (.3, 0, -.012, 0), (.5, 0, .036, 0), (.62, 0, .02, 0), (.8, 0, -.012, 0)]}, True)
# ---- standing: two breaths, the weight goes over to the other leg, a look around ----
clip("idle", 6.4, {"up": [(0, -.01, 0, 0), (.25, -.011, .003, 0), (.5, .01, 0, 0), (.75, .011, .003, 0)], "chest": [(0, 0, -.03, .02), (.13, -.03, -.03, .02), (.27, .01, -.02, .015), (.5, 0, .03, -.02), (.63, -.03, .03, -.02), (.77, .01, .02, -.015)], "head": [(0, .02, .02, -.04), (.2, -.03, .05, -.04), (.3, -.02, .34, -.07), (.42, -.01, .3, -.05), (.52, .03, -.02, .04), (.74, -.04, -.26, .06), (.86, 0, -.2, .05)],
  "leg0": [(0, 0, 0, .02), (.5, -.08, 0, -.03)], "leg1": [(0, -.08, 0, .03), (.5, 0, 0, -.02)], "knee0": [(0, 0, 0, 0), (.5, .14, 0, 0)], "knee1": [(0, .14, 0, 0), (.5, 0, 0, 0)], "arm0": [(0, .02, 0, -REST), (.15, .03, 0, -REST - .05), (.5, -.05, 0, -REST + .03), (.66, -.04, 0, -REST - .03)], "arm1": [(0, -.05, 0, REST - .03), (.16, -.04, 0, REST + .03), (.5, .02, 0, REST), (.67, .03, 0, REST + .05)], "elbow0": [(0, -.2, 0, 0), (.5, -.32, 0, 0)], "elbow1": [(0, -.32, 0, 0), (.5, -.2, 0, 0)]}, True)
# ---- joy: crouch, leap with a stretch, soft landing ----
def both(k0): return {k + "0": v for k, v in k0.items()} | {k + "1": [(t, x, -y, -z) for t, x, y, z in v] for k, v in k0.items()}
clip("jump", 1.15, both({"arm": [(0, .5, 0, -.5), (.16, .75, 0, -.55), (.36, -.25, 0, -2.75), (.55, -.2, 0, -2.6), (.74, -.1, 0, -2.2), (.88, .3, 0, -.8)], "elbow": [(0, -.5, 0, 0), (.36, -.12, 0, 0), (.6, -.4, 0, 0), (.85, -.55, 0, 0)]}) | {"leg0": [(0, -.5, 0, 0), (.16, -.72, 0, 0), (.34, .12, 0, 0), (.5, -.5, 0, 0), (.7, -.08, 0, 0), (.82, -.55, 0, 0)], "leg1": [(0, -.5, 0, 0), (.16, -.72, 0, 0), (.34, .18, 0, 0), (.5, .1, 0, 0), (.7, -.05, 0, 0), (.82, -.55, 0, 0)], "knee0": [(0, .9, 0, 0), (.16, 1.3, 0, 0), (.34, .05, 0, 0), (.5, 1.1, 0, 0), (.7, .1, 0, 0), (.82, 1.0, 0, 0)], "knee1": [(0, .9, 0, 0), (.16, 1.3, 0, 0), (.34, .05, 0, 0), (.5, .75, 0, 0), (.7, .1, 0, 0), (.82, 1.0, 0, 0)],
  "chest": [(0, .16, 0, 0), (.16, .25, 0, 0), (.36, -.14, 0, 0), (.7, -.02, 0, 0), (.84, .16, 0, 0)], "head": [(0, -.05, 0, 0), (.18, .06, 0, 0), (.4, -.28, 0, .06), (.7, -.1, 0, .02), (.86, .08, 0, 0)], "up": [(0, 0, -.035, 0), (.16, 0, -.06, 0), (.3, 0, .03, 0), (.5, 0, .2, 0), (.7, 0, .02, 0), (.82, 0, -.045, 0)]}, True)
c = both({"arm": [(0, -1.05, 0, -.34), (.3, -1.2, 0, .02), (.42, -1.18, 0, -.05), (.8, -1.05, 0, -.36)], "elbow": [(0, -.8, 0, 0), (.3, -.62, 0, 0), (.8, -.85, 0, 0)]})
clip("clap", .52, c | {"head": [(0, -.03, 0, .04), (.5, .04, 0, .05)], "chest": [(0, -.02, 0, 0), (.35, .03, 0, 0)], "up": [(0, 0, .006, 0), (.35, 0, -.006, 0)]}, True)
clip("wave", 1.3, {"arm1": [(0, -.12, 0, 2.62), (.25, -.12, 0, 2.05), (.5, -.12, 0, 2.62), (.75, -.12, 0, 2.05)], "elbow1": [(.06, -.25, 0, .3), (.31, -.35, 0, -.3), (.56, -.25, 0, .3), (.81, -.35, 0, -.3)], "arm0": [(0, .05, 0, -.36), (.5, -.05, 0, -.3)], "chest": [(0, 0, 0, -.06), (.5, -.02, 0, -.03)], "head": [(.1, -.06, 0, -.13), (.6, -.03, 0, -.07)], "inner": [(0, 0, 0, .02), (.5, 0, 0, .035)], "knee0": [(0, .1, 0, 0)], "leg0": [(0, -.06, 0, 0)]}, True)
clip("hips", 3.2, both({"arm": [(0, -.2, 0, -.8), (.5, -.24, 0, -.86)], "elbow": [(0, -1.72, 0, 0)]}) | {"chest": [(0, -.04, .06, .03), (.5, 0, -.06, .02)], "head": [(0, .06, .1, .12), (.3, .02, -.05, .1), (.42, .12, 0, .1), (.55, .02, .05, .14)], "up": [(0, .008, 0, 0), (.5, -.004, .003, 0)]}, True)
# ---- once ----
clip("cheer", 1, both({"arm": [(0, 0, 0, -REST), (.12, .5, 0, -.5), (.3, -.4, 0, -2.6), (.44, -.3, 0, -2.2), (.6, -.4, 0, -2.65), (.78, -.3, 0, -2.2), (1, 0, 0, -REST)], "elbow": [(0, -.22, 0, 0), (.12, -.7, 0, 0), (.3, -.2, 0, 0), (.44, -.7, 0, 0), (.6, -.2, 0, 0), (1, -.22, 0, 0)], "leg": [(0, 0, 0, 0), (.12, -.5, 0, 0), (.3, -.05, 0, -.12), (.45, -.35, 0, 0), (.6, -.05, 0, -.12), (.8, -.35, 0, 0), (1, 0, 0, 0)], "knee": [(0, 0, 0, 0), (.12, .95, 0, 0), (.3, .35, 0, 0), (.45, .65, 0, 0), (.6, .35, 0, 0), (.8, .65, 0, 0), (1, 0, 0, 0)]}) | {"head": [(0, 0, 0, 0), (.13, .12, 0, 0), (.32, -.22, 0, .07), (.6, -.2, 0, -.07), (1, 0, 0, 0)], "chest": [(0, 0, 0, 0), (.13, .16, 0, 0), (.32, -.1, 0, 0), (1, 0, 0, 0)], "up": [(0, 0, 0, 0), (.12, 0, -.04, 0), (.3, 0, .15, 0), (.45, 0, -.02, 0), (.61, 0, .13, 0), (.79, 0, -.02, 0), (1, 0, 0, 0)]})
def hold(name, goal, up=0):  # wind up, go a little too far, settle
    K = {}
    for n, _, _ in BONES: a, b = Vector(BASE[n]), Vector(goal.get(n, BASE[n])); K[n] = [(0, *a), (.18, *(a - (b - a) * .1)), (.58, *(a + (b - a) * 1.09)), (.8, *(a + (b - a) * .98)), (1, *b)]
    K["up"] = [(0, 0, 0, 0), (.2, 0, -.02, 0), (.55, 0, up + .015, 0), (1, 0, up, 0)]; clip(name, .8, K)
hold("pose0", {"arm0": (-.25, 0, -.62), "elbow0": (-.75, 0, 0), "arm1": (-.3, 0, 2.45), "elbow1": (-.35, 0, 0), "head": (-.08, .1, -.16), "chest": (-.05, .1, -.07), "leg1": (-.15, 0, .1), "knee1": (.5, 0, 0)})
hold("pose1", {"arm0": (-.15, 0, -2.0), "elbow0": (-.2, 0, 0), "arm1": (-.15, 0, 2.0), "elbow1": (-.2, 0, 0), "head": (-.16, 0, .08), "chest": (-.1, 0, 0), "leg0": (0, 0, -.12), "leg1": (0, 0, .12)})
hold("pose2", {"arm0": (-1.15, 0, -.02), "elbow0": (-1.8, 0, 0), "arm1": (-1.15, 0, .02), "elbow1": (-1.8, 0, 0), "head": (.04, 0, .2), "chest": (.03, 0, .06), "inner": (0, 0, -.04), "leg0": (-.1, 0, 0), "knee0": (.35, 0, 0)})
clip("sad", 1, both({"arm": [(0, 0, 0, -REST), (.35, -.28, 0, -.12), (.72, -.22, 0, -.14), (1, 0, 0, -REST)], "leg": [(0, 0, 0, 0), (.38, -.2, 0, 0), (.72, -.17, 0, 0), (1, 0, 0, 0)], "knee": [(0, 0, 0, 0), (.38, .4, 0, 0), (.72, .34, 0, 0), (1, 0, 0, 0)]}) | {"head": [(0, 0, 0, 0), (.16, -.12, 0, 0), (.42, .56, 0, 0), (.55, .5, .12, 0), (.68, .5, -.12, 0), (.8, .45, 0, 0), (1, 0, 0, 0)], "chest": [(0, 0, 0, 0), (.16, -.06, 0, 0), (.42, .26, 0, 0), (.74, .22, 0, 0), (1, 0, 0, 0)], "up": [(0, 0, 0, 0), (.4, 0, -.018, 0), (.74, 0, -.015, 0), (1, 0, 0, 0)]})
bpy.ops.object.mode_set(mode="OBJECT"); f = HERE + "/in/moves.glb"; bpy.ops.export_scene.gltf(filepath=f, export_format="GLB", export_animation_mode="NLA_TRACKS", export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_anim_single_armature=True); print(os.path.getsize(f) // 1024, "KB")
