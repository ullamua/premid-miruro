#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
KIT="$HOME/Storage/Projects/PreMiD-Activities"

if [ ! -d "$KIT/.git" ]; then
    git clone --depth 1 https://github.com/PreMiD/Activities.git "$KIT"
    (cd "$KIT" && npm install --no-audit --no-fund)
fi

if grep -q DISCORD_APPLICATION_ID "$HERE/Miruro/presence.ts"; then
    echo "Set your Discord Application ID in Miruro/presence.ts first."
    exit 1
fi

rm -rf "$KIT/websites/M/Miruro"
mkdir -p "$KIT/websites/M"
cp -r "$HERE/Miruro" "$KIT/websites/M/Miruro"
rm -rf "$KIT/websites/M/Miruro/dist"

(cd "$KIT" && npx pmd build Miruro --zip)

mkdir -p "$HERE/dist"
cp "$KIT/websites/M/Miruro/dist/Miruro.zip" "$HERE/dist/Miruro.zip"
echo "Built: $HERE/dist/Miruro.zip"
