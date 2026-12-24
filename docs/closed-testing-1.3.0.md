# 课猫 Echo 1.3.0 — closed testing checklist

`versionCode` 10 · `versionName` 1.3.0 · package `com.ayk.echo`

## Build the bundle (on your machine — needs the Android SDK and the `echo` keystore)

```bash
npm ci
npm run android:bundle
```

The AAB is `android/app/build/outputs/bundle/release/app-release.aab`. The app bundles Whisper tiny (~41 MB) **and** Whisper base (~77 MB). 1.3.0 adds about 10 MB of recordings on top of 1.2.0. Play's limit for the base module is 200 MB.

## Play Console

1. Testing → Closed testing → create a track (for example “Friends in China”).
2. Testers: an email list or a Google Group. **A new personal developer account needs at least 12 testers opted in for 14 days in a row** before it can apply for production.
3. Upload the AAB. Release name `1.3.0 (10)`. Paste the release notes below.
4. Store listing → upload the new graphics: `docs/play-store/hi-res-icon-512.png`, `docs/play-store/feature-graphic-1024x500.png`, and the phone screenshots in `docs/play-store/phone/` (1080×2160).
5. Data safety: see [play-store-listing.md](play-store-listing.md). Speech still never leaves the phone. **New in 1.3.0: accounts, so the Data safety form, the content rating and the target age change.** Do them before you send the release for review.
6. Optional: open friends accounts with [friends-server.md](friends-server.md). Without that, Friends says "Accounts open soon" and challenge codes still work.
7. Optional: put Echo Plus on sale to licence testers with [echo-plus.md](echo-plus.md). Without that, the Plus page says it is not on sale yet.
8. Send testers the opt-in link. Testers in mainland China need Google Play working on their phone (usually a VPN).

## Release notes (paste into Play, under 500 characters each)

en-US:

```text
A new Echo.
• New Home, with Puzzles, Learn, Watch and More at the bottom.
• Three word games: Quick pairs, Four families and Ink word. New ones every day.
• Play friends: send a challenge, or let Echo find someone at your level.
• Watch: short shows made from real talks.
• Learning Chinese? New lessons for first words, eating out, family dinner and getting around. The app now speaks English to you.
• 100 new sentences, and clearer voices.
```

zh-CN:

```text
全新的课猫。
• 新首页，底部有「解题」「学习」「看戏」「更多」。
• 三种单词游戏：快手配对、四家团圆、墨猜，每天都有新题。
• 和好友比一局：发个挑战，或让课猫帮你找水平相近的对手。
• 看戏：真实对话做成的小短剧。
• 学英语的新课文：日常聊天、咖啡馆、出国旅行、校园和考试、用英语聊中国。界面以中文为主。
• 新增 100 句，声音更清楚。
```

## What testers should try (and report)

| Check | What good looks like |
| --- | --- |
| Update over the old version | Rating, streak, seals and place in the lesson are still there. |
| Home | Puzzles card, daily games, a match, ratings, friends, and one big Play button. |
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
