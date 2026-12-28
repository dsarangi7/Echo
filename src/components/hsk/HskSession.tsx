import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useVoiceTurn, type SayResult, type VoiceTurn } from "../../coach/useVoiceTurn";
import { curriculum, wordOf } from "../../hsk/curriculum";
import { patternSpeech } from "../../hsk/clips";
import { hskClipUrl, spokenForm } from "../../hsk/lexicon";
import { read } from "../../hsk/items";
import { exampleOf, makeRecall, type RecallItem } from "../../hsk/recall";
import { dueCount } from "../../hsk/session";
import { afterCheck, afterItem, afterRecall, afterSession, afterTaught, readHsk, updateHsk, useHsk, type OpenSession } from "../../hsk/store";
import { RECALL_TAG } from "../../hsk/recall";
import type { ErrorTag, Line, Pattern } from "../../hsk/types";
import { InkBurst } from "../../motion/InkBurst";
import { syncNativeReminders } from "../../native/syncReminders";
import { inStoreApp } from "../../native/platform";
import { publishPracticeSnapshot } from "../../practice/reminder-runtime";
import { addShanghaiDays } from "../../practice/shanghai";
import { practiceLocalStorage, recordLessonDay } from "../../practice/streak";
import { todayKey } from "../../puzzles/store";
import { playVictory } from "../../speech/victory";
import { buzz, flipSound, stampSound } from "../../ui/feedback";
import { readPrefs } from "../../ui/prefs";
import { CatFigure, type CatMood } from "../CatFigure";
import { SealStamp } from "../SealStamp";
import { Stage } from "../play/Stage";
import { HearButton, Pinyin, TAG_NAME, WordLine, hearHsk } from "./bits";
import { QuizCard, QuizVerdict } from "./QuizCard";
import { Two, Both } from "../../ui/first";
import { RecallCard, RecallVerdict, WordFacts } from "./RecallRun";

export const STEPS = [
  { en: "Recall", zh: "复习" },
  { en: "New", zh: "新课" },
  { en: "Listening", zh: "听力" },
  { en: "Reading", zh: "阅读" },
  { en: "Close", zh: "收尾" },
] as const;

export function cheer(right: boolean): void {
  if (right) {
    buzz("stamp");
    if (readPrefs().feedback) playVictory();
  } else buzz("soft");
}

type Answer = { right: boolean; chosen: number };

/** A finished lesson completes the practice day, so the streak and the reminder know about it. */
function countTheDay(): void {
  recordLessonDay(practiceLocalStorage());
  void publishPracticeSnapshot();
  void syncNativeReminders();
}

/** Today's 15 minutes: recall, new words, listening, reading, close. Closing it keeps the place. */
export function HskSession({ onClose }: { onClose: () => void }) {
  const state = useHsk();
  const voice = useVoiceTurn();
  const { quiet } = voice;
  const [finished, setFinished] = useState<OpenSession | null>(null);
  const open = state.open;

  // On the website, get this lesson's clips now. The phone apps already have them.
  const plan = open?.plan;
  useEffect(() => {
    if (!plan || inStoreApp()) return;
    const lines = [...plan.newIds.flatMap((id) => [wordOf(id).hanzi, exampleOf(id).zh]), ...plan.listening.map((item) => item.line.zh), read(plan.say).zh];
    for (const zh of new Set(lines)) void fetch(hskClipUrl(zh)).catch(() => undefined);
  }, [plan]);

  const move = (step: number, at: number) => {
    quiet();
    flipSound();
    updateHsk((old) => (old.open ? { ...old, open: { ...old.open, step, at } } : old));
  };
  const tally = (right: boolean) => updateHsk((old) => (old.open ? { ...old, open: { ...old.open, right: old.open.right + (right ? 1 : 0), answered: old.open.answered + 1 } } : old));

  const finish = () => {
    const last = readHsk().open;
    if (!last) return;
    quiet();
    updateHsk((old) => afterSession(old, last, todayKey()));
    countTheDay();
    setFinished(last);
    stampSound();
    buzz("stamp");
  };

  if (finished) return <Done session={finished} onClose={onClose} />;
  if (!open) return null;
  const { step, at } = open;
  const props: StepProps = { open, at, voice, tally, move: (next) => move(step, next), done: () => (step === 4 ? finish() : move(step + 1, 0)) };
  const frame: Frame = (body, foot, count) => (
    <Stage id="hsk-session" label="HSK 1 lesson. HSK 1 课程" onClose={onClose} top={<Steps step={step} />} side={count ? <span className="left-chip">{count}</span> : null} foot={foot}>
      {body}
    </Stage>
  );
  if (step === 0) return <RecallStep {...props} frame={frame} />;
  if (step === 1) return <NewStep {...props} frame={frame} />;
  if (step === 2 || step === 3) return <QuizStep key={step} {...props} frame={frame} />;
  return <CloseStep {...props} frame={frame} />;
}

