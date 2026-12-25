import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import { useVoiceTurn } from "../../coach/useVoiceTurn";
import { bandOf, curriculum, curriculumIssues, wordOf } from "../../hsk/curriculum";
import { PASS } from "../../hsk/mock";
import { RECALL_MIX, RECALL_TAG, makeRecall, type RecallItem } from "../../hsk/recall";
import { buildSession, currentBand, dominantTag, dueCount, nextNewWords, recallWords } from "../../hsk/session";
import { afterRecall, begin, lessonChain, readHsk, startMock, updateHsk, useHsk, type Track } from "../../hsk/store";
import { todayKey } from "../../puzzles/store";
import { CatFigure } from "../CatFigure";
import { Stage } from "../play/Stage";
import { TAG_NAME } from "./bits";
import { HskLibrary, type LibraryPage } from "./HskLibrary";
import { HskMock } from "./HskMock";
import { HskSession, RecallRound, type Frame } from "./HskSession";
import { Two, Both } from "../../ui/first";
import "../../hsk.css";

const issues = curriculumIssues();
/** Words in one round of "Review words". */
const ROUND = 10;

type Screen = "session" | "mock" | "review" | LibraryPage | null;

/** HSK 1: today's 15 minutes, the mock test, and everything taught so far. */
export default function HskPanel() {
  const calm = Boolean(useReducedMotion());
  const state = useHsk();
  const today = todayKey();
  const [screen, setScreen] = useState<Screen>(null);
  const pop = (i: number) => (calm ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 300, damping: 28, delay: i * 0.05 } });
  const close = () => setScreen(null);

  if (issues.length > 0) {
    return (
      <div className="play" id="hsk-panel">
        <p className="notice-line" role="alert">
          <Both en={`The HSK 1 word list did not load whole, so lessons are off. ${issues[0]}`} zh="HSK 1 词表不完整，暂时不能上课。" />
        </p>
      </div>
    );
  }

  if (!state.start) {
    const start = (track: Track) => updateHsk((old) => begin(old, track, todayKey()));
    return (
      <div className="play" id="hsk-panel">
        <motion.section className="coach-card" aria-label="HSK 1" {...pop(0)}>
          <div className="coach-cat">
            <CatFigure mood="idle" season="scholar" variant="peek" />
          </div>
          <div className="coach-say">
            <p className="bubble">
              HSK 1 in 15 minutes a day: recall, eight new words, listening, reading.
             <Both en="" zh="每天 15 分钟学 HSK 1：复习、八个新词、听力、阅读。" />
            </p>
          </div>
        </motion.section>
        <motion.div className="hsk-start" {...pop(1)}>
          <button type="button" className="act primary" id="hsk-start-lessons" onClick={() => start("lessons")}>
            <Two en="Start from lesson 1" zh="从第一课开始" />
          </button>
          <button type="button" className="act ghost" id="hsk-start-review" onClick={() => start("review")}>
            <Two en={`I have studied these ${curriculum.words.length} words`} zh="这些词我学过，直接复习" />
          </button>
          <p className="play-note">
            <Both en="Either way, no word counts as known until you remember it here." zh="不管选哪个，都要在这里答对才算会。" />
          </p>
        </motion.div>
      </div>
    );
  }

  const met = Object.keys(state.words).length;
  const known = Object.values(state.words).filter((word) => word.status === "known").length;
  const due = dueCount(state.words, today);
  const doneToday = state.days.some((one) => one.day === today);
  const fresh = nextNewWords(state.words);
  const bandId = currentBand(state.words);
  const band = bandId ? bandOf(bandId) : null;
  const top = dominantTag(state.log, today);
  const best = state.mocks.reduce((max, one) => Math.max(max, one.score), 0);
  const chain = lessonChain(state.days, today);

  const openSession = () => {
    // A lesson left open yesterday is planned again, because other words are due today.
    updateHsk((old) => {
      if (old.open?.plan.day === today) return old;
      const again = old.days.filter((one) => one.day === today).length;
      const plan = buildSession(old, today, { review: again > 0, seed: again > 0 ? `${today}+${again}` : today });
      return { ...old, open: { plan, step: 0, at: 0, right: 0, answered: 0 } };
    });
    setScreen("session");
  };
  const openMock = () => {
    if (!readHsk().mock) updateHsk((old) => startMock(old, `${today}.${old.mocks.length}.${Math.floor(Math.random() * 1e6)}`, Date.now()));
    setScreen("mock");
  };
  const going = state.open?.plan.day === today;
  const chips = band && !doneToday ? fresh.map((id) => wordOf(id).hanzi) : [];

  return (
    <div className="play" id="hsk-panel">
      <motion.section className="coach-card" aria-label="Today. 今天" {...pop(0)}>
        <div className="coach-cat">
          <CatFigure mood={doneToday ? "happy" : "idle"} season="scholar" variant="peek" />
        </div>
        <div className="coach-say">
          <p className="bubble" id="hsk-today">
            {doneToday ? (
              <>
                <Both en="Today's lesson is done. See you tomorrow!" zh="今天的课完成了，明天见！" />
              </>
            ) : band ? (
              <>
                <Both en={`${band.label}: ${fresh.length} new words.`} zh={`今天学 ${fresh.length} 个新词。`} />
              </>
            ) : (
              <>
                <Both en="Review day: no new words, more practice." zh="今天复习，没有新词。" />
              </>
            )}
            {chips.length > 0 ? <span className="hsk-chips" lang="zh-CN">{chips.join(" · ")}</span> : null}
          </p>
          <button type="button" className={doneToday && !going ? "act ghost" : "act primary"} id="open-hsk" onClick={openSession}>
            <Two en={going ? "Continue" : doneToday ? "One more round" : "Start today's 15 minutes"} zh={going ? "继续" : doneToday ? "再练一轮" : "开始今天的 15 分钟"} />
          </button>
        </div>
      </motion.section>

      <motion.ul className="hsk-stats" aria-label="Progress. 进度" {...pop(1)}>
        <li>
          <b id="hsk-met">{met}</b>
          <span>
            <Both en={`of ${curriculum.words.length} words met`} zh="学过的词" />
          </span>
        </li>
        <li>
          <b>{known}</b>
          <span>
            <Both en="known" zh="会了" />
          </span>
        </li>
        <li>
          <b>{chain}</b>
          <span>
            <Both en={`${chain === 1 ? "day" : "days"} in a row`} zh="连续天数" />
          </span>
        </li>
      </motion.ul>

      {due > 0 ? (
        <motion.button type="button" className="run-card hsk-link" id="open-review" onClick={() => setScreen("review")} {...pop(2)}>
          <span className="run-copy">
            <Two en="Review words" zh="复习单词" />
            <span>
              <Both en={`${due} due today. ${Math.min(due, ROUND)} at a time.`} zh={`今天该复习 ${due} 个，每次 ${Math.min(due, ROUND)} 个。`} />
            </span>
          </span>
        </motion.button>
      ) : null}

      <motion.button type="button" className="run-card hsk-link" id="open-mock" onClick={openMock} {...pop(3)}>
        <span className="run-copy">
          <Two en={state.mock ? "Mock test is running" : "Mock test"} zh={state.mock ? "模拟考试进行中" : "模拟考试"} />
          <span>
            <Both en={`${curriculum.exam.totalItems} questions, ${curriculum.exam.durationMin} minutes, ${PASS} of ${curriculum.exam.maxScore} to pass. All ${curriculum.words.length} words.`} zh={`${curriculum.exam.totalItems} 题，${curriculum.exam.durationMin} 分钟，${PASS} 分及格。`} />
          </span>
          <span className="run-best">{state.mocks.length === 0 ? "Not taken yet 还没考过" : `Best ${best}, last ${state.mocks.at(-1)!.score} 最高 ${best}，上次 ${state.mocks.at(-1)!.score}`}</span>
        </span>
      </motion.button>

      {top ? (
        <motion.p className="notice-line hsk-repair" {...pop(4)}>
          <span className="tag-chip">{top}</span> {TAG_NAME[top].en}: extra practice in your next lesson. <small>下次课加练：{TAG_NAME[top].zh}。</small>
        </motion.p>
      ) : null}

      <motion.nav className="hsk-shelf" aria-label="HSK 1 library. 资料" {...pop(5)}>
        {(
          [
            ["words", "Words", "单词", `${curriculum.bands.length}`],
            ["patterns", "Patterns", "句型", `${curriculum.patterns.length}`],
            ["mistakes", "Mistakes", "错题", `${state.log.length}`],
          ] as const
        ).map(([id, en, zh, count]) => (
          <button key={id} type="button" className="scene-card" id={`open-${id}`} onClick={() => setScreen(id)}>
            <Two en={en} zh={zh} />
            <span>{count}</span>
          </button>
        ))}
      </motion.nav>

      <AnimatePresence>
        {screen === "session" ? <HskSession key="session" onClose={close} /> : null}
        {screen === "mock" ? <HskMock key="mock" onClose={close} /> : null}
        {screen === "review" ? <WordReview key="review" onClose={close} /> : null}
        {screen === "words" || screen === "patterns" || screen === "mistakes" ? <HskLibrary key="library" page={screen} onClose={close} /> : null}
      </AnimatePresence>
    </div>
  );
}

