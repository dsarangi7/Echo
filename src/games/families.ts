import type { Lang } from "../practice/types";
import { sample, seeded, shuffle } from "../puzzles/random";
import { bankWord, fitsTopic, topicsFor, type BankWord, type Topic } from "./bank";
import type { GameResult } from "./types";

/** Four families: sixteen words, four topics of four. */
export const FAMILY_COUNT = 4;
export const FAMILY_SIZE = 4;
export const FAMILY_MISSES = 4;

export type Family = { topic: Topic; words: BankWord[] };
export type FamiliesPuzzle = { families: Family[]; tiles: BankWord[] };

/**
 * Two or three everyday topics and one or two tricky ones. A word is used only if it fits
 * exactly one of the four, so there is one answer.
 */
export function familiesPuzzle(lang: Lang, seed: string): FamiliesPuzzle {
  const rng = seeded(`families:${lang}:${seed}`);
  const all = topicsFor(lang);
  const plain = all.filter((topic) => !topic.trick);
  const tricky = all.filter((topic) => topic.trick);
  for (let round = 0; round < 400; round++) {
    const tricks = rng() < 0.4 ? 2 : 1;
    const picked = [...sample(rng, plain, FAMILY_COUNT - tricks), ...sample(rng, tricky, tricks)];
    const families: Family[] = [];
    const used = new Set<string>();
    for (const topic of picked) {
      const free = topic.words
        .map((word) => bankWord(lang, topic, word))
        .filter((word) => !used.has(word.text) && picked.every((other) => other === topic || !fitsTopic(other, lang, word.text)));
      if (free.length < FAMILY_SIZE) break;
      const words = sample(rng, free, FAMILY_SIZE);
      for (const word of words) used.add(word.text);
      families.push({ topic, words });
    }
    if (families.length < FAMILY_COUNT) continue;
    return { families, tiles: shuffle(rng, families.flatMap((family) => family.words)) };
  }
  throw new Error("No families puzzle for this seed");
}

/** The family these four belong to, or how many of them belong together. */
export function checkFamily(puzzle: FamiliesPuzzle, texts: readonly string[]): { found: Family | null; close: boolean } {
  let most = 0;
  for (const family of puzzle.families) {
    const inside = texts.filter((text) => family.words.some((word) => word.text === text)).length;
    if (inside === FAMILY_SIZE && texts.length === FAMILY_SIZE) return { found: family, close: false };
    most = Math.max(most, inside);
  }
  return { found: null, close: most === FAMILY_SIZE - 1 };
}

/** Two for each family found on your own, and one for each miss you did not need. */
export function familiesResult(found: number, misses: number, ms: number): GameResult {
  return { points: found * 2 + (found === FAMILY_COUNT ? FAMILY_MISSES - misses : 0), ms };
}

export const FAMILIES_BEST = FAMILY_COUNT * 2 + FAMILY_MISSES;
