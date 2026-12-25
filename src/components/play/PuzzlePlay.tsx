import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { rememberLine } from "../../coach/memory";
import { useVoiceTurn, type SayResult } from "../../coach/useVoiceTurn";
import { IncenseTimer } from "../../motion/IncenseTimer";
import { InkBurst } from "../../motion/InkBurst";
import { RollNumber } from "../../motion/RollNumber";
import type { Lang } from "../../practice/types";
import { dailyFor } from "../../puzzles/daily";
import { makePuzzle, nextPuzzle, type Puzzle } from "../../puzzles/puzzles";
import {
  FREE_RATED_PER_DAY,
  START_RATING,
  afterDaily,
  afterRated,
  afterRunEnd,
  afterRunStart,
  dailyChain,
  ratedLeft,
  ratingChange,
  readPuzzles,
  runsLeft,
  todayKey,
  updatePuzzles,
  usePuzzles,
} from "../../puzzles/store";
import { STEP_PUZZLES, placeOf } from "../../puzzles/trail";
import { usePlus } from "../../plus/store";
import { buyLabel } from "../../plus/terms";
import { trialOffer } from "../../plus/trial";
import { playVictory } from "../../speech/victory";
import { buzz, flipSound, stampSound } from "../../ui/feedback";
import { readPrefs } from "../../ui/prefs";
import { CatFigure } from "../CatFigure";
import { ChainLine } from "../ChainLine";
import { SealStamp } from "../SealStamp";
import { PuzzleCard } from "./PuzzleCard";
import { SayLine } from "./SayLine";
import { Stage } from "./Stage";
import { StepDots, TrailPlay } from "./TrailPlay";
import { Both, One, Two } from "../../ui/first";

export type PuzzleMode = "rated" | "run" | "daily" | "tones";
type Props = { mode: PuzzleMode; lang: Lang; plus: boolean; onClose: () => void; onPlus: () => void };

function cheer(right: boolean) {
  if (right) {
    buzz("stamp");
    if (readPrefs().feedback) playVictory();
  } else buzz("soft");
}

export function PuzzlePlay(props: Props) {
  if (props.mode === "run") return <IncenseRun {...props} />;
  if (props.mode === "daily") return <DailyPlay {...props} />;
  if (props.mode === "tones") return <TonesPlay {...props} />;
  return <TrailPlay {...props} />;
}

/** What the answer was, under the puzzle. */
function Verdict({ puzzle, right, change, voice, onNext, next }: { puzzle: Puzzle; right: boolean; change?: number; voice: ReturnType<typeof useVoiceTurn>; onNext: () => void; next: { en: string; zh: string } }) {
  const tip = puzzle.kind === "twin" ? puzzle.tip : undefined;
  const saysBack = puzzle.kind === "reply";
  return (
    <motion.div className={right ? "verdict is-right" : "verdict is-wrong"} id="verdict" role="status" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
      <p className="verdict-head">
        <Two en={right ? "Right" : "Not this time"} zh={right ? "对了" : "再接再厉"} gap />
        {change !== undefined ? <span className="verdict-change">{change > 0 ? `+${change}` : change === 0 ? "0" : `−${-change}`}</span> : null}
      </p>
      <div className="verdict-line">
        <SayLine lang={puzzle.lang} text={puzzle.answer.text} py={puzzle.answer.py} />
        <p className="verdict-mean">{puzzle.answer.meaning}</p>
        {tip ? (
          <p className="verdict-tip">
            <Both en={tip.en} zh={tip.zh} />
          </p>
        ) : null}
      </div>
      <div className="play-acts">
        {saysBack ? null : (
          <button type="button" className="act ghost" id="verdict-hear" onClick={() => voice.hear({ lang: puzzle.lang, text: puzzle.answer.text, clip: puzzle.clip })}>
            <Two en="Hear it" zh="听一听" />
          </button>
        )}
        <button type="button" className="act primary" id="verdict-next" onClick={onNext}>
          <Two en={next.en} zh={next.zh} />
        </button>
      </div>
    </motion.div>
  );
}

