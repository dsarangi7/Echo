# 课猫 Echo

**1.5.0 — HSK 1.** A 15-minute lesson a day and a mock test, on the Learn tab for people learning Chinese. See `docs/hsk1.md`.

**1.4.0 — the puzzle trail.** Rated puzzles are a walk through China: tea hills, bamboo grove, water town, Great Wall, snow mountain. Four right answers clear a step and press a seal with its number in Chinese. The place follows from the number of solved puzzles, so nobody walks backwards and nothing extra is stored. Where a store reports a free trial of Echo Plus, the app offers it after the day's first cleared step, at zero in the shopper's own currency, with the later price and how to cancel below it. There is an iPhone app project too ([docs/ios.md](docs/ios.md)).

**1.3.0 — a new Home, word games, friends, and Watch.** Tabs at the bottom: Home, Puzzles, Learn, Watch, More.

- **Two editions of one app.** Someone learning Chinese reads the app in English with small Chinese. Someone learning English reads it in Chinese with small English. Settings → App language can fix it either way. The welcome screen asks what you are learning and what for, and puts those lessons first.
- **Word games.** Quick pairs 快手配对 (one minute), Four families 四家团圆 (sixteen words, four hidden groups), Ink word 墨猜 (a hidden word, letter by letter; for Chinese its pinyin), and Speak-off 口语对决 (the same five lines, said out loud). Daily ones are the same for everyone. They use a bank of about 500 words in `src/data/word-topics.json`, each with a recorded clip.
- **Friends.** A challenge travels as a code in any chat app, with no account and no server. With an account (a name and a password, nothing else) learners add friends, find someone at their level and see results. There is no chat. The server is `api/echo.ts` + `server/`, and stays closed until a database is connected: [docs/friends-server.md](docs/friends-server.md).
- **Watch 看戏.** Every role-play as a short animated show with subtitles, slow speed, and “play a part yourself”.
- **100 new lines.** Chinese: first words, eating out, family dinner, making friends, getting around. English: everyday chat, cafes, travel, school and exams, talking about China. Four new role-plays.
- **The day is the learner's own.** Streaks and daily games follow the time zone of the phone, not Shanghai.
- **HSK 1** (Learn tab, while learning Chinese). A 15-minute lesson a day: recall, eight new words, listening, reading, and a line to say. 214 words in 26 bands, 52 sentence patterns, reviews after 1, 3, 7 and 21 days, and a drill for the kind of question you miss most. The mock test has 40 questions in 40 minutes and passes at 120 of 200. See `docs/hsk1.md`.

**1.2.0 — puzzles, a coach, and Echo Plus.**

- **Puzzles 解题.** Six kinds made from the app's own lines: Build it (word order), Good ear (which line did you hear), Fill the gap, Hear the tone (Chinese), Twin sounds, Best reply. Each has a rating and so does the learner (Elo-style, Paper → Bamboo → Ink → Silk → Jade → Master seal). One daily puzzle, the same for everyone that Shanghai day: hear it, build it, say it. One incense 一炷香 is three minutes or three misses.
- **Coach 教练.** The cat in glasses. A five-line warm-up each day from what is due (a clear line returns after 1, 3, 7, 16, 35 days; a missed one the same day), 16 role-plays (8 per language) where the other person talks and you answer out loud, and 10 study courses. After a miss it names the words that did not come through and gives the usual fix for that sound. It never claims to have heard an accent.
- **Seal album 印章册.** 15 seals, each for something really done.
- **Echo Plus.** An optional purchase in the Android app through Google Play. Everything free in 1.1.0 is still free. What is in it, and how the owner puts it on sale: [docs/echo-plus.md](docs/echo-plus.md). The website sells nothing.
- **Fixed.** Pinyin tone marks were drawn over the wrong letter (dan̄ for dān) because the Latin font had no combining accents that fit. `scripts/build-pinyin-font.py` builds the missing letters.

