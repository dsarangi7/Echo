# 课猫 Echo for Android

A Capacitor shell around the same Vite build as the website. Application id: `com.ayk.echo`.

The shell is Android-only. There is no iOS project in this change.

Colleagues install a release-signed APK (sideload or an internal share). Version **1.5.0** (`versionCode` 12). 1.5.0 adds the HSK 1 course. 1.4.0 added the puzzle trail and the free-trial offer. 1.3.0 added the new Home and tabs, word games, friends and Watch. 1.2.0 added Puzzles, Coach and Echo Plus (Google Play Billing through `@capgo/native-purchases`, see [echo-plus.md](echo-plus.md)) and handles the Back button (`@capacitor/app`). 1.1.0 was the redesign: ink-and-paper theme, the cat as a character with moods and seasonal outfits, a red seal stamp on Clear / Partial, tone-colored pinyin, haptics (`@capacitor/haptics`), and the Accurate voice model (Whisper base, bundled in the app only; Settings → Voice model). It packages the current website: Word decks (单词卡) in the top nav, including the Office words deck (办公词汇), plus the phone header, settings sheet, and thumb dock sit below the status bar (Capacitor `--safe-area-inset-*`, with `env(safe-area-inset-*)` when those variables are absent), a dismissible cat landing, Translate, Chinese practice with pinyin first, swipeable sentence cards, compact phone chrome, a matching tip that shows once, a victory sound and day streak, Settings Help (microphone tip and feedback email), and the daily reminder inside Settings. Install it over 1.0.5. The phone delivers local notifications while the app is closed:

- **Test meow** about one minute after the reminder is turned on, so a new install can be checked immediately.
- **Daily reminder** at the saved **phone-local** time. Title `课猫 Echo`, body `Time to practice. 该练一句了。`
- **Monday streak summary** on the phone's Monday at that same local time. Body `You practiced N days this week — keep the streak.` plus `这周你练了 N 天——保持连续打卡。`

`time` in `echo-practice-reminder` is 24-hour `HH:MM` on the device clock. Capacitor schedules it with `on: { hour, minute }`, which is already device-local. The app does **not** convert that clock to Asia/Shanghai. A phone set to China time still matches Shanghai wall time. A phone in another timezone rings at the time on that phone.

The **day count** is always the `Asia/Shanghai` calendar. The Monday sentence uses the Shanghai week that will have just ended when that local Monday alarm fires. Opening the app, or getting a Clear or Partial Say-it, rewrites that sentence.

The channel is `echo-practice-v2` (`IMPORTANCE_HIGH`, public visibility). 1.0.0 created `echo-practice` without a custom sound; Android will not change a channel's sound after it exists, so 1.0.1 uses a new channel. The sound is an original one-second meow, `res/raw/echo_meow.wav` (see `scripts/echo-meow.py`). Alarms set `allowWhileIdle` and require an exact alarm.

## Why 1.0.0 stayed silent

The 1.0.0 card saved `enabled: true` before `LocalNotifications.schedule` finished. If notification permission was missing, or Android 12+ refused exact alarms, `schedule` threw or fell back to an inexact alarm and the `catch` reported `"off"`. The card only turned the switch off for `"denied"`, so the reminder looked on and nothing rang. The manifest also did not declare `POST_NOTIFICATIONS` or `SCHEDULE_EXACT_ALARM` on the app itself (the plugin manifest is not a substitute when the schedule call is swallowed). Sideload builds through 1.0.5 also declared `USE_EXACT_ALARM`. That permission is omitted now: Google Play allows it only for alarm-clock and calendar apps. The reminder still uses `SCHEDULE_EXACT_ALARM`, which the user grants under Alarms & reminders. `tools:node="remove"` keeps a plugin merge from adding `USE_EXACT_ALARM` back.

1.0.1 asks for notification permission first. On Android 12+ it checks exact alarms and opens the system page when they are off. If either is denied, the switch stays **off** and the card says so in English and 中文, including where to turn it back on. Only a successful schedule sets `enabled: true`.

## Install check

1. Sign 1.5.0 with the same `echo` certificate as 1.0.0 through 1.0.6 (`SHA-256` `9E:AA:B4:7F:55:B6:83:5B:92:68:14:FF:3D:F2:3A:D0:ED:85:3C:34:10:EB:FD:1C:3F:CD:D1:31:1D:64:C4:AF`). Install over the existing app; do not uninstall first, or the reminder settings stored in the app are wiped.
2. Open Settings (the header gear) and turn the daily reminder on. Allow notifications when Android asks.
3. On Android 12+, if Alarms & reminders is off, the system page opens. Allow it, then turn the switch on again. The card stays off and explains this until that grant exists.
4. About one minute later, a notification should meow: `Reminder is on. 提醒已打开。`
5. `adb` checks, with the phone connected:

```bash
adb install -r echo-release.apk
adb shell dumpsys package com.ayk.echo | grep -E 'versionName|versionCode|POST_NOTIFICATIONS|SCHEDULE_EXACT_ALARM|USE_EXACT_ALARM'
adb shell appops get com.ayk.echo SCHEDULE_EXACT_ALARM
adb shell dumpsys notification --noredact | grep -A 20 com.ayk.echo
```

