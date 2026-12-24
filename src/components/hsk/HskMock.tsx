import { useCallback, useEffect, useMemo, useState } from "react";
import { useVoiceTurn } from "../../coach/useVoiceTurn";
import { PASS, PLAYS, buildMock, type MockResult } from "../../hsk/mock";
import { curriculum } from "../../hsk/curriculum";
import { afterMock, updateHsk, useHsk, type OpenMock } from "../../hsk/store";
import { TAGS } from "../../hsk/types";
import { RollNumber } from "../../motion/RollNumber";
import { todayKey } from "../../puzzles/store";
import { buzz, flipSound, stampSound } from "../../ui/feedback";
import { CatFigure } from "../CatFigure";
import { SealStamp } from "../SealStamp";
import { Stage } from "../play/Stage";
import { TAG_NAME, TagChip } from "./bits";
import { AnswerLines, QuizCard } from "./QuizCard";

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

/** The timed paper. No pinyin and no answers until it is handed in. The clock keeps running if it is closed. */
export function HskMock({ onClose }: { onClose: () => void }) {
  const { mock, mocks } = useHsk();
  // Handing in the paper adds one result. Show that one.
  const [before] = useState(mocks.length);
  const result = mocks.length > before || !mock ? (mocks.at(-1) ?? null) : null;
  if (result) return <MockReport result={result} onClose={onClose} />;
  return mock ? <Paper mock={mock} onClose={onClose} /> : null;
}

function Paper({ mock, onClose }: { mock: OpenMock; onClose: () => void }) {
  const voice = useVoiceTurn();
  const { quiet } = voice;
  const items = useMemo(() => buildMock(mock.seed), [mock.seed]);
  const [now, setNow] = useState(() => Date.now());
  const [sheet, setSheet] = useState(false);
  const left = mock.endsAt - now;

  const change = (patch: (old: OpenMock) => Partial<OpenMock>) => updateHsk((old) => (old.mock ? { ...old, mock: { ...old.mock, ...patch(old.mock) } } : old));
  const handIn = useCallback(() => {
    quiet();
    stampSound();
    buzz("stamp");
    updateHsk((old) => afterMock(old, todayKey()));
  }, [quiet]);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(tick);
  }, []);
  const over = left <= 0;
  useEffect(() => {
    if (over) handIn();
  }, [handIn, over]);

  const at = mock.at;
  const item = items[at]!;
  const go = (to: number) => {
    quiet();
    flipSound();
    setSheet(false);
    change(() => ({ at: Math.max(0, Math.min(items.length - 1, to)) }));
  };
  const answered = mock.answers.filter((one) => one !== null).length;
  const flagged = mock.flags.includes(at);
  const last = at === items.length - 1;

  return (
    <Stage
      id="hsk-mock"
      label="Mock test. 模拟考试"
      onClose={onClose}
      top={
        <p className={left < 300_000 ? "mock-clock is-low" : "mock-clock"} id="mock-clock" role="timer">
          {clock(left)} <small>{item.tag[0] === "L" ? "Listening 听力" : "Reading 阅读"}</small>
        </p>
      }
      side={
        <button type="button" className="left-chip mock-count" id="mock-sheet" aria-expanded={sheet} onClick={() => setSheet((on) => !on)}>
          {at + 1}/{items.length}
        </button>
      }
      foot={sheet ? null : (
        <div className="play-acts mock-acts">
          <button type="button" className="act ghost" id="mock-back" disabled={at === 0} onClick={() => go(at - 1)}>
            <b>Back</b>
            <small>上一题</small>
          </button>
          <button type="button" className={flagged ? "act ghost is-flagged" : "act ghost"} id="mock-flag" aria-pressed={flagged} onClick={() => change((old) => ({ flags: flagged ? old.flags.filter((one) => one !== at) : [...old.flags, at] }))}>
            <b>{flagged ? "Flagged" : "Flag"}</b>
            <small>{flagged ? "已标记" : "标记"}</small>
          </button>
          <button type="button" className="act primary" id="mock-next" onClick={() => (last ? setSheet(true) : go(at + 1))}>
            <b>{last ? "Review" : "Next"}</b>
            <small>{last ? "检查" : "下一题"}</small>
          </button>
        </div>
      )}
    >
      {sheet ? (
        <section className="end-card mock-sheet" id="mock-grid">
          <h2>
            {answered} of {items.length} answered <small>已答 {answered}/{items.length} 题</small>
          </h2>
          {(["listening", "reading"] as const).map((part) => (
            <div key={part}>
              <p className="who">{part === "listening" ? "Listening" : "Reading"} <small>{part === "listening" ? "听力" : "阅读"}</small></p>
              <ol>
                {items.map((one, i) =>
                  (one.tag[0] === "L") === (part === "listening") ? (
                    <li key={one.id}>
                      <button type="button" className={`${mock.answers[i] !== null ? "done" : ""}${mock.flags.includes(i) ? " flag" : ""}${i === at ? " on" : ""}`.trim() || undefined} aria-label={`Question ${i + 1}${mock.answers[i] !== null ? ", answered" : ""}${mock.flags.includes(i) ? ", flagged" : ""}`} onClick={() => go(i)}>
                        {i + 1}
                      </button>
                    </li>
                  ) : null,
                )}
              </ol>
            </div>
          ))}
          {answered < items.length ? (
            <p className="play-note">
              {items.length - answered} still empty. An empty answer scores 0. <small>还有 {items.length - answered} 题没答，不答不得分。</small>
            </p>
          ) : null}
          <button type="button" className="act primary" id="mock-submit" onClick={handIn}>
            <b>Hand it in</b>
            <small>交卷</small>
          </button>
          <button type="button" className="quiet-link" onClick={() => setSheet(false)}>
            Back to question {at + 1} <small>回到第 {at + 1} 题</small>
          </button>
        </section>
      ) : (
        <QuizCard
          key={item.id}
          item={item}
          voice={voice}
          chosen={mock.answers[at] ?? null}
          onChoose={(chosen) => {
            buzz("tick");
            change((old) => ({ answers: old.answers.map((one, i) => (i === at ? chosen : one)) }));
          }}
          mock={{ plays: mock.plays[at] ?? 0, limit: PLAYS, onPlay: () => change((old) => ({ plays: old.plays.map((one, i) => (i === at ? one + 1 : one)) })) }}
        />
      )}
    </Stage>
  );
}

