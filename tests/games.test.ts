import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bankFor, fitsTopic, topics } from "../src/games/bank";
import { FAMILY_COUNT, FAMILY_SIZE, checkFamily, familiesPuzzle, familiesResult } from "../src/games/families";
import { INK_MAX, INK_MIN, INK_TRIES, inkPool, inkResult, inkWord, isPinyin, isWord, keyMarks, markGuess, plainPinyin } from "../src/games/ink";
import { LESSON_LINES, lessonLines, lessonSeed } from "../src/games/lesson";
import { PAIRS_ON_BOARD, pairBoards } from "../src/games/pairs";
import { FREE_GAMES_PER_DAY, afterExtra, afterGame, dailyMark, extraLeft, gameChain, gameStore } from "../src/games/store";
import { compare } from "../src/games/types";
import type { Lang } from "../src/practice/types";
import { hashText } from "../src/puzzles/random";

const LANGS: readonly Lang[] = ["en", "zh"];
const days = Array.from({ length: 200 }, (_, i) => `day:${i}`);

describe("word bank", () => {
  it("has a clip for every word a game can say", () => {
    for (const lang of LANGS) {
      expect(bankFor(lang).length).toBeGreaterThan(330);
      for (const word of bankFor(lang)) expect(existsSync(`public/audio/coach/${lang}/${hashText(word.text).toString(16).padStart(8, "0")}.mp3`), word.text).toBe(true);
    }
  });
  it("has pinyin for every Chinese word", () => {
    for (const word of bankFor("zh")) expect(isPinyin(plainPinyin(word.py!).replace(/ü/g, "v").replace(/([nl])v/g, "$1u")), `${word.text} ${word.py}`).toBe(true);
  });
});

describe("Four families", () => {
  it("has one answer: no tile fits a second family", () => {
    for (const lang of LANGS) {
      for (const seed of days) {
        const { families, tiles } = familiesPuzzle(lang, seed);
        expect(families).toHaveLength(FAMILY_COUNT);
        expect(new Set(tiles.map((tile) => tile.text)).size, seed).toBe(FAMILY_COUNT * FAMILY_SIZE);
        for (const family of families) for (const word of family.words) expect(families.filter((f) => fitsTopic(f.topic, lang, word.text)).map((f) => f.topic.id), `${seed} ${word.text}`).toEqual([family.topic.id]);
      }
    }
  });
  it("gives both players the same tiles, and knows when three are right", () => {
    const puzzle = familiesPuzzle("zh", "x");
    expect(familiesPuzzle("zh", "x")).toEqual(puzzle);
    const [a, b] = puzzle.families.map((family) => family.words.map((word) => word.text)) as [string[], string[]];
    expect(checkFamily(puzzle, a).found).toBe(puzzle.families[0]);
    expect(checkFamily(puzzle, [...a.slice(0, 3), b[0]!])).toEqual({ found: null, close: true });
    expect(checkFamily(puzzle, [...a.slice(0, 2), ...b.slice(0, 2)])).toEqual({ found: null, close: false });
    expect(familiesResult(4, 1, 0).points).toBe(11);
    expect(familiesResult(2, 4, 0).points).toBe(4);
  });
});

describe("Ink word", () => {
  it("hides words of four to six letters that the game accepts", async () => {
    for (const lang of LANGS) {
      expect(inkPool(lang).length).toBeGreaterThan(100);
      for (const { letters } of inkPool(lang)) {
        expect(letters.length).toBeGreaterThanOrEqual(INK_MIN);
        expect(letters.length).toBeLessThanOrEqual(INK_MAX);
        expect(await isWord(lang, letters), letters).toBe(true);
      }
    }
    expect(inkWord("zh", "a")).toEqual(inkWord("zh", "a"));
  });
  it("marks a letter only as often as it is there", () => {
    expect(markGuess("allee", "apple")).toEqual(["here", "else", "none", "none", "here"]);
    expect(markGuess("nihao", "nihao")).toEqual(Array(5).fill("here"));
    expect(keyMarks(["eagle", "apple"], "apple")).toMatchObject({ a: "here", p: "here", g: "none", e: "here" });
  });
  it("takes any pinyin and no nonsense", async () => {
    for (const yes of ["nihao", "xiexie", "shui", "xian", "zhuang"]) expect(isPinyin(yes), yes).toBe(true);
    for (const no of ["zzzz", "hello", "nih", "taoz"]) expect(isPinyin(no), no).toBe(false);
    expect(await isWord("en", "train")).toBe(true);
    expect(await isWord("en", "zzzzz")).toBe(false);
  });
  it("gives more for fewer tries", () => {
    expect([inkResult(true, 1, 0).points, inkResult(true, INK_TRIES, 0).points, inkResult(false, INK_TRIES, 0).points]).toEqual([7, 1, 0]);
  });
});

