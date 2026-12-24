import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { VoiceTurn } from "../../coach/useVoiceTurn";
import { ToneCurve } from "../../motion/ToneCurve";
import { KIND_LABEL, orderIsRight, withoutTone, type Choice, type ChoicePuzzle, type OrderPuzzle, type Puzzle, type TonePuzzle } from "../../puzzles/puzzles";
import { buzz } from "../../ui/feedback";
import { CatFigure } from "../CatFigure";
import { SayLine } from "./SayLine";
import { Both, Two } from "../../ui/first";

type Props = {
  puzzle: Puzzle;
  voice: VoiceTurn;
  /** Null until answered. */
  result: boolean | null;
  onAnswer: (right: boolean) => void;
};

const ASK: Record<Puzzle["kind"], { en: string; zh: string }> = {
  order: { en: "Put the words in order.", zh: "把词排成一句话。" },
  ear: { en: "Which line did you hear?", zh: "你听到的是哪一句？" },
  gap: { en: "Which word is missing?", zh: "少了哪个词？" },
  tone: { en: "What tone is the marked syllable?", zh: "标出来的字是第几声？" },
  twin: { en: "One sound is different. Which did you hear?", zh: "只差一个音，你听到的是哪一句？" },
  reply: { en: "What would you say back?", zh: "你会怎么回答？" },
};

export function PuzzleCard({ puzzle, voice, result, onAnswer }: Props) {
  const listens = puzzle.kind === "ear" || puzzle.kind === "twin" || puzzle.kind === "tone" || puzzle.kind === "reply";
  const { hear } = voice;

  // The recording is the question here, so it plays by itself once.
  useEffect(() => {
    if (!listens) return;
    const text = puzzle.kind === "reply" ? (puzzle.prompt?.text ?? "") : puzzle.answer.text;
    const wait = window.setTimeout(() => hear({ lang: puzzle.lang, text, clip: puzzle.clip }), 260);
    return () => window.clearTimeout(wait);
  }, [hear, listens, puzzle]);

  return (
    <section className={`puzzle puzzle-${puzzle.kind}`} data-kind={puzzle.kind} data-result={result === null ? undefined : result ? "right" : "wrong"}>
      <p className="puzzle-kind">
        <b>{KIND_LABEL[puzzle.kind].en}</b>
        <span>{KIND_LABEL[puzzle.kind].zh}</span>
      </p>
      <h2 className="puzzle-ask">
        <Both en={ASK[puzzle.kind].en} zh={ASK[puzzle.kind].zh} />
      </h2>
      {listens ? <Listen puzzle={puzzle} voice={voice} result={result} /> : null}
      {puzzle.kind === "order" ? <OrderBoard puzzle={puzzle} result={result} onAnswer={onAnswer} /> : null}
      {puzzle.kind === "tone" ? <ToneBoard puzzle={puzzle} result={result} onAnswer={onAnswer} /> : null}
      {puzzle.kind === "gap" ? <GapLine puzzle={puzzle} result={result} /> : null}
      {puzzle.kind === "ear" || puzzle.kind === "gap" || puzzle.kind === "twin" || puzzle.kind === "reply" ? (
        <Choices puzzle={puzzle} result={result} onAnswer={onAnswer} />
      ) : null}
    </section>
  );
}

/** The cat says the clip. Tap it to hear again. */
function Listen({ puzzle, voice, result }: { puzzle: Puzzle; voice: VoiceTurn; result: boolean | null }) {
  const talking = voice.phase === "speaking";
  const text = puzzle.kind === "reply" ? (puzzle.prompt?.text ?? "") : puzzle.answer.text;
  const play = (rate: number) => voice.hear({ lang: puzzle.lang, text, clip: puzzle.clip }, { rate });
  const reply = puzzle.kind === "reply" ? puzzle.prompt : undefined;
  return (
    <div className="listen">
      <button type="button" className={talking ? "listen-cat is-on" : "listen-cat"} id="puzzle-hear" onClick={() => play(1)} aria-label="Hear it again. 再听一遍">
        <CatFigure variant="peek" mood={result === null ? (talking ? "talk" : "idle") : result ? "happy" : "oops"} level={voice.level} />
        <span className="waves" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.i key={i} animate={{ scaleY: talking ? 0.35 + voice.level * (1.2 - Math.abs(2 - i) * 0.3) : 0.25 }} transition={{ duration: 0.09 }} />
          ))}
        </span>
      </button>
      {reply ? (
        <div className="bubble them">
          <SayLine lang={puzzle.lang} text={reply.text ?? ""} py={reply.py} />
          {result !== null ? <p className="bubble-mean">{reply.meaning}</p> : null}
        </div>
      ) : null}
      <button type="button" className="slow-chip" onClick={() => play(0.75)}>
        <Both en="Slowly" zh="慢一点" />
      </button>
    </div>
  );
}

