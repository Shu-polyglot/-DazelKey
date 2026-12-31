"""Adds the people to src/art/sounds.bin + sounds.json: an announcer who speaks no language at all, a crowd that cheers, and applause.
The applause is made of recorded hand claps (VCSL, CC0), about forty pairs of hands. The voices are made here from nothing: a pulse like that of a voice
through the resonances of a mouth. No recording of a person is used. Run after sounds.py: python3 -I art/voice.py <folder with the clone vcsl> src/art"""
import json, re, subprocess, sys
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]; SR = 32000; R = np.random.default_rng(7)
V = {"a": (780, 1250, 2650), "e": (520, 1950, 2700), "i": (310, 2350, 3100), "o": (480, 880, 2550), "u": (340, 900, 2400), "y": (300, 2200, 3000), "w": (320, 720, 2300), "l": (380, 1150, 2700), "m": (270, 1050, 2300), "n": (270, 1550, 2500), "r": (420, 1250, 1750)}
LOCUS = {"b": (260, 800, 2300), "p": (300, 800, 2300), "d": (280, 1750, 2700), "t": (300, 1800, 2800), "g": (280, 2000, 2400), "k": (300, 1950, 2400)}
def res(x, f, bw):
    """a resonance whose frequency moves"""
    r = np.exp(-np.pi * bw / SR); a1 = 2 * r * np.cos(2 * np.pi * f / SR); a2 = -r * r; g = 1 - a1 - a2; y = np.empty_like(x); p = q = 0.0
    for i, (v, a, b) in enumerate(zip((x * g).tolist(), a1.tolist(), (np.full(len(x), a2) if np.isscalar(a2) else a2).tolist())): n = v + a * p + b * q; y[i] = n; q = p; p = n
    return y
