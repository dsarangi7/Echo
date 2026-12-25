/**
 * Bring the HSK 1 curriculum export into the app.
 *
 *   node scripts/import-hsk.mjs path/to/curriculum.json
 *
 * Writes src/data/hsk1.json. Hanzi, pinyin and meanings are copied as they are; `npm run pinyin`
 * never touches this file. Three things change on the way in:
 *   - FIXES corrects tone notes that contradict the entry's own pinyin, each with its reason.
 *   - Coaching remarks inside a meaning move out, so a card shows only the meaning.
 *   - The export's private parts (file paths, coach log, study diary, answer-key status) stay out.
 *     This repository and the app are public.
 */
import { readFileSync, writeFileSync } from "node:fs";

const from = process.argv[2];
if (!from) {
  console.error("Usage: node scripts/import-hsk.mjs path/to/curriculum.json");
  process.exit(1);
}
const raw = JSON.parse(readFileSync(from, "utf8"));

/** id → corrected note. */
const FIXES = {
  41: "second xie is neutral",
  52: "first ba 4th tone, second ba neutral", // said: both syllables 4th tone
  53: "first ma 1st tone, second ma neutral", // said: both syllables 1st tone
  81: "you 吃 it, never 喝",
  94: "huà keeps its 4th tone", // said: huà neutral
  129: "3+3: the first 3rd tone rises, so say shuíguǒ", // said: the second one changes
  141: "4+4: jiào keeps its 4th tone", // said: jiào near-neutral
  201: "say yìqǐ: 一 falls before a 3rd tone",
  202: "say yìxiē: 一 falls before a 1st tone",
  204: "3+3: the first 3rd tone rises, so say suóyǐ",
};

/** Meanings with a coaching remark mixed in. */
const MEANINGS = {
  81: "dish, vegetable",
  97: "Chinese (the language)",
  103: "to sit; to take (a vehicle)",
  123: "English (the language)",
  134: "cup, glass",
  143: "to hit; to make (a call)",
  180: "to meet, to see (a person)",
  207: "on, on top of; up",
  208: "under, below; down",
};
const REMARKS = {
  97: "yǔ is 3rd tone",
  134: "zi is neutral; 杯 alone is the measure word",
  143: "打电话 = to make a phone call",
  180: "you know it from 再见",
  207: "上车 = to get on",
  208: "下车 = to get off",
  // The rest point at other days of the coach's log, which a new learner has not seen.
  118: "想 + verb",
  124: "2+3",
  125: "2+3",
  135: "zi is neutral",
  137: "2nd tone",
  144: "3+1",
  147: "2+2; goes before the verb",
  153: "sounds exactly like 坐 (to sit, to ride): the object tells you which",
  156: "2+2",
  163: "zi is neutral",
  165: "3rd tone",
  178: "2nd tone",
  184: "fu is neutral",
  185: "zi is neutral",
  186: "2nd tone",
  189: "1st tone; 红 hóng is 2nd",
  190: "见 as in 再见",
  193: "再 + verb",
  199: "别 + verb",
  209: "房间里 = in the room",
  212: "2nd tone",
  213: "2+1",
};

const words = raw.words.map((w) => ({
  id: w.id,
  hanzi: w.hanzi,
  pinyin: w.pinyin,
  meaning: MEANINGS[w.id] ?? w.meaning_core,
  note: FIXES[w.id] ?? REMARKS[w.id] ?? w.notes ?? null,
  bandId: w.band_id,
  introduced: w.introduced,
  /** Archive date. The app moves it to the learner's first day before using it. */
  nextReview: w.next_review,
  status: w.status,
}));

const patterns = raw.patterns.map((p) => ({
  id: p.id,
  formula: p.id === "P35" ? "num + 只 + body part / animal" : p.formula, // said: 只 + num
  exampleHanzi: p.example_hanzi,
  examplePinyin: p.example_pinyin,
  exampleEn: p.example_en,
  introduced: p.introduced,
  teachingPoint: p.teaching_point,
}));

const out = {
  meta: {
    version: raw.meta.compiled_on,
    exam: raw.exam_blueprint.version,
    wordsLogged: raw.meta.words_logged,
    syllabusTarget: raw.meta.syllabus_target,
  },
  exam: {
    totalItems: raw.exam_blueprint.total_items,
    durationMin: raw.exam_blueprint.duration_min,
    passScore: raw.exam_blueprint.pass_score,
    maxScore: raw.exam_blueprint.max_score,
    parts: raw.exam_blueprint.sections.flatMap((s) => s.parts.map((p) => ({ tag: p.id, section: s.id, items: p.items }))),
  },
  errorTags: raw.error_tags,
  srsDays: raw.pedagogy.srs_intervals_days,
  bands: raw.bands.map((b) => ({ id: b.id, date: b.date, label: b.label, wordIds: b.word_ids })),
  words,
  supportWords: raw.support_words.map((s) => ({ hanzi: s.hanzi, pinyin: s.pinyin, meaning: s.meaning, role: s.role })),
  patterns,
  traps: raw.traps.map((t) => ({ id: t.id, tags: t.tags.split("/"), contrast: t.contrast, rule: t.rule })),
  // The lesson days only. What was scored, missed or skipped on them is the owner's own diary.
  sessions: raw.sessions.map((s) => ({
    date: s.date,
    newWords: s.new_words,
    bandId: s.new_words > 0 ? (raw.bands.find((b) => b.date === s.date)?.id ?? null) : null,
  })),
};

writeFileSync(new URL("../src/data/hsk1.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
console.log(`${words.length} words, ${out.supportWords.length} support words, ${patterns.length} patterns, ${out.traps.length} traps, ${out.bands.length} bands, ${out.sessions.length} sessions`);