`versionName` should be `1.5.0` and `versionCode` `12`. A build from this tree declares `SCHEDULE_EXACT_ALARM` and does not declare `USE_EXACT_ALARM` (the published 1.0.5 sideload APK still has `USE_EXACT_ALARM`). On Android 12+ the reminder stays off until the user allows Alarms & reminders. After the switch is on, a pending notification with id `91003` (the test), `91001` (daily), and `91002` (Monday) should be listed. If the meow never arrives, set Battery to Unrestricted for 课猫 Echo. Some OEM skins kill exact alarms otherwise.

The weekly alert repeats on the phone's Monday at that same time. Its count is the Shanghai week that will have just ended. The words are the same ones the website uses (`dailyNudgeCopy` / `weeklyNudgeCopy`).

## Streak

A Shanghai calendar day counts when that day has **at least one Clear or Partial Say-it**. A miss does not count. Mic unsure (`recognition_fail`) does not count.

The week is Monday 00:00 through Sunday 23:59 in `Asia/Shanghai`. The streak is the run of counted days ending today, or ending yesterday if today has no counted Say-it yet. It breaks after one full missed Shanghai day.

This is separate from the visit stars in the session strip (`echo-session-tally` in `sessionStorage`). Those reset when the tab closes and only move on Clear.

## Storage keys

The shell reads and writes the website’s keys. Chrome on the phone and the installed app still have separate WebView storage. The names and JSON match, so Chan UI uses one code path.

### `echo-practice-streak`

```json
{ "current": 2, "best": 4, "lastPracticeDay": "2026-10-07", "practiceDays": ["2026-10-06", "2026-10-07"] }
```

Code: `src/practice/streak.ts`. Say-it calls `recordPracticeClearOrPartial`.

### `echo-practice-reminder`

```json
{ "enabled": true, "time": "20:00", "lastDailyDay": null, "lastWeeklyWeekStart": "2026-09-28" }
```

`time` is 24-hour `HH:MM` on the device clock. It is not an Asia/Shanghai wall time. One switch covers the daily nudge and the Monday summary. Code: `src/practice/reminder.ts` and `src/native/reminderPlan.ts`. Settings calls `armNativeReminder` on Android, which requests notification permission and exact alarms before `saveReminderSettings` sets `enabled: true`. The website still uses `enableDailyReminder` / `disableDailyReminder`.

An earlier Android build wrote `echo-practice-days` and `echo-reminder-prefs`. If those are present and the web keys are still empty, the shell copies them once and deletes the old keys. A web record that is already there is left as-is.

