import { Suspense, lazy, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { CoachPanel } from "./components/CoachPanel";
import { Landing } from "./components/Landing";
import { ModeNav, type EchoMode } from "./components/ModeNav";
import { ModelInterstitial } from "./components/ModelInterstitial";
import { PlusSheet } from "./components/PlusSheet";
import { PracticePanel } from "./components/PracticePanel";
import { PuzzlePanel } from "./components/PuzzlePanel";
import { SealToast } from "./components/SealToast";
import { SettingsSheet } from "./components/SettingsSheet";
import { TranslatePanel } from "./components/TranslatePanel";
import { syncNativeReminders } from "./native/syncReminders";
import { refreshPlus, usePlus } from "./plus/store";
import { startReminderRuntime } from "./practice/reminder-runtime";
import { practiceLocalStorage } from "./practice/streak";
import { usePractice } from "./practice/usePractice";
import { introLine, introReading } from "./speech/intro";
import { wordDecksFor } from "./practice/words";
import { useTranslate } from "./translate/useTranslate";
import { startBackButton } from "./ui/back";
import { clearLandingDismissed, readAppMode, readLandingDismissed, writeAppMode, writeLandingDismissed } from "./ui/landing";

const SHOW_WORD_DECKS = false;
/** Loaded when its tab opens. The course data is not needed for anything else. */
const HskPanel = lazy(() => import("./components/hsk/HskPanel"));

export function App() {
  const practice = usePractice();
  const translate = useTranslate();
  const { lang, setLanguage } = practice;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const plus = usePlus();
  const [showLanding, setShowLanding] = useState(() => !readLandingDismissed(practiceLocalStorage()));
  const [mode, setMode] = useState<EchoMode>(() => readAppMode(practiceLocalStorage()));
  const [deckPick, setDeckPick] = useState<string | null>(null);
  // Word decks are hidden for now. Tabs: Practice, Translate, Puzzles, Coach, and HSK 1 in 中文.
  const decks = SHOW_WORD_DECKS ? wordDecksFor(lang) : [];
  const activeDeck = decks.find((deck) => deck.id === deckPick) ?? decks[0] ?? null;
  const shownMode: EchoMode = (mode === "words" && decks.length === 0) || (mode === "hsk" && lang !== "zh") ? "practice" : mode;
  const practicing = shownMode === "practice" || shownMode === "words";

  useEffect(() => startReminderRuntime(), []);

  useEffect(() => {
    void syncNativeReminders();
  }, []);

  useEffect(() => startBackButton(), []);

  useEffect(() => {
    void refreshPlus();
  }, []);

  const greeting = introReading(lang);
  const greetingAside = introLine(lang === "en" ? "zh" : "en");
  const catFromTranslate = translate.catMode !== "idle";
  const catMode = catFromTranslate ? translate.catMode : practice.catMode;

  function selectMode(next: EchoMode) {
    if (next === mode) return;
    practice.quiet();
    translate.quiet();
    writeAppMode(practiceLocalStorage(), next);
    setMode(next);
  }

  function openWordDeck(id: string) {
    if (!decks.some((deck) => deck.id === id)) return;
    setDeckPick(id);
    if (mode !== "words") selectMode("words");
  }

  function dismissLanding() {
    writeLandingDismissed(practiceLocalStorage());
    setShowLanding(false);
  }

  function replayLanding() {
    practice.quiet();
    translate.quiet();
    clearLandingDismissed(practiceLocalStorage());
    setSettingsOpen(false);
    setShowLanding(true);
  }

  return (
    <>
    {showLanding ? (
      <Landing
        lang={lang}
        catMode={catMode}
        mouth={catFromTranslate ? translate.mouth : practice.mouth}
        greeting={greeting}
        greetingAside={greetingAside}
        onIntroduce={() => {
          translate.quiet();
          practice.introduce();
          dismissLanding();
        }}
        onStart={dismissLanding}
      />
    ) : null}
    <div className="wrap" inert={showLanding ? true : undefined}>
      <header className="hello">
        <h1 className="brand">
          <span className="brand-seal" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="34" height="34">
              <rect x="1.5" y="1.5" width="37" height="37" rx="6" fill="var(--seal)" />
              <text x="20" y="18" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFF6EA" fontFamily="'Echo Serif SC', serif">课</text>
              <text x="20" y="33" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFF6EA" fontFamily="'Echo Serif SC', serif">猫</text>
            </svg>
          </span>
          <span className="brand-word">
            <span className="sr-only">课猫 </span>Echo
          </span>
        </h1>
        <div className="top-actions">
          <div className="lang-switch" role="group" aria-label="Language to practice">
            <button
              type="button"
              id="lang-en"
              className={lang === "en" ? "on" : undefined}
              aria-pressed={lang === "en"}
              onClick={() => setLanguage("en")}
            >
              <span>English</span>
              <small>练英语</small>
            </button>
            <button
              type="button"
              id="lang-zh"
              className={lang === "zh" ? "on" : undefined}
              aria-pressed={lang === "zh"}
              onClick={() => setLanguage("zh")}
            >
              <span>中文</span>
              <small>练中文</small>
            </button>
          </div>
          <button
            type="button"
            className="settings-open"
            id="open-settings"
            aria-label="Settings. 设置"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            aria-controls="settings-sheet"
            onClick={() => setSettingsOpen(true)}
          >
            <svg className="settings-gear" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z"
              />
              <path
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
                d="M19.4 13.1a7.7 7.7 0 0 0 .1-2.2l1.7-1.3-1.8-3.1-2 .6a7.6 7.6 0 0 0-1.9-1.1L15.1 4h-3.6l-.4 2a7.6 7.6 0 0 0-1.9 1.1l-2-.6-1.8 3.1 1.7 1.3a7.7 7.7 0 0 0 0 2.2l-1.7 1.3 1.8 3.1 2-.6a7.6 7.6 0 0 0 1.9 1.1l.4 2h3.6l.4-2a7.6 7.6 0 0 0 1.9-1.1l2 .6 1.8-3.1-1.7-1.3Z"
              />
            </svg>
          </button>
        </div>
      </header>

      <ModeNav
        mode={shownMode}
        hsk={lang === "zh"}
        decks={decks}
        deckId={shownMode === "words" ? (activeDeck?.id ?? null) : null}
        onChange={selectMode}
        onPickDeck={openWordDeck}
      />

      <div className="stage">
        <div hidden={!practicing}>
          <PracticePanel
            {...practice}
            active={practicing && !showLanding}
            wordDeck={shownMode === "words"}
            deckId={shownMode === "words" ? (activeDeck?.id ?? null) : null}
          />
        </div>
        <div hidden={shownMode !== "translate"}>
          <TranslatePanel
            choice={translate.choice}
            text={translate.text}
            result={translate.result}
            resultLang={translate.resultLang}
            note={translate.note}
            tone={translate.tone}
            phase={translate.phase}
            onChoice={translate.onChoice}
            onText={translate.onText}
            onSwap={translate.onSwap}
            onTranslate={translate.onTranslate}
            onSpeak={translate.onSpeak}
            onHear={translate.onHear}
            onCopy={translate.onCopy}
          />
        </div>
        {shownMode === "puzzles" ? <PuzzlePanel key={lang} lang={lang} plus={plus.active} onPlus={() => setPlusOpen(true)} /> : null}
        {shownMode === "coach" ? <CoachPanel key={lang} lang={lang} set={practice.item.set} plus={plus.active} onPlus={() => setPlusOpen(true)} /> : null}
        {shownMode === "hsk" ? (
          <Suspense fallback={<p className="status-note" role="status">Opening HSK 1… 正在打开…</p>}>
            <HskPanel />
          </Suspense>
        ) : null}
      </div>
      <section className="notices" aria-label="Notices. 提示" hidden={!practicing && shownMode !== "translate"}>
        {practice.kicker === "Note" && practice.heard ? (
          <p className="notice-line" id="notice-heard" role="status">
            {practice.heard}
          </p>
        ) : null}
        {practice.slowHint ? (
          <p className="slow-hint" id="slow-hint" role="status">
            <span>
              Say it is slow on this phone. Switch to the Fast voice model? 这台手机识别有点慢，换成快速模型吗？
            </span>
            <button type="button" className="act primary" onClick={practice.useFastModel}>
              <b>Use Fast</b>
              <small>换成快速</small>
            </button>
            <button type="button" className="act ghost" onClick={practice.dismissSlowHint}>
              <b>Keep</b>
              <small>不用了</small>
            </button>
          </p>
        ) : null}
        <ModelInterstitial onHearFirst={practice.hear} />
        <p className="status-note" id="model-note" aria-live="polite">
          {practice.modelNote}
        </p>
        <p id="err">{practice.error}</p>
      </section>
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} onShowLanding={replayLanding} onPlus={() => setPlusOpen(true)} />
      <AnimatePresence>{plusOpen ? <PlusSheet onClose={() => setPlusOpen(false)} /> : null}</AnimatePresence>
      <SealToast />
    </div>
    </>
  );
}
