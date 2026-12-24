import { syllableTone } from "../practice/pinyin";
import { sample, seeded, shuffle } from "../puzzles/random";
import { bank } from "./bank";
import { curriculum, wordOf } from "./curriculum";
import { fits, read, type Known } from "./items";
import { syllables, withTone } from "./lexicon";
import type { ErrorTag, Line } from "./types";

export type RecallKind = "meaning" | "reverse" | "tone" | "build";

/** The exam part each kind of recall trains, so a miss gets a tag like every other wrong answer. */
export const RECALL_TAG: Record<RecallKind, ErrorTag> = { meaning: "R1", reverse: "R3", tone: "L1", build: "R3" };

export type RecallItem = {
  id: string;
  kind: RecallKind;
  wordId: number;
  /** Three choices. Empty for `build`. */
  options: string[];
  answer: number;
  /** `build`: the sentence, and its words in a mixed order with one that does not belong. */
  line?: Line;
  tiles?: string[];
};

export const exampleOf = (id: number): Line => read(bank.examples[id]!);

const kindOf = (id: number) => Object.values(bank.kinds).find((ids) => ids.includes(id)) ?? [];
const tooClose = (a: number, b: number) => wordOf(a).meaning === wordOf(b).meaning || wordOf(a).hanzi === wordOf(b).hanzi || bank.alike.some((pair) => pair.includes(a) && pair.includes(b));

/** Two words of the same kind that cannot also be right. Met words first. */
export function rivals(id: number, known: Known, seed: string): number[] {
  const rng = seeded(`rivals:${id}:${seed}`);
  const out: number[] = [];
  const pool = shuffle(rng, kindOf(id)).sort((a, b) => Number(known?.has(b) ?? 0) - Number(known?.has(a) ?? 0));
  for (const other of [...pool, ...shuffle(rng, curriculum.words.map((w) => w.id))]) {
    if (out.length === 2) break;
    if (other === id || tooClose(id, other) || out.some((o) => o === other || tooClose(o, other))) continue;
    out.push(other);
  }
  return out;
}

/** Real second readings, so they are never shown as the wrong one. */
const ALSO_RIGHT: Record<string, string[]> = { 喂: ["wéi"], 一: ["yí", "yì"] };

export function toneChoices(id: number, seed: string): string[] {
  const { pinyin, hanzi } = wordOf(id);
  const rng = seeded(`tone:${id}:${seed}`);
  const parts = syllables(pinyin);
  const wrong = new Set<string>();
  const marked = parts.map((_, i) => i).filter((i) => syllableTone(parts[i]!) !== 0);
  const places = marked.length > 0 ? marked : [0];
  for (let n = 0; wrong.size < 2 && n < 60; n += 1) {
    const at = places[Math.floor(rng() * places.length)]!;
    // A syllable with no mark is the last resort: 一 is also said yí and yì.
    const tone = (n < 40 ? 1 + Math.floor(rng() * 4) : 0) as 0 | 1 | 2 | 3 | 4;
    let seen = 0;
    const made = pinyin.replace(new RegExp(parts[at]!, "g"), (hit) => (seen++ === parts.slice(0, at).filter((p) => p === parts[at]).length ? withTone(hit, tone) : hit));
    if (made !== pinyin && !ALSO_RIGHT[hanzi]?.includes(made)) wrong.add(made);
  }
  return [pinyin, ...wrong];
}

const WHEN = new Set(["今天", "明天", "昨天", "后天", "前天", "现在", "早上", "上午", "中午", "下午", "每天", "点", "半", "分", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "两", "几"]);
const WHO = new Set(["我", "你", "他", "她", "我们", "爸爸", "妈妈", "哥哥", "姐姐", "弟弟", "妹妹"]);

/** 我今天很忙 and 今天我很忙 are both right. So are 我和妹妹 and 妹妹和我. */
function settle(words: readonly string[]): string {
  const out = [...words];
  let when = 0;
  while (WHEN.has(out[when] ?? "")) when += 1;
  if (when > 0 && WHO.has(out[when] ?? "")) out.unshift(...out.splice(when, 1));
  for (let i = 1; i < out.length - 1; i += 1) {
    if (out[i] === "和" && out[i - 1]! > out[i + 1]!) [out[i - 1], out[i + 1]] = [out[i + 1]!, out[i - 1]!];
  }
  return out.join(" ");
}

const wordsIn = (line: Line) => line.parts.filter((part) => part.py).map((part) => part.zh);
export const builtRight = (line: Line, given: readonly string[]) => settle(wordsIn(line)) === settle(given);

/** Extra tiles that break a rule the learner knows: 很 for 是, 的 left over, 了 with no 太. */
const DECOYS = ["很", "是", "的", "不"];

export function makeRecall(wordId: number, kind: RecallKind, known: Known, seed: string): RecallItem {
  const rng = seeded(`recall:${wordId}:${kind}:${seed}`);
  const line = exampleOf(wordId);
  const words = wordsIn(line);
  // One sentence to put together, long enough to have an order and made of words the learner has met.
  const canBuild = words.length >= 3 && words.length <= 9 && fits(known, line) && !/[。？！].+/.test(line.zh);
  const as = kind === "build" && !canBuild ? "reverse" : kind;
  const id = `${wordId}:${as}:${seed}`;
  if (as === "build") {
    const extra = sample(rng, DECOYS.filter((word) => !words.includes(word)), 1);
    let tiles = shuffle(rng, [...words, ...extra]);
    if (tiles.slice(0, words.length).join() === words.join()) tiles = [...tiles].reverse();
    return { id, kind: as, wordId, options: [], answer: 0, line, tiles };
  }
  const all = as === "tone" ? toneChoices(wordId, seed) : [wordId, ...rivals(wordId, known, seed)].map((one) => (as === "meaning" ? wordOf(one).meaning : wordOf(one).hanzi));
  const options = shuffle(rng, all);
  return { id, kind: as, wordId, options, answer: options.indexOf(all[0]!) };
}

/** The mix of one recall round: meaning, English to Chinese, tone, meaning, then a sentence. */
export const RECALL_MIX: readonly RecallKind[] = ["meaning", "reverse", "tone", "meaning", "build"];
