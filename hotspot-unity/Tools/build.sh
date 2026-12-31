#!/bin/sh
# Builds the web version without opening the editor. usage: UNITY=/path/to/Unity Tools/build.sh   (Unity must be activated on this machine)
set -e; cd "$(dirname "$0")/.."; : "${UNITY:?Set UNITY to the editor program, for example /Applications/Unity/Hub/Editor/6000.3.31f1/Unity.app/Contents/MacOS/Unity}"
mkdir -p Build; "$UNITY" -batchmode -nographics -projectPath . -buildTarget WebGL -executeMethod HotSpot.EditorTools.Build.Web -logFile Build/build.log || { tail -40 Build/build.log; exit 1; }
grep '\[size\]' Build/build.log