/* ---------- Rated puzzles ---------- */

type RatedProps = Props & { /** Four right answers: a step of the trail is cleared. */ onStep: (step: number) => void; onTrial: () => void };

export function RatedPlay({ lang, plus, onClose, onPlus, onStep, onTrial }: RatedProps) {
  const record = usePuzzles(lang);
  const trial = trialOffer(usePlus().offers);
  const voice = useVoiceTurn();
  const [puzzle, setPuzzle] = useState<Puzzle>(() => nextPuzzle(lang, record.rating, Math.random, record.recent, plus));
  const [result, setResult] = useState<boolean | null>(null);
  const [change, setChange] = useState(0);
  const [burst, setBurst] = useState(0);
  const [out, setOut] = useState(() => ratedLeft(record, todayKey(), plus) <= 0);
  const left = ratedLeft(record, todayKey(), plus);

  const answer = (right: boolean) => {
    const before = readPuzzles()[lang];
    setChange(ratingChange(before, puzzle.rating, right));
    updatePuzzles(lang, (r) => afterRated(r, puzzle, right, todayKey()));
    // A line that went wrong here comes back in the coach's warm-up.
    if (!right && puzzle.index !== null) rememberLine(lang, puzzle.index, "miss");
    setResult(right);
    cheer(right);
    if (right) setBurst((n) => n + 1);
  };
  const next = () => {
    voice.quiet();
    flipSound();
    const now = readPuzzles()[lang];
    const place = placeOf(now);
    if (result === true && place.done === 0) {
      onStep(place.step - 1);
      return;
    }
    if (ratedLeft(now, todayKey(), plus) <= 0) {
      setOut(true);
      return;
    }
    setResult(null);
    setPuzzle(nextPuzzle(lang, now.rating, Math.random, now.recent, plus));
  };

  // The answer that clears a step still belongs to it.
  const place = placeOf(record);
  const full = result === true && place.done === 0;

  return (
    <Stage
      id="puzzle-play"
      label="Puzzles. 解题"
      onClose={onClose}
      top={
        <p className="rating-pill">
          <RollNumber value={record.rating} id="play-rating" />{" "}
          <small>
            <One en="rating" zh="等级分" />
          </small>
          {out ? null : <StepDots done={full ? STEP_PUZZLES : place.done} />}
        </p>
      }
      side={plus || out ? null : <span className="left-chip" id="rated-left"><One en={`${left} left`} zh={`剩 ${left} 题`} /></span>}
      foot={!out && result !== null ? <Verdict puzzle={puzzle} right={result} change={change} voice={voice} onNext={next} next={{ en: "Next", zh: "下一题" }} /> : null}
    >
      {out ? (
        <EndCard mood="happy" title="That's today's free puzzles." zh="今天的免费题做完了。">
          <p>
            <Both en={<>{FREE_RATED_PER_DAY} new ones come tomorrow. The daily puzzle, the warm-up, and every practice line stay open.</>} zh={<>明天再来 {FREE_RATED_PER_DAY} 题。每日一题、教练热身和全部练习句随时可用。</>} />
          </p>
          <div className="play-acts">
            {trial ? (
              <button type="button" className="press is-red" id="out-trial" onClick={onTrial}>
                <One en={buyLabel(trial).en} zh={buyLabel(trial).zh} />
              </button>
            ) : (
              <button type="button" className="act ghost" onClick={onPlus}>
                <Two en="Echo Plus" zh="不限题数" />
              </button>
            )}
            <button type="button" className="act primary" onClick={onClose}>
              <Two en="Done" zh="好的" />
            </button>
          </div>
        </EndCard>
      ) : (
        <>
          <Flip id={puzzle.id}>
            <PuzzleCard puzzle={puzzle} voice={voice} result={result} onAnswer={answer} />
          </Flip>
          <InkBurst burst={burst} />
          {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
        </>
      )}
    </Stage>
  );
}

function Flip({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={id} className="flip" initial={{ opacity: 0, x: 46, rotate: 1.2 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, x: -46, rotate: -1.2 }} transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

function EndCard({ mood, title, zh, children, stamp }: { mood: "happy" | "idle" | "oops"; title: string; zh: string; children: React.ReactNode; stamp?: boolean }) {
  return (
    <motion.section className="end-card" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}>
      <div className="end-cat">
        <CatFigure mood={mood} variant="peek" />
        {stamp ? <SealStamp kind="clear" /> : null}
      </div>
      <h2>
        <Both en={title} zh={zh} />
      </h2>
      {children}
    </motion.section>
  );
}

/* ---------- Tone trainer ---------- */

const TONE_ROUNDS = 10;

/** Ten tone questions, easy ones first. No rating and no limit: this is where Chinese starts. */
function TonesPlay({ lang, onClose }: Props) {
  const voice = useVoiceTurn();
  const deal = useCallback(() => {
    const seen = new Set<string>();
    const out: Puzzle[] = [];
    for (let tries = 0; out.length < TONE_ROUNDS && tries < 200; tries++) {
      const made = makePuzzle(out.length % 3 === 2 ? "twin" : "tone", lang, Math.random);
      if (seen.has(made.id)) continue;
      seen.add(made.id);
      out.push(made);
    }
    return out;
  }, [lang]);
  const [puzzles, setPuzzles] = useState(deal);
  const [at, setAt] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [burst, setBurst] = useState(0);
  const result = results[at] ?? null;
  const puzzle = puzzles[at];
  const right = results.filter(Boolean).length;
  const answer = (ok: boolean) => {
    setResults([...results, ok]);
    cheer(ok);
    if (ok) setBurst((n) => n + 1);
  };
  const next = () => {
    voice.quiet();
    flipSound();
    if (at + 1 >= puzzles.length) {
      stampSound();
      buzz("stamp");
    }
    setAt(at + 1);
  };
  return (
    <Stage
      id="puzzle-play"
      label="Tone trainer. 声调小课"
      onClose={onClose}
      top={
        puzzle ? (
          <ol className="dots" aria-label={`Question ${at + 1} of ${puzzles.length}`}>
            {puzzles.map((p, i) => (
              <li key={p.id} className={`${results[i] === undefined ? "" : results[i] ? "clear" : "miss"}${i === at ? " on" : ""}`.trim() || undefined} />
            ))}
          </ol>
        ) : (
          <p className="play-name">
            <Two en="Tone trainer" zh="声调小课" gap />
          </p>
        )
      }
      foot={puzzle && result !== null ? <Verdict puzzle={puzzle} right={result} voice={voice} onNext={next} next={{ en: "Next", zh: "下一题" }} /> : null}
    >
      {puzzle ? (
        <Flip id={puzzle.id}>
          <PuzzleCard puzzle={puzzle} voice={voice} result={result} onAnswer={answer} />
        </Flip>
      ) : (
        <EndCard mood="happy" title={`${right} of ${puzzles.length} right`} zh={`${puzzles.length} 题答对 ${right} 题`} stamp={right >= 8}>
          <div className="play-acts">
            <button
              type="button"
              className="act ghost"
              id="tones-again"
              onClick={() => {
                setPuzzles(deal());
                setResults([]);
                setAt(0);
              }}
            >
              <Two en="Ten more" zh="再来十题" />
            </button>
            <button type="button" className="act primary" id="tones-done" onClick={onClose}>
              <Two en="Done" zh="好的" />
            </button>
          </div>
        </EndCard>
      )}
      <InkBurst burst={burst} />
    </Stage>
  );
}

/* ---------- One incense ---------- */

export const RUN_MS = 180_000;
export const RUN_MISSES = 3;

function IncenseRun({ lang, plus, onClose, onPlus }: Props) {
  const record = usePuzzles(lang);
  const voice = useVoiceTurn();
  const [phase, setPhase] = useState<"ready" | "on" | "over">("ready");
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [result, setResult] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [left, setLeft] = useState(RUN_MS);
  const [bestBefore, setBestBefore] = useState(record.runBest);
  const [burst, setBurst] = useState(0);
  const recent = useRef<string[]>([]);
  const canStart = runsLeft(record, todayKey(), plus) > 0;

  const deal = useCallback(
    (solved: number) => {
      const made = nextPuzzle(lang, START_RATING - 220 + solved * 45, Math.random, recent.current, plus);
      recent.current = [...recent.current, made.id].slice(-24);
      setResult(null);
      setPuzzle(made);
    },
    [lang, plus],
  );

  const start = () => {
    setBestBefore(readPuzzles()[lang].runBest);
    updatePuzzles(lang, (r) => afterRunStart(r, todayKey()));
    recent.current = [];
    setScore(0);
    setMisses(0);
    setLeft(RUN_MS);
    setPhase("on");
    deal(0);
  };

  // The stick burns only while a question is open, and not while the app is in the background.
  const burning = phase === "on" && result === null;
  useEffect(() => {
    if (!burning) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const step = Math.min(300, now - last);
      last = now;
      setLeft((ms) => Math.max(0, ms - step));
    }, 100);
    return () => window.clearInterval(id);
  }, [burning]);

  const { quiet } = voice;
  const finish = useCallback(
    (total: number) => {
      quiet();
      updatePuzzles(lang, (r) => afterRunEnd(r, total));
      setPhase("over");
      stampSound();
      buzz("stamp");
      if (total > 0) setBurst((n) => n + 1);
    },
    [lang, quiet],
  );
  useEffect(() => {
    if (phase === "on" && left <= 0) finish(score);
  }, [finish, left, phase, score]);

  const after = useRef(0);
  useEffect(() => () => window.clearTimeout(after.current), []);
  const answer = (right: boolean) => {
    if (!puzzle || result !== null) return;
    voice.quiet();
    setResult(right);
    const total = score + (right ? 1 : 0);
    const bad = misses + (right ? 0 : 1);
    setScore(total);
    setMisses(bad);
    if (right) {
      buzz("tick");
      stampSound();
    } else {
      buzz("soft");
      if (puzzle.index !== null) rememberLine(lang, puzzle.index, "miss");
    }
    after.current = window.setTimeout(() => (bad >= RUN_MISSES ? finish(total) : deal(total)), right ? 520 : 1900);
  };

  const seconds = Math.ceil(left / 1000);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <Stage
      id="puzzle-play"
      label="One incense. 一炷香"
      onClose={() => {
        if (phase === "on") updatePuzzles(lang, (r) => afterRunEnd(r, score));
        onClose();
      }}
      top={
        phase === "on" ? (
          <IncenseTimer left={left / RUN_MS} label={`${clock} left`} />
        ) : (
          <p className="play-name">
            <Two en="One incense" zh="一炷香" gap />
          </p>
        )
      }
      side={
        phase === "on" ? (
          <span className="run-score" id="run-score">
            <RollNumber value={score} />
          </span>
        ) : null
      }
    >
      {phase === "ready" ? (
        <EndCard mood="idle" title="One stick of incense" zh="一炷香的工夫">
          <IncenseTimer left={0.82} label="Three minutes" />
          <p>
            <Both en={<>Three minutes. Answer as many as you can. {RUN_MISSES} misses put it out.</>} zh={<>三分钟，能答多少答多少，错 {RUN_MISSES} 次就结束。</>} />
          </p>
          {canStart ? (
            <button type="button" className="act primary" id="run-start" onClick={start}>
              <Two en="Light it" zh="点香" />
            </button>
          ) : (
            <NoRuns onPlus={onPlus} onClose={onClose} />
          )}
        </EndCard>
      ) : null}
      {phase === "on" && puzzle ? (
        <>
          <p className="run-row">
            <span>{clock}</span>
            <span className="paws" aria-label={`${RUN_MISSES - misses} misses left. 还能错 ${RUN_MISSES - misses} 次`}>
              {Array.from({ length: RUN_MISSES }, (_, i) => (
                <Paw key={i} on={i < RUN_MISSES - misses} />
              ))}
            </span>
          </p>
          <Flip id={puzzle.id}>
            <PuzzleCard puzzle={puzzle} voice={voice} result={result} onAnswer={answer} />
          </Flip>
          {result === false ? (
            <div className="run-answer" role="status">
              <SayLine lang={lang} text={puzzle.answer.text} py={puzzle.answer.py} />
              <p>{puzzle.answer.meaning}</p>
            </div>
          ) : null}
        </>
      ) : null}
      {phase === "over" ? (
        <EndCard mood={score > 0 ? "happy" : "idle"} title={score > bestBefore ? "New best!" : "Time's up."} zh={score > bestBefore ? "新纪录！" : "香燃尽了。"} stamp={score > bestBefore}>
          <p className="big-score" id="run-total">
            <RollNumber value={score} />{" "}
            <small>
              <One en="right" zh="答对" />
            </small>
          </p>
          <p>
            <Both en={<>Your best: {Math.max(bestBefore, score)}</>} zh={<>最好成绩 {Math.max(bestBefore, score)}</>} />
          </p>
          {runsLeft(record, todayKey(), plus) > 0 ? (
            <div className="play-acts">
              <button type="button" className="act ghost" onClick={onClose}>
                <Two en="Done" zh="好的" />
              </button>
              <button type="button" className="act primary" id="run-again" onClick={start}>
                <Two en="Light another" zh="再点一炷" />
              </button>
            </div>
          ) : (
            <NoRuns onPlus={onPlus} onClose={onClose} />
          )}
        </EndCard>
      ) : null}
      <InkBurst burst={burst} size={1.3} />
    </Stage>
  );
}

