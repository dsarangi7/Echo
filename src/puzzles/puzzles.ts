import type { Line } from "../coach/content";
import { coachClipUrl, spokenText } from "../coach/content";
import twinsJson from "../data/twin-sounds.json";
import zhWordsJson from "../data/zh-words.json";
import { pinyinPieces, syllableTone } from "../practice/pinyin";
import type { Lang } from "../practice/types";
import { courseLines, packLines, replyPairs, type PuzzleLine } from "./lines";
import { pick, sample, shuffle, type Rng } from "./random";

/**
 * Six kinds of puzzle, all made from lines the app already teaches.
 *
 *   order  put the word tiles in order
 *   ear    hear a line, choose which one it was
 *   gap    one word is missing
 *   tone   choose the tone of one syllable (Chinese only)
 *   twin   two lines that differ by one sound, which did you hear?
 *   reply  someone says a line, choose the reply that fits
 */
export type PuzzleKind = "order" | "ear" | "gap" | "tone" | "twin" | "reply";

export type Choice = {
  id: string;
  /** English, or pinyin for Chinese practice. */
  text: string;
  /** 汉字 under the pinyin, or the meaning. */
  sub?: string;
};

type Base = {
  id: string;
  lang: Lang;
  /** Difficulty on the same scale as the learner's rating. */
  rating: number;
  /** The full line, shown after the answer. */
  answer: { text: string; py?: string; meaning: string };
  clip: string;
  /** Practice pack index, so the coach remembers a missed line. */
  index: number | null;
};

/** Hard ones hold two tiles that do not belong. `solution` never has them. */
export type OrderPuzzle = Base & { kind: "order"; tiles: { id: string; text: string; py?: string }[]; solution: string[] };
export type ChoicePuzzle = Base & {
  kind: "ear" | "gap" | "twin" | "reply";
  choices: Choice[];
  correct: string;
  /** Gap: the line with a hole. Reply: what the other person says. */
  prompt?: { before?: string; after?: string; beforePy?: string; afterPy?: string; text?: string; py?: string; meaning?: string };
  tip?: { en: string; zh: string };
};
export type TonePuzzle = Base & {
  kind: "tone";
  /** The line as syllables. The asked one hides its tone mark. */
  syllables: { text: string; char: string }[];
  ask: number;
  correct: 1 | 2 | 3 | 4;
};
export type Puzzle = OrderPuzzle | ChoicePuzzle | TonePuzzle;

type Twin = {
  lang: Lang;
  a: { text: string; mean: string; key: string; py?: string };
  b: { text: string; mean: string; key: string; py?: string };
  tip: string;
  zhTip: string;
};
export const twins = twinsJson as Twin[];
const zhWords = zhWordsJson as Record<string, string[]>;

export const KIND_LABEL: Record<PuzzleKind, { en: string; zh: string }> = {
  order: { en: "Build it", zh: "排一排" },
  ear: { en: "Good ear", zh: "听一听选" },
  gap: { en: "Fill the gap", zh: "填一填" },
  tone: { en: "Which tone?", zh: "第几声？" },
  twin: { en: "Twin sounds", zh: "双胞胎音" },
  reply: { en: "Best reply", zh: "怎么回答？" },
};

export function kindsFor(lang: Lang): PuzzleKind[] {
  return lang === "zh" ? ["order", "ear", "gap", "tone", "twin", "reply"] : ["order", "ear", "gap", "twin", "reply"];
}

/* ---------- Word tiles ---------- */

export function wordTiles(lang: Lang, text: string): string[] {
  if (lang === "en") return text.trim().split(/\s+/);
  return zhWords[text] ?? [];
}

const LEAD_PUNCT = /^[\s,.?!:;]+/;

/** Pinyin for each Chinese tile, cut from the line's own `py` by counting syllables. */
export function tilePinyin(tiles: readonly string[], py: string | undefined): (string | undefined)[] {
  if (!py) return tiles.map(() => undefined);
  const pieces = pinyinPieces(py);
  let at = 0;
  return tiles.map((tile) => {
    let need = Array.from(tile).filter((ch) => /\p{Script=Han}/u.test(ch)).length;
    let out = "";
    while (at < pieces.length && (need > 0 || pieces[at]!.marks === 0)) {
      if (need <= 0 && pieces[at]!.marks > 0) break;
      out += pieces[at]!.text;
      need -= pieces[at]!.marks;
      at += 1;
    }
    return out.replace(LEAD_PUNCT, "").trim() || undefined;
  });
}

