# AGENTS.md — 课猫 Echo

Handover notes for any coding agent working on this repo. Read this first, then `README.md`.

## What the app is

课猫 Echo is a free speaking-practice app for **English and Chinese**, built for people living and working in China (office/factory English; Chinese for work documents, Didi, Meituan, shopping, tea house, supermarket). One sentence card at a time: **Hear it** plays a recorded clip, **Say it** records the learner and marks matched words (English) or pinyin syllables (Chinese). Scoring is a count of matches, never an accent percentage. A **Translate** tab translates EN↔中文. **Puzzles** and **Coach** (1.2.0) turn the same lines into puzzles, a daily warm-up, role-plays and study courses. **HSK 1** (only while practicing 中文) is a 15-minute daily course with a timed mock test. **Echo Plus** is an optional Google Play purchase.

- Owner's goal: a polished **Google Play** app (closed testing first), and later Chinese Android stores.
- Package `com.ayk.echo`. Current version **1.2.0 / versionCode 9**.
- Live web: GitHub Pages `https://dsarangi7.github.io/Echo/` (base `/Echo/`, deploys from `main` only) and Vercel `https://echo-psi-ashen.vercel.app` (base `/`; previews per branch).

## Stack

- React 19 + TypeScript + Vite 7, framer-motion for animation.
- Speech recognition: **Whisper in the browser** via `@xenova/transformers` (ONNX, WASM, 1 thread). No cloud APIs, no keys. Weights are vendored under `public/models/Xenova/`.
- Hear it: pre-generated MP3s in `public/audio/{en,zh}/NNN.mp3` (`scripts/generate-audio.py`). Voices for every clip: `scripts/echo_voices.py`.
- Role-play, course and coach clips: `public/audio/coach/{en,zh}/<fnv1a of the text>.mp3` (`scripts/generate-coach-audio.py`).
- HSK 1 clips: `public/audio/hsk/<fnv1a of the text>.mp3` (`scripts/generate-hsk-audio.py`), played at the exam's pace (`HSK_PACE`).
- Android: Capacitor 8 shell in `android/` (local notifications, haptics, app/Back button, Google Play Billing through `@capgo/native-purchases`).
- Tests: Vitest (`tests/`), ~275 tests. PWA via vite-plugin-pwa (web only, not in the Capacitor build).

## Commands

```bash
npm ci
npm run dev            # http://localhost:5173/Echo/
npm test               # vitest run — must stay green
npm run build          # web build (Whisper tiny only)
CAPACITOR=1 npm run build && npx cap sync android   # app build (tiny + base)
npm run android:bundle # signed AAB — needs Android SDK + the owner's `echo` keystore (owner's machine only)
npm run fonts          # re-subset Chinese serif font after editing sentence text
npm run pinyin         # regenerate `py` pinyin and the Chinese word tiles after editing sentences
node scripts/play-screenshots.cjs   # retake the eight Play phone screenshots (steps in the file)
node scripts/make-brand-art.cjs   # regenerate icons, splash, Play graphics (uses Playwright)
```

## Map of the code

