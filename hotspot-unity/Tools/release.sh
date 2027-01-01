#!/bin/bash
# Puts a finished Build/web on the branch unity-release, as the folder that the existing Vercel project serves (world-trip/). Vercel makes a preview of it.
# unity-release belongs to this script: each run replaces it. It never touches main. Going live is one separate step after the preview was checked, see README.md.
# usage: Tools/release.sh   (NOPUSH=1: only make the commit)
set -euo pipefail; cd "$(dirname "$0")/.."; HERE=$PWD; TOP=$(git rev-parse --show-toplevel); SRC=$(git rev-parse --short HEAD); W=$HERE/Build/web
[ -f "$W/index.html" ] && ls "$W"/Build/*.wasm.br >/dev/null 2>&1 || { echo "No finished Unity build in Build/web"; exit 1; }
find "$W" -type f -size +95M | grep . && { echo "GitHub refuses files over 100 MB"; exit 1; }
cd "$TOP"; git fetch -q --update-shallow origin main; MAIN=$(git rev-parse FETCH_HEAD); T=$(mktemp -d); trap 'cd "$TOP"; git worktree remove --force "$T/w" 2>/dev/null || true; rm -rf "$T"' EXIT
git worktree add -q --no-checkout --detach "$T/w" "$MAIN"
# a partial checkout (only hotspot-unity/) would leave world-trip/ out of the new worktree too
[ "$(git config --bool core.sparseCheckout || true)" = true ] && git -C "$T/w" sparse-checkout set --no-cone /world-trip/
git -C "$T/w" checkout -q --detach "$MAIN"; cd "$T/w/world-trip"; rm -rf unity-web; mkdir unity-web; cp -R "$W"/. unity-web/; rm unity-web/vercel.json
python3 - "$W/vercel.json" <<'P'
import json,sys
j=json.load(open(sys.argv[1])); j.update(framework=None,installCommand="echo no install",buildCommand="test -f unity-web/index.html",outputDirectory="unity-web"); j["headers"].append({"source":"/(.*)","headers":[{"key":"X-Content-Type-Options","value":"nosniff"}]}); json.dump(j,open("vercel.json","w"),indent=2)
P
git add -A -f unity-web vercel.json; git commit -q -m "Unity WebGL build of HOT SPOT HUNT, made from $SRC"; C=$(git rev-parse HEAD); echo "commit $C on top of main $MAIN"
[ -n "${NOPUSH:-}" ] || { git push -q --force origin "$C:refs/heads/unity-release"; echo "pushed unity-release; Vercel is making the preview"; }
