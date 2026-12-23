import { charsOf, wordsOf } from "../practice/score";
import { pinyinPieces, syllableTone } from "../practice/pinyin";
import type { Lang } from "../practice/types";

/**
 * What the coach says about a line that did not fully match.
 *
 * The app only knows which words did not come through. It cannot hear an accent,
 * so a tip names the word and gives the usual fix for that sound. It never claims
 * to have heard the mistake.
 */
export type Tip = { word: string; en: string; zh: string };

const EN_RULES: { test: RegExp; en: string; zh: string }[] = [
  { test: /^(?:th|.*th$)/, en: "For th, let the tongue tip peek out between the teeth.", zh: "th：舌尖从牙齿间露出来一点。" },
  { test: /^(?:v|.*ve$)/, en: "For v, rest your top teeth on your lower lip and buzz.", zh: "v：上齿碰下唇，喉咙振动。" },
  { test: /^w/, en: "For w, start with round lips, like a small kiss.", zh: "w：先把嘴唇收圆。" },
  { test: /^(?:r|[bcdfgkpt]r)/, en: "For r, pull the tongue back so it touches nothing.", zh: "r：舌头往后收，不碰任何地方。" },
  { test: /^(?:l|[bcfgkps]l)|ll?$/, en: "For l, press the tongue tip behind your top teeth.", zh: "l：舌尖顶住上齿龈。" },
  { test: /(?:[^aeiou]ed|ped|ked|[ktdpb])$/, en: "Finish the last sound. Say it lightly, do not drop it.", zh: "词尾的音要轻轻带出来，不要吞掉。" },
  { test: /(?:s|es|ce|se)$/, en: "Let the s at the end be heard.", zh: "词尾的 s 要让人听到。" },
  { test: /[aeiou].*[aeiou].*[aeiou]/, en: "Long word: say it in slow beats first, then join them.", zh: "长单词：先一拍一拍慢慢说，再连起来。" },
];
const EN_ANY = { en: "Say it a little slower and louder, then put it back in the line.", zh: "先说慢一点、大声一点，再放回句子里。" };

const TONES: Record<0 | 1 | 2 | 3 | 4, { en: string; zh: string }> = {
  0: { en: "light and short", zh: "轻声，又短又轻" },
  1: { en: "first tone: high and flat, like holding a note", zh: "一声：又高又平" },
  2: { en: "second tone: rising, like asking “huh?”", zh: "二声：往上扬" },
  3: { en: "third tone: low, with a small dip", zh: "三声：压低，拐个弯" },
  4: { en: "fourth tone: falling, short and firm", zh: "四声：往下落，短而干脆" },
};

const ZH_SOUNDS: { test: RegExp; en: string; zh: string }[] = [
  { test: /^(?:zh|ch|sh|r)/, en: "Curl the tongue back.", zh: "舌头卷起来。" },
  { test: /^(?:j|q|x)/, en: "Smile, tongue flat behind the lower teeth.", zh: "嘴角向两边，舌尖放在下齿后。" },
  { test: /^(?:z|c|s)/, en: "Keep the tongue flat behind the teeth.", zh: "舌头放平，抵在牙后。" },
  { test: /ü|^[jqxy]u|^[nl]ü/, en: "Say “ee”, then round the lips.", zh: "先发 i，再把嘴唇收圆。" },
  { test: /ng$/, en: "End in the back of the nose, like “sing”.", zh: "后鼻音，像 sing 的结尾。" },
];

function plain(syllable: string): string {
  return syllable.normalize("NFD").replace(/[\u0300-\u0307\u030c]/g, "").normalize("NFC").toLowerCase();
}

/** The word as the line writes it: "Thursday", where the scorer holds "thursday". */
function asWritten(line: string, word: string): string {
  return line.split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")).find((w) => wordsOf(w)[0] === word) ?? word;
}

/** One tip per missed word, at most `max`. Marks line up with the scorer's words or 字. */
export function tipsFor(lang: Lang, line: { text: string; py?: string }, marks: readonly boolean[] | null, max = 2): Tip[] {
  if (!marks) return [];
  if (lang === "en") {
    const words = wordsOf(line.text);
    const missed = words.filter((_, i) => marks[i] === false);
    // Long words say more than "a" or "the".
    return [...new Set(missed)]
      .sort((a, b) => b.length - a.length)
      .slice(0, max)
      .map((word) => {
        const rule = word.length > 2 ? EN_RULES.find((r) => r.test.test(word)) : undefined;
        return { word: asWritten(line.text, word), en: (rule ?? EN_ANY).en, zh: (rule ?? EN_ANY).zh };
      });
  }
  const chars = charsOf(line.text);
  const sounds: { py: string; at: number; size: number }[] = [];
  let at = 0;
  for (const piece of pinyinPieces(line.py ?? "")) {
    if (piece.marks === 0) continue;
    sounds.push({ py: piece.text, at, size: piece.marks });
    at += piece.marks;
  }
  const seen = new Set<string>();
  const tips: Tip[] = [];
  for (const sound of sounds) {
    if (tips.length === max) break;
    if (marks.slice(sound.at, sound.at + sound.size).every((ok) => ok !== false)) continue;
    const py = sound.py.toLocaleLowerCase("en");
    if (seen.has(py)) continue;
    seen.add(py);
    const tone = TONES[syllableTone(sound.py)];
    const mouth = ZH_SOUNDS.find((r) => r.test.test(plain(py)));
    tips.push({
      word: `${chars.slice(sound.at, sound.at + sound.size).join("")} ${py}`,
      en: `${tone.en[0]!.toUpperCase()}${tone.en.slice(1)}.${mouth ? ` ${mouth.en}` : ""}`,
      zh: `${tone.zh}。${mouth ? mouth.zh : ""}`,
    });
  }
  return tips;
}