| Area | Files |
| --- | --- |
| App shell, top tabs | `src/App.tsx`, `src/components/ModeNav.tsx` |
| Practice screen | `src/components/PracticePanel.tsx`, `FlashCard.tsx`, `TargetSentence.tsx`, `PackPicker.tsx` |
| Practice state / Say it flow | `src/practice/usePractice.ts` |
| Scoring | `src/practice/score.ts`, `src/practice/zhSound.ts`, `src/data/t2s.json` |
| Puzzles | `src/puzzles/` (`puzzles.ts` makes the six kinds, `store.ts` rating + daily limits, `daily.ts` daily puzzle), `src/components/PuzzlePanel.tsx`, `src/components/play/PuzzleCard.tsx`, `PuzzlePlay.tsx` |
| Coach | `src/coach/` (`plan.ts` builds a run, `memory.ts` when a line is due, `tips.ts`, `useVoiceTurn.ts` hear/say for any line), `src/components/CoachPanel.tsx`, `src/components/play/CoachRun.tsx` |
| HSK 1 | `src/hsk/` (engine), `src/components/hsk/` (screens, loaded when the tab opens), `src/hsk.css`, `docs/hsk1.md` |
| Echo Plus | `src/plus/plans.ts` (product ids, what is free), `src/plus/store.ts` (Google Play), `src/components/PlusSheet.tsx`, `docs/echo-plus.md` |
| Seals, wardrobe, Back button | `src/ui/seals.ts`, `src/ui/wardrobe.ts`, `src/ui/back.ts` |
| Motion pieces | `src/motion/` (ink burst, rolling number, incense timer, tone curve, scene art) |
| Speech model | `src/speech/model.ts`, `stt.ts`, `said-all.ts`, `whisper.worker.ts`, `whisper-prompt.ts` |
| Cat character | `src/components/CatFigure.tsx` (drawing + moods), `CatMascot.tsx` (landing), `src/ui/season.ts` |
| Stamp / sound / haptics | `src/components/SealStamp.tsx`, `src/ui/feedback.ts` |
| Settings & prefs | `src/components/SettingsSheet.tsx`, `src/ui/prefs.ts`, `src/ui/theme.ts` |
| Styles | `src/index.css` (base, older), `src/design.css` (1.1.0 design layer), `src/play.css` (1.2.0 screens, loaded last), `src/fonts.css` (generated) |
| Sentence data | `src/data/pack-en.json`, `pack-zh.json` (`zh`, `py`, `en`, `set`, `zhSet`), `intro.json`, `coach-scenes.json`, `coach-courses.json`, `twin-sounds.json`, `zh-words.json` (word tiles, generated) |
| Android | `android/`, `capacitor.config.ts`, `docs/android.md` |
| Play Store | `docs/play-store-listing.md`, `docs/closed-testing-1.2.0.md`, `docs/echo-plus.md`, `docs/play-store/` |

## HSK 1 course (after 1.2.0, version not bumped yet)

- Read `docs/hsk1.md` first: files, rules, and how to change the content.
- The curriculum came from the owner's coach export. Its files were named "EXHO", a typo for Echo. Never use that name.
- The original export has the owner's study diary and PC paths. Do not commit it: this repo is public. `scripts/import-hsk.mjs` takes what the app needs.
- The export had no example sentences. All of `hsk1-bank.json` was written for Echo. Have a native speaker look at it when you can.
- `lifetimeCompletions` in `streak.ts` now keeps a stored count as it is. A day can count (finished HSK lesson) with no clear lines.

## 1.2.0 — puzzles, coach, Echo Plus (merged to `main` 2026-12-23)

**What was added**
- Tabs: Practice, Translate, Puzzles, Coach.
- Puzzles: order, ear, gap, tone (中文 only), twin, reply. Everything is made from the app's own lines and clips, so a new sentence joins by itself. "order" has two decoy tiles in hard mode. Ratings are Elo-style, 400–2400, start 800.
- Daily puzzle: seeded by language + Shanghai day, so everyone gets the same one and no server is needed.
- Coach: warm-up (5 lines), 16 role-plays, 10 courses, tips that name the missed word.
- 15 seals, cat wardrobe, Android Back button, motion in every new screen (all of it off under reduced motion).
- Echo Plus: ids `echo_plus` (base plans `monthly`, `yearly`) and `echo_plus_lifetime`. The owner still has to create them. Limits and steps are in `docs/echo-plus.md`.

**Faults found in 1.1.0 and fixed here**
- Pinyin tone marks sat on the wrong letter. The Fraunces subset claimed loose combining accents, so Chromium split ā into a + accent. `scripts/build-pinyin-font.py` makes the missing letters and `build-fonts.mjs` writes `unicode-range` without the loose accents. Do not add them back.
- Half a line could be marked Clear, because Whisper finished the sentence from its hint. `src/speech/said-all.ts` runs a second pass without the hint when a recording is too short for its line (the expected length counts pauses between sentences). If that pass does not reach the last word, its transcript counts. On 445 recordings made from the app's own clips, cut lines marked Clear fell from 44 of 267 to 10 of 267, and whole lines said fast stayed level (154 and 151 of 178 Clear). The 10 left are all English. The hint can also make Whisper skip a short first sentence ("Of course. I'll call you"), so `lostOpening` listens once more without it and keeps the better transcript. Taking the hint away altogether was measured and is worse: in noise, Whisper tiny dropped from 83% to 50% of Chinese syllables. Scrambling the hint is worse too.
- The landing Start button stretched to fill the screen.

