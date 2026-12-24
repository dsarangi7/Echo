import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stepWithinSet } from "../practice/cards";
import { readingText } from "../practice/pinyin";
import { HEAR_PACE_LABEL, HEAR_PACES } from "../practice/pace";
import { emptySession } from "../practice/session";
import { micHeardLine } from "../practice/score";
import { practiceLocalStorage } from "../practice/streak";
import { usePracticeStreak } from "../practice/usePracticeSignals";
import { lessonsForDeck } from "../practice/families";
import { byGoal, goalFor, useGoals } from "../practice/goals";
import { useWordDeck } from "../practice/useWordDeck";
import type { usePractice } from "../practice/usePractice";
import { DAILY_WORD_COUNT, WORD_PACK_NAME, WORD_PACK_ZH, meaningChoices, officeWords, practicePacks, spokenOf, wordDeckById } from "../practice/words";
import { MATCH_TIP_MS, readMatchTipSeen, writeMatchTipSeen } from "../ui/matchTip";
import { buzz, stampSound } from "../ui/feedback";
import { CatFigure, type CatMood } from "./CatFigure";
import { DayTask } from "./DayTask";
import type { StampKind } from "./SealStamp";
import { FeedbackLines } from "./FeedbackLines";
import { FlashCard } from "./FlashCard";
import { PackPicker } from "./PackPicker";
import { SessionStrip } from "./SessionStrip";
import { StreakChrome } from "./StreakChrome";
import { FamilyCard } from "./FamilyCard";
import { WordCard } from "./WordCard";
import { One, Two } from "../ui/first";
import { usePrefs } from "../ui/prefs";

type Practice = ReturnType<typeof usePractice>;

