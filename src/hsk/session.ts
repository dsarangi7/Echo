import { addShanghaiDays } from "../practice/shanghai";
import { seeded, shuffle } from "../puzzles/random";
import { bank, isListening } from "./bank";
import { curriculum, patternsOf, wordOf } from "./curriculum";
import { baseOf, fits, makeMany, MAKERS, read } from "./items";
import { exampleOf, makeRecall, RECALL_MIX, type RecallItem } from "./recall";
import type { WordStates } from "./srs";
import { TAGS, type ErrorTag, type QuizItem } from "./types";

export const NEW_PER_DAY = 8;
export const RECALL_COUNT = 5;
export const REPAIR_COUNT = 3;
/** Mistakes older than this no longer steer the repair drill. */
export const REPAIR_DAYS = 14;

export type Miss = { day: string; tag: ErrorTag; item: string; from: "lesson" | "mock" | "recall" };

export type SessionPlan = {
  day: string;
  seed: string;
  bandId: string | null;
  recall: RecallItem[];
  newIds: number[];
  patternIds: string[];
  listening: QuizItem[];
  reading: QuizItem[];
  /** Extra items for the tag that goes wrong most. They sit in the listening or the reading step. */
  repair: { tag: ErrorTag; ids: string[] } | null;
  flashcards: number[];
  /** A sentence to say, as its source text. */
  say: string;
};

export type Learner = {
  words: WordStates;
  log: Miss[];
  /** Item bases used lately, oldest first. */
  seen: string[];
  /** Pattern ids shown, oldest first. */
  patterns: string[];
};

const ORDER: number[] = curriculum.bands.flatMap((band, i) => (i === 0 ? bank.firstBand : band.wordIds));
const isRecognition = (id: number) => wordOf(id).status === "R-only";

/** The first band with a word that was not taught yet. Null when all of them were. */
export function currentBand(words: WordStates): string | null {
  const id = ORDER.find((one) => !words[one] && !isRecognition(one));
  return id === undefined ? null : wordOf(id).bandId;
}

/** Today's new words: up to eight, from the current band only, never one that was taught before. */
export function nextNewWords(words: WordStates): number[] {
  const band = currentBand(words);
  if (!band) return [];
  const left = ORDER.filter((id) => wordOf(id).bandId === band && !words[id]);
  const taught = left.filter((id) => !isRecognition(id)).slice(0, NEW_PER_DAY);
  const last = left.every((id) => isRecognition(id) || taught.includes(id));
  // 礼拜 is only for recognising. It rides along with the end of its band.
  return last ? [...taught, ...left.filter(isRecognition)] : taught;
}

/**
 * Words for recall. Due words first, the longest overdue of each band in turn, so
 * practice moves through the bands instead of staying in one.
 */
export function recallWords(words: WordStates, today: string, count: number, seed: string): number[] {
  const rng = seeded(`rotate:${seed}`);
  const ids = Object.keys(words).map(Number).filter((id) => !isRecognition(id));
  const rounds = (list: number[]) => {
    const bands = new Map<string, number[]>();
    for (const id of shuffle(rng, list).sort((a, b) => words[a]!.due.localeCompare(words[b]!.due))) {
      const band = wordOf(id).bandId;
      bands.set(band, [...(bands.get(band) ?? []), id]);
    }
    // The band left alone the longest goes first.
    const lastSeen = (list: number[]) => list.reduce((max, id) => ((words[id]!.graded ?? "") > max ? words[id]!.graded! : max), "");
    const queue = [...bands.values()].sort((a, b) => lastSeen(a).localeCompare(lastSeen(b)));
    const out: number[] = [];
    for (let n = 0; queue.some((band) => band.length > n); n += 1) for (const band of queue) if (band[n] !== undefined) out.push(band[n]!);
    return out;
  };
  const due = rounds(ids.filter((id) => words[id]!.due <= today));
  if (due.length >= count) return due.slice(0, count);
  return [...due, ...rounds(ids.filter((id) => words[id]!.due > today))].slice(0, count);
}

export const dueCount = (words: WordStates, today: string) => Object.entries(words).filter(([id, word]) => word.due <= today && !isRecognition(Number(id))).length;

/** The tag with the most mistakes lately. On a tie, the one missed last. Null with fewer than two. */
export function dominantTag(log: readonly Miss[], today: string): ErrorTag | null {
  const since = addShanghaiDays(today, -REPAIR_DAYS);
  const recent = log.filter((miss) => miss.day > since);
  const score = (tag: ErrorTag) => recent.filter((miss) => miss.tag === tag).length;
  const last = (tag: ErrorTag) => recent.map((miss) => miss.tag).lastIndexOf(tag);
  const top = [...TAGS].sort((a, b) => score(b) - score(a) || last(b) - last(a))[0]!;
  return score(top) >= 2 ? top : null;
}

