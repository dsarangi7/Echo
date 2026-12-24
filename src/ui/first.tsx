import { useSyncExternalStore, type ReactNode } from "react";
import { loadLang } from "../practice/storage";
import type { Lang } from "../practice/types";
import { readPrefs, subscribePrefs } from "./prefs";

/**
 * Two editions of one app. Someone learning Chinese reads the app in English first, with
 * small Chinese. Someone learning English reads it in Chinese first, with small English.
 * Settings → App language can fix it either way.
 */
let learning: Lang = "en";
let started = false;
const listeners = new Set<() => void>();

export function firstFor(learn: Lang, choice: "auto" | Lang): Lang {
  return choice === "auto" ? (learn === "en" ? "zh" : "en") : choice;
}

export function setLearning(next: Lang): void {
  const same = started && learning === next;
  started = true;
  learning = next;
  reflect();
  if (same) return;
  listeners.forEach((fn) => fn());
}

/** For the few places where CSS has to know. */
function reflect(): void {
  if (typeof document !== "undefined") document.documentElement.dataset.first = readFirst();
}
subscribePrefs(reflect);

export function readFirst(): Lang {
  if (!started) {
    learning = loadLang();
    started = true;
  }
  return firstFor(learning, readPrefs().appLanguage);
}

/** The language the interface leads with. */
export function useFirst(): Lang {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      const stop = subscribePrefs(fn);
      return () => {
        listeners.delete(fn);
        stop();
      };
    },
    readFirst,
    () => "en" as const,
  );
}

type Pair = { en: ReactNode; zh: ReactNode };

/** A label: the main language in bold, the other one small. */
export function Two({ en, zh, gap = false, as: Main = "b" }: Pair & { gap?: boolean; as?: "b" | "span" }) {
  const first = useFirst();
  const [big, small] = first === "en" ? [en, zh] : [zh, en];
  return (
    <>
      <Main>{big}</Main>
      {gap ? " " : null}
      <small>{small}</small>
    </>
  );
}

/** Running text: the main language, then the other one small. */
export function Both({ en, zh }: Pair) {
  const first = useFirst();
  return (
    <>
      {first === "en" ? en : zh} <small>{first === "en" ? zh : en}</small>
    </>
  );
}

/** Only the main language, for places with room for one. */
export function One({ en, zh }: Pair) {
  return <>{useFirst() === "en" ? en : zh}</>;
}
