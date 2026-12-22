import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { COACH_SAY, COURSE_PREVIEW_LINES, coachClipUrl } from "../../coach/content";
import { rememberLine } from "../../coach/memory";
import type { Run, Step } from "../../coach/plan";
import { finishRun } from "../../coach/store";
import { tipsFor } from "../../coach/tips";
import { useVoiceTurn, type SayResult } from "../../coach/useVoiceTurn";
import { InkBurst } from "../../motion/InkBurst";
import { SceneArt } from "../../motion/SceneArt";
import { onAndroid } from "../../plus/store";
import { todayKey } from "../../puzzles/store";
import { buzz, flipSound, stampSound } from "../../ui/feedback";
import { CatFigure, type CatMood } from "../CatFigure";
import { SealStamp } from "../SealStamp";
import { SayLine, type Hint } from "./SayLine";
import { Stage } from "./Stage";

type Props = { run: Run; plus: boolean; onClose: () => void; onPlus: () => void };

type Verdict = "clear" | "partial" | "miss" | "skip";

/** After this many tries, Next is the main button. */
export const MAX_TRIES = 2;

const HINTS: { id: Hint; en: string; zh: string }[] = [
  { id: "all", en: "All", zh: "全部" },
  { id: "half", en: "Half", zh: "一半" },
  { id: "none", en: "Meaning", zh: "只看意思" },
];

const VERDICT: Record<Verdict, { en: string; zh: string }> = {
  clear: { en: "Clear", zh: "很好" },
  partial: { en: "Almost", zh: "加油" },
  miss: { en: "Again", zh: "再练" },
  skip: { en: "Skipped", zh: "跳过" },
};

