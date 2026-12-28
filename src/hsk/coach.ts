import { describe as describePicture } from "../components/hsk/Picture";
import { addShanghaiDays, daysFromMonday } from "../practice/shanghai";
import { curriculum, wordOf } from "./curriculum";
import { MAKERS, baseOf, makeMany } from "./items";
import { buildMock, PASS, POINTS } from "./mock";
import { exampleOf, makeRecall, RECALL_MIX, RECALL_TAG } from "./recall";
import { TAGS, type ErrorTag, type QuizItem } from "./types";
import { shuffle, seeded } from "../puzzles/random";

/** The coach's lessons in chat go on from the archive: lesson 39 was Monday 28 December 2026. */
export const LAST_ARCHIVED = { lesson: 39, day: "2026-12-28" } as const;

/** Lesson number of a weekday. A Saturday or Sunday belongs to the Friday before it. */
export function lessonOn(day: string): number {
  let count = LAST_ARCHIVED.lesson;
  for (let at = addShanghaiDays(LAST_ARCHIVED.day, 1); at <= day; at = addShanghaiDays(at, 1)) if (daysFromMonday(at) < 5) count += 1;
  return count;
}

/**
 * Which band a lesson reviews. The resets after the exam went from band 26 back to band 15 and never
 * reached the first fourteen, so lesson 40 takes band 14, 41 takes 13, and so on, then round again.
 */
export function bandFor(lesson: number) {
  const { bands } = curriculum;
  const at = (13 - (lesson - 40)) % bands.length;
  return bands[(at + bands.length) % bands.length]!;
}

export type CoachInput = { date: string; key: boolean; repeat: number[]; repair: string | null; mock: string | null };

const LETTER = "ABC";
const isPicture = (item: QuizItem) => item.tag === "L1" || item.tag === "R1";
const choices = (item: QuizItem) => item.options.map((option, i) => `   ${LETTER[i]}. ${isPicture(item) ? `[picture: ${describePicture(option)}]` : option}`).join("\n");

function ask(item: QuizItem, n: number): string {
  const listening = item.tag === "L1" || item.tag === "L2";
  // The learner must not see the characters of a listening line before answering.
  const body = listening ? `clip: ${item.audio}\n   script if there is no sound: ${item.audioPinyin}` : `${item.line.zh.replace("_", "＿＿")}${item.star ? `\n   ★ ${item.star.zh}` : ""}`;
  return `${n}. [${item.tag}] ${body}\n${choices(item)}`;
}

function solve(item: QuizItem, n: number): string {
  const right = item.optionLines?.[item.answer];
  const star = item.star ? ` ★ ${item.star.zh} ${item.star.py} (${item.star.en})` : "";
  return `${n}. [${item.tag}] ${LETTER[item.answer]} — ${item.line.zh.replace("_", item.options[item.answer])} ${item.line.py.replace("____", right?.py ?? "")} (${item.line.en})${star}${right && item.tag !== "R3" ? ` → ${right.zh} ${right.py}${right.en ? ` (${right.en})` : ""}` : ""}\n   why: ${item.explanation}\n   words: ${item.focusIds.map((id) => `#${id} ${wordOf(id).hanzi}`).join(", ") || "-"}`;
}

/** Items that use a word of today's band. After enough tries, any item will do. */
function inBand(tag: ErrorTag, count: number, band: ReadonlySet<number>, seed: string, used: Set<string>): QuizItem[] {
  const out: QuizItem[] = [];
  for (let n = 0; out.length < count && n < 80; n += 1) {
    const item = MAKERS[tag](null, `${seed}.${n}`, { avoid: used });
    if (!item || (n < 60 && !item.sourceWordIds.some((id) => band.has(id)))) continue;
    if (out.some((one) => one.prompt === item.prompt || (n < 60 && one.explanation === item.explanation))) continue;
    out.push(item);
    // What was heard is not read again on the same day.
    used.add(baseOf(item.id)).add(baseOf(item.id).replace("L1", "R1").replace("L2", "R2"));
  }
  return out;
}