function repairItems(tag: ErrorTag, learner: Learner, known: ReadonlySet<number>, seed: string, avoid: Set<string>): QuizItem[] {
  // The last item missed comes first, then others of the same kind.
  const missed = [...new Set(learner.log.filter((miss) => miss.tag === tag && miss.from !== "recall").map((miss) => baseOf(miss.item)).reverse())];
  const out: QuizItem[] = [];
  for (const base of missed) {
    const item = MAKERS[tag](known, `${seed}.again`, { only: base });
    if (item && item.sourceWordIds.every((id) => known.has(id))) {
      out.push(item);
      break;
    }
  }
  out.forEach((item) => avoid.add(baseOf(item.id)));
  return [...out, ...makeMany(tag, REPAIR_COUNT - out.length, known, `${seed}.more`, avoid)];
}

/** Two patterns: the band's own the first time, then the ones not shown for the longest. */
export function pickPatterns(bandId: string | null, firstOfBand: boolean, shown: readonly string[], known: ReadonlySet<number>, seed: string): string[] {
  if (bandId && firstOfBand) {
    const own = patternsOf(bandId).map((pattern) => pattern.id);
    if (own.length >= 2) return own;
    if (own.length === 1) return [...own, ...recycled(shown, known, seed, own).slice(0, 1)];
  }
  return recycled(shown, known, seed, []).slice(0, 2);
}

function recycled(shown: readonly string[], known: ReadonlySet<number>, seed: string, not: readonly string[]): string[] {
  const taught = curriculum.patterns.filter((pattern) => {
    const band = curriculum.bands.find((one) => one.date === pattern.introduced);
    return !not.includes(pattern.id) && band?.wordIds.every((id) => known.has(id) || isRecognition(id));
  });
  return shuffle(seeded(`patterns:${seed}`), taught.map((pattern) => pattern.id)).sort((a, b) => shown.lastIndexOf(a) - shown.lastIndexOf(b));
}

/**
 * Today's 15 minutes. With new words left it is a lesson. With none left, or with
 * `review`, it is a review day: no new words and two patterns to go over again.
 */
export function buildSession(learner: Learner, today: string, options: { review?: boolean; seed?: string } = {}): SessionPlan {
  const seed = options.seed ?? today;
  const newIds = options.review ? [] : nextNewWords(learner.words);
  const bandId = newIds.length > 0 ? wordOf(newIds[0]!).bandId : null;
  const before = new Set(Object.keys(learner.words).map(Number));
  const known = new Set([...before, ...newIds]);

  const recall = recallWords(learner.words, today, RECALL_COUNT, seed).map((id, i) => makeRecall(id, RECALL_MIX[i % RECALL_MIX.length]!, before, seed));

  const firstOfBand = bandId !== null && !curriculum.words.some((word) => word.bandId === bandId && before.has(word.id));
  const patternIds = pickPatterns(bandId, firstOfBand, learner.patterns, known, seed);

  const avoid = new Set(learner.seen.slice(-60));
  const take = (tag: ErrorTag, count: number) => {
    const items = makeMany(tag, count, known, `${seed}.${tag}`, avoid);
    items.forEach((item) => avoid.add(baseOf(item.id)));
    // The same question should not be heard and then read on one day.
    if (tag === "L1") items.forEach((item) => avoid.add(baseOf(item.id).replace("L1", "R1")));
    if (tag === "L2") items.forEach((item) => avoid.add(baseOf(item.id).replace("L2", "R2")));
    return items;
  };
  const listening = [...take("L1", 1), ...take("L2", 2)];
  const reading = (["R1", "R2", "R3", "R4"] as const).flatMap((tag) => take(tag, 1));

  const tag = dominantTag(learner.log, today);
  const extra = tag ? repairItems(tag, learner, known, `${seed}.repair`, avoid) : [];
  (tag && isListening(tag) ? listening : reading).push(...extra);

  const flashcards = (newIds.length > 0 ? newIds.filter((id) => !isRecognition(id)) : recall.map((item) => item.wordId)).slice(-3);
  return {
    day: today,
    seed,
    bandId,
    recall,
    newIds,
    patternIds,
    listening,
    reading,
    repair: tag && extra.length > 0 ? { tag, ids: extra.map((item) => item.id) } : null,
    flashcards,
    say: sayAloud(newIds.length > 0 ? newIds : recall.map((item) => item.wordId), known, seed),
  };
}

/** The longest sentence from today's words that the learner can already read. */
function sayAloud(ids: readonly number[], known: ReadonlySet<number>, seed: string): string {
  const mine = ids.filter((id) => fits(known, exampleOf(id)));
  const from = mine.length > 0 ? mine : [...known].filter((id) => fits(known, exampleOf(id)));
  const top = shuffle(seeded(`say:${seed}`), from).sort((a, b) => read(bank.examples[b]!).zh.length - read(bank.examples[a]!).zh.length).slice(0, 3);
  return bank.examples[top[Math.floor(seeded(`say2:${seed}`)() * top.length)] ?? 11]!;
}
