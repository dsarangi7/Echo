import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { useCoach } from "../coach/store";
import { usePracticeStreak } from "../practice/usePracticeSignals";
import { useAllPuzzles } from "../puzzles/store";
import { buzz, stampSound } from "../ui/feedback";
import { SEALS, earnedSeals, readSeenSeals, writeSeenSeals } from "../ui/seals";
import { SealMark } from "./SealMark";
import { One, Two } from "../ui/first";

const SHOW_MS = 3600;

/** Stamps a new seal at the top of the screen, one at a time. */
export function SealToast() {
  const calm = Boolean(useReducedMotion());
  const streak = usePracticeStreak();
  const puzzles = useAllPuzzles();
  const coach = useCoach();
  const [queue, setQueue] = useState<string[]>([]);
  const earned = earnedSeals({ streak, puzzles, coach }).join(",");

  useEffect(() => {
    const ids = earned ? earned.split(",") : [];
    const seen = readSeenSeals();
    // First look after an update: old progress fills the album quietly.
    if (seen === null) {
      writeSeenSeals(ids);
      return;
    }
    const fresh = ids.filter((id) => !seen.includes(id));
    if (fresh.length === 0) return;
    writeSeenSeals([...seen, ...fresh]);
    setQueue((now) => [...now, ...fresh]);
  }, [earned]);

  const seal = SEALS.find((s) => s.id === queue[0]) ?? null;
  const id = seal?.id;
  useEffect(() => {
    if (!id) return;
    const land = window.setTimeout(() => {
      stampSound();
      buzz("stamp");
    }, 220);
    const leave = window.setTimeout(() => setQueue((now) => now.slice(1)), SHOW_MS);
    return () => {
      window.clearTimeout(land);
      window.clearTimeout(leave);
    };
  }, [id]);

  return (
    <div className="seal-toast-wrap" role="status" aria-live="polite">
      <AnimatePresence>
        {seal ? (
          <motion.div
            key={seal.id}
            className="seal-toast"
            id="seal-toast"
            initial={calm ? { opacity: 0 } : { opacity: 0, y: -60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={calm ? { opacity: 0 } : { opacity: 0, y: -60 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
          >
            <motion.span initial={calm ? false : { scale: 2.2, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ type: "spring", stiffness: 520, damping: 20, delay: 0.16 }}>
              <SealMark mark={seal.mark} round={seal.round} />
            </motion.span>
            <span>
              <em><One en="New seal" zh="新印章" /></em>
              <Two en={seal.en} zh={seal.zh} />
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
