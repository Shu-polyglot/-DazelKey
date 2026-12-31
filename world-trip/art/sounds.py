"""Packs real recordings (CC0: Versilian Community Sample Library, VSCO 2 Community Edition) into src/art/sounds.bin + sounds.json.
Run: python3 -I art/sounds.py <folder with the clones vcsl and vsco> . Every note is checked for its real pitch, trimmed, made mono, faded and encoded."""
import json, os, re, subprocess, sys, tempfile
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
def pick(lib, pat): return [f for f in open(f"{SRC}/{lib}.txt").read().splitlines() if re.search(pat, f)]
V, W = "a", "b"
# name, library, pattern, notes wanted (sounding MIDI range), seconds, spacing
SETS = [("piano", V, r"Steinway B/.*vl3_rr1", (46, 98), 2.6, 4), ("marimba", V, r"Marimba/.*_med_", (40, 100), 1.3, 4), ("guitar", V, r"Folk Harp/.*_v3_", (46, 90), 2.2, 4),
        ("strings", W, r"Violin Section/susVib/.*_v1|Viola Section/susvib/.*_v1", (52, 88), 3.2, 4), ("flute", W, r"Flute/susvib/.*_v1_1", (58, 98), 2.4, 4), ("bass", W, r"Solo Contrabass/Pizz/.*_v1_rr1", (28, 56), 1.7, 4), ("celesta", V, r"Glockenspiel/glock_medium", (70, 112), 2.0, 3)]
HITS = [("shaker0", V, r"Mid_ShakerHighFaster_Down_rr1", .3), ("shaker1", V, r"Mid_ShakerHighFaster_Up_rr1", .3), ("bongo", V, r"BongoH_Hit1_v2_rr1", .4), ("tom", V, r"BongoL_Hit1_v2_rr1", .5), ("kick", V, r"BDrumNew_hit_v2_rr1", 1.0), ("wood", V, r"wood_click_f_rr1", .3), ("clap", V, r"Claps/Clap_rr1", .4), ("cymbal", V, r"susCymb1_hit_mp1", 2.4), ("swell", V, r"susCymb1_cresc_2s", 2.8), ("tamb", V, r"Tamb2_Hit_v1_rr1", .5), ("roll", V, r"Mid_Shaker_Roll_Fast_rr1", 1.0), ("belltree", V, r"bell_tree_scrape1", 2.4)]
SR = 32000; NOTE = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
def read(lib, f):
    raw = subprocess.run(["git", "-C", f"{SRC}/{lib}", "show", "HEAD:" + f], capture_output=True).stdout
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"], input=raw, capture_output=True); return np.frombuffer(p.stdout, np.float32).copy()
def trim(x, sec, soft):
    e = np.abs(x); at = int(np.argmax(e > e.max() * (.04 if soft else .02))); x = x[max(0, at - 40):][: int(SR * sec)].copy(); n = min(len(x), int(SR * min(.35, sec * .3))); x[-n:] *= np.linspace(1, 0, n) ** 1.5; return x
def pitch(x, guess):  # autocorrelation near each octave of the name in the file
    s = x[int(.08 * SR): int(.08 * SR) + 16384]; s = s * np.hanning(len(s)); S = np.abs(np.fft.rfft(s, 1 << 18)); hz = np.arange(len(S)) * SR / (1 << 18); best = (0, guess)
    for o in (0, 12, 24):
        for c in np.arange(-.7, .71, .02):
            f = 440 * 2 ** ((guess + o + c - 69) / 12); v = sum(S[int(round(f * h / SR * (1 << 18)))] / h ** .3 for h in range(1, 5) if f * h < SR / 2.2); odd = S[int(round(f / 2 / SR * (1 << 18)))]; v -= odd * .8
            if v > best[0]: best = (v, guess + o + c)
    return best[1]
blob = bytearray(); index = {}
def store(name, x):
    x = x / np.abs(x).max() * .85; p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-b:a", "56k", "-f", "mp3", "pipe:1"], input=x.astype(np.float32).tobytes(), capture_output=True).stdout; r = [len(blob), len(p)]; blob.extend(p); return r
for name, lib, pat, (lo, hi), sec, gap in SETS:
    L = []
    for f in pick(lib, pat):
        m = re.search(r"_([A-G]#?)(\d)_", f); L.append((NOTE[m[1]] + 12 * (int(m[2]) + 1), f))
    L.sort(); last = -99; index[name] = []
    for g, f in L:
        if g - last < gap - 1 and name != "celesta": continue
        if name == "guitar" and g < 36: continue  # the lowest harp strings are too soft to measure
        x = read(lib, f); m = pitch(x, g)
        if m < lo or m > hi: continue
        last = g; index[name].append([round(float(m), 2), *store(name, trim(x, sec, name in ("strings", "flute")))])
    print(name, [(q[0]) for q in index[name]])
index["hits"] = {}
for n, lib, pat, sec in HITS:
    f = pick(lib, pat); print(n, f[:1]); index["hits"][n] = store(n, trim(read(lib, f[0]), sec, n == "swell"))
open(f"{OUT}/sounds.bin", "wb").write(blob); json.dump(index, open(f"{OUT}/sounds.json", "w"), separators=(",", ":")); print(len(blob) // 1024, "KB")
