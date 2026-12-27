# The Android app

One full-screen window (`android/app/src/main/java/com/soggyspoon/game/`) showing the finished web files from `dist/`. No third-party libraries. It works on Android 8 and later.

## Put it on a phone or tablet

1. Copy `soggy-spoon-<version>.apk` to the device, by USB cable, email or a cloud drive.
2. Tap the file. Android asks whether to allow installs from the app you opened it with. Allow it for that app, then go back.
3. Tap Install, then Open. If Play Protect says it doesn't know the app, choose More details, then Install anyway. It says this about any app that isn't from the store.

A newer APK installs over the old one and keeps the save, as long as both were signed with the same key. With a cable and developer mode on, `adb install -r <file>` does the same.

## Build it

You need Node 22+, a Java 17+ JDK and the Android SDK with platform 36.

```
export ANDROID_HOME=/path/to/Android/Sdk
export SOGGY_KEYS=/path/to/signing-folder   # optional: key.properties and the keystore
npm run android
```

The APK lands in `android/build/`. The script stops if the finished app asks for any network permission. Without `SOGGY_KEYS` it signs with the computer's own debug key. The real key is never in this repo: lose it and updates can't install over the old app.

### On GitHub

The `apk` workflow does the same build for every pull request and every push to main. The APK is under Artifacts on the run's page for 30 days, where anyone signed in to GitHub can download it.

- On main it is signed with the real key, read from two repository secrets: `SOGGY_KEY_FILE` (the `.p12` file as base64) and `SOGGY_KEY_PASSWORD`. The run fails if the certificate isn't the one earlier copies carry.
- Without the secrets, and on pull requests, the file name ends in `-test-key` and it won't install over a real copy.
- To prepare a release, choose Run workflow on main and tick the draft release box. The draft is hidden from the public until someone opens it and presses Publish.

`node tools/make-app-icon.mjs` redraws the icon and splash from the game's own model of Dabs.

## Decisions

- **No internet permission.** The only permission is vibration. WebView usage reports and Safe Browsing lookups are off too.
- **Phones stay upright; tablets and unfolded phones turn freely.** Turning never reloads the game. Split screen is off on phones because half a phone is too small to spot food in.
- **Full screen.** Swipe from an edge to see the clock and battery. Camera holes are avoided.
- **Tub drags beat the edge swipe.** While a tub is open, Android's back swipe is off beside the tub, so tilting can't leave the level. It still works above and below.
- **Back** closes a panel, pauses a tub or leaves a screen. On the boat it steps out of the app without closing it.
- **Save.** Written to the app's own storage in one safe step. Android's own backup may copy that one file to the owner's Google account or new phone; nothing else leaves the device.
- **System text size is ignored**, because larger text would push the helpers off a small screen.