Notification ids: daily `91001`, Monday `91002`, one-minute test `91003`. Channel `echo-practice-v2` (1.0.0's `echo-practice` is deleted on the next schedule). The test-meow flag is `echo-reminder-test-fired`.

## Build a release APK

Requirements: Node 22, JDK 21, Android SDK platform 36 and build-tools. `JAVA_HOME` must point at JDK 21. `ANDROID_HOME` must point at the SDK.

From the repo root:

```bash
npm ci
```

Put the release keystore at `android/keystore/echo-release.keystore` and either:

- copy `android/keystore/keystore.properties.example` to `android/keystore/keystore.properties` and fill the passwords, or
- export the variables in the next section (they override the properties file).

Then, for a sideload APK:

```bash
npm run android:release
```

That command builds the web app with `CAPACITOR=1` (base `/`, no service worker), syncs it into the Android project, and runs `./gradlew assembleRelease`.

For a Play App Bundle:

```bash
npm run android:bundle
```

That is the same web build and sync, then `./gradlew bundleRelease`. `applicationId` stays `com.ayk.echo`. `versionCode` is 12 and `versionName` is `1.5.0`.

Signing is applied only when both passwords are present (`ECHO_KEYSTORE_PASSWORD` and `ECHO_KEY_PASSWORD`, or the same fields in `keystore.properties`). If they are absent, Gradle warns and still produces an **unsigned** release. It does not create a keystore and it does not embed passwords. A missing keystore file while passwords are set fails the build, so a half-configured signing setup is not silent.

| Credentials | APK | AAB |
| --- | --- | --- |
| Present, keystore file found | `android/app/build/outputs/apk/release/app-release.apk` | `android/app/build/outputs/bundle/release/app-release.aab` |
| Absent | `android/app/build/outputs/apk/release/app-release-unsigned.apk` | `android/app/build/outputs/bundle/release/app-release.aab` (unsigned; confirm with `jarsigner -verify`) |

Play Console will not accept the unsigned bundle. Sign it later with the existing `echo` keystore, then upload. Do not generate a new key if an installed sideload of `com.ayk.echo` should update in place. The certificate SHA-256 to match is `9E:AA:B4:7F:55:B6:83:5B:92:68:14:FF:3D:F2:3A:D0:ED:85:3C:34:10:EB:FD:1C:3F:CD:D1:31:1D:64:C4:AF`.

Owner machine, after the keystore and passwords are available:

```bash
export ECHO_KEYSTORE_FILE=keystore/echo-release.keystore
export ECHO_KEYSTORE_PASSWORD='the store password'
export ECHO_KEY_ALIAS=echo
export ECHO_KEY_PASSWORD='the key password'
npm run android:bundle
jarsigner -verify -certs android/app/build/outputs/bundle/release/app-release.aab
```

To sign an unsigned bundle already built, without rebuilding:

```bash
jarsigner -sigalg SHA256withRSA -digestalg SHA-256 \
  -keystore /path/to/echo-release.keystore \
  android/app/build/outputs/bundle/release/app-release.aab echo
```

`jarsigner` prompts for the store password. Do not put that password in the command line if the shell history is shared, and do not commit the signed or unsigned bundle.

Store listing, Data safety answers, and the upload clicks are in [play-store-listing.md](play-store-listing.md). The privacy policy page is `public/privacy/index.html`.

The signed APK, when credentials were present, is:

```text
android/app/build/outputs/apk/release/app-release.apk
```

`CAPACITOR=1` is what selects base `/`. GitHub Pages stays `/Echo/` because that workflow sets `VITE_BASE=/Echo/` and does not set `CAPACITOR`. An explicit `VITE_BASE` still wins over `CAPACITOR`.

Install on a device: copy the APK over, allow install from that source, open the file. Android will ask for notifications and, on Android 12+, for exact alarms the first time a reminder is turned on. Say-it asks for the microphone.

`npm test` and `npm run build` stay the website checks. They do not need the Android SDK.

## Keystore backup (Dibya)

Sign every release with the **same** keystore. A new key cannot update an install of `com.ayk.echo`; people would have to uninstall first.

| Item | Value |
| --- | --- |
| File name | `echo-release.keystore` |
| Format | PKCS12 (one password for the store and the key) |
| Alias | `echo` |
| Key | RSA 2048, validity 10000 days |
| Certificate subject | `CN=AYK Echo, OU=AYK, O=AYK, L=Shanghai, ST=Shanghai, C=CN` |
| SHA256 fingerprint | `9E:AA:B4:7F:55:B6:83:5B:92:68:14:FF:3D:F2:3A:D0:ED:85:3C:34:10:EB:FD:1C:3F:CD:D1:31:1D:64:C4:AF` |
| Gitignored path | `android/keystore/echo-release.keystore` |
| Gitignored passwords | `android/keystore/keystore.properties` |
| Example (no secrets) | `android/keystore/keystore.properties.example` |

Passwords are not in git. PKCS12 keeps a single password; set `ECHO_KEYSTORE_PASSWORD` and `ECHO_KEY_PASSWORD` to that same value. Gradle signs a release when those variables are set, otherwise when `keystore.properties` has both passwords. If neither source has them, the release task finishes unsigned instead of failing:

| Variable | Properties field |
| --- | --- |
| `ECHO_KEYSTORE_FILE` | `storeFile` (default `keystore/echo-release.keystore`, relative to `android/`) |
| `ECHO_KEYSTORE_PASSWORD` | `storePassword` |
| `ECHO_KEY_ALIAS` | `keyAlias` (default `echo`) |
| `ECHO_KEY_PASSWORD` | `keyPassword` |

Vault **both** the keystore file and the two passwords. The agent run that created the first keystore also left copies for that handoff:

- `echo-release.keystore` in the run artifacts
- `KEYSTORE-VAULT.txt` in the run artifacts (passwords; not linked from the public PR)

Store those in the vault, then delete extra copies you do not need. Do not commit either file.

1.1.0 is signed with that same key. The published APK certificate SHA-256 is `9E:AA:B4:7F:55:B6:83:5B:92:68:14:FF:3D:F2:3A:D0:ED:85:3C:34:10:EB:FD:1C:3F:CD:D1:31:1D:64:C4:AF`, so an installed 1.0.0, 1.0.1, 1.0.2, 1.0.3, 1.0.4, or 1.0.5 updates in place.

Confirm a backup before you rely on it:

```bash
keytool -list -keystore android/keystore/echo-release.keystore -alias echo
```

`keytool` asks for the store password and prints the certificate fingerprint. Write that fingerprint down next to the vault entry so a later file can be checked against it.

### If the keystore is lost

Installed apps cannot take an update signed with a different key. Generate a replacement only when you accept that colleagues must uninstall `com.ayk.echo` first:

```bash
mkdir -p android/keystore
keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore android/keystore/echo-release.keystore \
  -alias echo \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass "$ECHO_KEYSTORE_PASSWORD" \
  -keypass "$ECHO_KEY_PASSWORD" \
  -dname "CN=AYK Echo, OU=AYK, O=AYK, L=Shanghai, ST=Shanghai, C=CN"
```

Pick new passwords, put them in the vault, and write `keystore.properties` from the example (or export the variables). Then run `npm run android:release` again.

## What the APK does not do

It does not ship an iOS build. It does not sync practice days with the browser on the same phone. It does not run a background job that recomputes the weekly sentence while the app stays closed; the sentence updates the next time Echo opens or a Clear / Partial is saved.
