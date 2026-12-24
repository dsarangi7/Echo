import { curriculum } from "./curriculum";
import { baseOf, makeMany } from "./items";
import { TAGS, type ErrorTag, type QuizItem } from "./types";

/** The 40-question mock: 10 L1, 10 L2, then 5 each of R1–R4. Words from the whole curriculum. */
export const MOCK_MS = curriculum.exam.durationMin * 60_000;
export const POINTS = curriculum.exam.maxScore / curriculum.exam.totalItems;
export const PASS = curriculum.exam.passScore;
/** Each listening line plays this many times, as in the exam. */
export const PLAYS = 2;

export function buildMock(seed: string): QuizItem[] {
  const avoid = new Set<string>();
  return curriculum.exam.parts.flatMap(({ tag, items: count }) => {
    const items = makeMany(tag, count, null, `mock.${seed}.${tag}`, avoid);
    for (const item of items) {
      const base = baseOf(item.id);
      // A line that was heard is not read again in the same test.
      if (base !== "R1:pair") avoid.add(base).add(base.replace("L1", "R1").replace("L2", "R2"));
    }
    return items;
  });
}

export type MockResult = {
  day: string;
  seed: string;
  /** 0–200. Five points for each right answer. */
  score: number;
  listening: number;
  reading: number;
  passed: boolean;
  /** Right answers and questions in each part. */
  tags: Record<ErrorTag, { right: number; of: number }>;
  dominantTag: ErrorTag | null;
  answers: (number | null)[];
};

export function scoreMock(items: readonly QuizItem[], answers: readonly (number | null)[], day: string, seed: string): MockResult {
  const tags = Object.fromEntries(TAGS.map((tag) => [tag, { right: 0, of: 0 }])) as MockResult["tags"];
  items.forEach((item, i) => {
    tags[item.tag].of += 1;
    if (answers[i] === item.answer) tags[item.tag].right += 1;
  });
  const points = (list: readonly ErrorTag[]) => list.reduce((sum, tag) => sum + tags[tag].right, 0) * POINTS;
  const listening = points(["L1", "L2"]);
  const reading = points(["R1", "R2", "R3", "R4"]);
  const wrong = (tag: ErrorTag) => tags[tag].of - tags[tag].right;
  const share = (tag: ErrorTag) => (tags[tag].of ? wrong(tag) / tags[tag].of : 0);
  // Most mistakes. On a tie, the part with the worse share, because listening parts are twice as long.
  const top = [...TAGS].sort((a, b) => wrong(b) - wrong(a) || share(b) - share(a))[0]!;
  const score = listening + reading;
  return { day, seed, score, listening, reading, passed: score >= PASS, tags, dominantTag: wrong(top) > 0 ? top : null, answers: items.map((_, i) => answers[i] ?? null) };
}
