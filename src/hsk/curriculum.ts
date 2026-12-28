import raw from "../data/hsk1.json";
import { TAGS, type Curriculum, type Pattern, type Word } from "./types";

/** The compiled HSK 1 curriculum. Vocabulary is only ever read from here. */
export const curriculum = raw as unknown as Curriculum;

export const EXPECTED = { words: 214, supportWords: 14, patterns: 52, traps: 24, bands: 26 } as const;
/** Lesson days in the archive. The coach adds one each weekday, so a newer export has more. */
export const SESSIONS_AT_LEAST = 39;

/** 会 or 能 is not a Level 1 question, so 能 stays out of every generated line. */
export const EXCLUDED = "能";

const TONE = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜĀÁǍÀĒÉĚÈŌÓǑÒ]/;
/** Words that are one neutral syllable, so they carry no mark. */
const NEUTRAL = new Set(["吗", "吧", "呢"]);

/** Empty when the import is whole. Runs when the HSK screen opens, and in the tests. */
export function curriculumIssues(data: Curriculum = curriculum): string[] {
  const out: string[] = [];
  for (const [key, count] of Object.entries(EXPECTED)) {
    const have = (data[key as keyof typeof EXPECTED] as unknown[] | undefined)?.length ?? 0;
    if (have !== count) out.push(`${key}: ${have}, expected ${count}`);
  }
  if (data.sessions.length < SESSIONS_AT_LEAST) out.push(`sessions: ${data.sessions.length}, expected ${SESSIONS_AT_LEAST} or more`);
  const ids = new Set(data.words.map((w) => w.id));
  if (ids.size !== data.words.length) out.push("duplicate word id");
  const banded = data.bands.flatMap((band) => band.wordIds);
  if (banded.length !== ids.size || banded.some((id) => !ids.has(id))) out.push("bands and words do not match");
  for (const word of data.words) {
    if (!NEUTRAL.has(word.hanzi) && !TONE.test(word.pinyin)) out.push(`no tone mark: ${word.hanzi} ${word.pinyin}`);
    if (word.status !== (word.hanzi === "礼拜" ? "R-only" : "new")) out.push(`imported status: ${word.hanzi} ${word.status}`);
    if (word.hanzi === EXCLUDED) out.push(`${EXCLUDED} is not a Level 1 word`);
  }
  for (const pattern of data.patterns) if (!TONE.test(pattern.examplePinyin)) out.push(`no tone mark: ${pattern.id}`);
  if (data.exam.parts.reduce((sum, part) => sum + part.items, 0) !== data.exam.totalItems) out.push("exam parts do not add up");
  if (data.exam.parts.some((part) => !TAGS.includes(part.tag))) out.push("unknown exam part");
  return out;
}

const byId = new Map(curriculum.words.map((word) => [word.id, word]));

export function wordOf(id: number): Word {
  const word = byId.get(id);
  if (!word) throw new Error(`No HSK word ${id}`);
  return word;
}

export const bandOf = (id: string) => curriculum.bands.find((band) => band.id === id) ?? null;

/** Patterns first taught with a band. A few early bands have none. */
export function patternsOf(bandId: string): Pattern[] {
  const date = bandOf(bandId)?.date;
  return curriculum.patterns.filter((pattern) => pattern.introduced === date);
}
