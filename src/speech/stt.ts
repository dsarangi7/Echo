import type { Lang } from "../practice/types";
import { loadSoundOf } from "../practice/zhSound";
import { better, hasEnding, lostOpening, needsSecondPass } from "./said-all";
import {
  DOWNLOAD_LABEL,
  MODEL_LOAD_ERROR,
  MODEL_UNSUPPORTED,
  READY_LABEL,
  downloadTotals,
  formatDownloadProgress,
  readVoiceModel,
  saveVoiceModel,
  voiceModelId,
  whisperLanguage,
  type VoiceModelChoice,
  type FileProgress,
} from "./model";

type ProgressMsg = {
  type: "progress";
  status: string;
  file: string;
  loaded?: number;
  total?: number;
  progress?: number;
};

type OutMsg =
  | ProgressMsg
  | { type: "ready" }
  | { type: "result"; id: number; text: string }
  | { type: "error"; id?: number; message: string };

const listeners = new Set<(note: string) => void>();
let note = DOWNLOAD_LABEL;
let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let seq = 0;
const pending = new Map<number, { resolve: (text: string) => void; reject: (err: Error) => void }>();

export type ModelPhase = "loading" | "ready" | "error";

/** Structured first-download progress for the interstitial. The status sentence stays on `subscribeModel`. */
export type ModelDownload = {
  phase: ModelPhase;
  loaded: number;
  total: number;
  pct: number | null;
};

const downloadListeners = new Set<(next: ModelDownload) => void>();
let downloadState: ModelDownload = { phase: "loading", loaded: 0, total: 0, pct: null };

function voiceStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

let choice: VoiceModelChoice = readVoiceModel(voiceStorage());

export function voiceModelChoice(): VoiceModelChoice {
  return choice;
}

/** Switch Fast / Accurate. The running worker is dropped and the next Say it loads the other model. */
export function setVoiceModelChoice(next: VoiceModelChoice): void {
  saveVoiceModel(voiceStorage(), next);
  if (next === choice) return;
  choice = next;
  worker?.terminate();
  worker = null;
  ready = null;
  for (const [, entry] of pending) entry.reject(new Error("Voice model changed."));
  pending.clear();
  void ensureModel().catch(() => undefined);
}

function publish(next: string) {
  note = next;
  listeners.forEach((listener) => listener(next));
}

function publishDownload(next: ModelDownload) {
  downloadState = next;
  downloadListeners.forEach((listener) => listener(next));
}

export function subscribeModelDownload(listener: (next: ModelDownload) => void): () => void {
  downloadListeners.add(listener);
  listener(downloadState);
  return () => downloadListeners.delete(listener);
}

export function modelDownload(): ModelDownload {
  return downloadState;
}

export function subscribeModel(listener: (next: string) => void): () => void {
  listeners.add(listener);
  listener(note);
  return () => listeners.delete(listener);
}

export function modelNote(): string {
  return note;
}

function spawn(): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    const ok = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const next = new Worker(new URL("./whisper.worker.ts", import.meta.url), { type: "module" });
    worker = next;
    const files = new Map<string, FileProgress>();

    next.onmessage = (event: MessageEvent<OutMsg>) => {
      const msg = event.data;
      if (msg.type === "progress") {
        if (!settled && msg.file && typeof msg.loaded === "number" && typeof msg.total === "number" && msg.total > 0) {
          files.set(msg.file, { loaded: msg.loaded, total: msg.total });
          publish(formatDownloadProgress(files));
          const totals = downloadTotals(files);
          publishDownload({ phase: "loading", loaded: totals.loaded, total: totals.total, pct: totals.pct });
        } else if (!settled && (msg.status === "download" || msg.status === "initiate" || msg.status === "progress")) {
          publish(files.size ? formatDownloadProgress(files) : DOWNLOAD_LABEL);
          const totals = downloadTotals(files);
          publishDownload({ phase: "loading", loaded: totals.loaded, total: totals.total, pct: totals.pct });
        }
        return;
      }
      if (msg.type === "ready") {
        publish(READY_LABEL);
        publishDownload({
          phase: "ready",
          loaded: downloadState.loaded,
          total: downloadState.total,
          pct: downloadState.total > 0 ? 100 : downloadState.pct,
        });
        ok();
        return;
      }
      if (msg.type === "result") {
        pending.get(msg.id)?.resolve(msg.text);
        pending.delete(msg.id);
        return;
      }
      if (msg.type === "error") {
        const err = new Error(msg.message || "Voice model failed");
        if (msg.id == null) fail(err);
        else {
          pending.get(msg.id)?.reject(err);
          pending.delete(msg.id);
        }
      }
    };
    next.onerror = () => fail(new Error("The on-device voice model could not start."));
    next.postMessage({ type: "load", model: voiceModelId(choice) });
  });
}

async function loadLocal(): Promise<void> {
  if (typeof WebAssembly !== "object" || typeof Worker === "undefined") {
    publish(MODEL_UNSUPPORTED);
    publishDownload({ phase: "error", loaded: 0, total: 0, pct: null });
    throw new Error("WebAssembly or Worker missing");
  }
  publish(DOWNLOAD_LABEL);
  publishDownload({ phase: "loading", loaded: 0, total: 0, pct: null });
  try {
    await spawn();
  } catch (err) {
    worker?.terminate();
    worker = null;
    publish(MODEL_LOAD_ERROR);
    publishDownload({
      phase: "error",
      loaded: downloadState.loaded,
      total: downloadState.total,
      pct: downloadState.pct,
    });
    throw err instanceof Error ? err : new Error("Voice model load failed");
  }
}

/** Hypothesis H2: one shared load. Transformers.js keeps the bytes in the Cache API after the first fetch from this site. */
export function ensureModel(): Promise<void> {
  if (!ready) {
    const attempt = loadLocal().catch((err: unknown) => {
      if (ready === attempt) ready = null;
      throw err;
    });
    ready = attempt;
  }
  return ready;
}

/**
 * `line` is what the learner is trying to say, if it is known. Whisper gets it as a
 * hint, and an ending that only the hint can explain is not believed (said-all.ts).
 */
export async function transcribe(audio: Float32Array, lang: Lang, line = ""): Promise<string> {
  const hinted = await listen(audio, lang, line);
  if (line && lang === "zh") await loadSoundOf();
  if (needsSecondPass(audio, lang, line, hinted)) {
    const plain = await listen(audio, lang, "");
    return hasEnding(lang, line, plain) ? better(lang, line, hinted, plain) : plain;
  }
  if (line && lostOpening(lang, line, hinted)) return better(lang, line, hinted, await listen(audio, lang, ""));
  return hinted;
}

function listen(audio: Float32Array, lang: Lang, initialPrompt: string): Promise<string> {
  return ensureModel().then(
    () =>
      new Promise((resolve, reject) => {
        if (!worker) {
          reject(new Error("Voice model is not ready."));
          return;
        }
        const id = ++seq;
        const timer = window.setTimeout(() => {
          pending.delete(id);
          reject(new Error("Transcription took too long."));
        }, 90000);
        pending.set(id, {
          resolve: (text) => {
            window.clearTimeout(timer);
            resolve(text);
          },
          reject: (err) => {
            window.clearTimeout(timer);
            reject(err);
          },
        });
        const copy = new Float32Array(audio);
        worker.postMessage(
          { type: "transcribe", id, audio: copy, language: whisperLanguage(lang), initialPrompt },
          [copy.buffer],
        );
      }),
  );
}