/* ---------- Build it ---------- */

function OrderBoard({ puzzle, result, onAnswer }: { puzzle: OrderPuzzle; result: boolean | null; onAnswer: (right: boolean) => void }) {
  const calm = Boolean(useReducedMotion());
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => setPicked([]), [puzzle]);
  const locked = result !== null;
  const tile = (id: string) => puzzle.tiles.find((t) => t.id === id)!;
  const word = (id: string) => tile(id).text;
  const full = picked.length === puzzle.solution.length;
  const move = (id: string) => {
    if (locked) return;
    buzz("tick");
    setPicked((now) => (now.includes(id) ? now.filter((x) => x !== id) : now.length < puzzle.solution.length ? [...now, id] : now));
  };
  const face = (id: string, state?: string) => {
    const t = tile(id);
    return (
      <motion.button
        key={id}
        type="button"
        layoutId={calm ? undefined : `${puzzle.id}-${id}`}
        layout={!calm}
        className={state ? `tile ${state}` : "tile"}
        onClick={() => move(id)}
        disabled={locked}
        whileTap={calm ? undefined : { scale: 0.93, rotate: -2 }}
        transition={{ type: "spring", stiffness: 520, damping: 34 }}
        data-tile={id}
      >
        {t.py ? (
          <>
            <b>{t.py}</b>
            <small lang="zh-CN">{t.text}</small>
          </>
        ) : (
          <b>{t.text}</b>
        )}
      </motion.button>
    );
  };
  return (
    <LayoutGroup id={puzzle.id}>
      <p className="puzzle-meaning">{puzzle.answer.meaning}</p>
      <div className="tray" aria-label="Your line. 你的句子">
        {picked.map((id, i) => face(id, locked ? (word(id) === word(puzzle.solution[i]!) ? "ok" : "bad") : undefined))}
        {Array.from({ length: puzzle.solution.length - picked.length }, (_, i) => (
          <i key={`slot${i}`} className="slot" aria-hidden="true" />
        ))}
      </div>
      <div className="bank" aria-label="Words to use. 可以用的词">
        {puzzle.tiles.filter((t) => !picked.includes(t.id)).map((t) => face(t.id))}
      </div>
      {puzzle.tiles.length > puzzle.solution.length && !locked ? (
        <p className="puzzle-note">
          <Both en="Two words do not belong." zh="有两个词用不上。" />
        </p>
      ) : null}
      {!locked ? (
        <button type="button" className="act primary puzzle-check" id="puzzle-check" disabled={!full} onClick={() => onAnswer(orderIsRight(puzzle, picked))}>
          <Two en="Check" zh="看看对不对" />
        </button>
      ) : null}
    </LayoutGroup>
  );
}

/* ---------- Choices ---------- */

function GapLine({ puzzle, result }: { puzzle: ChoicePuzzle; result: boolean | null }) {
  const right = puzzle.choices.find((c) => c.id === puzzle.correct)!;
  const p = puzzle.prompt ?? {};
  const hole = <span className={result === null ? "hole" : "hole is-filled"}>{result === null ? <span className="sr-only">missing word 缺的词</span> : right.text}</span>;
  return (
    <div className="gap-line">
      {puzzle.lang === "zh" ? (
        <>
          <p className="sentence pinyin" lang="zh-Latn">
            {p.beforePy} {hole} {p.afterPy}
          </p>
          <p className="say-hanzi" lang="zh-CN">
            {p.before}
            <span className="hole-zh">{result === null ? "＿＿" : right.sub}</span>
            {p.after}
          </p>
        </>
      ) : (
        <p className="sentence" lang="en-US">
          {p.before} {hole}
          {p.after}
        </p>
      )}
      <p className="puzzle-meaning">{p.meaning}</p>
    </div>
  );
}

