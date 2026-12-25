import { AnimatePresence, MotionConfig } from "framer-motion";
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import type { Scene } from "./coach/content";
import type { Run } from "./coach/plan";
import { FriendsPage, type FriendsView } from "./components/friends/FriendsPage";
import { GamePlay } from "./components/games/GamePlay";
import { BottomNav, PageBar, TopBar } from "./components/home/Bars";
import { HomePanel } from "./components/home/HomePanel";
import { PlaySheet } from "./components/home/PlaySheet";
import { Landing } from "./components/Landing";
import { LearnPanel } from "./components/LearnPanel";
import { ModelInterstitial } from "./components/ModelInterstitial";
import { MorePanel } from "./components/MorePanel";
import { CoachRun } from "./components/play/CoachRun";
import { PuzzlePlay, type PuzzleMode } from "./components/play/PuzzlePlay";
import { WatchPlayer } from "./components/play/WatchPlayer";
import { PlusSheet } from "./components/PlusSheet";
import { PracticePanel } from "./components/PracticePanel";
import { ProfilePage } from "./components/ProfilePage";
import { PuzzlePanel } from "./components/PuzzlePanel";
import { SealToast } from "./components/SealToast";
import { SettingsSheet } from "./components/SettingsSheet";
import { TranslatePanel } from "./components/TranslatePanel";
import { WatchPanel } from "./components/WatchPanel";
import { refreshCommunity, useCommunity, waitingCount } from "./friends/account";
import { decodeChallenge } from "./friends/code";
import { syncNativeReminders } from "./native/syncReminders";
import { refreshPlus, usePlus } from "./plus/store";
import { firstLineOf, goalStore } from "./practice/goals";
import { startReminderRuntime } from "./practice/reminder-runtime";
import { practiceLocalStorage } from "./practice/streak";
import { usePractice } from "./practice/usePractice";
import { introLine, introReading } from "./speech/intro";
import { useTranslate } from "./translate/useTranslate";
import { startBackButton, useBack } from "./ui/back";
import { Both, One, Two, setLearning } from "./ui/first";
import { GoContext, type GameStart, type Go, type Tab } from "./ui/go";
import { clearLandingDismissed, readAppTab, readLandingDismissed, writeAppTab, writeLandingDismissed } from "./ui/landing";

/** Loaded when it is opened. The course data is not needed for anything else. */
const HskPanel = lazy(() => import("./components/hsk/HskPanel"));

/** One thing over the tabs at a time. Friends stays open underneath a game started from it. */
type Over = { game: GameStart } | { run: Run } | { puzzles: PuzzleMode } | { watch: Scene };

/** Pages opened from a tab, with a Back arrow. */
type Page = "practice" | "translate" | "hsk";
const PAGE_NAME: Record<Page, { en: string; zh: string }> = {
  practice: { en: "Speak", zh: "开口说" },
  translate: { en: "Translate", zh: "翻译" },
  hsk: { en: "HSK 1", zh: "考试课程" },
};

/** A challenge link opens the app with the code after the #. */
function codeInAddress(): string {
  if (typeof location === "undefined" || !location.hash.includes("EC1.")) return "";
  try {
    const text = decodeURIComponent(location.hash.slice(1));
    return decodeChallenge(text) ? text : "";
  } catch {
    return "";
  }
}

