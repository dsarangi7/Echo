# HSK 1

HSK 1 is a card on the Learn tab, for people learning Chinese. It teaches 214 words of the HSK 3.0 Level 1 list in 15 minutes a day and has a timed mock test. It is free.

## Where things are

| What | File |
| --- | --- |
| Curriculum: 214 words, 14 support words, 52 patterns, 24 traps, 26 bands, 39 lesson days | `src/data/hsk1.json` (written by `scripts/import-hsk.mjs`) |
| Echo's own sentences: examples, picture lines, questions and replies, gaps, ★ stories | `src/data/hsk1-bank.json` |
| Import check, runs when it opens and in the tests | `curriculumIssues` in `src/hsk/curriculum.ts` |
| Words → characters, pinyin, word ids | `src/hsk/lexicon.ts` |
| The six item makers L1, L2, R1, R2, R3, R4 | `src/hsk/items.ts` |
| Recall questions | `src/hsk/recall.ts` |
| Reviews (1 / 3 / 7 / 21 days) | `src/hsk/srs.ts` |
| The five-step lesson, repair drills, band rotation | `src/hsk/session.ts` |
| Mock test and scoring | `src/hsk/mock.ts` |
| What is stored (`echo-hsk1`) | `src/hsk/store.ts` |
| Picture bank, about 50 drawings | `src/components/hsk/Picture.tsx` |
| The daily lesson as text, for a coach in chat | `src/hsk/coach.ts`, `scripts/hsk-coach.mjs`, [hsk-daily-coach.md](hsk-daily-coach.md) |
| Clips, `public/audio/hsk/` | `src/hsk/clips.ts`, `scripts/generate-hsk-audio.py` |

## Rules

- **Vocabulary comes from the curriculum.** Bank sentences are written as curriculum words with spaces between them (`我 喝 茶 。 | I drink tea.`). A word that is not in the curriculum throws. Pinyin is never typed by hand in the bank.
- **Order on a card:** characters, then pinyin with tone marks, then English.
- **Nothing is claimed.** Every word starts as `new`. `known` needs two right recalls at least 7 days apart, and a miss takes it away. There are no imported scores.
- **A lesson only uses words the learner has met**, plus the support words. A test walks through all 27 lesson days to check this.
- **New words come from the current band only**, eight a day. 礼拜 is only for recognising, so it does not count toward the eight and is never quizzed.
- **Every wrong answer gets a tag.** Recall misses use the part they train: meaning R1, English to Chinese R3, tone L1, sentence R3. The tag with the most misses in 14 days adds three items to the next lesson.
- **能 is not taught at Level 1.** A test keeps it out.
- The mock shows no pinyin and no answers, and each line plays twice. If a clip cannot play, it shows the pinyin script, because the question could not be answered otherwise.
- A finished lesson counts the practice day. It adds no "clear lines", because it can be finished without speaking.

## Changing things

```bash
node scripts/import-hsk.mjs path/to/curriculum.json   # a new export
npx vitest run tests/hsk.test.ts
VOICES=/path python3 scripts/generate-hsk-audio.py    # after any new sentence (Python 3.12)
npm run fonts                                         # after any new character
```

- `npm run pinyin` does not touch the HSK files.
- The importer leaves out the export's file paths, coach log and study diary, because this repository is public. It also corrects tone notes that contradict the entry's own pinyin. Each correction is in `FIXES`, with what the export said.
- To add words, extend the export (same shape: band, words, patterns), raise `EXPECTED` in `curriculum.ts`, and give each word an example and a kind in the bank. The tests list what is missing.

## Not built yet

- The other 86 or so words of the 300-word list.
- A screen for writing your own items.
- FSRS-style reviews. They need real graded answers first. `log` and `words` in the store already keep them.