All progress stays on the device. Every recording uses a voice that may be used in a paid app: Piper's `en_US-kristin` and `en_US-norman` for English (public-domain recordings) and Kokoro v1.1-zh for Chinese (Apache 2.0).

**1.1.0 — the redesign.** Ink on rice paper with one red seal. Echo the cat is a character now: it listens (ears up, reacting to your voice), thinks while Whisper works, cheers on a clear line, worries on a miss, naps when left alone, and wears a scarf and lantern at Spring Festival (Asia/Shanghai calendar). A Clear presses a 很好 seal onto the card; a Partial presses 加油. Pinyin can be tone-colored. Taps and stamps have sound and vibration (Settings can turn each off). Fonts are self-hosted (Fraunces + a Noto Serif SC subset, `npm run fonts`) because Google Fonts does not load in mainland China. Icons, splash and Play graphics come from `scripts/make-brand-art.cjs`. Closed-testing steps: `docs/closed-testing-1.4.0.md`.

**Speech scoring.** Whisper often writes traditional characters (會議) and picks a homophone for a syllable you said right (才购 for 采购). Chinese scoring now folds both sides to simplified (OpenCC character table, `src/data/t2s.json`) and compares toneless pinyin readings (pinyin-pro, loaded on the first Chinese Say it). On the app's own clips this took Whisper tiny from about 60% to 91% of syllables matched. The Android app also bundles **Whisper base** as the default *Accurate* model (93%, about 1.5× slower, +77 MB); *Fast* (tiny) is one tap away in Settings. The website ships tiny only — the build deletes `models/Xenova/whisper-base` unless `CAPACITOR=1`.

Practice English or Chinese. The first visit opens on the cat. Tap the cat or Start, and that screen stays dismissed (remembered in this browser). Practice then uses a short bar — language, Practice / Translate, and the settings gear — so the card, Hear it / Say it, and the score stay on screen. Settings can show the cat again. One card at a time: the line you say is large, and the meaning sits underneath in a quieter color. Swipe the card, tap the side arrows, or use the arrow keys to move inside the open pack. Packs (office, taxi / 打车, Meituan, and the rest) open from Packs · 选一组, not as a list of every sentence. Cards rotate through a small paper palette so the line you are on stays easy to see. WeChat, browser, and voice-model notices sit at the bottom of the page. The language toggle is remembered in this browser.

English practice stays in the office: meetings, email, the factory, quality, and order documents. Chinese practice is for AYK work — orders, invoices, shipping documents, minutes, HR notices, drawings — plus Meituan delivery, Didi taxi rides, and class sets for tea-house ordering, online shopping, in-store shopping, and the supermarket.

English also has an Office words pack (办公词汇) in the same pack picker. Each Shanghai day opens five words: due reviews first, then new ones, until the deck is in rotation. Flip a card for the Chinese meaning and one office example, tap Hear it (the device voice, since these are not sentence clips), say the word, or pick the meaning. The first time you finish a word that day — a clear Say it or the right meaning — it counts once toward the same five-clear day streak. Sentence packs are unchanged.

Chinese cards show tone-marked pinyin, one syllable at a time, so that is the line you read. English cards still show the English sentence. Hear it speaks the sentence — the Chinese clips are the characters. Say it listens, then marks the words you matched in English or the syllables you matched in Chinese. The score is still a count of those characters, not an accent percentage.

The cat is an original mascot. Not Talking Tom, and not Talking Tat.

iPhone: the App Store version is prepared but not published. Steps for the owner: [docs/ios.md](docs/ios.md). Until then, open the site in Safari and choose Share → Add to Home Screen.

Live sites:

- GitHub Pages: https://dsarangi7.github.io/Echo/ (base `/Echo/`)
- Vercel: https://echo-psi-ashen.vercel.app and other `*.vercel.app` hosts (base `/`)

## How speech works

No paid API keys. Nothing is sent to Google Cloud, Azure, or OpenAI.

