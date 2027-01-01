# New Project

An empty web project: HTML, JavaScript and WebGL 2, with no build step and no dependencies. It is made for the web first and moves to Unity at the end, so logic and drawing are kept apart.

| In `world-trip/public/` | Holds | Later in Unity |
|---|---|---|
| `data/scene.json` | What is in the world | The same JSON file, read by C# |
| `core/` | Logic. No DOM, no WebGL | Plain C# classes, translated one to one |
| `render/` | Drawing. Reads the world, never changes it | Written anew with Unity's camera and objects |
| `main.js` | Joins them, once per frame | One MonoBehaviour with `Update` |

`core/` never imports from `render/`, and `render/` holds no rules.

- Run: `python3 -m http.server -d world-trip/public`
- Test: `node --test tests/*.mjs`
- Preview: push the same commit to `unity-release`. Vercel serves `world-trip/` of that branch.

Everything from before 2027-01-01 is kept in the branches `archive/2027-01-01-pre-reset-main`, `archive/2027-01-01-pre-reset-unity` and `archive/2027-01-01-pre-reset-unity-release`. Do not delete them.
