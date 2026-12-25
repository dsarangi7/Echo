import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import { InkBurst } from "../../motion/InkBurst";
import { TrailProp } from "../../motion/TrailArt";
import { offerNow, offerStore } from "../../plus/trial";
import { readPlus } from "../../plus/store";
import type { Lang } from "../../practice/types";
import { STEP_PUZZLES, across, hanNumber, isGate, placeOf, regionOf, stepsAround, type Region } from "../../puzzles/trail";
import { rankFor, ratedLeft, todayKey, usePuzzles } from "../../puzzles/store";
import { SITE } from "../../friends/code";
import { shareText } from "../../friends/share";
import { buzz, stampSound } from "../../ui/feedback";
import { Both, One, Two, readFirst } from "../../ui/first";
import { CatFigure } from "../CatFigure";
import { TrialOffer } from "../TrialOffer";
import { RatedPlay } from "./PuzzlePlay";
import { Stage } from "./Stage";

type Props = { lang: Lang; plus: boolean; onClose: () => void; onPlus: () => void };
type View = { at: "map"; from: number | null } | { at: "play" } | { at: "cleared"; step: number };

/** Rated puzzles as a walk: the map, four right answers, a seal, and on to the next stone. */
export function TrailPlay({ lang, plus, onClose, onPlus }: Props) {
  const [view, setView] = useState<View>({ at: "map", from: null });
  const [offering, setOffering] = useState(false);
  const toMap = (from: number | null = null) => setView({ at: "map", from });
  const afterStep = (step: number) => {
    toMap(step);
    const today = todayKey();
    if (offerNow({ plus, offers: readPlus().offers, lastDay: offerStore.read().day, today })) {
      offerStore.write({ day: today });
      setOffering(true);
    }
  };
  return (
    // One room for all three screens, so that Home does not shine through between them.
    <motion.div className="trail-room" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
      <AnimatePresence mode="wait" initial={false}>
        {view.at === "map" ? (
          <TrailMap key="map" lang={lang} plus={plus} from={view.from} onPlay={() => setView({ at: "play" })} onClose={onClose} />
        ) : view.at === "play" ? (
          <RatedPlay key="play" mode="rated" lang={lang} plus={plus} onClose={() => toMap()} onPlus={onPlus} onTrial={() => setOffering(true)} onStep={(step) => setView({ at: "cleared", step })} />
        ) : (
          <StepCleared key="cleared" step={view.step} onNext={() => afterStep(view.step)} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {offering ? (
          <TrialOffer
            key="offer"
            onClose={() => setOffering(false)}
            onPlans={() => {
              setOffering(false);
              onPlus();
            }}
          />
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}

/* ---------- The map ---------- */

const GAP = 92;
const FOOT = 150;
const TOP = 120;

function TrailMap({ lang, plus, from, onPlay, onClose }: { lang: Lang; plus: boolean; from: number | null; onPlay: () => void; onClose: () => void }) {
  const calm = Boolean(useReducedMotion());
  const record = usePuzzles(lang);
  const place = placeOf(record);
  const rank = rankFor(record.rating);
  const left = ratedLeft(record, todayKey(), plus);
  const steps = stepsAround(place.step);
  const low = steps[0]!;
  const height = FOOT + TOP + (steps.length - 1) * GAP;
  const y = (step: number) => height - FOOT - (step - low) * GAP;
  const here = useRef<HTMLButtonElement>(null);
  // The braces matter: newer browsers return a promise here, and React would call it as a clean-up.
  useLayoutEffect(() => {
    here.current?.scrollIntoView({ block: "center" });
  }, []);

  // Scenery stands where the path has swung to the other side.
  const sides = steps.filter((step) => across(step) >= 76 || across(step) <= 24);
  const bands: { region: Region; first: number; last: number }[] = [];
  for (const step of steps) {
    const region = regionOf(step);
    const now = bands[bands.length - 1];
    if (now?.region === region) now.last = step;
    else bands.push({ region, first: step, last: step });
  }
  const start = from !== null && from >= low ? from : null;

  return (
    <Stage
      id="trail"
      label="Puzzle trail. 解题之路"
      onClose={onClose}
      top={
        <h2 className="trail-title">
          <i aria-hidden="true">{rank.zh}</i>
          <One en="Puzzles" zh="解题" />
          <small id="trail-rating">{record.rating}</small>
        </h2>
      }
      side={plus ? null : <span className="left-chip" id="trail-left"><One en={`${left} left`} zh={`剩 ${left} 题`} /></span>}
      foot={
        <div className="trail-foot">
          <p>
            <StepDots done={place.done} />
            <One en={place.done === 0 ? `${STEP_PUZZLES} right answers clear a step` : `${STEP_PUZZLES - place.done} more to clear this step`} zh={place.done === 0 ? `答对 ${STEP_PUZZLES} 题过一步` : `再对 ${STEP_PUZZLES - place.done} 题就过这一步`} />
          </p>
          <button type="button" className="press is-red play-button" id="trail-play" onClick={onPlay}>
            <One en={`Step ${place.step}`} zh={`第 ${place.step} 步`} />
          </button>
        </div>
      }
    >
      <div className="trail" style={{ height }}>
        {bands.map((band) => (
          <div key={band.first} className="trail-band" data-region={band.region.id} style={{ top: band.last === steps[steps.length - 1] ? 0 : y(band.last) - GAP / 2, bottom: band.first === low ? 0 : height - y(band.first) - GAP / 2 }} aria-hidden="true" />
        ))}
        <svg className="trail-path" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <polyline points={steps.map((step) => `${across(step)},${y(step)}`).join(" ")} fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
        {sides.map((step) => (
          <div key={step} className={across(step) > 50 ? "trail-side is-left" : "trail-side is-right"} style={{ top: y(step) - 74 }}>
            <TrailProp region={regionOf(step).id} n={Math.floor(step / 4)} />
          </div>
        ))}
        {steps.filter(isGate).map((step) => (
          <p key={step} className={across(step) >= 50 ? "trail-gate is-left" : "trail-gate is-right"} style={{ top: y(step) + 14 }}>
            <Both en={regionOf(step).en} zh={regionOf(step).zh} />
          </p>
        ))}
        {steps.map((step) => {
          const state = step < place.step ? "is-done" : step === place.step ? "is-now" : "is-ahead";
          return (
            <button
              key={step}
              ref={step === place.step ? here : undefined}
              type="button"
              className={`stone ${state}`}
              data-step={step}
              style={{ left: `${across(step)}%`, top: y(step) }}
              disabled={step !== place.step}
              aria-label={`Step ${step}${step < place.step ? ", cleared" : ""}. 第 ${step} 步${step < place.step ? "，已通过" : ""}`}
              onClick={onPlay}
            >
              {step < place.step ? (
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                  <path d="M5 13 L10 18 L19 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <b>{step}</b>
              )}
            </button>
          );
        })}
        <motion.div
          className="trail-cat"
          aria-hidden="true"
          initial={calm || start === null ? false : { left: `${across(start)}%`, top: y(start) }}
          animate={{ left: `${across(place.step)}%`, top: y(place.step) }}
          transition={{ duration: 0.8, delay: 0.35, ease: "easeInOut" }}
        >
          <motion.span initial={false} animate={calm || start === null ? { y: 0 } : { y: [0, -46, 0] }} transition={{ duration: 0.8, delay: 0.35, ease: "easeInOut" }}>
            <CatFigure mood={start === null ? "idle" : "happy"} />
          </motion.span>
        </motion.div>
      </div>
    </Stage>
  );
}

/** Four small stones, filled one by one. */
export function StepDots({ done }: { done: number }) {
  return (
    <span className="step-dots" role="img" aria-label={`${done} of ${STEP_PUZZLES}. ${STEP_PUZZLES} 题对了 ${done} 题`}>
      {Array.from({ length: STEP_PUZZLES }, (_, i) => (
        <i key={i} className={i < done ? "is-on" : undefined} />
      ))}
    </span>
  );
}

/* ---------- A cleared step ---------- */

function StepCleared({ step, onNext }: { step: number; onNext: () => void }) {
  const calm = Boolean(useReducedMotion());
  const [told, setTold] = useState(false);
  const region = regionOf(step);
  const arrived = isGate(step + 1) ? regionOf(step + 1) : null;
  useLayoutEffect(() => {
    stampSound();
    buzz("stamp");
  }, []);
  const share = async () => {
    const text = readFirst() === "zh" ? `我在课猫的解题之路上过了第 ${step} 步（${region.zh}）。来和我一起走：\n${SITE}` : `I cleared step ${step} of the puzzle trail in 课猫 Echo (${region.en}). Walk with me:\n${SITE}`;
    setTold((await shareText(text)) === "copied");
  };
  return (
    <Stage id="step-cleared" label={`Step ${step} cleared. 第 ${step} 步，通过`} onClose={onNext} top={null}>
      <section className="cleared">
        <div className="cleared-seal">
          <InkBurst burst={step} size={1.6} />
          <motion.span initial={calm ? false : { scale: 2.4, rotate: -22, opacity: 0 }} animate={{ scale: 1, rotate: -5, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 20 }}>
            <i>过</i>
            <b lang="zh-CN">{hanNumber(step)}</b>
          </motion.span>
        </div>
        <h2>
          <Two en={`Step ${step} cleared!`} zh={`第 ${step} 步，通过！`} />
        </h2>
        <p>{arrived ? <One en={`You reached a new place: ${arrived.en}.`} zh={`到了新地方：${arrived.zh}。`} /> : <One en={`${region.en}, on to step ${step + 1}.`} zh={`${region.zh}，下一站第 ${step + 1} 步。`} />}</p>
        <button type="button" className="press is-red play-button" id="cleared-next" onClick={onNext}>
          <One en="Continue" zh="继续走" />
        </button>
        <button type="button" className="quiet-link" id="cleared-share" onClick={() => void share()}>
          {told ? <One en="Copied. Paste it in a chat." zh="已复制，去微信里粘贴吧" /> : <One en="Share" zh="分享" />}
        </button>
      </section>
    </Stage>
  );
}