export function PracticePanel(practice: Practice & { active?: boolean; wordDeck?: boolean; deckId?: string | null }) {
  const {
    active = true,
    wordDeck = false,
    deckId = null,
    lang,
    index,
    item,
    pack,
    marks,
    outcome,
    heardPreview,
    kicker,
    heard,
    score,
    listening,
    jumpTo,
    hear,
    sayIt,
    pace,
    setPace,
    session,
    lineOutcome,
    resetSession,
  } = practice;
  const stepPack = practice.stepPack;
  const setPracticeLine = practice.setPracticeLine;
  const setOwnStreak = practice.setOwnStreak;
  const gradedText = practice.gradedText ?? "";
  const gradedPlain = practice.gradedPlain === true;
  const words = useWordDeck(lang, wordDeck);
  const chosenDeck = wordDeck ? wordDeckById(deckId) : null;
  const familyLesson = chosenDeck?.kind === "family" ? (lessonsForDeck(chosenDeck.id)[0] ?? null) : null;
  const [picking, setPicking] = useState(false);
  const day = usePracticeStreak();
  const [tipSeen, setTipSeen] = useState(() => readMatchTipSeen(practiceLocalStorage()));
  const tipIndex = useRef(index);

  const dismissTip = useCallback(() => {
    setTipSeen(true);
    writeMatchTipSeen(practiceLocalStorage());
  }, []);

  useEffect(() => {
    if (!active || tipSeen) return;
    const id = window.setTimeout(dismissTip, MATCH_TIP_MS);
    return () => window.clearTimeout(id);
  }, [active, dismissTip, tipSeen]);

  useEffect(() => {
    if (tipIndex.current === index) return;
    tipIndex.current = index;
    dismissTip();
  }, [dismissTip, index]);

  // The cat's mood follows the line: listening, thinking, then a short reaction.
  const [reaction, setReaction] = useState<CatMood | null>(null);
  const [stamp, setStamp] = useState<StampKind | null>(null);
  useEffect(() => {
    if (!lineOutcome) {
      setReaction(null);
      setStamp(null);
      return;
    }
    const next: CatMood = lineOutcome === "clear" ? "happy" : lineOutcome === "partial" ? "idle" : "oops";
    setReaction(next);
    if (lineOutcome === "clear" || lineOutcome === "partial") {
      setStamp(lineOutcome);
      const land = window.setTimeout(() => {
        stampSound();
        buzz("stamp");
      }, 110);
      const calm = window.setTimeout(() => setReaction(null), 3400);
      return () => {
        window.clearTimeout(land);
        window.clearTimeout(calm);
      };
    }
    setStamp(null);
    buzz("soft");
    const calm = window.setTimeout(() => setReaction(null), 3400);
    return () => window.clearTimeout(calm);
  }, [lineOutcome]);
  useEffect(() => {
    setStamp(null);
  }, [index]);
  const catMood: CatMood = listening
    ? "listen"
    : kicker === "Transcribing"
      ? "think"
      : practice.catMode === "talk"
        ? "talk"
        : (reaction ?? "idle");
  const buddy = (
    <button
      type="button"
      className={`cat-peek mood-${catMood}`}
      id="cat-peek"
      aria-label="Echo the cat. Tap to hear the line. 课猫：点一下听这句。"
      onClick={() => {
        dismissTip();
        buzz("tick");
        hear();
      }}
    >
      <CatFigure variant="peek" mood={catMood} level={listening || practice.catMode === "talk" ? practice.mouth : 0} />
    </button>
  );

  const wordMode = words.wordMode && !familyLesson;
  const showPacks = picking && !wordDeck;
  const activeWord = words.word;
  const finishWord = words.finish;

  useEffect(() => {
    setOwnStreak?.(wordMode);
    return () => setOwnStreak?.(false);
  }, [setOwnStreak, wordMode]);

  useEffect(() => {
    if (!wordMode || !activeWord) {
      setPracticeLine?.(null);
      return;
    }
    setPracticeLine?.({ text: spokenOf(activeWord), speak: "plain" });
  }, [activeWord, setPracticeLine, wordMode]);

  useEffect(() => {
    if (!wordMode || !activeWord || lineOutcome !== "clear" || !gradedPlain) return;
    if (gradedText !== spokenOf(activeWord)) return;
    finishWord(activeWord.id, false);
  }, [activeWord, finishWord, gradedPlain, gradedText, lineOutcome, wordMode]);

  const goals = useGoals();
  const sets = useMemo(() => byGoal(practicePacks(pack), goalFor(lang, goals[lang])), [goals, lang, pack]);
  const { characters } = usePrefs();

  const found = pack.findIndex((row) => row.set === item.set);
  const setStart = found < 0 ? 0 : found;
  let setEnd = setStart + 1;
  while (setEnd < pack.length && pack[setEnd]?.set === item.set) setEnd += 1;
  const setCount = Math.max(1, setEnd - setStart);
  const setPos = Math.min(setCount, Math.max(1, index - setStart + 1));
  const primary = readingText(lang, item);
  const meaning = lang === "en" ? item.zh : item.en;
  const setTitle = wordDeck ? (chosenDeck?.name ?? WORD_PACK_NAME) : lang === "en" ? item.zhSet : item.set;
  const setSub = wordDeck ? (chosenDeck?.zh ?? WORD_PACK_ZH) : lang === "en" ? item.set : item.zhSet;
  const quietStart =
    (kicker === "Hello" || kicker === "Practice" || kicker === "Note") &&
    outcome !== "recognition_fail" &&
    !lineOutcome &&
    !score;

  const move = useCallback(
    (delta: -1 | 1) => {
      if (familyLesson) return;
      if (wordMode) {
        words.move(delta);
        return;
      }
      if (typeof stepPack === "function") stepPack(delta);
      else jumpTo(stepWithinSet(pack, index, delta));
    },
    [familyLesson, index, jumpTo, pack, stepPack, wordMode, words],
  );

  const choose = useCallback(
    (at: number, name: string) => {
      setPicking(false);
      if (name !== item.set) jumpTo(at);
    },
    [item.set, jumpTo],
  );

  useEffect(() => {
    if (wordDeck) setPicking(false);
  }, [wordDeck]);

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && showPacks) {
        event.preventDefault();
        setPicking(false);
        return;
      }
      if (showPacks) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        move(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        move(-1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, move, showPacks]);

  return (
    <section className="card practice-card" aria-label="Practice">
      <div className="deck-bar">
        {wordDeck ? (
          <div className={familyLesson ? "deck-current is-family" : "deck-current"}>
            <span className="pack-kicker">Word deck · 单词卡</span>
            <b id="setlabel">{setTitle}</b>
            <small>
              {familyLesson ? setSub : `${setSub} · ${words.cursor + 1} / ${Math.max(1, words.words.length)}`}
            </small>
          </div>
        ) : (
          <button
            type="button"
            id="pack-toggle"
            className={showPacks ? "pack-toggle on" : "pack-toggle"}
            aria-expanded={showPacks}
            onClick={() => setPicking((open) => !open)}
          >
            <span className="pack-kicker">
              <One en={showPacks ? "Back to the card" : "Change lesson"} zh={showPacks ? "返回卡片" : "换一组"} />
            </span>
            <b id="setlabel">{setTitle}</b>
            <small>
              {setSub}
            </small>
          </button>
        )}
        {familyLesson ? null : (
          <p
            id="progress"
            aria-label={wordMode ? `${words.doneCount} of ${DAILY_WORD_COUNT} words done today. 今天完成 ${words.doneCount} 个。` : undefined}
          >
            {wordMode ? `${words.doneCount}/${DAILY_WORD_COUNT}` : `${setPos} / ${setCount}`}
          </p>
        )}
      </div>

      {showPacks ? (
        <PackPicker lang={lang} sets={sets} active={item.set} onSelect={choose} />
      ) : familyLesson ? (
        <FamilyCard lesson={familyLesson} />
      ) : wordMode && activeWord ? (
        <>
          <p
            id="word-day"
            className={words.doneCount >= DAILY_WORD_COUNT ? "word-day is-complete" : "word-day"}
            role="status"
          >
            <b>
              {words.doneCount}/{DAILY_WORD_COUNT}
            </b>
            <span>{words.doneCount >= DAILY_WORD_COUNT ? "Today's words are done" : "Today's words"}</span>
            <small>{words.doneCount >= DAILY_WORD_COUNT ? "今天的词完成了" : "今天的词"}</small>
            <span className="word-pips" aria-hidden="true">
              {words.words.map((entry) => (
                <i key={entry.id} className={words.doneIds.includes(entry.id) ? "on" : undefined} />
              ))}
            </span>
          </p>
          <WordCard
            index={words.cursor}
            count={words.words.length}
            word={activeWord}
            flipped={words.flipped}
            done={words.doneIds.includes(activeWord.id)}
            choices={meaningChoices(officeWords, activeWord, words.todayKey ?? "")}
            onFlip={() => words.setFlipped((open) => !open)}
            onPick={(id) => {
              words.finish(id, true);
              words.setFlipped(true);
            }}
            onJump={move}
          />
        </>
      ) : wordDeck ? (
        <p className="status-note" role="status">
          No words in this deck yet. 这组还没有词。
        </p>
      ) : (
        <FlashCard
          index={index}
          setStart={setStart}
          setCount={setCount}
          setPos={setPos}
          setTitle={setTitle}
          setSub={setSub}
          nextIndex={stepWithinSet(pack, index, 1)}
          prevIndex={stepWithinSet(pack, index, -1)}
          lang={lang}
          primary={primary}
          meaning={meaning}
          hanzi={lang === "zh" && characters ? item.zh : undefined}
          marks={marks}
          unrecognized={outcome === "recognition_fail"}
          onJump={move}
          stamp={stamp}
          buddy={buddy}
        />
      )}

      {showPacks || familyLesson ? null : (
        <div className="thumb-dock">
          {quietStart ? null : (
            <div className={outcome === "recognition_fail" ? "result recognition" : "result"} id="result" aria-live="polite">
              <p className={outcome === "recognition_fail" ? "kicker mic-heard" : "kicker"} id="kicker">
                {kicker}
              </p>
              <p id="heard" className={outcome === "recognition_fail" ? "fail-headline" : undefined}>
                {heard}
              </p>
              {lineOutcome ? (
                <FeedbackLines
                  lang={lang}
                  kind={lineOutcome}
                  session={session ?? emptySession()}
                  day={{ clears: day.todayClears, goal: day.goal, complete: day.dayComplete }}
                />
              ) : null}
              {outcome === "recognition_fail" ? (
                <>
                  <p id="heard-preview" className="heard-muted">
                    {micHeardLine(lang, heardPreview)}
                  </p>
                  <div className="fail-actions">
                    <button type="button" className="act primary" id="retry-hear" onClick={() => { dismissTip(); hear(); }}>
                      <Two en="Hear it" zh="听一听" />
                    </button>
                    <button type="button" className="act ghost" id="retry-say" onClick={() => { dismissTip(); sayIt(); }}>
                      <Two en="Try again" zh="再说一次" />
                    </button>
                  </div>
                </>
              ) : (
                <p id="score">{score}</p>
              )}
            </div>
          )}
          <DayTask view={day} />
          <div className="pace">
            <p className="pace-label" id="pace-label">
              <b>
                <One en="Pace" zh="语速" />
              </b>
            </p>
            <div className="pace-switch" role="group" aria-labelledby="pace-label">
              {HEAR_PACES.map((id) => (
                <button
                  key={id}
                  type="button"
                  id={`pace-${id}`}
                  className={pace === id ? "on" : undefined}
                  aria-pressed={pace === id}
                  onClick={() => setPace(id)}
                >
                  <Two as="span" en={HEAR_PACE_LABEL[id].en} zh={HEAR_PACE_LABEL[id].zh} />
                </button>
              ))}
            </div>
          </div>

          <div className="actions">
            <button type="button" className="act primary" id="hear" onClick={() => { dismissTip(); hear(); }}>
              <Two en="Hear it" zh="听一听" />
            </button>
            <button type="button" className={listening ? "act primary live" : "act primary"} id="say" aria-pressed={listening} onClick={() => { dismissTip(); sayIt(); }}>
              <Two en={listening ? "Stop" : "Say it"} zh={listening ? "点此结束" : "说一说"} />
            </button>
          </div>
        </div>
      )}

      {!showPacks && !wordDeck && outcome !== "recognition_fail" && !tipSeen ? (
        <div className="match-tip" id="match-tip" role="status">
          <p className="match-tip-kicker">
            <One en="What the marks mean" zh="这些标记是什么" />
          </p>
          <p className="legend" id="legend-match">
            <span className="sw ok" />
            <One en="matched" zh="对上了" />
            <span className="sw bad" />
            <One en="missed" zh="没对上" />
          </p>
          <p className="legend" id="legend-score">
            <One en={lang === "en" ? "It checks words, not your accent." : "It checks each syllable, not your accent."} zh={lang === "en" ? "按词比对，不给口音打分。" : "按字比对，不给口音打分。"} />
          </p>
        </div>
      ) : null}
      {!showPacks && !familyLesson && outcome === "recognition_fail" ? (
        <p className="match-tip" id="legend-match">
          <span className="sw unk" />
          {lang === "zh"
            ? "没标成错。识别可能偏了，不是你说错。 Not marked wrong — recognition may be off."
            : "Not marked wrong — recognition may be off. 没标成错，可能是识别偏了。"}
        </p>
      ) : null}
      {familyLesson ? null : (
        <>
          <SessionStrip lang={lang} session={session ?? emptySession()} onReset={resetSession ?? (() => undefined)} />
          <StreakChrome lang={lang} session={session ?? emptySession()} />
        </>
      )}
    </section>
  );
}