function Choices({ puzzle, result, onAnswer }: { puzzle: ChoicePuzzle; result: boolean | null; onAnswer: (right: boolean) => void }) {
  const calm = Boolean(useReducedMotion());
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => setChosen(null), [puzzle]);
  const choose = (choice: Choice) => {
    if (result !== null || chosen) return;
    setChosen(choice.id);
    onAnswer(choice.id === puzzle.correct);
  };
  return (
    <div className={`choices choices-${puzzle.kind}`} role="group" aria-label="Answers. 选项">
      {puzzle.choices.map((choice, i) => {
        const state = result === null ? "" : choice.id === puzzle.correct ? " ok" : choice.id === chosen ? " bad" : " off";
        return (
          <motion.button
            key={`${puzzle.id}-${choice.id}`}
            type="button"
            className={`choice${state}`}
            data-choice={choice.id}
            disabled={result !== null}
            onClick={() => choose(choice)}
            initial={calm ? false : { opacity: 0, y: 16 }}
            animate={state === " bad" && !calm ? { opacity: 1, y: 0, x: [0, -9, 8, -5, 0] } : { opacity: 1, y: 0, x: 0 }}
            transition={state === " bad" ? { duration: 0.36 } : { type: "spring", stiffness: 380, damping: 28, delay: calm ? 0 : i * 0.05 }}
            whileTap={calm ? undefined : { scale: 0.97 }}
          >
            <b lang={puzzle.lang === "zh" ? "zh-Latn" : "en-US"}>{choice.text}</b>
            {choice.sub ? <small>{choice.sub}</small> : null}
          </motion.button>
        );
      })}
    </div>
  );
}

/* ---------- Which tone? ---------- */

const TONE_NAME = {
  1: { en: "High, flat", zh: "一声 · 平" },
  2: { en: "Rising", zh: "二声 · 升" },
  3: { en: "Low dip", zh: "三声 · 弯" },
  4: { en: "Falling", zh: "四声 · 降" },
} as const;

function ToneBoard({ puzzle, result, onAnswer }: { puzzle: TonePuzzle; result: boolean | null; onAnswer: (right: boolean) => void }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const asked = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    setChosen(null);
    asked.current?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [puzzle]);
  return (
    <>
      <p className="tone-line" lang="zh-Latn">
        {puzzle.syllables.map((syl, i) => {
          const ask = i === puzzle.ask;
          return (
            <span key={i} ref={ask ? asked : undefined} className={ask ? "tone-syl is-ask" : "tone-syl"} data-t={ask && result !== null ? puzzle.correct : undefined}>
              <b>{ask && result === null ? withoutTone(syl.text) : syl.text.toLocaleLowerCase("en")}</b>
              <small lang="zh-CN">{syl.char}</small>
            </span>
          );
        })}
      </p>
      <p className="puzzle-meaning">{puzzle.answer.meaning}</p>
      <div className="tones" role="group" aria-label="Tones. 声调">
        {([1, 2, 3, 4] as const).map((tone) => {
          const state = result === null ? "" : tone === puzzle.correct ? " ok" : tone === chosen ? " bad" : " off";
          return (
            <button
              key={`${puzzle.id}-${tone}`}
              type="button"
              className={`tone-choice${state}`}
              data-t={tone}
              data-choice={tone}
              disabled={result !== null}
              onClick={() => {
                if (result !== null || chosen) return;
                setChosen(tone);
                onAnswer(tone === puzzle.correct);
              }}
            >
              <ToneCurve tone={tone} />
              <Two en={TONE_NAME[tone].en} zh={TONE_NAME[tone].zh} />
            </button>
          );
        })}
      </div>
    </>
  );
}
