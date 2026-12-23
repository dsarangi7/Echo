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
 * no hint. If that pass did not hear the last word, its transcript is the one that
 * counts. A recording of normal length costs nothing extra.
 *
 * What this cannot catch: someone who speaks very slowly and also stops early. Their
 * recording is as long as the whole line.
 */
const RATE = 16_000;
const FRAME = 320;

/** Fitted on 404 of the app's recordings. Nine in ten run between 0.85 and 1.4 of this. */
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

/**
 * Does this transcript reach the end of the line? English: the last word. Chinese: one of
 * the last two characters, because a soft 了 or 吗 is easily missed.
 *
 * Measured on 445 recordings: accepting any word near the end let 25 of 267 half lines
 * through, this lets 10 through, and lines said whole but fast scored the same.
 */
export function hasEnding(lang: Lang, line: string, transcript: string): boolean {
  const units = (text: string) => (lang === "en" ? wordsOf(text) : charsOf(toSimplified(text)));
  const marks = matchSeq(units(line), units(transcript), lang === "zh" ? sameSound : undefined);
  return marks.slice(lang === "en" ? -1 : -2).some(Boolean);
}

/** The hinted transcript claims the ending. Only then is the second pass worth its time. */
export function needsSecondPass(audio: Float32Array, lang: Lang, line: string, hinted: string): boolean {
  if (!line || !tooShortFor(audio, lang, line)) return false;
  return Boolean(gradeTranscript(lang, line, hinted).marks) && hasEnding(lang, line, hinted);
}

/**
 * The hint can also cost words. On a line of two sentences Whisper sometimes starts at the
 * second one: "Of course. I'll call you" comes back as "I'll call you", although the learner
 * said it all. Without the hint the opening is there, so it is worth another listen.
 */
export function lostOpening(lang: Lang, line: string, hinted: string): boolean {
  if (!/[.?!。？！]/.test(line.trim().slice(0, -1))) return false;
  const marks = gradeTranscript(lang, line, hinted).marks;
  return Boolean(marks) && marks![0] === false && hasEnding(lang, line, hinted);
}

/** A second transcript, made without the hint, only counts here if it matches more of the line. */
export function better(lang: Lang, line: string, hinted: string, plain: string): string {
  return gradeTranscript(lang, line, plain).good > gradeTranscript(lang, line, hinted).good ? plain : hinted;
}
