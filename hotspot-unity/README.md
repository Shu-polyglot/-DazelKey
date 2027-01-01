# HOT SPOT HUNT in Unity (WebGL, C#)

**State: FLAT-01, not live.** The real Earth (coasts, vegetation, mountains, sea depths) laid out flat in a frame, with landmarks, trees, mountains, clouds, spaces and dotted roads; the camera looks down at 55 degrees. Drag moves the map, wheel or two fingers go nearer, a tap on a landmark goes there. A landmark with a white ring is a place rebuilt at true size, seen from its own ground (so far Tokyo): drag looks around, a tap or W A S D walks. The others show their landmark from close by until it is their turn. No game, no text, no sound, no guide; the only button is the way back out of a place. An address ending in `#tokyo` opens there. The globe before it is `74c5c12`. The whole game with mini-games is commit `d8531cd`, the game without mini-games `3fc1a76`, the world with the former simplified map `4446855`. The preview is the branch `unity-release`: https://gurutto-world-git-unity-release-praveq.vercel.app (asks for the owner's Vercel sign-in). Not checked yet: a real phone. The live game (https://gurutto-world.vercel.app) is still the web version in `world-trip/`.

## Build it
You need a Windows PC, Mac or Linux computer. No gaming graphics card is needed.
1. Install Unity Hub (https://unity.com/download), sign in with your own Unity account and accept the free Personal license if you qualify for it.
2. In Unity Hub, install the editor **6000.3.28f1** (LTS) with **Web Build Support**.
3. Add this folder as a project and open it. If Unity asks about a slightly different 6000.3 version, accept.
4. Menu **Hot Spot Hunt > Build for the web**. The result is in `Build/web`; the console shows the size of the first download. Without opening the editor: `UNITY=/path/to/Unity Tools/build.sh`.
5. `python3 Tools/serve.py`, then open http://localhost:8080. Do not open `index.html` by double click; the compressed files need the headers this small server sends.

### On a Mac without opening the editor
`Tools/mac.sh all` checks the Mac, installs the pinned editor with Web Build Support through Unity Hub, and builds. It keeps the Mac awake only while building and can be run again after a stop. Unity Hub and the license have to be there already. See `MORNING.md` for the order.

### On GitHub's machines instead
`.github/workflows/unity-webgl.yml` builds on every push to the branch `unity`. It uses GameCI (a community project, not Unity's own) and never touches `main` or the live game; the result is the artifact `hotspot-unity-web` and a preview from the branch `unity-release` (same as `Tools/release.sh`). The project is pinned to 6000.3.28f1 because GameCI has no image for .29 to .31 (checked 2026-12-31). Until the three secrets exist, only the checks run and the Unity build is skipped. The Unity build has never run there, only on the owner's Mac.

Only the owner can add the secrets, at https://github.com/Shu-polyglot/-DazelKey/settings/secrets/actions/new (three times: name, value, "Add secret"). Never put them in a chat or in the repository:

| Name | Value |
|---|---|
| `UNITY_LICENSE` | the whole text of `Unity_lic.ulf`. Mac: `/Library/Application Support/Unity/Unity_lic.ulf`, Windows: `C:\ProgramData\Unity\Unity_lic.ulf`. Unity Hub writes it after Settings > Licenses > Add > Get a free personal license; GameCI says that newer Hubs do not always write it. |
| `UNITY_EMAIL` | the e-mail address of the Unity account |
| `UNITY_PASSWORD` | the password of the Unity account. An account that only uses "Sign in with Google" needs a Unity password first. |

A `.alf` file is not needed. Steps: https://game.ci/docs/github/activation

Unity's manual activation page (`.alf` to `.ulf`) does not serve Personal licenses: https://docs.unity3d.com/6000.2/Documentation/Manual/ManualActivationGuide.html

## Put it online
1. `python3 Tools/serve.py` and, in a second terminal, `node Tools/check.cjs`: opens the build at phone and computer size, goes to Tokyo and back, saves pictures; stops at errors, a wide page, text, or a way that does not work. Also look at it on a real phone.
2. `Tools/release.sh` puts `Build/web` on the branch `unity-release` (made from `main`, only `world-trip/vercel.json` and `world-trip/unity-web/` differ). Vercel makes a preview. It never touches `main`.
3. Check the preview with `node Tools/check.cjs <preview address>`.
4. Go live, once: `git push origin unity-release:main` (after `git fetch`). Vercel deploys `main` to https://gurutto-world.vercel.app.
5. Back to the web version: in Vercel, promote `dpl_7vmhL5js1YJaHGpZJ3EnpbQgnhWB` (commit 9cfbeb5) again, and revert the commit on `main`.

The branches `unity` and `web-photo-cards` must not be merged into `main` before that.

## What is where
| | |
|---|---|
| `Assets/Scripts/Core` | The board: places, roads, spaces. Plain C#, no Unity. |
| `Assets/Scripts/Game` | `Map` (the world), `View` (camera and fingers), `Places` (list of rebuilt places, base class `Scene`), `Tokyo` (the first), `Builders` (roofs, trees, lanterns), `SunMap` (shadows), `Boot`, `Kit`, `Web`. Everything is built in code. A new place = one class like `Tokyo` and one line in `Places`. |
| `Assets/Resources` | `earth.bytes` (the real Earth, made by `Tools/earth.py` from public domain data, sources in `ASSET_CREDITS.md`), models, four shaders |
| `Assets/Editor/Build.cs` | All project settings and the build |
| `Tests` | See below |

Choices for a light start: built-in render pipeline instead of URP (less code to download), four small shaders without lights or variants, standing objects melted into a few meshes, Brotli, high stripping, WebGL 2 only, no packages. Sharpness is capped (phone 1.5, computer 2) and drops by itself when pictures come too slowly.

## Checks that run without Unity (needs .NET 8, Python 3, glslang)
- `Tests/run.sh`: spaces and roads are connected as in the live game, 70 known places are land or water as in reality, mountains, woods and deserts are where they belong, nothing stands on anything else.
- `cd Tests/Standins && dotnet run -c Release -- ../..`: compiles the Unity code against hand-written stand-ins and walks through the world at six screen sizes: 55 degrees, map in the picture, all spaces and landmarks within reach, Tokyo and back.
- `cd Tests/RealUnity && dotnet build -p:Editor=/path/to/Editor/Data -p:Extra=UNITY_WEBGL`: compiles the code against the libraries of an installed editor; needs no license.
- `python3 Tests/shaders.py`: compiles the shaders with stand-in Unity helpers.
- `Tests/Standins/preview.cjs`: draws single frames of that in a browser. This shows framing and shapes only. **It is not Unity and must not be shown or published as the Unity game.**

They cannot tell whether Unity's own shader compiler, importer and web player behave as expected, nor size and speed on a real phone.
