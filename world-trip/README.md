# HOT SPOT HUNT

A 3D world-map board game for 1 to 4 people on one device; the computer plays the empty seats. Collect a stamp from Paris, Cairo, Tokyo, Sydney, Rio and New York City in any order, then be first back at START.

- Play movement cards (1, 2, 3) to walk an exact distance, or roll the die and keep your cards
- Pick the road at every fork; all places can be reached more than one way
- Bus, train, ferry, balloon and plane, paid with coins
- Souvenir photos pay coins every turn, every third one is a free ride, and hot spots give a photo for nothing
- Events with choices at the stops
- 50 mini-games, one after every round ([list](MINIGAMES.md)), and coins for the standings after every round and at the end
- Special spaces: uncertain (Double or Nothing, Golden Chest, Mystery Box) and harsh (Pickpocket, Switcheroo, Stamp Freeze, Time Bomb), with odds, limits and bad luck protection shown on screen
- Steal, block and one revenge, live standings, race to the hot spots, reactions, rematch
- The real world on the board: named seas, deserts, ranges and forests, 11 regions with their climate, a month that moves on every round, and regional events that fit both
- A light role-playing layer: locals to talk to, a main story and regional quests, items, friendship, levels with gear to wear. Levels never add speed
- Japanese and English, names, build-your-own 3D avatars (build, face, hair, eyes, brows, mouth, clothes, gear), passport, discovery of the day, records

Live: https://gurutto-world.vercel.app

## Code

- Three.js + TypeScript + Vite. All models are built in code; there are no third-party art assets.
- `DESIGN_BRIEF.md` the design direction and rules for colour, type, spacing and motion
- `src/core` rules only (no rendering), seeded and testable: `world.ts` the map, roads and rides, `events.ts` the events, `game.ts` the turn, `ai.ts` the computer player
- `src/session` who sends moves. `local.ts` runs people and CPU on one device; an online version can implement the same interface
- `src/core/mini.ts` the 50 mini-games as data, `src/mini` the 21 engines and the question banks; `src/core/special.ts` special spaces, limits, pity
- `src/i18n.ts`, `src/ja.ts` English text is the key; `tests/i18n.test.ts` fails when a Japanese text is missing
- `src/avatar.ts` the parts of an avatar as data, `src/view/figure.ts` builds the figure (6.8 heads tall), `src/view/tokens.ts` moves it, `src/ui/avatar.ts` the editor
- `src/core/regions.ts` regions, areas, items and regional events, `src/core/rpg.ts` quests, locals, levels; `src/ui/rpg.ts` the journal
- `src/view/names.ts` the names printed on the map
- `src/view/surface.ts` land and sea shaders, baked contact shade
- `src/store.ts` everything kept in localStorage; nothing is sent anywhere
- `mini-test.html` test page for the mini-games (`npm run dev`, not part of the build)
- `src/director.ts` turns game events into scenes: camera, travelers, messages
- `src/view` land, board, landmarks, vehicles, travelers, die, camera
- `src/pace.ts` how long each message and move takes
- `src/ui` title, HUD, help, tutorial, panels, mini-game window, results

To add a place: one entry in `PLACES`, its roads in `ROADS`, a story in `events.ts` and a model in `landmarks.ts`.

```bash
npm ci
npm run dev
npm test
npm run build
```

Font: Grandstander (SIL Open Font License). Land shapes: world-atlas / Natural Earth.

## Look, pace and signals (current)

- **Pace:** every scene change is one full-screen curtain (`src/ui/curtain.ts`). All durations live in `src/pace.ts`; `tests/pace.test.ts` guards the minimums. Own results wait for Next.
- **Signals:** `src/core/signal.ts` is a discovery layer for people only. It gives no coins, steps or chances and the rules in `core/game.ts` do not know it. Cyan (`#00e5ff`) is used for signals only. Saved as `hotspothunt.signal.N`.
- **Lens:** `src/view/lens.ts` draws the scene once with depth, then adds bloom, depth of field, light shafts, mist, a filmic curve, teal shadows, amber lights, vignette, grain and letterbox. Slow devices lose resolution first, then blur and shafts.
- **Forest:** `src/view/grove.ts` is the title scene. One still picture of it lies behind all curtains. Leaves, ferns, bark and fog are painted on canvases at start (`src/view/foliage.ts`); there are no image files.
- **World:** back light from the upper right, low mist, ancient trees, ruins, grass (`src/view/land.ts`), painted sky (`src/view/sky.ts`). Whatever stands between the camera and the traveler fades (`src/view/bend.ts`).
- **Sound:** wind, slow chords and birds, made with WebAudio. It starts after the first tap and follows the sound switch.
