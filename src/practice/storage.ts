import { startIndex } from "./goals";
import { defaultHearPaces, parseHearPaces, type HearPaces } from "./pace";
import type { Indexes, Lang } from "./types";

const LS_LANG = "echo-practice-lang";
const LS_IDX = "echo-practice-index";
const LS_PACE = "echo-hear-pace";

/** First visit: someone whose phone is in Chinese learns English, and everyone else learns Chinese. */
export function guessLang(languages: readonly string[] | undefined = typeof navigator === "undefined" ? undefined : navigator.languages): Lang {
  const main = languages?.[0];
  return main === undefined || /^zh\b/i.test(main) ? "en" : "zh";
}

export function loadLang(): Lang {
  try {
    const v = localStorage.getItem(LS_LANG);
    if (v === "en" || v === "zh") return v;
    // Someone who used Echo before 1.3.0 and never switched was learning English.
    return localStorage.getItem("echo-landing-dismissed") === "1" ? "en" : guessLang();
  } catch {
    return "en";
  }
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LS_LANG, lang);
  } catch {
    /* private mode */
  }
}

export function loadIndexes(): Indexes {
  try {
    const raw = localStorage.getItem(LS_IDX);
    if (!raw) return { en: startIndex("en"), zh: startIndex("zh") };
    const o = JSON.parse(raw) as { en?: unknown; zh?: unknown };
    return {
      en: clampIndex(o.en),
      zh: clampIndex(o.zh),
    };
  } catch {
    return { en: 0, zh: 0 };
  }
}

export function saveIndexes(indexes: Indexes) {
  try {
    localStorage.setItem(LS_IDX, JSON.stringify(indexes));
  } catch {
    /* private mode */
  }
}

function clampIndex(value: unknown): number {
  const n = Number(value) || 0;
  // usePractice keeps it inside the pack. A cap of 99 here lost the place in the longer Chinese pack.
  return Math.max(0, Math.min(9999, Math.floor(n)));
}

/** Per language, so a slower 中文 pace does not slow English. */
export function loadHearPaces(): HearPaces {
  try {
    const raw = localStorage.getItem(LS_PACE);
    if (!raw) return defaultHearPaces();
    return parseHearPaces(JSON.parse(raw));
  } catch {
    return defaultHearPaces();
  }
}

export function saveHearPaces(paces: HearPaces) {
  try {
    localStorage.setItem(LS_PACE, JSON.stringify(paces));
  } catch {
    /* private mode */
  }
}
