import { addShanghaiDays } from "../practice/shanghai";
import { curriculum } from "./curriculum";
import type { SrsStatus } from "./types";

/**
 * When an HSK word comes back: 1, 3, 7, then 21 days after each time it is remembered.
 * This is separate from the Office words deck (1, 2, 4, 7), which keeps its own rules.
 */
export const LADDER = [1, 3, 7, 21] as const;
/** "Known" needs two passes this far apart. */
export const KNOWN_GAP_DAYS = 7;

export type WordState = {
  /** Place on the ladder: the wait before the next review is LADDER[step]. */
  step: number;
  due: string;
  status: Exclude<SrsStatus, "R-only">;
  /** Day of the first pass since the last miss. */
  since: string | null;
  /** Last day it was graded. One grade a day counts. */
  graded: string | null;
  misses: number;
};

export type WordStates = Record<number, WordState>;

export const dayGap = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** A word that was just taught: first review tomorrow. Nothing is claimed about how well it is known. */
export function introduce(today: string): WordState {
  return { step: 0, due: addShanghaiDays(today, LADDER[0]), status: "new", since: null, graded: null, misses: 0 };
}

/** One recall answer. A miss comes back tomorrow, from the start of the ladder. */
export function grade(state: WordState, right: boolean, today: string): WordState {
  if (!right) {
    return { step: 0, due: addShanghaiDays(today, 1), status: "learning", since: null, graded: today, misses: state.misses + 1 };
  }
  // Early or repeated right answers are practice. They do not stretch the wait.
  if (state.graded === today || state.due > today) return state;
  const step = Math.min(LADDER.length - 1, state.step + 1);
  const since = state.since ?? today;
  const known = state.status === "known" || dayGap(since, today) >= KNOWN_GAP_DAYS;
  return { ...state, step, due: addShanghaiDays(today, LADDER[step]!), status: known ? "known" : "learning", since, graded: today };
}

/** A word that decided a wrong quiz answer: see it tomorrow, but keep its place on the ladder. */
export function pullForward(state: WordState, today: string): WordState {
  const tomorrow = addShanghaiDays(today, 1);
  return state.due > tomorrow ? { ...state, due: tomorrow } : state;
}

/**
 * For someone who already studied the whole archive. The old review dates keep their
 * spacing and move so that the first one lands on `today`. Every word still starts as
 * "new", because no answer was ever graded.
 */
export function rebase(today: string): WordStates {
  const dated = curriculum.words.filter((word) => word.nextReview !== null);
  const first = dated.reduce((min, word) => (word.nextReview! < min ? word.nextReview! : min), dated[0]!.nextReview!);
  const out: WordStates = {};
  for (const word of dated) {
    out[word.id] = { ...introduce(today), due: addShanghaiDays(today, dayGap(first, word.nextReview!)) };
  }
  // 礼拜 has no review date. It was met, and it is never quizzed.
  for (const word of curriculum.words) out[word.id] ??= introduce(today);
  return out;
}
