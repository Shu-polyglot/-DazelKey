# HOT SPOT HUNT in Unity (WebGL, C#)

**State: built, not live.** First built on 2027-01-01 on the owner's Mac (M2, 8 GB) with 6000.3.28f1: about 3 to 5 minutes, first download 4.1 MB. The preview is the branch `unity-release`: https://gurutto-world-git-unity-release-praveq.vercel.app (asks for the owner's Vercel sign-in). Not checked yet: a real phone, and sound by ear. The live game (https://gurutto-world.vercel.app) is still the web version in `world-trip/`.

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
`.github/workflows/unity-webgl.yml` builds on every push to the branch `unity`. It uses GameCI (a community project, not Unity's own) and never touches `main` or the live game; the result is the artifact `hotspot-unity-web` and a preview from the branch `unity-release` (same as `Tools/release.sh`). The project is pinned to 6000.3.28f1 because GameCI has no image for .29 to .31 (checked 2026-12-31). Until the three secrets exist, only the checks run and the Unity build is skipped. **The Unity build itself has never run.**

Only the owner can add the secrets, at https://github.com/Shu-polyglot/-DazelKey/settings/secrets/actions/new (three times: name, value, "Add secret"). Never put them in a chat or in the repository:

| Name | Value |
|---|---|
| `UNITY_LICENSE` | the whole text of `Unity_lic.ulf`. Mac: `/Library/Application Support/Unity/Unity_lic.ulf`, Windows: `C:\ProgramData\Unity\Unity_lic.ulf`. Unity Hub writes it after Settings > Licenses > Add > Get a free personal license; GameCI says that newer Hubs do not always write it. |
| `UNITY_EMAIL` | the e-mail address of the Unity account |
| `UNITY_PASSWORD` | the password of the Unity account. An account that only uses "Sign in with Google" needs a Unity password first. |

A `.alf` file is not needed. Steps: https://game.ci/docs/github/activation

Unity's manual activation page (`.alf` to `.ulf`) does not serve Personal licenses: https://docs.unity3d.com/6000.2/Documentation/Manual/ManualActivationGuide.html

## Put it online
1. `python3 Tools/serve.py` and, in a second terminal, `node Tools/check.cjs`: starts the build at phone and computer size; stops at errors, a wide page or a game that does not start. Then play one trip by hand, also on a real phone.
   `node Tools/play.cjs http://localhost:8080 2 2 phone 15 FOLDER` plays a whole trip with taps, drags and flicks (here 2 people, 2 computer players) and saves pictures.
2. `Tools/release.sh` puts `Build/web` on the branch `unity-release` (made from `main`, only `world-trip/vercel.json` and `world-trip/unity-web/` differ). Vercel makes a preview. It never touches `main`.
3. Check the preview with `node Tools/check.cjs <preview address>`.
4. Go live, once: `git push origin unity-release:main` (after `git fetch`). Vercel deploys `main` to https://gurutto-world.vercel.app.
5. Back to the web version: in Vercel, promote `dpl_7vmhL5js1YJaHGpZJ3EnpbQgnhWB` (commit 9cfbeb5) again, and revert the commit on `main`.

The branches `unity` and `web-photo-cards` must not be merged into `main` before that.

## What is where
| | |
|---|---|
| `Assets/Scripts/Core` | Rules, board, computer player, card springs, saving. Plain C#, no Unity. |
| `Assets/Scripts/Game` | Globe, travelers, 3D cards, turn flow, screens, sound. Everything is built in code; the scene holds only `Boot`, and `Build.cs` makes it anew for each build. |
| `Assets/Resources`, `Assets/StreamingAssets` | Needed at the start; loaded later (photos when first shown, sound after the first touch) |
| `Assets/Editor/Build.cs` | All project settings and the build |
| `Tests` | See below |

Choices for a light start: built-in render pipeline instead of URP (less code to download), five small shaders without lights or variants, standing objects melted into a few meshes, Brotli, high stripping, WebGL 2 only, no packages besides built-in modules. Sharpness is capped (phone 1.5, computer 2) and drops by itself when pictures come too slowly.

## Checks that run without Unity (needs .NET 8, Python 3, glslang)
- `Tests/run.sh`: compares the board with the one recorded from the live game, plays 210 whole trips by the rules, checks card physics and saving.
- `cd Tests/Standins && dotnet run -c Release -- ../..`: compiles the Unity code against hand-written stand-ins and plays seven whole trips with one simulated finger (taps, drags, flicks, buttons, save and continue; phone upright and sideways, tablet, computer).
- `cd Tests/RealUnity && dotnet build -p:Editor=/path/to/Editor/Data -p:Extra=UNITY_WEBGL`: compiles the code against the libraries of an installed editor; needs no license.
- `python3 Tests/shaders.py`: compiles the shaders with stand-in Unity helpers.
- `Tests/Standins/preview.cjs`: draws single frames of those trips in a browser. This shows framing and shapes only. **It is not Unity and must not be shown or published as the Unity game.**

They cannot tell whether Unity's own shader compiler, importer, text and web player behave as expected, nor size, speed, sound or touch on a real phone.

## Different from the live game
Player setup, board, cards and pace are the same. Without mini-games since 2027-01-01 (also no duel): everybody plays in the order of the seats, duel spaces do nothing, old saves are refused. The preview still shows the version before. Not here: avatar editing, the passport and the help screen.
