set -euo pipefail
tools=${BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/35.0.0}
platform=${ANDROID_JAR:-${ANDROID_HOME:-}/platforms/android-35/android.jar}
signing=${SIGNING_DIR:-$HOME/.local/share/islet-signing}
mkdir -p work/classes
if [[ ! -e $signing ]]; then
  (
    umask 077
    mkdir -p "$signing"
    openssl req -newkey rsa:3072 -nodes -x509 -days 10000 -subj '/CN=Islet Games/' -keyout /dev/stdout -out "$signing/cert.pem" 2>/dev/null | openssl pkcs8 -topk8 -nocrypt -outform DER -out "$signing/key.pk8"
  )
fi
javac --release 8 -classpath "$platform" -d work/classes MainActivity.java
"$tools/d8" --lib "$platform" --min-api 26 --output work work/classes/games/islet/*.class
for game in ReefRunner PocketRally SkyPost TideClub IsletArcade; do
  folder=work/$game
  mkdir -p "$folder/assets" "$folder/res/drawable"
  cp "dist/$game.html" "$folder/assets/index.html"
  cp work/classes.dex "$folder/"
  if [[ $game == ReefRunner ]]; then
    label='Reef Runner'; color='#067094'; mark='<ellipse cx="128" cy="146" rx="100" ry="62" fill="#ffbd28"/><rect x="104" y="57" width="48" height="40" fill="#ffbd28"/><circle cx="154" cy="141" r="43" fill="#17334b"/><circle cx="154" cy="141" r="31" fill="#6cd9f9"/>'
  elif [[ $game == IsletArcade ]]; then
    label='Islet Arcade'; color='#163856'; mark='<rect x="44" y="44" width="78" height="78" rx="16" fill="#ffb635"/><rect x="134" y="44" width="78" height="78" rx="16" fill="#25dfa1"/><rect x="44" y="134" width="78" height="78" rx="16" fill="#ff5a3e"/><rect x="134" y="134" width="78" height="78" rx="16" fill="#70bfff"/>'
  elif [[ $game == SkyPost ]]; then
    label='Sky Post'; color='#8476ce'; mark='<path fill="#ffcd40" d="M34 92L223 44 137 214 114 138Z"/><path fill="#fff3de" d="M34 92L223 44 114 138Z"/>'
  elif [[ $game == TideClub ]]; then
    label='Tide Club'; color='#038ca8'; mark='<path fill="#ffbc31" d="M117 69V160H43Z"/><path fill="#fffaea" d="M130 34V160H214Z"/><path fill="#ff5433" d="M37 171H220L186 208H72Z"/>'
  else
    label='Pocket Rally'; color='#2b9179'; mark='<rect x="40" y="69" width="176" height="123" rx="22" fill="#ff5b35"/><rect x="53" y="81" width="150" height="53" rx="10" fill="#17334b"/><circle cx="75" cy="191" r="23" fill="#17334b"/><circle cx="181" cy="191" r="23" fill="#17334b"/><rect x="57" y="52" width="142" height="20" fill="#ffeaaf"/>'
  fi
  printf '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="%s"/>%s</svg>' "$color" "$mark" | rsvg-convert -o "$folder/res/drawable/icon.png"
  cat > "$folder/AndroidManifest.xml" <<XML
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="games.islet.${game,,}" android:versionCode="20300" android:versionName="2.3.0">
  <uses-permission android:name="android.permission.INTERNET"/>
  <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="35"/>
  <uses-feature android:glEsVersion="0x00030000" android:required="true"/>
  <application android:label="$label" android:icon="@drawable/icon" android:hardwareAccelerated="true" android:theme="@android:style/Theme.Material.NoActionBar.Fullscreen">
    <activity android:name="games.islet.MainActivity" android:screenOrientation="sensorLandscape" android:configChanges="orientation|screenSize|keyboardHidden" android:exported="true">
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
    </activity>
  </application>
</manifest>
XML
  "$tools/aapt" package -f -M "$folder/AndroidManifest.xml" -S "$folder/res" -A "$folder/assets" -I "$platform" -F "$folder/base.apk"
  (cd "$folder"; zip -q base.apk classes.dex)
  "$tools/zipalign" -f 4 "$folder/base.apk" "$folder/aligned.apk"
  "$tools/apksigner" sign --key "$signing/key.pk8" --cert "$signing/cert.pem" --out "dist/$game.apk" "$folder/aligned.apk"
  "$tools/apksigner" verify --verbose "dist/$game.apk"
done
