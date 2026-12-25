import { bank } from "./bank";
import { curriculum } from "./curriculum";
import { read, spokenLines } from "./items";
import { spacedPinyin, spokenForm, syllables } from "./lexicon";
import { syllableTone } from "../practice/pinyin";
import type { Pattern } from "./types";

export type ClipRole = "word" | "slow-you" | "slow-them";
export type Clip = { text: string; py: string; role: ClipRole };

/** A pattern example has its own curated pinyin, with word spaces and a dash between two speakers. */
export function patternSpeech(pattern: Pattern): { zh: string; py: string } {
  const spaced = pattern.examplePinyin.split(/\s+/).filter((word) => word !== "—").map((word) => syllables(word).join(" ") + (/[,.?!]$/.exec(word)?.[0] ?? ""));
  const all = spaced.join(" ").split(" ");
  // The archive writes 不 as bù everywhere. Say bú before a 4th tone.
  const py = all.map((one, i) => (one === "bù" && syllableTone(all[i + 1] ?? "") === 4 ? "bú" : one)).join(" ");
  return { zh: pattern.exampleHanzi.replace(/\s*—\s*/g, ""), py };
}

/** Every clip the HSK screen can play. scripts/generate-hsk-audio.py records exactly these. */
export function hskClips(): Clip[] {
  const out = new Map<string, Clip>();
  const add = (text: string, py: string, role: ClipRole) => {
    if (!out.has(text)) out.set(text, { text, py, role });
  };
  for (const word of curriculum.words) add(word.hanzi, syllables(spokenForm(word) ?? word.pinyin).join(" "), "word");
  for (const { line, role } of spokenLines()) add(line.zh, spacedPinyin(line), role === "them" ? "slow-them" : "slow-you");
  for (const id of Object.keys(bank.examples)) {
    const line = read(bank.examples[id]!);
    add(line.zh, spacedPinyin(line), "slow-you");
  }
  for (const pattern of curriculum.patterns) {
    const { zh, py } = patternSpeech(pattern);
    add(zh, py, "slow-you");
  }
  return [...out.values()];
}
