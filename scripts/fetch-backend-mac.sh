#!/usr/bin/env bash
# Download the oobee backend zip for macOS packaging and verify its SHA-256
# against the sidecar published alongside the release. The backend is copied
# into the signed .app bundle by electron-forge, so we must not embed bytes
# whose integrity we haven't verified.
#
# Usage: BE_TAG=v0.11.16 scripts/fetch-backend-mac.sh [output_path]
# Defaults to <repo>/.backend/oobee-portable-mac.zip, the path forge.config.js
# embeds via `extraResource`. The verified digest is kept next to the zip as
# <output_path>.sha256 so forge can re-check the copy right before signing.
#
# The output directory must be private to the build user: a shared directory
# such as /tmp would let another local user swap the zip after verification.

set -euo pipefail

: "${BE_TAG:?BE_TAG must be set (e.g. v0.11.16)}"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_PATH="${1:-$REPO_ROOT/.backend/oobee-portable-mac.zip}"
OUT_DIR="$(dirname "$OUT_PATH")"
SIDECAR_PATH="${OUT_PATH}.sha256"

# Reject anything that isn't a plain release tag — this value is interpolated
# straight into the URL below, and the same value later flows through
# electron-forge into the app bundle.
if [[ ! "$BE_TAG" =~ ^[A-Za-z0-9._-]+$ ]] || [[ ${#BE_TAG} -gt 64 ]]; then
  echo "Rejected BE_TAG: must match ^[A-Za-z0-9._-]+$ and be <=64 chars" >&2
  exit 1
fi

if [[ ! -e "$OUT_DIR" && ! -L "$OUT_DIR" ]]; then
  mkdir -m 700 "$OUT_DIR"
fi
if [[ -L "$OUT_DIR" || ! -d "$OUT_DIR" || ! -O "$OUT_DIR" ]]; then
  echo "Refusing ${OUT_DIR}: must be a real directory owned by the build user" >&2
  exit 1
fi
if [[ -n "$(find "$OUT_DIR" -maxdepth 0 \( -perm -g+w -o -perm -o+w \))" ]]; then
  echo "Refusing ${OUT_DIR}: writable by group/other (use a private directory, not /tmp)" >&2
  exit 1
fi
for p in "$OUT_PATH" "$SIDECAR_PATH"; do
  if [[ -e "$p" || -L "$p" ]]; then
    echo "Refusing ${p}: already exists; remove it and re-run" >&2
    exit 1
  fi
done

URL="https://github.com/GovTechSG/oobee/releases/download/${BE_TAG}/oobee-portable-mac.zip"
SIDECAR_URL="${URL}.sha256"

fail() {
  echo "$1" >&2
  rm -f "$OUT_PATH" "$SIDECAR_PATH"
  exit 1
}

curl -fL --retry 3 --retry-connrefused -o "$OUT_PATH" "$URL"

if ! curl -fL --retry 3 --retry-connrefused -o "$SIDECAR_PATH" "$SIDECAR_URL"; then
  fail "Missing SHA-256 sidecar at ${SIDECAR_URL} — refusing to package unverified backend."
fi

EXPECTED="$(tr -d '[:space:]' < "$SIDECAR_PATH" | tr 'A-F' 'a-f')"
if [[ ! "$EXPECTED" =~ ^[0-9a-f]{64}$ ]]; then
  fail "Invalid SHA-256 digest from ${SIDECAR_URL}: $EXPECTED"
fi

ACTUAL="$(shasum -a 256 "$OUT_PATH" | awk '{ print $1 }' | tr 'A-F' 'a-f')"
if [[ "$ACTUAL" != "$EXPECTED" ]]; then
  fail "SHA-256 mismatch for ${OUT_PATH}: expected $EXPECTED, got $ACTUAL"
fi

printf '%s\n' "$ACTUAL" > "$SIDECAR_PATH"
echo "Verified ${OUT_PATH} (sha256=${ACTUAL})"
