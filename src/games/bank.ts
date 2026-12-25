import { coachClipUrl } from "../coach/content";
import topicsJson from "../data/word-topics.json";
import type { Lang } from "../practice/types";

/** One word of the bank, seen from the language being learned. */
export type BankWord = {
  /** English word, or 汉字. */
  text: string;
  /** Pinyin, for Chinese. */
  py?: string;
  meaning: string;
  clip: string;
  topic: string;
};

export type Topic = {
  id: string;
  en: string;
  zh: string;
  /** Played in one language only: “make” collocations, measure words, tones. */
  only?: Lang;
  /** Harder to spot than “Fruit”. */
  trick?: boolean;
  words: [en: string, zh: string, py: string][];
  /** Other words of the bank that would fit here too. They never share a puzzle with this topic. */
  also?: string[];
};

export const topics = topicsJson as unknown as Topic[];

export function topicsFor(lang: Lang): Topic[] {
  return topics.filter((topic) => !topic.only || topic.only === lang);
}

export function bankWord(lang: Lang, topic: Topic, word: Topic["words"][number]): BankWord {
  const [en, zh, py] = word;
  const text = lang === "en" ? en : zh;
  return { text, py: lang === "zh" ? py : undefined, meaning: lang === "en" ? zh : en, clip: coachClipUrl(lang, text), topic: topic.id };
}

const cache = new Map<Lang, BankWord[]>();

/** Every word once. A word listed under two topics keeps the first. */
export function bankFor(lang: Lang): BankWord[] {
  const known = cache.get(lang);
  if (known) return known;
  const seen = new Set<string>();
  const out: BankWord[] = [];
  for (const topic of topicsFor(lang)) {
    for (const word of topic.words) {
      const made = bankWord(lang, topic, word);
      if (seen.has(made.text)) continue;
      seen.add(made.text);
      out.push(made);
    }
  }
  cache.set(lang, out);
  return out;
}

export function fitsTopic(topic: Topic, lang: Lang, text: string): boolean {
  return topic.words.some((word) => word[lang === "en" ? 0 : 1] === text) || (topic.also?.includes(text) ?? false);
}
