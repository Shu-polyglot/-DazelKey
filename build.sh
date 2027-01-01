#!/bin/bash
# Builds the web player into Build/web (on the Mac).
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p Build
/Applications/Unity/Hub/Editor/6000.3.28f1/Unity.app/Contents/MacOS/Unity -batchmode -nographics -job-worker-count 2 \
  -projectPath . -buildTarget WebGL -executeMethod Build.Web -logFile Build/build.log \
  || { grep -nE "error CS|Error building|Exception:|license" Build/build.log | head -20; exit 1; }
ls -l Build/web Build/web/Build