export function CoachRun({ run, plus, onClose, onPlus }: Props) {
  const voice = useVoiceTurn();
  const { hear, quiet } = voice;
  const [steps, setSteps] = useState<Step[]>(run.steps);
  const [phase, setPhase] = useState<"intro" | "on" | "done">("intro");
  const [at, setAt] = useState(0);
  const [hint, setHint] = useState<Hint>("all");
  const [said, setSaid] = useState<SayResult | null>(null);
  const [tries, setTries] = useState(0);
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});
  const [burst, setBurst] = useState(0);
  const step = steps[at] ?? null;
  const yours = steps.filter((s) => s.who === "you");
  const place = step ? yours.findIndex((s) => s.id === step.id) : -1;
  const scene = run.scene;
  const art = run.scene?.art ?? run.course?.art;

  // What was said so far, so finishing never reads an old render.
  const book = useRef(verdicts);
  const note = useCallback((id: string, verdict: Verdict) => {
    const rank: Record<Verdict, number> = { skip: 0, miss: 1, partial: 2, clear: 3 };
    const old = book.current[id];
    if (old && rank[old] >= rank[verdict]) return;
    book.current = { ...book.current, [id]: verdict };
    setVerdicts(book.current);
  }, []);

  const finish = useCallback(() => {
    quiet();
    const tally = Object.values(book.current);
    const cleared = tally.filter((v) => v === "clear").length;
    // Skipping every line is not a finished run.
    if (tally.some((v) => v !== "skip")) finishRun(run, cleared, todayKey());
    setPhase("done");
    if (cleared > 0) setBurst((n) => n + 1);
    stampSound();
    buzz("stamp");
    const line = COACH_SAY[run.lang === "en" ? "zh" : "en"].done;
    const other = run.lang === "en" ? "zh" : "en";
    hear({ lang: other, text: line, clip: coachClipUrl(other, line) });
  }, [hear, quiet, run]);

  const go = useCallback(
    (to: number) => {
      quiet();
      setSaid(null);
      setTries(0);
      if (to >= steps.length) {
        finish();
        return;
      }
      flipSound();
      setAt(to);
    },
    [finish, quiet, steps.length],
  );

  // One pending move at a time. Closing the screen cancels it.
  const follow = useRef(0);
  useEffect(() => () => window.clearTimeout(follow.current), []);
  const goRef = useRef(go);
  goRef.current = go;

  // On the website, get this run's clips now. The Android app already has them.
  useEffect(() => {
    if (onAndroid()) return;
    for (const clip of new Set(run.steps.map((s) => s.clip))) void fetch(clip).catch(() => undefined);
  }, [run]);

  // The other person talks by themselves, then it is your turn.
  // In a warm-up or a course the coach reads your line first.
  useEffect(() => {
    if (phase !== "on" || !step) return;
    const wait = window.setTimeout(() => {
      if (step.who === "them") {
        hear({ lang: run.lang, text: step.text, clip: step.clip }, { onEnd: () => (follow.current = window.setTimeout(() => goRef.current(at + 1), 420)) });
      } else if (run.kind !== "scene") {
        hear({ lang: run.lang, text: step.text, clip: step.clip });
      }
    }, 380);
    return () => window.clearTimeout(wait);
  }, [at, hear, phase, run.kind, run.lang, step]);

  const begin = () => {
    quiet();
    setPhase("on");
    setAt(0);
  };
  const intro = COACH_SAY[run.lang === "en" ? "zh" : "en"].start;
  const introLang = run.lang === "en" ? "zh" : "en";
  useEffect(() => {
    if (phase !== "intro") return;
    const wait = window.setTimeout(() => hear({ lang: introLang, text: intro, clip: coachClipUrl(introLang, intro) }), 350);
    return () => window.clearTimeout(wait);
  }, [hear, intro, introLang, phase]);

  const say = () => {
    if (!step) return;
    window.clearTimeout(follow.current);
    voice.say({ lang: run.lang, text: step.text }, (got) => {
      setSaid(got);
      if (step.index !== null) rememberLine(run.lang, step.index, got.outcome);
      // The microphone's mistake is not a try.
      if (got.outcome === "recognition_fail") return;
      note(step.id, got.outcome);
      setTries((n) => n + 1);
      if (got.outcome === "clear") {
        setBurst((n) => n + 1);
        stampSound();
        buzz("stamp");
        // Keep a conversation moving.
        if (run.kind === "scene") follow.current = window.setTimeout(() => goRef.current(at + 1), 1700);
      } else buzz("soft");
    });
  };
  const skip = () => {
    if (!step) return;
    note(step.id, "skip");
    go(at + 1);
  };
  const retryMissed = () => {
    const missed = steps.filter((s) => s.who === "you" && verdicts[s.id] !== "clear");
    quiet();
    setSteps(missed);
    setAt(0);
    setSaid(null);
    setTries(0);
    setPhase("on");
  };

  const mood: CatMood =
    voice.phase === "listening" ? "listen" : voice.phase === "thinking" ? "think" : said ? (said.outcome === "clear" ? "happy" : said.outcome === "partial" ? "idle" : "oops") : voice.phase === "speaking" ? "talk" : "idle";
  const busy = voice.phase === "listening" || voice.phase === "thinking";
  const tips = said && (said.outcome === "partial" || said.outcome === "miss") && step ? tipsFor(run.lang, step, said.marks) : [];
  const clear = said?.outcome === "clear";
  const enough = clear || tries >= MAX_TRIES;
  const heard = scene ? steps.slice(Math.max(0, at - 2), at) : [];

  return (
    <Stage
      id="coach-run"
      label={`${run.title}. ${run.zhTitle}`}
      onClose={onClose}
      top={
        phase === "on" ? (
          <ol className="dots" aria-label={`Line ${Math.max(1, place + 1)} of ${yours.length}`}>
            {yours.map((s, i) => {
              const v = verdicts[s.id];
              return <li key={s.id} className={`${v ?? ""}${i === place ? " on" : ""}`.trim() || undefined} />;
            })}
          </ol>
        ) : (
          <p className="play-name">
            <b>{run.title}</b> <small>{run.zhTitle}</small>
          </p>
        )
      }
      foot={
        phase === "on" && step?.who === "you" ? (
          <div className="coach-dock">
            <div className="play-acts">
              <button type="button" className="act ghost" id="coach-hear" disabled={busy} onClick={() => hear({ lang: run.lang, text: step.text, clip: step.clip }, { rate: said && !clear ? 0.75 : 1 })}>
                <b>{said && !clear ? "Hear it slowly" : "Hear it"}</b>
                <small>{said && !clear ? "慢慢听" : "听一听"}</small>
              </button>
              {enough ? (
                <button type="button" className="act primary" id="coach-next" onClick={() => { window.clearTimeout(follow.current); go(at + 1); }}>
                  <b>Next</b>
                  <small>下一句</small>
                </button>
              ) : null}
              {!clear ? (
                <button type="button" className={`act ${enough ? "ghost" : "primary"}${voice.phase === "listening" ? " live" : ""}`} id="coach-say" disabled={voice.phase === "thinking"} onClick={say}>
                  <b>{voice.phase === "listening" ? "Listening…" : voice.phase === "thinking" ? "Checking…" : said ? "Say it again" : "Say it"}</b>
                  <small>{voice.phase === "listening" ? "在听" : voice.phase === "thinking" ? "在核对" : said ? "再说一次" : "说一说"}</small>
                </button>
              ) : null}
            </div>
            <button type="button" className="quiet-link" id="coach-skip" onClick={skip} disabled={busy}>
              Can't talk now. Skip this line. <small>现在不方便说，跳过</small>
            </button>
          </div>
        ) : null
      }
    >
      {phase === "intro" ? (
        <motion.section className="end-card intro-card" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
          {art ? <SceneArt art={art} className="hero-art" /> : null}
          <div className={art ? "end-cat is-small" : "end-cat"}>
            <CatFigure mood={voice.phase === "speaking" ? "talk" : "idle"} level={voice.level} season="scholar" variant="peek" />
          </div>
          <h2>
            {run.title} <small>{run.zhTitle}</small>
          </h2>
          <p>
            {scene ? scene.goal : run.course ? run.course.about : `${run.steps.length} lines. Listen first, then say it.`}{" "}
            <small>{scene ? scene.zhGoal : run.course ? run.course.zhAbout : `${run.steps.length} 句。先听，再说。`}</small>
          </p>
          {run.course && !plus ? (
            <p className="left-note">
              First {COURSE_PREVIEW_LINES} of {run.course.lines.length} lines are free. <small>前 {COURSE_PREVIEW_LINES} 句免费，共 {run.course.lines.length} 句。</small>
            </p>
          ) : null}
          <button type="button" className="act primary" id="coach-begin" onClick={begin}>
            <b>Begin</b>
            <small>开始</small>
          </button>
        </motion.section>
      ) : null}

      {phase === "on" && step ? (
        <div className={scene ? "talk is-scene" : "talk"}>
          {art ? <SceneArt art={art} className="hero-art" /> : null}
          {scene ? (
            <div className="talk-log" aria-live="polite">
              <AnimatePresence initial={false}>
                {heard.map((s) => (
                  <motion.div key={s.id} layout className={`bubble ${s.who}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: s.id === heard[heard.length - 1]?.id ? 1 : 0.55, y: 0 }} exit={{ opacity: 0, height: 0 }}>
                    <SayLine lang={run.lang} text={s.text} py={s.py} />
                    <p className="bubble-mean">{s.meaning}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : null}
          {step.who === "them" ? (
            <motion.div key={step.id} className="bubble them is-now" initial={{ opacity: 0, scale: 0.9, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }}>
              <p className="who">
                {scene?.partner} <small>{scene?.zhPartner}</small>
                <span className="waves" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <motion.i key={i} animate={{ scaleY: voice.phase === "speaking" ? 0.3 + voice.level * (1.1 - i * 0.2) : 0.25 }} transition={{ duration: 0.09 }} />
                  ))}
                </span>
              </p>
              <SayLine lang={run.lang} text={step.text} py={step.py} />
              <p className="bubble-mean">{step.meaning}</p>
            </motion.div>
          ) : (
            <motion.section key={step.id} className={clear ? "your-line is-clear" : "your-line"} id="your-line" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 340, damping: 28 }}>
              <div className="your-top">
                <p className="who">
                  Your turn <small>轮到你了</small>
                  {step.why === "again" ? <em>Bring back 复习</em> : step.why === "new" ? <em>New 新句</em> : null}
                </p>
                <div className="your-cat">
                  <CatFigure mood={mood} level={voice.level} season="scholar" variant="peek" />
                </div>
              </div>
              <SayLine lang={run.lang} text={step.text} py={step.py} marks={said?.outcome === "recognition_fail" ? null : said?.marks} hint={hint} />
              <p className="puzzle-meaning">{step.meaning}</p>
              {clear ? <SealStamp kind="clear" /> : null}
              {!said ? (
                <div className="hint-switch" role="group" aria-label="How much to show. 显示多少">
                  {HINTS.map((h) => (
                    <button key={h.id} type="button" data-hint={h.id} className={hint === h.id ? "on" : undefined} aria-pressed={hint === h.id} onClick={() => setHint(h.id)}>
                      {h.en} <small>{h.zh}</small>
                    </button>
                  ))}
                </div>
              ) : null}
              {said?.outcome === "recognition_fail" ? (
                <p className="play-note" role="status">
                  The microphone may have misheard. Try once more. <small>可能没听清，再说一次。</small>
                </p>
              ) : null}
              {tips.length > 0 ? (
                <motion.ul className="tips" id="coach-tips" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                  {tips.map((tip) => (
                    <li key={tip.word}>
                      <b>{tip.word}</b>
                      <span>
                        {tip.en} <small>{tip.zh}</small>
                      </span>
                    </li>
                  ))}
                </motion.ul>
              ) : null}
              {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
              <InkBurst burst={burst} />
            </motion.section>
          )}
        </div>
      ) : null}

      {phase === "done" ? <Review run={run} verdicts={verdicts} plus={plus} talking={voice.phase === "speaking"} level={voice.level} onAgain={retryMissed} onClose={onClose} onPlus={onPlus} burst={burst} /> : null}
    </Stage>
  );
}

function Review({ run, verdicts, plus, talking, level, onAgain, onClose, onPlus, burst }: { run: Run; verdicts: Record<string, Verdict>; plus: boolean; talking: boolean; level: number; onAgain: () => void; onClose: () => void; onPlus: () => void; burst: number }) {
  const rows = run.steps.filter((s) => s.who === "you");
  const cleared = rows.filter((s) => verdicts[s.id] === "clear").length;
  const more = run.course && !plus ? run.course.lines.length - COURSE_PREVIEW_LINES : 0;
  return (
    <section className="end-card review" id="coach-review">
      <div className="end-cat">
        <CatFigure mood={talking ? "talk" : cleared > 0 ? "happy" : "idle"} level={level} season="scholar" variant="peek" />
        {cleared === rows.length ? <SealStamp kind="clear" /> : null}
        <InkBurst burst={burst} size={1.2} />
      </div>
      <h2>
        {cleared} of {rows.length} clear <small>{rows.length} 句说对 {cleared} 句</small>
      </h2>
      <ul className="review-list">
        {rows.map((s, i) => {
          const v = verdicts[s.id] ?? "skip";
          return (
            <motion.li key={s.id} className={v} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + i * 0.07 }}>
              <span className="review-mark">
                {VERDICT[v].zh} <small>{VERDICT[v].en}</small>
              </span>
              <span>
                <b>{run.lang === "en" ? s.text : s.py || s.text}</b>
                <small>{run.lang === "en" ? s.meaning : `${s.text} ${s.meaning}`}</small>
              </span>
            </motion.li>
          );
        })}
      </ul>
      {more > 0 ? (
        <button type="button" className="plus-banner" id="review-plus" onClick={onPlus}>
          <span className="plus-seal" aria-hidden="true">
            全
          </span>
          <span>
            <b>{more} more lines in this course</b>
            <small>With Echo Plus. 这门课还有 {more} 句，开通 Echo Plus 后可学。</small>
          </span>
        </button>
      ) : null}
      <div className="play-acts">
        {cleared < rows.length ? (
          <button type="button" className="act ghost" id="coach-again" onClick={onAgain}>
            <b>Fix the rest</b>
            <small>补上没说对的</small>
          </button>
        ) : null}
        <button type="button" className="act primary" id="coach-done" onClick={onClose}>
          <b>Done</b>
          <small>好的</small>
        </button>
      </div>
    </section>
  );
}
