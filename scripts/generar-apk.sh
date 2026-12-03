#!/usr/bin/env bash
# Genera un APK debug instalable, sin usar el botón Run de Android Studio.
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
if [[ -f android/local.properties ]]; then
  LOCAL_SDK=$(sed -n 's/^sdk.dir=//p' android/local.properties | tail -n 1)
  if [[ -n "$LOCAL_SDK" && -d "$LOCAL_SDK" ]]; then SDK="$LOCAL_SDK"; fi
fi
[[ -d "$SDK/build-tools" ]] || { echo 'No se encontraron las herramientas del SDK.' >&2; exit 1; }
if [[ ! -d www ]]; then echo 'Ejecuta primero bash scripts/preparar-android.sh' >&2; exit 1; fi
chmod +x android/gradlew
(cd android && ./gradlew --no-daemon clean :app:assembleDebug)
APK="$PWD/android/app/build/outputs/apk/debug/app-debug.apk"
[[ -s "$APK" ]] || { echo 'No se encontró el APK generado.' >&2; exit 1; }
# Se escoge una versión instalada que incluya las dos herramientas necesarias.
TOOLS=''
while IFS= read -r candidate; do
  if [[ -x "$candidate/apksigner" && -x "$candidate/aapt" ]]; then TOOLS="$candidate"; break; fi
done < <(find "$SDK/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -r)
[[ -n "$TOOLS" ]] || { echo 'No se encontró apksigner/aapt en build-tools.' >&2; exit 1; }
unzip -tq "$APK"
"$TOOLS/apksigner" verify --verbose --print-certs "$APK"
MANIFEST=$("$TOOLS/aapt" dump xmltree "$APK" AndroidManifest.xml)
# Se rechaza un APK marcado exclusivamente para pruebas.
if printf '%s\n' "$MANIFEST" | grep -E 'android:testOnly' | grep -Eqi '0xffffffff|0x1([[:space:]]|$)|=true'; then
  echo 'El APK está marcado testOnly; no se copiará al escritorio.' >&2
  exit 1
fi
BADGING=$("$TOOLS/aapt" dump badging "$APK")
printf '%s\n' "$BADGING" | grep -E '^package:|^sdkVersion:|^targetSdkVersion:|^native-code:'
if ! printf '%s\n' "$BADGING" | grep -Eq "^package:.*name='com\.perfumestore\.app'.*versionCode='3'"; then
  echo 'El APK no corresponde a PerfumeStore versión 1.2.' >&2
  exit 1
fi
DEST="$HOME/Desktop/PerfumeStore_Contexto_v1.2.apk"
cp "$APK" "$DEST"
shasum -a 256 "$DEST"
printf '\nAPK verificado: %s\n' "$DEST"
open -R "$DEST"
