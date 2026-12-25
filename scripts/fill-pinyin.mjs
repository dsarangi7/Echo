/**
 * Write tone-marked pinyin onto the Chinese pack and the cat intro.
 *
 * The app does not run this. `py` in src/data/pack-zh.json and src/data/intro.json
 * is the reading text learners see. `zh` stays the characters Piper recorded and
 * the line Say it grades.
 *
 * pinyin-pro supplies tone marks, neutral tones, and 一/不 sandhi. The overrides
 * below correct readings the segmenter gets wrong for this office, taxi, and class pack.
 * Syllables stay spaced so each tone can be marked on its own.
 *
 *   node scripts/fill-pinyin.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { customPinyin, pinyin } from "pinyin-pro";

customPinyin({
  重开: "chóng kāi",
  公差: "gōng chā",
  超差: "chāo chā",
  起订量: "qǐ dìng liàng",
  送货单: "sòng huò dān",
  零点一: "líng diǎn yī",
  课猫: "Kè Māo",
  // Class lines. 买东西 is "things" (neutral 西), not east-west.
  买东西: "mǎi dōng xi",
  裙子: "qún zi",
  华为: "huá wéi",
  试试: "shì shi",
  点儿: "diǎn er",
  // Coach role-plays and study courses.
  挂号: "guà hào",
  银行卡: "yín háng kǎ",
  几号: "jǐ hào",
  重打: "chóng dǎ",
  麻烦: "má fan",
  舒服: "shū fu",
  肚子: "dù zi",
  椅子: "yǐ zi",
  位子: "wèi zi",
  房子: "fáng zi",
  盒子: "hé zi",
  包子: "bāo zi",
  窗户: "chuāng hu",
  行李: "xíng li",
  衣服: "yī fu",
  喜欢: "xǐ huan",
  便宜: "pián yi",
  晚点: "wǎn diǎn",
  退吗: "tuì ma",
  吃几次: "chī jǐ cì",
  // 1.3.0: everyday lines, new role-plays, and the word bank.
  朋友: "péng you",
  东西: "dōng xi",
  喜欢: "xǐ huan",
  漂亮: "piào liang",
  客气: "kè qi",
  豆腐: "dòu fu",
  葡萄: "pú tao",
  萝卜: "luó bo",
  胡萝卜: "hú luó bo",
  眼睛: "yǎn jing",
  耳朵: "ěr duo",
  鼻子: "bí zi",
  月亮: "yuè liang",
  石头: "shí tou",
  星星: "xīng xing",
  大夫: "dài fu",
  护士: "hù shi",
  先生: "xiān sheng",
  故事: "gù shi",
  告诉: "gào su",
  聪明: "cōng ming",
  钥匙: "yào shi",
  灯笼: "dēng long",
  行李箱: "xíng li xiāng",
  叔叔: "shū shu",
  奶奶: "nǎi nai",
  妈妈: "mā ma",
  爸爸: "bà ba",
  姐姐: "jiě jie",
  弟弟: "dì di",
  哪里哪里: "nǎ li nǎ li",
  鸭子: "yā zi",
  芝麻: "zhī ma",
  暖和: "nuǎn huo",
  上来: "shàng lái",
  只: "zhī",
  橙子: "chéng zi",
  桃子: "táo zi",
  妻子: "qī zi",
  裤子: "kù zi",
  鞋子: "xié zi",
  帽子: "mào zi",
  勺子: "sháo zi",
  饺子: "jiǎo zi",
  笛子: "dí zi",
  袋子: "dài zi",
  早上: "zǎo shang",
  晚上: "wǎn shang",
  对不起: "duì bu qǐ",
  没关系: "méi guān xi",
  加个: "jiā ge",
});

const PUNCT = {
  "，": ",",
  "。": ".",
  "？": "?",
  "！": "!",
  "、": ",",
  "：": ":",
  "；": ";",
};

/** @param {string} text */
export function tonePinyin(text) {
  const rows = pinyin(text, { toneType: "symbol", type: "all", toneSandhi: true, segmentit: 2 });
  /** @type {{ kind: "syl" | "punct", text: string }[]} */
  const tokens = [];
  for (let i = 0; i < rows.length; i++) {
    const cur = rows[i];
    const next = rows[i + 1];
    if (cur.origin === "这" && next?.origin === "儿") {
      tokens.push({ kind: "syl", text: "zhèr" });
      i += 1;
      continue;
    }
    if (!cur.isZh) {
      tokens.push({ kind: "punct", text: cur.origin });
      continue;
    }
    tokens.push({ kind: "syl", text: cur.result });
  }

  let out = "";
  let cap = true;
  for (const token of tokens) {
    if (token.kind === "punct") {
      const mark = PUNCT[token.text] ?? token.text;
      out = out.replace(/\s+$/, "");
      out += `${mark} `;
      cap = /[.!?]/.test(mark);
      continue;
    }
    let syl = token.text;
    if (cap && syl) {
      syl = syl.charAt(0).toLocaleUpperCase("en") + syl.slice(1);
      cap = false;
    }
    if (out && !/\s$/.test(out)) out += " ";
    out += syl;
  }
  return out.replace(/\s+/g, " ").trim();
}

