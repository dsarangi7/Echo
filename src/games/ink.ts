import type { Lang } from "../practice/types";
import { pick, seeded } from "../puzzles/random";
import { bankFor, topics, type BankWord } from "./bank";
import type { GameResult } from "./types";

/**
 * Ink word: find a hidden word, letter by letter. English words, or the pinyin of a Chinese
 * word without its tones. The topic is shown from the start and the meaning after a few
 * tries, because the point is to learn the word.
 */
export const INK_TRIES = 7;
export const INK_MIN = 4;
export const INK_MAX = 6;
/** The meaning appears after this many wrong tries. */
export const INK_CLUE_AFTER = 3;

export type InkMark = "here" | "else" | "none";
export type InkWord = { letters: string; word: BankWord; topic: { en: string; zh: string } };

export function plainPinyin(py: string): string {
  return py
    .normalize("NFD")
    .replace(/[\u0300\u0301\u0304\u030c]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^a-zü]/g, "");
}

function lettersOf(lang: Lang, word: BankWord): string {
  return lang === "en" ? word.text : plainPinyin(word.py ?? "");
}

const pools = new Map<Lang, InkWord[]>();

export function inkPool(lang: Lang): InkWord[] {
  const known = pools.get(lang);
  if (known) return known;
  const pool = bankFor(lang).flatMap((word) => {
    const letters = lettersOf(lang, word);
    if (!/^[a-z]+$/.test(letters) || letters.length < INK_MIN || letters.length > INK_MAX) return [];
    // One character is too little to go on in pinyin.
    if (lang === "zh" && Array.from(word.text).length < 2) return [];
    const topic = topics.find((t) => t.id === word.topic)!;
    // “Starts with…” and “Has a letter you never say” would give the word away, or say nothing.
    if (topic.trick) return [];
    return [{ letters, word, topic: { en: topic.en, zh: topic.zh } }];
  });
  pools.set(lang, pool);
  return pool;
}

export function inkWord(lang: Lang, seed: string): InkWord {
  return pick(seeded(`ink:${lang}:${seed}`), inkPool(lang));
}

/** A letter is marked `else` only as often as it is really left in the word. */
export function markGuess(guess: string, answer: string): InkMark[] {
  const marks: InkMark[] = Array.from(guess, () => "none");
  const left = Array.from(answer);
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] !== answer[i]) continue;
    marks[i] = "here";
    left[i] = "";
  }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] === "here") continue;
    const at = left.indexOf(guess[i]!);
    if (at === -1) continue;
    marks[i] = "else";
    left[at] = "";
  }
  return marks;
}

/** Best news for each key of the keyboard. */
export function keyMarks(guesses: readonly string[], answer: string): Record<string, InkMark> {
  const rank = { none: 0, else: 1, here: 2 } as const;
  const out: Record<string, InkMark> = {};
  for (const guess of guesses) {
    markGuess(guess, answer).forEach((mark, i) => {
      const key = guess[i]!;
      if (!out[key] || rank[mark] > rank[out[key]]) out[key] = mark;
    });
  }
  return out;
}

const SYLLABLES = new Set(
  `a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei den deng di dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu long lou lu luan lun luo ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo`.split(
    " ",
  ),
);

/** Can these letters be read as pinyin syllables? */
export function isPinyin(letters: string): boolean {
  const ok: boolean[] = [true];
  for (let end = 1; end <= letters.length; end++) {
    ok[end] = false;
    for (let start = Math.max(0, end - 6); start < end; start++) {
      if (ok[start] && SYLLABLES.has(letters.slice(start, end))) {
        ok[end] = true;
        break;
      }
    }
  }
  return ok[letters.length] === true;
}

let english: Promise<Set<string>> | null = null;

/** Words the app accepts as a try. Loaded the first time the game opens. */
export function loadEnglish(): Promise<Set<string>> {
  english ??= import("../data/en-guess.json").then((file) => {
    const out = new Set<string>();
    for (const [size, run] of Object.entries(file.default as Record<string, string>)) {
      const n = Number(size);
      for (let i = 0; i < run.length; i += n) out.add(run.slice(i, i + n));
    }
    for (const entry of inkPool("en")) out.add(entry.letters);
    return out;
  });
  return english;
}

export async function isWord(lang: Lang, letters: string): Promise<boolean> {
  if (lang === "zh") return isPinyin(letters);
  try {
    return (await loadEnglish()).has(letters);
  } catch {
    // Without the list, offline on a first visit, every try counts.
    return true;
  }
}

export function inkResult(solved: boolean, tries: number, ms: number): GameResult {
  return { points: solved ? INK_TRIES + 1 - tries : 0, ms };
}
