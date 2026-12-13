set -euo pipefail
mkdir -p release
for game in ReefRunner PocketRally SkyPost TideClub IsletArcade; do
  file="${APK_DIR:-dist}/$game.apk"
  unzip -p "$file" assets/index.html | cmp - "dist/$game.html"
  cp "$file" release/
done
zip -qj release/IsletArcade-Web.zip dist/*.html
zip -q release/IsletArcade-Server.zip *.js *.png index.html manifest.webmanifest package*.json Dockerfile .dockerignore compose.yaml islet-arcade.service HOSTING.md dist/*.html dist/*.png dist/sw.js dist/manifest.webmanifest