export function App() {
  const practice = usePractice();
  const translate = useTranslate();
  const { lang, setLanguage, jumpTo } = practice;
  const [tab, setTab] = useState<Tab>(() => readAppTab(practiceLocalStorage()));
  const [page, setPage] = useState<Page | null>(null);
  const [over, setOver] = useState<Over | null>(null);
  const [linkCode, setLinkCode] = useState(codeInAddress);
  const [friends, setFriends] = useState<FriendsView | null>(linkCode ? "code" : null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [playOpen, setPlayOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const plus = usePlus();
  const waiting = waitingCount(useCommunity());
  // Someone who opened a friend's challenge wants to play it, not to read a welcome.
  const [showLanding, setShowLanding] = useState(() => !linkCode && !readLandingDismissed(practiceLocalStorage()));
  // Before the first render, so no label starts in the wrong language. Then before each paint.
  useState(() => setLearning(lang));
  useLayoutEffect(() => setLearning(lang), [lang]);
  const [startGoal] = useState(() => goalStore.read());

  useEffect(() => startReminderRuntime(), []);
  useEffect(() => {
    void syncNativeReminders();
    void refreshPlus();
  }, []);
  useEffect(() => startBackButton(), []);
  useEffect(() => {
    // The code leaves the address, so a reload does not open the same challenge again.
    if (linkCode) history.replaceState(null, "", location.pathname + location.search);
    const follow = () => {
      const code = codeInAddress();
      if (!code) return;
      setLinkCode(code);
      setFriends("code");
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [linkCode]);

  // Friends: once at the start, then while Home is open and in front.
  useEffect(() => {
    void refreshCommunity();
    if (tab !== "home") return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshCommunity();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [tab]);

  const { quiet: hushPractice } = practice;
  const { quiet: hushTranslate } = translate;
  const hush = useCallback(() => {
    hushPractice();
    hushTranslate();
  }, [hushPractice, hushTranslate]);

  const openTab = useCallback(
    (next: Tab) => {
      hush();
      setPage(null);
      setTab(next);
      writeAppTab(practiceLocalStorage(), next);
      window.scrollTo(0, 0);
    },
    [hush],
  );
  const openPage = useCallback(
    (next: Page) => {
      hush();
      setPage(next);
      window.scrollTo(0, 0);
    },
    [hush],
  );

  const go = useMemo<Go>(
    () => ({
      tab: openTab,
      practice: (set) => {
        openPage("practice");
        if (set) jumpTo(firstLineOf(lang, set));
      },
      translate: () => openPage("translate"),
      hsk: () => openPage("hsk"),
      puzzles: (mode) => {
        hush();
        setOver({ puzzles: mode });
      },
      game: (start) => {
        hush();
        setOver({ game: start });
      },
      run: (run) => {
        hush();
        setOver({ run });
      },
      watch: (scene) => {
        hush();
        setOver({ watch: scene });
      },
      friends: (view = "list") => {
        hush();
        setFriends(view);
      },
      play: () => setPlayOpen(true),
      plus: () => setPlusOpen(true),
      settings: () => setSettingsOpen(true),
      stats: () => setStatsOpen(true),
    }),
    [hush, jumpTo, lang, openPage, openTab],
  );

  useBack(page !== null && !showLanding, () => {
    hush();
    setPage(null);
  });

  function dismissLanding(at: number | null) {
    const first = !readLandingDismissed(practiceLocalStorage());
    writeLandingDismissed(practiceLocalStorage());
    setShowLanding(false);
    // Reading the welcome screen again should not lose the learner's place.
    if (at !== null && (first || goalStore.read()[lang] !== startGoal[lang])) jumpTo(at);
  }

  function replayLanding() {
    hush();
    clearLandingDismissed(practiceLocalStorage());
    setSettingsOpen(false);
    setShowLanding(true);
  }

  const catFromTranslate = translate.catMode !== "idle";
  const practicing = page === "practice";
  const close = () => setOver(null);
  const closeFriends = () => {
    setFriends(null);
    setLinkCode("");
  };

  return (
    <MotionConfig reducedMotion="user">
      <GoContext.Provider value={go}>
        {showLanding ? (
          <Landing
            lang={lang}
            catMode={catFromTranslate ? translate.catMode : practice.catMode}
            mouth={catFromTranslate ? translate.mouth : practice.mouth}
            greeting={introReading(lang)}
            greetingAside={introLine(lang === "en" ? "zh" : "en")}
            onLang={setLanguage}
            onIntroduce={practice.introduce}
            onStart={dismissLanding}
          />
        ) : null}
        <div className={page ? "wrap is-page" : "wrap is-tab"} inert={showLanding ? true : undefined}>
          {page ? (
            <PageBar id={page} {...PAGE_NAME[page]} onBack={() => { hush(); setPage(null); }} />
          ) : (
            <TopBar plus={plus.active} />
          )}

          <main className="stage">
            <div hidden={!practicing}>
              <PracticePanel {...practice} active={practicing && !showLanding && over === null} />
            </div>
            <div hidden={page !== "translate"}>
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
            {page === "hsk" ? (
              <Suspense fallback={<p className="status-note" role="status"><One en="Opening HSK 1…" zh="正在打开 HSK 1…" /></p>}>
                <HskPanel />
              </Suspense>
            ) : null}
            {page ? null : tab === "home" ? (
              <HomePanel key={lang} lang={lang} set={practice.item.set} />
            ) : tab === "puzzles" ? (
              <PuzzlePanel key={lang} lang={lang} plus={plus.active} />
            ) : tab === "learn" ? (
              <LearnPanel key={lang} lang={lang} index={practice.index} plus={plus.active} onLang={setLanguage} />
            ) : tab === "watch" ? (
              <WatchPanel key={lang} lang={lang} />
            ) : (
              <MorePanel key={lang} lang={lang} plus={plus.active} onLang={setLanguage} onIntro={replayLanding} />
            )}
          </main>

          <section className="notices" aria-label="Notices. 提示" hidden={!page || page === "hsk"}>
            {practice.kicker === "Note" && practice.heard ? (
              <p className="notice-line" id="notice-heard" role="status">
                {practice.heard}
              </p>
            ) : null}
            {practice.slowHint ? (
              <p className="slow-hint" id="slow-hint" role="status">
                <Both en="Say it is slow on this phone. Switch to the Fast voice model?" zh="这台手机识别有点慢，换成快速模型吗？" />
                <button type="button" className="act primary" onClick={practice.useFastModel}>
                  <Two en="Use Fast" zh="换成快速" />
                </button>
                <button type="button" className="act ghost" onClick={practice.dismissSlowHint}>
                  <Two en="Keep" zh="不用了" />
                </button>
              </p>
            ) : null}
            <ModelInterstitial onHearFirst={practice.hear} />
            <p className="status-note" id="model-note" aria-live="polite">
              {practice.modelNote}
            </p>
            <p id="err">{practice.error}</p>
          </section>
          {page ? null : <BottomNav tab={tab} onTab={openTab} badge={waiting} />}
        </div>

        <AnimatePresence>
          {statsOpen ? <ProfilePage key="stats" lang={lang} onClose={() => setStatsOpen(false)} /> : null}
          {friends && !showLanding ? <FriendsPage key={`friends-${linkCode}`} lang={lang} view={friends} code={linkCode} onClose={closeFriends} /> : null}
          {over && "puzzles" in over ? <PuzzlePlay key={`p-${over.puzzles}`} mode={over.puzzles} lang={lang} plus={plus.active} onClose={close} onPlus={go.plus} /> : null}
          {over && "game" in over ? <GamePlay key={`g-${over.game.game}-${over.game.serverId ?? over.game.duel?.id ?? over.game.to?.id ?? ""}`} start={over.game} lang={lang} set={practice.item.set} plus={plus.active} onClose={close} /> : null}
          {over && "run" in over ? <CoachRun key={over.run.id} run={over.run} plus={plus.active} onClose={close} onPlus={go.plus} /> : null}
          {over && "watch" in over ? <WatchPlayer key={over.watch.id} scene={over.watch} plus={plus.active} onClose={close} /> : null}
          {playOpen ? <PlaySheet key="play" onClose={() => setPlayOpen(false)} /> : null}
        </AnimatePresence>
        <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} onPlus={() => setPlusOpen(true)} />
        <AnimatePresence>{plusOpen ? <PlusSheet onClose={() => setPlusOpen(false)} /> : null}</AnimatePresence>
        <SealToast />
      </GoContext.Provider>
    </MotionConfig>
  );
}
