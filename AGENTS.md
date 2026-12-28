# AGENTS.md — 课猫 Echo

Handover notes for any coding agent working on this repo. Read this first, then `README.md`.

## What the app is

课猫 Echo is a free speaking-practice app for **English and Chinese**, built for two groups: people in China learning English (the main market), and English speakers, many in the USA, learning Chinese. One sentence card at a time: **Hear it** plays a recorded clip, **Say it** records the learner and marks matched words (English) or pinyin syllables (Chinese). Scoring is a count of matches, never an accent percentage. 1.3.0 has five tabs at the bottom: **Home, Puzzles, Learn, Watch, More**. Around the lessons there are puzzles, word games, a coach, role-plays, study courses, animated shows, friends and challenges, the HSK 1 course (Learn tab, Chinese learners only), and Translate. **Echo Plus** is an optional Google Play purchase.

- Owner's goal: a polished **Google Play** app (closed testing first), and later Chinese Android stores.
- Package `com.ayk.echo`. Current version **1.4.0 / versionCode 11** (iPhone: 1.4.0, build 11).
- Live web: GitHub Pages `https://dsarangi7.github.io/Echo/` (base `/Echo/`, deploys from `main` only) and Vercel `https://echo-psi-ashen.vercel.app` (base `/`; previews per branch).

## Stack

- React 19 + TypeScript + Vite 7, framer-motion for animation.
- Speech recognition: **Whisper in the browser** via `@xenova/transformers` (ONNX, WASM, 1 thread). No cloud APIs, no keys. Weights are vendored under `public/models/Xenova/`.
- Hear it: pre-generated MP3s in `public/audio/{en,zh}/NNN.mp3` (`scripts/generate-audio.py`). Voices for every clip: `scripts/echo_voices.py`.
- Role-play, course and coach clips: `public/audio/coach/{en,zh}/<fnv1a of the text>.mp3` (`scripts/generate-coach-audio.py`).
- HSK 1 clips: `public/audio/hsk/<fnv1a of the text>.mp3` (`scripts/generate-hsk-audio.py`), played at the exam's pace (`HSK_PACE`).
- iPhone: Capacitor 8 shell in `ios/`, built on GitHub's Macs. Read `docs/ios.md`.
- Android: Capacitor 8 shell in `android/` (local notifications, haptics, app/Back button, Google Play Billing through `@capgo/native-purchases`).
- Friends server: `server/` (plain `Request` → `Response`, Postgres), served by `api/echo.ts` on Vercel or `server/node.ts` anywhere. Closed until `DATABASE_URL` exists. See `docs/friends-server.md`.
- Tests: Vitest (`tests/`), ~330 tests. `tests/community.test.ts` runs the real SQL on PGlite. PWA via vite-plugin-pwa (web only, not in the Capacitor build).

## Commands

```bash
npm ci
npm run dev            # http://localhost:5173/Echo/
npm test               # vitest run — must stay green
npm run build          # web build (Whisper tiny only)
CAPACITOR=1 npm run build && npx cap sync android   # app build (tiny + base)
CAPACITOR=ios npm run build && npx cap sync ios   # iPhone build (tiny only)
npm run android:bundle # signed AAB — needs Android SDK + the owner's `echo` keystore (owner's machine only)
npm run server         # friends server on :8787, in memory without DATABASE_URL (then VITE_ECHO_API=http://localhost:8787/api/echo npm run dev)
npm run fonts          # re-subset Chinese serif font after editing sentence text
npm run pinyin         # regenerate `py` pinyin and the Chinese word tiles after editing sentences
node scripts/play-screenshots.cjs   # retake the eight Play phone screenshots (steps in the file)
node scripts/make-brand-art.cjs   # regenerate icons, splash, Play graphics (uses Playwright)
```

## Map of the code