function NoRuns({ onPlus, onClose }: { onPlus: () => void; onClose: () => void }) {
  return (
    <>
      <p>
        <Both en="Your next free stick is tomorrow." zh="明天可以再点一炷。" />
      </p>
      <div className="play-acts">
        <button type="button" className="act ghost" onClick={onPlus}>
          <Two en="Echo Plus" zh="不限次数" />
        </button>
        <button type="button" className="act primary" onClick={onClose}>
          <Two en="Done" zh="好的" />
        </button>
      </div>
    </>
  );
}

function Paw({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" className={on ? "paw on" : "paw"} aria-hidden="true">
      <path d="M12 12c3.2 0 6 2.6 6 5.4 0 2-1.6 3-3.2 2.6-1.8-.5-3.8-.5-5.6 0C7.6 20.4 6 19.4 6 17.4 6 14.6 8.8 12 12 12Z" />
      <circle cx="5" cy="11" r="2.2" />
      <circle cx="9.2" cy="6.6" r="2.3" />
      <circle cx="14.8" cy="6.6" r="2.3" />
      <circle cx="19" cy="11" r="2.2" />
    </svg>
  );
}

/* ---------- Daily puzzle ---------- */

function DailyPlay({ lang, onClose }: Props) {
  const record = usePuzzles(lang);
  const voice = useVoiceTurn();
  const [today] = useState(() => todayKey());
  const [daily] = useState(() => dailyFor(lang, today));
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);
  const [said, setSaid] = useState<SayResult | null>(null);
  const [burst, setBurst] = useState(0);
  const puzzle = step === 0 ? daily.ear : daily.order;

  const answer = (right: boolean) => {
    setResult(right);
    cheer(right);
    if (right) setBurst((n) => n + 1);
    else if (daily.line.index !== null) rememberLine(lang, daily.line.index, "miss");
  };
  const next = () => {
    voice.quiet();
    flipSound();
    if (result) setStep((n) => (n === 0 ? 1 : 2));
    else setRound((n) => n + 1);
    setResult(null);
  };
  const finish = () => {
    voice.quiet();
    updatePuzzles(lang, (r) => afterDaily(r, today));
    setStep(3);
    stampSound();
    buzz("stamp");
    setBurst((n) => n + 1);
  };
  const say = () => {
    voice.say({ lang, text: daily.line.text }, (got) => {
      setSaid(got);
      if (daily.line.index !== null) rememberLine(lang, daily.line.index, got.outcome);
      if (got.outcome === "clear") finish();
    });
  };
  const chain = dailyChain(record.dailyDays, today);

  return (
    <Stage
      id="puzzle-play"
      label="Daily puzzle. 每日一题"
      onClose={onClose}
      top={
        <ol className="steps" aria-label={`Step ${Math.min(step + 1, 3)} of 3`}>
          {[["Hear", "听"], ["Build", "排"], ["Say", "说"]].map(([name, zh], i) => (
            <li key={name} className={i < step ? "done" : i === step ? "on" : undefined}>
              <One en={name} zh={zh} />
            </li>
          ))}
        </ol>
      }
      foot={
        step < 2 && result !== null ? (
          result ? (
            <Verdict puzzle={puzzle} right voice={voice} onNext={next} next={{ en: "Next step", zh: "下一步" }} />
          ) : (
            <motion.div className="verdict is-wrong" id="verdict" role="status" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
              <p className="verdict-head">
                <Two en="Not yet" zh="还差一点" gap />
              </p>
              <div className="play-acts">
                <button type="button" className="act primary" id="verdict-next" onClick={next}>
                  <Two en="Try again" zh="再试一次" />
                </button>
              </div>
            </motion.div>
          )
        ) : null
      }
    >
      {step < 2 ? (
        <Flip id={`${step}-${round}`}>
          <PuzzleCard puzzle={puzzle} voice={voice} result={result} onAnswer={answer} />
        </Flip>
      ) : null}
      {step === 2 ? (
        <Flip id="say">
          <section className="puzzle puzzle-say">
            <p className="puzzle-kind">
              <b>Say it</b>
              <span>说出来</span>
            </p>
            <h2 className="puzzle-ask">
              <Both en="Now say the whole line." zh="现在把整句说出来。" />
            </h2>
            <div className="say-cat">
              <CatFigure variant="peek" level={voice.level} mood={voice.phase === "listening" ? "listen" : voice.phase === "thinking" ? "think" : voice.phase === "speaking" ? "talk" : said ? "oops" : "idle"} />
            </div>
            <SayLine lang={lang} text={daily.line.text} py={daily.line.py} marks={said?.marks} />
            <p className="puzzle-meaning">{daily.line.meaning}</p>
            {said ? (
              <p className="play-note" role="status">
                {said.outcome === "recognition_fail" ? <Both en="The microphone may have misheard. Try once more." zh="可能没听清，再说一次。" /> : <Both en="Close. Listen once, then say it again." zh="很接近了，听一遍再说。" />}
              </p>
            ) : null}
            {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
            <div className="play-acts">
              <button type="button" className="act ghost" id="daily-hear" disabled={voice.phase === "listening" || voice.phase === "thinking"} onClick={() => voice.hear({ lang, text: daily.line.text, clip: daily.line.clip })}>
                <Two en="Hear it" zh="听一听" />
              </button>
              <button type="button" className={voice.phase === "listening" ? "act primary live" : "act primary"} id="daily-say" disabled={voice.phase === "thinking"} onClick={say}>
                <Two en={voice.phase === "listening" ? "Listening…" : voice.phase === "thinking" ? "Checking…" : "Say it"} zh={voice.phase === "listening" ? "在听" : voice.phase === "thinking" ? "在核对" : "说一说"} />
              </button>
            </div>
            <button type="button" className="quiet-link" id="daily-skip" onClick={finish}>
              <Both en="Can't talk now. Finish without it." zh="现在不方便说话，直接完成" />
            </button>
          </section>
        </Flip>
      ) : null}
      {step === 3 ? (
        <EndCard mood="happy" title="Daily puzzle done" zh="今日一题完成" stamp>
          <SayLine lang={lang} text={daily.line.text} py={daily.line.py} />
          <p className="puzzle-meaning">{daily.line.meaning}</p>
          <ChainLine days={chain} id="daily-chain" />
          <button type="button" className="act primary" id="daily-done" onClick={onClose}>
            <Two en="Done" zh="明天见" />
          </button>
        </EndCard>
      ) : null}
      <InkBurst burst={burst} />
    </Stage>
  );
}
