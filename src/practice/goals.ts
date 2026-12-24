import { persisted, record } from "../ui/persist";
import { packs } from "./packs";
import type { Lang } from "./types";

/** Why someone is learning. It decides which packs come first. */
export type Goal = { id: string; en: string; zh: string; sets: readonly string[] };

export const GOALS: Record<Lang, readonly Goal[]> = {
  // Learning Chinese: mostly people abroad who start with everyday life.
  zh: [
    { id: "start", en: "Start from zero", zh: "从零开始", sets: ["First words", "Making friends", "Eating out", "Getting around", "Family dinner"] },
    { id: "travel", en: "Travel and food", zh: "旅行和美食", sets: ["Getting around", "Eating out", "Taxi / Didi", "In-store shopping", "Tea house / ordering", "First words"] },
    { id: "people", en: "Family and friends", zh: "家人和朋友", sets: ["Family dinner", "Making friends", "First words", "Eating out"] },
    { id: "work", en: "Work with China", zh: "和中国做生意", sets: ["Making friends", "POs & quotes", "Meeting minutes", "Packing & shipping", "Finance & invoices", "Drawings & standards", "Admin & HR"] },
  ],
  // Learning English: people in China.
  en: [
    { id: "work", en: "Work", zh: "工作", sets: ["Office", "Meetings", "Email & messages", "Small talk", "Polite pushback", "Orders & documents"] },
    { id: "chat", en: "Everyday talk", zh: "日常聊天", sets: ["Everyday chat", "Talking about China", "Coffee & restaurants", "Small talk"] },
    { id: "travel", en: "Travel abroad", zh: "出国旅行", sets: ["Traveling abroad", "Coffee & restaurants", "Everyday chat"] },
    { id: "school", en: "School and exams", zh: "上学考试", sets: ["School & exams", "Everyday chat", "Talking about China"] },
  ],
};

export const goalStore = persisted<Record<Lang, string>>("echo-goal", (raw) => {
  const v = record(raw);
  const known = (lang: Lang) => (GOALS[lang].some((goal) => goal.id === v[lang]) ? (v[lang] as string) : GOALS[lang][0]!.id);
  return { en: known("en"), zh: known("zh") };
});
export const useGoals = goalStore.use;

export function goalFor(lang: Lang, id: string): Goal {
  return GOALS[lang].find((goal) => goal.id === id) ?? GOALS[lang][0]!;
}

/** The goal's packs first, then the rest in their usual order. */
export function byGoal<T extends { name: string }>(sets: readonly T[], goal: Goal): T[] {
  const place = (name: string) => {
    const at = goal.sets.indexOf(name);
    return at === -1 ? goal.sets.length : at;
  };
  return [...sets].sort((a, b) => place(a.name) - place(b.name));
}

export function firstLineOf(lang: Lang, set: string): number {
  return Math.max(0, packs[lang].findIndex((row) => row.set === set));
}

/** Where a new learner starts. */
export function startIndex(lang: Lang, goal: Goal = GOALS[lang][0]!): number {
  return firstLineOf(lang, goal.sets[0]!);
}
