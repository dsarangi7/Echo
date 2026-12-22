import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { courses, coachClipUrl, scenes, spokenText } from "../src/coach/content";
import { packs } from "../src/practice/packs";
import { syllableTone } from "../src/practice/pinyin";
import { addShanghaiDays } from "../src/practice/shanghai";
import type { Lang } from "../src/practice/types";
import { dailyFor } from "../src/puzzles/daily";
import { packLines } from "../src/puzzles/lines";
import { DECOY_TILES, MAX_TILES, MIN_TILES, alike, kindsFor, makePuzzle, nextPuzzle, orderIsRight, tilePinyin, twins, withoutTone, wordTiles, type Puzzle } from "../src/puzzles/puzzles";
import { seeded } from "../src/puzzles/random";
import {
  FREE_RATED_PER_DAY,
  FREE_RUNS_PER_DAY,
  MIN_RATING,
  RANKS,
  START_RATING,
  afterDaily,
  afterRated,
  afterRunStart,
  dailyChain,
  emptyRecord,
  nextRank,
  parseState,
  rankFor,
  ratedLeft,
  ratingChange,
  runsLeft,
} from "../src/puzzles/store";

const LANGS: Lang[] = ["en", "zh"];
const file = (url: string) => `public/${url.replace(/^\/(?:Echo\/)?/, "")}`;
const many = (lang: Lang, plus: boolean, count = 400): Puzzle[] =>
  kindsFor(lang).flatMap((kind) => Array.from({ length: count }, (_, i) => makePuzzle(kind, lang, seeded(`${kind}${lang}${plus}${i}`), { plus })));

describe("puzzles are fair", () => {
  for (const lang of LANGS) {
    for (const plus of [false, true]) {
      it(`${lang} ${plus ? "Plus" : "free"}: one right answer, no doubles, a real recording`, () => {
        for (const puzzle of many(lang, plus)) {
          expect(puzzle.lang).toBe(lang);
          expect(existsSync(file(puzzle.clip)), `${puzzle.id} ${puzzle.clip}`).toBe(true);
          expect(puzzle.answer.meaning).not.toBe("");
          if (puzzle.kind === "order") {
            expect(puzzle.tiles.length).toBeGreaterThanOrEqual(MIN_TILES);
            expect(puzzle.solution.length).toBeLessThanOrEqual(MAX_TILES);
            expect([0, DECOY_TILES]).toContain(puzzle.tiles.length - puzzle.solution.length);
            expect(new Set(puzzle.tiles.map((t) => t.id)).size).toBe(puzzle.tiles.length);
            expect(orderIsRight(puzzle, puzzle.solution)).toBe(true);
            expect(puzzle.tiles.map((t) => t.id)).not.toEqual(puzzle.solution);
          } else if (puzzle.kind === "tone") {
            const asked = puzzle.syllables[puzzle.ask]!;
            expect(syllableTone(asked.text)).toBe(puzzle.correct);
            expect(syllableTone(withoutTone(asked.text))).toBe(0);
          } else {
            const ids = puzzle.choices.map((c) => c.id);
            expect(ids.filter((id) => id === puzzle.correct)).toHaveLength(1);
            expect(new Set(ids).size).toBe(ids.length);
            const shown = puzzle.choices.map((c) => `${c.text}|${c.sub ?? ""}`.toLowerCase());
            expect(new Set(shown).size, `${puzzle.id}: ${shown.join(" / ")}`).toBe(shown.length);
            expect(ids).toHaveLength(puzzle.kind === "twin" ? 2 : puzzle.kind === "reply" ? 3 : 4);
          }
        }
      });
    }
  }

  it("free puzzles never use a Plus line", () => {
    const locked = new Set([
      ...courses.flatMap((c) => c.lines.map((l) => spokenText(c.lang, l))),
      ...scenes.filter((s) => s.plus).flatMap((s) => s.turns.map((t) => spokenText(s.lang, t))),
    ]);
    for (const lang of LANGS) {
      const open = new Set([...packLines(lang).map((l) => l.text), ...scenes.filter((s) => !s.plus).flatMap((s) => s.turns.map((t) => spokenText(s.lang, t)))]);
      for (const puzzle of many(lang, false, 150)) {
        if (puzzle.kind === "twin") continue;
        expect(locked.has(puzzle.answer.text) && !open.has(puzzle.answer.text), puzzle.id).toBe(false);
      }
    }
  });

  it("a gap never offers two words that both fit", () => {
    for (const lang of LANGS) {
      for (let i = 0; i < 600; i++) {
        const puzzle = makePuzzle("gap", lang, seeded(`gap-${lang}-${i}`), { plus: true });
        if (puzzle.kind !== "gap") continue;
        const right = puzzle.choices.find((c) => c.id === puzzle.correct)!;
        for (const wrong of puzzle.choices) {
          if (wrong.id !== right.id) expect(alike(right.sub ?? right.text, wrong.sub ?? wrong.text), `${puzzle.id}: ${right.text} / ${wrong.text}`).toBe(false);
        }
        const hole = right.sub ?? right.text;
        expect(`${puzzle.prompt!.before}${lang === "en" && puzzle.prompt!.before ? " " : ""}${hole}${puzzle.prompt!.after}`).toBe(puzzle.answer.text);
      }
    }
  });
});

