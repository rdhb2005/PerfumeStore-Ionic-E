#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
TSC=./node_modules/.bin/tsc
if [[ ! -x "$TSC" ]]; then TSC=tsc; fi
# Un proyecto temporal evita cargar configuraciones y dependencias ajenas a las reglas.
cp src/app/services/reglas-contexto.ts "$TMP/reglas-contexto.ts"
mkdir -p "$TMP/config" "$TMP/models" "$TMP/services"
mv "$TMP/reglas-contexto.ts" "$TMP/services/"
cp src/app/config/contexto.config.ts "$TMP/config/"
cp src/app/models/contexto.model.ts "$TMP/models/"
printf '%s\n' '{"compilerOptions":{"strict":true,"target":"ES2022","module":"CommonJS","outDir":"out","types":[]},"include":["services/**/*.ts","config/**/*.ts","models/**/*.ts"]}' > "$TMP/tsconfig.json"
"$TSC" -p "$TMP/tsconfig.json"
node tests/contexto.test.cjs "$TMP/out/services/reglas-contexto.js"