export const MIN_TILES = 3;
export const MAX_TILES = 8;

function lineAnswer(line: PuzzleLine) {
  return { text: line.text, py: line.py, meaning: line.meaning };
}

export const DECOY_TILES = 2;

/** Words from other lines that could not pass for a word in this one. */
function strangers(rng: Rng, pool: readonly PuzzleLine[], used: readonly string[], count: number, fits: (word: string) => boolean = () => true) {
  const out: { word: string; py?: string }[] = [];
  for (const other of shuffle(rng, pool)) {
    if (out.length === count) break;
    const options = gapWords(other).filter((w) => fits(w.word) && ![...used, ...out.map((seen) => seen.word)].some((mine) => alike(mine, w.word)));
    if (options.length === 0) continue;
    const word = pick(rng, options);
    // A capital from the start of its own line would give the word away.
    out.push(word.at === 0 && other.lang === "en" ? { ...word, word: word.word.toLowerCase() } : word);
  }
  return out;
}

function orderPuzzle(line: PuzzleLine, pool: readonly PuzzleLine[], rng: Rng, hard: boolean): OrderPuzzle | null {
  const words = wordTiles(line.lang, line.text);
  if (words.length < MIN_TILES || words.length > MAX_TILES) return null;
  const readings = tilePinyin(words, line.lang === "zh" ? line.py : undefined);
  // The capital of the first pinyin word would give the start away.
  const tiles = words.map((text, i) => ({ id: `t${i}`, text, py: i === 0 ? readings[i]?.toLocaleLowerCase("en") : readings[i] }));
  const extra = hard ? strangers(rng, pool, words, DECOY_TILES) : [];
  const decoys = extra.map((w, i) => ({ id: `x${i}`, text: stripEnd(w.word), py: w.py && stripEnd(w.py).toLocaleLowerCase("en") }));
  let mixed = shuffle(rng, [...tiles, ...decoys]);
  if (tiles.every((tile, i) => tile.id === mixed[i]!.id)) mixed = [...mixed.slice(1), mixed[0]!];
  return {
    kind: "order",
    id: `order:${line.id}`,
    lang: line.lang,
    rating: 470 + words.length * 100 + decoys.length * 120,
    answer: lineAnswer(line),
    clip: line.clip,
    index: line.index,
    tiles: mixed,
    solution: tiles.map((tile) => tile.id),
  };
}

/** Same words in the same order. Two tiles with the same word can swap. */
export function orderIsRight(puzzle: OrderPuzzle, picked: readonly string[]): boolean {
  const word = new Map(puzzle.tiles.map((tile) => [tile.id, tile.text]));
  return picked.length === puzzle.solution.length && picked.every((id, i) => word.get(id) === word.get(puzzle.solution[i]!));
}

/* ---------- Good ear ---------- */

