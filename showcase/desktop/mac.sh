#!/usr/bin/env bash
# Ad hoc arm64 disk images. The 0.1.0 preview must use the driver-free release host.
set -euo pipefail
: "${GPUI:?Path to Fabric host}" "${JSI:?Path to libjsi.dylib}" "${HERMES:?Path to libhermesvm.dylib}"
version=${1:-0.1.0-dev}
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+(-dev)?$ ]]
cd "$(dirname "$0")"
build=$(mktemp -d)
trap 'rm -rf "$build"' EXIT
app="$build/UiContext Showcase.app"
contents="$app/Contents"
mkdir -p "$contents"/{MacOS,Resources,Frameworks}
cp "$GPUI" "$contents/MacOS/Showcase"
cp "$JSI" "$HERMES" "$contents/Frameworks/"
cp dist/index.hbc "$contents/Resources/index.bundle"
cp ../../LICENSE "$contents/Resources/LICENSE"
if [[ $version == 0.1.0 ]]; then
  LC_ALL=C grep -aFq 'this app was not built with --features test-driver' "$GPUI"
  if LC_ALL=C grep -aEq 'RN_GPUI_TEST_DRIVER_(TOKEN|PORT)' "$GPUI"; then exit 1; fi
  strip -S -x "$contents/MacOS/Showcase"
  cp "${NOTICES:?Third-party license inventory}" "$contents/Resources/ThirdPartyNotices.txt"
fi
for module in effect @effect/ui-native @react-native-gpui/core @react-native-gpui/hermes react-native react @formatjs/intl-*; do
  for dir in node_modules/$module; do
    mkdir -p "$contents/Resources/notices/${dir#node_modules/}"
    cp "$dir"/LICENSE* "$contents/Resources/notices/${dir#node_modules/}/"
  done
done
for file in "$contents"/{MacOS,Frameworks}/*; do
  chmod u+w "$file"
  lipo "$file" -verify_arch arm64
  while read -r path; do
    install_name_tool -delete_rpath "$path" "$file"
  done < <(otool -l "$file" | awk '/cmd LC_RPATH/{getline; getline; if ($2 ~ /^\//) print $2}')
  codesign --force --sign - "$file"
done
plutil -create xml1 "$contents/Info.plist"
for pair in CFBundleExecutable:Showcase CFBundleIdentifier:io.unknownlab.uicontext.showcase CFBundlePackageType:APPL CFBundleVersion:"${version%-dev}"; do
  plutil -insert "${pair%%:*}" -string "${pair#*:}" "$contents/Info.plist"
done
plutil -insert CFBundleShortVersionString -string "${version%-dev}" "$contents/Info.plist"
if [[ $version == 0.1.0 ]]; then
  if LC_ALL=C grep -rlF "$HOME/" "$contents"; then echo 'Local paths in preview' >&2; exit 1; fi
fi
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
hdiutil create -ov -format UDZO -volname 'UiContext Showcase' -srcfolder "$build" "dist/uicontext-showcase-$version-desktop-macos-arm64.dmg"
