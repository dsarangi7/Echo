import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";
import { seeded } from "../puzzles/random";

/** Ink drops, petals, and gold flecks thrown from one point. Plays once per `burst` value. */
export function InkBurst({ burst, size = 1 }: { burst: number; size?: number }) {
  const calm = Boolean(useReducedMotion());
  const bits = useMemo(() => {
    const rng = seeded(burst + 11);
    return Array.from({ length: 22 }, (_, i) => {
      const angle = (i / 22) * Math.PI * 2 + rng() * 0.5;
      const far = (64 + rng() * 92) * size;
      return {
        x: Math.cos(angle) * far,
        y: Math.sin(angle) * far * 0.8 - 26,
        fall: 40 + rng() * 60,
        r: 3 + rng() * 6,
        turn: rng() * 320 - 160,
        kind: i % 3,
        wait: rng() * 0.07,
      };
    });
  }, [burst, size]);
  if (calm || burst === 0) return null;
  return (
    <div className="ink-burst" aria-hidden="true" key={burst}>
      {bits.map((bit, i) => (
        <motion.i
          key={i}
          className={`bit bit-${bit.kind}`}
          style={{ width: bit.r * 2, height: bit.kind === 1 ? bit.r * 1.3 : bit.r * 2 }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
          animate={{ x: bit.x, y: [0, bit.y, bit.y + bit.fall], scale: [0, 1, 0.7], opacity: [1, 1, 0], rotate: bit.turn }}
          transition={{ duration: 1.15, delay: bit.wait, ease: [0.16, 0.9, 0.3, 1], y: { duration: 1.15, times: [0, 0.45, 1] } }}
        />
      ))}
    </div>
  );
}
