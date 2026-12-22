import { useCallback, useEffect, useRef, useState } from "react";
import { stepWithinSet } from "./cards";
import { packError, packs } from "./packs";
import { gradeTranscript, isShortZhLine, recognitionFailHeadline, type GradeOutcome } from "./score";
import { publishPracticeSnapshot } from "./reminder-runtime";
import { applyOutcome, classifyLine, emptySession, readBrowserSession, writeBrowserSession, type AttemptOutcome, type SessionTally } from "./session";
import { practiceLocalStorage, recordClearMatch } from "./streak";
import { playEncourage, playVictory } from "../speech/victory";
import { hearPaceRate, type HearPace } from "./pace";
import { loadHearPaces, loadIndexes, loadLang, saveHearPaces, saveIndexes, saveLang } from "./storage";
import { syncNativeReminders } from "../native/syncReminders";
import { SITE_DESCRIPTION_EN, SITE_DESCRIPTION_ZH, SITE_TITLE } from "../ui/seo";
import type { CaptureHandle, MicFailure } from "../speech/record";
import {
  MIN_SPEECH_MS,
  SHORT_ZH_MIN_SPEECH_MS,
  createRecordingContext,
  isSecurePage,
  micFailureMessage,
  releaseStream,
  requestMicrophone,
  startCapture,
} from "../speech/record";
import { resampleTo16k } from "../speech/resample";
import { introLine } from "../speech/intro";
import { DOWNLOAD_LABEL } from "../speech/model";
import { ensureModel, setVoiceModelChoice, subscribeModel, transcribe, voiceModelChoice } from "../speech/stt";
import { hearFailCopy, setSpeakingRate, speakIntro, speakLine, speakPlain, stopSpeaking, type HearFailReason } from "../speech/tts";
import type { CatMode, Lang, Sentence } from "./types";
import { loadSoundOf } from "./zhSound";
import { readPrefs } from "../ui/prefs";
import { rememberLine } from "../coach/memory";

function micNote(kind: MicFailure): string {
  return micFailureMessage(kind, { secure: isSecurePage() });
}

/** A line that is not one of the 200 sentence clips. Office words use the device voice. */
export type PracticeLine = {
  text: string;
  speak: "plain";
};

const PROMPT_EN = "Tap Hear it, then Say it. 先听一听，再说一说。";
const PROMPT_ZH = "点「听一听」，再点「说一说」。 Hear it, then say it.";

/** Spoken line for Hear it fallback and Say it. Chinese stays 汉字 so Piper and Whisper are unchanged. */
function primaryText(lang: Lang, item: Sentence): string {
  return lang === "en" ? item.en : item.zh;
}

