#!/usr/bin/env bash
set -euo pipefail

# Migrate /var/www/nextjs to a remote VM via rsync or tarball
# Usage:
#   ./scripts/migrate_project.sh rsync <user>@<vm>:/var/www/nextjs/
#   ./scripts/migrate_project.sh tar   <user>@<vm>:/var/www/

MODE=${1:-}
TARGET=${2:-}
SRC=/var/www/nextjs

if [[ -z "$MODE" || -z "$TARGET" ]]; then
  echo "Usage: $0 {rsync|tar} <user@host:/path>" >&2
  exit 2
fi

case "$MODE" in
  rsync)
    rsync -avz --delete "$SRC/" "$TARGET" ;;
  tar)
    ARCHIVE="nextjs-$(date +%F).tar.gz"
    tar -C /var/www -czf "$ARCHIVE" nextjs
    scp "$ARCHIVE" "$TARGET"
    echo "Uploaded $ARCHIVE to $TARGET"
    ;;
  *)
    echo "Unknown mode: $MODE" >&2
    exit 2 ;;
 esac
