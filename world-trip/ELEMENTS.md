# Element checklist

Each part of the game has a mark out of 10 with one line of evidence. Every round starts with the lowest mark. Marks are our own judgement; "measured" is written where a number exists.

| # | Element | R11 | R12 | R13 | R14 | R15 | Evidence (latest) | Next ideas |
|---|---|---|---|---|---|---|---|---|
| 1 | Design (3D, colour, type) | 6 | 8 → 6 | 8 | 8 | 8 | Bright title with a large globe and the four travelers side by side; icons and numbers instead of sentences. Bodies of the travelers are still made in code. | Sculpt the travelers in Blender; more hand-made variation in landmarks; drawings by a person |
| 2 | Direction (pages, camera, feedback) | 7 | 8 | 8 | 8 | 8 | Each page now has one picture line. Announcer, applause and music start with the page, the flash and the winner (checked in the log). Page timings unchanged. | Slow-motion last step to a hot spot; different arrival shot per category |
| 3 | Mini-games (clear, fun, varied) | 5 | 7 | 7 | 7 | 7 | Rule card = moving demo, a few words, prizes. Three clock games still feel alike. | Give the clock games different actions; more depth in the luck games; a "new record" moment |
| 4 | Sound | 4 | 7 | 8 | 8 | 8 | Own pieces: 11 s opening, brighter board tune, 6 s hot spot call, faster last three rounds, winner tune; voice without a language, recorded claps. Checked by log and signal, not by ear. | Listening test with people; separate volume for music; a short motif per region |
| 5 | Rules and setup | 8 | 8 | 8 | 8 | 8 | Audit below: every confirmed rule is in the game and has a test. | Balance log over many games; optional short game of 5 rounds |
| 6 | Reasons to return | 5 | 6 | 6 | 6 | 6 | No change this round. Still little to unlock. | Souvenir shelf at home; clothes for passport pages; rival record per opponent |
| 7 | First minutes (loading, first understanding, tutorial) | 4 | 7 | 7 | 7 | 8 | The tutorial is five pictures, help is icons and numbers. Not tested with new players. | Guided first turn; explain spaces only when first met; test with new players |
| 8 | Performance (start, drawing, phone) | 6 | 6 | 6 | 6 | 6 | Real phone still unmeasured. Measured on this machine, card choice: moving things 0.33 ms, Three.js and driver calls 1.31 ms a frame. | Measure on a real phone; bake pictures at build time; split the program file |
| 9 | Online play | 1 | 1 | 1 | 1 | 1 | Does not exist. The game is built for one shared screen. | Wait for approval. Cheapest first step: rooms by link, turn by turn. Needs a server and running costs |

**Is online play needed?** Not yet. Sharing one screen fits the game, and marks 3, 6 and 8 give more for less work. It becomes worth it once people ask to play apart. The rules are a pure seeded core, so an action log could be sent between devices.

**Next round, first in line:** 8 Performance (6), with the plan at the end of this page. Then 6 Reasons to return (6): the lasting photo collection.

## Six habits of games that spread, applied here (never at the cost of the rules)

| Habit | State after R12 | Next |
|---|---|---|
| One-sentence loop | Done: "Flip a card, travel the world, collect photos!" on the loading screen and the title | Repeat it in the first turn |
| Playbook that is reused | Done: PLAYBOOK.md | Keep it short, correct it each round |
| Rewards you can see | Partly: winner show, counted coins | A bigger moment for each photo and each change of rank |
| Rarity and collection | Partly: album and passport | **First in line:** a lasting photo shelf by country and category, with grades for the look only. Odds shown, no effect on winning |
| Test that plays and records itself | Partly: tools/selfplay.cjs plays a whole game and reports errors, overflow and sound | Compare pictures with the last round automatically |
| Small releases, often | Done: one release a round, the lowest mark first | - |

## Audit against the confirmed rules of the original (Round 15)

"Test" means `tests/game.test.ts`. The confirmed rules are the list given for this project; nothing here was checked against the original game itself.

| Rule | Here | State |
|---|---|---|
| 4 seats | 2 to 4: one person + 1 computer, or 2-4 people with optional computers up to 4 | **Differs on purpose** (decision of the owner) |
| 10 coins, start in Japan | same | Match, test |
| 3 hot spots, new set when all are taken | same | Match, test |
| Photo 10 coins | same | Match, test |
| 10 rounds, then up to 10 more; first photo there ends the game and counts twice | same | Match, test |
| Mini-game opens each round, 10/5/3/1, sets the order | same; 10/5/3 with 3 seats, 10/5 with 2 | Match with 4 seats, own values for 2 and 3 |
| 5 cards, first 1,1,2,2,3 face down, vehicles face up, refill to 5 | same | Match, test |
| Forks, only the last space counts | same | Match, test |
| Train 4-6/5, balloon 3-8/5, taxi 1-3/10, helicopter 8/10, plane to any airport/10, super to a hot spot/20 | same ranges and prices, own names | Match, test |
| Shop offers 3 | same, buy one | Match, test |
| Airports Finland, West Coast USA, Hong Kong; seaports Panama, New Zealand, South Africa; jump 5 | same | Match, test |
| Nine kinds of spaces | same | Match, test |
| 3 categories in 12 countries | same | Match, test |
| Most photos, then most coins | same | Match, test |
| Numbers of surprise, odd job and one-against-all spaces | 15 events, 3-8 coins, 10 or 3 each | **Own values**: the original numbers are not in the confirmed list |
| Mini-games played at the same time | 50 own games, one after another on one device; computer scores come from a skill value | **Differs** (one shared phone) |
| - | From round 8 the last player picks the mini-game out of 3 | **Extra**, not in the confirmed list |
| Opening, bright loop, hot spot call, last three rounds, winner tune, voice, applause | same parts, all music and voices our own | Match in structure since R15 |

## C++ / WebAssembly and a GX-like picture pipeline

Four questions decide: is it measurably faster, how much bigger is the download, can it be looked after, do the tests still pass.

| Part | Measured now | Decision |
|---|---|---|
| Rules and computer players | 0.033 ms per action, 4.3 ms for a whole game | **Stay in TypeScript.** Nothing to win; two copies of the rules would have to agree |
| Movement and animation | 0.33 ms a frame | **Stay.** Even an endlessly fast version saves a third of a millisecond, and the results would have to be copied back |
| Physics | none in the game | Nothing to move |
| Sound | mixed by the browser, already native code | **Stay.** Our recordings would only be mixed a second time |
| Drawing: number of calls, shader cost per pixel, resolution | 1.31 ms a frame for about 86-121 calls; cost on the graphics chip unknown | **Move to a fixed-function style pipeline**, in WebGL shaders |

These times are from a computer without a graphics card. A phone is several times slower, but the shares tell the same story: the work is in drawing, not in calculating.

**Plan, each step kept only if it is faster and looks the same or better:**
0. Read `?perf=1` or `?debug` on a real phone (frame time, calls, resolution). Without this number the rest is guesswork.
1. One "stage" material for all still things, in the way of fixed-function consoles: light per corner, up to 4 texture stages chosen by a small table, a toon step, a rim. Replaces the costly standard material.
2. Display lists: still things per region baked into one buffer and drawn with one call. Aim: phone 121 to about 60 calls.
3. Outline as a second, slightly larger back side, only for travelers and landmarks.
4. C++ (clang can build for the web here; Emscripten is not installed) only if step 0 shows more than 3 ms a frame in one calculation. First candidate then: skinning many figures. Limit: +60 KB, the TypeScript version stays as the reference in the tests.
