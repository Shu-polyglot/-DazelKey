#!/usr/bin/env bash
# Rules, mini-games, card physics and save, without Unity. Needs the .NET 8 SDK.
set -euo pipefail; cd "$(dirname "$0")"; DOTNET_CLI_TELEMETRY_OPTOUT=1 dotnet run -c Release -- reference.txt.gz
