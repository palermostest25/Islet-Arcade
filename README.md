# Islet Arcade 2.1

**[Latest release](https://github.com/palermostest25/Islet-Arcade/releases/latest)** · [Self-host with Docker or LXC](HOSTING.md)

Windows, Linux and macOS desktop apps are distributed as ZIP files. Choose x64 for Intel/AMD or arm64 for Apple Silicon and ARM computers. Extract before opening. Desktop builds are not publisher-signed or notarized; if your OS blocks one, use the Web ZIP instead. On iPhone/iPad, open the hosted site in Safari and choose Share → Add to Home Screen. There is no native iOS IPA.

**[Android: all four games](downloads/IsletArcade.apk)** · **[PC: browser collection](downloads/IsletArcade-PC.zip)**

For Android, download the APK and open it in Files. For PC, extract the ZIP and open `IsletArcade.html` in a WebGL 2 browser. On GitHub, use **Download raw file** on the file page.

Individual Android downloads: [Pocket Rally](downloads/PocketRally.apk) · [Reef Runner](downloads/ReefRunner.apk) · [Sky Post](downloads/SkyPost.apk) · [Tide Club](downloads/TideClub.apk)

Four offline-capable 3D games with sixteen trips each, free roam and generated challenges. Everything is open immediately. Best times save separately by game and difficulty in local storage where available. There are no accounts, ads or purchases.

**Online race:** Choose the same game on two devices. Create a room, share the six-character code and have your friend join. Both players press Ready. The host sets difficulty; your rival appears in cyan. This mode needs a running server. Hosted games automatically connect to their own origin. Downloaded builds default to `https://arcade.denby.dev` and accept another HTTPS server in the lobby. The default address only works once the owner has deployed the service. All solo and pass-and-play modes work without it.

- **Pocket Rally**: driving, drifting, jumps and duckling rescue.
- **Reef Runner**: submarine salvage, sonar searches and reef rescues.
- **Sky Post**: flying, parcel drops, aerobatics and balloon spotting. The plane cruises automatically. Pull back on the stick to slow down. Use E/Q to climb or descend.
- **Tide Club**: sailing, fishing, rescues and cargo. Use E/Q to trim to port or starboard, or release both for centre. Slow down near fish, cast and wait for the bite before reeling in.

**Endless** generates routes from codes 1–999999999. Daily uses the UTC date as a code. Share game, difficulty, pilot and code to race a friend on equivalent settings. Shuffle creates another route; Next trip advances the number. Courses remix a finite set of objectives and conditions. Pass & play is local: player two races a translucent replay of player one on the same device. The ghost lasts for that match only.

**Garage** changes pilot, paint and difficulty. Graphics offers Battery, Balanced, High and PC Ultra. Ultra uses 125% rendering, longer visibility, 2048px shadows, water effects and bloom on GPUs supporting floating-point render targets. Use a hardware-accelerated browser and reduce resolution, shadows or bloom if performance drops. Lighting, field of view and sound can be adjusted separately.

## Play

- Android: open `dist/IsletArcade.apk` in Files for the full collection, or install individual APKs. All five packages can coexist. Arcade settings are shared between its four games; standalone apps have independent saves. The original two apps retain their package names and signing identity. Android 8+ with a modern WebView and working WebGL 2 is required. These are locally signed builds, not Play Store packages.
- Other platforms: open each standalone `dist/*.html` in a WebGL 2 browser. If local HTML execution is restricted, serve `dist` as a static website. On iOS/iPadOS open the hosted page in Safari rather than Files preview. For a local desktop server run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` and visit localhost:8080.
- Drag the stick forward/backward to move and sideways to turn. Drag elsewhere to look around. The arrow is relative to the vehicle's nose. Follow the distance and depth hints. Tap pause to restart or switch trips. Free roam has no timer; call nearby wildlife to follow you.
- Keyboard: WASD or arrows, F for the context action, Escape to pause. Reef Runner: E rises, Q dives. Pocket Rally: Shift boosts, Space drifts.
- The FPS counter shows actual rendered frames. Resolution adapts to load; performance depends on the GPU, WebView and device. No 60 FPS guarantee.

## Build

Use Node.js 20+ and `npm ci` followed by `npm run build`. Assets and licenses are bundled into each HTML file. For APKs, install JDK 21, Android platform 35 and build-tools 35.0.0, `rsvg-convert`, OpenSSL and zip. Set `ANDROID_HOME` or provide `BUILD_TOOLS` (directory) and `ANDROID_JAR` (file), then run `npm run android` on Linux.

The first Android build creates an app-specific private key under `~/.local/share/islet-signing` unless `SIGNING_DIR` is supplied. Keep this directory private and back it up securely; Android updates need the same key and a higher version code. Never distribute the key.

## Publishing

GitHub Actions builds on pushes to main, pull requests, version tags and manual runs. Non-tag Android artifacts use a temporary build key and cannot update installed release APKs. The release signing key stays off GitHub. Desktop builds use `npm ci --prefix desktop` followed by `node desktop/build.mjs linux x64` (or `win32` / `darwin`, `arm64`; build macOS on a Mac).

For a new version, update both package versions and lockfiles, bump the Android version name and code in `android.sh`, then on the signing host run `npm ci && npm run android && npm run package`. Copy `dist/*.apk` to `downloads/` and `release/IsletArcade-Web.zip` to `downloads/IsletArcade-PC.zip`. Commit, push main, then push a matching `vMAJOR.MINOR.PATCH` tag. The workflow checks the pinned APK signing certificate and the embedded games against the fresh build before publishing the five signed APKs, web and server archives, desktop apps and checksums. Only push release tags on reviewed commits.
