# 课猫 Echo 1.4.0 — closed testing checklist

`versionCode` 11 · `versionName` 1.4.0 · package `com.ayk.echo`

## Build the bundle (on your machine — needs the Android SDK and the `echo` keystore)

```bash
npm ci
npm run android:bundle
```

The AAB is `android/app/build/outputs/bundle/release/app-release.aab`. The app bundles Whisper tiny (~41 MB) **and** Whisper base (~77 MB). 1.4.0 is about the same size as 1.3.0. Play's limit for the base module is 200 MB.

## Play Console

1. Testing → Closed testing → create a track (for example “Friends in China”).
2. Testers: an email list or a Google Group. **A new personal developer account needs at least 12 testers opted in for 14 days in a row** before it can apply for production.
3. Upload the AAB. Release name `1.4.0 (11)`. Paste the release notes below.
4. Store listing → upload the new graphics: `docs/play-store/hi-res-icon-512.png`, `docs/play-store/feature-graphic-1024x500.png`, and the phone screenshots in `docs/play-store/phone/` (1080×2160).
5. Data safety: see [play-store-listing.md](play-store-listing.md). Speech still never leaves the phone. Nothing changes on this form in 1.4.0. **If the last version in Play was 1.2.0 or older**, accounts are new, so the Data safety form, the content rating and the target age change: do them before you send the release for review.
6. Optional: open friends accounts with [friends-server.md](friends-server.md). Without that, Friends says "Accounts open soon" and challenge codes still work.
7. Optional: put Echo Plus on sale to licence testers with [echo-plus.md](echo-plus.md), and add the free trial there. Without products, the Plus page says it is not on sale yet. Without a trial, "Try for …0.00" never appears.
8. Send testers the opt-in link. Testers in mainland China need Google Play working on their phone (usually a VPN).

## Release notes (paste into Play, under 500 characters each)

en-US:

```text
Walk through China, one puzzle at a time.
• The puzzle trail: Echo the cat leads you through tea hills, bamboo groves and water towns to the Great Wall and the snow mountain.
• Four right answers take you one step further. Every step earns a red seal, with its number in Chinese.
• You never walk backwards, and your old puzzles already count.
• Fixed: the lesson page no longer says it is downloading a voice model. The model is already in the app.
```

zh-CN:

```text
跟着课猫，一题一题走遍中国。
• 解题之路：课猫带你走过茶山、竹林、水乡，一直到长城和雪山。
• 答对四题走一步，每一步盖一个红印章。
• 只会往前走，不会倒退。以前做对的题也都算数。
• 修复：课文页不再提示正在下载语音模型，模型本来就在应用里。
```

If Play still has 1.2.0 or older, use the notes of 1.3.0 instead, because everything in them is new to those people. They are in the history of this file:

```bash
git show 70885aa:docs/closed-testing-1.3.0.md
```

## What testers should try (and report)

| Check | What good looks like |
| --- | --- |
| Update over the old version | Rating, streak, seals and place in the lesson are still there. |
| Home | Puzzles card, daily games, a match, ratings, friends, and one big Play button. |
| Solve puzzles → the trail | The map opens on your step. Four right answers, then the seal, then the cat hops one stone further. Close and reopen: same place. |
| The free trial (if set up) | After the first cleared step of the day: "Try for …0.00" in your own currency, with the later price below. "Not now" goes back to the map, and it does not come again that day. |
| Lesson page, first open | It must **not** say it is downloading a voice model. |
| Quick pairs, Four families, Ink word | Each can be played to the end. The daily one is marked done afterwards. Report a word that fits two families. |
| Speak-off | Five lines out loud, then a score. |
| Challenge a friend with a code | Play → send the code in WeChat → the friend opens Friends, pastes it and plays → they send the reply back. |
| Friends account (if open) | Join, save the recovery code, add a friend by name, challenge, accept, block, delete the account. |
| Watch | The show plays by itself. Pause, slow, and hide the translation work. |
| Learn → any lesson | Hear it and Say it as before. Saying half a line must **not** be marked Clear. |
| Settings → App language | English, 中文 and Automatic change the big text everywhere. |
| Android Back button | Closes the open game or page first, then puts the app in the background. |
| The diamond | Plans with prices, or "not on sale yet". Buying is covered in [echo-plus.md](echo-plus.md). |
| Speed | Time from the end of speech to the score. Over ~8 s on Accurate shows a one-time "Use Fast" hint. Note the phone model. |
