import { useSyncExternalStore } from "react";
import { addShanghaiDays, shanghaiDateKey } from "../practice/shanghai";
import { practiceLocalStorage } from "../practice/streak";
import type { Lang } from "../practice/types";

/**
 * Puzzle progress. Stored on this device only, one record per practice language.
 * Days are Asia/Shanghai days, the same as the practice streak.
 */
export const PUZZLE_STORAGE_KEY = "echo-puzzles";

export const START_RATING = 800;
export const MIN_RATING = 400;
export const MAX_RATING = 2400;

/** Free limits per day. Echo Plus removes both. The daily puzzle has no limit for anyone. */
export const FREE_RATED_PER_DAY = 10;
export const FREE_RUNS_PER_DAY = 1;

export type PuzzleRecord = {
  rating: number;
  best: number;
  played: number;
  solved: number;
  /** Right answers in a row. */
  chain: number;
  bestChain: number;
  runBest: number;
  /** Shanghai day the two counters below belong to. */
  day: string | null;
  ratedToday: number;
  runsToday: number;
  /** Days with a finished daily puzzle, newest last, up to 120. */
  dailyDays: string[];
  /** Ids of the last puzzles, so they do not come straight back. */
  recent: string[];
};

export type PuzzleState = Record<Lang, PuzzleRecord>;

export function emptyRecord(): PuzzleRecord {
  return {
    rating: START_RATING, best: START_RATING, played: 0, solved: 0, chain: 0, bestChain: 0, runBest: 0,
    day: null, ratedToday: 0, runsToday: 0, dailyDays: [], recent: [],
  };
}

const whole = (value: unknown, fallback = 0) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback);
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

export function parseRecord(raw: unknown): PuzzleRecord {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<PuzzleRecord>;
  const rating = Math.min(MAX_RATING, Math.max(MIN_RATING, whole(v.rating, START_RATING)));
  return {
    rating,
    best: Math.max(rating, whole(v.best, rating)),
    played: whole(v.played),
    solved: whole(v.solved),
    chain: whole(v.chain),
    bestChain: whole(v.bestChain),
    runBest: whole(v.runBest),
    day: typeof v.day === "string" && isDay(v.day) ? v.day : null,
    ratedToday: whole(v.ratedToday),
    runsToday: whole(v.runsToday),
    dailyDays: strings(v.dailyDays).filter(isDay).slice(-120),
    recent: strings(v.recent).slice(-24),
  };
}

export function parseState(raw: string | null): PuzzleState {
  try {
    const value = raw ? (JSON.parse(raw) as Partial<PuzzleState>) : {};
    return { en: parseRecord(value.en), zh: parseRecord(value.zh) };
  } catch {
    return { en: emptyRecord(), zh: emptyRecord() };
  }
}

/** Yesterday's counters do not carry over. */
export function onDay(record: PuzzleRecord, today: string): PuzzleRecord {
  return record.day === today ? record : { ...record, day: today, ratedToday: 0, runsToday: 0 };
}

/* ---------- Rating ---------- */

/** Elo: the chance of solving a puzzle at `puzzle` with a rating of `mine`. */
export function expected(mine: number, puzzle: number): number {
  return 1 / (1 + 10 ** ((puzzle - mine) / 400));
}

export function ratingChange(record: Pick<PuzzleRecord, "rating" | "played">, puzzle: number, right: boolean): number {
  const k = record.played < 20 ? 40 : 20;
  const raw = k * ((right ? 1 : 0) - expected(record.rating, puzzle));
  const step = right ? Math.max(1, Math.round(raw)) : Math.min(-1, Math.round(raw));
  return Math.min(MAX_RATING, Math.max(MIN_RATING, record.rating + step)) - record.rating;
}

