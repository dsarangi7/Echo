import { courses, scenes, coachClipUrl } from "../coach/content";
import { packs } from "../practice/packs";
import { clipUrl } from "../speech/tts";
import type { Lang } from "../practice/types";

/** One sentence a puzzle can use, and where its recording lives. */
export type PuzzleLine = {
  id: string;
  lang: Lang;
  /** English for English practice, 汉字 for Chinese practice. */
  text: string;
  py?: string;
  meaning: string;
  set: string;
  clip: string;
  /** Practice pack index. Lines from study courses have none. */
  index: number | null;
};

const cache = new Map<Lang, PuzzleLine[]>();

/** The free practice pack. Rider and delivery lines drop their "To the rider:" note. */
export function packLines(lang: Lang): PuzzleLine[] {
  const known = cache.get(lang);
  if (known) return known;
  const lines = packs[lang].map((row, index) => ({
    id: `${lang}-${index}`,
    lang,
    text: lang === "en" ? row.en : row.zh,
    py: row.py,
    meaning: lang === "en" ? row.zh : cleanMeaning(row.en),
    set: row.set,
    clip: clipUrl(lang, index),
    index,
  }));
  cache.set(lang, lines);
  return lines;
}

export function cleanMeaning(text: string): string {
  return text.replace(/^(?:To the rider|Rider says):\s*/, "");
}

/** Study-course lines join the puzzle pool for Echo Plus. */
export function courseLines(lang: Lang): PuzzleLine[] {
  return courses
    .filter((course) => course.lang === lang)
    .flatMap((course) =>
      course.lines.map((line, i) => ({
        id: `${course.id}-${i}`,
        lang,
        text: lang === "en" ? line.en : line.zh,
        py: line.py,
        meaning: lang === "en" ? line.zh : line.en,
        set: course.title,
        clip: coachClipUrl(lang, lang === "en" ? line.en : line.zh),
        index: null,
      })),
    );
}

/** Every "them, then you" pair that has a written wrong reply. */
export function replyPairs(lang: Lang, plus: boolean) {
  return scenes
    .filter((scene) => scene.lang === lang && (plus || !scene.plus))
    .flatMap((scene) =>
      scene.turns.flatMap((turn, i) => {
        const before = scene.turns[i - 1];
        if (turn.who !== "you" || !turn.no || before?.who !== "them") return [];
        return [{ id: `${scene.id}-${i}`, scene, them: before, you: turn, no: turn.no }];
      }),
    );
}