**Say it** runs quantized Whisper tiny in the browser with [`@xenova/transformers`](https://www.npmjs.com/package/@xenova/transformers) (ONNX, WebAssembly, one thread). The happy path does not call `webkitSpeechRecognition` or any other Google speech recognizer. The weights ship with this site under `public/models/Xenova/whisper-tiny/`. Say it does not download them from Hugging Face or hf-mirror.

- Vendored size is **about 44 MB**: quantized encoder `10,124,910` bytes, quantized merged decoder `30,727,765` bytes, plus tokenizer files (`tokenizer.json` is `2,480,466` bytes). That is the GitHub Pages payload for the model. The decoder stays under GitHub’s 50 MB file warning.
- Hear it does not wait for that download. The page starts loading the model immediately and the status line says **Wait a moment — downloading the voice model…** (and the same in 中文) until it is ready, with a percent when the sizes are known. You can still tap **Hear it** while that runs.
- Transformers.js loads those files from this origin (`/Echo/models/...` on GitHub Pages, `/models/...` on Vercel) and stores them in the **Cache API** (`transformers-cache`). The next Say it reuses that cache, including after you install the app. Remote model hosts are disabled (`allowRemoteModels` is false).
- The service worker does not precache the ONNX files. The decoder is about 29 MB, above the 12 MB precache cap, so a phone is not forced to download the model just to install the app.
- The ONNX runtime is a single WASM thread, so GitHub Pages does not need cross-origin isolation. That is what lets Safari load it. The build copies `ort-wasm-simd.wasm` and `ort-wasm.wasm` (about 10 MB together) into the site.
- Whisper tiny is the small multilingual model, on purpose, so phones can hold it. It will miss words, especially in Chinese. Misses are missing words or 字, marked on the pinyin syllables, not a fake accent score.
- If the copy on this site cannot be loaded, the status line says so in English and 中文 and says that Hear it still plays. Refresh and tap Say it to try again.

Chinese pinyin is pack data, not something the page builds. Each line in `src/data/pack-zh.json` has `py` (what you read) and `zh` (the characters). Hear it plays the recorded clip for that line, and if the clip cannot play the device voice speaks `zh`. Say it asks Whisper to transcribe Chinese and compares that transcript to `zh`, then paints the matching pinyin syllables. The cat's Chinese greeting is the same: `py` on `src/data/intro.json` is what you read, and the spoken line stays `zh`. `npm run pinyin` rewrites `py` with pinyin-pro (tone marks, neutral tone, and 一/不 sandhi) after a sentence edit. A few office words are overridden in that script — 重开, 公差, 超差, 起订量, 零点一, 送货单一起, 课猫 — and 这儿 is written `zhèr`. Class lines also override 买东西, 裙子, 华为, 试试, and 点儿.

**Hear it** plays a small pack of MP3s, about **5 MB for all 340 lines**. They were made with free voices:

- English: [Piper](https://github.com/rhasspy/piper) `en_US-kristin-medium` (female, US, public-domain recordings)
- 中文: [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) `zf_003` (female, Mandarin, Apache 2.0)

The Mandarin voice reads the pinyin on the card, so what a learner hears is what the card shows.

Any browser that can play MP3 can speak the lines, including Safari, Edge, Chrome, and Firefox, on desktop and on a phone. The clips are a little slower than conversation so a class can hear each word.

**Hear it pace** sits above the buttons: Slow / 慢, Normal / 正常, Fast / 快. It changes `playbackRate` and keeps pitch (`preservesPitch`). The choice is saved per language in this browser (`echo-hear-pace`), so slowing 中文 does not slow English. English starts on Normal, which is the clip’s own speed (`1`). 中文 starts on Slow, `0.75` — 25% lower rate, about 33% longer — so the Mandarin line is easier to shadow. Fast is `1.25`. The same pace is used for the cat’s introduction and, if the clip cannot play, for the device voice (its Normal rate stays `0.92`, multiplied by the pace). The Piper files themselves are unchanged.

On open, the cat says a short introduction in the current language (English in English mode, 中文 in 中文 mode). Tap the cat or the Echo nameplate to hear it again. Switching language speaks that introduction in the new language. The introduction is a recorded clip, same as Hear it, and it does not wait for the Say it model.

The clip plays from the same tap that hit Hear it (`playsInline`, `preload="auto"`). On iOS the page asks for playback audio so the ringer switch does not mute it. Say it switches that session to `play-and-record` before it opens the microphone, so the playback session does not block recording. The next Hear it sets playback again. If the clip does not start, Hear it tries the device `speechSynthesis` voice and prefers a sweet female voice when the system has one (Samantha, Aria, Jenny, Tingting, Xiaoxiao, and the other names in `src/practice/voices.ts`). That fallback is free and uses whatever the browser already has. It is not required for the 240 built-in sentences. If the clip and the device voice both fail, the page names the reason in English and 中文, and leaves the cat idle only after that note: the sound file is missing, playback was blocked, this line’s audio is still loading, or the device voice could not speak. That note does not say Hear it needs the voice model, and it does not say Hear it does not need it, so it does not clash with the Say it download line. Hear it still never uses the Whisper model.

The voices are not run inside the page. A live voice is 60 MB or more per language, and it would be a second ONNX runtime next to Whisper. The same free voices, saved as 40 kbps MP3, stay small and play everywhere.

To rebuild the clips after a sentence edit, install the voices and ffmpeg, then run `scripts/generate-audio.py` (setup is in `scripts/echo_voices.py`). The model files stay outside the repo.

## Translate

Translate sits beside Practice (翻译 / 练习), not inside Settings. Type a sentence or tap Speak. Speak uses the same on-device Whisper tiny microphone path as Say it. Hear it on the result uses the device voice (`speechSynthesis`) — the same fallback Hear it already uses when a Piper clip cannot play. The Piper files are only the 240 practice lines. If a translation happens to match one of those lines exactly, that clip plays instead.

The engine is [MyMemory](https://mymemory.translated.net/doc/spec.php) (`api.mymemory.translated.net`). The page calls it from the browser, so GitHub Pages and Vercel both work with no API key and no serverless route. Nothing is sent to OpenAI. Anonymous use is about 5,000 characters a day per IP address. A busy office network can hit that limit; the screen says so. An optional build-time `VITE_MYMEMORY_CONTACT` email (one MyMemory already accepts) raises the quota. It is not required, and it is not a secret key.

Direction starts on Auto. Chinese characters go 中文 → English, and Latin letters go English → 中文. EN → 中文 and 中文 → EN lock a direction. Swap exchanges the sentence and the translation. Lines stay at 500 characters, which is MyMemory's request limit. An empty Auto line is listened to as English until the text looks like 中文.

## Browsers

| | Hear it | Say it |
| --- | --- | --- |
| Chrome, Edge (desktop and Android) | MP3 pack | On-device Whisper |
| Safari (macOS, iOS 16.4+) | MP3 pack | On-device Whisper, mic permission required |
| Firefox | MP3 pack | On-device Whisper |
| Very old browsers without WebAssembly | MP3 pack still plays | The page stays up and explains that the voice model cannot start |

Say it needs a microphone and a user gesture on an HTTPS page. A file:// page cannot use the mic. The Say it tap calls `getUserMedia({ audio: true })` and `AudioContext.resume()` in that same turn, before it waits on anything. A phone that blocks the mic, has no input, or fails for another reason gets a different bilingual note: allow the microphone in the browser settings, no microphone on this device, or could not open it. The site does not send a Permissions-Policy that disables `microphone`.

The first visit needs a network once, for the 44 MB weights on this site. After that, recognition is on the device (Cache API). Hear it is offline as soon as the app shell and MP3s are cached, even if the voice model never loads.

### Phone check

Unit tests cover the tap order and the denied / no-mic / failed split. A real phone still needs a manual pass after deploy:

1. Open https://dsarangi7.github.io/Echo/ in Safari (iPhone) or Chrome (Android). The page must be HTTPS.
2. Tap **Say it**. The browser should prompt for the microphone, or use a permission you already allowed. It should not say “No microphone on this device / 这台设备没有麦克风” on a phone that has a mic.
3. Say the sentence, then tap **Say it** again or wait for the pause. The transcript stays on this device (Whisper tiny).
4. Block the microphone in the browser settings, tap **Say it** again, and confirm the note tells you to allow the microphone in the browser settings. That note is not the “no microphone” line.
5. If an in-app browser (WeChat) never shows the prompt, open the same HTTPS link in Safari or Chrome and allow the microphone there.

## Install (PWA)

The built site includes a web manifest and a service worker. On GitHub Pages (HTTPS) colleagues can install it:

- Chrome or Edge on desktop: the install icon in the address bar, or the browser menu.
- Android Chrome or Edge: menu → Install app, or Add to Home screen.
- iPhone or iPad Safari: Share → Add to Home Screen.
- Mac Safari: File → Add to Dock, or Share → Add to Dock.

`start_url` and `scope` follow the Vite base (`/Echo/` on GitHub Pages, `/` on Vercel). Theme color is the same dark background as the page.

The Android app is a separate install. It wraps this build and delivers a daily reminder plus a Monday streak summary while the app is closed, at the phone's own clock time. The practice streak is still counted in Asia/Shanghai. It reads the same `echo-practice-streak` and `echo-practice-reminder` records as the site. Build steps and the `com.ayk.echo` id are in [docs/android.md](docs/android.md). The privacy policy is [public/privacy/index.html](public/privacy/index.html). A Play Console draft, not an upload, is in [docs/play-store-listing.md](docs/play-store-listing.md).

## Run

```bash
npm install
npm run dev
```

Then open the local URL Vite prints. The dev server uses the `/Echo/` base unless `VITE_BASE`, `BASE_PATH`, or `VERCEL` is set. `npm run dev` copies the ONNX wasm into `public/onnx/` and starts the app with hot reload.

```bash
npm test
npm run build
npm run preview
```

`npm test` checks scoring, the Hear it order, the sentence packs, the voice-model wording, the Say it microphone errors, the deploy base (`/Echo/` or `/`), the Shanghai streak, the reminder copy, the Android reminder plan, and that the source does not call Web Speech Recognition.

`npm run build` copies the wasm, typechecks, and writes a static site to `dist/`. `npm run preview` serves that build.

## GitHub Pages

`.github/workflows/pages.yml` runs on every push to `main`. It installs with `npm ci`, builds with `npm run build`, and deploys `dist/` with GitHub Pages from Actions. That workflow sets `VITE_BASE=/Echo/`, so JS, CSS, icons, audio, and the favicon load under that path.

One-time repository setting (required before the first deploy succeeds):

**Settings → Pages → Build and deployment → Source: GitHub Actions**

After that, the workflow on `main` publishes the site. Re-run **Deploy GitHub Pages** from the Actions tab if a deploy failed before Pages was switched to GitHub Actions.

## Vercel

The same codebase deploys to Vercel at the site root. `vercel.json` rewrites unknown paths to `index.html` so a refresh still loads the app. Files that exist in `dist/` (JS, CSS, audio, models, the service worker) are served as themselves.

Vite chooses `base` in this order:

1. `VITE_BASE`, if it is set
2. `BASE_PATH`, if it is set
3. `/` when `CAPACITOR` or `VITE_CAPACITOR` is set (the Android release build)
4. `/` when `VERCEL` is set (Vercel sets this on production and preview builds)
5. `/Echo/` otherwise (local `npm run dev` and `npm run build`)

Set `VITE_BASE=/` in the Vercel project environment if you want the root base to be explicit. Leaving it unset is enough, because `VERCEL` selects `/`. Do not set `VITE_BASE=/Echo/` on Vercel. The PWA `start_url` and `scope` use that same base, so a Vercel build requests `/assets/...`, `/audio/...`, and `/models/...`.

To check the root build locally:

```bash
VITE_BASE=/ npm run build
npm run preview
```

`VERCEL=1 npm run build` is the same root base Vercel produces when `VITE_BASE` is unset.
