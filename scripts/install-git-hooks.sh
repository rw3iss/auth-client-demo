#!/usr/bin/env bash
# Install repo git hooks into .git/hooks.
# Idempotent — safe to run on every npm install (wired via "prepare" script).

set -e

HOOK_SRC_DIR="$(cd "$(dirname "$0")/git-hooks" && pwd)"
GIT_DIR="$(git rev-parse --git-dir 2>/dev/null || true)"

if [ -z "$GIT_DIR" ]; then
    # Not in a git checkout (e.g. published tarball). Nothing to install.
    exit 0
fi

HOOK_DEST_DIR="$GIT_DIR/hooks"
mkdir -p "$HOOK_DEST_DIR"

for hook in "$HOOK_SRC_DIR"/*; do
    name=$(basename "$hook")
    dest="$HOOK_DEST_DIR/$name"
    cp "$hook" "$dest"
    chmod +x "$dest"
    echo "[install-git-hooks] $name installed"
done
