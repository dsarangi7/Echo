import { addShanghaiDays, shanghaiDateKey } from "../practice/shanghai";
import { practiceLocalStorage } from "../practice/streak";
import type { AttemptOutcome } from "../practice/session";
import type { Lang } from "../practice/types";

/**
 * What the coach remembers about each practice line, on this device.
 *
 * A clear line comes back later each time (1, 3, 7, 16, 35 days). A missed or
 * partial line comes back today. A line the microphone got wrong is not the
 * learner's miss, so it changes nothing.
 */
export const MEMORY_STORAGE_KEY = "echo-line-memory";
export const STEPS = [1, 3, 7, 16, 35] as const;

export type LineMemory = {
  /** 0 = needs work, then one step per clear. */
  step: number;
  /** Shanghai day the line is due. */
  due: string;
  misses: number;
};
export type Memory = Record<string, LineMemory>;

export const lineKey = (lang: Lang, index: number) => `${lang}-${index}`;

export function remember(memory: Memory, key: string, outcome: AttemptOutcome, now = new Date()): Memory {
  if (outcome === "recognition_fail") return memory;
  const today = shanghaiDateKey(now);
  const old = memory[key];
  if (outcome === "clear") {
    // Repeats on one day do not stretch the gap.
    if (old && old.step > 0 && old.due > today) return memory;
    const step = Math.min(STEPS.length, (old?.step ?? 0) + 1);
    return { ...memory, [key]: { step, due: addShanghaiDays(today, STEPS[step - 1]!), misses: old?.misses ?? 0 } };
  }
  return { ...memory, [key]: { step: 0, due: today, misses: (old?.misses ?? 0) + 1 } };
}

export function parseMemory(raw: string | null): Memory {
  try {
    const value = raw ? (JSON.parse(raw) as Record<string, Partial<LineMemory>>) : {};
    const out: Memory = {};
    for (const [key, row] of Object.entries(value ?? {})) {
      if (!/^(?:en|zh)-\d+$/.test(key) || typeof row?.due !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.due)) continue;
      out[key] = {
        step: Math.min(STEPS.length, Math.max(0, Math.floor(Number(row.step) || 0))),
        due: row.due,
        misses: Math.max(0, Math.floor(Number(row.misses) || 0)),
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function readMemory(): Memory {
  try {
    return parseMemory(practiceLocalStorage()?.getItem(MEMORY_STORAGE_KEY) ?? null);
  } catch {
    return {};
  }
}

export function rememberLine(lang: Lang, index: number, outcome: AttemptOutcome): void {
  const next = remember(readMemory(), lineKey(lang, index), outcome);
  try {
    practiceLocalStorage()?.setItem(MEMORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
}

export function dueLines(memory: Memory, lang: Lang, today: string): number[] {
  return Object.entries(memory)
    .filter(([key, row]) => key.startsWith(`${lang}-`) && row.due <= today)
    .sort((a, b) => a[1].step - b[1].step || b[1].misses - a[1].misses || a[1].due.localeCompare(b[1].due))
    .map(([key]) => Number(key.slice(lang.length + 1)));
}
