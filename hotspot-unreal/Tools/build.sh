#!/usr/bin/env bash
# UE=/path/to/UE_5.6 Tools/build.sh Linux|Win64|Android|IOS [output folder]
set -euo pipefail; : "${UE:?set UE to the folder of the engine}"; here="$(cd "$(dirname "$0")/.." && pwd)"; platform="${1:-Linux}"; out="${2:-$here/Build/$platform}"; project="$here/HotSpotHunt.uproject"
"$here/Tests/run.sh"
"$UE/Engine/Build/BatchFiles/Linux/Build.sh" HotSpotHuntEditor Linux Development -project="$project" -waitmutex
"$UE/Engine/Binaries/Linux/UnrealEditor-Cmd" "$project" -run=pythonscript -script="$here/Tools/make_assets.py" -unattended -nullrhi
extra=(); [ "$platform" = Android ] && extra=(-cookflavor=ASTC)
"$UE/Engine/Build/BatchFiles/RunUAT.sh" BuildCookRun -project="$project" -platform="$platform" -clientconfig=Shipping -build -cook -stage -package -pak -iostore -compressed -archive -archivedirectory="$out" -unattended -noP4 "${extra[@]}"
du -sh "$out"
