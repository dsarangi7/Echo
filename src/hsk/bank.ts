import raw from "../data/hsk1-bank.json";
import type { ErrorTag } from "./types";

/**
 * Sentences written for the app out of curriculum words. The curriculum itself has no
 * example sentences and no quiz texts, so these are Echo's own, not archive material.
 * Every line is "words with spaces | English".
 */
export type Bank = {
  glue: [string, string, string][];
  /** Order for the 17 words of the first band, so day one can already ask a question. */
  firstBand: number[];
  /** Words of one kind. Wrong options come from the same kind. */
  kinds: Record<string, number[]>;
  /** Pairs too close in English to be told apart, so they never meet as options. */
  alike: [number, number][];
  examples: Record<string, string>;
  /** Pictures inside one group never fit each other's sentence. */
  pictures: { id: string; why: string; lines: { zh: string; en: string; pic: string }[] }[];
  pairs: { why: string; people: string[]; acts: string[] };
  /** Replies by what they answer. `vs` on a question names kinds that cannot answer it. */
  replies: Record<string, string[]>;
  why: Record<string, string>;
  questions: { q: string; cat: string; a: string[]; vs: string[] }[];
  gaps: { zh: string; a: string; no: string[]; en: string; why: string }[];
  stories: { zh: string; q: string; o: string[]; en: string; qEn: string; why: string }[];
};

export const bank = raw as unknown as Bank;
export const isListening = (tag: ErrorTag) => tag === "L1" || tag === "L2";
