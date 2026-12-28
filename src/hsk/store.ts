import { useSyncExternalStore } from "react";
import { addShanghaiDays, isShanghaiDayKey } from "../practice/shanghai";
import { practiceLocalStorage } from "../practice/streak";
import { curriculum, wordOf } from "./curriculum";
import { baseOf } from "./items";
import { MOCK_MS, buildMock, scoreMock, type MockResult } from "./mock";
import type { SessionPlan, Miss } from "./session";
import { LADDER, grade, introduce, pullForward, rebase, type WordState, type WordStates } from "./srs";
import { TAGS, type ErrorTag, type QuizItem } from "./types";

/** Everything the HSK screen remembers, on this device only. Days are Asia/Shanghai days. */
export const HSK_STORAGE_KEY = "echo-hsk1";
const LOG_LIMIT = 400;
const SEEN_LIMIT = 120;

export type Track = "lessons" | "review";
export type OpenSession = {
  plan: SessionPlan;
  /** Step 0–4, and the place inside it. */
  step: number;
  at: number;
  right: number;
  answered: number;
};
export type OpenMock = { seed: string; endsAt: number; answers: (number | null)[]; flags: number[]; plays: number[]; at: number };

export type HskState = {
  /** Day the learner started, and how. Null before the first choice. */
  start: { day: string; track: Track } | null;
  words: WordStates;
  log: Miss[];
  seen: string[];
  patterns: string[];
  /** Finished lessons, newest last: right answers out of questions asked. */
  days: { day: string; right: number; of: number; newWords: number }[];
  mocks: MockResult[];
  open: OpenSession | null;
  mock: OpenMock | null;
};

export const EMPTY_HSK: HskState = { start: null, words: {}, log: [], seen: [], patterns: [], days: [], mocks: [], open: null, mock: null };

const list = <T,>(value: unknown, ok: (one: T) => boolean): T[] => (Array.isArray(value) ? (value as T[]).filter((one) => one && ok(one)) : []);

export function parseHsk(raw: string | null): HskState {
  try {
    const value = raw ? (JSON.parse(raw) as Partial<HskState>) : null;
    if (!value || typeof value !== "object") return EMPTY_HSK;
    const words: WordStates = {};
    for (const [id, row] of Object.entries(value.words ?? {})) {
      if (!curriculum.words.some((word) => word.id === Number(id)) || typeof row?.due !== "string" || !isShanghaiDayKey(row.due)) continue;
      const day = (one: unknown) => (typeof one === "string" && isShanghaiDayKey(one) ? one : null);
      words[Number(id)] = {
        step: Math.min(LADDER.length - 1, Math.max(0, Math.floor(Number(row.step) || 0))),
        due: row.due,
        status: row.status === "known" || row.status === "learning" ? row.status : "new",
        since: day(row.since),
        graded: day(row.graded),
        misses: Math.max(0, Math.floor(Number(row.misses) || 0)),
      } satisfies WordState;
    }
    const start = value.start && isShanghaiDayKey(value.start.day) && (value.start.track === "lessons" || value.start.track === "review") ? value.start : null;
    const open = value.open && Array.isArray(value.open.plan?.listening) && Array.isArray(value.open.plan?.reading) && Array.isArray(value.open.plan?.recall) ? value.open : null;
    const mock = value.mock && typeof value.mock.seed === "string" && typeof value.mock.endsAt === "number" && Array.isArray(value.mock.answers) ? value.mock : null;
    return {
      start,
      words,
      log: list<Miss>(value.log, (miss) => TAGS.includes(miss.tag) && typeof miss.item === "string" && isShanghaiDayKey(miss.day)).slice(-LOG_LIMIT),
      seen: list<string>(value.seen, (one) => typeof one === "string").slice(-SEEN_LIMIT),
      patterns: list<string>(value.patterns, (one) => typeof one === "string").slice(-SEEN_LIMIT),
      days: list<HskState["days"][number]>(value.days, (one) => isShanghaiDayKey(one.day)).slice(-400),
      mocks: list<MockResult>(value.mocks, (one) => typeof one.score === "number" && Boolean(one.tags) && Array.isArray(one.answers)).slice(-50),
      open,
      mock,
    };
  } catch {
    return EMPTY_HSK;
  }
}

/* ---------- What happens to the state. Pure, so the tests can walk through days. ---------- */

