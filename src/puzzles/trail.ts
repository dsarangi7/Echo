import type { PuzzleRecord } from "./store";

/**
 * The trail: rated puzzles as a walk through China. Every STEP_PUZZLES right answers is one
 * step. The rating goes up and down, but nobody ever walks backwards.
 *
 * Nothing extra is saved. The step follows from the number of puzzles solved, so people who
 * played before the trail existed start where they already are.
 */
export const STEP_PUZZLES = 4;
export const REGION_STEPS = 12;

export type RegionId = "tea" | "bamboo" | "water" | "wall" | "snow";
export type Region = { id: RegionId; en: string; zh: string };

/** After the last one the walk starts over, with higher numbers. */
export const REGIONS: readonly Region[] = [
  { id: "tea", en: "Tea hills", zh: "茶山" },
  { id: "bamboo", en: "Bamboo grove", zh: "竹林" },
  { id: "water", en: "Water town", zh: "水乡" },
  { id: "wall", en: "Great Wall", zh: "长城" },
  { id: "snow", en: "Snow mountain", zh: "雪山" },
];

export type Place = {
  /** The step being walked now, from 1. */
  step: number;
  /** Right answers on it so far, 0 to STEP_PUZZLES - 1. */
  done: number;
};

export function placeOf(record: Pick<PuzzleRecord, "solved">): Place {
  return { step: Math.floor(record.solved / STEP_PUZZLES) + 1, done: record.solved % STEP_PUZZLES };
}

export function regionOf(step: number): Region {
  return REGIONS[Math.floor((step - 1) / REGION_STEPS) % REGIONS.length]!;
}

/** The first step of a region carries its gate. */
export const isGate = (step: number): boolean => (step - 1) % REGION_STEPS === 0;

/** Steps to draw: a little behind, and enough ahead to make you curious. */
export function stepsAround(step: number, behind = 5, ahead = 11): number[] {
  const from = Math.max(1, step - behind);
  return Array.from({ length: step + ahead - from + 1 }, (_, i) => from + i);
}

/** Where a stone lies across the screen, in percent. The path swings slowly from side to side. */
const SWING = [50, 65, 76, 68, 52, 36, 24, 34] as const;
export const across = (step: number): number => SWING[(step - 1) % SWING.length]!;

const DIGITS = "零一二三四五六七八九";
/** 1 → 一, 14 → 十四, 120 → 一百二十. The number on the seal teaches a number. */
export function hanNumber(n: number): string {
  if (n < 10) return DIGITS[n]!;
  if (n < 100) return `${n < 20 ? "" : DIGITS[Math.floor(n / 10)]}十${n % 10 ? DIGITS[n % 10] : ""}`;
  if (n >= 1000) return String(n);
  const rest = n % 100;
  const tail = rest === 0 ? "" : rest < 10 ? `零${DIGITS[rest]}` : `${DIGITS[Math.floor(rest / 10)]}十${rest % 10 ? DIGITS[rest % 10] : ""}`;
  return `${DIGITS[Math.floor(n / 100)]}百${tail}`;
}
