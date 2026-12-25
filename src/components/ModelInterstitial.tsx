import { useEffect, useState } from "react";
import { inStoreApp } from "../native/platform";
import { MODEL_LOAD_ERROR, formatMegabytes } from "../speech/model";
import { ensureModel, modelDownload, subscribeModelDownload, type ModelDownload } from "../speech/stt";
import {
  INTERSTITIAL_BODY,
  INTERSTITIAL_BODY_ZH,
  INTERSTITIAL_SUCCESS,
  INTERSTITIAL_SUCCESS_ZH,
  INTERSTITIAL_TITLE,
  INTERSTITIAL_TITLE_ZH,
  dismissInterstitialAfterSuccess,
  loadInterstitialDismissed,
  shouldShowDownloadInterstitial,
} from "../ui/modelInterstitial";
import { Both, Two } from "../ui/first";

type CardProps = {
  mode: "download" | "success" | "error";
  meter: string | null;
  pct: number | null;
  onContinue: () => void;
  onHearFirst: () => void;
  onDismiss: () => void;
};

export function ModelInterstitialCard({ mode, meter, pct, onContinue, onHearFirst, onDismiss }: CardProps) {
  return (
    <section className="model-interstitial" id="model-interstitial" aria-label={INTERSTITIAL_TITLE}>
      <h2>
        <Both en={INTERSTITIAL_TITLE} zh={INTERSTITIAL_TITLE_ZH} />
      </h2>
      {mode === "success" ? (
        <p className="model-copy">
          <Two en={INTERSTITIAL_SUCCESS} zh={INTERSTITIAL_SUCCESS_ZH} />
        </p>
      ) : mode === "error" ? (
        <p className="model-copy">{MODEL_LOAD_ERROR}</p>
      ) : (
        <p className="model-copy">
          <Two en={INTERSTITIAL_BODY} zh={INTERSTITIAL_BODY_ZH} />
        </p>
      )}
      {mode === "download" ? (
        <>
          <div
            className="model-meter"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct ?? undefined}
            aria-valuetext={meter ?? undefined}
          >
            <span style={{ width: pct == null ? "0%" : `${pct}%` }} />
          </div>
          <p className="model-meter-label" id="model-meter">
            {meter ?? "…"}
          </p>
        </>
      ) : null}
      <div className="actions model-actions">
        {mode !== "success" ? (
          <button type="button" className="act primary" id="model-continue" onClick={onContinue}>
            <Two en="Continue download" zh="继续下载" />
          </button>
        ) : null}
        {mode !== "success" ? (
          <button type="button" className="act ghost" id="model-hear-first" onClick={onHearFirst}>
            <Two en="Hear it first" zh="先听一听" />
          </button>
        ) : (
          <button type="button" className="act ghost" id="model-dismiss" onClick={onDismiss}>
            <Two en="Don't show again after success" zh="成功后不再显示" />
          </button>
        )}
      </div>
    </section>
  );
}

function safeLocal(): Storage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

function meterOf(download: ModelDownload): string | null {
  if (download.pct == null) return null;
  return `${download.pct}% · ${formatMegabytes(download.loaded)} / ${formatMegabytes(download.total)}`;
}

/** In-flow card. Hear it and the packs stay usable underneath. */
export function ModelInterstitial({ onHearFirst }: { onHearFirst: () => void }) {
  const [download, setDownload] = useState<ModelDownload>(() => modelDownload());
  const [dismissed, setDismissed] = useState(() => loadInterstitialDismissed(safeLocal()));
  const [hearFirst, setHearFirst] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [sawPartial, setSawPartial] = useState(false);
  const [latched, setLatched] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => setElapsed(Date.now() - started), 100);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return subscribeModelDownload((next) => {
      setDownload(next);
      if (next.phase === "loading" && next.total > 0 && next.loaded < next.total) setSawPartial(true);
    });
  }, []);

  useEffect(() => {
    if (download.phase === "loading" && (sawPartial || elapsed >= 400)) setLatched(true);
  }, [download.phase, sawPartial, elapsed]);

  const view = shouldShowDownloadInterstitial({
    dismissed,
    hearFirst,
    phase: download.phase,
    elapsedMs: elapsed,
    sawPartial,
    latched,
  });
  // The store apps carry the voice model. Only the website downloads it.
  if (!view.show || inStoreApp()) return null;

  return (
    <ModelInterstitialCard
      mode={view.mode}
      meter={meterOf(download)}
      pct={download.pct}
      onContinue={() => {
        void ensureModel().catch(() => undefined);
      }}
      onHearFirst={() => {
        setHearFirst(true);
        onHearFirst();
      }}
      onDismiss={() => {
        if (dismissInterstitialAfterSuccess(safeLocal(), download.phase)) setDismissed(true);
      }}
    />
  );
}