export function begin(state: HskState, track: Track, today: string): HskState {
  if (state.start) return state;
  return { ...state, start: { day: today, track }, words: track === "review" ? rebase(today) : {} };
}

/** New words were shown: first review tomorrow. A word that was taught before is left alone. */
export function afterTaught(state: HskState, ids: readonly number[], today: string): HskState {
  const words = { ...state.words };
  for (const id of ids) if (!words[id]) words[id] = introduce(today);
  return { ...state, words };
}

export function afterRecall(state: HskState, wordId: number, right: boolean, tag: ErrorTag, itemId: string, today: string): HskState {
  const old = state.words[wordId];
  const words = old ? { ...state.words, [wordId]: grade(old, right, today) } : state.words;
  return { ...state, words, log: right ? state.log : logged(state.log, { day: today, tag, item: `${tag}:recall:${itemId}`, from: "recall" }) };
}

/** The quick check after new words. It tags a miss, and leaves the review dates alone. */
export function afterCheck(state: HskState, tag: ErrorTag, itemId: string, right: boolean, today: string): HskState {
  return right ? state : { ...state, log: logged(state.log, { day: today, tag, item: `${tag}:recall:${itemId}`, from: "recall" }) };
}

const logged = (log: readonly Miss[], ...more: Miss[]) => [...log, ...more].slice(-LOG_LIMIT);

function tomorrow(words: WordStates, ids: readonly number[], today: string): WordStates {
  const out = { ...words };
  for (const id of ids) if (out[id] && wordOf(id).status !== "R-only") out[id] = pullForward(out[id], today);
  return out;
}

export function afterItem(state: HskState, item: QuizItem, right: boolean, today: string): HskState {
  const seen = [...state.seen, baseOf(item.id)].slice(-SEEN_LIMIT);
  if (right) return { ...state, seen };
  return { ...state, seen, words: tomorrow(state.words, item.focusIds, today), log: logged(state.log, { day: today, tag: item.tag, item: item.id, from: "lesson" }) };
}

export function afterSession(state: HskState, open: OpenSession, today: string): HskState {
  return {
    ...state,
    open: null,
    words: tomorrow(state.words, open.plan.flashcards, today),
    patterns: [...state.patterns, ...open.plan.patternIds].slice(-SEEN_LIMIT),
    days: [...state.days, { day: today, right: open.right, of: open.answered, newWords: open.plan.newIds.length }],
  };
}

export function startMock(state: HskState, seed: string, now: number): HskState {
  const count = curriculum.exam.totalItems;
  return { ...state, mock: { seed, endsAt: now + MOCK_MS, answers: Array<null>(count).fill(null), flags: [], plays: Array<number>(count).fill(0), at: 0 } };
}

/** Hand in the paper. Every wrong or empty answer goes to the error log, and its words come back tomorrow. */
export function afterMock(state: HskState, today: string): HskState {
  if (!state.mock) return state;
  const items = buildMock(state.mock.seed);
  const result = scoreMock(items, state.mock.answers, today, state.mock.seed);
  const wrong = items.filter((item, i) => result.answers[i] !== item.answer);
  return {
    ...state,
    mock: null,
    mocks: [...state.mocks, result].slice(-50),
    words: tomorrow(state.words, wrong.flatMap((item) => item.focusIds), today),
    log: logged(state.log, ...wrong.map((item): Miss => ({ day: today, tag: item.tag, item: item.id, from: "mock" }))),
  };
}

/** Finished days in a row, up to today or yesterday. */
export function lessonChain(days: readonly { day: string }[], today: string): number {
  const done = new Set(days.map((one) => one.day));
  let day = done.has(today) ? today : addShanghaiDays(today, -1);
  let count = 0;
  for (; done.has(day); day = addShanghaiDays(day, -1)) count += 1;
  return count;
}

/* ---------- Storage ---------- */

let state: HskState | null = null;
const listeners = new Set<() => void>();

export function readHsk(): HskState {
  if (!state) {
    let raw: string | null = null;
    try {
      raw = practiceLocalStorage()?.getItem(HSK_STORAGE_KEY) ?? null;
    } catch {
      /* private mode */
    }
    state = parseHsk(raw);
  }
  return state;
}

export function updateHsk(change: (old: HskState) => HskState): HskState {
  state = change(readHsk());
  try {
    practiceLocalStorage()?.setItem(HSK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
  listeners.forEach((fn) => fn());
  return state;
}

export function useHsk(): HskState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    readHsk,
    () => EMPTY_HSK,
  );
}
