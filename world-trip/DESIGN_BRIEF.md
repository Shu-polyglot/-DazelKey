# HOT SPOT HUNT design brief

A board game about crossing a big toy world. Collect six festival stamps, then race home to START.
It pays homage to party board games about world travel in its mechanics only. Names, characters, models, icons, text and sound are original.

## Three directions

| | A Refined | B Expressive | C Experimental |
|---|---|---|---|
| Idea | Travel-magazine calm: off-white, one accent, thin type | Festival: saturated color, chunky type, toy world | The world is the interface: free camera, controls placed in 3D |
| Good on a phone | Very readable, little to learn, fast to scan | Turns, choices and rewards are felt at once; color can carry meaning | Memorable, strong sense of place |
| Bad on a phone | Feels like an app, not a game; rewards fall flat | Everything can shout at once | Text gets hidden behind objects, small targets, easy to get lost |

**Choice: B's color and toy world, held in check by A's rules, plus one idea from C.**
- From B: the 3D world, the characters, the color code and the reward moments.
- From A: one white dock for every decision, one main button at a time, a fixed type scale, a fixed spacing step, no decoration behind text.
- From C: the camera takes the active player's place. It only moves the picture. Every choice also exists as a plain button in the dock.

## Visual hierarchy
1. **Whose turn**: the active player's color fills their chip, the dock header and the ring under their feet.
2. **What now**: the dock holds only the choices that are legal now. The main action is the one coral button.
3. **What it costs or gives**: chips with an icon and a number, drawn from the same data as the rules.
4. **Where I am in the race**: six stamps under the player chips.
5. The world itself. Text never sits behind it.

## Spacing
Step of 4 px: 4, 8, 12, 16, 24. Dock padding 12, gaps 8. Tap targets are at least 48 px high (44 px for tools). The 3D view is centred in the space the dock leaves free, whatever its height.

## Type (Grandstander)
| Use | Size / weight |
|---|---|
| Result, card number | 28-64 / 900 |
| Title in the dock | 20 / 900 |
| Button | 17 / 800 |
| Text, chips | 14-15 / 700 |
| Smallest label | 12 / 800 |

## Color code
Ink `#1f2d47` on parchment `#fffaeb` for all text. Gold is only for rewards and important events, green for success, red for danger, grey for side notes. A color always means the same thing.
- **Travelers:** Rosa coral, Finn teal, Nia violet, Otto yellow.
- **Spaces and events:** bonus gold, chance violet, market green, rest blue, festival coral, city orange, START pink, hot spot red and gold.
- **Transport:** bus orange, train blue, ferry teal, balloon magenta, plane red. The same color is used for the button, the line on the map and the vehicle.
- **Roads at a fork:** six arrow colors. The arrow on the map, the road and the button match, and the arrow points the same way, so color is never the only clue.

## Motion
- Something moves only to show what changed: whose turn, where to, what was won.
- Turn change 0.7 s, hop 0.35 s, panels 0.2 s, rides 1.6-3.2 s. Ease out, no overshoot on the camera.
- The camera never spins round: it turns at most 30 degrees toward the way ahead, so north stays up and tiles stay readable.
- ×2 speeds everything up. "Reduce motion" turns off interface animation.

## How the systems hang together
- **Cards 1-3** give exact control; two new ones arrive each turn. **The die** (1-6) is a gamble that saves your cards.
- **Coins** pay for rides and photos. They come from bonus spaces, events, hot spots and your album.
- **Photos** cost 3 coins, pay 1 coin every turn (up to 3), and every third photo is worth a free ride.
- **Hot spots** give 5 coins and a free photo to whoever stops there first, then move on. A reason to leave the shortest road.
- **Rides** trade coins for distance. Bus, train and ferry leave a move; the balloon is cheap and gives a free photo, but the wind picks the place; the plane is dear and ends the turn.
- **Forks** let you stop early at a place for its photo and event, so a big number is never wasted.

## Adventure look and pace (current)
An original storybook adventure: bright color, two-step toon light, a thin dark line around every person, landmarks that tower over their town.
- **People** are chibi: 2.4 heads tall, round, with simple faces. `HEAD` and the part scales in `src/view/figure.ts` set this for everybody.
- **World:** every place is a town with a plaza, houses, shops, stalls or a harbour (`plan.ts`, `towns.ts`). The 231 spaces are small stepping stones on streets and bridges. Names hang on wooden signs.
- **One frame** for all panels and buttons: parchment, ink border, thin inner line (`src/rpg.css`). Headings use a serif face, text the rounded one.
- **Three layers.** Core, always there: round, place, menu, and the four travelers with their coins. Phase: the dock at the bottom, whose buttons are always its last row. World: the veil with one short message.
- **One message per phase.** Everything that happened in an action is told on one result panel with the balance before and after. Own important results wait for a tap; the others go on by themselves.
- **Times** are in `src/pace.ts` and nowhere else.

## Look, pace and signals (current)

- **Pace:** every scene change is one full-screen curtain (`src/ui/curtain.ts`). All durations live in `src/pace.ts`; `tests/pace.test.ts` guards the minimums. Own results wait for Next.
- **Signals:** `src/core/signal.ts` is a discovery layer for people only. It gives no coins, steps or chances and the rules in `core/game.ts` do not know it. Cyan (`#00e5ff`) is used for signals only. Saved as `hotspothunt.signal.N`.
- **Lens:** `src/view/lens.ts` draws the scene once with depth, then adds bloom, depth of field, light shafts, mist, a filmic curve, teal shadows, amber lights, vignette, grain and letterbox. Slow devices lose resolution first, then blur and shafts.
- **Forest:** `src/view/grove.ts` is the title scene. One still picture of it lies behind all curtains. Leaves, ferns, bark and fog are painted on canvases at start (`src/view/foliage.ts`); there are no image files.
- **World:** back light from the upper right, low mist, ancient trees, ruins, grass (`src/view/land.ts`), painted sky (`src/view/sky.ts`). Whatever stands between the camera and the traveler fades (`src/view/bend.ts`).
- **Sound:** wind, slow chords and birds, made with WebAudio. It starts after the first tap and follows the sound switch.
