#!/usr/bin/env bash
# Build an unsigned offline APK. Never use the Expo template's debug signing fallback.
set -euo pipefail
: "${ANDROID_HOME:?Android SDK required}"
cd "$(dirname "$0")"
out="$PWD/dist"
mkdir -p "$out"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/showcase/android"
cp -R ../../src ../../LICENSE "$work/"
cp -R ../shared "$work/showcase/"
cp app.json main.ts metro.config.mjs package.json bun.lock "$work/showcase/android/"
cd "$work/showcase/android"
bun install --ignore-scripts --frozen-lockfile
# The release prebundler resolves imports from src/ and shared/ before Metro.
ln -s "$PWD/node_modules" "$work/node_modules"
export NODE_ENV=production EXPO_NO_TELEMETRY=1
node_modules/.bin/expo prebuild --no-install --platform android --template "$PWD/node_modules/expo/template.tgz"
notices=android/app/src/main/assets/notices
mkdir -p "$notices"
cp ../../LICENSE "$notices/"
for dir in node_modules/{effect,@effect/ui-native,react,react-native,expo,@formatjs/intl-*}; do
  mkdir -p "$notices/${dir#node_modules/}"
  cp "$dir"/LICENSE* "$notices/${dir#node_modules/}/"
done
cd android
# Apply after the generated DSL and before variant creation. Fail if a signed output is produced.
printf '\nandroidComponents.finalizeDsl { dsl -> dsl.buildTypes.release.signingConfig = null }\n' >> app/build.gradle
./gradlew --no-daemon --max-workers=2 :app:assembleRelease
apk=app/build/outputs/apk/release/app-release-unsigned.apk
unzip -tq "$apk"
unzip -Z1 "$apk" > "$work/entries"
grep -Fxq 'assets/index.android.bundle' "$work/entries"
for abi in arm64-v8a armeabi-v7a x86 x86_64; do grep -q "^lib/$abi/" "$work/entries"; done
bun "$out/../check.ts" "$apk"
cp "$apk" "$out/uicontext-showcase-0.1.0-dev-native-android-universal.apk"
