#!/usr/bin/env bash
set -euo pipefail

# Official portable Node.js 24 LTS (or 22 LTS fallback) installer for Linux.
# Downloads directly from https://nodejs.org/dist/, verifies SHA-256, and
# installs into ./runtime/bin/node without root privileges or system changes.

SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done
SCRIPT_DIR="$(cd -P "$(dirname -- "$SOURCE")" && pwd)"
PROJECT_DIR="$(cd -P "$SCRIPT_DIR/.." && pwd)"
TARGET_DIR="$PROJECT_DIR/runtime"

usage() {
  cat <<'EOF'
Usage: ./scripts/install-node-linux.sh [OPTIONS]

Downloads official portable Node.js 24 LTS (with SHA-256 verification) for Linux
into ./runtime/bin/node. No root/sudo privileges are required.

Options:
  --target-dir <DIR>   Install portable Node.js into <DIR>/bin/node
                       (default: <oee-monitor>/runtime)
  -h, --help           Show this help message
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --target-dir)
      if [ "$#" -lt 2 ]; then
        echo "Error: --target-dir requires a directory argument." >&2
        exit 1
      fi
      TARGET_DIR="$2"
      shift 2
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

if [ "$(uname -s)" != "Linux" ]; then
  echo "Error: This installer is intended for Linux (detected $(uname -s))." >&2
  exit 1
fi

if command -v ldd >/dev/null 2>&1 && ldd --version 2>&1 | grep -qi musl; then
  echo "Warning: musl libc (e.g. Alpine Linux) detected." >&2
  echo "Official nodejs.org Linux binaries require glibc." >&2
  echo "On Alpine Linux, install Node.js 22+ via: sudo apk add nodejs" >&2
  exit 1
fi

RAW_ARCH="$(uname -m)"
case "$RAW_ARCH" in
  x86_64|amd64)  ARCH="x64" ;;
  aarch64|arm64) ARCH="arm64" ;;
  armv7l)        ARCH="armv7l" ;;
  ppc64le)       ARCH="ppc64le" ;;
  s390x)         ARCH="s390x" ;;
  *)
    echo "Error: Unsupported Linux CPU architecture '$RAW_ARCH'." >&2
    echo "Install Node.js 22.5+ manually from your distribution packages or https://nodejs.org" >&2
    exit 1
    ;;
esac

if command -v curl >/dev/null 2>&1; then
  DOWNLOADER="curl"
elif command -v wget >/dev/null 2>&1; then
  DOWNLOADER="wget"
else
  echo "Error: Neither 'curl' nor 'wget' is installed." >&2
  echo "Install curl (e.g. sudo apt install curl) or install Node.js 22.5+ manually." >&2
  exit 1
fi

if ! command -v tar >/dev/null 2>&1; then
  echo "Error: 'tar' is required to extract the portable Node.js archive." >&2
  exit 1
fi

if command -v sha256sum >/dev/null 2>&1; then
  SHA_CMD="sha256sum"
elif command -v shasum >/dev/null 2>&1; then
  SHA_CMD="shasum"
else
  echo "Error: Neither 'sha256sum' nor 'shasum' is available to verify download integrity." >&2
  exit 1
fi

if command -v xz >/dev/null 2>&1; then
  ARCHIVE_EXT="tar.xz"
  FILE_KEY="linux-${ARCH}-tar-xz"
  TAR_FLAG="-xJf"
else
  ARCHIVE_EXT="tar.gz"
  FILE_KEY="linux-${ARCH}-tar-gz"
  TAR_FLAG="-xzf"
fi

fetch_text() {
  local url="$1"
  if [ "$DOWNLOADER" = "curl" ]; then
    curl -fsSL --connect-timeout 20 --max-time 60 "$url"
  else
    wget -qO- --timeout=60 "$url"
  fi
}

download_file() {
  local url="$1"
  local dest="$2"
  if [ "$DOWNLOADER" = "curl" ]; then
    curl -fSL --progress-bar --connect-timeout 20 --max-time 300 -o "$dest" "$url"
  else
    wget --timeout=300 -O "$dest" "$url"
  fi
}