export function usePractice() {
  const [lang, setLang] = useState<Lang>(loadLang);
  const [indexes, setIndexes] = useState(loadIndexes);
  const [paces, setPaces] = useState(loadHearPaces);
  const [marks, setMarks] = useState<boolean[] | null>(null);
  const [outcome, setOutcome] = useState<GradeOutcome | "idle">("idle");
  const [heardPreview, setHeardPreview] = useState("");
  const [catMode, setCatMode] = useState<CatMode>("idle");
  const [mouth, setMouth] = useState(0);
  const [kicker, setKicker] = useState("Hello");
  const [heard, setHeard] = useState(() => introLine(loadLang()));
  const [score, setScore] = useState("");
  const [modelNote, setModelNote] = useState(DOWNLOAD_LABEL);
  const [listening, setListening] = useState(false);
  const [runtimeError, setRuntimeError] = useState("");
  const [session, setSession] = useState<SessionTally>(readBrowserSession);
  const [lineOutcome, setLineOutcome] = useState<AttemptOutcome | null>(null);
  const [slowHint, setSlowHint] = useState(false);
  const [gradedText, setGradedText] = useState("");
  const [gradedPlain, setGradedPlain] = useState(false);

  const tokenRef = useRef(0);
  const lineRef = useRef<PracticeLine | null>(null);
  const ownStreakRef = useRef(false);
  const captureRef = useRef<CaptureHandle | null>(null);
  const langRef = useRef<Lang>(lang);
  const indexRef = useRef(0);
  const paceRef = useRef(paces);
  const sessionRef = useRef(session);
  const timersRef = useRef<number[]>([]);

  const pack = packs[lang];
  const index = Math.min(indexes[lang], pack.length - 1);
  const item = pack[index];
  langRef.current = lang;
  indexRef.current = index;
  paceRef.current = paces;
  sessionRef.current = session;
  const pace = paces[lang];

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timersRef.current = [];
  }, []);

  const resetPractice = useCallback(() => {
    setMarks(null);
    setOutcome("idle");
    setHeardPreview("");
    setLineOutcome(null);
    setGradedText("");
    setGradedPlain(false);
    setKicker("Practice");
    setScore("");
    setHeard(langRef.current === "en" ? PROMPT_EN : PROMPT_ZH);
  }, []);

  const recordOutcome = useCallback((outcome: AttemptOutcome) => {
    const next = applyOutcome(sessionRef.current, outcome);
    sessionRef.current = next;
    setSession(next);
    setLineOutcome(outcome);
    writeBrowserSession(next);
    // The coach brings missed lines back. Word cards are not pack lines.
    if (!lineRef.current) rememberLine(langRef.current, indexRef.current, outcome);
    if (outcome === "clear") {
      if (!ownStreakRef.current) recordClearMatch(practiceLocalStorage(), new Date());
      playVictory();
    } else if (readPrefs().feedback) {
      // Let the stamp / cat reaction land first, then a kind "try again" in the other language.
      const learning = langRef.current;
      window.setTimeout(() => playEncourage(learning), 450);
    }
    if (outcome === "clear" || outcome === "partial") {
      void publishPracticeSnapshot();
      void syncNativeReminders();
    }
  }, []);

  const resetSession = useCallback(() => {
    const next = emptySession();
    sessionRef.current = next;
    setSession(next);
    setLineOutcome(null);
    setGradedText("");
    setGradedPlain(false);
    setMarks(null);
    setOutcome("idle");
    setHeardPreview("");
    setKicker("Practice");
    setScore("");
    setHeard(langRef.current === "en" ? PROMPT_EN : PROMPT_ZH);
    writeBrowserSession(next);
  }, []);

  const setOwnStreak = useCallback((on: boolean) => {
    ownStreakRef.current = on;
  }, []);

  const stopAudio = useCallback(() => {
    tokenRef.current += 1;
    stopSpeaking();
    captureRef.current?.cancel();
    captureRef.current = null;
    setListening(false);
    clearTimers();
    setMouth(0);
    setCatMode("idle");
  }, [clearTimers]);

  const setPracticeLine = useCallback(
    (line: PracticeLine | null) => {
      const prev = lineRef.current?.text ?? "";
      const next = line?.text ?? "";
      lineRef.current = line;
      if (prev === next) return;
      stopAudio();
      resetPractice();
    },
    [resetPractice, stopAudio],
  );

  useEffect(() => {
    saveIndexes(indexes);
  }, [indexes]);

  useEffect(() => {
    saveHearPaces(paces);
  }, [paces]);

  useEffect(() => {
    const zh = lang === "zh";
    document.title = SITE_TITLE;
    document.documentElement.lang = zh ? "zh-CN" : "en";
    const description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute("lang", zh ? "zh-CN" : "en");
      description.setAttribute("content", zh ? SITE_DESCRIPTION_ZH : SITE_DESCRIPTION_EN);
    }
  }, [lang]);

  const noteFailure = useCallback((message: string) => {
    setCatMode("idle");
    setListening(false);
    setMouth(0);
    setMarks(null);
    setOutcome("idle");
    setHeardPreview("");
    setKicker("Note");
    setScore("");
    setHeard(message);
    setLineOutcome(null);
  }, []);

  const playIntro = useCallback(
    (next: Lang, quiet = false) => {
      const token = ++tokenRef.current;
      captureRef.current?.cancel();
      captureRef.current = null;
      setListening(false);
      clearTimers();
      setMarks(null);
      setOutcome("idle");
      setHeardPreview("");
      setLineOutcome(null);
      setScore("");
      setMouth(0);
      setCatMode("idle");
      setKicker("Hello");
      setHeard(introLine(next));
      speakIntro(next, {
        onStart: () => {
          if (token !== tokenRef.current) return;
          setCatMode("talk");
        },
        onMouth: (open) => {
          if (token !== tokenRef.current) return;
          setMouth(open);
        },
        onEnd: () => {
          if (token !== tokenRef.current) return;
          clearTimers();
          setMouth(0);
          setCatMode("idle");
        },
        onUnavailable: (reason) => {
          if (token !== tokenRef.current) return;
          setMouth(0);
          setCatMode("idle");
          // A page-load intro can be blocked before the first tap. Hear it stays usable.
          if (!quiet) noteFailure(hearFailCopy(reason));
        },
      }, hearPaceRate(paceRef.current[next]));
    },
    [clearTimers, noteFailure],
  );

  useEffect(() => {
    void ensureModel().catch(() => undefined);
    playIntro(langRef.current, true);
    return () => {
      tokenRef.current += 1;
      stopSpeaking();
    };
  }, [playIntro]);

  useEffect(() => {
    const synth = window.speechSynthesis;
    synth?.getVoices();
    const onVoices = () => synth?.getVoices();
    synth?.addEventListener("voiceschanged", onVoices);
    const onError = (event: ErrorEvent) => setRuntimeError(event.message || "error");
    window.addEventListener("error", onError);
    const unsubscribe = subscribeModel(setModelNote);
    return () => {
      synth?.removeEventListener("voiceschanged", onVoices);
      window.removeEventListener("error", onError);
      unsubscribe();
    };
  }, []);

  const jump = useCallback(
    (delta: number) => {
      stopAudio();
      const currentLang = langRef.current;
      const n = packs[currentLang].length;
      const next = indexRef.current + delta;
      const at = ((next % n) + n) % n;
      setIndexes((prev) => ({ ...prev, [currentLang]: at }));
      resetPractice();
    },
    [resetPractice, stopAudio],
  );

  const jumpTo = useCallback(
    (at: number) => {
      stopAudio();
      const currentLang = langRef.current;
      const n = packs[currentLang].length;
      const next = ((at % n) + n) % n;
      setIndexes((prev) => ({ ...prev, [currentLang]: next }));
      resetPractice();
    },
    [resetPractice, stopAudio],
  );

  const stepPack = useCallback(
    (delta: number) => {
      const currentLang = langRef.current;
      const next = stepWithinSet(packs[currentLang], indexRef.current, delta);
      if (next === indexRef.current) return;
      jumpTo(next);
    },
    [jumpTo],
  );

  const setLanguage = useCallback(
    (next: Lang) => {
      if (next === langRef.current) return;
      langRef.current = next;
      setLang(next);
      saveLang(next);
      playIntro(next);
    },
    [playIntro],
  );

  const hear = useCallback(() => {
    const token = ++tokenRef.current;
    captureRef.current?.cancel();
    captureRef.current = null;
    setListening(false);
    clearTimers();
    const currentLang = langRef.current;
    const override = lineRef.current;
    const line = override?.text ?? primaryText(currentLang, packs[currentLang][indexRef.current]);
    const handlers = {
      onStart: () => {
        if (token !== tokenRef.current) return;
        setCatMode("talk");
      },
      onMouth: (open: number) => {
        if (token !== tokenRef.current) return;
        setMouth(open);
      },
      onEnd: () => {
        if (token !== tokenRef.current) return;
        clearTimers();
        setMouth(0);
        setCatMode("idle");
      },
      onUnavailable: (reason: HearFailReason) => {
        if (token !== tokenRef.current) return;
        noteFailure(hearFailCopy(reason));
      },
    };
    const rate = hearPaceRate(paceRef.current[currentLang]);
    if (override?.speak === "plain") speakPlain(currentLang, line, handlers, rate);
    else speakLine(currentLang, indexRef.current, line, handlers, rate);
  }, [clearTimers, noteFailure]);

  const setPace = useCallback((next: HearPace) => {
    const currentLang = langRef.current;
    paceRef.current = { ...paceRef.current, [currentLang]: next };
    setPaces((prev) => (prev[currentLang] === next ? prev : { ...prev, [currentLang]: next }));
    setSpeakingRate(hearPaceRate(next));
  }, []);

  const sayIt = useCallback(() => {
    if (captureRef.current) {
      captureRef.current.finish();
      return;
    }
    // getUserMedia and AudioContext.resume have to start in this tap, before any await.
    const streamPromise = requestMicrophone();
    let audioCtx: AudioContext;
    try {
      audioCtx = createRecordingContext();
      void audioCtx.resume();
    } catch {
      void releaseStream(streamPromise);
      noteFailure(micFailureMessage("failed", { secure: isSecurePage() }));
      return;
    }
    void ensureModel().catch(() => undefined);
    const token = ++tokenRef.current;
    stopSpeaking();
    clearTimers();
    setMouth(0);
    setMarks(null);
    setOutcome("idle");
    setHeardPreview("");
    setLineOutcome(null);
    setScore("");
    setCatMode("listen");
    setListening(true);
    setKicker("Listening");
    setHeard(
      langRef.current === "en"
        ? "Listening… tap Say it again to finish."
        : "在听…再点一次「说一说」。",
    );

    const targetLang = langRef.current;
    const plainLine = lineRef.current?.speak === "plain";
    const targetLine = lineRef.current?.text ?? primaryText(targetLang, packs[targetLang][indexRef.current]);
    const capture = startCapture(audioCtx, streamPromise, {
      maxMs: 15000,
      silenceMs: 900,
      minSpeechMs: isShortZhLine(targetLang, targetLine) ? SHORT_ZH_MIN_SPEECH_MS : MIN_SPEECH_MS,
      onLevel: (rms) => {
        if (token !== tokenRef.current) return;
        setMouth(Math.min(1, rms * 8));
      },
    });
    captureRef.current = capture;

    void (async () => {
      const recorded = await capture.done;
      if (captureRef.current === capture) captureRef.current = null;
      if (token !== tokenRef.current || recorded === "cancelled") return;
      setListening(false);
      setMouth(0);
      if (recorded === "denied" || recorded === "no-mic" || recorded === "failed") {
        noteFailure(micNote(recorded));
        return;
      }
      if (recorded === "no-speech") {
        noteFailure("No speech heard. Try again. 没听到，再说一次。");
        return;
      }
      setKicker("Transcribing");
      setHeard(targetLang === "en" ? "Transcribing on this device…" : "正在这台设备上识别…");
      try {
        const pcm = resampleTo16k(recorded.samples, recorded.sampleRate);
        const started = Date.now();
        const [heardText] = await Promise.all([
          transcribe(pcm, targetLang, targetLine),
          targetLang === "zh" ? loadSoundOf() : Promise.resolve(),
        ]);
        const spoken = heardText.trim();
        if (Date.now() - started > SLOW_TRANSCRIBE_MS && voiceModelChoice() === "accurate" && !slowHintSeen()) {
          markSlowHintSeen();
          setSlowHint(true);
        }
        if (token !== tokenRef.current) return;
        const graded = gradeTranscript(targetLang, targetLine, spoken);
        const attempt = classifyLine(graded, spoken);
        setCatMode("idle");
        setHeardPreview(graded.heardPreview);
        setGradedText(targetLine);
        setGradedPlain(plainLine);
        if (graded.outcome === "recognition_fail") {
          setMarks(null);
          setOutcome("recognition_fail");
          setKicker(targetLang === "zh" ? "识别" : "Recognition");
          setHeard(recognitionFailHeadline(targetLang));
          setScore("");
          recordOutcome(attempt);
          return;
        }
        setMarks(graded.marks);
        setOutcome("scored");
        setKicker("Heard");
        setHeard(spoken);
        setScore(graded.label);
        recordOutcome(attempt);
      } catch {
        if (token !== tokenRef.current) return;
        setMarks(null);
        setOutcome("recognition_fail");
        setHeardPreview("");
        setKicker(targetLang === "zh" ? "识别" : "Recognition");
        setHeard(recognitionFailHeadline(targetLang));
        setScore("");
        setGradedText(targetLine);
        setGradedPlain(plainLine);
        setCatMode("idle");
        setListening(false);
        setMouth(0);
        recordOutcome("recognition_fail");
      }
    })();
  }, [clearTimers, noteFailure, recordOutcome]);

  const quiet = useCallback(() => {
    const live = captureRef.current != null;
    stopAudio();
    if (!live) return;
    setKicker("Practice");
    setScore("");
    setHeard(langRef.current === "en" ? PROMPT_EN : PROMPT_ZH);
  }, [stopAudio]);

  return {
    lang,
    index,
    item,
    pack,
    marks,
    outcome,
    heardPreview,
    catMode,
    mouth,
    kicker,
    heard,
    score,
    modelNote,
    listening,
    error: runtimeError || packError(),
    setLanguage,
    introduce: () => playIntro(langRef.current),
    jump,
    jumpTo,
    stepPack,
    hear,
    sayIt,
    quiet,
    setPracticeLine,
    setOwnStreak,
    gradedText,
    gradedPlain,
    pace,
    setPace,
    session,
    lineOutcome,
    resetSession,
    slowHint,
    useFastModel: () => {
      setVoiceModelChoice("fast");
      setSlowHint(false);
    },
    dismissSlowHint: () => setSlowHint(false),
  };
}

/** Accurate (Whisper base) slower than this on one line → offer Fast once. */
const SLOW_TRANSCRIBE_MS = 8000;
const SLOW_HINT_KEY = "echo-slow-hint-seen";

function slowHintSeen(): boolean {
  try {
    return localStorage.getItem(SLOW_HINT_KEY) === "1";
  } catch {
    return true;
  }
}

function markSlowHintSeen(): void {
  try {
    localStorage.setItem(SLOW_HINT_KEY, "1");
  } catch {
    /* private mode */
  }
}
