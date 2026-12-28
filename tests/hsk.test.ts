import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LearnPanel } from "../src/components/LearnPanel";
import { Picture, describe as describePicture } from "../src/components/hsk/Picture";
import { bank } from "../src/hsk/bank";
import { bandFor, coachLesson, coachText, lessonOn } from "../src/hsk/coach";
import { EXCLUDED, curriculum, curriculumIssues, wordOf } from "../src/hsk/curriculum";
import { MAKERS, allLines, baseOf, fits, makeMany, read, remake, spokenLines } from "../src/hsk/items";
import { hskClips, patternSpeech } from "../src/hsk/clips";
import { hskClipUrl, lineOf, spacedPinyin, spokenForm, syllables, withTone } from "../src/hsk/lexicon";
import { buildMock, scoreMock } from "../src/hsk/mock";
import { builtRight, exampleOf, makeRecall, rivals, toneChoices } from "../src/hsk/recall";
import { buildSession, currentBand, dominantTag, nextNewWords, recallWords, type Miss, type SessionPlan } from "../src/hsk/session";
import { LADDER, grade, introduce, pullForward, rebase, type WordState } from "../src/hsk/srs";
import { EMPTY_HSK, afterItem, afterMock, afterRecall, afterSession, afterTaught, begin, lessonChain, parseHsk, startMock, type HskState } from "../src/hsk/store";
import { TAGS, type QuizItem } from "../src/hsk/types";
import { reviewGap } from "../src/practice/words";
import { addShanghaiDays } from "../src/practice/shanghai";
import { charsOf } from "../src/practice/score";
import { recordClearMatch, recordLessonDay } from "../src/practice/streak";

const DAY = "2026-12-24";
const every = new Set(curriculum.words.map((w) => w.id));

function wellFormed(item: QuizItem) {
  expect(item.options, item.id).toHaveLength(3);
  expect(new Set(item.options).size, `${item.id} ${item.options}`).toBe(3);
  expect([0, 1, 2]).toContain(item.answer);
  expect(item.explanation.length, item.id).toBeGreaterThan(10);
  expect(JSON.stringify([item.explanation, item.line.en, item.star?.en ?? ""]), item.id).not.toMatch(/[{}_]/);
  expect(item.sourceWordIds.length + item.focusIds.length, item.id).toBeGreaterThan(0);
  if (item.optionLines) expect(item.optionLines.map((l) => l.zh)).toEqual(item.options);
  if (item.tag === "L1" || item.tag === "L2") {
    expect(item.audio).toMatch(/audio\/hsk\/[0-9a-f]{8}\.mp3$/);
    expect(item.audioPinyin).toMatch(/[āáǎàēéěèīíǐìōóǒòūúǔù]/);
  } else expect(item.audio).toBeUndefined();
}

describe("HSK 1 curriculum import", () => {
  it("is whole: 214 words, 14 support words, 52 patterns, 24 traps, 26 bands, and every lesson day", () => {
    expect(curriculumIssues()).toEqual([]);
    expect(curriculumIssues({ ...curriculum, words: curriculum.words.slice(1) })).toContain("words: 213, expected 214");
    expect(curriculum.sessions.length).toBeGreaterThanOrEqual(39);
    expect(curriculumIssues({ ...curriculum, sessions: curriculum.sessions.slice(0, 5) })).toContain("sessions: 5, expected 39 or more");
  });
  it("puts a tone mark on every syllable that has a tone", () => {
    const neutral = "ma ba ne de le zi me ge ge jie di mei xie sheng qi bu xi hou shang yi fa jing duo liang fu shao you shi guan".split(" ");
    for (const word of curriculum.words) {
      const parts = syllables(word.pinyin);
      expect(parts.length, word.hanzi).toBe(word.hanzi === "哪儿" ? 1 : [...word.hanzi].length);
      for (const part of parts) if (/^[a-z]+$/i.test(part)) expect(neutral, `${word.hanzi} ${part}`).toContain(part);
    }
  });
  it("starts every word as new, 礼拜 as recognise-only, and claims no history", () => {
    expect(curriculum.words.filter((w) => w.status === "new")).toHaveLength(213);
    expect(curriculum.words.find((w) => w.status === "R-only")?.hanzi).toBe("礼拜");
    expect(EMPTY_HSK).toMatchObject({ words: {}, mocks: [], days: [], log: [] });
  });
  it("leaves private paths and the coach's log out of the public repo", () => {
    const text = JSON.stringify(curriculum);
    for (const word of ["WorkBuddy", "C:/", "pending", "recall_notes", "weekly_notes"]) expect(text).not.toContain(word);
  });
  it("keeps 能 out of everything that is generated", () => {
    expect(JSON.stringify({ ...bank, why: "" })).not.toContain(EXCLUDED);
  });
});