const packPath = new URL("../src/data/pack-zh.json", import.meta.url);
const introPath = new URL("../src/data/intro.json", import.meta.url);
const pack = JSON.parse(readFileSync(packPath, "utf8"));
const intro = JSON.parse(readFileSync(introPath, "utf8"));

const nextPack = pack.map((row) => ({
  set: row.set,
  zhSet: row.zhSet,
  en: row.en,
  zh: row.zh,
  py: tonePinyin(row.zh),
}));
intro.py = tonePinyin(intro.zh);

writeFileSync(packPath, `${JSON.stringify(nextPack, null, 2)}\n`);
writeFileSync(introPath, `${JSON.stringify(intro, null, 2)}\n`);

for (const row of nextPack) console.log(`${row.zh}\n  ${row.py}`);
console.log(`${intro.zh}\n  ${intro.py}`);

/*
 * Role-plays, study courses, and twin sounds. `py` is only written where the
 * learner reads Chinese: every Chinese line of a zh scene or course.
 */
function patch(name, edit) {
  const path = new URL(`../src/data/${name}.json`, import.meta.url);
  const data = JSON.parse(readFileSync(path, "utf8"));
  edit(data);
  writeFileSync(path, `${JSON.stringify(data, null, 1)}\n`);
}

const show = (row) => console.log(`${row.zh ?? row.text}\n  ${row.py}`);

patch("coach-scenes", (scenes) => {
  for (const scene of scenes) {
    if (scene.lang !== "zh") continue;
    for (const turn of scene.turns) {
      turn.py = tonePinyin(turn.zh);
      show(turn);
      if (turn.no) turn.no.py = tonePinyin(turn.no.zh);
    }
  }
});

patch("coach-courses", (courses) => {
  for (const course of courses) {
    if (course.lang !== "zh") continue;
    for (const line of course.lines) {
      line.py = tonePinyin(line.zh);
      show(line);
    }
  }
});

patch("twin-sounds", (twins) => {
  for (const pair of twins) {
    if (pair.lang !== "zh") continue;
    for (const side of [pair.a, pair.b]) {
      side.py = tonePinyin(side.text);
      show(side);
    }
  }
});

/*
 * The word bank for the word games: [English, 汉字, pinyin].
 * `also` lists words from the rest of the bank that would fit the topic too, so a puzzle
 * never has two right answers. For tones, shared characters and shared parts it is worked
 * out here. For the other topics it is written by hand.
 */
{
  const path = new URL("../src/data/word-topics.json", import.meta.url);
  const topics = JSON.parse(readFileSync(path, "utf8"));
  const tone = (py) => {
    const mark = /[\u0300\u0301\u0304\u030c]/.exec(py.normalize("NFD"))?.[0];
    return { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 }[mark] ?? 0;
  };
  const bank = new Map();
  for (const topic of topics) {
    topic.words = topic.words.map(([en, zh]) => [en, zh, tonePinyin(zh).toLocaleLowerCase("en")]);
    for (const [, zh, py] of topic.words) bank.set(zh, py);
  }
  for (const topic of topics) {
    const fits = topic.tone
      ? (zh, py) => zh.length === 1 && tone(py) === topic.tone
      : topic.starts
        ? (zh) => zh.startsWith(topic.starts)
        : topic.part
          ? (zh) => Array.from(zh).some((ch) => topic.part.includes(ch))
          : null;
    if (!fits) continue;
    const mine = new Set(topic.words.map(([, zh]) => zh));
    for (const [, zh, py] of topic.words) if (!fits(zh, py)) throw new Error(`${zh} does not fit ${topic.id}`);
    topic.also = [...bank].filter(([zh, py]) => !mine.has(zh) && fits(zh, py)).map(([zh]) => zh).sort();
  }
  writeFileSync(path, `[\n${topics.map((topic) => JSON.stringify(topic)).join(",\n")}\n]\n`);
}
