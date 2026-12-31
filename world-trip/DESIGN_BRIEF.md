# Design brief

## Round 14: the expedition globe (this is the look that counts; older sections are history)
A globe on the desk of an explorer: brass, deep teal, parchment, red pins.

| | |
|---|---|
| Colours | sea `#0F4A52` to `#186068`, sky teal to warm parchment at the horizon, land `#C9BE74` `#E4BC72` `#97A85C`, paper `#F8EBCB` with brown edges, brass `#D9A441`, red `#C8372D`, ink `#1B3439` |
| Brass | meridian ring with engraved degrees and a turned stand, both Blender models (`x_ring`, `x_stand`). The ring keeps its place before the camera, so the globe turns inside it; close to the ground it is an arch behind the horizon |
| Parchment | land, panels, signs, cards and the small map: stains, fibres, darker edges (`art/paint.py`, `land.ts`) |
| Red | only pins, hot spots, the destination panel and the main button |
| Routes | cream dots on the ground, and the great circle in the air to the place a route leads to |
| Night | comes from the side away from the sun, town lights as small dots. It never reaches the ground around the traveler, the spaces, signs or panels |
| Map lines | grid every 15 degrees, ripples along the coast, lines of bearing in the sky |

A diorama picture book (70%) with travel-poster panels (20%) on a toy globe (10%). Control before quantity.

| | |
|---|---|
| Colours | sea `#78B7C9`, deep sea `#477F98`, grass `#8BAE78`, terrain `#C9B58C`, sand `#E8D4A8`, stone `#A7A39A`, roof `#C97955`, wood `#8B6248`, building `#F0E4CC`, paper `#F7F3EA`, text `#28343A`, accent `#E5A34D` |
| Travelers | red `#C9604F`, teal `#4F9C98`, violet `#8674A6`, yellow `#E5A34D` |
| Pink | only for hot spots, the destination panel and the main button (`#C04F68`, dark enough for white text) |
| Type | Manrope and Noto Sans JP |
| Panels | paper, opaque. No glass, no blur, no bloom |
| Camera | field of view 35, 52 degrees down; lower for the line-up on arrival, steeper for the map |
| Motion | `cubic-bezier(.22,1,.36,1)`; full-screen pages between scenes, at the lengths in `src/pace.ts` |
| People | about 2.6 heads tall |
| Towns | one landmark each, at most four houses |
| Phone | 390 x 844, cards and choices in a sheet at the bottom |

One question at a time: the bubble asks it, the sheet holds the only answers that are allowed now.

## Round 13: why it looked wrong, and the answer
- **Colour:** dark navy sea, dusty cream and dull pink panels, almost black cards. Now a bright sea and grass, white paper with a blue line, pink, yellow.
- **Composition:** the title showed a toy globe in a cream studio, the board a different world. Now one blue poster sky everywhere, a larger globe, less panel on phones.
- **Type:** thin small labels, brown extruded title. Now one heavy round letter (Mochiy Pop One) for titles, buttons and signs.
- **Globe:** one tree repeated, flat colours, weak route. Now several models per kind in groves, painted ground, larger dots.
- **UI:** the same wooden frame with the same shadow on everything. Now paper cut by hand with uneven edges.
- **Was it the tool?** Mostly not. Perfectly smooth surfaces, one shape repeated, even light and one frame for all came from how the tools were used. The real limit is that shapes put together in code cannot be sculpted; Blender takes that part now.
- **Used:** Blender (models, skeleton, Cycles pictures), glTF with meshopt, own shaders (surface, sea, sky, roofs, rim light), painted textures, recorded instruments. **Not used:** Unity and Godot (not available in the build environment, a runtime of several MB, a full rewrite), Spine (paid licence, and flat figures would clash), outside model packs (mixed styles).

## Round 15: fewer words, a bright title
- Sentences became pictures and numbers on every page. The full sentence is kept for screen readers and behind the "?".
- **Title:** blue morning sky, large globe in the middle, four travelers side by side, two counters, one big button. The brass ring stays as the bridge; when the trip starts, sky and sea turn slowly to the teal of the board.
- The arrangement follows the brief of the owner. The original title was not seen while building; no picture, word or figure of it is used.
