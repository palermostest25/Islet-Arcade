# Islet Arcade 2.3 — The Bell Below

**[Download The Bell Below for Android](downloads/ReefRunner.apk)** · **[Standalone browser game](https://github.com/palermostest25/Islet-Arcade/releases/latest/download/The-Bell-Below.html)**

The submarine adventure opens directly in Reef Runner. In the collection, choose Reef Runner, then Begin voyage. No network, registration or currency required for the story. The standalone HTML file runs offline in a WebGL 2 browser after download.

![The Bell Below: instruments and the lighthouse from the helm](assets/needle-sound.webp)

**[Latest release](https://github.com/palermostest25/Islet-Arcade/releases/latest)** · [Self-host with Docker or LXC](HOSTING.md)

Windows, Linux and macOS desktop apps are distributed as ZIP files. Choose x64 for Intel/AMD or arm64 for Apple Silicon and ARM computers. Extract before opening. Desktop builds are not publisher-signed or notarized; if your OS blocks one, use the Web ZIP instead. On iPhone/iPad, open the hosted site in Safari and choose Share → Add to Home Screen. There is no native iOS IPA.

**[Android: all four games](downloads/IsletArcade.apk)** · **[PC: browser collection](downloads/IsletArcade-PC.zip)**

For Android, download the APK and open it in Files. For PC, extract the ZIP and open `IsletArcade.html` in a WebGL 2 browser. On GitHub, use **Download raw file** on the file page.

Individual Android downloads: [Pocket Rally](downloads/PocketRally.apk) · [Reef Runner](downloads/ReefRunner.apk) · [Sky Post](downloads/SkyPost.apk) · [Tide Club](downloads/TideClub.apk)

Four offline-capable 3D games with sixteen classic trips each, free roam and generated challenges. All classic trips are open immediately. Best times save separately by game and difficulty in local storage where available. There are no accounts, ads or purchases.

**Online race:** Choose the same game on two devices. Create a room, share the six-character code and have your friend join. Both players press Ready. The host sets difficulty; your rival appears in cyan. This mode needs a running server. Hosted games automatically connect to their own origin. Downloaded builds default to `https://arcade.denby.dev` and accept another HTTPS server in the lobby. The default address only works once the owner has deployed the service. All solo and pass-and-play modes work without it.

- **Pocket Rally**: driving, drifting, jumps and duckling rescue.
- **Reef Runner**: The Bell Below, a solo exploration story, plus the original arcade modes under Classic trips.
- **Sky Post**: flying, parcel drops, aerobatics and balloon spotting. The plane cruises automatically. Pull back on the stick to slow down. Use E/Q to climb or descend.
- **Tide Club**: sailing, fishing, rescues and cargo. Use E/Q to trim to port or starboard, or release both for centre. Slow down near fish, cast and wait for the bite before reeling in.

**Endless** generates routes from codes 1–999999999. Daily uses the UTC date as a code. Share game, difficulty, pilot and code to race a friend on equivalent settings. Shuffle creates another route; Next trip advances the number. Courses remix a finite set of objectives and conditions. Pass & play is local: player two races a translucent replay of player one on the same device. The ghost lasts for that match only.

**Garage** changes pilot, paint and difficulty. Graphics offers Battery, Balanced, High and PC Ultra. Ultra uses 125% rendering, longer visibility, 2048px shadows, water effects and bloom on GPUs supporting floating-point render targets. Use a hardware-accelerated browser and reduce resolution, shadows or bloom if performance drops. Lighting, field of view and sound can be adjusted separately.

## The Bell Below

Surface alongside Needle Light’s red hut and use Inspect. Follow the bearing, not the camera angle. Stop accelerating to slow down and rotate in place. A surface radio only works with the mast up. The chart lets you override the story bearing, review clues in the log, and see the calf’s location. Select Story course to restore the objective. The three optional sites change your equipment or the available endings. After the broadcast, keep exploring without a timer.

**Helm** (V or click the right stick) puts you behind the instruments. The brass dials measure depth and speed, and the central scope shows terrain within 150 m. Gold marks your target, pink the calf; distant contacts sit on the rim. Switch to Chase to see the sub again.

**Blackglass** opens via the Listening Lock after the rescue. The second basin has its own chart and ten sites. Restore the west and east circuits in either order. The return lift is at the south end. If the sample goes dormant, dive past 100 m, away from a station, and use sonar. When the bell is dealt with, return to Cable House for the final broadcast.

**Night Watch** unlocks after the ending. Pause in Needle Sound and accept a search. Pulse sonar for range, direction relative to the bow, and depth. Find the flashing research drone, hook it and surface by the lighthouse. No timer or minimum score. Stand down in the shift log to go back to free exploration.

**Lens** opens a first-person wildlife camera in the upper basin. Steer with the right stick, drag, or use the arrows. When a species name appears, press Snap. Chart → Album lists habitats and retains one picture of each species, even when starting over. Photos and the voyage autosave use local device storage; clearing it removes them. The adventure uses adaptive music and story lighting, plus the garage’s resolution, adaptive scaling, light override, view distance, shadows, field of view, volume, paint, handling and difficulty settings. Bloom applies only to the classic modes.

## Controller

Connect a standard Xbox-style controller and press a button to activate it. D-pad or left stick navigates menus; A selects, B backs out where available. Use left/right on sliders. In play, steer with the left stick, use RT/LT for forward/reverse or push the stick vertically, look with the right stick, press A for the context action and Menu to pause. RB/LB control rise/dive, boost/slide or port/starboard. In The Bell Below, X calls, Y opens the chart and B toggles the lens (keyboard: Space, M and C). Tap the screen to restore touch controls. The APK forwards Android gamepad input; browsers and desktop apps use the Gamepad API. In a browser use HTTPS or localhost for controller access. Room code entry still uses a keyboard.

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
