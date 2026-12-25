import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COACH_SAY, coachClipUrl, courses, scenes, spokenText } from "../src/coach/content";
import { STEPS, dueLines, parseMemory, remember, type Memory } from "../src/coach/memory";
import { WARMUP_LINES, sceneRun, warmupLines } from "../src/coach/plan";
import { parseCoach } from "../src/coach/store";
import { tipsFor } from "../src/coach/tips";
import { modelWaitNote } from "../src/coach/useVoiceTurn";
import { charsOf, wordsOf } from "../src/practice/score";
import { pinyinPieces } from "../src/practice/pinyin";
import { packLines } from "../src/puzzles/lines";
import { earnedSeals, SEALS } from "../src/ui/seals";
import { parseState } from "../src/puzzles/store";

const clip = (lang: "en" | "zh", text: string) => `public${coachClipUrl(lang, text, "/")}`;
const noon = (day: string) => new Date(`${day}T04:00:00Z`);

describe("coach content", () => {
  it("has a recording for every line, reply and greeting", () => {
    for (const scene of scenes) for (const turn of scene.turns) expect(existsSync(clip(scene.lang, spokenText(scene.lang, turn))), `${scene.id}: ${turn.en}`).toBe(true);
    for (const course of courses) for (const line of course.lines) expect(existsSync(clip(course.lang, spokenText(course.lang, line))), `${course.id}: ${line.en}`).toBe(true);
    for (const lang of ["en", "zh"] as const) for (const text of Object.values(COACH_SAY[lang])) expect(existsSync(clip(lang, text)), text).toBe(true);
  });

  it("gives each language 10 role-plays (5 free) and 5 courses, with turns that alternate", () => {
    for (const lang of ["en", "zh"] as const) {
      const mine = scenes.filter((s) => s.lang === lang);
      expect(mine).toHaveLength(10);
      expect(mine.filter((s) => !s.plus)).toHaveLength(5);
      expect(courses.filter((c) => c.lang === lang)).toHaveLength(5);
    }
    for (const scene of scenes) scene.turns.forEach((turn, i) => expect(turn.who, scene.id).toBe(i % 2 === 0 ? "them" : "you"));
  });

  it("has one pinyin syllable for each Chinese character", () => {
    const lines = [...scenes.filter((s) => s.lang === "zh").flatMap((s) => s.turns), ...courses.filter((c) => c.lang === "zh").flatMap((c) => c.lines)];
    for (const line of lines) {
      const sounds = pinyinPieces(line.py ?? "").reduce((n, piece) => n + piece.marks, 0);
      expect(sounds, line.zh).toBe(charsOf(line.zh).length);
    }
  });
});

describe("line memory", () => {
  it("waits longer after each clear day and comes back today after a miss", () => {
    let memory: Memory = {};
    let day = "2026-12-01";
    for (const step of STEPS) {
      memory = remember(memory, "zh-3", "clear", noon(day));
      const next = memory["zh-3"]!.due;
      expect((Date.parse(next) - Date.parse(day)) / 86_400_000).toBe(step);
      day = next;
    }
    memory = remember(memory, "zh-3", "miss", noon(day));
    expect(memory["zh-3"]).toEqual({ step: 0, due: day, misses: 1 });
  });

  it("does not count repeats on one day, or a line the microphone got wrong", () => {
    const once = remember({}, "en-1", "clear", noon("2026-12-01"));
    expect(remember(once, "en-1", "clear", noon("2026-12-01"))).toEqual(once);
    expect(remember(once, "en-1", "recognition_fail", noon("2026-12-05"))).toEqual(once);
  });

  it("asks for the weakest line first, and drops damaged rows", () => {
    const memory = parseMemory(JSON.stringify({
      "zh-1": { step: 2, due: "2026-12-01", misses: 0 }, "zh-2": { step: 0, due: "2026-12-02", misses: 3 }, "zh-9": { step: 0, due: "2026-12-30", misses: 0 },
      "en-4": { step: 0, due: "2026-12-01", misses: 0 }, junk: { due: "2026-12-01" }, "zh-7": { due: "soon" }, "zh-8": null,
    }));
    expect(dueLines(memory, "zh", "2026-12-02")).toEqual([2, 1]);
    for (const raw of [null, "", "{", "null", "[]", "7"]) expect(parseMemory(raw)).toEqual({});
  });
});