**Rules for this part**
- Everything that was free in 1.1.0 stays free. `PLUS_TABLE` must match the real limits (`tests/plus.test.ts`).
- Never write a price in the app, and never unlock Plus on anything but Google Play's answer. `VITE_ECHO_PLUS_PREVIEW=1` is for the owner's private look only.
- Puzzles and coach are our own design. Do not use another product's name, art or look.
- Voices, all in `scripts/echo_voices.py`: English is Piper `en_US-kristin` (learner) and `en_US-norman` (other person), both public domain. Mandarin is Kokoro v1.1-zh `zf_003` (learner) and `zm_063` (other person), Apache 2.0. Check the licence of any new voice before using it.
- Voices we dropped, do not bring back: Piper `en_US-lessac` (research licence), `zh_CN-huayan` (licence unknown), `zh_CN-chaowen` (clean licence, but it says 了 like 呢 and 牌 like 台).
- Mandarin clips are read from the card's `py`, never from the characters. A voice left to guess can pick Taiwan readings: 和 hàn, 微信 wéi xìn, 垃圾 lè sè.
- After recording, let Whisper base transcribe the new clips without a hint and look at every miss before you commit.

## Change log of 1.1.0 (merged to `main`)

### Commit 1 — "Redesign 1.1.0" (`116a887`)

**Design — "ink on rice paper, one red seal"**
- New tokens in `src/design.css` (light = rice paper `#f4eee2` + ink `#1f1b16`; dark = ink-stone `#15130f` + paper text). Seal red `#c8372d` is the brand accent; jade `#2f7d5b` = matched. `--neon` was re-pointed to ink/paper, so old `index.css` rules follow the new palette.
- Paper grain texture, notebook ruled margin on cards, spring card transitions, breathing red Say it while recording.
- Self-hosted fonts (Google Fonts is blocked in mainland China): Fraunces (Latin display) + a **subset** of Noto Serif SC 600 (`scripts/build-fonts.mjs` keeps only the unicode slices our text uses, ~742 KB, into `src/assets/fonts/`).
- Header logo: red seal 课猫 + "Echo" wordmark.
- Matched / missed are now underlines (green solid / red wavy) instead of filled chips.
- Optional **tone colors** on pinyin (1 red, 2 amber, 3 jade, 4 indigo) via `data-t` on syllables + `html[data-tones]`.

**Cat as a real character** (`CatFigure.tsx`)
- Moods: idle, listen (ears react to mic level, sound arcs), talk (mouth follows audio), think (… while transcribing), happy (closed eyes, sparkles, jump), oops (worried brows, sweat drop), sleepy (dozes after 40 s idle).
- Seasonal outfits from the Asia/Shanghai calendar: Spring Festival scarf + 福 lantern, Mid-Autumn moon, winter hat.
- A small "peek" cat sits on top of the practice card; tapping it plays the line.

**Reward**
- 很好 square seal (Clear) / 加油 round seal (Partial) stamps onto the card with a synthesized thud + haptic (`@capacitor/haptics` on Android, `navigator.vibrate` on web). Paper-flip sound on card change. Settings → "Sounds & vibration" turns it all off.

**Speech accuracy**
- Big finding: Whisper writes **traditional** characters and picks **homophones**, which were scored as misses. `score.ts` now folds both sides to simplified (OpenCC char table) and matches toneless pinyin readings (pinyin-pro, lazy-loaded on first Chinese Say it). On the bundled clips Whisper tiny went **~60% → 91%** of syllables.
- Android app also bundles **Whisper base** (~77 MB) as default "Accurate" (93%, ~1.5× slower). Settings → Voice model: Accurate / Fast. If one Accurate transcription takes >8 s, a one-time hint offers Fast.
- The **website ships tiny only**: `vite.config.ts` plugin `pruneModels` deletes `dist/models/Xenova/whisper-base` unless `CAPACITOR=1`. `import.meta.env.VITE_ECHO_ACCURATE` is defined as `"1"` only for the app build.