export type Frame = (body: ReactNode, foot: ReactNode, count?: string) => ReactNode;
type StepProps = { open: OpenSession; at: number; voice: VoiceTurn; tally: (right: boolean) => void; move: (at: number) => void; done: () => void };
type Framed = StepProps & { frame: Frame };

function Steps({ step }: { step: number }) {
  return (
    <div className="hsk-steps">
      <ol aria-hidden="true">
        {STEPS.map((one, i) => (
          <li key={one.en} className={i < step ? "done" : i === step ? "on" : undefined} />
        ))}
      </ol>
      <p>
        <b>
          {step + 1}. {STEPS[step]!.en}
        </b>{" "}
       <Both en="" zh={STEPS[step]!.zh} />
      </p>
    </div>
  );
}

/** A step with nothing in it moves on by itself. */
function useSkip(empty: boolean, done: () => void) {
  const run = useRef(done);
  run.current = done;
  useEffect(() => {
    if (empty) run.current();
  }, [empty]);
}

/* ---------- 1. Recall ---------- */

/**
 * Recall with re-drills: a missed word comes back at the end of the round until it is right.
 * Only the first answer counts for the review date.
 */
function useRecall(items: readonly RecallItem[], from: number, on: { first: (item: RecallItem, right: boolean) => void; place?: (at: number) => void; end: () => void }) {
  const [again, setAgain] = useState<RecallItem[]>([]);
  const [at, setAt] = useState(from);
  const [turn, setTurn] = useState(0);
  const [answered, setAnswered] = useState<(Answer & { item: RecallItem }) | null>(null);
  const drill = at >= items.length;
  return {
    /** Stays the same while its answer is on screen. */
    item: answered?.item ?? items[at] ?? again[0] ?? null,
    answer: answered,
    drill,
    turn,
    onAnswer: (item: RecallItem, right: boolean, chosen: number) => {
      setAnswered({ item, right, chosen });
      cheer(right);
      if (!drill) on.first(item, right);
      setAgain((list) => [...(drill ? list.slice(1) : list), ...(right ? [] : [item])]);
    },
    next: () => {
      setAnswered(null);
      setTurn((n) => n + 1);
      if (!drill) {
        setAt(at + 1);
        on.place?.(at + 1);
      }
      if ((drill || at + 1 >= items.length) && again.length === 0) on.end();
    },
  };
}

function RecallStep({ open, at, voice, tally, move, done, frame }: Framed) {
  const items = open.plan.recall;
  // Coming back after closing on the last card: the round is over.
  useSkip(items.length === 0 || at >= items.length, done);
  if (items.length === 0) return frame(null, null);
  return (
    <RecallRound
      items={items}
      from={Math.min(at, items.length - 1)}
      voice={voice}
      frame={frame}
      onFirst={(item, right) => {
        tally(right);
        updateHsk((old) => afterRecall(old, item.wordId, right, RECALL_TAG[item.kind], item.id, todayKey()));
      }}
      onPlace={(next) => (next < items.length ? move(next) : undefined)}
      onEnd={done}
    />
  );
}

export function RecallRound({ items, from = 0, voice, frame, onFirst, onEnd, onPlace }: { items: readonly RecallItem[]; from?: number; voice: VoiceTurn; frame: Frame; onFirst: (item: RecallItem, right: boolean) => void; onEnd: () => void; onPlace?: (at: number) => void }) {
  const run = useRecall(items, from, { first: onFirst, place: onPlace, end: onEnd });
  const { item, answer } = run;
  if (!item) return frame(null, null);
  const next = () => {
    voice.quiet();
    flipSound();
    run.next();
  };
  return frame(
    <RecallCard key={run.turn} item={item} answer={answer} onAnswer={(right, chosen) => run.onAnswer(item, right, chosen)} />,
    answer ? <RecallVerdict item={item} right={answer.right} voice={voice} again onNext={next} /> : null,
    run.drill ? "Again" : `${items.indexOf(item) + 1}/${items.length}`,
  );
}

/* ---------- 2. New words and patterns ---------- */

