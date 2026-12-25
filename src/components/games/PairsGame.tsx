import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PAIRS_MISS_MS, PAIRS_MS, pairBoards } from "../../games/pairs";
import { hushWord, sayWord } from "../../games/sound";
import type { GameResult } from "../../games/types";
import type { Lang } from "../../practice/types";
import { buzz } from "../../ui/feedback";
import { Both } from "../../ui/first";

/** Quick pairs: tap a word, tap its meaning. */
export function PairsGame({ lang, seed, onDone, onScore }: { lang: Lang; seed: string; onDone: (result: GameResult) => void; onScore: (points: number, left: number) => void }) {
  const calm = Boolean(useReducedMotion());
  const boards = useMemo(() => pairBoards(lang, seed), [lang, seed]);
  const [board, setBoard] = useState(0);
  const [matched, setMatched] = useState<string[]>([]);
  const [pick, setPick] = useState<{ side: "word" | "meaning"; id: string } | null>(null);
  const [wrong, setWrong] = useState<{ word: string; meaning: string } | null>(null);
  const [left, setLeft] = useState(PAIRS_MS);
  const [score, setScore] = useState(0);
  const over = useRef(false);
  const now = boards[board % boards.length]!;

  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const t = performance.now();
      // Time spent in the background does not run the clock out.
      const step = Math.min(400, t - last);
      last = t;
      setLeft((ms) => Math.max(0, ms - step));
    }, 100);
    return () => {
      window.clearInterval(id);
      hushWord();
    };
  }, []);

  useEffect(() => onScore(score, left), [left, onScore, score]);
  useEffect(() => {
    if (left > 0 || over.current) return;
    over.current = true;
    hushWord();
    onDone({ points: score, ms: PAIRS_MS });
  }, [left, onDone, score]);

  const tap = useCallback(
    (side: "word" | "meaning", id: string) => {
      if (matched.includes(id) || wrong) return;
      if (side === "word") {
        const word = now.words.find((w) => w.text === id);
        if (word) sayWord(word.clip);
      }
      if (!pick || pick.side === side) {
        setPick({ side, id });
        buzz("tick");
        return;
      }
      setPick(null);
      if (pick.id === id) {
        buzz("tick");
        setScore((n) => n + 1);
        const done = [...matched, id];
        setMatched(done);
        if (done.length === now.words.length) {
          window.setTimeout(() => {
            setMatched([]);
            setBoard((n) => n + 1);
          }, 260);
        }
      } else {
        buzz("soft");
        setWrong(side === "word" ? { word: id, meaning: pick.id } : { word: pick.id, meaning: id });
        setLeft((ms) => Math.max(0, ms - PAIRS_MISS_MS));
        window.setTimeout(() => setWrong(null), 420);
      }
    },
    [matched, now, pick, wrong],
  );

  const look = (side: "word" | "meaning", id: string) =>
    `pair-tile${matched.includes(id) ? " is-done" : ""}${pick?.side === side && pick.id === id ? " is-picked" : ""}${wrong?.[side] === id ? " is-wrong" : ""}`;
  return (
    <section className="pairs" id="pairs-board">
      <div className="pairs-grid" key={board}>
        <div className="pairs-side">
          {now.words.map((word, i) => (
            <motion.button key={word.text} type="button" className={look("word", word.text)} data-word={word.text} disabled={matched.includes(word.text)} onClick={() => tap("word", word.text)} initial={calm ? false : { opacity: 0, x: -20 }} animate={{ opacity: 1, x: wrong?.word === word.text && !calm ? [0, -6, 6, -4, 0] : 0 }} transition={{ delay: calm ? 0 : i * 0.03, duration: 0.2 }}>
              <b lang={lang === "en" ? "en-US" : "zh-CN"}>{word.text}</b>
              {word.py ? <small lang="zh-Latn">{word.py}</small> : null}
            </motion.button>
          ))}
        </div>
        <div className="pairs-side">
          {now.meanings.map((meaning, i) => (
            <motion.button key={meaning.id} type="button" className={`${look("meaning", meaning.id)} is-meaning`} data-meaning={meaning.id} disabled={matched.includes(meaning.id)} onClick={() => tap("meaning", meaning.id)} initial={calm ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: wrong?.meaning === meaning.id && !calm ? [0, 6, -6, 4, 0] : 0 }} transition={{ delay: calm ? 0 : i * 0.03, duration: 0.2 }}>
              <b lang={lang === "en" ? "zh-CN" : "en-US"}>{meaning.text}</b>
            </motion.button>
          ))}
        </div>
      </div>
      <p className="puzzle-note">
        <Both en="A wrong pair costs two seconds." zh="配错一次扣两秒。" />
      </p>
    </section>
  );
}
