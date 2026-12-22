import type { Lang } from "../practice/types";
import { packLines, type PuzzleLine } from "./lines";
import { makePuzzle, wordTiles, MAX_TILES, MIN_TILES, type Puzzle } from "./puzzles";
import { seeded } from "./random";

/**
 * One line a day, in three steps: hear it, build it, say it.
 * Everyone practicing the same language gets the same line on the same Shanghai day.
 */
export type Daily = { day: string; lang: Lang; line: PuzzleLine; ear: Puzzle; order: Puzzle };

function dayNumber(day: string): number {
  return Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
}

export function dailyFor(lang: Lang, day: string): Daily {
  const lines = packLines(lang).filter((line) => {
    const count = wordTiles(lang, line.text).length;
    return count >= MIN_TILES + 1 && count <= MAX_TILES;
  });
  // A fixed stride visits every line once before any repeat.
  const stride = [37, 41, 43, 47, 53].find((n) => lines.length % n !== 0) ?? 1;
  const line = lines[(((dayNumber(day) * stride) % lines.length) + lines.length) % lines.length]!;
  const rng = seeded(`daily:${lang}:${day}`);
  return {
    day,
    lang,
    line,
    ear: makePuzzle("ear", lang, rng, { line, hard: true }),
    order: makePuzzle("order", lang, rng, { line, hard: false }),
  };
}
