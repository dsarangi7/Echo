import { useCallback, useEffect, useRef, useState } from "react";
import { syncNativeReminders } from "../native/syncReminders";
import { publishPracticeSnapshot } from "../practice/reminder-runtime";
import { gradeTranscript, isShortZhLine } from "../practice/score";
import { classifyLine, type AttemptOutcome } from "../practice/session";
import { practiceLocalStorage, recordClearMatch } from "../practice/streak";
import type { Lang } from "../practice/types";
import { loadSoundOf } from "../practice/zhSound";
import {
  MIN_SPEECH_MS,
  SHORT_ZH_MIN_SPEECH_MS,
  createRecordingContext,
  isSecurePage,
  micFailureMessage,
  releaseStream,
  requestMicrophone,
  startCapture,
  type CaptureHandle,
} from "../speech/record";
import { resampleTo16k } from "../speech/resample";
import { ensureModel, modelDownload, subscribeModelDownload, transcribe, type ModelDownload } from "../speech/stt";
import { hearFailCopy, speakClip, stopSpeaking } from "../speech/tts";
import { playEncourage, playVictory } from "../speech/victory";
import { readPrefs } from "../ui/prefs";

/**
 * Hear a clip, or say a line and have it checked, for any line in the app.
 * Same microphone, same on-device model, and same scoring as Practice → Say it.
 */
export type VoicePhase = "idle" | "speaking" | "listening" | "thinking";

export type SayResult = {
  outcome: AttemptOutcome;
  marks: boolean[] | null;
  heard: string;
  label: string;
};

export type VoiceTurn = {
  phase: VoicePhase;
  /** 0–1. Mouth while speaking, microphone level while listening. */
  level: number;
  /** Microphone, playback, or voice-model trouble, in both languages. */
  note: string;
  hear: (line: { lang: Lang; text: string; clip: string }, options?: { rate?: number; deviceRate?: number; onEnd?: () => unknown }) => void;
  /** Tap once to start, once more to stop early. */
  say: (line: { lang: Lang; text: string }, done: (result: SayResult) => void) => void;
  quiet: () => void;
};

const MODEL_FAILED = "The voice model could not load. Check the network, then try again. 语音模型没有加载成功，请检查网络后再试。";

/** The first Say it waits for the voice model. Say so, with the progress if it is known. */
export function modelWaitNote(phase: VoicePhase, model: Pick<ModelDownload, "phase" | "pct">): string {
  if (phase !== "thinking" || model.phase !== "loading") return "";
  const pct = model.pct === null ? "" : ` ${Math.round(model.pct)}%`;
  return `Getting the voice model ready, one time only.${pct} 正在准备语音模型，只需一次。`;
}

const NO_SPEECH = "No speech heard. Try again. 没听到，再说一次。";

export function useVoiceTurn(): VoiceTurn {
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [level, setLevel] = useState(0);
  const [note, setNote] = useState("");
  const [model, setModel] = useState<ModelDownload>(modelDownload);
  useEffect(() => subscribeModelDownload(setModel), []);
  const token = useRef(0);
  const capture = useRef<CaptureHandle | null>(null);

  const quiet = useCallback(() => {
    token.current += 1;
    capture.current?.cancel();
    capture.current = null;
    stopSpeaking();
    setPhase("idle");
    setLevel(0);
    setNote("");
  }, []);

  useEffect(
    () => () => {
      token.current += 1;
      capture.current?.cancel();
      capture.current = null;
      stopSpeaking();
    },
    [],
  );

  const hear = useCallback<VoiceTurn["hear"]>((line, options) => {
    const mine = ++token.current;
    capture.current?.cancel();
    capture.current = null;
    setNote("");
    setLevel(0);
    setPhase("speaking");
    const current = () => mine === token.current;
    speakClip(
      line.lang,
      line.clip,
      line.text,
      {
        onStart: () => undefined,
        onMouth: (open) => {
          if (current()) setLevel(open);
        },
        onEnd: () => {
          if (!current()) return;
          setLevel(0);
          setPhase("idle");
          options?.onEnd?.();
        },
        onUnavailable: (reason) => {
          if (!current()) return;
          setLevel(0);
          setPhase("idle");
          setNote(hearFailCopy(reason));
          options?.onEnd?.();
        },
      },
      options?.rate ?? 1,
      options?.deviceRate,
    );
  }, []);

  const say = useCallback<VoiceTurn["say"]>((line, done) => {
    if (capture.current) {
      capture.current.finish();
      return;
    }
    // getUserMedia and AudioContext.resume have to start in this tap, before any await.
    const stream = requestMicrophone();
    let audio: AudioContext;
    try {
      audio = createRecordingContext();
      void audio.resume();
    } catch {
      void releaseStream(stream);
      setNote(micFailureMessage("failed", { secure: isSecurePage() }));
      return;
    }
    void ensureModel().catch(() => undefined);
    const mine = ++token.current;
    const current = () => mine === token.current;
    stopSpeaking();
    setNote("");
    setLevel(0);
    setPhase("listening");
    const live = startCapture(audio, stream, {
      maxMs: 15000,
      silenceMs: 900,
      minSpeechMs: isShortZhLine(line.lang, line.text) ? SHORT_ZH_MIN_SPEECH_MS : MIN_SPEECH_MS,
      onLevel: (rms) => {
        if (current()) setLevel(Math.min(1, rms * 8));
      },
    });
    capture.current = live;

    void (async () => {
      const recorded = await live.done;
      if (capture.current === live) capture.current = null;
      if (!current() || recorded === "cancelled") return;
      setLevel(0);
      if (typeof recorded === "string") {
        setPhase("idle");
        setNote(recorded === "no-speech" ? NO_SPEECH : micFailureMessage(recorded, { secure: isSecurePage() }));
        return;
      }
      setPhase("thinking");
      let result: SayResult = { outcome: "recognition_fail", marks: null, heard: "", label: "" };
      try {
        const pcm = resampleTo16k(recorded.samples, recorded.sampleRate);
        const [text] = await Promise.all([transcribe(pcm, line.lang, line.text), line.lang === "zh" ? loadSoundOf() : undefined]);
        const spoken = text.trim();
        const graded = gradeTranscript(line.lang, line.text, spoken);
        result = { outcome: classifyLine(graded, spoken), marks: graded.marks, heard: graded.heardPreview, label: graded.label };
      } catch {
        /* Shown as "the microphone may have misheard", never as the learner's miss. */
      }
      if (!current()) return;
      setPhase("idle");
      if (!result.marks && modelDownload().phase === "error") {
        setNote(MODEL_FAILED);
        return;
      }
      if (result.outcome === "clear") {
        recordClearMatch(practiceLocalStorage(), new Date());
        playVictory();
      } else if (readPrefs().feedback) {
        window.setTimeout(() => {
          if (current()) playEncourage(line.lang);
        }, 450);
      }
      if (result.outcome === "clear" || result.outcome === "partial") {
        void publishPracticeSnapshot();
        void syncNativeReminders();
      }
      done(result);
    })();
  }, []);

  return { phase, level, note: note || modelWaitNote(phase, model), hear, say, quiet };
}
