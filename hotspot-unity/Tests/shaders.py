#!/usr/bin/env python3
"""Compiles the shaders with glslang against a small stand-in for UnityCG.cginc: finds mistakes in the code, says nothing about the look. usage: shaders.py"""
import glob, os, re, subprocess, sys, tempfile
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); bad = 0
CG = """#define fixed4 float4
#define sampler2D S2D
struct S2D { Texture2D t; SamplerState s; };
float4 tex2D(S2D x, float2 u) { return float4(u, 0, 1); }
float4x4 unity_ObjectToWorld, unity_MatrixVP; float3 _WorldSpaceCameraPos;
float4 UnityObjectToClipPos(float4 p) { return mul(unity_MatrixVP, mul(unity_ObjectToWorld, p)); }
float3 UnityObjectToWorldNormal(float3 n) { return normalize(mul((float3x3)unity_ObjectToWorld, n)); }
float4 ComputeScreenPos(float4 p) { return p; }
"""
for f in sorted(glob.glob("Assets/Resources/Shaders/*.shader")):
    t = open(f).read(); assert t.count("{") == t.count("}"), f
    code = CG + re.sub(r"#(pragma|include).*", "", re.search(r"CGPROGRAM(.*?)ENDCG", t, re.S).group(1)); code = re.sub(r"sampler2D (\w+);", r"static S2D \1;", code)
    for stage, entry in (("vert", "vert"), ("frag", "frag")):
        with tempfile.NamedTemporaryFile("w", suffix="." + stage) as h:
            h.write(code); h.flush(); r = subprocess.run(["glslangValidator", "-D", "-V", "-S", stage, "-e", entry, "-o", os.devnull, "--auto-map-bindings", "--auto-map-locations", h.name], capture_output=True, text=True)
            if r.returncode: bad = 1; print(f, stage, r.stdout[:900])
            else: print("ok", os.path.basename(f), stage)
sys.exit(bad)
