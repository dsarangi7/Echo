import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { coachClipUrl, meaningText, spokenText, type Scene } from "../../coach/content";
import { sceneRun } from "../../coach/plan";
import { useVoiceTurn } from "../../coach/useVoiceTurn";
import { actorFor } from "../../coach/watch";
import { useProfile } from "../../friends/account";
import { SceneArt } from "../../motion/SceneArt";
import { Both, One, Two } from "../../ui/first";
import { useGo } from "../../ui/go";
import { Critter } from "../Critter";
import { Gem } from "../Icons";
import { PlayMark, seenStore } from "../WatchPanel";
import { SayLine } from "./SayLine";
import { Stage } from "./Stage";

const PAUSE_MS = 620;

/** One show: two actors take turns, with subtitles. At the end you can play it yourself. */
export function WatchPlayer({ scene, plus, onClose }: { scene: Scene; plus: boolean; onClose: () => void }) {
  const go = useGo();
  const voice = useVoiceTurn();
  const { hear, quiet } = voice;
  const mine = useProfile().avatar;
  const actor = actorFor(scene, mine);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [slow, setSlow] = useState(false);
  const [meaning, setMeaning] = useState(true);
  const [ended, setEnded] = useState(false);
  const turn = scene.turns[at]!;
  const wait = useRef(0);
  useEffect(() => () => window.clearTimeout(wait.current), []);

  const next = useCallback(() => {
    if (at + 1 < scene.turns.length) setAt(at + 1);
    else {
      setEnded(true);
      setPlaying(false);
      seenStore.edit((list) => [...list.filter((id) => id !== scene.id), scene.id].slice(-80));
    }
  }, [at, scene]);
  const nextRef = useRef(next);
  nextRef.current = next;

  useEffect(() => {
    if (!playing || ended) return;
    const text = spokenText(scene.lang, turn);
    wait.current = window.setTimeout(
      () => hear({ lang: scene.lang, text, clip: coachClipUrl(scene.lang, text) }, { rate: slow ? 0.75 : 1, onEnd: () => (wait.current = window.setTimeout(() => nextRef.current(), PAUSE_MS)) }),
      at === 0 ? 700 : 120,
    );
    return () => window.clearTimeout(wait.current);
  }, [at, ended, hear, playing, scene, slow, turn]);

  const jump = (to: number) => {
    window.clearTimeout(wait.current);
    quiet();
    setEnded(false);
    setAt(Math.max(0, Math.min(scene.turns.length - 1, to)));
    setPlaying(true);
  };
  const toggle = () => {
    window.clearTimeout(wait.current);
    quiet();
    setPlaying((on) => !on);
  };
  const speaking = voice.phase === "speaking";
  const locked = scene.plus && !plus;
  const act = () => {
    onClose();
    if (locked) go.plus();
    else go.run(sceneRun(scene));
  };

  return (
    <Stage
      id="watch-play"
      label={`${scene.title}. ${scene.zhTitle}`}
      onClose={onClose}
      top={
        <p className="play-name">
          <Two en={scene.title} zh={scene.zhTitle} gap />
        </p>
      }
      foot={
        ended ? null : (
          <div className="show-dock">
            <ol className="dots" aria-label={`Line ${at + 1} of ${scene.turns.length}`}>
              {scene.turns.map((_, i) => (
                <li key={i} className={`${i < at ? "clear" : ""}${i === at ? " on" : ""}`.trim() || undefined} />
              ))}
            </ol>
            <div className="show-buttons">
              <button type="button" className={meaning ? "round-button on" : "round-button"} id="show-meaning" aria-pressed={meaning} aria-label="Translation. 翻译" onClick={() => setMeaning((on) => !on)}>
                <span aria-hidden="true">译</span>
              </button>
              <button type="button" className="round-button" id="show-back" aria-label="Line before. 上一句" disabled={at === 0} onClick={() => jump(at - 1)}>
                <Skip flip />
              </button>
              <button type="button" className="press is-red show-toggle" id="show-toggle" aria-label={playing ? "Pause. 暂停" : "Play. 播放"} onClick={toggle}>
                {playing ? (
                  <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                    <path d="M8 6 V18 M16 6 V18" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" />
                  </svg>
                ) : (
                  <PlayMark />
                )}
              </button>
              <button type="button" className="round-button" id="show-next" aria-label="Next line. 下一句" onClick={() => jump(at + 1)} disabled={at === scene.turns.length - 1}>
                <Skip />
              </button>
              <button type="button" className={slow ? "round-button on" : "round-button"} id="show-slow" aria-pressed={slow} aria-label="Slow. 慢速" onClick={() => setSlow((on) => !on)}>
                <span aria-hidden="true">
                  <One en="Slow" zh="慢" />
                </span>
              </button>
            </div>
          </div>
        )
      }
    >
      <div className="show-stage">
        <SceneArt art={scene.art} className="show-back" />
        <div className="show-actors">
          <span className={turn.who === "them" && !ended ? "actor is-on" : "actor"}>
            <Critter kind={actor} mood={ended ? "happy" : turn.who === "them" ? (speaking ? "talk" : "idle") : "listen"} level={voice.level} />
            <small>
              <One en={scene.partner} zh={scene.zhPartner} />
            </small>
          </span>
          <span className={turn.who === "you" && !ended ? "actor is-on" : "actor"}>
            <Critter kind={mine} mood={ended ? "happy" : turn.who === "you" ? (speaking ? "talk" : "idle") : "listen"} level={voice.level} />
            <small>
              <One en="You" zh="你" />
            </small>
          </span>
        </div>
        <span className="show-floor" aria-hidden="true" />
      </div>

      {ended ? (
        <motion.section className="end-card show-end" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h2>
            <Both en="Your turn on stage" zh="该你上台了" />
          </h2>
          <p>
            <Both en="Play your part out loud. Echo speaks the other one." zh="你来说你的台词，对方由课猫来说。" />
          </p>
          <div className="play-acts">
            <button type="button" className="act ghost" id="show-again" onClick={() => jump(0)}>
              <Two en="Watch again" zh="再看一遍" />
            </button>
            <button type="button" className="act primary" id="show-act" onClick={act}>
              {locked ? <Gem size={20} className="on-button" /> : null}
              <Two en="Play my part" zh="我来演" />
            </button>
          </div>
        </motion.section>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={at} className={`subtitle ${turn.who}`} aria-live="polite" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            <SayLine lang={scene.lang} text={spokenText(scene.lang, turn)} py={turn.py} />
            {meaning ? <p className="puzzle-meaning">{meaningText(scene.lang, turn)}</p> : null}
          </motion.div>
        </AnimatePresence>
      )}
      {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
    </Stage>
  );
}

function Skip({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M6 6 L14 12 L6 18 Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 6 V18" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}
