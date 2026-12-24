import { useState } from "react";
import { UNSURE_TIP, feedbackLines, orderedFeedback } from "../practice/feedback";
import type { SessionTally } from "../practice/session";
import type { Lang } from "../practice/types";
import { Two } from "../ui/first";

type Props = {
  lang: Lang;
  session: SessionTally;
  onReset: () => void;
};

export function SessionStrip({ lang, session, onReset }: Props) {
  const [tipOpen, setTipOpen] = useState(false);
  const summary = orderedFeedback(lang, feedbackLines(session.started ? "end" : "start", session));

  return (
    <div className="session-strip" id="session-strip">
      <div className="session-counts" aria-label="This session">
        <span className="session-count clear">
          <b>{session.clear}</b>
          <Two as="span" en="Clear" zh="听清" />
        </span>
        <span className="session-count partial">
          <b>{session.partial}</b>
          <Two as="span" en="Partial" zh="部分" />
        </span>
        <button
          type="button"
          className="session-count unsure"
          id="mic-unsure"
          aria-expanded={tipOpen}
          onClick={() => setTipOpen((open) => !open)}
        >
          <b>{session.unsure}</b>
          <Two as="span" en="Mic unsure" zh="识别不准" />
        </button>
        {session.streak > 0 ? (
          <span className="session-stars" id="session-stars" title="Practice encouragement for clear lines">
            ★×{session.streak}
          </span>
        ) : null}
      </div>
      <details className="session-more">
        <summary>
          <Two as="span" en="Notes" zh="本局说明" />
        </summary>
        <div className="session-summary" id="session-summary">
          {summary.primary.map((line) => (
            <p key={line} className="primary">
              {line}
            </p>
          ))}
          {summary.secondary.map((line) => (
            <p key={line} className="secondary">
              {line}
            </p>
          ))}
        </div>
      </details>
      {tipOpen ? (
        <p className="unsure-tip" id="unsure-tip" role="status">
          <Two en={UNSURE_TIP.en} zh={UNSURE_TIP.zh} />
        </p>
      ) : null}
      <button type="button" className="act ghost session-reset" id="reset-session" onClick={onReset}>
        <Two en="Reset session" zh="重置本局" />
      </button>
    </div>
  );
}
