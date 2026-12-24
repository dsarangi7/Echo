import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { GAMES } from "../../games/types";
import { useBack } from "../../ui/back";
import { Both, Two } from "../../ui/first";
import { useGo } from "../../ui/go";
import { Cross, FriendsIcon, GameArt } from "../Icons";

/** A sheet that slides up from the bottom. */
export function Sheet({ id, en, zh, onClose, children }: { id: string; en: string; zh: string; onClose: () => void; children: ReactNode }) {
  const calm = Boolean(useReducedMotion());
  const ref = useRef<HTMLElement>(null);
  useBack(true, onClose);
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, []);
  return (
    <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} onClick={onClose}>
      <motion.section
        className="sheet"
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        ref={ref}
        onClick={(event) => event.stopPropagation()}
        initial={calm ? false : { y: 80 }}
        animate={{ y: 0 }}
        exit={calm ? { opacity: 0 } : { y: 80, opacity: 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 36 }}
      >
        <div className="sheet-head">
          <h2 id={`${id}-title`}>
            <Both en={en} zh={zh} />
          </h2>
          <button type="button" className="play-close" id={`${id}-close`} aria-label="Close. 关闭" onClick={onClose}>
            <Cross />
          </button>
        </div>
        {children}
      </motion.section>
    </motion.div>
  );
}

export function PlaySheet({ onClose }: { onClose: () => void }) {
  const go = useGo();
  const then = (act: () => void) => () => {
    onClose();
    act();
  };
  return (
    <Sheet id="play-sheet" en="What shall we play?" zh="今天练什么？" onClose={onClose}>
      <button type="button" className="press is-red play-main" id="play-speak" onClick={then(() => go.practice())}>
        <GameArt id="lesson" />
        <span>
          <Two en="Speak" zh="开口说" />
        </span>
      </button>
      <div className="play-grid">
        <button type="button" className="play-option" id="play-rated" onClick={then(() => go.puzzles("rated"))}>
          <GameArt id="rated" />
          <Two en="Puzzles" zh="解题" />
        </button>
        {GAMES.filter((game) => game.id !== "lesson").map((game) => (
          <button key={game.id} type="button" className="play-option" id={`play-${game.id}`} onClick={then(() => go.game({ game: game.id }))}>
            <GameArt id={game.id} />
            <Two en={game.en} zh={game.zh} />
          </button>
        ))}
      </div>
      <button type="button" className="play-friend" id="play-friend" onClick={then(() => go.friends())}>
        <FriendsIcon />
        <span>
          <Two en="Challenge a friend" zh="挑战好友" />
        </span>
      </button>
    </Sheet>
  );
}
