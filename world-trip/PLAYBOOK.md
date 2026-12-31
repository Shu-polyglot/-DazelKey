# Playbook: one round

1. Open ELEMENTS.md. Take the **one** element with the lowest mark that needs no approval (equal marks: the one that more players feel). Improve only that one, with at most three changes. Rows marked "Differs" or "Own values" in the audit come next when all marks are 8 or more.
2. Never change without a request: the rules (`src/core`), page timings (`src/pace.ts`), Japanese and English, no photo upload, original art only, odds shown.
3. Build with what exists: models and icons as pictures `src/view/props.ts` with `prop(name)`; pictures and cards `src/view/studio.ts`; winner show `src/view/show.ts`; mini-game types `src/mini/engines.ts`; sound `src/audio.ts`; styles at the end of `src/craft.css`. No emoji, no flat panels.
4. Check: `npm test`, `npm run build`, `python3 -m http.server 4302 -d dist`, then `node tools/selfplay.cjs a m 1 1 end 95 http://localhost:4302 fast` (needs Playwright). Look at phone 390x844 and PC pictures of what changed.
5. Limits: board on a phone about 100 draw calls and 120k triangles; controls at most 35% of the screen while choosing a card.
6. One commit, one release. Compare the served files with the build. Update the marks with one line of evidence each.

**Traps:** the CSS minifier drops `border-image:none`, write `border-image-source:none`. Class names `p3`, `flip` and `big` are taken. The mini-game speed-up in tests must not switch drawing off when pictures are wanted.

## Making the pictures and models (only when they change)
Needs Python 3.13 with `bpy` 5, `numpy`, `pillow`, `scipy`, plus `gltfpack` and `ffmpeg`. Raw files go to `art/in` (not in git), finished ones to `src/art`.
1. `node --experimental-strip-types art/export.ts`, then `python -I art/models.py`: toys and houses are bevelled, bent a little and get baked shade; trees, rocks, mountains and clouds are built there.
2. `gltfpack -i art/in/world.glb -o src/art/world.glb -kn -km -kv -cc -vp 13 -vn 8 -vc 8 -vtf -si 0.78`
3. `python -I art/moves.py`, then `gltfpack -i art/in/moves.glb -o src/art/moves.glb -kn -cc -af 30`: skeleton and movements.
4. `python -I art/paint.py`: brush, wood, stone and the cut paper of the panels. `python -I art/scenes.py page:day cat:quiz photo:france clouds:` renders pictures with Cycles.
5. `python -I art/sounds.py`: packs the recordings.
6. `python3 -I art/voice.py <folder with the VCSL clone as a, its file list a.txt> src/art` after sounds.py: announcer, cheer and applause.

## Words on the screen
Titles, countries, names, numbers and buttons of one or two words. Everything else is a picture: `pict("full sentence", "#coin", ">", "@camera", "+5")` in `src/ui/pict.ts`; the sentence stays for screen readers.

## Before moving code to another language
Measure the share of a frame first. Table and limits: ELEMENTS.md, last section.