export const CHECKS = 4;

type Slide = { kind: "word"; id: number } | { kind: "check"; item: RecallItem } | { kind: "pattern"; id: string };

function slidesOf(open: OpenSession): Slide[] {
  const { newIds, patternIds, seed } = open.plan;
  const known = new Set(newIds);
  const checks = newIds.filter((id) => wordOf(id).status !== "R-only").filter((_, i, all) => i % Math.max(1, Math.floor(all.length / CHECKS)) === 0).slice(0, CHECKS);
  return [
    ...newIds.map((id): Slide => ({ kind: "word", id })),
    ...checks.map((id, i): Slide => ({ kind: "check", item: makeRecall(id, i % 2 ? "reverse" : "meaning", known, `${seed}.check`) })),
    ...patternIds.map((id): Slide => ({ kind: "pattern", id })),
  ];
}

function NewStep({ open, at, voice, tally, move, done, frame }: Framed) {
  const slides = useMemo(() => slidesOf(open), [open.plan]);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [level, setLevel] = useState(0);
  const slide = slides[at];
  useSkip(!slide, done);
  if (!slide) return frame(null, null);
  const words = open.plan.newIds.length;
  const next = () => {
    voice.quiet();
    setAnswer(null);
    setLevel(0);
    // All the new words were seen: they are due tomorrow.
    if (slide.kind === "word" && at + 1 === words) updateHsk((old) => afterTaught(old, open.plan.newIds, todayKey()));
    if (at + 1 < slides.length) move(at + 1);
    else done();
  };
  if (slide.kind === "word") {
    return frame(
      <NewWord key={slide.id} id={slide.id} level={level} voice={voice} />,
      level === 2 ? (
        // The learner should talk about as much as they listen: every new word ends with its sentence out loud.
        <SayDock key={slide.id} voice={voice} zh={exampleOf(slide.id).zh} onNext={next} next="Next" nextZh="下一个" />
      ) : (
      <div className="play-acts">
        {level > 0 ? <HearButton voice={voice} zh={wordOf(slide.id).hanzi} id="new-hear" /> : null}
        <button
          type="button"
          className="act primary"
          id="new-next"
          onClick={() => {
            if (level === 0) hearHsk(voice, wordOf(slide.id).hanzi);
            else hearHsk(voice, exampleOf(slide.id).zh);
            setLevel(level + 1);
          }}
        >
          <Two en={level === 0 ? "Show pinyin" : "Show meaning"} zh={level === 0 ? "看拼音" : "看意思"} />
        </button>
      </div>
      ),
      `${at + 1}/${words}`,
    );
  }
  if (slide.kind === "check") {
    return frame(
      <RecallCard
        key={slide.item.id}
        item={slide.item}
        answer={answer}
        onAnswer={(right, chosen) => {
          setAnswer({ right, chosen });
          tally(right);
          cheer(right);
          updateHsk((old) => afterCheck(old, RECALL_TAG[slide.item.kind], slide.item.id, right, todayKey()));
        }}
      />,
      answer ? <RecallVerdict item={slide.item} right={answer.right} voice={voice} onNext={next} /> : null,
      "Check",
    );
  }
  const pattern = curriculum.patterns.find((one) => one.id === slide.id)!;
  return frame(
    <PatternSlide key={pattern.id} pattern={pattern} voice={voice} />,
    <SayDock voice={voice} zh={patternSpeech(pattern).zh} onNext={next} next="Next" nextZh="下一个" />,
    "Pattern",
  );
}

