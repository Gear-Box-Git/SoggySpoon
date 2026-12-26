#!/usr/bin/env bash
# Builds the installable app from scratch: web files, then the APK, then checks that it asks for no internet access.
# Needs Node 22+, a Java 17+ JDK and the Android SDK (ANDROID_HOME). Set SOGGY_KEYS to the folder with the signing key.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK folder}"
[ -d node_modules ] || npm ci
npm run build
if [ -z "${SOGGY_KEYS:-}" ]; then echo "SOGGY_KEYS is not set: signing with this computer's debug key. It won't install over a copy signed with the real key."; fi
(cd android && ./gradlew --quiet :app:assembleRelease)
mkdir -p android/build
apk="android/build/soggy-spoon-$(node -p "require('./package.json').version").apk"
cp android/app/build/outputs/apk/release/app-release.apk "$apk"
tools="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"
"$tools/apksigner" verify "$apk"
perms="$("$tools/aapt2" dump permissions "$apk")"
if grep -qiE 'INTERNET|NETWORK|AD_ID' <<<"$perms"; then echo "This build asks for network access, which it must never do:"; echo "$perms"; exit 1; fi
echo "$perms"
echo "Built $apk ($(du -h "$apk" | cut -f1))"
