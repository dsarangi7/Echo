import type { Lang } from "../practice/types";
import { packLines, type PuzzleLine } from "../puzzles/lines";
import { sample, seeded } from "../puzzles/random";

/** Speak-off: both players say the same five lines from one pack. */
export const LESSON_LINES = 5;
export const LINE_POINTS = { clear: 2, partial: 1, miss: 0 } as const;

/** The seed carries the pack: "Eating out#k3x9". */
export function lessonSeed(set: string, seed: string): string {
  return `${set}#${seed}`;
}

export function lessonLines(lang: Lang, seed: string): PuzzleLine[] {
  const cut = seed.lastIndexOf("#");
  const all = packLines(lang);
  const own = all.filter((line) => line.set === seed.slice(0, cut));
  return sample(seeded(`lesson:${lang}:${seed}`), own.length >= LESSON_LINES ? own : all, LESSON_LINES);
}