**Android / Play**
- New adaptive launcher icon (cat in red seal) incl. monochrome (themed icons), round icon, splash (paper), Android 12 splash attributes, notification color → seal red.
- Web icons, favicon, Play hi-res icon, feature graphic, phone screenshots (1080×2160) regenerated.
- versionCode 8 / versionName 1.1.0. `docs/closed-testing-1.2.0.md` (was 1.1.0): build steps, release notes (EN/中文), tester checklist. New personal Play accounts need **12 testers opted in for 14 consecutive days** before production.

### Commit 2 — "Hide Word decks" (`fa59ea2`)
- Top tabs are now **Practice first, Translate second**. Word decks are hidden with `SHOW_WORD_DECKS = false` in `src/App.tsx` (code kept; flip to `true` to restore). A saved "words" mode falls back to Practice.
- Play screenshots/listing/release notes updated to match.

### Commit 3 — AGENTS.md (`06b73b4`)

### Commit 4 — "Try again" voice
- Clear line → the existing success chime (`public/assets/victory.wav`, `playVictory`).
- Partial / miss / unclear line → after 450 ms a spoken encouragement in the learner's **other** language (`playEncourage` in `src/speech/victory.ts`): English learners hear 中文 "没关系，我们再试一次。" (`public/audio/encourage/zh.mp3`); Chinese learners hear "Good try! Let's try again." (`public/audio/encourage/en.mp3`). Voices as in the 1.2.0 rules above. Muted when Settings → Sounds & vibration is off.

## Rules and gotchas

- **Keep `npm test` green.** Many tests read source files as strings (e.g. element ids like `#cat-intro`, `#say`, `#hear`, `#landing-start`, attribute order in rendered HTML). Don't rename ids casually.
- **No cloud speech or remote model hosts.** Tests forbid `SpeechRecognition` and `huggingface.co` in `src/speech`. `allowRemoteModels` stays false.
- Don't put the Whisper ONNX files in the service-worker precache (12 MB cap).
- Chinese cards show **pinyin** (`py`); Hear it / Say it use the characters (`zh`). After editing sentences run `npm run pinyin` and `npm run fonts`.
- Any new Chinese UI text needs `npm run fonts` or it falls back to the system serif.
- Respect `prefers-reduced-motion` (the cat and cards already do).
- Android notification channel is `echo-practice-v2`; Android can't change a channel's sound after creation — use a new channel id if you change it.
- Never use `USE_EXACT_ALARM` (Play rejects it for this kind of app); the reminder uses `SCHEDULE_EXACT_ALARM`.
- Signing keystore and passwords are **not** in the repo; release builds happen on the owner's machine.
- After editing `hsk1-bank.json`, run `scripts/generate-hsk-audio.py`. `tests/hsk.test.ts` fails if a clip is missing.
- After editing role-plays or courses, run `scripts/generate-coach-audio.py` too. `tests/coach.test.ts` fails if a clip is missing.
- Every screen that opens over the tabs must call `useBack` (`src/ui/back.ts`), or Android Back will skip it.
- Commit/branch: work on a feature branch; `main` deploys GitHub Pages.

## Open items / next ideas

1. Build the signed AAB from `main`, start the Play closed test, and create the Echo Plus products (`docs/echo-plus.md`).
2. Measure Say it speed on real (older) phones; if Whisper base is often >8 s, make Fast the default.
3. Real-voice accuracy check (benchmarks used the app's own TTS clips).
4. Content: more role-plays and courses. Hospital, renting, bank, trains, parcels and home repairs exist since 1.2.0.
5. Domestic Android stores (Huawei, Xiaomi, OPPO, vivo, 应用宝) need APP备案 and usually 软著.
6. Ideas not yet built: home-screen widget, share-a-card image with QR for WeChat, Rive/Lottie cat animations by an illustrator.
