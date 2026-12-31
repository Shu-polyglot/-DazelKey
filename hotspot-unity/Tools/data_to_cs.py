#!/usr/bin/env python3
"""Turns the fixed data that hotspot-unreal/Tools/export.mjs (branch `unreal`) reads out of the live game into C#.
usage: python3 data_to_cs.py Data.gen.cpp > ../Assets/Scripts/Core/Data.cs"""
import re, sys
src = open(sys.argv[1], encoding="utf-8").read()
SHAPE = {  # P = Pair, a string = the class of a row, [x] = a list of x, None = as it is
    "Place": ["Place", None, "P", None, None, None, None], "Road": ["Road", None, None], "VehicleDef": ["VehicleDef", None, "P", "P", None, ["int"], None, None, None, None], "JobDef": ["JobDef", None, "P", "P", None], "SurpriseDef": ["SurpriseDef", None, "P", "P", None],
    "MiniDef": ["MiniDef", None, "P", None, None, None, "P", None, None, None, None, None], "Truth": ["Truth", None, "P"], "Who": ["Who", "P", "P"], "Height": ["Height", "P", None], "Guess": ["Guess", "P", None, None, None, "P"], "Swatch": ["Swatch", None, "P"], "FlagDef": ["FlagDef", "P", None, ["string"]], "Shape": ["Shape", None, "P", "LINES"], "Pair": "P",
}
TOK = re.compile(r'\s*("(?:[^"\\]|\\.)*"|\'.\'|[{}]|,|[^\s{},]+)')
def parse(s, i):
    toks = [];
    while True:
        m = TOK.match(s, i); i = m.end(); t = m.group(1)
        if t == "}": return toks, i
        if t == "{": v, i = parse(s, i); toks.append(v)
        elif t != ",": toks.append(t)
def emit(v, sh):
    if sh is None: return v.replace("::", ".")
    if sh == "P": return f"new Text({v[0]}, {v[1]})"
    if sh == "LINES": return "new[] { " + ", ".join("new[] { " + ", ".join(f"new P2({p[0]}, {p[1]})" for p in l) + " }" for l in v) + " }"
    if isinstance(sh[0], str) and len(sh) == 1: return f"new {sh[0]}[] {{ " + ", ".join(v) + " }"
    return f"new {sh[0]}(" + ", ".join(emit(a, b) for a, b in zip(v, sh[1:])) + ")"
out = ["// Written by Tools/data_to_cs.py from the data of the live game. Do not edit.", "namespace HotSpot.Core", "{", "public static class Data", "{"]
for m in re.finditer(r'^const (?:std::vector<(.+?)> (\w+)|(\w+) (\w+)((?:\[\w+\])+)) = \{', src, re.M):
    rows, _ = parse(src, m.end()); kind, name, dims = m.group(1) or m.group(3), m.group(2) or m.group(4), m.group(5) or ""
    if kind == "const char*": t, body = "string[]", rows
    elif kind.startswith("std::vector"): t, body = "string[][]", ["new[] { " + ", ".join(r) + " }" for r in rows]
    elif kind == "double": t, body = "double[][]", ["new[] { " + ", ".join(r) + " }" for r in rows]
    elif dims.count("[") == 2: t, body = "Text[][]", ["new[] { " + ", ".join(emit(c, "P") for c in r) + " }" for r in rows]
    else: t, body = ("Text" if kind == "Pair" else kind) + "[]", [emit(r, SHAPE[kind]) for r in rows]
    out.append(f"\tpublic static readonly {t} {name} =\n\t{{\n\t\t" + ",\n\t\t".join(body) + "\n\t};")
print("\n".join(out + ["}", "}"]))
