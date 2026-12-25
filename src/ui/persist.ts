import { useSyncExternalStore } from "react";
import { practiceLocalStorage } from "../practice/streak";

/** One JSON value in this device's storage, with a React hook. */
export function persisted<T>(key: string, parse: (raw: unknown) => T) {
  let state: T | undefined;
  const listeners = new Set<() => void>();
  const blank = parse(null);
  const read = (): T => {
    if (state === undefined) {
      let raw: unknown = null;
      try {
        raw = JSON.parse(practiceLocalStorage()?.getItem(key) ?? "null");
      } catch {
        /* private mode, or a broken value */
      }
      state = parse(raw);
    }
    return state;
  };
  const write = (next: T): T => {
    state = next;
    try {
      practiceLocalStorage()?.setItem(key, JSON.stringify(next));
    } catch {
      /* private mode */
    }
    listeners.forEach((fn) => fn());
    return next;
  };
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  };
  return { key, read, write, edit: (change: (now: T) => T) => write(change(read())), use: () => useSyncExternalStore(subscribe, read, () => blank) };
}

export const whole = (value: unknown, fallback = 0) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback);
export const isDayKey = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
export const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<string, unknown>;
