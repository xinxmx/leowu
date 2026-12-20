#!/usr/bin/env bash
# Usage: scripts/deploy-hosting.sh [full]
# Uploads the built site to CloudBase hosting. Media files are compared with the
# live site by size and only missing or changed ones are uploaded.
set -euo pipefail

ENV_ID=tasty-mite-d6g9tuxq44bd9d4c2
SITE=https://tasty-mite-d6g9tuxq44bd9d4c2-1329958567.tcloudbaseapp.com/leowu

up() {
  timeout 300 tcb hosting deploy "$1" "$2" -e "$ENV_ID" --concurrency 4 --retry-count 3
}

if [ "${1:-}" = "full" ]; then
  up dist/assets /leowu/assets
else
  up dist/assets/index-hmw702nq.js /leowu/assets/index-hmw702nq.js
fi
up dist/data/archive.json /leowu/data/archive.json

for f in dist/data/media/*; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  [ "$name" = ".gitkeep" ] && continue
  local_size=$(stat -c%s "$f")
  remote_size=$(curl -sIL --max-time 20 "$SITE/data/media/$name" \
    | tr -d '\r' | awk 'tolower($1)=="content-length:"{v=$2} END{print v}')
  if [ "$remote_size" != "$local_size" ]; then
    echo "upload $name ($local_size bytes, remote ${remote_size:-none})"
    up "$f" "/leowu/data/media/$name"
  fi
done

for icon in favicon-32.png icon-192.png apple-touch-icon.png; do
  up "dist/$icon" "/leowu/$icon"
done

up dist/index.html /leowu/index.html
