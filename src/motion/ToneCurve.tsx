import { motion, useReducedMotion } from "framer-motion";

/** The pitch line of each tone, drawn with one brush stroke. */
const CURVE: Record<1 | 2 | 3 | 4, string> = {
  1: "M8 12 L56 12",
  2: "M8 34 Q34 30 56 8",
  3: "M8 18 Q22 42 34 36 Q46 30 56 14",
  4: "M8 6 Q34 14 56 38",
};

export function ToneCurve({ tone, draw = true }: { tone: 1 | 2 | 3 | 4; draw?: boolean }) {
  const calm = Boolean(useReducedMotion());
  return (
    <svg className="tone-curve" viewBox="0 0 64 44" aria-hidden="true">
      <motion.path
        d={CURVE[tone]}
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={calm || !draw ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.55, ease: "easeOut", delay: tone * 0.06 }}
      />
    </svg>
  );
}
