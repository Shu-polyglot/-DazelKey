#!/bin/bash
# Puts Build/web on unity-release, the branch behind the preview. Vercel serves its folder world-trip/. Never touches main.
# usage: ./release.sh COMMIT   (the commit unity-release has now; the push is refused if it has another one)
set -euo pipefail; cd "$(dirname "$0")"; [ -f Build/web/index.html ]; OLD=$1; G=$(git rev-parse --absolute-git-dir); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/tree/world-trip/public"; cp -R Build/web/. "$T/tree/world-trip/public/"; cp world-trip/vercel.json "$T/tree/world-trip/"
export GIT_INDEX_FILE="$T/index"; git --git-dir="$G" --work-tree="$T/tree" -C "$T/tree" add -A -f .
C=$(git commit-tree "$(git write-tree)" -m "Web build of $(git rev-parse --short HEAD)")
git push -q --force-with-lease="unity-release:$OLD" origin "$C:refs/heads/unity-release"; echo "unity-release is now $C"
