import type { CoachState } from "../coach/store";
import type { StreakView } from "../practice/streak";
import { practiceLocalStorage } from "../practice/streak";
import { dailyChain, type PuzzleState } from "../puzzles/store";
import { scenes, courses } from "../coach/content";

/** The seal album: one red seal for each thing you have really done. */
export type Seal = {
  id: string;
  /** One to four characters cut into the seal. */
  mark: string;
  en: string;
  zh: string;
  round?: boolean;
};

export type SealFacts = { streak: Pick<StreakView, "completed" | "best" | "practiceDays">; puzzles: PuzzleState; coach: CoachState };

type Rule = Seal & { earned: (facts: SealFacts) => boolean };

const top = (facts: SealFacts, key: "solved" | "bestChain" | "runBest" | "best") => Math.max(facts.puzzles.en[key], facts.puzzles.zh[key]);

/** Longest run of daily puzzles, in one language. */
export function bestDailyChain(days: readonly string[]): number {
  return days.reduce((best, day) => Math.max(best, dailyChain(days.filter((d) => d <= day), day)), 0);
}

const scenesDone = (facts: SealFacts) => scenes.filter((scene) => `scene:${scene.id}` in facts.coach.done).length;

const RULES: readonly Rule[] = [
  { id: "first", mark: "开口", en: "First clear line", zh: "第一次说对", earned: (f) => f.streak.completed >= 1 },
  { id: "day", mark: "日课", en: "First full day", zh: "完成一天", earned: (f) => f.streak.practiceDays.length >= 1 },
  { id: "week", mark: "七日", en: "7 days in a row", zh: "连续七天", round: true, earned: (f) => f.streak.best >= 7 },
  { id: "hundred", mark: "百句", en: "100 clear lines", zh: "说对一百句", earned: (f) => f.streak.completed >= 100 },
  { id: "daily", mark: "日谜", en: "First daily puzzle", zh: "第一道每日题", earned: (f) => f.puzzles.en.dailyDays.length + f.puzzles.zh.dailyDays.length >= 1 },
  { id: "daily7", mark: "连珠", en: "7 daily puzzles in a row", zh: "连做七天每日题", round: true, earned: (f) => Math.max(bestDailyChain(f.puzzles.en.dailyDays), bestDailyChain(f.puzzles.zh.dailyDays)) >= 7 },
  { id: "chain10", mark: "十连", en: "10 right in a row", zh: "连对十题", earned: (f) => top(f, "bestChain") >= 10 },
  { id: "run10", mark: "一炷香", en: "10 in one incense run", zh: "一炷香做对十题", round: true, earned: (f) => top(f, "runBest") >= 10 },
  { id: "run20", mark: "神速", en: "20 in one incense run", zh: "一炷香做对二十题", earned: (f) => top(f, "runBest") >= 20 },
  { id: "ink", mark: "得墨", en: "Reached Ink", zh: "升到墨级", earned: (f) => top(f, "best") >= 1050 },
  { id: "jade", mark: "美玉", en: "Reached Jade", zh: "升到玉级", round: true, earned: (f) => top(f, "best") >= 1400 },
  { id: "stage", mark: "登台", en: "First role-play", zh: "第一次情景对话", earned: (f) => scenesDone(f) >= 1 },
  { id: "actor", mark: "名角", en: "6 role-plays", zh: "完成六个情景", round: true, earned: (f) => scenesDone(f) >= 6 },
  { id: "coach5", mark: "勤学", en: "5 warm-ups with the coach", zh: "跟教练热身五次", earned: (f) => f.coach.warmups.length >= 5 },
  { id: "course", mark: "出师", en: "A whole course clear", zh: "整门课都说对", earned: (f) => courses.some((c) => (f.coach.done[`course:${c.id}`] ?? 0) >= c.lines.length) },
];

export const SEALS: readonly Seal[] = RULES;

export function earnedSeals(facts: SealFacts): string[] {
  return RULES.filter((rule) => rule.earned(facts)).map((rule) => rule.id);
}

export const SEALS_SEEN_KEY = "echo-seals-seen";

/** Null before the first look, so old progress is not announced all at once. */
export function readSeenSeals(): string[] | null {
  try {
    const raw = practiceLocalStorage()?.getItem(SEALS_SEEN_KEY);
    const value: unknown = raw ? JSON.parse(raw) : null;
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : null;
  } catch {
    return null;
  }
}

export function writeSeenSeals(ids: readonly string[]): void {
  try {
    practiceLocalStorage()?.setItem(SEALS_SEEN_KEY, JSON.stringify(ids));
  } catch {
    /* private mode */
  }
}
