#!/usr/bin/env bash
set -euo pipefail

# Installs or removes a Linux systemd service unit for OEE Monitor.
# Supports both --user (no root required) and --system (auto-start on boot).

SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done
SCRIPT_DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"
APP_DIR="$(cd -P "$SCRIPT_DIR/.." && pwd)"

MODE=""
SERVICE_NAME="oee-monitor"
RUN_AS=""
BIND_HOST=""
BIND_PORT=""
EXPLICIT_HOST=0
EXPLICIT_PORT=0
TIME_ZONE=""
PRINT_ONLY=0
UNINSTALL=0

usage() {
  cat <<'EOF'
Usage: ./scripts/install-systemd-service.sh [OPTIONS]

Installs OEE Monitor as a Linux systemd background service.

Options:
  --user                 Install as a user service (~/.config/systemd/user) [default if non-root]
  --system               Install as a system service (/etc/systemd/system) [requires sudo/root]
  --service-name <NAME>  Systemd unit name without .service (default: oee-monitor)
  --run-as <USER>        Linux user for --system service (default: $SUDO_USER or folder owner)
  --host <HOST>          Bind address (default: 0.0.0.0 for --system, 127.0.0.1 for --user)
  --port <PORT>          Listening port (default: 8787)
  --time-zone <TZ>       Plant IANA time zone (optional; defaults to .env or Asia/Colombo)
  --print, --dry-run     Print generated systemd unit file without installing
  --uninstall            Stop, disable, and remove the installed systemd service
  -h, --help             Show this help message
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --user)
      MODE="user"
      shift
      ;;
    --system)
      MODE="system"
      shift
      ;;
    --service-name)
      [ "$#" -ge 2 ] || { echo "Error: --service-name requires an argument." >&2; exit 1; }
      SERVICE_NAME="$2"
      shift 2
      ;;
    --run-as)
      [ "$#" -ge 2 ] || { echo "Error: --run-as requires an argument." >&2; exit 1; }
      RUN_AS="$2"
      shift 2
      ;;
    --host)
      [ "$#" -ge 2 ] || { echo "Error: --host requires an argument." >&2; exit 1; }
      BIND_HOST="$2"
      EXPLICIT_HOST=1
      shift 2
      ;;
    --port)
      [ "$#" -ge 2 ] || { echo "Error: --port requires an argument." >&2; exit 1; }
      BIND_PORT="$2"
      EXPLICIT_PORT=1
      shift 2
      ;;
    --time-zone)
      [ "$#" -ge 2 ] || { echo "Error: --time-zone requires an argument." >&2; exit 1; }
      TIME_ZONE="$2"
      shift 2
      ;;
    --print|--dry-run)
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

if ! [[ "$SERVICE_NAME" =~ ^[A-Za-z0-9_.-]+$ ]]; then
  echo "Error: Invalid service name '$SERVICE_NAME'." >&2
  exit 1
fi

if [ -z "$MODE" ]; then
  if [ "$(id -u)" -eq 0 ]; then
    MODE="system"
  else
    MODE="user"
  fi
fi

if [ "$MODE" = "system" ]; then
  UNIT_DIR="/etc/systemd/system"
  [ -n "$BIND_HOST" ] || BIND_HOST="0.0.0.0"
  if [ -z "$RUN_AS" ]; then
    if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
      RUN_AS="$SUDO_USER"
    else
      RUN_AS="$(stat -c '%U' "$APP_DIR" 2>/dev/null || id -un)"
    fi
  fi
else
  UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
  [ -n "$BIND_HOST" ] || BIND_HOST="127.0.0.1"
fi

[ -n "$BIND_PORT" ] || BIND_PORT="8787"
UNIT_FILE="$UNIT_DIR/${SERVICE_NAME}.service"

systemd_escape_path() {
  local s="$1"
  s="${s//%/%%}"
  printf '%s' "$s"
}

systemd_escape_dq() {
  local s="$1"
  s="${s//%/%%}"
  s="${s//\\/\\\\}"
  s="${s//\"/\\\"}"
  printf '%s' "$s"
}

if [ "$UNINSTALL" -eq 1 ]; then
  if [ "$MODE" = "system" ] && [ "$(id -u)" -ne 0 ]; then
    echo "Error: Removing a system service requires root privileges (run with sudo)." >&2
    exit 1
  fi
  if command -v systemctl >/dev/null 2>&1; then
    if [ "$MODE" = "system" ]; then
      systemctl disable --now "${SERVICE_NAME}.service" 2>/dev/null || true
    else
      systemctl --user disable --now "${SERVICE_NAME}.service" 2>/dev/null || true
    fi
  fi
  rm -f "$UNIT_FILE"
  if command -v systemctl >/dev/null 2>&1; then
    if [ "$MODE" = "system" ]; then
      systemctl daemon-reload 2>/dev/null || true
    else
      systemctl --user daemon-reload 2>/dev/null || true
    fi
  fi
  echo "Removed systemd ${MODE} service: ${UNIT_FILE}"
  exit 0
fi

# Detect compatible Node.js binary so nvm/custom installs work inside systemd's minimal PATH
DETECTED_NODE=""
NODE_CANDIDATES=(
  "${OEE_NODE_BIN:-}"
  "$APP_DIR/runtime/bin/node"
  "$APP_DIR/runtime/node"
  "$(command -v node 2>/dev/null || true)"
  "/usr/local/bin/node"
  "/usr/bin/node"
)
TARGET_HOME="$HOME"
if [ "$MODE" = "system" ] && [ -n "$RUN_AS" ]; then
  RUN_AS_HOME="$(getent passwd "$RUN_AS" 2>/dev/null | cut -d: -f6 || true)"
  [ -n "$RUN_AS_HOME" ] && TARGET_HOME="$RUN_AS_HOME"
