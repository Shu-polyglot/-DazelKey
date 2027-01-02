# HOT SPOT HUNT

A world-trip party board game on a globe, for 2 to 4 travelers on one device: one person plays against one computer traveler; two to four people may add computer travelers up to four in all. Take the most souvenir photos in 10 rounds.

- Everybody starts in Japan with 10 coins and five cards: 1, 1, 2, 2, 3, face down
- Each round opens with a mini-game (PLATFORM SURVIVAL, 3 minutes; more can be added in `src/core/mini.ts` and `src/mini/index.ts`): 10, 5, 3, 1 coins, and the places are the order of play
- Turn over one card and walk; choose the road at every fork. Only the space at the end counts. The hand is filled up to five afterwards
- Three hot spots at a time: the country itself glows, under a pillar of light; out of 12 countries, for shopping, sightseeing or taste. A photo costs 10 coins; when all three are taken, three new ones open
- Vehicle cards, face up: train 4-6 (5 coins), balloon 3-8 by lot (5), taxi 1-3 of your choice (10), helicopter 8 (10), plane to any airport (10), golden ticket (ultra rare) to a hot spot (20)
- Airports (Finland, US West Coast, Hong Kong) and seaports (Panama, New Zealand, South Africa): 5 coins for a jump
- 176 spaces: ordinary (nothing happens; also every country that is no hot spot), shop, odd job, surprise, 1 against 3, airport, seaport, country, start
- Most photos win, then most coins. If the lead is shared after round 10, up to 10 extra rounds follow; the first photo there ends the game and counts as two
- Japanese and English, names, 191 characters (298 figures: every humanoid as a man and as a woman): humanoids with a skin color and an outfit color of their own, creatures with one body color and no clothes, photo album, automatic saving

Live: https://hot-spot-hunt.vercel.app

## Code

- Three.js + TypeScript + Vite. All models and flags are built in code; there are no third-party art assets. Fonts and map data: `ASSET_CREDITS.md`
- `DESIGN_BRIEF.md` colour, type, camera, motion
- `src/core` rules only, seeded and testable: `world.ts` places and souvenirs, `board.ts` spaces and roads, `game.ts` the rules, `vehicles.ts`, `surprise.ts`, `jobs.ts`, `mini.ts`, `ai.ts` the computer player (it does not look at face-down numbers)
- `src/session/local.ts` runs people and computer on one device
- `src/director.ts` turns game events into scenes; `src/pace.ts` how long each one takes; `src/ui/curtain.ts` the full-screen pages
- `src/view` globe, land, board, towns, people, camera
- `src/ui` title, HUD, cards, help, tutorial, mini-game window, results; `src/poster.css` the final look
- `src/platform` PLATFORM SURVIVAL: `rules.ts` all numbers, `sim.ts` the match without pictures (made to run on a server unchanged), `bots.ts` computer travelers, `island.ts`, `hero.ts`, `play.ts` the picture, camera and display
- `src/ja.ts` Japanese; English text is the key, and `tests/i18n.test.ts` fails when one is missing
- `src/store.ts` everything kept in localStorage. Only an online room sends something: name, character and the moves of a match, to the server below; nothing is stored there
- "Play together": rooms for 2-4 people on phones and computers, joined with a code of four letters or a link (`/?room=CODE`). `src/platform/room.ts` is the room, `wire.ts` the messages, `net.ts` the line of a device, `drive.ts` the prediction on the screen. `server/` puts the same room on Cloudflare (Worker `hot-spot-island`, one Durable Object for each room); the server alone decides about time, tiles, falls and places
- Try it on your own computer: `npx wrangler dev -c server/wrangler.jsonc --port 8787`, then open the game with `?island=ws://localhost:8787`. After a change in `src/platform` or `src/characters.ts` the server has to be deployed again

```bash
npm ci
npm run dev
npm test
npm run build
```