describe("sentences made from curriculum words", () => {
  const { shown, asked, gaps } = allLines();
  it("reads 不, 一 and 个 the way they are said", () => {
    expect(lineOf("我 不 是 学生 。").py).toBe("Wǒ bú shì xuésheng.");
    expect(lineOf("我 不 喝 茶 。").py).toBe("Wǒ bù hē chá.");
    expect(lineOf("我 有 一 个 哥哥 。").py).toBe("Wǒ yǒu yí ge gēge.");
    expect(lineOf("一 只 猫").py).toBe("Yì zhī māo");
    expect(lineOf("十 月 一 号 。").py).toBe("Shí yuè yī hào.");
    expect(spacedPinyin(lineOf("我 在 学校 ， 你 呢 ？"))).toBe("wǒ zài xué xiào, nǐ ne?");
  });
  it("shows the spoken form of two 3rd tones", () => {
    const said = (hanzi: string) => spokenForm(curriculum.words.find((w) => w.hanzi === hanzi)!);
    expect(said("水果")).toBe("shuíguǒ");
    expect(said("所以")).toBe("suóyǐ");
    expect(said("你好")).toBe("ní hǎo");
    expect(said("学校")).toBeNull();
    expect(wordOf(46).pinyin).toBe("bú kèqi");
    expect(["gui", "hao", "xue", "jiu", "lü"].map((s) => withTone(s, 4))).toEqual(["guì", "hào", "xuè", "jiù", "lǜ"]);
  });
  it("has one example for each word, which uses the word and nothing taught later", () => {
    const met = new Set<number>();
    let days = 0;
    let words = {};
    for (let ids = nextNewWords(words); ids.length > 0; ids = nextNewWords(words)) {
      days += 1;
      ids.forEach((id) => met.add(id));
      words = afterTaught({ ...EMPTY_HSK, words }, ids, DAY).words;
      for (const id of ids) {
        const line = exampleOf(id);
        expect(line.en.length).toBeGreaterThan(2);
        expect(line.zh, `${id}`).toContain(wordOf(id).hanzi);
        expect(line.ids.filter((one) => !met.has(one)).map((one) => wordOf(one).hanzi), `${id} ${line.zh}`).toEqual([]);
      }
    }
    expect(met.size).toBe(214);
    expect(days).toBe(27);
    expect(Object.keys(bank.examples)).toHaveLength(214);
  });
  it("gives every word a kind, two rivals and two wrong tones", () => {
    expect(Object.values(bank.kinds).flat().sort((a, b) => a - b)).toEqual([...every]);
    for (const word of curriculum.words) {
      const two = rivals(word.id, null, "x");
      expect(new Set([word.id, ...two].map((id) => wordOf(id).meaning)).size, word.hanzi).toBe(3);
      const tones = toneChoices(word.id, "x");
      expect(new Set(tones).size, word.hanzi).toBe(3);
      expect(tones[0]).toBe(word.pinyin);
    }
  });
  it("never offers a reply of the kind the question asks for as a wrong one", () => {
    for (const row of asked) {
      expect(row.vs, row.ask.zh).not.toContain(row.cat);
      for (const cat of row.vs) expect(bank.replies[cat], cat).toBeDefined();
      const right = row.answers.map((l) => l.zh);
      for (const cat of row.vs) for (const reply of bank.replies[cat]!) expect(right).not.toContain(read(reply).zh);
      expect(bank.why[row.cat], row.cat).toBeDefined();
    }
  });
  it("has one gap in each gap line and three different words for it", () => {
    for (const gap of gaps) {
      expect(gap.line.parts.filter((p) => p.zh === "_"), gap.row.zh).toHaveLength(1);
      expect(new Set([gap.row.a, ...gap.row.no]).size, gap.row.zh).toBe(3);
    }
  });
  it("gives the pictures of a group different keys for different sentences", () => {
    for (const group of new Set(shown.map((s) => s.group))) {
      const rows = shown.filter((s) => s.group === group);
      expect(new Set(rows.map((r) => r.pic)).size).toBe(rows.length);
      expect(rows.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("clips", () => {
  it("has a recording for every line, and no spare ones", () => {
    const want = hskClips().map((clip) => hskClipUrl(clip.text, "/").split("/").pop()!);
    expect(new Set(want).size).toBe(want.length);
    expect(readdirSync(new URL("../public/audio/hsk", import.meta.url)).sort()).toEqual([...want].sort());
  });
  it("covers every line a card can play", () => {
    const have = new Set(hskClips().map((clip) => clip.text));
    for (const pattern of curriculum.patterns) expect(have).toContain(patternSpeech(pattern).zh);
    for (const word of curriculum.words) for (const zh of [word.hanzi, exampleOf(word.id).zh]) expect(have).toContain(zh);
    for (const item of buildMock("clips")) if (["L1", "L2", "R2"].includes(item.tag) || (item.tag === "R1" && !item.id.startsWith("R1:pair"))) expect(have).toContain(item.line.zh);
  });
});

describe("the six item makers", () => {
  it("make valid three-option items with the right answer in every place", () => {
    for (const tag of TAGS) {
      const places = new Set<number>();
      const bases = new Set<string>();
      for (let i = 0; i < 300; i += 1) {
        const item = MAKERS[tag](null, `t${i}`)!;
        wellFormed(item);
        places.add(item.answer);
        bases.add(baseOf(item.id));
      }
      expect(places.size, tag).toBe(3);
      expect(bases.size, tag).toBeGreaterThan(20);
    }
  });
  it("are pure, and an item can be made again from its id", () => {
    for (const tag of TAGS) {
      expect(MAKERS[tag](null, "same")).toEqual(MAKERS[tag](null, "same"));
      const item = MAKERS[tag](null, "back")!;
      expect(baseOf(remake(item.id)!.id)).toBe(baseOf(item.id));
      expect(remake(item.id, "other")!.id).not.toBe(item.id);
    }
    expect(remake("nonsense")).toBeNull();
  });
  it("answer the question that was asked", () => {
    for (let i = 0; i < 200; i += 1) {
      const gap = MAKERS.R3(null, `a${i}`)!;
      expect(bank.gaps[Number(baseOf(gap.id).slice(4))]!.a).toBe(gap.options[gap.answer]);
      const l1 = MAKERS.L1(null, `a${i}`)!;
      expect(allLines().shown.find((row) => row.line.zh === l1.prompt)!.pic).toBe(l1.options[l1.answer]);
      const l2 = MAKERS.L2(null, `a${i}`)!;
      expect(allLines().asked.find((row) => row.ask.zh === l2.prompt)!.answers.map((l) => l.zh)).toContain(l2.options[l2.answer]);
    }
  });
  it("R4 tests who and when: two people, and 上午 against 下午", () => {
    const made = Array.from({ length: 400 }, (_, i) => MAKERS.R4(null, `r${i}`)!);
    const who = made.find((item) => item.star!.zh.startsWith("谁") && item.prompt.includes("忙"))!;
    expect(who.options.filter((o) => who.prompt.includes(o)).length).toBeGreaterThanOrEqual(2);
    const when = made.find((item) => item.prompt.includes("回家"))!;
    const right = when.options[when.answer]!;
    expect(right).toMatch(/^下午/);
    expect(when.options).toContain(right.replace("下午", "上午"));
  });
  it("keep to the words the learner has met", () => {
    const known = new Set(curriculum.words.filter((w) => w.id <= 57).map((w) => w.id));
    for (const tag of TAGS) {
      const items = makeMany(tag, 5, known, "met");
      expect(items.length, tag).toBeGreaterThanOrEqual(4);
      for (const item of items) for (const line of [item.line, ...(item.star ? [item.star] : []), ...(item.optionLines ?? [])]) expect(fits(known, line), `${item.id} ${line.zh}`).toBe(true);
    }
  });
});

describe("1 / 3 / 7 / 21 reviews", () => {
  const at = (state: WordState, right: boolean, day: string) => grade(state, right, day);
  it("waits 1, 3, 7, then 21 days, and is known after two passes a week apart", () => {
    let word = introduce(DAY);
    expect(word).toMatchObject({ due: addShanghaiDays(DAY, 1), status: "new" });
    let day = word.due;
    const waits: number[] = [];
    const states: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      word = at(word, true, day);
      waits.push((Date.parse(word.due) - Date.parse(day)) / 86_400_000);
      states.push(word.status);
      day = word.due;
    }
    expect([LADDER[0], ...waits]).toEqual([1, 3, 7, 21, 21]);
    expect(states).toEqual(["learning", "learning", "known", "known"]);
  });
  it("brings a miss back tomorrow from the start, and drops known", () => {
    let word = introduce(DAY);
    for (const day of [1, 4, 11]) word = at(word, true, addShanghaiDays(DAY, day));
    expect(word.status).toBe("known");
    const day = addShanghaiDays(DAY, 32);
    word = at(word, false, day);
    expect(word).toMatchObject({ step: 0, status: "learning", since: null, due: addShanghaiDays(day, 1), misses: 1 });
    // Right on the re-drill the same day does not hide the miss.
    expect(at(word, true, day)).toEqual(word);
  });
  it("does not count early or repeated answers", () => {
    const word = introduce(DAY);
    expect(at(word, true, DAY)).toEqual(word);
    const once = at(word, true, word.due);
    expect(at(once, true, word.due)).toEqual(once);
    expect(pullForward(once, word.due).due).toBe(addShanghaiDays(word.due, 1));
    expect(pullForward(once, word.due).step).toBe(once.step);
  });
  it("moves the archive's dates to the learner's first day", () => {
    const words = rebase(DAY);
    expect(Object.keys(words)).toHaveLength(214);
    expect(recallWords(words, addShanghaiDays(DAY, 99), 300, "x")).toHaveLength(213);
    expect(words[1]!.due).toBe(DAY);
    expect(words[34]!.due).toBe(addShanghaiDays(DAY, 1));
    expect(Object.values(words).every((w) => w.status === "new" && w.due >= DAY)).toBe(true);
  });
  it("leaves the Office words deck on 1, 2, 4, 7", () => {
    expect([0, 1, 2, 3].map((box) => reviewGap(box).days)).toEqual([1, 2, 4, 7]);
  });
});

/** A learner who does a lesson each day. `right` decides each answer. */
function walk(days: number, right: (n: number) => boolean, each?: (plan: SessionPlan, state: HskState, day: string) => void): HskState {
  let state = begin(EMPTY_HSK, "lessons", DAY);
  let n = 0;
  for (let i = 0; i < days; i += 1) {
    const day = addShanghaiDays(DAY, i);
    const plan = buildSession(state, day);
    each?.(plan, state, day);
    for (const item of plan.recall) state = afterRecall(state, item.wordId, right(n++), "R1", item.id, day);
    state = afterTaught(state, plan.newIds, day);
    for (const item of [...plan.listening, ...plan.reading]) state = afterItem(state, item, right(n++), day);
    state = afterSession(state, { plan, step: 4, at: 0, right: 0, answered: 0 }, day);
  }
  return state;
}

describe("the 15-minute session", () => {
  it("keeps its shape from the first day to the last band, and never teaches a word twice", () => {
    const taught: number[] = [];
    walk(32, () => true, (plan, state, day) => {
      const known = new Set([...Object.keys(state.words).map(Number), ...plan.newIds]);
      const where = `${day} ${plan.bandId}`;
      expect(plan.recall.length, where).toBe(day === DAY ? 0 : 5);
      expect(plan.newIds.filter((id) => wordOf(id).status !== "R-only").length, where).toBeLessThanOrEqual(8);
      expect(new Set(plan.newIds.map((id) => wordOf(id).bandId)).size, where).toBeLessThanOrEqual(1);
      expect(plan.newIds.filter((id) => state.words[id]), where).toEqual([]);
      expect(plan.listening.map((i) => i.tag), where).toEqual(["L1", "L2", "L2"]);
      expect(plan.reading.map((i) => i.tag), where).toEqual(["R1", "R2", "R3", "R4"]);
      expect(new Set([...plan.listening, ...plan.reading].map((i) => i.prompt)).size, where).toBe(7);
      for (const item of [...plan.listening, ...plan.reading]) {
        wellFormed(item);
        expect(item.sourceWordIds.filter((id) => !known.has(id)).map((id) => wordOf(id).hanzi), `${where} ${item.id}`).toEqual([]);
      }
      expect(plan.flashcards, where).toHaveLength(3);
      expect(read(plan.say).ids.every((id) => known.has(id)), where).toBe(true);
      if (day > addShanghaiDays(DAY, 2)) expect(plan.patternIds.length, where).toBeGreaterThanOrEqual(2);
      taught.push(...plan.newIds);
    });
    expect(taught).toHaveLength(214);
    expect(new Set(taught).size).toBe(214);
    expect(walk(27, () => true, (plan, _, day) => day === DAY && expect(plan.newIds.map((id) => wordOf(id).hanzi)).toEqual(["星期", "今天", "明天", "昨天", "几", "星期一", "星期二", "星期三"])).days).toHaveLength(27);
  });
  it("turns into review days when the words run out, and for someone who studied them before", () => {
    const state = begin(EMPTY_HSK, "review", DAY);
    expect(currentBand(state.words)).toBeNull();
    const plan = buildSession(state, DAY);
    expect(plan.newIds).toEqual([]);
    expect(plan.patternIds).toHaveLength(2);
    expect(plan.recall).toHaveLength(5);
    expect(new Set(recallWords(state.words, addShanghaiDays(DAY, 40), 5, "s").map((id) => wordOf(id).bandId)).size).toBe(5);
    expect(state.mocks).toEqual([]);
  });
  it("tags every miss and gives the next session a repair drill for the worst tag", () => {
    let state = walk(6, () => true);
    const day = addShanghaiDays(DAY, 6);
    const misses = makeMany("R4", 3, new Set(Object.keys(state.words).map(Number)), "miss");
    for (const item of misses) state = afterItem(state, item, false, day);
    expect(state.log.map((miss) => miss.tag)).toEqual(["R4", "R4", "R4"]);
    for (const id of misses.flatMap((item) => item.focusIds)) if (state.words[id]) expect(state.words[id]!.due <= addShanghaiDays(day, 1)).toBe(true);
    const plan = buildSession(state, addShanghaiDays(day, 1));
    expect(plan.repair?.tag).toBe("R4");
    expect(plan.reading.filter((item) => item.tag === "R4").length).toBeGreaterThan(2);
    expect(plan.repair!.ids.map(baseOf)).toContain(baseOf(misses.at(-1)!.id));
    const log = (tag: Miss["tag"], ago: number): Miss => ({ day: addShanghaiDays(day, -ago), tag, item: "x", from: "lesson" });
    expect(dominantTag([log("L2", 30), log("L2", 30), log("L2", 30)], day)).toBeNull();
    expect(dominantTag([log("L2", 1), log("R3", 1), log("R3", 0), log("L2", 0)], day)).toBe("L2");
  });
  it("puts a missed recall word into tomorrow's recall", () => {
    let state = walk(5, () => true);
    const day = addShanghaiDays(DAY, 5);
    const missed = recallWords(state.words, day, 5, day)[0]!;
    state = afterRecall(state, missed, false, "R1", "x", day);
    expect(state.log.at(-1)).toMatchObject({ tag: "R1", from: "recall" });
    const next = addShanghaiDays(day, 1);
    expect(state.words[missed]!.due).toBe(next);
    expect(Object.keys(state.words).map(Number).filter((id) => state.words[id]!.due <= next)).toContain(missed);
  });
  it("accepts either order of time and person when a sentence is put together", () => {
    const busy = read("我 今天 很 忙 。");
    expect(builtRight(busy, ["今天", "我", "很", "忙"])).toBe(true);
    expect(builtRight(busy, ["我", "很", "忙", "今天"])).toBe(false);
    expect(builtRight(busy, ["我", "今天", "是", "忙"])).toBe(false);
    expect(builtRight(read("我 和 妹妹 都 在 家 。"), ["妹妹", "和", "我", "都", "在", "家"])).toBe(true);
    const item = makeRecall(178, "build", every, "s");
    expect(item.tiles!.length).toBe(item.line!.parts.filter((p) => p.py).length + 1);
  });
});

describe("pictures", () => {
  it("draws and describes every key, and never shows two that look the same", () => {
    const keys = new Set(bank.pictures.flatMap((group) => group.lines.map((line) => line.pic)));
    for (let i = 0; i < 300; i += 1) for (const tag of ["L1", "R1"] as const) MAKERS[tag](null, `p${i}`)!.options.forEach((key) => keys.add(key));
    for (const key of keys) {
      const html = renderToStaticMarkup(Picture({ of: key }));
      expect(html.length, key).toBeGreaterThan(300);
      expect(html, key).not.toContain("undefined");
      expect(describePicture(key), key).not.toMatch(/undefined|a picture$/);
    }
    for (let i = 0; i < 100; i += 1) {
      const { options } = MAKERS.L1(null, `d${i}`)!;
      expect(new Set(options.map(describePicture)).size, options.join()).toBe(3);
    }
  });
});

describe("the coach in chat", () => {
  const text = (date: string, key = false, more = {}) => coachText({ date, key, repeat: [], repair: null, mock: null, ...more });
  it("goes on from lesson 39, on weekdays only", () => {
    expect(["2026-12-28", "2026-12-29", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"].map(lessonOn)).toEqual([39, 40, 43, 43, 43, 44]);
  });
  it("starts with the fourteen bands the resets never reached, and comes round to all of them", () => {
    expect(bandFor(40).id).toBe("band-111-118");
    expect(bandFor(53).id).toBe("band-001-017");
    expect(bandFor(54).id).toBe("band-207-214");
    expect(new Set(Array.from({ length: 26 }, (_, i) => bandFor(40 + i).id)).size).toBe(26);
  });
  it("makes a whole lesson for every band", () => {
    for (let i = 0; i < 26; i += 1) {
      // One day in each of 26 lessons.
      const day = addShanghaiDays("2026-12-29", i + 2 * Math.floor((i + 1) / 5));
      const lesson = coachLesson(day);
      expect(lesson.lesson).toBe(40 + i);
      const band = new Set(lesson.band.wordIds);
      expect(lesson.recall, day).toHaveLength(5);
      expect(lesson.recall.every((item) => band.has(item.wordId)), day).toBe(true);
      expect(lesson.patterns, day).toHaveLength(2);
      expect([...lesson.listening, ...lesson.reading].map((item) => item.tag), day).toEqual(["L1", "L2", "L2", "R1", "R2", "R3", "R4"]);
      [...lesson.listening, ...lesson.reading].forEach(wellFormed);
      expect(text(day)).not.toMatch(/undefined|[{}]/);
    }
  });
  it("is the same lesson however often it is asked for", () => {
    expect(text("2026-12-29")).toBe(text("2026-12-29"));
  });
  it("shows no answers and no characters of a listening line before the key", () => {
    const { listening } = coachLesson("2026-12-29");
    for (const item of listening) {
      expect(text("2026-12-29")).not.toContain(item.prompt);
      expect(text("2026-12-29", true)).toContain(item.prompt.replace("？", ""));
    }
    expect(text("2026-12-29")).not.toContain("why:");
  });
  it("brings missed words back first, and adds a repair drill", () => {
    const lesson = coachLesson("2026-12-30", [87, 13, 114], "R4");
    expect(lesson.recall.slice(0, 2).map((item) => item.wordId)).toEqual([87, 114]);
    expect(lesson.extra.map((item) => item.tag)).toEqual(["R4", "R4", "R4"]);
    expect(coachLesson("2026-12-30", [], "nonsense").extra).toEqual([]);
  });
  it("can print a mock test and its key", () => {
    expect(text(DAY, false, { mock: "1" }).match(/^\d+\. \[/gm)).toHaveLength(40);
    expect(text(DAY, true, { mock: "1" })).toContain("ANSWERS");
  });
});

describe("the mock test", () => {
  it("is 40 different questions in the paper's order", () => {
    for (const seed of ["a", "b", "c", "d", "e"]) {
      const items = buildMock(seed);
      expect(TAGS.map((tag) => items.filter((i) => i.tag === tag).length)).toEqual([10, 10, 5, 5, 5, 5]);
      expect(items.slice(0, 20).every((i) => i.tag[0] === "L")).toBe(true);
      expect(new Set(items.map((i) => i.prompt)).size).toBe(40);
      expect(new Set(items.slice(10, 20).map((i) => i.explanation)).size).toBe(10);
      items.forEach(wellFormed);
      expect(buildMock(seed)).toEqual(items);
    }
  });
  it("scores five points each and passes at exactly 120", () => {
    const items = buildMock("score");
    const answers = (right: number) => items.map((item, i) => (i < right ? item.answer : (item.answer + 1) % 3));
    expect(scoreMock(items, answers(40), DAY, "s")).toMatchObject({ score: 200, listening: 100, reading: 100, passed: true, dominantTag: null });
    expect(scoreMock(items, answers(24), DAY, "s")).toMatchObject({ score: 120, listening: 100, reading: 20, passed: true });
    expect(scoreMock(items, answers(23), DAY, "s")).toMatchObject({ score: 115, passed: false });
    expect(scoreMock(items, items.map(() => null), DAY, "s")).toMatchObject({ score: 0, dominantTag: "L2" });
    expect(scoreMock(items, items.map((item) => (item.tag === "R3" ? null : item.answer)), DAY, "s")).toMatchObject({ score: 175, dominantTag: "R3", tags: { R3: { right: 0, of: 5 } } });
  });
  it("queues wrong answers when the paper is handed in", () => {
    let state = startMock(begin(EMPTY_HSK, "review", DAY), "queue", 0);
    const items = buildMock("queue");
    state = { ...state, mock: { ...state.mock!, answers: items.map((item, i) => (i === 25 ? null : item.answer)) } };
    state = afterMock(state, DAY);
    expect(state.mock).toBeNull();
    // The report and the error log name the same part.
    const blank = afterMock(startMock(EMPTY_HSK, "queue", 0), DAY);
    expect(dominantTag(blank.log, DAY)).toBe(blank.mocks[0]!.dominantTag);
    expect(state.mocks).toMatchObject([{ score: 195 }]);
    expect(state.log).toMatchObject([{ tag: items[25]!.tag, from: "mock", item: items[25]!.id }]);
    for (const id of items[25]!.focusIds) expect(state.words[id]!.due <= addShanghaiDays(DAY, 1)).toBe(true);
  });
});

describe("where the course is found", () => {
  const learn = (lang: "en" | "zh") => renderToStaticMarkup(createElement(LearnPanel, { lang, index: 0, plus: false, onLang: () => undefined }));
  it("is a card on Learn, only for people learning Chinese", () => {
    expect(learn("zh")).toContain('id="open-hsk-course"');
    expect(learn("en")).not.toContain("open-hsk-course");
  });
});

describe("a finished lesson and the day streak", () => {
  it("counts the day without claiming that anything was said", () => {
    const map = new Map<string, string>();
    const storage = { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => void map.set(key, value) };
    const at = (day: number) => new Date(Date.parse(`${DAY}T04:00:00Z`) + day * 86_400_000);
    expect(recordLessonDay(storage, at(0))).toMatchObject({ dayJustCompleted: true, view: { current: 1, completed: 0, todayClears: 0, dayComplete: true } });
    expect(recordLessonDay(storage, at(0)).recorded).toBe(false);
    expect(recordLessonDay(storage, at(1)).view).toMatchObject({ current: 2, completed: 0 });
    expect(recordClearMatch(storage, at(1)).view).toMatchObject({ current: 2, completed: 1, todayClears: 1 });
    expect(recordLessonDay(storage, at(4)).view).toMatchObject({ current: 1, best: 2, completed: 1 });
  });
});

describe("what is stored", () => {
  it("survives a reload, and a broken or half-written record starts clean", () => {
    const state = walk(3, (n) => n % 4 !== 0);
    expect(parseHsk(JSON.stringify(state))).toEqual(state);
    expect(parseHsk("{")).toEqual(EMPTY_HSK);
    expect(parseHsk(null)).toEqual(EMPTY_HSK);
    expect(parseHsk(JSON.stringify({ words: { 1: { due: "soon" }, 999: { due: DAY }, 2: { due: DAY, step: 99, status: "R-only" } }, mock: 3, open: {} }))).toMatchObject({ words: { 2: { due: DAY, step: 3, status: "new" } }, mock: null, open: null });
  });
  it("counts finished days in a row", () => {
    const days = [-3, -1, 0].map((n) => ({ day: addShanghaiDays(DAY, n) }));
    expect(lessonChain(days, DAY)).toBe(2);
    expect(lessonChain(days, addShanghaiDays(DAY, 1))).toBe(2);
    expect(lessonChain(days, addShanghaiDays(DAY, 2))).toBe(0);
  });
  it("gives every listening line something to hear", () => {
    for (const { line } of spokenLines()) expect(charsOf(line.zh).length).toBeGreaterThan(0);
  });
});
