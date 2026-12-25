import { syllableTone } from "../practice/pinyin";
import { hashText } from "../puzzles/random";
import { curriculum } from "./curriculum";
import { bank } from "./bank";
import type { Line, Part, Word } from "./types";

/**
 * Sentences are stored as curriculum words with spaces between them ("我 喝 茶 。").
 * This turns one into characters, pinyin and word ids. An unknown word throws, so a
 * sentence can never use vocabulary the curriculum does not hold.
 */
type Entry = { py: string; en: string; id: number | null };

const lexicon = new Map<string, Entry>();
for (const word of curriculum.words) lexicon.set(word.hanzi, { py: word.pinyin, en: word.meaning, id: word.id });
for (const word of curriculum.supportWords) {
  // "没 / 没有", "这 / 这个": two forms in one row. "bù (bú before 4th tone)": the note is not a reading.
  const forms = word.hanzi.split(" / ");
  const readings = word.pinyin.replace(/\s*\(.*\)/, "").split(" / ");
  forms.forEach((form, i) => lexicon.set(form, { py: readings[i] ?? readings[0]!, en: word.meaning, id: null }));
}
for (const [hanzi, py, en] of bank.glue) lexicon.set(hanzi, { py, en, id: null });

const PUNCT: Record<string, string> = { "，": ",", "。": ".", "？": "?", "！": "!", "、": "," };
/** The empty place in a gap-fill line. */
export const GAP = "_";

const VOWEL = "aāáǎàeēéěèiīíǐìoōóǒòuūúǔùüǖǘǚǜ";
const SYLLABLE = new RegExp(`(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[${VOWEL}]+(?:ng(?![${VOWEL}])|n(?![${VOWEL}])|r(?![${VOWEL}]))?`, "gi");

/** "gōnggòngqìchē" → gōng, gòng, qì, chē. */
export function syllables(pinyin: string): string[] {
  return pinyin.match(SYLLABLE) ?? [];
}

const MARKED = ["aāáǎà", "eēéěè", "iīíǐì", "oōóǒò", "uūúǔù", "üǖǘǚǜ"];

/** The same syllable in another tone. 0 takes the mark off. */
export function withTone(syllable: string, tone: 0 | 1 | 2 | 3 | 4): string {
  const bare = [...syllable].map((ch) => MARKED.find((row) => row.includes(ch))?.[0] ?? ch).join("");
  if (tone === 0) return bare;
  const at = /[ae]/.test(bare) ? bare.search(/[ae]/) : bare.includes("ou") ? bare.indexOf("o") : Math.max(...["i", "o", "u", "ü"].map((v) => bare.lastIndexOf(v)));
  const row = MARKED.find((marks) => marks[0] === bare[at]);
  return row ? bare.slice(0, at) + row[tone] + bare.slice(at + 1) : bare;
}

/** How a word is really said: the first of two 3rd tones rises (水果 shuíguǒ). Null when it is said as written. */
export function spokenForm(word: Pick<Word, "pinyin">): string | null {
  let said = word.pinyin;
  const parts = syllables(word.pinyin);
  let from = 0;
  parts.forEach((part, i) => {
    const at = said.indexOf(part, from);
    if (syllableTone(part) === 3 && parts[i + 1] && syllableTone(parts[i + 1]!) === 3) {
      said = said.slice(0, at) + withTone(part, 2) + said.slice(at + part.length);
    }
    from = at + part.length;
  });
  return said === word.pinyin ? null : said;
}

/** Counted things. 一 changes its tone before them, but not in dates, clock times, or strings of digits. */
const COUNTED = new Set(["个", "口", "只", "杯", "块", "天", "年"]);
const NUMBERS = new Set(["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "两", "几"]);

/** 不 and 一 in the tone they are said with, and 个 light after a number. */
function inSentence(token: string, py: string, before: string | undefined, next: string | undefined): string {
  const nextTone = next && lexicon.has(next) ? syllableTone(syllables(lexicon.get(next)!.py)[0] ?? "") : 0;
  if (token === "不") return nextTone === 4 ? "bú" : py;
  if (token === "一" && next && COUNTED.has(next) && !NUMBERS.has(before ?? "")) return nextTone === 4 ? "yí" : "yì";
  if (token === "个" && NUMBERS.has(before ?? "")) return "ge";
  return py;
}

export function lineOf(source: string): Line {
  const [text = "", en = ""] = source.split("|").map((side) => side.trim());
  const tokens = text.split(/\s+/).filter(Boolean);
  const parts: Part[] = tokens.map((token, i) => {
    if (token in PUNCT || token === GAP) return { zh: token, py: "", en: "", id: null };
    const entry = lexicon.get(token);
    if (!entry) throw new Error(`"${token}" is not in the HSK 1 curriculum: ${text}`);
    return { zh: token, py: inSentence(token, entry.py, tokens[i - 1], tokens[i + 1]), en: entry.en, id: entry.id };
  });
  let py = "";
  let start = true;
  for (const part of parts) {
    if (part.zh in PUNCT) {
      py += PUNCT[part.zh];
      if (part.zh === "。" || part.zh === "？" || part.zh === "！") start = true;
      continue;
    }
    const word = part.zh === GAP ? "____" : start ? part.py.charAt(0).toUpperCase() + part.py.slice(1) : part.py;
    py += (py ? " " : "") + word;
    start = false;
  }
  return { zh: parts.map((part) => part.zh).join(""), py, parts, en, ids: [...new Set(parts.flatMap((part) => (part.id === null ? [] : [part.id])))] };
}

/** One syllable per space, the way the voice script and the scorer count them. */
export function spacedPinyin(line: Line): string {
  return line.parts.map((part) => (part.py ? syllables(part.py).join(" ") : (PUNCT[part.zh] ?? ""))).join(" ").replace(/ ([,.?!])/g, "$1");
}

export function hskClipUrl(zh: string, base = import.meta.env.BASE_URL): string {
  const root = base.endsWith("/") ? base : `${base}/`;
  return `${root}audio/hsk/${hashText(zh).toString(16).padStart(8, "0")}.mp3`;
}
