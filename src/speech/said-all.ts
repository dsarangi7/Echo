import { charsOf, gradeTranscript, matchSeq, wordsOf } from "../practice/score";
import { sameSound, toSimplified } from "../practice/zhSound";
import type { Lang } from "../practice/types";

/**
 * Did the learner say the whole line?
 *
 * Whisper is given the line as a hint. The hint helps a lot in a noisy room, but it
 * also lets Whisper finish the line: from the first half of "The truck left this
 * morning" it can write all of it, and half a line would be marked Clear.
 *
 * So a recording that is too short for its line is transcribed a second time with
 * no hint. If that pass did not hear any of the ending, its transcript is the one
 * that counts. A recording of normal length costs nothing extra.
 *
 * What this cannot catch: someone who speaks very slowly and also stops early. Their
 * recording is as long as the whole line.
 */
const RATE = 16_000;
const FRAME = 320;

/** Fitted on 404 of the app's recordings. Nine in ten run between 0.8 and 1.3 of this. */
export function expectedSeconds(lang: Lang, line: string): number {
  const inside = line.trim().slice(0, -1);
  const stops = inside.match(/[.?!。？！]/g)?.length ?? 0;
  const commas = inside.match(/[,，、;；:：]/g)?.length ?? 0;
  if (lang === "zh") return 0.205 * charsOf(line).length + 0.64 * stops + 0.27 * commas;
  const beats = wordsOf(line).reduce((n, word) => n + Math.max(1, word.replace(/e$/, "").match(/[aeiouy]+/g)?.length ?? 1), 0);
  return 0.168 * beats + 0.304 + 0.71 * stops + 0.48 * commas;
}

/** From the first sound to the last, without the quiet before and after. */
export function spokenSeconds(audio: Float32Array): number {
  const loud: number[] = [];
  for (let at = 0; at + FRAME <= audio.length; at += FRAME) {
    let sum = 0;
    for (let i = at; i < at + FRAME; i++) sum += audio[i]! * audio[i]!;
    loud.push(Math.sqrt(sum / FRAME));
  }
  if (loud.length === 0) return 0;
  const floor = 0.1 * [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.95)]!;
  const first = loud.findIndex((v) => v > floor);
  if (first === -1) return 0;
  let last = loud.length - 1;
  while (loud[last]! <= floor) last -= 1;
  return ((last - first + 1) * FRAME) / RATE;
}

export const SHORT_RATIO = 0.9;

export function tooShortFor(audio: Float32Array, lang: Lang, line: string): boolean {
  return spokenSeconds(audio) < SHORT_RATIO * expectedSeconds(lang, line);
}

/** Is any word in the last third of the line in this transcript? */
export function hasEnding(lang: Lang, line: string, transcript: string): boolean {
  const units = (text: string) => (lang === "en" ? wordsOf(text) : charsOf(toSimplified(text)));
  const marks = matchSeq(units(line), units(transcript), lang === "zh" ? sameSound : undefined);
  return marks.slice(-Math.max(1, Math.round(marks.length / 3))).some(Boolean);
}

/** The hinted transcript claims the ending. Only then is the second pass worth its time. */
export function needsSecondPass(audio: Float32Array, lang: Lang, line: string, hinted: string): boolean {
  if (!line || !tooShortFor(audio, lang, line)) return false;
  return Boolean(gradeTranscript(lang, line, hinted).marks) && hasEnding(lang, line, hinted);
}
