import type { Lang } from "../practice/types";
import { seeded, shuffle } from "../puzzles/random";
import { bankFor, type BankWord } from "./bank";

/** Quick pairs: five words, five meanings, next board. One minute. */
export const PAIRS_MS = 60_000;
export const PAIRS_ON_BOARD = 5;
/** A wrong pair costs time, so guessing does not pay. */
export const PAIRS_MISS_MS = 2_000;

export type PairBoard = { words: BankWord[]; meanings: { id: string; text: string }[] };

/** Boards for one game, in order. More than anyone can finish in a minute. */
export function pairBoards(lang: Lang, seed: string, count = 24): PairBoard[] {
  const rng = seeded(`pairs:${lang}:${seed}`);
  const pool = shuffle(rng, bankFor(lang));
  const boards: PairBoard[] = [];
  let at = 0;
  while (boards.length < count) {
    const words: BankWord[] = [];
    let guard = 0;
    while (words.length < PAIRS_ON_BOARD && guard < pool.length) {
      const word = pool[at % pool.length]!;
      at += 1;
      guard += 1;
      // Two words with one meaning, or one inside the other, would make a pair unfair.
      const clash = words.some((other) => near(other.meaning, word.meaning) || near(other.text, word.text));
      if (!clash) words.push(word);
    }
    boards.push({ words, meanings: shuffle(rng, words.map((word) => ({ id: word.text, text: word.meaning }))) });
  }
  return boards;
}

function near(a: string, b: string): boolean {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  return x === y || x.split(" ").includes(y) || y.split(" ").includes(x) || (/\p{Script=Han}/u.test(x) && (x.includes(y) || y.includes(x)));
}
