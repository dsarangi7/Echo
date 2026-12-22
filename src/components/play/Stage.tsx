import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { useBack } from "../../ui/back";

type Props = {
  id: string;
  /** Read out when the screen opens. */
  label: string;
  onClose: () => void;
  /** Middle of the top bar: title, dots, or the incense stick. */
  top: ReactNode;
  /** Right of the top bar. */
  side?: ReactNode;
  foot?: ReactNode;
  children: ReactNode;
};

/** A full screen for one thing at a time: a puzzle, a role-play, a course. */
export function Stage({ id, label, onClose, top, side, foot, children }: Props) {
  const calm = Boolean(useReducedMotion());
  const ref = useRef<HTMLDivElement>(null);
  useBack(true, onClose);

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = scroll;
      before?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <motion.div
      className="play-stage"
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      ref={ref}
      initial={calm ? { opacity: 0 } : { opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={calm ? { opacity: 0 } : { opacity: 0, y: 40 }}
      transition={calm ? { duration: 0.12 } : { type: "spring", stiffness: 320, damping: 32 }}
    >
      <div className="play-top">
        <button type="button" className="play-close" id={`${id}-close`} onClick={onClose} aria-label="Close. 关闭">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
        <div className="play-title">{top}</div>
        <div className="play-side">{side}</div>
      </div>
      <div className="play-body">{children}</div>
      {foot ? <div className="play-foot">{foot}</div> : null}
    </motion.div>
  );
}