select_version() {
  local index_json="$1"
  local key="$2"

  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$index_json" | jq -r --arg key "$key" '
      ([.[] | select((.version | startswith("v24.")) and (.lts != false) and ((.files // []) | index($key)))]
       + [.[] | select((.version | startswith("v24.")) and ((.files // []) | index($key)))]
       + [.[] | select((.version | startswith("v22.")) and (.lts != false) and ((.files // []) | index($key)))])
      | .[0].version // empty
    '
    return
  fi

  if command -v python3 >/dev/null 2>&1; then
    printf '%s' "$index_json" | python3 -c '
import json, sys
key = sys.argv[1]
releases = json.load(sys.stdin)
for pred in (
    lambda r: r.get("version", "").startswith("v24.") and bool(r.get("lts")) and key in r.get("files", []),
    lambda r: r.get("version", "").startswith("v24.") and key in r.get("files", []),
    lambda r: r.get("version", "").startswith("v22.") and bool(r.get("lts")) and key in r.get("files", []),
):
    for rel in releases:
        if pred(rel):
            print(rel["version"])
            sys.exit(0)
' "$key"
    return
  fi

  # Pure POSIX awk fallback (nodejs.org index.json has one release object per line)
  printf '%s\n' "$index_json" | awk -v key="\"$key\"" '
    index($0, key) > 0 {
      if (match($0, /"version":"v[0-9]+\.[0-9]+\.[0-9]+"/)) {
        ver = substr($0, RSTART + 11, RLENGTH - 12)
        is_lts = (index($0, "\"lts\":false") == 0 && index($0, "\"lts\":") > 0)
        if (ver ~ /^v24\./ && is_lts && v24_lts == "") v24_lts = ver
        else if (ver ~ /^v24\./ && v24_any == "") v24_any = ver
        else if (ver ~ /^v22\./ && is_lts && v22_lts == "") v22_lts = ver
      }
    }
    END {
      if (v24_lts != "") print v24_lts
      else if (v24_any != "") print v24_any
      else if (v22_lts != "") print v22_lts
    }
  '
}

compute_sha256() {
  local file="$1"
  if [ "$SHA_CMD" = "sha256sum" ]; then
    sha256sum "$file" | awk '{print tolower($1)}'
  else
    shasum -a 256 "$file" | awk '{print tolower($1)}'
  fi
}

echo "Checking official nodejs.org releases for Linux ($ARCH)..."
INDEX_JSON="$(fetch_text "https://nodejs.org/dist/index.json")"
VER="$(select_version "$INDEX_JSON" "$FILE_KEY")"

if [ -z "$VER" ]; then
  echo "Error: Could not find a compatible Linux ($ARCH) Node.js 24/22 LTS package on nodejs.org." >&2
  exit 1
fi

ARCHIVE_NAME="node-${VER}-linux-${ARCH}.${ARCHIVE_EXT}"
BASE_URL="https://nodejs.org/dist/${VER}"
TEMP_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/oee-node-setup.XXXXXX")"
cleanup() {
  rm -rf "$TEMP_ROOT"
}
trap cleanup EXIT

echo "Fetching SHA-256 checksums for Node.js $VER..."
SHA_TEXT="$(fetch_text "${BASE_URL}/SHASUMS256.txt")"
EXPECTED_HASH="$(printf '%s\n' "$SHA_TEXT" | awk -v f="$ARCHIVE_NAME" '$2 == f || $2 == "*" f { print tolower($1); exit }')"
if [ -z "$EXPECTED_HASH" ] || ! [[ "$EXPECTED_HASH" =~ ^[0-9a-f]{64}$ ]]; then
  echo "Error: Could not find valid SHA-256 checksum for $ARCHIVE_NAME." >&2
  exit 1
fi

ARCHIVE_PATH="$TEMP_ROOT/$ARCHIVE_NAME"
echo "Downloading Node.js $VER (linux-$ARCH)..."
download_file "${BASE_URL}/${ARCHIVE_NAME}" "$ARCHIVE_PATH"

echo "Verifying SHA-256 checksum..."
ACTUAL_HASH="$(compute_sha256 "$ARCHIVE_PATH")"
if [ "$ACTUAL_HASH" != "$EXPECTED_HASH" ]; then
  echo "Error: SHA-256 verification failed for $ARCHIVE_NAME." >&2
  echo "  Expected: $EXPECTED_HASH" >&2
  echo "  Actual:   $ACTUAL_HASH" >&2
  exit 1
fi

echo "Extracting portable Node.js binary into $TARGET_DIR/bin/node..."
EXTRACT_DIR="$TEMP_ROOT/extracted"
mkdir -p "$EXTRACT_DIR"
NODE_MEMBER="node-${VER}-linux-${ARCH}/bin/node"
LICENSE_MEMBER="node-${VER}-linux-${ARCH}/LICENSE"
tar "$TAR_FLAG" "$ARCHIVE_PATH" -C "$EXTRACT_DIR" "$NODE_MEMBER" "$LICENSE_MEMBER"

if [ ! -f "$EXTRACT_DIR/$NODE_MEMBER" ]; then
  echo "Error: bin/node was not found inside $ARCHIVE_NAME." >&2
  exit 1
fi

mkdir -p "$TARGET_DIR/bin"
mv -f "$EXTRACT_DIR/$NODE_MEMBER" "$TARGET_DIR/bin/node"
chmod 755 "$TARGET_DIR/bin/node"
if [ -f "$EXTRACT_DIR/$LICENSE_MEMBER" ]; then
  mv -f "$EXTRACT_DIR/$LICENSE_MEMBER" "$TARGET_DIR/LICENSE"
fi

if ! "$TARGET_DIR/bin/node" -e "require('node:sqlite')" >/dev/null 2>&1 \
  && ! "$TARGET_DIR/bin/node" --experimental-sqlite -e "require('node:sqlite')" >/dev/null 2>&1; then
  echo "Error: Installed Node.js binary failed node:sqlite verification." >&2
  exit 1
fi

echo "Portable Node.js $VER ready at $TARGET_DIR/bin/node"
