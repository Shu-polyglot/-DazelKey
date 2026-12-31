#!/usr/bin/env bash
# Compiles the rules without Unreal, with the settings Unreal uses (no exceptions, no RTTI), and runs the tests. CXX=clang++ also works.
set -euo pipefail; cd "$(dirname "$0")"; out="$(mktemp -d)"; trap 'rm -rf "$out"' EXIT; core=../Source/HotSpotHunt/Core
"${CXX:-g++}" -std=c++17 -O2 -fno-exceptions -fno-rtti -Wall -Wextra -Wno-misleading-indentation -Werror ${FLAGS:-} -I"$core" "$core"/*.cpp core_test.cpp -o "$out/t"; gunzip -c reference.txt.gz > "$out/reference.txt"; "$out/t" "$out/reference.txt"
