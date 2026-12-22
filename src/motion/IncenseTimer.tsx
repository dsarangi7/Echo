import { motion, useReducedMotion } from "framer-motion";

/**
 * 一炷香 — "the time of one incense stick", the old way to time a class or a match.
 * A lying stick burns from right to left. `left` is the part that is still there, 0–1.
 */
export function IncenseTimer({ left, label }: { left: number; label: string }) {
  const calm = Boolean(useReducedMotion());
  const part = Math.min(1, Math.max(0, left));
  const start = 34;
  const end = 318;
  const ember = start + (end - start) * part;
  const low = part < 0.17;
  return (
    <div className={low ? "incense is-low" : "incense"} role="timer" aria-label={label}>
      <svg viewBox="0 0 340 74" aria-hidden="true">
        {/* Holder: a small jade boat with ash. */}
        <path d="M12 58 Q170 78 328 58 L318 68 Q170 82 22 68 Z" fill="var(--jade)" opacity="0.9" />
        <path d="M22 60 Q170 74 318 60" stroke="rgba(255,255,255,0.35)" strokeWidth="2" fill="none" />
        <path d={`M${ember} 50 L${end} 56`} stroke="var(--faint)" strokeWidth="4" strokeDasharray="7 5" strokeLinecap="round" opacity="0.5" />
        <path d={`M${start} 46 L${ember} 50`} stroke="var(--incense, #8b5a34)" strokeWidth="6" strokeLinecap="round" />
        <path d={`M${start} 46 L${start + 26} 46.5`} stroke="var(--seal)" strokeWidth="6" strokeLinecap="round" />
        <motion.circle
          cx={ember}
          cy={50}
          fill="#ff9b4a"
          initial={{ r: 5 }}
          animate={calm ? { r: 5 } : { r: low ? [5, 9, 5] : [4.5, 6.5, 4.5] }}
          transition={{ duration: low ? 0.5 : 1.3, repeat: calm ? 0 : Infinity }}
        />
        <circle cx={ember} cy={50} r="3" fill="#fff1c9" />
        {calm
          ? null
          : [0, 1, 2].map((i) => (
              <motion.path
                key={i}
                d={`M${ember} 44 q-9 -9 0 -18 t0 -18`}
                fill="none"
                stroke="var(--faint)"
                strokeWidth={2.4 - i * 0.4}
                strokeLinecap="round"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: [0, 0.55, 0], y: [6, -8], x: [0, i % 2 ? 7 : -7] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
              />
            ))}
      </svg>
    </div>
  );
}