describe("Quick pairs", () => {
  it("never shows two words with one meaning on a board", () => {
    for (const lang of LANGS) {
      for (const seed of days.slice(0, 60)) {
        for (const board of pairBoards(lang, seed)) {
          expect(board.words).toHaveLength(PAIRS_ON_BOARD);
          expect(new Set(board.words.map((w) => w.meaning.toLowerCase())).size).toBe(PAIRS_ON_BOARD);
          expect(board.meanings.map((m) => m.id).sort()).toEqual(board.words.map((w) => w.text).sort());
        }
      }
    }
  });
});

describe("Speak-off", () => {
  it("gives both players the same five lines of the lesson", () => {
    const seed = lessonSeed("Family dinner", "k3");
    const lines = lessonLines("zh", seed);
    expect(lines).toHaveLength(LESSON_LINES);
    expect(new Set(lines.map((line) => line.text)).size).toBe(LESSON_LINES);
    expect(lessonLines("zh", seed)).toEqual(lines);
  });
});

describe("the day's games", () => {
  it("counts a daily game once, and a chain over days", () => {
    let state = gameStore.read();
    state = afterGame(state, "zh", "ink", { points: 5, ms: 9000 }, "2026-12-24");
    state = afterGame(state, "zh", "ink", { points: 7, ms: 9000 }, "2026-12-24");
    expect(dailyMark(state.zh, "ink", "2026-12-24")?.points).toBe(5);
    expect(gameChain(state.zh, "ink", "2026-12-24")).toBe(1);
    state = afterGame(state, "zh", "ink", { points: 3, ms: 9000 }, "2026-12-25");
    expect(gameChain(state.zh, "ink", "2026-12-25")).toBe(2);
    expect(gameChain(state.zh, "ink", "2026-12-27")).toBe(0);
    expect(gameChain(state.en, "ink", "2026-12-25")).toBe(0);
  });
  it("has free extra games each day, and no limit with Plus", () => {
    let state = gameStore.read();
    expect(extraLeft(state, "2026-12-24", false)).toBe(FREE_GAMES_PER_DAY);
    for (let i = 0; i < FREE_GAMES_PER_DAY; i++) state = afterExtra(state, "2026-12-24");
    expect(extraLeft(state, "2026-12-24", false)).toBe(0);
    expect(extraLeft(state, "2026-12-24", true)).toBeGreaterThan(1000);
    expect(extraLeft(state, "2026-12-25", false)).toBe(FREE_GAMES_PER_DAY);
  });
  it("breaks a tie by whole seconds", () => {
    expect(compare({ points: 5, ms: 9000 }, { points: 4, ms: 1 })).toBe("win");
    expect(compare({ points: 5, ms: 9000 }, { points: 5, ms: 8000 })).toBe("lose");
    expect(compare({ points: 5, ms: 9000 }, { points: 5, ms: 9100 })).toBe("draw");
  });
});

it("a topic never lists its own word as one that would also fit", () => {
  for (const topic of topics) for (const other of topic.also ?? []) expect(topic.words.flat(), topic.id).not.toContain(other);
  expect(readFileSync("src/data/word-topics.json", "utf8")).not.toContain("  \"also\": []");
});