export function afterRated(record: PuzzleRecord, puzzle: { id: string; rating: number }, right: boolean, today: string): PuzzleRecord {
  const base = onDay(record, today);
  const rating = base.rating + ratingChange(base, puzzle.rating, right);
  const chain = right ? base.chain + 1 : 0;
  return {
    ...base,
    rating,
    best: Math.max(base.best, rating),
    played: base.played + 1,
    solved: base.solved + (right ? 1 : 0),
    chain,
    bestChain: Math.max(base.bestChain, chain),
    ratedToday: base.ratedToday + 1,
    recent: [...base.recent, puzzle.id].slice(-24),
  };
}

export type Rank = { id: string; zh: string; en: string; from: number };

/** Materials of a scholar's desk, from paper to the seal. */
export const RANKS: readonly Rank[] = [
  { id: "paper", zh: "纸", en: "Paper", from: 0 },
  { id: "bamboo", zh: "竹", en: "Bamboo", from: 900 },
  { id: "ink", zh: "墨", en: "Ink", from: 1050 },
  { id: "silk", zh: "绢", en: "Silk", from: 1200 },
  { id: "jade", zh: "玉", en: "Jade", from: 1400 },
  { id: "seal", zh: "印", en: "Master seal", from: 1650 },
];

export function rankFor(rating: number): Rank {
  return [...RANKS].reverse().find((rank) => rating >= rank.from) ?? RANKS[0]!;
}

export function nextRank(rating: number): Rank | null {
  return RANKS.find((rank) => rank.from > rating) ?? null;
}

/* ---------- Daily puzzle ---------- */

export function dailyDone(record: PuzzleRecord, today: string): boolean {
  return record.dailyDays.includes(today);
}

/** Days in a row, counting today if it is done, or up to yesterday if it is not. */
export function dailyChain(days: readonly string[], today: string): number {
  const set = new Set(days);
  let day = set.has(today) ? today : addShanghaiDays(today, -1);
  let count = 0;
  while (set.has(day)) {
    count += 1;
    day = addShanghaiDays(day, -1);
  }
  return count;
}

export function afterDaily(record: PuzzleRecord, today: string): PuzzleRecord {
  if (dailyDone(record, today)) return record;
  return { ...record, dailyDays: [...record.dailyDays, today].slice(-120) };
}

export function afterRunStart(record: PuzzleRecord, today: string): PuzzleRecord {
  const base = onDay(record, today);
  return { ...base, runsToday: base.runsToday + 1 };
}

export function afterRunEnd(record: PuzzleRecord, score: number): PuzzleRecord {
  return { ...record, runBest: Math.max(record.runBest, score) };
}

export function ratedLeft(record: PuzzleRecord, today: string, plus: boolean): number {
  return plus ? Infinity : Math.max(0, FREE_RATED_PER_DAY - onDay(record, today).ratedToday);
}

export function runsLeft(record: PuzzleRecord, today: string, plus: boolean): number {
  return plus ? Infinity : Math.max(0, FREE_RUNS_PER_DAY - onDay(record, today).runsToday);
}

/* ---------- Live store ---------- */

let state: PuzzleState | null = null;
const listeners = new Set<() => void>();
const SERVER: PuzzleState = { en: emptyRecord(), zh: emptyRecord() };

export function readPuzzles(): PuzzleState {
  if (!state) {
    let raw: string | null = null;
    try {
      raw = practiceLocalStorage()?.getItem(PUZZLE_STORAGE_KEY) ?? null;
    } catch {
      /* private mode */
    }
    state = parseState(raw);
  }
  return state;
}

export function updatePuzzles(lang: Lang, edit: (record: PuzzleRecord) => PuzzleRecord): PuzzleRecord {
  const next = { ...readPuzzles(), [lang]: edit(readPuzzles()[lang]) };
  state = next;
  try {
    practiceLocalStorage()?.setItem(PUZZLE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
  listeners.forEach((fn) => fn());
  return next[lang];
}

export function usePuzzles(lang: Lang): PuzzleRecord {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => readPuzzles()[lang],
    () => SERVER[lang],
  );
}

/** Both languages at once, for the seal album. */
export function useAllPuzzles(): PuzzleState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    readPuzzles,
    () => SERVER,
  );
}

export function todayKey(now = new Date()): string {
  return shanghaiDateKey(now);
}
