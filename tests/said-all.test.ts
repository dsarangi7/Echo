import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { loadSoundOf } from "../src/practice/zhSound";
import { better, expectedSeconds, hasEnding, lostOpening, needsSecondPass, spokenSeconds, tooShortFor } from "../src/speech/said-all";

/** `quiet` seconds, then `sound` seconds of tone, then `quiet` again. */
function clip(sound: number, quiet = 0.5): Float32Array {
  const out = new Float32Array(Math.round((sound + 2 * quiet) * 16_000));
  for (let i = 0; i < sound * 16_000; i++) out[Math.round(quiet * 16_000) + i] = 0.3 * Math.sin(i / 6);
  return out;
}

const EN = "The truck left this morning. It should arrive on Thursday.";
const ZH = "请帮我确认订单号。";

describe("saying the whole line", () => {
  beforeAll(() => loadSoundOf());

  it("measures speech without the quiet around it", () => {
    expect(spokenSeconds(clip(1.5))).toBeCloseTo(1.5, 1);
    expect(spokenSeconds(clip(1.5, 3))).toBeCloseTo(1.5, 1);
    expect(spokenSeconds(new Float32Array(16_000))).toBe(0);
    expect(spokenSeconds(new Float32Array(0))).toBe(0);
  });

  it("knows a recording that is too short for its line", () => {
    for (const [lang, line] of [["en", EN], ["zh", ZH]] as const) {
      const full = expectedSeconds(lang, line);
      expect(tooShortFor(clip(full), lang, line)).toBe(false);
      expect(tooShortFor(clip(full * 1.8), lang, line)).toBe(false);
      expect(tooShortFor(clip(full / 2), lang, line)).toBe(true);
    }
  });

  it("counts the pause between two sentences", () => {
    const pause = expectedSeconds("en", EN) - expectedSeconds("en", EN.replace(". It", " it"));
    expect(pause).toBeCloseTo(0.71, 2);
    expect(expectedSeconds("zh", "谢谢，请帮我们买单。") - expectedSeconds("zh", "谢谢请帮我们买单。")).toBeCloseTo(0.27, 2);
  });

  it("looks for the ending of the line, with sound-alikes in Chinese", () => {
    expect(hasEnding("en", EN, "the truck left this morning")).toBe(false);
    expect(hasEnding("en", EN, "the truck left this morning it should arrive")).toBe(false);
    expect(hasEnding("en", EN, "it should arrive on Thursday")).toBe(true);
    expect(hasEnding("zh", "卡车到了吗？", "卡车到了")).toBe(true);
    expect(hasEnding("zh", ZH, "请帮我确认")).toBe(false);
    expect(hasEnding("zh", ZH, "請幫我確認定單號")).toBe(true);
    expect(hasEnding("zh", ZH, "")).toBe(false);
  });

  it("asks for a second pass only when a short recording claims the ending", () => {
    const half = clip(expectedSeconds("en", EN) / 2);
    expect(needsSecondPass(half, "en", EN, EN)).toBe(true);
    expect(needsSecondPass(half, "en", EN, "the truck left this morning")).toBe(false);
    expect(needsSecondPass(clip(expectedSeconds("en", EN)), "en", EN, EN)).toBe(false);
    // Free speech, as in Translate, has no line to compare with.
    expect(needsSecondPass(half, "en", "", EN)).toBe(false);
  });

  it("listens again when the hint made Whisper skip a short first sentence", () => {
    const line = "Of course. I'll call you if anything changes.";
    const skipped = "I'll call you if anything changes.";
    expect(lostOpening("en", line, skipped)).toBe(true);
    expect(lostOpening("en", line, line)).toBe(false);
    expect(lostOpening("en", line, "of course")).toBe(false);
    // One sentence has no opening to skip, so a missed first word costs no extra time.
    expect(lostOpening("en", "The truck is waiting at the gate.", "truck is waiting at the gate")).toBe(false);
    expect(lostOpening("zh", "好的。我马上来。", "我马上来")).toBe(true);
    expect(better("en", line, skipped, "Of course, I'll call you if anything changes.")).toContain("Of course");
    expect(better("en", line, skipped, "call you")).toBe(skipped);
  });

  it("is applied inside transcribe, so Practice, Coach and the daily puzzle all get it", () => {
    const stt = readFileSync("src/speech/stt.ts", "utf8");
    expect(stt).toContain("needsSecondPass(audio, lang, line, hinted)");
    expect(stt).toContain("lostOpening(lang, line, hinted)");
    expect(stt).toContain('listen(audio, lang, "")');
  });
});