export function coachLesson(date: string, repeat: readonly number[] = [], repair: string | null = null) {
  const lesson = lessonOn(date);
  const band = bandFor(lesson);
  const seed = `coach.${lesson}`;
  const words = new Set(band.wordIds);
  const quizzed = (id: number) => wordOf(id).status !== "R-only";
  const again = [...new Set(repeat)].filter((id) => curriculum.words.some((word) => word.id === id) && quizzed(id)).slice(0, 3);
  const fresh = shuffle(seeded(seed), band.wordIds.filter((id) => quizzed(id) && !again.includes(id)));
  const recallIds = [...again, ...fresh].slice(0, 5);
  const known = new Set(curriculum.words.map((word) => word.id));
  const recall = recallIds.map((id, i) => makeRecall(id, RECALL_MIX[i % RECALL_MIX.length]!, known, seed));

  const own = curriculum.patterns.filter((pattern) => pattern.introduced === band.date);
  const others = shuffle(seeded(`${seed}.patterns`), curriculum.patterns.filter((pattern) => !own.includes(pattern)));
  const patterns = [...own, ...others].slice(0, 2);

  const used = new Set<string>();
  const listening = [...inBand("L1", 1, words, `${seed}.L1`, used), ...inBand("L2", 2, words, `${seed}.L2`, used)];
  const reading = (["R1", "R2", "R3", "R4"] as const).flatMap((tag) => inBand(tag, 1, words, `${seed}.${tag}`, used));
  const extra = repair && TAGS.includes(repair as ErrorTag) ? makeMany(repair as ErrorTag, 3, null, `${seed}.repair`, used) : [];

  const cards = [...again, ...fresh].slice(0, 3);
  const lines = shuffle(seeded(`${seed}.say`), fresh).sort((a, b) => exampleOf(b).zh.length - exampleOf(a).zh.length);
  return { lesson, band, recall, patterns, listening, reading, extra, cards, say: exampleOf(lines[0]!) };
}

function lessonText({ date, key, repeat, repair }: CoachInput): string {
  const day = coachLesson(date, repeat, repair);
  const { recall, patterns, listening, reading, extra } = day;
  const items = [...listening, ...reading, ...extra];
  const out = [`# Lesson ${day.lesson} · ${date} · band ${curriculum.bands.indexOf(day.band) + 1}: ${day.band.label}${key ? " · ANSWERS" : ""}`];
  if (key) {
    out.push("## Recall", ...recall.map((item, i) => {
      const word = wordOf(item.wordId);
      const right = item.kind === "build" ? `${item.line!.zh} ${item.line!.py} (${item.line!.en})` : `${LETTER[item.answer]}. ${item.options[item.answer]}`;
      return `${i + 1}. [${RECALL_TAG[item.kind]}] ${right} — #${word.id} ${word.hanzi} ${word.pinyin} (${word.meaning})${word.note ? `; ${word.note}` : ""}`;
    }));
    out.push("## Listening and reading", ...items.map((item, i) => solve(item, i + 1)));
    return out.join("\n");
  }
  out.push("## 1. Recall", ...recall.map((item, i) => {
    const word = wordOf(item.wordId);
    if (item.kind === "build") return `${i + 1}. [say it in Chinese] ${item.line!.en}\n   words, one does not belong: ${item.tiles!.join(" · ")}`;
    const question = item.kind === "meaning" ? `[meaning] ${word.hanzi}` : item.kind === "tone" ? `[tones] ${word.hanzi}` : `[which word] ${word.meaning}`;
    return `${i + 1}. ${question}\n${item.options.map((option, n) => `   ${LETTER[n]}. ${option}`).join("\n")}`;
  }));
  out.push("## 2. Two patterns (no new words)", ...patterns.map((p) => `- ${p.formula}\n  ${p.exampleHanzi}\n  ${p.examplePinyin}\n  ${p.exampleEn}\n  point: ${p.teachingPoint}`));
  out.push("## 3. Listening", ...listening.map((item, i) => ask(item, i + 1)));
  out.push("## 4. Reading", ...reading.map((item, i) => ask(item, listening.length + i + 1)));
  if (extra.length > 0) out.push(`## Repair drill ${repair}`, ...extra.map((item, i) => ask(item, listening.length + reading.length + i + 1)));
  out.push("## 5. Close", ...day.cards.map((id) => `- card #${id}: ${wordOf(id).hanzi} | ${wordOf(id).pinyin} | ${wordOf(id).meaning}`), `- say aloud: ${day.say.zh}\n  ${day.say.py}\n  ${day.say.en}`);
  return out.join("\n");
}

export function coachText(input: CoachInput): string {
  if (input.mock === null) return lessonText(input);
  const items = buildMock(`coach.${input.mock || "1"}`);
  const head = `# Mock test ${input.mock || "1"} · 40 questions, 40 minutes, ${POINTS} points each, ${PASS} to pass${input.key ? " · ANSWERS" : ""}`;
  return [head, ...items.map((item, i) => (input.key ? solve(item, i + 1) : ask(item, i + 1)))].join("\n");
}

