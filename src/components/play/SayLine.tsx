import { pinyinPieces, syllableTone } from "../../practice/pinyin";
import type { Lang } from "../../practice/types";

/** How much of the line the learner may read. */
export type Hint = "all" | "half" | "none";

type Props = {
  lang: Lang;
  /** English, or 汉字. */
  text: string;
  py?: string;
  marks?: readonly boolean[] | null;
  hint?: Hint;
  /** Show 汉字 under the pinyin. */
  hanzi?: boolean;
};

/**
 * A line to say. English words, or pinyin with 汉字 under it.
 * After Say it, matched words get a green line and missed ones a red wave,
 * the same as on a practice card.
 */
export function SayLine({ lang, text, py, marks = null, hint = "all", hanzi = true }: Props) {
  // An answered line is always shown in full.
  const show = marks ? "all" : hint;
  if (lang === "en") {
    let at = -1;
    return (
      <p className="say-line sentence" lang="en-US">
        {text.split(/(\s+)/).map((token, i) => {
          if (!token.trim()) return <span key={i}>{token}</span>;
          at += 1;
          return <Piece key={i} text={token} mark={marks?.[at]} hidden={show === "none" || (show === "half" && at % 2 === 1)} />;
        })}
      </p>
    );
  }
  let at = 0;
  let nth = -1;
  return (
    <>
      <p className="say-line sentence pinyin" lang="zh-Latn">
        {pinyinPieces(py || text).map((piece, i) => {
          if (piece.marks === 0) return <span key={i}>{piece.text}</span>;
          nth += 1;
          const slice = marks?.slice(at, at + piece.marks) ?? [];
          at += piece.marks;
          return (
            <Piece
              key={i}
              text={piece.text}
              tone={syllableTone(piece.text)}
              mark={slice.length > 0 ? slice.every(Boolean) : undefined}
              hidden={show === "none" || (show === "half" && nth % 2 === 1)}
            />
          );
        })}
      </p>
      {hanzi && show === "all" ? (
        <p className="say-hanzi" lang="zh-CN">
          {text}
        </p>
      ) : null}
    </>
  );
}

function Piece({ text, mark, hidden, tone }: { text: string; mark?: boolean; hidden: boolean; tone?: number }) {
  if (hidden) {
    return (
      <span className="say-blank">
        <span className="sr-only">hidden word 隐藏的词</span>
        <span aria-hidden="true">{text}</span>
      </span>
    );
  }
  return (
    <span data-t={tone} className={mark === undefined ? undefined : mark ? "ok" : "bad"}>
      {text}
    </span>
  );
}