describe("word tiles", () => {
  it("every Chinese line splits into tiles that join back to the line", () => {
    for (const row of packs.zh) expect(wordTiles("zh", row.zh).join(""), row.zh).toBe(row.zh);
    for (const course of courses.filter((c) => c.lang === "zh")) for (const line of course.lines) expect(wordTiles("zh", line.zh).join("")).toBe(line.zh);
  });

  it("gives every tile its own pinyin", () => {
    for (const row of packs.zh) {
      const tiles = wordTiles("zh", row.zh);
      const readings = tilePinyin(tiles, row.py);
      expect(readings.every(Boolean), `${row.zh}: ${readings.join("|")}`).toBe(true);
    }
  });
});

describe("rating", () => {
  it("rises on a right answer, falls on a wrong one, and moves more against the odds", () => {
    const me = { rating: 1000, played: 50 };
    expect(ratingChange(me, 1000, true)).toBe(10);
    expect(ratingChange(me, 1000, false)).toBe(-10);
    expect(ratingChange(me, 1400, true)).toBeGreaterThan(ratingChange(me, 700, true));
    expect(ratingChange(me, 300, true)).toBeGreaterThanOrEqual(1);
    expect(ratingChange(me, 2300, false)).toBeLessThanOrEqual(-1);
    expect(ratingChange({ rating: MIN_RATING, played: 99 }, 500, false)).toBeGreaterThanOrEqual(0);
  });

  it("mixes the kinds, stays near the learner's rating, and never repeats a recent puzzle", () => {
    for (const lang of LANGS) {
      // Everyday lines are short, so there is little above 1300 to give.
      for (const rating of [START_RATING, 1000, 1250]) {
        const gaps: number[] = [];
        const count: Record<string, number> = {};
        let recent: string[] = [];
        let tooHard = 0;
        for (let i = 0; i < 150; i++) {
          const puzzle = nextPuzzle(lang, rating, seeded(`${lang}${rating}${i}`), recent);
          expect(recent).not.toContain(puzzle.id);
          expect(puzzle.kind).not.toBe(recent[recent.length - 1]?.split(":")[0]);
          if (puzzle.rating > rating + 300) tooHard += 1;
          recent = [...recent, puzzle.id].slice(-24);
          gaps.push(Math.abs(puzzle.rating - rating));
          count[puzzle.kind] = (count[puzzle.kind] ?? 0) + 1;
        }
        expect(tooHard, `${lang} ${rating} far above the learner`).toBeLessThanOrEqual(3);
        for (const kind of kindsFor(lang)) {
          const about = `${lang} ${rating} ${kind} ${JSON.stringify(count)}`;
          // "Best reply" starts at about 1060, so it waits until the learner is close.
          if (kind === "reply" && rating === START_RATING) continue;
          expect(count[kind] ?? 0, about).toBeGreaterThanOrEqual(10);
        }
        expect(gaps.reduce((x, y) => x + y, 0) / gaps.length, `${lang} ${rating}`).toBeLessThan(170);
      }
    }
  });

  it("names a rank for every rating", () => {
    expect(rankFor(START_RATING).id).toBe("paper");
    for (const rank of RANKS) expect(rankFor(rank.from).id).toBe(rank.id);
    expect(nextRank(START_RATING)?.id).toBe("bamboo");
    expect(nextRank(2000)).toBeNull();
  });
});