def smooth(x, ms): k = np.hanning(int(SR * ms / 1000) | 1); k /= k.sum(); return np.convolve(np.pad(x, len(k) // 2, "edge"), k, "valid")
def say(syl, f0, size=1.0, breath=.05):
    """syl: [(sounds, seconds, pitch against f0 in half tones, loudness)]"""
    F, P, A, N, B = [[], [], []], [], [], [], []
    for s, sec, st, loud in syl:
        c, v = (s[0], s[1:]) if s[0] in "bpdtgkmnlwyrshf" and len(s) > 1 else ("", s); n = int(sec * SR)
        if c in LOCUS or c in "sf" and c:
            gap = int(SR * (.035 if c in "bdg" else .055)); hiss = int(SR * (.01 if c in "bdg" else .035 if c in "ptk" else .09)); L = LOCUS.get(c, LOCUS["d"])
            for k in range(3): F[k] += [np.full(gap + hiss, L[k], float)]
            P += [np.full(gap + hiss, st - 1.0)]; A += [np.zeros(gap + hiss)]; b = np.zeros(gap + hiss); b[gap:] = np.linspace(1, .3, hiss) * (.5 if c in "bdg" else .8); B += [b]; start = L
        elif c: m = int(SR * .06); start = V[c]; [F[k].append(np.full(m, start[k], float)) for k in range(3)]; P += [np.full(m, st - .5)]; A += [np.full(m, .55 * loud)]; B += [np.zeros(m)]
        else: start = V[v[0]]
        seq = [V[x] for x in v]; t = np.linspace(0, 1, n)
        for k in range(3): F[k] += [np.interp(t, [0, .16, .5, 1] if len(seq) > 1 else [0, .2, 1], [start[k], seq[0][k], (seq[0][k] + seq[-1][k]) / 2, seq[-1][k]] if len(seq) > 1 else [start[k], seq[0][k], seq[0][k]])]
        P += [st + 1.1 * np.sin(np.pi * np.minimum(1, t * 1.25)) - .9 * t ** 2]; A += [loud * np.interp(t, [0, .12, .6, 1], [.4, 1, .85, .3])]; B += [np.zeros(n)]
    f1, f2, f3 = [smooth(np.concatenate(x), 22) * size for x in F]; n = len(f1); tail = int(.09 * SR); amp = smooth(np.concatenate(A), 18); amp[-tail:] *= np.linspace(1, 0, tail); pit = smooth(np.concatenate(P), 45); burst = np.concatenate(B)
    T = np.arange(n) / SR; vib = .22 * np.sin(2 * np.pi * 5.3 * T + R.uniform(0, 6)) * np.minimum(1, T * 3); drift = smooth(R.normal(0, 1, n), 30) * 6; f = f0 * 2 ** ((pit + vib + drift * .12) / 12); ph = np.cumsum(f / SR); x = ph % 1
    g = np.where(x < .42, .5 - .5 * np.cos(np.pi * x / .42), np.where(x < .6, np.cos(np.pi / 2 * (x - .42) / .18), 0)); cyc = np.floor(ph).astype(int); g = g * (1 + R.normal(0, .045, cyc.max() + 2))[cyc]; src = np.diff(g, prepend=0) * 9
    w = R.normal(0, 1, n); src = (src + breath * w * (.4 + g)) * amp; y = src
    for k, (fr, bw) in enumerate([(f1, 85), (f2, 110), (f3, 160), (np.full(n, 3600.0 * size), 240), (np.full(n, 4700.0 * size), 320)]): y = res(y, fr, bw)
    bn = res(w * burst * .5, np.clip(f2 * 1.25, 900, 5200), 900); y = y / (np.abs(y).max() + 1e-9) + .32 * bn / (np.abs(bn).max() + 1e-9) * (burst.max() > 0); return y
def crowd(sec, many, up):
    out = np.zeros(int(SR * (sec + 1)))
    for _ in range(many):
        f = R.choice([R.uniform(130, 210), R.uniform(230, 380)]); L = R.uniform(.55, 1.0) * sec; v = R.choice(["yea", "wuu", "wou", "ea"]); y = say([(v, L, R.uniform(1, 4) if up else 0, 1)], f, 1.0 if f < 215 else 1.16, .16); at = int(R.exponential(.16) * SR); y = y[: len(out) - at]; out[at:at + len(y)] += y * R.uniform(.35, 1)
    e = np.interp(np.arange(len(out)) / SR, [0, .3, sec * .55, sec + .8], [.3, 1, .75, 0]); return smooth(out, .12) * e
def claps(sec, hands):
    L = [f for f in open(f"{SRC}/a.txt").read().splitlines() if re.search(r"Claps/.*\.wav$", f)]; C = []
    for f in L[:12]:
        raw = subprocess.run(["git", "-C", f"{SRC}/a", "show", "HEAD:" + f], capture_output=True).stdout; x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"], input=raw, capture_output=True).stdout, np.float32); at = int(np.argmax(np.abs(x) > np.abs(x).max() * .1)); C.append(x[at:at + int(.22 * SR)] / np.abs(x).max())
    out = np.zeros(int(SR * (sec + .5)))
    for _ in range(hands):
        c = C[R.integers(len(C))]; r = R.uniform(.78, 1.3); c = np.interp(np.arange(0, len(c) - 1, r), np.arange(len(c)), c); c = c * np.linspace(1, 0, len(c)); g = R.uniform(.25, 1); beat = 1 / R.uniform(3.6, 5.6); t = R.exponential(.25); end = sec * R.uniform(.7, 1.0)
        while t < end: i = int(max(0, t + R.normal(0, .012)) * SR); k = c[: len(out) - i]; out[i:i + len(k)] += k * g * R.uniform(.7, 1); t += beat * R.uniform(.93, 1.08)
    e = np.interp(np.arange(len(out)) / SR, [0, .35, sec * .6, sec + .5], [.45, 1, .85, 0]); return out * e
W = {  # the announcer: nonsense, only the melody of the voice says what is meant
    "v_intro": [("ba", .13, 2, .9), ("lu", .11, 1, .8), ("ta", .12, 3, .9), ("mi", .13, 5, .9), ("dou", .42, 8, 1)], "v_round": [("de", .12, 1, .9), ("la", .13, 3, .9), ("bou", .36, 6, 1)], "v_turn": [("mi", .12, 2, .85), ("ya", .30, 6, 1)], "v_hot": [("wa", .15, 3, 1), ("ba", .11, 2, .8), ("li", .12, 5, .9), ("ta", .12, 6, .9), ("woa", .5, 9, 1)],
    "v_mini": [("pi", .1, 3, .85), ("ko", .11, 1, .85), ("ta", .13, 4, .9), ("lei", .33, 7, 1)], "v_photo": [("sa", .12, 3, .9), ("mi", .13, 6, .9), ("lei", .38, 9, 1)], "v_good": [("ye", .13, 4, .9), ("lou", .36, 8, 1)], "v_bad": [("no", .16, 1, .9), ("wou", .42, -4, .8)],
    "v_last": [("ta", .11, 3, .9), ("ta", .11, 3, .9), ("ri", .13, 5, .9), ("ba", .12, 6, .95), ("dou", .4, 9, 1)], "v_win": [("ba", .11, 2, .9), ("ra", .1, 3, .85), ("ba", .11, 4, .9), ("ra", .1, 5, .85), ("bo", .2, 9, 1), ("ya", .55, 12, 1)]}
S = {k: say(v, 178, 1.1) for k, v in W.items()}; S["cheer"] = crowd(2.3, 26, True); S["claps"] = claps(3.4, 42)
idx = json.load(open(f"{OUT}/sounds.json")); blob = bytearray(open(f"{OUT}/sounds.bin", "rb").read()); old = [idx["hits"].pop(k) for k in S if k in idx["hits"]]
if old: blob = blob[: min(a for a, _ in old)]
for k, x in S.items():
    x = x / np.abs(x).max() * .85; p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-b:a", "56k", "-f", "mp3", "pipe:1"], input=x.astype(np.float32).tobytes(), capture_output=True).stdout; idx["hits"][k] = [len(blob), len(p)]; blob.extend(p); print(k, round(len(x) / SR, 2), "s", len(p))
open(f"{OUT}/sounds.bin", "wb").write(blob); json.dump(idx, open(f"{OUT}/sounds.json", "w"), separators=(",", ":")); print(len(blob) // 1024, "KB")
