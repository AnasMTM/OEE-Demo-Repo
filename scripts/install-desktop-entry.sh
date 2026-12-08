#!/usr/bin/env bash
set -euo pipefail

# Installs or removes a Linux desktop application menu entry (.desktop)
# for OEE Monitor so desktop users can launch it without opening a terminal first.

SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done
SCRIPT_DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"
APP_DIR="$(cd -P "$SCRIPT_DIR/.." && pwd)"

APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
DESKTOP_FILE="$APPS_DIR/oee-monitor.desktop"
PRINT_ONLY=0
UNINSTALL=0
LAN_MODE=0

usage() {
  cat <<'EOF'
Usage: ./scripts/install-desktop-entry.sh [OPTIONS]

Installs an "OEE Monitor" shortcut in your Linux desktop application menu
(~/.local/share/applications/oee-monitor.desktop).

Options:
  --network, --lan   Launch in plant network mode (0.0.0.0) instead of localhost only
  --print            Print the generated .desktop file without installing
  --uninstall        Remove the desktop application menu entry
  -h, --help         Show this help message
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --network|--lan)
      LAN_MODE=1
      shift
      ;;
    --print)
      PRINT_ONLY=1
      shift
      ;;
    --uninstall)
      UNINSTALL=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Error: Unknown option '$1'." >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [ "$UNINSTALL" -eq 1 ]; then
  rm -f "$DESKTOP_FILE"
  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
  fi
  echo "Removed desktop entry: $DESKTOP_FILE"
  exit 0
fi

LAUNCHER="$APP_DIR/start-oee-monitor.sh"
if [ "$LAN_MODE" -eq 1 ]; then
  LAUNCHER="$APP_DIR/start-on-plant-network.sh"
fi

generate_desktop() {
  cat <<EOF
[Desktop Entry]
Type=Application
Version=1.0
Name=OEE Monitor
GenericName=Industrial OEE Monitoring Server
Comment=Start OEE Monitor and open the live plant OEE dashboard
Exec="${LAUNCHER}"
Path=${APP_DIR}
Icon=${APP_DIR}/public/favicon.svg
Terminal=true
Categories=Utility;Office;
StartupNotify=false
EOF
}

if [ "$PRINT_ONLY" -eq 1 ]; then
  generate_desktop
  exit 0
fi

mkdir -p "$APPS_DIR"
generate_desktop > "$DESKTOP_FILE"
chmod 644 "$DESKTOP_FILE"
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
fi
echo "Installed desktop menu shortcut: $DESKTOP_FILE"
