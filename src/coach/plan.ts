import { packLines, type PuzzleLine } from "../puzzles/lines";
import { seeded, shuffle } from "../puzzles/random";
import type { Lang } from "../practice/types";
import { COURSE_PREVIEW_LINES, coachClipUrl, spokenText, meaningText, type Course, type Scene } from "./content";
import { dueLines, type Memory } from "./memory";

/** One step of a coach run. `them` plays by itself. `you` waits for the learner. */
export type Step = {
  id: string;
  who: "them" | "you";
  text: string;
  py?: string;
  meaning: string;
  clip: string;
  index: number | null;
  /** Why the coach picked this line. */
  why?: "again" | "new";
};

export type Run = {
  id: string;
  kind: "warmup" | "scene" | "course";
  lang: Lang;
  title: string;
  zhTitle: string;
  steps: Step[];
  scene?: Scene;
  course?: Course;
};

export const WARMUP_LINES = 5;

/**
 * Today's five lines: what is due first, then lines from the pack the learner is
 * on, then anything new. The same day gives the same plan until a line is done.
 */
export function warmupLines(lang: Lang, memory: Memory, day: string, set: string): { line: PuzzleLine; why: "again" | "new" }[] {
  const all = packLines(lang);
  const out: { line: PuzzleLine; why: "again" | "new" }[] = [];
  for (const index of dueLines(memory, lang, day)) {
    const line = all[index];
    if (line && out.length < 3) out.push({ line, why: "again" });
  }
  const fresh = (line: PuzzleLine) => !memory[line.id] && !out.some((row) => row.line.id === line.id);
  const rng = seeded(`warmup:${lang}:${day}`);
  const order = [...all.filter((line) => line.set === set), ...shuffle(rng, all.filter((line) => line.set !== set))];
  for (const line of order) {
    if (out.length === WARMUP_LINES) break;
    if (fresh(line)) out.push({ line, why: "new" });
  }
  // Everything has been seen: top up with the rest, soonest due first.
  for (const line of [...all].sort((a, b) => (memory[a.id]?.due ?? "").localeCompare(memory[b.id]?.due ?? ""))) {
    if (out.length === WARMUP_LINES) break;
    if (!out.some((row) => row.line.id === line.id)) out.push({ line, why: "again" });
  }
  return out;
}

export function warmupRun(lang: Lang, memory: Memory, day: string, set: string): Run {
  return {
    id: `warmup:${lang}:${day}`,
    kind: "warmup",
    lang,
    title: "Today's warm-up",
    zhTitle: "今日热身",
    steps: warmupLines(lang, memory, day, set).map(({ line, why }) => ({
      id: line.id, who: "you", text: line.text, py: line.py, meaning: line.meaning, clip: line.clip, index: line.index, why,
    })),
  };
}

export function sceneRun(scene: Scene): Run {
  const lang = scene.lang;
  return {
    id: `scene:${scene.id}`,
    kind: "scene",
    lang,
    title: scene.title,
    zhTitle: scene.zhTitle,
    scene,
    steps: scene.turns.map((turn, i) => ({
      id: `${scene.id}-${i}`,
      who: turn.who,
      text: spokenText(lang, turn),
      py: turn.py,
      meaning: meaningText(lang, turn),
      clip: coachClipUrl(lang, spokenText(lang, turn)),
      index: null,
    })),
  };
}

export function courseRun(course: Course, plus: boolean): Run {
  const lang = course.lang;
  return {
    id: `course:${course.id}`,
    kind: "course",
    lang,
    title: course.title,
    zhTitle: course.zhTitle,
    course,
    steps: (plus ? course.lines : course.lines.slice(0, COURSE_PREVIEW_LINES)).map((line, i) => ({
      id: `${course.id}-${i}`,
      who: "you",
      text: spokenText(lang, line),
      py: line.py,
      meaning: meaningText(lang, line),
      clip: coachClipUrl(lang, spokenText(lang, line)),
      index: null,
    })),
  };
}
