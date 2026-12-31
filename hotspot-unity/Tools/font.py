#!/usr/bin/env python3
"""Cuts M PLUS Rounded 1c ExtraBold (SIL Open Font License) down to the characters the game shows. usage: font.py MPLUSRounded1c-ExtraBold.ttf"""
import glob, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); chars = {chr(c) for r in ((0x20, 0x7F), (0xA1, 0x100), (0x3041, 0x3097), (0x3099, 0x3100)) for c in range(*r)}
for f in glob.glob(HERE + "/Assets/Scripts/**/*.cs", recursive=True): chars |= {c for c in open(f, encoding="utf-8").read() if c > "\x7f"}
font = TTFont(sys.argv[1]); have = set(font.getBestCmap()); missing = sorted(c for c in chars if ord(c) not in have and ord(c) > 0xFF); o = subset.Options(); o.layout_features = []; o.hinting = False; o.name_IDs = ["*"]; s = subset.Subsetter(o); s.populate(text="".join(chars)); s.subset(font); out = HERE + "/Assets/Resources/Font.ttf"; font.save(out)
print(len(font.getBestCmap()), "characters", os.path.getsize(out), "bytes; not in the font:", "".join(missing))
