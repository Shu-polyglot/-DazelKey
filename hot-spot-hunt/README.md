# Hot Spot Hunt (React globe)

A toy globe as a board game: an original world-trip party game, first milestone.
This version is the visual foundation only. There are no rules, dice, minigames or multiplayer yet.

```bash
npm install
npm run dev
npm test
npm run build
```

Drag to turn, wheel or pinch to zoom, arrow keys and `+` / `-` also work. Tap a hot spot or a traveller to fly there.

## What is where

- `src/board/data.js` the board as plain data: hot spots, junctions, roads, kinds of space, travellers. Start here to change the map
- `src/board/layout.js` turns that data into positions along great circles
- `src/board` roads, spaces, hot spots and their landmarks
- `src/pieces` the four luggage travellers
- `src/world` earth mesh and shader, ground types, trees and mountains, clouds. `surface.js` answers "how high is the ground here?" for everything placed on the globe
- `src/scene` camera, controls, light, stand. `view.js` holds the angle and zoom, and `focusOn()` flies to a place
- `src/state/useStore.js` what is selected, and whether the globe turns by itself
- `src/ui` title, buttons, names
- `scripts/bake-earth.mjs` makes `public/earth/*` from map data. Run `npm run bake:earth` after changing `biomes.js` or `relief.js`

## Credits

All models, icons and textures are made in code. Coastlines: Natural Earth (public domain) through `world-atlas`.
Fonts: Titan One and Nunito (SIL Open Font License).
