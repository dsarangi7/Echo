import { useSyncExternalStore } from "react";
import { practiceLocalStorage } from "../practice/streak";

/** Finished role-plays, courses, and warm-ups. On this device only. */
export const COACH_STORAGE_KEY = "echo-coach";

export type CoachState = {
  /** Run id → most lines cleared in one run. */
  done: Record<string, number>;
  /** Shanghai days with a finished warm-up, newest last. */
  warmups: string[];
};

const EMPTY: CoachState = { done: {}, warmups: [] };

export function parseCoach(raw: string | null): CoachState {
  try {
    const value = raw ? (JSON.parse(raw) as Partial<CoachState>) : {};
    const done: Record<string, number> = {};
    for (const [id, score] of Object.entries(value.done ?? {})) {
      if (typeof score === "number" && Number.isFinite(score) && score >= 0) done[id] = Math.floor(score);
    }
    const warmups = Array.isArray(value.warmups) ? value.warmups.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
    return { done, warmups: warmups.slice(-120) };
  } catch {
    return EMPTY;
  }
}

let state: CoachState | null = null;
const listeners = new Set<() => void>();

export function readCoach(): CoachState {
  if (!state) {
    let raw: string | null = null;
    try {
      raw = practiceLocalStorage()?.getItem(COACH_STORAGE_KEY) ?? null;
    } catch {
      /* private mode */
    }
    state = parseCoach(raw);
  }
  return state;
}

export function finishRun(run: { id: string; kind: string }, cleared: number, day: string): void {
  const old = readCoach();
  const isWarmup = run.kind === "warmup";
  state = {
    done: isWarmup ? old.done : { ...old.done, [run.id]: Math.max(old.done[run.id] ?? 0, cleared) },
    warmups: isWarmup && !old.warmups.includes(day) ? [...old.warmups, day].slice(-120) : old.warmups,
  };
  try {
    practiceLocalStorage()?.setItem(COACH_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
  listeners.forEach((fn) => fn());
}

export function useCoach(): CoachState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    readCoach,
    () => EMPTY,
  );
}
