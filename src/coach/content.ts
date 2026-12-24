import type { Lang } from "../practice/types";
import coursesJson from "../data/coach-courses.json";
import scenesJson from "../data/coach-scenes.json";
import { hashText } from "../puzzles/random";

export type Line = { en: string; zh: string; py?: string };

export type Turn = Line & {
  /** `them` is the other person. `you` is the learner. */
  who: "them" | "you";
  /** A reply that does not fit. Used by the "Best reply" puzzle. */
  no?: Line;
};

export type SceneArtId =
  | "rider" | "taxi" | "tea" | "hospital" | "home" | "bank" | "train" | "parcel"
  | "office" | "truck" | "inspect" | "interview" | "hotel" | "call" | "present" | "deal"
  | "friend" | "family" | "cafe" | "airport";

export type Scene = {
  id: string;
  lang: Lang;
  art: SceneArtId;
  /** Echo Plus only. */
  plus: boolean;
  title: string;
  zhTitle: string;
  goal: string;
  zhGoal: string;
  partner: string;
  zhPartner: string;
  turns: Turn[];
};

export type Course = {
  id: string;
  lang: Lang;
  art: SceneArtId;
  title: string;
  zhTitle: string;
  about: string;
  zhAbout: string;
  lines: Line[];
};

export const scenes = scenesJson as Scene[];
export const courses = coursesJson as Course[];

/** Free taste of every study course. The rest of the course is Echo Plus. */
export const COURSE_PREVIEW_LINES = 3;

export function scenesFor(lang: Lang): Scene[] {
  return scenes.filter((scene) => scene.lang === lang);
}

export function coursesFor(lang: Lang): Course[] {
  return courses.filter((course) => course.lang === lang);
}

/** The words the learner says out loud. Chinese stays characters. */
export function spokenText(lang: Lang, line: Line): string {
  return lang === "en" ? line.en : line.zh;
}

export function meaningText(lang: Lang, line: Line): string {
  return lang === "en" ? line.zh : line.en;
}

export function coachClipUrl(lang: Lang, text: string, base = import.meta.env.BASE_URL): string {
  const root = base.endsWith("/") ? base : `${base}/`;
  return `${root}audio/coach/${lang}/${hashText(text).toString(16).padStart(8, "0")}.mp3`;
}

/** What the coach says at the start and the end, in the learner's other language. */
export const COACH_SAY: Record<Lang, { start: string; done: string }> = {
  en: { start: "Hi! Listen first, then say it with me.", done: "Great work today. See you tomorrow!" },
  zh: { start: "我们开始吧。先听，再跟我说。", done: "今天练得很好，明天见！" },
};