function tokens(line: PuzzleLine): Set<string> {
  return new Set(line.lang === "en" ? line.text.toLowerCase().match(/[a-z']+/g) ?? [] : Array.from(line.text.replace(/\P{Script=Han}/gu, "")));
}

/** Lines that share the most words come first: closer lines make a harder question. */
export function closestLines(line: PuzzleLine, pool: readonly PuzzleLine[], count: number): PuzzleLine[] {
  const mine = tokens(line);
  return pool
    .filter((other) => other.id !== line.id && other.text !== line.text && other.meaning !== line.meaning)
    .map((other) => {
      const theirs = tokens(other);
      let shared = 0;
      for (const token of theirs) if (mine.has(token)) shared += 1;
      return { other, score: shared / Math.max(1, Math.min(mine.size, theirs.size)) - Math.abs(theirs.size - mine.size) * 0.03 };
    })
    .sort((a, b) => b.score - a.score || a.other.id.localeCompare(b.other.id))
    .slice(0, count)
    .map((row) => row.other);
}

function lineChoice(line: { lang: Lang; text: string; py?: string }, id: string): Choice {
  return line.lang === "en" ? { id, text: line.text } : { id, text: line.py || line.text, sub: line.text };
}

function earPuzzle(line: PuzzleLine, pool: readonly PuzzleLine[], rng: Rng, hard: boolean): ChoicePuzzle {
  const near = closestLines(line, pool, 8);
  const others = hard ? near.slice(0, 3) : sample(rng, pool.filter((p) => p.id !== line.id && p.text !== line.text), 3);
  return {
    kind: "ear",
    id: `ear:${line.id}`,
    lang: line.lang,
    rating: (hard ? 1000 : 520) + Math.min(12, tokens(line).size) * 20,
    answer: lineAnswer(line),
    clip: line.clip,
    index: line.index,
    choices: shuffle(rng, [line, ...others]).map((row) => lineChoice(row, row.id)),
    correct: line.id,
  };
}

/* ---------- Fill the gap ---------- */

const EN_SMALL = new Set(
  "a an the i i'm i'll i'd i've we we're we'll you your my our is are am was were be been it it's its this that these those to of in on at for from with and or but if so do does did don't doesn't can can't could would will won't not no yes please me us them him her he she they who what when where how why which have has had let let's before after more just any some as by up out there here than then".split(" "),
);

/** Words that could both fit one gap. Never offered together. */
const ALIKE = [
  ["check", "confirm", "review", "inspect"], ["file", "document", "sheet", "attachment", "report"], ["box", "carton", "package", "parcel"],
  ["send", "email", "forward", "share"], ["today", "tomorrow", "tonight", "friday", "thursday", "monday", "wednesday", "afternoon", "morning"],
  ["price", "quote", "cost", "budget"], ["parts", "pieces", "samples", "sample", "part", "batch"], ["order", "shipment"], ["great", "nice", "good"],
  ["late", "delayed"], ["quickly", "clearly"], ["drawing", "revision"], ["meeting", "call"], ["fix", "fixed", "solve"],
  ["确认", "核对", "检验", "检查"], ["今天", "明天", "周四", "周五前", "下周一", "下午", "上午", "月底"], ["发到", "发我", "发你", "寄来"], ["可以", "能", "需要"],
  ["门口", "大门口", "楼下", "前台", "电梯口"], ["买", "找", "取", "要"], ["商品", "东西", "衣服", "卫衣"], ["报价", "报价单", "价格", "单价"], ["发票", "订单", "采购订单", "装箱单"],
  ["马上", "已经", "很快"], ["外卖", "餐", "快递"], ["有点儿", "比较"], ["入口", "出口", "水果", "蔬菜区"], ["纪要", "待办", "结论", "意见"],
].map((group) => new Set(group));

const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}'-]/gu, "");

export function alike(a: string, b: string): boolean {
  const x = bare(a);
  const y = bare(b);
  if (x === y) return true;
  const stem = (w: string) => w.replace(/(?:ing|ed|es|s)$/, "");
  if (/^[a-z]/.test(x) && stem(x) === stem(y)) return true;
  if (!/^[a-z]/.test(x) && (x.includes(y) || y.includes(x))) return true;
  return ALIKE.some((group) => group.has(x) && group.has(y));
}

function gapWords(line: PuzzleLine): { at: number; word: string; py?: string }[] {
  const words = wordTiles(line.lang, line.text);
  const readings = tilePinyin(words, line.lang === "zh" ? line.py : undefined);
  return words.flatMap((word, at) => {
    const clean = bare(word);
    if (line.lang === "en" ? clean.length < 4 || EN_SMALL.has(clean) : clean.length < 2) return [];
    return [{ at, word, py: readings[at] }];
  });
}

function stripEnd(text: string): string {
  return text.replace(/[\p{P}]+$/u, "");
}

function gapPuzzle(line: PuzzleLine, pool: readonly PuzzleLine[], rng: Rng): ChoicePuzzle | null {
  const words = wordTiles(line.lang, line.text);
  const holes = gapWords(line);
  const readings = tilePinyin(words, line.lang === "zh" ? line.py : undefined);
  if (words.length < 3 || holes.length === 0) return null;
  const hole = pick(rng, holes);
  const used = words.map(bare);
  const wrong = strangers(rng, pool, used, 3, (word) => Math.abs(bare(word).length - bare(hole.word).length) <= 3);
  if (wrong.length < 3) return null;
  const join = line.lang === "en" ? " " : "";
  const tail = hole.word.slice(stripEnd(hole.word).length);
  const show = (word: string, py: string | undefined, id: string): Choice => {
    if (line.lang === "en") return { id, text: stripEnd(word).toLowerCase() === "i" ? "I" : stripEnd(word) };
    return { id, text: stripEnd(py ?? word).toLocaleLowerCase("en"), sub: stripEnd(word) };
  };
  return {
    kind: "gap",
    id: `gap:${line.id}`,
    lang: line.lang,
    rating: 540 + words.length * 40 + bare(hole.word).length * (line.lang === "en" ? 14 : 40),
    answer: lineAnswer(line),
    clip: line.clip,
    index: line.index,
    prompt: {
      before: words.slice(0, hole.at).join(join),
      after: `${tail}${hole.at + 1 < words.length && line.lang === "en" ? " " : ""}${words.slice(hole.at + 1).join(join)}`,
      ...(line.lang === "zh" ? { beforePy: readings.slice(0, hole.at).filter(Boolean).join(" "), afterPy: readings.slice(hole.at + 1).filter(Boolean).join(" ") } : {}),
      meaning: line.meaning,
    },
    choices: shuffle(rng, [show(hole.word, hole.py, "yes"), ...wrong.map((w, i) => show(w.word, w.py, `no${i}`))]),
    correct: "yes",
  };
}

/* ---------- Which tone? ---------- */

const PLAIN: Record<string, string> = {};
for (const [base, marked] of [["a", "āáǎà"], ["e", "ēéěè"], ["i", "īíǐì"], ["o", "ōóǒò"], ["u", "ūúǔù"], ["ü", "ǖǘǚǜ"]] as const) {
  for (const ch of marked) PLAIN[ch] = base;
}

export function withoutTone(syllable: string): string {
  return Array.from(syllable.toLocaleLowerCase("en")).map((ch) => PLAIN[ch] ?? ch).join("");
}

/**
 * Syllables whose written tone is also the tone you hear. Skips the neutral tone,
 * 一 and 不 (they change with the next word), and a third tone before another
 * third tone (spoken as a second tone, still written as a third).
 */
export function askableTones(line: { text: string; py?: string }): { syllables: { text: string; char: string }[]; at: number[] } {
  const chars = Array.from(line.text).filter((ch) => /\p{Script=Han}/u.test(ch));
  const sounds = pinyinPieces(line.py ?? "").filter((piece) => piece.marks > 0);
  if (sounds.some((piece) => piece.marks !== 1) || sounds.length !== chars.length) return { syllables: [], at: [] };
  const syllables = sounds.map((piece, i) => ({ text: piece.text, char: chars[i]! }));
  const at = syllables.flatMap((syl, i) => {
    const tone = syllableTone(syl.text);
    if (tone === 0 || syl.char === "一" || syl.char === "不") return [];
    if (tone === 3 && syllables[i + 1] && syllableTone(syllables[i + 1]!.text) === 3) return [];
    return [i];
  });
  return { syllables, at };
}

function tonePuzzle(line: PuzzleLine, rng: Rng): TonePuzzle | null {
  const { syllables, at } = askableTones(line);
  if (at.length === 0 || syllables.length > 12) return null;
  const ask = pick(rng, at);
  const correct = syllableTone(syllables[ask]!.text) as 1 | 2 | 3 | 4;
  return {
    kind: "tone",
    id: `tone:${line.id}`,
    lang: "zh",
    rating: 780 + syllables.length * 34 + (correct === 2 || correct === 3 ? 110 : 0),
    answer: lineAnswer(line),
    clip: line.clip,
    index: line.index,
    syllables,
    ask,
    correct,
  };
}

/* ---------- Twin sounds and best reply ---------- */

function twinPuzzle(lang: Lang, rng: Rng): ChoicePuzzle | null {
  const pairs = twins.filter((pair) => pair.lang === lang);
  if (pairs.length === 0) return null;
  const pair = pick(rng, pairs);
  const right = rng() < 0.5 ? "a" : "b";
  const target = pair[right];
  const choice = (id: "a" | "b"): Choice =>
    lang === "en" ? { id, text: pair[id].text, sub: pair[id].mean } : { id, text: pair[id].py ?? pair[id].text, sub: `${pair[id].text} · ${pair[id].mean}` };
  return {
    kind: "twin",
    id: `twin:${lang}:${pair.a.text}:${right}`,
    lang,
    rating: 1080,
    answer: { text: target.text, py: target.py, meaning: target.mean },
    clip: coachClipUrl(lang, target.text),
    index: null,
    choices: [choice("a"), choice("b")],
    correct: right,
    tip: { en: pair.tip, zh: pair.zhTip },
  };
}

function replyPuzzle(lang: Lang, rng: Rng, plus: boolean): ChoicePuzzle | null {
  const pairs = replyPairs(lang, plus);
  if (pairs.length === 0) return null;
  const pair = pick(rng, pairs);
  const elsewhere = pick(rng, pairs.filter((other) => other.scene.id !== pair.scene.id));
  const say = (line: Line, id: string) => lineChoice({ lang, text: spokenText(lang, line), py: line.py }, id);
  return {
    kind: "reply",
    id: `reply:${pair.id}`,
    lang,
    rating: 960 + spokenText(lang, pair.you).length * (lang === "en" ? 4 : 14),
    answer: { text: spokenText(lang, pair.you), py: pair.you.py, meaning: lang === "en" ? pair.you.zh : pair.you.en },
    clip: coachClipUrl(lang, spokenText(lang, pair.them)),
    index: null,
    prompt: { text: spokenText(lang, pair.them), py: pair.them.py, meaning: lang === "en" ? pair.them.zh : pair.them.en },
    choices: shuffle(rng, [say(pair.you, "yes"), say(pair.no, "no"), say(elsewhere.no, "far")]),
    correct: "yes",
  };
}

/* ---------- Making one ---------- */

export type MakeOptions = { plus?: boolean; line?: PuzzleLine; hard?: boolean };

export function makePuzzle(kind: PuzzleKind, lang: Lang, rng: Rng, options: MakeOptions = {}): Puzzle {
  const hard = options.hard ?? rng() < 0.5;
  const pool = options.plus ? [...packLines(lang), ...courseLines(lang)] : packLines(lang);
  if (kind === "twin") {
    const made = twinPuzzle(lang, rng);
    if (made) return made;
  }
  if (kind === "reply") {
    const made = replyPuzzle(lang, rng, options.plus === true);
    if (made) return made;
  }
  for (let tries = 0; tries < 60; tries++) {
    const line = tries === 0 && options.line ? options.line : pick(rng, pool);
    const made =
      kind === "order"
        ? orderPuzzle(line, pool, rng, hard)
        : kind === "gap"
          ? gapPuzzle(line, pool, rng)
          : kind === "tone" && lang === "zh"
            ? tonePuzzle(line, rng)
            : earPuzzle(line, pool, rng, hard);
    if (made) return made;
  }
  return earPuzzle(pick(rng, pool), pool, rng, false);
}

/** A puzzle this far above the learner is saved for later. */
const TOO_HARD = 300;

/**
 * A fresh puzzle: a different kind from the last one (and the one before, if it can),
 * close to `rating`, and not one of `recent`. The kind comes first, so a beginner
 * still meets more than one.
 */
export function nextPuzzle(lang: Lang, rating: number, rng: Rng, recent: readonly string[] = [], plus = false): Puzzle {
  const [before, last] = recent.length > 1 ? recent.slice(-2).map((id) => id.split(":")[0]) : [undefined, recent[0]?.split(":")[0]];
  const kinds = [...shuffle(rng, kindsFor(lang).filter((kind) => kind !== last && kind !== before)), ...kindsFor(lang).filter((kind) => kind === before && kind !== last)];
  let spare: Puzzle | null = null;
  for (const kind of kinds) {
    const made = Array.from({ length: 18 }, () => makePuzzle(kind, lang, rng, { plus }))
      .filter((puzzle) => !recent.includes(puzzle.id))
      .sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating));
    if (made.length === 0) continue;
    if (made[0]!.rating <= rating + TOO_HARD) return pick(rng, made.slice(0, 2));
    if (!spare || made[0]!.rating < spare.rating) spare = made[0]!;
  }
  return spare ?? makePuzzle(pick(rng, kindsFor(lang)), lang, rng, { plus });
}
