#!/usr/bin/env bash
set -euo pipefail

# Starts OEE Monitor bound to 0.0.0.0 so operator workstations and shop-floor
# tablets on the private plant LAN can connect.

SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done
SCRIPT_DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"

export OEE_HOST="${OEE_HOST:-0.0.0.0}"
exec "$SCRIPT_DIR/start-oee-monitor.sh" "$@"
