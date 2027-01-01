#!/usr/bin/env bash
# The board and the Earth, without Unity. Needs the .NET 8 SDK.
set -euo pipefail; cd "$(dirname "$0")"; DOTNET_CLI_TELEMETRY_OPTOUT=1 dotnet run -c Release -- board.txt ../Assets/Resources/earth.bytes
