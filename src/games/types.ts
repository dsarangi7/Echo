import type { Lang } from "../practice/types";

export type GameId = "pairs" | "families" | "ink" | "lesson";

export const GAMES: readonly { id: GameId; en: string; zh: string; how: string; zhHow: string }[] = [
  { id: "pairs", en: "Quick pairs", zh: "快手配对", how: "Match words and meanings for one minute.", zhHow: "一分钟，把词和意思配成对。" },
  { id: "families", en: "Four families", zh: "四家团圆", how: "Sixteen words, four hidden families.", zhHow: "十六个词，藏着四家人。" },
  { id: "ink", en: "Ink word", zh: "墨猜", how: "Find the hidden word, letter by letter.", zhHow: "一个字母一个字母，猜出藏着的词。" },
  { id: "lesson", en: "Speak-off", zh: "口语对决", how: "Say the same five lines. Clear lines win.", zhHow: "说同样的五句话，说清楚的赢。" },
];

export const gameInfo = (id: GameId) => GAMES.find((game) => game.id === id)!;

export type GameResult = {
  /** Higher wins. */
  points: number;
  /** Time taken. Decides a tie. */
  ms: number;
};

/** What one game is made from. The same setup gives the same game to both players. */
export type GameSetup = { game: GameId; lang: Lang; seed: string };

export type Verdict = "win" | "lose" | "draw";

export function compare(mine: GameResult, theirs: GameResult): Verdict {
  if (mine.points !== theirs.points) return mine.points > theirs.points ? "win" : "lose";
  const a = Math.round(mine.ms / 1000);
  const b = Math.round(theirs.ms / 1000);
  return a === b ? "draw" : a < b ? "win" : "lose";
}

export function clock(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
