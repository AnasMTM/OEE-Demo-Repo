#!/usr/bin/env bash
set -euo pipefail

# OEE Monitor Linux Launcher
# - Loads optional .env file without overriding exported env vars or CLI flags
# - Finds a compatible Node.js 22.5+ runtime with built-in node:sqlite
# - Offers to bootstrap portable Node.js 24 LTS into ./runtime/bin/node (no sudo)
# - Starts src/server.cjs directly via exec so SIGINT/SIGTERM shut down cleanly

SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done
SCRIPT_DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"

CLI_HOST=""
CLI_PORT=""
OPEN_MODE="auto"
AUTO_INSTALL_NODE=0

usage() {
  cat <<'EOF'
Usage: ./start-oee-monitor.sh [OPTIONS]

Starts OEE Monitor on Linux.

Options:
  --network, --lan     Listen on all interfaces (OEE_HOST=0.0.0.0) for plant LAN access
  --host <HOST>        Bind address (default: 127.0.0.1, or OEE_HOST from env/.env)
  --port <PORT>        Listening port (default: 8787, or OEE_PORT from env/.env)
  --open               Open browser automatically when a graphical display is available
  --no-open            Do not open a browser automatically
  --auto-install-node  Download portable Node.js 24 LTS without prompting if missing
  -h, --help           Show this help message

Environment variables (can also be placed in .env next to this script):
  OEE_HOST             Bind address (127.0.0.1 or 0.0.0.0)
  OEE_PORT             Listening port (default: 8787)
  OEE_TIME_ZONE        Plant work-date IANA time zone (default: Asia/Colombo)
  OEE_DATA_DIR         SQLite database directory (default: ./data)
  OEE_ALLOWED_HOSTS    Comma-separated extra Host header names
  OEE_CERT / OEE_KEY   TLS certificate and private key paths for HTTPS
  OEE_NODE_BIN         Explicit path to a Node.js 22.5+ binary
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --network|--lan)
      CLI_HOST="0.0.0.0"
      shift
      ;;
    --host)
      if [ "$#" -lt 2 ]; then
        echo "Error: --host requires an argument." >&2
        exit 1
      fi
      CLI_HOST="$2"
      shift 2
      ;;
    --port)
      if [ "$#" -lt 2 ]; then
        echo "Error: --port requires an argument." >&2
        exit 1
      fi
      CLI_PORT="$2"
      shift 2
      ;;
    --open)
      OPEN_MODE="force"
      shift
      ;;
    --no-open)
      OPEN_MODE="never"
      shift
      ;;
    --auto-install-node)
      AUTO_INSTALL_NODE=1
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

