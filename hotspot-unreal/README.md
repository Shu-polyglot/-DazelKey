# HOT SPOT HUNT for Unreal Engine 5.6

**Status: never opened in or built with Unreal.** The machine it was written on has no engine and no graphics card. The live game at https://gurutto-world.vercel.app is the web version from `world-trip/`; nothing here is deployed.

| Part | State |
|---|---|
| `Source/HotSpotHunt/Core` rules, computer traveler, save, 50 mini-games, card springs | **Compiled and tested** with g++, without Unreal (`Tests/run.sh`) |
| `Source/HotSpotHunt/Game` globe, travelers, 3D cards, camera, screen, input | **Unbuilt.** Only read by g++ against hand-written stand-ins for the Unreal calls, which finds typing mistakes, not wrong use of Unreal |
| `Config`, `*.Target.cs`, `*.Build.cs`, `Tools/build.sh`, `Tools/make_assets.py` | **Never run** |
| Look, speed, download size, touch on a real phone | **Unknown** |

Expect a round of compile fixes and visual tuning on the first machine with Unreal.

## Why it was not built
Checked on 2026-12-31:

| Check | Result |
|---|---|
| Engine files (`RunUAT`, `UnrealBuildTool`, `UnrealEditor`) | none |
| Graphics card | none: `nvidia-smi: not found`, no `/dev/dri` |
| `git ls-remote https://github.com/EpicGames/UnrealEngine.git` | `could not read Username for 'https://github.com': terminal prompts disabled`: needs a GitHub account linked to Epic |
| `ghcr.io/epicgames/unreal-engine:dev-slim-5.6` | `UNAUTHORIZED authentication required`, HTTP 403 |
| `www.unrealengine.com` | blocked by the network settings of that machine; the download also needs an Epic account and a person who accepts the licence |

## Build it
Needs: an Epic Games account that has accepted the Unreal licence, Unreal Engine 5.6, about 150-200 GB free disk, 32 GB RAM or more, a DirectX 12 graphics card with 8 GB or more, and Visual Studio 2022 with C++ (Windows) or Epic's clang toolchain (Linux). The sizes are estimates.

1. Rules test, no Unreal needed:
   ```bash
   Tests/run.sh
   ```
2. Open `HotSpotHunt.uproject` and let it compile, or on Linux do everything in one go:
   ```bash
   UE=/path/to/UE_5.6 Tools/build.sh Linux
   ```
3. On Windows, make the materials and models once, then package:
   ```bat
   "%UE%\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" "%CD%\HotSpotHunt.uproject" -run=pythonscript -script="%CD%\Tools\make_assets.py" -unattended
   "%UE%\Engine\Build\BatchFiles\RunUAT.bat" BuildCookRun -project="%CD%\HotSpotHunt.uproject" -platform=Win64 -clientconfig=Shipping -build -cook -stage -package -pak -iostore -archive -archivedirectory="%CD%\Build"
   ```

No map has to be made: `AHotSpotGameMode` builds light, sky, globe, travelers and screen in code, on the engine's empty map. If `make_assets.py` fails, the game should still start, with plain shapes and no photographs.

## Ways to reach players
Unreal 5 has no web export: Epic removed HTML5 support during Unreal 4. A link like gurutto-world.vercel.app can only show a video stream of a game that runs somewhere else.

| Way | Needs | Fits |
|---|---|---|
| **1. Windows build** (first) | Steps above | Proves that it compiles, plays and looks right |
| **2. Android, then iPhone** (recommended for players) | Android SDK/NDK and a signing key; Google Play account. iPhone: a Mac with Xcode and the Apple Developer Program | Phones, no running cost, but an install of probably some hundred MB |
| **3. Pixel Streaming** (a link in the browser) | A computer with an NVIDIA card and hardware video encoding that is always on, Epic's signalling server, HTTPS, a TURN server. One running game per group of players | Short demos. Vercel cannot host it |

Costs, from memory and to be checked before deciding: Unreal is free until a product has earned 1 million US dollars, then 5 %; Google Play about 25 dollars once; Apple about 99 dollars a year; a cloud computer with a graphics card about 0.5 to 1 dollar per hour, so some 400 to 700 dollars a month if it is always on, for one or two games at the same time.

Pixel Streaming, once a packaged build exists (the plugin is already switched on in the project; take the signalling server from https://github.com/EpicGamesExt/PixelStreamingInfrastructure, branch for 5.6):
```bash
./HotSpotHunt.sh -PixelStreamingURL=ws://127.0.0.1:8888 -RenderOffscreen -ResX=720 -ResY=1560 -ForceRes
```
Check the flag name against the 5.6 documentation; it differs between plugin versions.

## What was carried over
- **Rules:** same state and same events as the web game, step by step. 210 recorded games (`Tests/reference.txt.gz`), including players, coins, hot spots, vehicles, ports, shop, surprises, one against all, overtime and the computer's choices.
- **Players:** 1 person + 1 computer; 2-4 people with optional computers, 4 in all.
- **Cards:** hand, destinations, shop: slab with thickness, pile below, photograph over the whole face, springs, turn that depends on where the card is held, flick up = same call as the tap. Tap lifts, second tap plays; arrow keys and Enter; "Still" switches the motion off.
- **Pages:** same seconds as the web game. Japanese and English.

## What differs or is missing
- **No sound and no music yet.**
- **Album cards are flat:** photographs on the arrival, photo and results pages; they cannot be dragged. Walking cards are face down in the hand, without the flip animation.
- **Mini-games** use one plain panel for all 50: rules, time and scores are the same, but pictures are words or colored blocks and there is no hand that shows the move.
- Travelers can be picked but not named or redesigned. No help, passport or map screens. No screen reader support.
- Text uses the engine's own font.

## Files
`Tools/export.mjs` writes the data and the reference games again from `world-trip/src` after a rule change (Node 22: `node --experimental-strip-types Tools/export.mjs`).