fi
if [ -d "$TARGET_HOME/.nvm/versions/node" ]; then
  NVM_NODE="$(ls -1d "$TARGET_HOME"/.nvm/versions/node/v*/bin/node 2>/dev/null | sort -V | tail -n 1 || true)"
  [ -n "$NVM_NODE" ] && NODE_CANDIDATES+=("$NVM_NODE")
fi
for cand in "${NODE_CANDIDATES[@]}"; do
  [ -n "$cand" ] && [ -x "$cand" ] || continue
  if "$cand" -e "require('node:sqlite')" >/dev/null 2>&1 || "$cand" --experimental-sqlite -e "require('node:sqlite')" >/dev/null 2>&1; then
    DETECTED_NODE="$cand"
    break
  fi
done

if [ -z "$DETECTED_NODE" ] && [ "$PRINT_ONLY" -eq 0 ]; then
  echo "Error: No compatible Node.js 22.5+ runtime found." >&2
  echo "Run '$APP_DIR/scripts/install-node-linux.sh' first, then re-run this script." >&2
  exit 1
fi

APP_DIR_PATH="$(systemd_escape_path "$APP_DIR")"
ENV_FILE_PATH="$(systemd_escape_path "$APP_DIR/.env")"
LAUNCHER_ESC="$(systemd_escape_dq "$APP_DIR/start-oee-monitor.sh")"

generate_unit() {
  cat <<EOF
[Unit]
Description=OEE Monitor — Industrial Equipment Effectiveness Server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
EOF
  if [ "$MODE" = "system" ]; then
    local run_group
    run_group="$(id -gn "$RUN_AS" 2>/dev/null || printf '%s' "$RUN_AS")"
    echo "User=${RUN_AS}"
    echo "Group=${run_group}"
  fi
  echo "WorkingDirectory=${APP_DIR_PATH}"
  # Defaults before EnvironmentFile so .env can override them
  if [ "$EXPLICIT_HOST" -eq 0 ]; then
    echo "Environment=\"OEE_HOST=$(systemd_escape_dq "$BIND_HOST")\""
  fi
  if [ "$EXPLICIT_PORT" -eq 0 ]; then
    echo "Environment=\"OEE_PORT=$(systemd_escape_dq "$BIND_PORT")\""
  fi
  if [ -n "$DETECTED_NODE" ]; then
    echo "Environment=\"OEE_NODE_BIN=$(systemd_escape_dq "$DETECTED_NODE")\""
  fi
  echo "EnvironmentFile=-${ENV_FILE_PATH}"
  # Explicit CLI flags after EnvironmentFile so they take precedence
  if [ "$EXPLICIT_HOST" -eq 1 ]; then
    echo "Environment=\"OEE_HOST=$(systemd_escape_dq "$BIND_HOST")\""
  fi
  if [ "$EXPLICIT_PORT" -eq 1 ]; then
    echo "Environment=\"OEE_PORT=$(systemd_escape_dq "$BIND_PORT")\""
  fi
  if [ -n "$TIME_ZONE" ]; then
    echo "Environment=\"OEE_TIME_ZONE=$(systemd_escape_dq "$TIME_ZONE")\""
  fi
  cat <<EOF
ExecStart=/usr/bin/env bash "${LAUNCHER_ESC}" --no-open
Restart=on-failure
RestartSec=5
KillSignal=SIGTERM
TimeoutStopSec=15
NoNewPrivileges=true
PrivateTmp=true

[Install]
EOF
  if [ "$MODE" = "system" ]; then
    echo "WantedBy=multi-user.target"
  else
    echo "WantedBy=default.target"
  fi
}

if [ "$PRINT_ONLY" -eq 1 ]; then
  generate_unit
  exit 0
fi

if [ "$MODE" = "system" ] && [ "$(id -u)" -ne 0 ]; then
  echo "Error: Installing a system service requires root privileges (run with sudo)." >&2
  exit 1
fi

if ! command -v systemctl >/dev/null 2>&1; then
  echo "Error: 'systemctl' was not found on this machine." >&2
  echo "You can preview the unit file with --print or run ./start-on-plant-network.sh directly." >&2
  exit 1
fi

mkdir -p "$UNIT_DIR"
generate_unit > "$UNIT_FILE"
chmod 644 "$UNIT_FILE"

if [ "$MODE" = "system" ]; then
  systemctl daemon-reload
  systemctl enable --now "${SERVICE_NAME}.service"
  echo "Installed and started systemd system service: ${SERVICE_NAME}.service"
  echo "  Unit file: $UNIT_FILE"
  echo "  Status:    sudo systemctl status ${SERVICE_NAME}"
  echo "  Logs:      sudo journalctl -u ${SERVICE_NAME} -f"
else
  systemctl --user daemon-reload
  systemctl --user enable --now "${SERVICE_NAME}.service"
  echo "Installed and started systemd user service: ${SERVICE_NAME}.service"
  echo "  Unit file: $UNIT_FILE"
  echo "  Status:    systemctl --user status ${SERVICE_NAME}"
  echo "  Logs:      journalctl --user -u ${SERVICE_NAME} -f"
  echo ""
  echo "Tip: To keep this user service running after logout/reboot without sudo for the app:"
  echo "  sudo loginctl enable-linger $(id -un)"
fi