load_dotenv() {
  local env_file="$1"
  [ -r "$env_file" ] || return 0
  local line key val
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    # Trim leading whitespace
    line="${line#"${line%%[![:space:]]*}"}"
    [ -z "$line" ] && continue
    [[ "$line" == \#* ]] && continue
    if [[ "$line" == export[[:space:]]* ]]; then
      line="${line#export}"
      line="${line#"${line%%[![:space:]]*}"}"
    fi
    [[ "$line" == *=* ]] || continue
    key="${line%%=*}"
    val="${line#*=}"
    # Trim trailing whitespace on key
    key="${key%"${key##*[![:space:]]}"}"
    [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || continue
    # Trim leading/trailing whitespace on unquoted value
    val="${val#"${val%%[![:space:]]*}"}"
    val="${val%"${val##*[![:space:]]}"}"
    if [[ "$val" =~ ^\"(.*)\"$ ]]; then
      val="${BASH_REMATCH[1]}"
    elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
      val="${BASH_REMATCH[1]}"
    fi
    # Do not overwrite variables already set in the environment
    if [ -z "${!key+x}" ]; then
      export "$key=$val"
    fi
  done < "$env_file"
}

load_dotenv "$SCRIPT_DIR/.env"

if [ -n "$CLI_HOST" ]; then
  export OEE_HOST="$CLI_HOST"
fi
if [ -n "$CLI_PORT" ]; then
  export OEE_PORT="$CLI_PORT"
fi

SERVER_FILE="$SCRIPT_DIR/src/server.cjs"
if [ ! -f "$SERVER_FILE" ] && [ -f "$SCRIPT_DIR/server.cjs" ]; then
  SERVER_FILE="$SCRIPT_DIR/server.cjs"
fi
if [ ! -f "$SERVER_FILE" ]; then
  echo "Error: Could not find src/server.cjs in '$SCRIPT_DIR'." >&2
  echo "Make sure you extracted the complete oee-monitor archive before running this launcher." >&2
  exit 1
fi

NODE_BIN=""
NODE_FLAGS=()
CHECKED_NODES=()

test_node_candidate() {
  local candidate="$1"
  [ -n "$candidate" ] || return 1
  [ -x "$candidate" ] || return 1
  CHECKED_NODES+=("$candidate")
  if "$candidate" -e "require('node:sqlite')" >/dev/null 2>&1; then
    NODE_BIN="$candidate"
    NODE_FLAGS=()
    return 0
  fi
  if "$candidate" --experimental-sqlite -e "require('node:sqlite')" >/dev/null 2>&1; then
    NODE_BIN="$candidate"
    NODE_FLAGS=(--experimental-sqlite)
    return 0
  fi
  return 1
}

find_compatible_node() {
  local path_node=""
  if command -v node >/dev/null 2>&1; then
    path_node="$(command -v node)"
  fi

  local candidates=(
    "${OEE_NODE_BIN:-}"
    "$SCRIPT_DIR/runtime/bin/node"
    "$SCRIPT_DIR/runtime/node"
    "$path_node"
    "/usr/local/bin/node"
    "/usr/bin/node"
    "$HOME/.local/bin/node"
  )

  # Also check latest nvm installation if present
  if [ -d "${NVM_DIR:-$HOME/.nvm}/versions/node" ]; then
    local nvm_latest=""
    nvm_latest="$(ls -1d "${NVM_DIR:-$HOME/.nvm}"/versions/node/v*/bin/node 2>/dev/null | sort -V | tail -n 1 || true)"
    if [ -n "$nvm_latest" ]; then
      candidates+=("$nvm_latest")
    fi
  fi

  local seen=""
  local cand
  for cand in "${candidates[@]}"; do
    [ -n "$cand" ] || continue
    case ":$seen:" in
      *":$cand:"*) continue ;;
    esac
    seen="${seen}:${cand}"
    if test_node_candidate "$cand"; then
      return 0
    fi
  done
  return 1
}

print_missing_node_help() {
  echo "" >&2
  echo "Could not start OEE Monitor because Node.js 22.5+ (with built-in node:sqlite) is required." >&2
  if [ "${#CHECKED_NODES[@]}" -gt 0 ]; then
    echo "Checked Node executables: ${CHECKED_NODES[*]}" >&2
  fi
  echo "" >&2
  echo "Options for Linux:" >&2
  echo "  1. Download portable Node.js 24 LTS (no sudo required):" >&2
  echo "       \"$SCRIPT_DIR/scripts/install-node-linux.sh\"" >&2
  echo "  2. Install Node.js 24 LTS system-wide (e.g. NodeSource, nvm, fnm, or distro packages)" >&2
  echo "  3. For offline Linux machines, copy a portable Node.js 24 LTS 'node' binary into:" >&2
  echo "       \"$SCRIPT_DIR/runtime/bin/node\"" >&2
  echo "Then run ./start-oee-monitor.sh again." >&2
}

if ! find_compatible_node; then
  INSTALLER="$SCRIPT_DIR/scripts/install-node-linux.sh"
  if [ -x "$INSTALLER" ] || [ -f "$INSTALLER" ]; then
    SHOULD_INSTALL=0
    if [ "$AUTO_INSTALL_NODE" -eq 1 ]; then
      SHOULD_INSTALL=1
    elif [ -t 0 ]; then
      echo "===================================================================="
      echo " OEE Monitor needs Node.js 22.5+ (with built-in SQLite)."
      echo " It was not found on this machine (or the installed version is older)."
      echo ""
      echo " This launcher can download official portable Node.js 24 LTS into:"
      echo "   $SCRIPT_DIR/runtime/bin/node"
      echo " No root/sudo privileges or system-wide changes are required."
      echo "===================================================================="
      echo ""
      read -r -p "Press Enter (or Y) to download automatically, or N to cancel: " INSTALL_CHOICE || INSTALL_CHOICE="N"
      case "${INSTALL_CHOICE:-Y}" in
        Y|y|yes|YES) SHOULD_INSTALL=1 ;;
        *) SHOULD_INSTALL=0 ;;
      esac
    fi

    if [ "$SHOULD_INSTALL" -eq 1 ]; then
      echo ""
      if bash "$INSTALLER" --target-dir "$SCRIPT_DIR/runtime"; then
        test_node_candidate "$SCRIPT_DIR/runtime/bin/node" || true
      fi
    fi
  fi
fi

if [ -z "$NODE_BIN" ]; then
  print_missing_node_help
  exit 1
fi

SERVER_ARGS=()
case "$OPEN_MODE" in
  force)
    SERVER_ARGS+=(--open)
    ;;
  never)
    SERVER_ARGS+=(--no-open)
    ;;
  auto)
    if [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && [ -z "${INVOCATION_ID:-}" ]; then
      SERVER_ARGS+=(--open)
    fi
    ;;
esac

NODE_VER="$("$NODE_BIN" -v 2>/dev/null || echo "unknown")"
echo "Starting OEE Monitor..."
echo "Runtime: $NODE_BIN ($NODE_VER)"
echo ""

cd "$SCRIPT_DIR"
exec "$NODE_BIN" ${NODE_FLAGS[@]+"${NODE_FLAGS[@]}"} "$SERVER_FILE" ${SERVER_ARGS[@]+"${SERVER_ARGS[@]}"}
