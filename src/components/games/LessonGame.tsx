import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { rememberLine } from "../../coach/memory";
import { tipsFor } from "../../coach/tips";
import { useVoiceTurn, type SayResult } from "../../coach/useVoiceTurn";
import { LINE_POINTS, lessonLines } from "../../games/lesson";
import type { GameResult } from "../../games/types";
import { InkBurst } from "../../motion/InkBurst";
import type { Lang } from "../../practice/types";
import { useProfile } from "../../friends/account";
import { buzz, flipSound, stampSound } from "../../ui/feedback";
import { Both, Two } from "../../ui/first";
import { Critter } from "../Critter";
import { SealStamp } from "../SealStamp";
import { SayLine } from "../play/SayLine";

/** Speak-off: five lines, one counted try each. */
export function LessonGame({ lang, seed, onDone, onScore }: { lang: Lang; seed: string; onDone: (result: GameResult) => void; onScore: (points: number, at: number) => void }) {
  const lines = useMemo(() => lessonLines(lang, seed), [lang, seed]);
  const voice = useVoiceTurn();
  const face = useProfile().avatar;
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState<SayResult | null>(null);
  const [points, setPoints] = useState(0);
  const [burst, setBurst] = useState(0);
  const line = lines[at]!;
  const spent = useRef(0);
  const since = useRef(performance.now());

  useEffect(() => onScore(points, at), [at, onScore, points]);
  // Only speaking time counts. Listening first, or a slow phone, costs nothing.
  useEffect(() => {
    if (voice.phase === "listening") since.current = performance.now();
    if (voice.phase === "thinking") spent.current += performance.now() - since.current;
  }, [voice.phase]);

  const counted = said !== null && said.outcome !== "recognition_fail";
  const say = () =>
    voice.say({ lang, text: line.text }, (got) => {
      setSaid(got);
      if (got.outcome === "recognition_fail") return;
      if (line.index !== null) rememberLine(lang, line.index, got.outcome);
      setPoints((n) => n + LINE_POINTS[got.outcome as keyof typeof LINE_POINTS]);
      if (got.outcome === "clear") {
        setBurst((n) => n + 1);
        stampSound();
        buzz("stamp");
      } else buzz("soft");
    });
  const next = () => {
    voice.quiet();
    flipSound();
    setSaid(null);
    if (at + 1 < lines.length) setAt(at + 1);
    else onDone({ points, ms: Math.max(3000, spent.current) });
  };
  const busy = voice.phase === "listening" || voice.phase === "thinking";
  const clear = said?.outcome === "clear";
  const tips = counted && !clear ? tipsFor(lang, line, said.marks) : [];
  return (
    <section className="talk" id="lesson-board">
      <motion.div key={line.id} className={clear ? "your-line is-clear" : "your-line"} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 340, damping: 30 }}>
        <div className="your-top">
          <p className="who">
            {at + 1} / {lines.length}
          </p>
          <div className="your-cat">
            <Critter kind={face} level={voice.level} mood={voice.phase === "listening" ? "listen" : voice.phase === "speaking" ? "talk" : clear ? "happy" : "idle"} />
          </div>
        </div>
        <SayLine lang={lang} text={line.text} py={line.py} marks={counted ? said.marks : null} />
        <p className="puzzle-meaning">{line.meaning}</p>
        {clear ? <SealStamp kind="clear" /> : null}
        {said?.outcome === "recognition_fail" ? (
          <p className="play-note" role="status">
            <Both en="The microphone may have misheard. That try did not count." zh="可能没听清，这次不算。" />
          </p>
        ) : null}
        {tips.length > 0 ? (
          <ul className="tips">
            {tips.map((tip) => (
              <li key={tip.word}>
                <b>{tip.word}</b>
                <span>
                  <Both en={tip.en} zh={tip.zh} />
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
        <InkBurst burst={burst} />
      </motion.div>
      <div className="play-acts">
        <button type="button" className="act ghost" id="lesson-hear" disabled={busy} onClick={() => voice.hear({ lang, text: line.text, clip: line.clip })}>
          <Two en="Hear it" zh="听一听" />
        </button>
        {counted ? (
          <button type="button" className="act primary" id="lesson-next" onClick={next}>
            <Two en={at + 1 < lines.length ? "Next line" : "See the result"} zh={at + 1 < lines.length ? "下一句" : "看结果"} />
          </button>
        ) : (
          <button type="button" className={voice.phase === "listening" ? "act primary live" : "act primary"} id="lesson-say" disabled={voice.phase === "thinking"} onClick={say}>
            <Two en={voice.phase === "listening" ? "Listening…" : voice.phase === "thinking" ? "Checking…" : "Say it"} zh={voice.phase === "listening" ? "在听" : voice.phase === "thinking" ? "在核对" : "说一说"} />
          </button>
        )}
      </div>
      {counted ? null : (
        <button type="button" className="quiet-link" id="lesson-skip" disabled={busy} onClick={next}>
          <Both en="Skip this line" zh="跳过这句" />
        </button>
      )}
      <p className="puzzle-note">
        <Both en="One try for each line counts. Listen first as often as you like." zh="每句只算一次，先听几遍都可以。" />
      </p>
    </section>
  );
}