/** Score, parts, the tag to work on, and every wrong answer explained. */
export function MockReport({ result, onClose }: { result: MockResult; onClose: () => void }) {
  const items = useMemo(() => buildMock(result.seed), [result.seed]);
  const wrong = items.filter((item, i) => result.answers[i] !== item.answer);
  const { maxScore } = curriculum.exam;
  return (
    <Stage id="hsk-mock" label="Mock test result. 模拟考试成绩" onClose={onClose} top={<p className="play-name"><b>Mock test</b> <small>模拟考试</small></p>}>
      <section className="end-card" id="mock-report">
        <div className="end-cat">
          <CatFigure mood={result.passed ? "happy" : "idle"} season="scholar" variant="peek" />
          <SealStamp kind={result.passed ? "clear" : "partial"} />
        </div>
        <p className="big-score">
          <RollNumber value={result.score} id="mock-score" /> <small>/ {maxScore}</small>
        </p>
        <h2>
          {result.passed ? "That is a pass" : `${PASS - result.score} points to a pass`} <small>{result.passed ? `过了！合格线 ${PASS} 分` : `离合格还差 ${PASS - result.score} 分`}</small>
        </h2>
        <div className="mock-parts">
          {(["listening", "reading"] as const).map((part) => (
            <p key={part}>
              <b>{result[part]}</b>/100 <span>{part === "listening" ? "Listening" : "Reading"} <small>{part === "listening" ? "听力" : "阅读"}</small></span>
            </p>
          ))}
        </div>
        <ul className="tag-bars">
          {TAGS.map((tag) => (
            <li key={tag} className={tag === result.dominantTag ? "is-top" : undefined}>
              <TagChip tag={tag} />
              <span className="course-bar" aria-hidden="true">
                <i style={{ width: `${(result.tags[tag].right / Math.max(1, result.tags[tag].of)) * 100}%` }} />
              </span>
              <b>
                {result.tags[tag].right}/{result.tags[tag].of}
              </b>
            </li>
          ))}
        </ul>
        {result.dominantTag ? (
          <p>
            Work on <b>{result.dominantTag}</b>: {TAG_NAME[result.dominantTag].en}. Your next lesson has a repair drill for your weakest part. <small>下次课会帮你补最弱的部分。</small>
          </p>
        ) : null}
      </section>
      {wrong.length > 0 ? (
        <section className="shelf mock-wrong">
          <h2>
            What went wrong <small>错题</small>
          </h2>
          {wrong.map((item) => {
            const i = items.indexOf(item);
            return (
              <details key={item.id}>
                <summary>
                  <TagChip tag={item.tag} /> <span lang="zh-CN">{i + 1}. {item.line.zh.replace("_", "＿＿")}</span>
                  {result.answers[i] === null ? <em>empty 没答</em> : null}
                </summary>
                <AnswerLines item={item} />
                <p className="verdict-tip">{item.explanation}</p>
              </details>
            );
          })}
        </section>
      ) : null}
      <button type="button" className="act primary puzzle-check" id="mock-done" onClick={onClose}>
        <b>Done</b>
        <small>好的</small>
      </button>
    </Stage>
  );
}
