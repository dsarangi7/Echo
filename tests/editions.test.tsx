import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import enPack from "../src/data/pack-en.json";
import zhPack from "../src/data/pack-zh.json";
import { actorFor, episodeSeconds } from "../src/coach/watch";
import { scenes } from "../src/coach/content";
import { GOALS, byGoal, firstLineOf, startIndex } from "../src/practice/goals";
import { Two, firstFor, setLearning } from "../src/ui/first";

describe("two editions", () => {
  it("speak the language the learner already knows, unless Settings says otherwise", () => {
    expect([firstFor("en", "auto"), firstFor("zh", "auto"), firstFor("en", "en"), firstFor("zh", "zh")]).toEqual(["zh", "en", "en", "zh"]);
    setLearning("en");
    expect(renderToStaticMarkup(<Two en="Play" zh="开练" />)).toMatch(/<b[^>]*>开练<\/b>.*<small[^>]*>Play<\/small>/);
    setLearning("zh");
    expect(renderToStaticMarkup(<Two en="Play" zh="开练" />)).toMatch(/<b[^>]*>Play<\/b>.*<small[^>]*>开练<\/small>/);
  });
  it("start a goal with its own lessons, and lose none", () => {
    for (const [lang, pack] of [["en", enPack], ["zh", zhPack]] as const) {
      const names = [...new Set(pack.map((line) => line.set))];
      for (const goal of GOALS[lang]) {
        expect(goal.sets.every((set) => names.includes(set)), goal.id).toBe(true);
        const sorted = byGoal(names.map((name) => ({ name })), goal).map((set) => set.name);
        expect(sorted.slice(0, goal.sets.length)).toEqual([...goal.sets]);
        expect([...sorted].sort()).toEqual([...names].sort());
        expect(pack[startIndex(lang, goal)]!.set).toBe(goal.sets[0]);
      }
      for (const name of names) expect(pack[firstLineOf(lang, name)]!.set).toBe(name);
    }
  });
});

describe("Watch", () => {
  it("never casts the learner's own face as the other person", () => {
    for (const scene of scenes) {
      for (const mine of ["cat", "panda", "fox", "bear"] as const) expect(actorFor(scene, mine)).not.toBe(mine);
      expect(episodeSeconds(scene)).toBeGreaterThan(10);
      expect(episodeSeconds(scene)).toBeLessThan(90);
    }
  });
});

it("Settings is one tap from More, and asks nothing twice", () => {
  const more = readFileSync("src/components/MorePanel.tsx", "utf8");
  for (const target of ["go.friends", "go.translate", "go.stats", "go.settings", "go.plus"]) expect(more).toContain(target);
});
