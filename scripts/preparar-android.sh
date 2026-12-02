#!/usr/bin/env bash
# Prepara los recursos web y abre el proyecto nativo en Android Studio.
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
if [[ ! -d "$SDK/platforms" ]]; then
  printf 'No se encontró el SDK de Android en %s. Configura ANDROID_HOME.\n' "$SDK" >&2
  exit 1
fi
# Se conserva la configuración local existente; no se distribuye por Git.
if [[ ! -f android/local.properties ]] || ! grep -q '^sdk.dir=' android/local.properties; then
  printf '\nsdk.dir=%s\n' "$SDK" >> android/local.properties
fi
npm install
npm ls @capacitor/motion --depth=0
ionic build
npx cap sync android
chmod +x android/gradlew
if ! npx cap open android; then
  open -a 'Android Studio' "$PWD/android"
fi