describe("daily limits", () => {
  const day = "2026-12-22";
  it("counts free puzzles and runs, resets them the next day, and lifts them for Plus", () => {
    let record = emptyRecord();
    for (let i = 0; i < FREE_RATED_PER_DAY; i++) record = afterRated(record, { id: `p${i}`, rating: 800 }, i % 2 === 0, day);
    expect(ratedLeft(record, day, false)).toBe(0);
    expect(ratedLeft(record, day, true)).toBe(Infinity);
    expect(ratedLeft(record, addShanghaiDays(day, 1), false)).toBe(FREE_RATED_PER_DAY);
    expect(runsLeft(record, day, false)).toBe(FREE_RUNS_PER_DAY);
    record = afterRunStart(record, day);
    expect(runsLeft(record, day, false)).toBe(0);
    expect(runsLeft(record, addShanghaiDays(day, 1), false)).toBe(FREE_RUNS_PER_DAY);
  });

  it("reads damaged saves without crashing", () => {
    expect(parseState("{oops").en).toEqual(emptyRecord());
    expect(parseState('{"en":{"rating":"x","dailyDays":[1,"bad","2026-01-02"]}}').en.dailyDays).toEqual(["2026-01-02"]);
    expect(parseState('{"zh":{"rating":99999}}').zh.rating).toBeLessThanOrEqual(2400);
  });
});

describe("daily puzzle", () => {
  it("is the same line for everyone on a day, and does not repeat for two months", () => {
    for (const lang of LANGS) {
      const start = "2026-12-01";
      const lines = Array.from({ length: 60 }, (_, i) => dailyFor(lang, addShanghaiDays(start, i)));
      expect(new Set(lines.map((d) => d.line.id)).size).toBe(60);
      const again = dailyFor(lang, start);
      expect(again.order).toEqual(lines[0]!.order);
      expect(again.ear).toEqual(lines[0]!.ear);
      for (const daily of lines) {
        expect(daily.order.kind).toBe("order");
        expect(daily.ear.kind).toBe("ear");
        expect(daily.order.kind === "order" && daily.order.tiles.length - daily.order.solution.length).toBe(0);
        expect(daily.order.answer.text).toBe(daily.line.text);
        expect(daily.ear.answer.text).toBe(daily.line.text);
      }
    }
  });

  it("counts days in a row, and keeps the count until the day is over", () => {
    let record = emptyRecord();
    for (const day of ["2026-12-19", "2026-12-20", "2026-12-21"]) record = afterDaily(record, day);
    expect(dailyChain(record.dailyDays, "2026-12-21")).toBe(3);
    expect(dailyChain(record.dailyDays, "2026-12-22")).toBe(3);
    expect(dailyChain(record.dailyDays, "2026-12-23")).toBe(0);
    expect(afterDaily(record, "2026-12-21")).toBe(record);
  });
});

describe("twin sounds", () => {
  it("each pair differs, and both sides are recorded", () => {
    for (const twin of twins) {
      expect(twin.a.text).not.toBe(twin.b.text);
      for (const side of [twin.a, twin.b]) expect(existsSync(file(coachClipUrl(twin.lang, side.text))), side.text).toBe(true);
    }
  });
});
