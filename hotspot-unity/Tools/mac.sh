#!/bin/bash
# Everything on the Mac that needs no click: checks, editor, build. Safe to run again; it goes on where it stopped.
# usage: Tools/mac.sh check | install | build | all
# Never signs in, never touches licenses, closes no programs. Unity Hub and the license are the owner's part.
set -u; cd "$(dirname "$0")/.."
V=$(sed -n 's/^m_EditorVersion: //p' ProjectSettings/ProjectVersion.txt); REV=8f082d2fe476 # the revision of 6000.3.28f1
HUB="${HUB:-/Applications/Unity Hub.app/Contents/MacOS/Unity Hub}"; ED="${ED:-/Applications/Unity/Hub/Editor/$V}"; UNITY="${UNITY:-$ED/Unity.app/Contents/MacOS/Unity}"; WEB="${WEB:-$ED/PlaybackEngines/WebGLSupport}"
say() { echo "[mac] $*"; }; stop() { say "STOP $*"; exit 1; }
free() { df -g . | awk 'NR==2{print $4}'; }
check() {
  say "$(sw_vers -productName) $(sw_vers -productVersion), $(uname -m), $(( $(sysctl -n hw.memsize) / 1073741824 )) GB RAM, $(free) GB free"
  [ -x "$HUB" ] && say "Unity Hub: yes" || say "Unity Hub: NO"
  [ -x "$UNITY" ] && say "editor $V: yes" || say "editor $V: no"
  [ -d "$WEB" ] && say "Web Build Support: yes" || say "Web Build Support: no"
  pgrep -f "Unity.app/Contents/MacOS/Unity" >/dev/null && say "a Unity editor is running now" || true
}
install() {
  [ -x "$HUB" ] || stop "Unity Hub is not installed"
  if [ ! -x "$UNITY" ]; then
    [ "$(free)" -ge 25 ] || stop "only $(free) GB free; 25 GB are needed (6.8 GB download, 14.6 GB installed, the rest for the build)"
    say "installing editor $V with Web Build Support"; "$HUB" -- --headless install --version "$V" --changeset "$REV" --architecture arm64 --module webgl
  elif [ ! -d "$WEB" ]; then say "adding Web Build Support"; "$HUB" -- --headless install-modules --version "$V" --module webgl; fi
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
case "${1:-}" in check) check;; install) install;; build) build;; all) check; install; build;; *) sed -n '2,4p' "$0"; exit 2;; esac