| Area | Files |
| --- | --- |
| App shell, tabs | `src/App.tsx`, `src/ui/go.tsx` (`useGo()` opens any screen), `src/components/home/` (`Bars.tsx`, `HomePanel.tsx`, `PlaySheet.tsx`), `LearnPanel.tsx`, `WatchPanel.tsx`, `MorePanel.tsx`, `ProfilePage.tsx` |
| Two editions | `src/ui/first.tsx`: write labels as `<Two en zh>` (bold + small), `<Both>` (one line) or `<One>`; `src/practice/goals.ts` (what for, which lessons first) |
| Word games | `src/games/` (`bank.ts` words, `pairs.ts`, `families.ts`, `ink.ts`, `lesson.ts`, `store.ts` daily marks and limits), `src/components/games/` |
| Friends | `src/friends/` (`code.ts` challenge codes, `duels.ts`, `account.ts`, `api.ts`), `src/components/friends/`, `server/`, `api/echo.ts` |
| Watch | `src/coach/watch.ts`, `src/components/play/WatchPlayer.tsx` |
| Practice screen | `src/components/PracticePanel.tsx`, `FlashCard.tsx`, `TargetSentence.tsx`, `PackPicker.tsx` |
| Practice state / Say it flow | `src/practice/usePractice.ts` |
| Scoring | `src/practice/score.ts`, `src/practice/zhSound.ts`, `src/data/t2s.json` |
| Puzzles | `src/puzzles/` (`puzzles.ts` makes the six kinds, `store.ts` rating + daily limits, `daily.ts` daily puzzle), `src/components/PuzzlePanel.tsx`, `src/components/play/PuzzleCard.tsx`, `PuzzlePlay.tsx` |
| Puzzle trail | `src/puzzles/trail.ts` (4 right answers = 1 step, 12 steps = 1 region, nothing extra saved), `src/components/play/TrailPlay.tsx`, `src/motion/TrailArt.tsx`; trial offer after a step: `src/plus/trial.ts`, `terms.ts`, `src/components/TrialOffer.tsx` |
| Coach | `src/coach/` (`plan.ts` builds a run, `memory.ts` when a line is due, `tips.ts`, `useVoiceTurn.ts` hear/say for any line), `src/components/CoachPanel.tsx`, `src/components/play/CoachRun.tsx` |
| HSK 1 | `src/hsk/` (engine), `src/components/hsk/` (screens, loaded when opened), `src/hsk.css`, `docs/hsk1.md` |
| Echo Plus | `src/plus/plans.ts` (product ids, what is free), `src/plus/store.ts` (Google Play), `src/components/PlusSheet.tsx`, `docs/echo-plus.md` |
| Seals, wardrobe, Back button | `src/ui/seals.ts`, `src/ui/wardrobe.ts`, `src/ui/back.ts` |
| Motion pieces | `src/motion/` (ink burst, rolling number, incense timer, tone curve, scene art) |
| Speech model | `src/speech/model.ts`, `stt.ts`, `said-all.ts`, `whisper.worker.ts`, `whisper-prompt.ts` |
| Cat character | `src/components/CatFigure.tsx` (drawing + moods), `CatMascot.tsx` (landing), `src/ui/season.ts` |
| Stamp / sound / haptics | `src/components/SealStamp.tsx`, `src/ui/feedback.ts` |
| Settings & prefs | `src/components/SettingsSheet.tsx`, `src/ui/prefs.ts`, `src/ui/theme.ts` |
| Styles | `src/index.css` (base, older), `src/design.css` (1.1.0 design layer), `src/play.css` (1.2.0 screens), `src/shell.css` (1.3.0, loaded last), `src/fonts.css` (generated) |
| Sentence data | `src/data/pack-en.json`, `pack-zh.json` (`zh`, `py`, `en`, `set`, `zhSet`), `intro.json`, `coach-scenes.json`, `coach-courses.json`, `twin-sounds.json`, `zh-words.json` (word tiles, generated), `word-topics.json` (word bank), `en-guess.json` (words Ink word accepts) |
| Android | `android/`, `capacitor.config.ts`, `docs/android.md` |
| iPhone | `ios/`, `src/native/platform.ts`, `docs/ios.md`, `scripts/ios-selftest.sh` + `src/dev/selftest.ts` (runs in the simulator), `.github/workflows/ios.yml`, `ios-release.yml` (TestFlight, needs the owner's Apple key) |
| Play Store | `docs/play-store-listing.md`, `docs/closed-testing-1.4.0.md`, `docs/echo-plus.md`, `docs/play-store/` |

## 1.4.0 — puzzle trail, free-trial offer, iPhone project

- The trail is our own: the cat, a stone path, Chinese scenery, red seals. The owner showed another app's puzzle map as the idea. Do not copy its art.
- The trial offer shows only what the store reports for that person, at most once a day, never on the website. The terms under the button are required by both stores.
- The free limit is still 10 rated puzzles a day.

## HSK 1 course (after 1.4.0, version not bumped)

- Read `docs/hsk1.md` first: files, rules, and how to change the content.
- The curriculum came from the owner's coach export. Its files were named "EXHO", a typo for Echo. Never use that name.
- The original export has the owner's study diary and PC paths. Do not commit it: this repo is public. `scripts/import-hsk.mjs` takes what the app needs.
- The export had no example sentences. All of `hsk1-bank.json` was written for Echo. Have a native speaker look at it when you can.
- A daily lesson in chat goes on from lesson 40: `docs/hsk-daily-coach.md`. Results are private and never go into this repo.
- `lifetimeCompletions` in `streak.ts` now keeps a stored count as it is. A day can count (finished HSK lesson) with no clear lines.

## 1.3.0 — new Home, word games, friends, Watch, two editions (merged to `main` 2026-12-25)

**Decisions**
- The owner wanted the *layout* of a well-known chess app's home screen. Only the layout is shared. Every drawing, name, color and text is ours. Keep it that way: copied art can get the app removed from Google Play, and a test forbids other products' names in `src`.
- **Accounts are a name and a password.** No email, no phone, no chat. If you add any of those, the privacy page, the delete-data page, the Data safety answers and the content rating all change.
- **Challenge codes work without a server** (`EC1.…` = game, seed, name, score, checksum). The game is rebuilt from the seed, so both people must have the same word bank and the same rules. When you change `word-topics.json`, the packs, or how a game is made, people on two versions get different games for one code. Then raise `MARK` in `src/friends/code.ts` to `EC2`, so an old app refuses the code and does not show a wrong game.
- The other player's score stays hidden until you have played, both in the app and on the server.
- The cat opponent says it is the cat. Never dress up a bot as a person.
- Days follow the phone's time zone (`followDeviceCalendar` in `src/practice/shanghai.ts`). The old function names still say Shanghai.
- Word decks (`WordCard`, `useWordDeck`) are still in the code but nothing opens them. The word games took their place.

**Rules**
- New pack lines go at the **end** of the pack. The index is the clip's file name and the learner's saved place.
- A word for the bank needs English, 汉字 and pinyin in `word-topics.json`. Then run `npm run pinyin` (it fills `also`, so that a word never fits two families, and fails on a misfit), `scripts/generate-coach-audio.py`, and the tests.
- Single words are recorded with a lead-in ("The next word is, …") that is cut off afterwards (`after_pause` in `scripts/echo_voices.py`). Both voices mumble a word that stands alone.
- Imports in `server/` and `api/` need the `.js` ending, or Vercel cannot load them.
- The database address is taken apart in `connectionPlan` (`server/db.ts`). Neon adds `channel_binding=require`, the driver would pass that on, and Postgres refuses it. The tables are made in one locked step (`SETUP` in `server/schema.ts`), because several copies of the function can start together.

## 1.2.0 — puzzles, coach, Echo Plus (merged to `main` 2026-12-23)

**What was added**
- Tabs then: Practice, Translate, Puzzles, Coach.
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
- Never write a price in the app (the one exception is zero, in the store's currency, when the store reports a free trial: `zeroPrice` in `src/plus/plans.ts`), and never unlock Plus on anything but Google Play's answer. `VITE_ECHO_PLUS_PREVIEW=1` is for the owner's private look only.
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
- versionCode 8 / versionName 1.1.0. `docs/closed-testing-1.4.0.md` (was 1.1.0): build steps, release notes (EN/中文), tester checklist. New personal Play accounts need **12 testers opted in for 14 consecutive days** before production.

### Commit 2 — "Hide Word decks" (`fa59ea2`)
- Practice first, Translate second, word decks hidden. (Replaced by the tabs of 1.3.0.)
- Play screenshots/listing/release notes updated to match.

### Commit 3 — AGENTS.md (`06b73b4`)

### Commit 4 — "Try again" voice
- Clear line → the existing success chime (`public/assets/victory.wav`, `playVictory`).
- Partial / miss / unclear line → after 450 ms a spoken encouragement in the learner's **other** language (`playEncourage` in `src/speech/victory.ts`): English learners hear 中文 "没关系，我们再试一次。" (`public/audio/encourage/zh.mp3`); Chinese learners hear "Good try! Let's try again." (`public/audio/encourage/en.mp3`). Voices as in the 1.2.0 rules above. Muted when Settings → Sounds & vibration is off.

## Rules and gotchas

- **Two stores.** Text that an iPhone shows must not say Google, Play or Android, and the Play app must not say App Store. Use `storeName()` and `platform()`. The iPhone self-test and `tests/ios.test.ts` look for it.
- **ICP number** (粤ICP备2025451734号-1): `src/ui/icp.ts`. It shows only on the domain it was filed for (`ICP_HOSTS`, empty until the owner names it), never on github.io, vercel.app or in the store apps.
- The version is in `package.json`, `android/app/build.gradle` and the Xcode project. Raise all three together.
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
- An effect must not return what a browser call returns: write `useEffect(() => { node.scrollIntoView(); }, [])` with braces. Newer Chrome returns a promise there, and React crashes when it tries to call it.
- Every screen that opens over the tabs must call `useBack` (`src/ui/back.ts`), or Android Back will skip it.
- Commit/branch: work on a feature branch; `main` deploys GitHub Pages.

## Open items / next ideas

1. Build the signed AAB from `main`, start the Play closed test (`docs/closed-testing-1.4.0.md`), create the Echo Plus products (`docs/echo-plus.md`), and connect a database to open friends accounts (`docs/friends-server.md`). In mainland China `*.vercel.app` is often blocked, so accounts there need another address.
2. Measure Say it speed on real (older) phones; if Whisper base is often >8 s, make Fast the default.
3. Real-voice accuracy check (benchmarks used the app's own TTS clips).
4. Content: more role-plays and courses. Hospital, renting, bank, trains, parcels and home repairs exist since 1.2.0.
5. Domestic Android stores (Huawei, Xiaomi, OPPO, vivo, 应用宝) need APP备案 and usually 软著.
6. Ideas not yet built: home-screen widget, share-a-card image with QR for WeChat, Rive/Lottie cat animations by an illustrator.
