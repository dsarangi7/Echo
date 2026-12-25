import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { VoiceTurn } from "../../coach/useVoiceTurn";
import { isListening } from "../../hsk/bank";
import type { QuizItem } from "../../hsk/types";
import { HearButton, Pinyin, TAG_NAME, TagChip, WordLine, hearHsk } from "./bits";
import { Two, Both } from "../../ui/first";
import { Picture, describe } from "./Picture";

const LETTER = ["A", "B", "C"];

type Props = {
  item: QuizItem;
  voice: VoiceTurn;
  chosen: number | null;
  onChoose: (index: number) => void;
  /** Practice shows the answer after a choice, and allows pinyin and repeats. The mock does neither. */
  mock?: { plays: number; limit: number; onPlay: () => void };
  /** Extra chip, such as "Repair drill". */
  chip?: string;
};

/** One HSK item in the shape of its exam part. */
export function QuizCard({ item, voice, chosen, onChoose, mock, chip }: Props) {
  const listening = isListening(item.tag);
  const shown = !mock && chosen !== null;
  const [py, setPy] = useState(false);
  const [silent, setSilent] = useState(false);
  const picture = item.tag === "L1" || item.tag === "R1";
  const wide = picture && item.options.some((key) => key.includes("|"));

  // The note belongs to this item only when it came while this item was playing.
  useEffect(() => {
    if (listening && voice.note && voice.phase === "idle") setSilent(true);
  }, [listening, voice.note, voice.phase]);

  const play = useRef<() => void>(() => undefined);
  const again = useRef(0);
  play.current = () => {
    if (mock) {
      if (mock.plays >= mock.limit) return;
      mock.onPlay();
      // The exam plays each line twice without being asked.
      const more = mock.plays + 1 < mock.limit;
      hearHsk(voice, item.line.zh, () => more && (again.current = window.setTimeout(() => play.current(), 1200)));
      return;
    }
    hearHsk(voice, item.line.zh);
  };
  useEffect(() => {
    setPy(false);
    setSilent(false);
    if (!listening || (mock && mock.plays >= mock.limit)) return;
    const wait = window.setTimeout(() => play.current(), 420);
    return () => {
      window.clearTimeout(wait);
      window.clearTimeout(again.current);
    };
    // Only when the item changes. The play count changes while it plays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const noMore = Boolean(mock && mock.plays >= mock.limit);
  return (
    <motion.section key={item.id} className="hsk-item" data-tag={item.tag} data-item={item.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 340, damping: 30 }}>
      <p className="hsk-kind">
        <TagChip tag={item.tag} /> <Two en={TAG_NAME[item.tag].en} zh={TAG_NAME[item.tag].zh} />
        {chip ? <em>{chip}</em> : null}
      </p>

      {listening ? (
        <div className="hsk-listen">
          <button type="button" className={voice.phase === "speaking" ? "hsk-play is-on" : "hsk-play"} id="hsk-play" disabled={noMore || voice.phase === "speaking"} onClick={() => play.current()} aria-label="Play the line. 播放">
            <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
              <path d="M9 18 H17 L28 9 V39 L17 30 H9 Z" fill="currentColor" />
              <path d="M33 17 q5 7 0 14 M37.5 12 q9 12 0 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </button>
          <p className="play-note">
            {mock ? (
              <>
                <Both en={`Played ${Math.min(mock.plays, mock.limit)} of ${mock.limit}`} zh={`已播放 ${Math.min(mock.plays, mock.limit)}/${mock.limit} 遍`} />
              </>
            ) : (
              <>
                <Both en="Tap to hear it again" zh="点一下再听" />
              </>
            )}
          </p>
          {silent && !shown ? (
            <p className="hsk-script" id="hsk-script">
              <Pinyin text={item.audioPinyin!} />
             <Both en="" zh="No sound here, so read the line instead. 这里没有声音，请看拼音。" />
            </p>
          ) : null}
        </div>
      ) : (
        <div className="hsk-read">
          <WordLine line={item.line} py={py && !shown} fill={shown && item.tag === "R3" ? item.options[item.answer] : undefined} />
          {item.star ? (
            <div className="hsk-star">
              <span aria-hidden="true">★</span>
              <WordLine line={item.star} py={py && !shown} />
            </div>
          ) : null}
        </div>
      )}

      <div className={`hsk-options${picture ? " is-pics" : ""}${wide ? " is-wide" : ""}${item.tag === "R3" ? " is-bank" : ""}`} role="group" aria-label="Choose one. 选一个">
        {item.options.map((option, i) => {
          const state = shown ? (i === item.answer ? " ok" : i === chosen ? " bad" : " off") : chosen === i ? " picked" : "";
          return (
            <button key={option} type="button" className={`choice${state}`} data-option={i} disabled={shown} aria-pressed={mock ? chosen === i : undefined} aria-label={picture ? `${LETTER[i]}: ${describe(option)}` : undefined} onClick={() => onChoose(i)}>
              <i aria-hidden="true">{LETTER[i]}</i>
              {picture ? <Picture of={option} /> : <WordLine line={item.optionLines![i]!} py={(py || (silent && listening)) && !shown} />}
            </button>
          );
        })}
      </div>

      {!mock && !shown && !(listening && picture) ? (
        <button type="button" className="quiet-link" id="hsk-pinyin" aria-pressed={py} onClick={() => setPy((on) => !on)}>
          <Both en={py ? "Hide pinyin" : "Show pinyin"} zh={`${py ? "隐藏拼音" : "显示拼音"}（the exam has none）`} />
        </button>
      ) : null}
    </motion.section>
  );
}

/** Characters, then pinyin, then English, then the reason. Under a practice item once it is answered. */
export function QuizVerdict({ item, right, voice, onNext, next = "Next", nextZh = "下一题" }: { item: QuizItem; right: boolean; voice: VoiceTurn; onNext: () => void; next?: string; nextZh?: string }) {
  // Lines put together for one item have no clip.
  const canHear = item.tag !== "R3" && item.tag !== "R4" && !item.id.startsWith("R1:pair");
  return (
    <motion.div className={right ? "verdict is-right" : "verdict is-wrong"} id="verdict" role="status" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
      <p className="verdict-head">
        <Two en={right ? "Right" : "Not this time"} zh={right ? "对了" : "再接再厉"} />
        {right ? null : <TagChip tag={item.tag} />}
      </p>
      <div className="verdict-line">
        <AnswerLines item={item} />
        <p className="verdict-tip">{item.explanation}</p>
      </div>
      <div className="play-acts">
        {canHear ? <HearButton voice={voice} zh={item.line.zh} id="verdict-hear" /> : null}
        <button type="button" className="act primary" id="verdict-next" onClick={onNext}>
          <Two en={next} zh={nextZh} />
        </button>
      </div>
    </motion.div>
  );
}

/** The line and its answer, read in full. */
export function AnswerLines({ item }: { item: QuizItem }) {
  const answer = item.optionLines?.[item.answer];
  return (
    <>
      <WordLine line={item.line} py fill={item.tag === "R3" ? item.options[item.answer] : undefined} />
      <p className="verdict-mean">{item.line.en}</p>
      {item.star ? (
        <>
          <div className="hsk-star">
            <span aria-hidden="true">★</span>
            <WordLine line={item.star} py />
          </div>
          <p className="verdict-mean">{item.star.en}</p>
        </>
      ) : null}
      {answer && item.tag !== "R3" ? (
        <div className="hsk-answer">
          <span aria-hidden="true">→</span>
          <div>
            <WordLine line={answer} py />
            {answer.en ? <p className="verdict-mean">{answer.en}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
