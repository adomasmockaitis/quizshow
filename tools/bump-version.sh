#!/usr/bin/env bash
# Vor jedem Veröffentlichen ausführen: setzt eine neue Versionsnummer in
# index.html und handy.html (für CSS/JS) und version.json. Dadurch holen sich alle
# Browser beim nächsten Öffnen automatisch die neue Version.
set -e
cd "$(dirname "$0")/.."
V=$(date +%Y%m%d-%H%M%S)
sed -i -E "s/(APP_VERSION = \")[^\"]*(\")/\1$V\2/; s/([a-z]+\.css\?v=)[^\"]*/\1$V/g; s/([a-z]+\.js\?v=)[^\"]*/\1$V/g" index.html handy.html
printf '{"v":"%s"}\n' "$V" > version.json
echo "Version $V"