describe("warm-up plan", () => {
  it("is five different lines, the same all day, led by what is due", () => {
    for (const lang of ["en", "zh"] as const) {
      const first = packLines(lang)[0]!;
      const memory: Memory = { [`${lang}-20`]: { step: 0, due: "2026-12-01", misses: 2 } };
      const plan = warmupLines(lang, memory, "2026-12-22", first.set);
      expect(plan).toEqual(warmupLines(lang, memory, "2026-12-22", first.set));
      expect(new Set(plan.map((row) => row.line.id)).size).toBe(WARMUP_LINES);
      expect(plan[0]).toMatchObject({ why: "again", line: { index: 20 } });
      expect(plan[1]!.line.set).toBe(first.set);
    }
  });

  it("still finds five lines when everything has been learned", () => {
    const memory: Memory = Object.fromEntries(packLines("en").map((line) => [line.id, { step: 5, due: "2027-02-01", misses: 0 }]));
    expect(warmupLines("en", memory, "2026-12-22", "none")).toHaveLength(WARMUP_LINES);
  });
});

describe("tips", () => {
  it("names the missed words, two at most, and says nothing without a result", () => {
    const text = "The truck left this morning.";
    expect(tipsFor("en", { text }, null)).toEqual([]);
    expect(tipsFor("en", { text }, wordsOf(text).map(() => true))).toEqual([]);
    const tips = tipsFor("en", { text }, wordsOf(text).map(() => false));
    expect(tips.map((t) => t.word)).toEqual(["morning", "truck"]);
    const day = "It should arrive on Thursday.";
    expect(tipsFor("en", { text: day }, wordsOf(day).map(() => false))[0]!.word).toBe("Thursday");
  });

  it("gives the tone of a missed Chinese syllable", () => {
    const tips = tipsFor("zh", { text: "您贵姓？", py: "Nín guì xìng?" }, [true, false, true]);
    expect(tips).toHaveLength(1);
    expect(tips[0]!.word).toBe("贵 guì");
    expect(tips[0]!.en).toContain("Fourth tone");
  });

  it("finds a tip for every word in every line without breaking", () => {
    for (const scene of scenes) for (const turn of scene.turns) {
      const text = spokenText(scene.lang, turn);
      const marks = (scene.lang === "en" ? wordsOf(text) : charsOf(text)).map(() => false);
      for (const tip of tipsFor(scene.lang, { text, py: turn.py }, marks, 99)) expect(tip.en && tip.zh && tip.word, text).toBeTruthy();
    }
  });
});

describe("first voice-model download", () => {
  it("is explained while the learner waits, with progress when it is known", () => {
    expect(modelWaitNote("thinking", { phase: "loading", pct: 42.4 })).toContain("42%");
    expect(modelWaitNote("thinking", { phase: "loading", pct: null })).not.toContain("%");
    expect(modelWaitNote("thinking", { phase: "ready", pct: 100 })).toBe("");
    expect(modelWaitNote("idle", { phase: "loading", pct: 10 })).toBe("");
  });
});

describe("seal album", () => {
  const none = { streak: { completed: 0, best: 0, practiceDays: [] }, puzzles: parseState(null), coach: parseCoach(null) };
  it("starts empty and gives a seal only for the thing itself", () => {
    expect(earnedSeals(none)).toEqual([]);
    expect(earnedSeals({ ...none, coach: parseCoach('{"done":{"scene:zh-tea":3}}') })).toEqual(["stage"]);
    expect(earnedSeals({ ...none, coach: parseCoach('{"done":{"course:zh-c-hospital":3}}') })).toEqual([]);
    expect(earnedSeals({ ...none, coach: parseCoach('{"done":{"course:zh-c-hospital":10}}') })).toEqual(["course"]);
  });
  it("can all be earned", () => {
    const days = Array.from({ length: 7 }, (_, i) => `2026-12-0${i + 1}`);
    const record = { rating: 1500, best: 1500, played: 90, solved: 80, chain: 0, bestChain: 12, runBest: 25, day: null, ratedToday: 0, runsToday: 0, dailyDays: days, recent: [] };
    const all = earnedSeals({
      streak: { completed: 120, best: 9, practiceDays: days },
      puzzles: parseState(JSON.stringify({ en: record, zh: record })),
      coach: { done: Object.fromEntries([...sceneIds(), ...courses.map((c) => [`course:${c.id}`, 10] as const)]), warmups: days },
    });
    expect(all).toEqual(SEALS.map((seal) => seal.id));
  });
  it("ignores a damaged save", () => {
    for (const raw of [null, "", "{", "null", "[]", '{"done":5,"warmups":"x"}', '{"done":{"a":"b"},"warmups":[1]}']) expect(parseCoach(raw)).toEqual({ done: {}, warmups: [] });
  });
});

function sceneIds() {
  return scenes.map((scene) => [sceneRun(scene).id, 4] as const);
}
