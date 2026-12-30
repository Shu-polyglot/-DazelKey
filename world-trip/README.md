# HOT SPOT HUNT

A 3D world-map board game for 1 to 4 people on one device; the computer plays the empty seats. Collect a stamp from Paris, Cairo, Tokyo, Sydney, Rio and New York City in any order, then be first back at START.

- Play movement cards (1, 2, 3) to walk an exact distance, or roll the die and keep your cards
- Pick the road at every fork; all places can be reached more than one way
- Bus, train, ferry, balloon and plane, paid with coins
- Souvenir photos pay coins every turn, every third one is a free ride, and hot spots give a photo for nothing
- Events with choices at the stops

Live: https://gurutto-world.vercel.app

## Code

- Three.js + TypeScript + Vite. All models are built in code; there are no third-party art assets.
- `DESIGN_BRIEF.md` the design direction and rules for colour, type, spacing and motion
- `src/core` rules only (no rendering), seeded and testable: `world.ts` the map, roads and rides, `events.ts` the events, `game.ts` the turn, `ai.ts` the computer player
- `src/session` who sends moves. `local.ts` runs people and CPU on one device; an online version can implement the same interface
- `src/director.ts` turns game events into scenes: camera, travelers, messages
- `src/view` land, board, landmarks, vehicles, travelers, die, camera
- `src/ui` title, HUD, album

To add a place: one entry in `PLACES`, its roads in `ROADS`, a story in `events.ts` and a model in `landmarks.ts`.

```bash
npm ci
npm run dev
npm test
npm run build
```

Font: Grandstander (SIL Open Font License). Land shapes: world-atlas / Natural Earth.
