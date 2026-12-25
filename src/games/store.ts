import { persisted, isDayKey, record, whole } from "../ui/persist";
import type { Lang } from "../practice/types";
import { dailyChain } from "../puzzles/store";
import type { GameId, GameResult } from "./types";

/** Word-game records. On this device only. */

/** Free extra word games a day, on top of the daily ones and every challenge from a friend. */
export const FREE_GAMES_PER_DAY = 3;

export type DailyGame = "families" | "ink";
export type DailyMark = { day: string; points: number };

export type GameBook = {
  /** Most pairs in a minute. */
  pairsBest: number;
  played: number;
  /** Finished daily games, newest last. */
  families: DailyMark[];
  ink: DailyMark[];
};

export type GameState = Record<Lang, GameBook> & { day: string | null; extra: number; won: number; lost: number; drawn: number };

const marks = (value: unknown): DailyMark[] =>
  Array.isArray(value) ? value.map(record).filter((v) => isDayKey(v.day)).map((v) => ({ day: v.day as string, points: whole(v.points) })).slice(-120) : [];

function parseBook(raw: unknown): GameBook {
  const v = record(raw);
  return { pairsBest: whole(v.pairsBest), played: whole(v.played), families: marks(v.families), ink: marks(v.ink) };
}

export const gameStore = persisted<GameState>("echo-games", (raw) => {
  const v = record(raw);
  return {
    en: parseBook(v.en),
    zh: parseBook(v.zh),
    day: isDayKey(v.day) ? v.day : null,
    extra: whole(v.extra),
    won: whole(v.won),
    lost: whole(v.lost),
    drawn: whole(v.drawn),
  };
});

export const useGames = gameStore.use;

export function extraLeft(state: GameState, today: string, plus: boolean): number {
  if (plus) return Infinity;
  return Math.max(0, FREE_GAMES_PER_DAY - (state.day === today ? state.extra : 0));
}

export function afterExtra(state: GameState, today: string): GameState {
  return { ...state, day: today, extra: (state.day === today ? state.extra : 0) + 1 };
}

export function dailyMark(book: GameBook, game: DailyGame, today: string): DailyMark | null {
  return book[game].find((mark) => mark.day === today) ?? null;
}

export function gameChain(book: GameBook, game: DailyGame, today: string): number {
  return dailyChain(book[game].map((mark) => mark.day), today);
}

/** Save a finished game. A daily counts once: the first result stays. */
export function afterGame(state: GameState, lang: Lang, game: GameId, result: GameResult, daily: string | null): GameState {
  const book = { ...state[lang], played: state[lang].played + 1 };
  if (game === "pairs") book.pairsBest = Math.max(book.pairsBest, result.points);
  if (daily && (game === "families" || game === "ink") && !dailyMark(book, game, daily)) {
    book[game] = [...book[game], { day: daily, points: result.points }].slice(-120);
  }
  return { ...state, [lang]: book };
}

/** Everyone gets the same daily game on the same calendar day. */
export const dailySeed = (day: string) => `day:${day}`;

export function freshSeed(random: () => number = Math.random): string {
  return Array.from({ length: 6 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(random() * 31)]).join("");
}
