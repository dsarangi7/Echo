# 课猫 Echo 1.2.0 — closed testing checklist

`versionCode` 9 · `versionName` 1.2.0 · package `com.ayk.echo`

## Build the bundle (on your machine — needs the Android SDK and the `echo` keystore)

```bash
npm ci
npm run android:bundle
```

The AAB is `android/app/build/outputs/bundle/release/app-release.aab`. The app bundles Whisper tiny (~41 MB) **and** Whisper base (~77 MB). 1.2.0 adds about 5 MB of recordings and fonts on top of 1.1.0. Play's limit for the base module is 200 MB.

## Play Console

1. Testing → Closed testing → create a track (for example “Friends in China”).
2. Testers: an email list or a Google Group. **A new personal developer account needs at least 12 testers opted in for 14 days in a row** before it can apply for production.
3. Upload the AAB. Release name `1.2.0 (9)`. Paste the release notes below.
4. Store listing → upload the new graphics: `docs/play-store/hi-res-icon-512.png`, `docs/play-store/feature-graphic-1024x500.png`, and the phone screenshots in `docs/play-store/phone/` (1080×2160).
5. Data safety: see [play-store-listing.md](play-store-listing.md). Speech still never leaves the phone. New in 1.2.0: Google Play Billing adds the `BILLING` permission.
6. Optional: put Echo Plus on sale to licence testers with [echo-plus.md](echo-plus.md). Without that, the Plus page says it is not on sale yet.
7. Send testers the opt-in link. Testers in mainland China need Google Play working on their phone (usually a VPN).

## Release notes (paste into Play, under 500 characters each)

en-US:

```text
Puzzles and a coach.
• Puzzles: build the line, pick what you heard, fill the gap, name the tone, choose the best reply. With a rating, a daily puzzle and a 3-minute run.
• Coach: a daily warm-up from the lines you missed, and role-plays where you answer out loud.
• Study courses: hospital, renting, bank, trains, interviews and more.
• Collect 15 red seals.
• Fixed: tone marks now sit on the right letter. Half a line no longer counts as Clear.
```

zh-CN:

```text
新增「解题」和「教练」。
• 解题：排词成句、听句选句、填空、听声调、选回答。有等级分、每日一题和三分钟的「一炷香」。
• 教练：每天从你没说好的句子里排五句热身，还有要你开口回答的情景对话。
• 学习课程：看病、租房、银行、火车、面试等。
• 收集 15 枚红印章。
• 修复：拼音声调标在正确的字母上；只说半句不再算「很好」。
```

## What testers should try (and report)

| Check | What good looks like |
| --- | --- |
| Puzzles → Solve puzzles | Ten puzzles, the rating moves up or down after each, a clear answer panel. |
| Daily puzzle | Hear, build, say. A seal at the end, and "1 day in a row". |
| One incense | The stick burns down over three minutes. Three misses end it. |
| Coach → a role-play | The other person speaks by themselves. Say it checks your line. A miss gives a tip. |
| Say only half a line | It must **not** be marked Clear. Report the line if it is. |
| Android Back button | Closes the open puzzle or role-play first, then puts the app in the background. |
| Settings → Echo Plus | Plans with prices, or "not on sale yet". Buying is covered in [echo-plus.md](echo-plus.md). |
| Speed | Time from the end of speech to the score. Over ~8 s on Accurate shows a one-time "Use Fast" hint in Practice. Note the phone model. |
| Tone colors / Sounds & vibration | Each switch turns its feature off, in puzzles and role-plays too. |
| Dark theme | Settings → Theme → Dark. Everything readable. |
| Daily reminder | Still meows at the chosen time. |
