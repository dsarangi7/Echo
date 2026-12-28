# 课猫 Echo 1.5.0 — closed testing checklist

`versionCode` 12 · `versionName` 1.5.0 · package `com.ayk.echo`

## Build the bundle (on your machine — needs the Android SDK and the `echo` keystore)

```bash
npm ci
npm run android:bundle
```

The AAB is `android/app/build/outputs/bundle/release/app-release.aab`. The app bundles Whisper tiny (~41 MB) **and** Whisper base (~77 MB). 1.5.0 adds about 7 MB of recordings. Play's limit for the base module is 200 MB.

## Play Console

1. Testing → Closed testing → create a track (for example “Friends in China”).
2. Testers: an email list or a Google Group. **A new personal developer account needs at least 12 testers opted in for 14 days in a row** before it can apply for production.
3. Upload the AAB. Release name `1.5.0 (12)`. Paste the release notes below.
4. Store listing → upload the new graphics: `docs/play-store/hi-res-icon-512.png`, `docs/play-store/feature-graphic-1024x500.png`, and the phone screenshots in `docs/play-store/phone/` (1080×2160).
5. Data safety: see [play-store-listing.md](play-store-listing.md). Speech still never leaves the phone. Nothing changes on this form in 1.5.0. **If the last version in Play was 1.2.0 or older**, accounts are new, so the Data safety form, the content rating and the target age change: do them before you send the release for review.
6. Optional: open friends accounts with [friends-server.md](friends-server.md). Without that, Friends says "Accounts open soon" and challenge codes still work.
7. Optional: put Echo Plus on sale to licence testers with [echo-plus.md](echo-plus.md), and add the free trial there. Without products, the Plus page says it is not on sale yet. Without a trial, "Try for …0.00" never appears.
8. Send testers the opt-in link. Testers in mainland China need Google Play working on their phone (usually a VPN).

## Release notes (paste into Play, under 500 characters each)

en-US:

```text
New: HSK 1, a full beginner course in Chinese. Free.
• 15 minutes a day: recall, new words, listening, reading, and a line to say.
• 214 words and 52 sentence patterns, with pictures and clear recordings.
• Words you miss come back the next day.
• A 40-question mock test with a 40-minute clock, and every mistake explained.
Find it under Learn when you are learning Chinese.
Also: the puzzle trail through China.
```

zh-CN:

```text
新增：HSK 1 中文入门课，免费。
• 每天 15 分钟：复习、新词、听力、阅读，再说一句。
• 214 个词、52 个句型，有图片，录音清楚。
• 没记住的词，第二天会再出现。
• 40 题模拟考试，限时 40 分钟，错题都有讲解。
学中文时，在「学习」里就能找到。
还有：解题之路，一题一题走遍中国。
```

If Play still has 1.2.0 or older, add a line about the new Home, word games and friends, because those are new to those people too.

## What testers should try (and report)

| Check | What good looks like |
| --- | --- |
| Update over the old version | Rating, streak, seals and place in the lesson are still there. |
| Home | Puzzles card, daily games, a match, ratings, friends, and one big Play button. |
| Learn (中文) → HSK 1 | Lesson 1 runs from start to finish. Every listening clip plays. Close it in the middle and reopen: same place. |
| HSK 1 → Mock test | Each line plays twice, there is no pinyin, the clock keeps running if you leave, and the score comes with every mistake explained. |
| HSK 1 sentences | Native speakers: report any sentence that sounds wrong, or a word that is hard to hear. |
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