/** Characters first. Pinyin and then the meaning only when the learner asks for them. */
function NewWord({ id, level, voice }: { id: number; level: number; voice: VoiceTurn }) {
  const word = wordOf(id);
  const said = spokenForm(word);
  const example = exampleOf(id);
  return (
    <section className="hsk-card" id="hsk-word" data-word={id}>
      <div className="your-cat">
        <CatFigure mood={voice.phase === "speaking" ? "talk" : "idle"} level={voice.level} season="scholar" variant="peek" />
      </div>
      <p className="hsk-big" lang="zh-CN">
        {word.hanzi}
      </p>
      <p className="hsk-reading">{level > 0 ? <Pinyin text={word.pinyin} /> : <span className="hsk-wait"><Both en="Say it to yourself first" zh="先自己读一读" /></span>}</p>
      {level > 0 && said ? (
        <p className="hsk-note">
          Say it as <Pinyin text={said} />: two 3rd tones, so the first one rises.
        </p>
      ) : null}
      {level > 1 ? (
        <>
          <p className="hsk-meaning">{word.meaning}</p>
          {word.note ? <p className="hsk-note">{word.note}</p> : null}
          {word.status === "R-only" ? <p className="hsk-note"><Both en="Only to recognise when you hear it. It is not tested." zh="听懂就行，不考。" /></p> : null}
          <div className="hsk-example">
            <WordLine line={example} py />
            <p className="verdict-mean">{example.en}</p>
          </div>
        </>
      ) : null}
      {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
    </section>
  );
}

function PatternSlide({ pattern, voice }: { pattern: Pattern; voice: VoiceTurn }) {
  return (
    <section className="hsk-card" id="hsk-pattern" data-pattern={pattern.id}>
      <p className="hsk-formula">{pattern.formula}</p>
      <PatternExample pattern={pattern} />
      <p className="verdict-tip">{pattern.teachingPoint}</p>
      {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
    </section>
  );
}

export function PatternExample({ pattern }: { pattern: Pattern }) {
  return (
    <div className="hsk-example">
      <p className="hsk-line" lang="zh-CN">{pattern.exampleHanzi}</p>
      <p className="hsk-reading is-small"><Pinyin text={pattern.examplePinyin} /></p>
      <p className="verdict-mean">{pattern.exampleEn}</p>
    </div>
  );
}

/* ---------- Say it, anywhere in the lesson ---------- */

export function SayDock({ voice, zh, onNext, next, nextZh, onSaid }: { voice: VoiceTurn; zh: string; onNext: () => void; next: string; nextZh: string; onSaid?: (result: SayResult) => void }) {
  const [said, setSaid] = useState<SayResult | null>(null);
  useEffect(() => setSaid(null), [zh]);
  const busy = voice.phase === "listening" || voice.phase === "thinking";
  const clear = said?.outcome === "clear";
  return (
    <div className="coach-dock">
      {said ? (
        <p className="play-note" role="status" id="say-result">
          {said.outcome === "recognition_fail" ? (
            <><Both en="The microphone may have misheard. Try once more." zh="可能没听清，再说一次。" /></>
          ) : clear ? (
            <><Both en="Clear. Every character matched." zh="很好，都说对了。" /></>
          ) : (
            <>{said.label} <small>再听一遍，再说一次。</small></>
          )}
        </p>
      ) : null}
      <div className="play-acts">
        <HearButton voice={voice} zh={zh} id="say-hear" />
        <button
          type="button"
          className={`act ${clear ? "ghost" : "primary"}${voice.phase === "listening" ? " live" : ""}`}
          id="hsk-say"
          disabled={voice.phase === "thinking"}
          onClick={() =>
            voice.say({ lang: "zh", text: zh }, (result) => {
              setSaid(result);
              onSaid?.(result);
              buzz(result.outcome === "clear" ? "stamp" : "soft");
            })
          }
        >
          <Two en={voice.phase === "listening" ? "Listening…" : voice.phase === "thinking" ? "Checking…" : said ? "Say it again" : "Say it"} zh={voice.phase === "listening" ? "在听" : voice.phase === "thinking" ? "在核对" : said ? "再说一次" : "说一说"} />
        </button>
        <button type="button" className={clear ? "act primary" : "act ghost"} id="say-next" disabled={busy} onClick={onNext}>
          <Two en={next} zh={nextZh} />
        </button>
      </div>
    </div>
  );
}

/* ---------- 3 and 4. Listening and reading ---------- */

function QuizStep({ open, at, voice, tally, move, done, frame }: Framed) {
  const items = open.step === 2 ? open.plan.listening : open.plan.reading;
  const [answer, setAnswer] = useState<Answer | null>(null);
  const item = items[at];
  useSkip(!item, done);
  if (!item) return frame(null, null);
  return frame(
    <QuizCard
      item={item}
      voice={voice}
      chosen={answer?.chosen ?? null}
      chip={open.plan.repair?.ids.includes(item.id) ? "Repair drill 补弱" : undefined}
      onChoose={(chosen) => {
        const right = chosen === item.answer;
        voice.quiet();
        setAnswer({ right, chosen });
        tally(right);
        cheer(right);
        updateHsk((old) => afterItem(old, item, right, todayKey()));
      }}
    />,
    answer ? (
      <QuizVerdict
        item={item}
        right={answer.right}
        voice={voice}
        onNext={() => {
          setAnswer(null);
          if (at + 1 < items.length) move(at + 1);
          else done();
        }}
      />
    ) : null,
    `${at + 1}/${items.length}`,
  );
}

/* ---------- 5. Close ---------- */

function CloseStep({ open, at, voice, move, done, frame }: Framed) {
  const cards = open.plan.flashcards;
  const [turned, setTurned] = useState(false);
  const [said, setSaid] = useState<SayResult | null>(null);
  const id = cards[at];
  if (id !== undefined) {
    return frame(
      <section className="hsk-card" id="hsk-flash" data-word={id}>
        <p className="puzzle-ask">
          <Both en="For tomorrow" zh="明天还会见到" />
        </p>
        {turned ? <WordFacts id={id} /> : <p className="hsk-big" lang="zh-CN">{wordOf(id).hanzi}</p>}
      </section>,
      <div className="play-acts">
        {turned ? <HearButton voice={voice} zh={wordOf(id).hanzi} id="flash-hear" /> : null}
        <button
          type="button"
          className="act primary"
          id="flash-next"
          onClick={() => {
            if (!turned) {
              setTurned(true);
              hearHsk(voice, wordOf(id).hanzi);
              return;
            }
            setTurned(false);
            move(at + 1);
          }}
        >
          <Two en={turned ? "Next" : "Turn it over"} zh={turned ? "下一张" : "翻面"} />
        </button>
      </div>,
      `${at + 1}/${cards.length}`,
    );
  }
  const line = read(open.plan.say);
  const mood: CatMood = voice.phase === "listening" ? "listen" : voice.phase === "thinking" ? "think" : voice.phase === "speaking" ? "talk" : said?.outcome === "clear" ? "happy" : "idle";
  return frame(
    <section className="hsk-card" id="hsk-aloud">
      <div className="your-cat">
        <CatFigure mood={mood} level={voice.level} season="scholar" variant="peek" />
      </div>
      <p className="puzzle-ask">
        <Both en="Say today's line" zh="说说今天的句子" />
      </p>
      <SaidLine line={line} said={said} />
      {said?.outcome === "clear" ? <SealStamp kind="clear" /> : null}
      {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
    </section>,
    <SayDock voice={voice} zh={line.zh} onNext={done} next={said ? "Finish" : "Skip and finish"} nextZh={said ? "完成" : "跳过，完成"} onSaid={setSaid} />,
  );
}

function SaidLine({ line, said }: { line: Line; said: SayResult | null }) {
  return (
    <div className="hsk-example">
      <WordLine line={line} py marks={said && said.outcome !== "recognition_fail" ? said.marks : null} />
      <p className="verdict-mean">{line.en}</p>
    </div>
  );
}

/* ---------- Summary ---------- */

function Done({ session, onClose }: { session: OpenSession; onClose: () => void }) {
  const state = useHsk();
  const today = todayKey();
  const tomorrow = dueCount(state.words, addShanghaiDays(today, 1));
  const missed = [...new Set(state.log.filter((miss) => miss.day === today).map((miss) => miss.tag))] as ErrorTag[];
  const all = session.answered > 0 && session.right === session.answered;
  return (
    <Stage id="hsk-session" label="Lesson done. 课程完成" onClose={onClose} top={<p className="play-name"><Two en="Lesson done" zh="今天的课完成了" gap /></p>}>
      <section className="end-card" id="hsk-done">
        <div className="end-cat">
          <CatFigure mood="happy" season="scholar" variant="peek" />
          <SealStamp kind={all ? "clear" : "partial"} />
          <InkBurst burst={1} size={1.2} />
        </div>
        <h2>
          <Both en={`${session.right} of ${session.answered} right`} zh={`${session.answered} 题对了 ${session.right} 题`} />
        </h2>
        <p>
          {session.plan.newIds.length > 0 ? `${session.plan.newIds.length} new words. ` : ""}
          {tomorrow} words to review tomorrow. <small>{session.plan.newIds.length > 0 ? `学了 ${session.plan.newIds.length} 个新词，` : ""}明天复习 {tomorrow} 个词。</small>
        </p>
        {missed.length > 0 ? (
          <ul className="tag-list">
            {missed.map((tag) => (
              <li key={tag}>
                <span className="tag-chip">{tag}</span> {TAG_NAME[tag].en} <small>{TAG_NAME[tag].zh}</small>
              </li>
            ))}
          </ul>
        ) : null}
        <button type="button" className="act primary" id="hsk-finish" onClick={onClose}>
          <Two en="Done" zh="好的" />
        </button>
      </section>
    </Stage>
  );
}

