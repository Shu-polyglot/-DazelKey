#!/bin/bash
# Everything on the Mac that needs no click: checks, editor, build. Safe to run again; it goes on where it stopped.
# usage: Tools/mac.sh check | hub | install | build | all
# Never signs in, never accepts terms, never touches licenses, closes no programs. Signing in to the Hub and the license are the owner's part.
set -u; cd "$(dirname "$0")/.."
V=$(sed -n 's/^m_EditorVersion: //p' ProjectSettings/ProjectVersion.txt); REV=8f082d2fe476 # the revision of 6000.3.28f1
HUB="${HUB:-/Applications/Unity Hub.app/Contents/MacOS/Unity Hub}"; CLI="${CLI:-${HUB%/MacOS/*}/Resources/unity}"; ED="${ED:-/Applications/Unity/Hub/Editor/$V}"; UNITY="${UNITY:-$ED/Unity.app/Contents/MacOS/Unity}"; WEB="${WEB:-$ED/PlaybackEngines/WebGLSupport}"
say() { echo "[mac] $*"; }; stop() { say "STOP $*"; exit 1; }
free() { df -g . | awk 'NR==2{print $4}'; }
check() {
  say "$(sw_vers -productName) $(sw_vers -productVersion), $(uname -m), $(( $(sysctl -n hw.memsize) / 1073741824 )) GB RAM, $(free) GB free"
  [ -x "$HUB" ] && say "Unity Hub: yes" || say "Unity Hub: NO"
  [ -x "$UNITY" ] && say "editor $V: yes" || say "editor $V: no"
  [ -d "$WEB" ] && say "Web Build Support: yes" || say "Web Build Support: no"
  pgrep -f "Unity.app/Contents/MacOS/Unity" >/dev/null && say "a Unity editor is running now" || true
}
hub() { # copies Unity Hub from the newest downloaded .dmg, only when Apple and Unity's signature are fine
  [ -x "$HUB" ] && { say "Unity Hub is already installed"; return; }
  local app="${HUB%/Contents/MacOS/*}" dmg m src ok=""
  dmg=$(ls -t "${DOWNLOADS:-$HOME/Downloads}"/Unity*Hub*.dmg 2>/dev/null | head -1); [ -n "$dmg" ] || stop "no Unity Hub .dmg in Downloads (or this app may not read Downloads)"
  say "using $dmg"; m=$(mktemp -d)
  # no input: an image that asks to accept terms stops here instead of being accepted for the owner
  hdiutil attach "$dmg" -nobrowse -readonly -mountpoint "$m" </dev/null >/dev/null || { rmdir "$m"; stop "the .dmg did not open: damaged, or it shows terms that the owner has to accept by double-clicking it"; }
  src="$m/Unity Hub.app"
  if [ ! -d "$src" ]; then say "no Unity Hub.app in the .dmg"
  elif ! codesign --verify --deep --strict "$src" || ! spctl --assess --type execute "$src"; then say "the signature is not valid"
  elif ! codesign -dvv "$src" 2>&1 | grep -q "^Authority=Developer ID Application: Unity Technologies"; then say "not signed by Unity"
  elif ditto "$src" "$app"; then ok=1; fi
  hdiutil detach "$m" >/dev/null; rmdir "$m" 2>/dev/null
  [ -n "$ok" ] && [ -x "$HUB" ] || stop "Unity Hub was not installed"; say "Unity Hub installed"
}
install() {
  [ -x "$CLI" ] || stop "Unity Hub 4 or newer is not installed (its bundled unity command is missing)"
  if [ ! -x "$UNITY" ]; then
    [ "$(free)" -ge 25 ] || stop "only $(free) GB free; 25 GB are needed (6.8 GB download, 14.6 GB installed, the rest for the build)"
    say "installing editor $V with Web Build Support"; "$CLI" --non-interactive --no-color install "$V" --changeset "$REV" --architecture arm64 --module webgl
  elif [ ! -d "$WEB" ]; then say "adding Web Build Support"; "$CLI" --non-interactive --no-color install-modules --editor-version "$V" --module webgl; fi
  [ -x "$UNITY" ] && [ -d "$WEB" ] || stop "the editor or Web Build Support is still missing"; say "editor ready"
}
build() {
  [ -x "$UNITY" ] || stop "no editor, run: Tools/mac.sh install"; [ -d "$WEB" ] || stop "no Web Build Support, run: Tools/mac.sh install"
  # caffeinate: the Mac stays awake while this runs. Two workers: 8 GB RAM is little for a web build.
  say "building, log in Build/build.log"; mkdir -p Build; S=$(date +%s)
  caffeinate -i "$UNITY" -batchmode -nographics -job-worker-count 2 -projectPath . -buildTarget WebGL -executeMethod HotSpot.EditorTools.Build.Web -logFile Build/build.log; R=$?
  if [ $R -ne 0 ]; then
    grep -qE "No valid Unity Editor license|No licenses were found" Build/build.log && stop "no license: Unity Hub > Settings > Licenses > Add > Get a free personal license"
    grep -nE "error CS|Shader error|Out of memory|Error building|Exception:" Build/build.log | head -20; stop "the build failed after $(( $(date +%s) - S )) s"
  fi
  [ -f Build/web/index.html ] || stop "no Build/web/index.html"; grep '\[size\]' Build/build.log; say "built in $(( $(date +%s) - S )) s"
}
case "${1:-}" in check) check;; hub) hub;; install) install;; build) build;; all) check; hub; install; build;; *) sed -n '2,4p' "$0"; exit 2;; esac