/** Due words outside the lesson. Five a day would never catch up with eight new ones. */
function WordReview({ onClose }: { onClose: () => void }) {
  const voice = useVoiceTurn();
  const [items] = useState<RecallItem[]>(() => {
    const { words } = readHsk();
    const today = todayKey();
    const known = new Set(Object.keys(words).map(Number));
    const count = Math.min(ROUND, dueCount(words, today));
    return recallWords(words, today, count, `review:${today}`).map((id, i) => makeRecall(id, RECALL_MIX[i % RECALL_MIX.length]!, known, `review.${today}`));
  });
  const [right, setRight] = useState(0);
  const [done, setDone] = useState(false);
  const frame = useMemo<Frame>(
    () => (body, foot, count) => (
      <Stage id="hsk-review" label="Review words. 复习单词" onClose={onClose} top={<p className="play-name"><Two en="Review words" zh="复习单词" gap /></p>} side={count ? <span className="left-chip">{count}</span> : null} foot={foot}>
        {body}
      </Stage>
    ),
    [onClose],
  );
  if (done) {
    return frame(
      <section className="end-card" id="review-done">
        <div className="end-cat">
          <CatFigure mood="happy" season="scholar" variant="peek" />
        </div>
        <h2>
          <Both en={`${right} of ${items.length} remembered`} zh={`${items.length} 个记住了 ${right} 个`} />
        </h2>
        <button type="button" className="act primary" onClick={onClose}>
          <Two en="Done" zh="好的" />
        </button>
      </section>,
      null,
    );
  }
  return (
    <RecallRound
      items={items}
      voice={voice}
      frame={frame}
      onFirst={(item, ok) => {
        if (ok) setRight((n) => n + 1);
        updateHsk((old) => afterRecall(old, item.wordId, ok, RECALL_TAG[item.kind], item.id, todayKey()));
      }}
      onEnd={() => setDone(true)}
    />
  );
}
