import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/** A number that rolls to its new value. */
export function RollNumber({ value, id }: { value: number; id?: string }) {
  const calm = Boolean(useReducedMotion());
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (calm || from.current === value) {
      from.current = value;
      setShown(value);
      return;
    }
    const run = animate(from.current, value, { duration: 0.7, ease: "easeOut", onUpdate: (v) => setShown(Math.round(v)) });
    from.current = value;
    return () => run.stop();
  }, [calm, value]);
  return (
    <span id={id} className="roll-number">
      {shown}
    </span>
  );
}
