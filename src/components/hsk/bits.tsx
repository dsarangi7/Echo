import type { VoiceTurn } from "../../coach/useVoiceTurn";
import { GAP, hskClipUrl, syllables } from "../../hsk/lexicon";
import type { ErrorTag, Line } from "../../hsk/types";
import { syllableTone } from "../../practice/pinyin";
import { Two } from "../../ui/first";

/** Pinyin with a color for each tone, when Settings → tone colors is on. */
export function Pinyin({ text }: { text: string }) {
  let rest = text;
  const out = syllables(text).map((part, i) => {
    const at = rest.indexOf(part);
    const before = rest.slice(0, at);
    rest = rest.slice(at + part.length);
    return (
      <span key={i}>
        {before}
        <span data-t={syllableTone(part)}>{part}</span>
      </span>
    );
  });
  return (
    <span className="hsk-py" lang="zh-Latn">
      {out}
      {rest}
    </span>
  );
}

type WordLineProps = {
  line: Line;
  /** Pinyin under each word. Characters always come first. */
  py?: boolean;
  /** One mark for each character, after Say it. */
  marks?: readonly boolean[] | null;
  /** Word to put in the gap of an R3 line. */
  fill?: string;
};

/** A sentence in characters, word by word, with pinyin under it when asked for. */
export function WordLine({ line, py = false, marks = null, fill }: WordLineProps) {
  let at = 0;
  // A mark stays with the word before it, so a line never starts with 。
  const groups: { part: Line["parts"][number]; mark: string }[] = [];
  for (const part of line.parts) {
    if (!part.py && part.zh !== GAP && groups.length > 0) groups[groups.length - 1]!.mark += part.zh;
    else groups.push({ part, mark: "" });
  }
  return (
    <p className={py ? "hsk-line has-py" : "hsk-line"} lang="zh-CN">
      {groups.map(({ part, mark }, i) => {
        const chars = [...part.zh].map((ch, n) => {
          const one = marks?.[at];
          at += 1;
          return (
            <span key={n} className={one === undefined ? undefined : one ? "ok" : "bad"}>
              {ch}
            </span>
          );
        });
        return (
          <span key={i} className="hsk-keep">
            {part.zh === GAP ? (
              <span className={fill ? "hole is-filled" : "hole"}>{fill ?? <span className="sr-only">gap 空格</span>}</span>
            ) : (
              <span className="hsk-word">
                <span className="hsk-hz">{chars}</span>
                {py ? <Pinyin text={part.py} /> : null}
              </span>
            )}
            {mark ? <span className="hsk-mark">{mark}</span> : null}
          </span>
        );
      })}
    </p>
  );
}

/** The exam's beginner pace, about 0.8 of normal speech. It slows a device voice by the same amount. */
export const HSK_PACE = 0.86;

export function hearHsk(voice: Pick<VoiceTurn, "hear">, zh: string, onEnd?: () => unknown): void {
  voice.hear({ lang: "zh", text: zh, clip: hskClipUrl(zh) }, { rate: HSK_PACE, onEnd });
}

export function HearButton({ voice, zh, id, label = "Hear it", zhLabel = "听一听", primary = false }: { voice: VoiceTurn; zh: string; id?: string; label?: string; zhLabel?: string; primary?: boolean }) {
  const busy = voice.phase === "listening" || voice.phase === "thinking";
  return (
    <button type="button" className={primary ? "act primary" : "act ghost"} id={id} disabled={busy} onClick={() => hearHsk(voice, zh)}>
      <Two en={label} zh={zhLabel} />
    </button>
  );
}

export const TAG_NAME: Record<ErrorTag, { en: string; zh: string }> = {
  L1: { en: "Hear it, pick the picture", zh: "听句子，选图片" },
  L2: { en: "Hear a question, pick the reply", zh: "听问题，选回答" },
  R1: { en: "Read it, pick the picture", zh: "读句子，选图片" },
  R2: { en: "Read a question, pick the reply", zh: "读问题，选回答" },
  R3: { en: "Fill the gap", zh: "选词填空" },
  R4: { en: "Read, then answer the ★ question", zh: "读短文，答★题" },
};

export function TagChip({ tag }: { tag: ErrorTag }) {
  return <span className="tag-chip">{tag}</span>;
}
