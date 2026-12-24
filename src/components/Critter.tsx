import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import type { AvatarId } from "../friends/avatars";

/**
 * Echo's neighbours. Profile faces, and the actors in the Watch tab. Drawn for Echo in the
 * same ink-and-paper style as the cat, 120 × 120.
 */
const INK = "#2A2520";
const RED = "#C8372D";
const GOLD = "#E2B24A";
const line = { stroke: INK, strokeWidth: 3.4, strokeLinejoin: "round", strokeLinecap: "round" } as const;

type Look = { bg: string; back?: ReactNode; head: ReactNode; front?: ReactNode; eyes?: string; mouthY?: number; beak?: boolean };

const round = (fill: string) => <path d="M60 28 C88 28 101 46 101 67 C101 91 83 103 60 103 C37 103 19 91 19 67 C19 46 32 28 60 28 Z" fill={fill} {...line} />;
const nose = (fill: string, y = 72) => <path d={`M55 ${y} H65 L60 ${y + 5.5} Z`} fill={fill} {...line} strokeWidth="2" />;
const blush = (fill = "#F0937F") => (
  <g fill={fill} opacity="0.45">
    <ellipse cx="32" cy="78" rx="7" ry="4.4" />
    <ellipse cx="88" cy="78" rx="7" ry="4.4" />
  </g>
);

const LOOKS: Record<AvatarId, Look> = {
  cat: {
    bg: "#E9D3A8",
    back: (
      <>
        <path d="M30 44 L22 13 L52 32 Z M90 44 L98 13 L68 32 Z" fill="#F1E8D8" {...line} />
        <path d="M31 36 L27 21 L43 31 Z M89 36 L93 21 L77 31 Z" fill="#E8A497" />
      </>
    ),
    head: round("#F1E8D8"),
    front: (
      <>
        {blush()}
        {nose("#D9776A")}
        <path d="M24 72 L8 69 M24 78 L8 80 M96 72 L112 69 M96 78 L112 80" {...line} strokeWidth="2" opacity="0.7" />
      </>
    ),
  },
  panda: {
    bg: "#BFD9C4",
    back: <path d="M22 44 a14 14 0 1 1 22 -14 Z M98 44 a14 14 0 1 0 -22 -14 Z" fill={INK} {...line} />,
    head: round("#FBF6EC"),
    front: (
      <>
        <ellipse cx="42" cy="62" rx="12" ry="14.5" fill={INK} transform="rotate(18 42 62)" />
        <ellipse cx="78" cy="62" rx="12" ry="14.5" fill={INK} transform="rotate(-18 78 62)" />
        {nose(INK, 74)}
      </>
    ),
    eyes: "#FBF6EC",
  },
  rabbit: {
    bg: "#F3C9BC",
    back: (
      <>
        <path d="M40 40 C28 20 28 2 38 2 C48 2 52 20 52 36 Z M80 40 C92 20 92 2 82 2 C72 2 68 20 68 36 Z" fill="#FFFAF2" {...line} />
        <path d="M42 32 C36 20 35 10 39 9 C44 10 46 22 47 32 Z M78 32 C84 20 85 10 81 9 C76 10 74 22 73 32 Z" fill="#E8A497" />
      </>
    ),
    head: round("#FFFAF2"),
    front: (
      <>
        {blush()}
        {nose("#D9776A")}
        <path d="M55 87 H65 V94 Q60 97 55 94 Z M60 87 V95" fill="#FFFFFF" {...line} strokeWidth="2" />
      </>
    ),
  },
  fox: {
    bg: "#CFE0E3",
    back: (
      <>
        <path d="M28 48 L18 10 L54 32 Z M92 48 L102 10 L66 32 Z" fill="#E1874A" {...line} />
        <path d="M23 22 L18 10 L30 17 Z M97 22 L102 10 L90 17 Z" fill={INK} />
      </>
    ),
    head: round("#E1874A"),
    front: (
      <>
        <path d="M21 72 C34 66 48 72 60 84 C72 72 86 66 99 72 C97 92 81 102 60 102 C39 102 23 92 21 72 Z" fill="#FFF4E2" />
        <path d="M60 28 C88 28 101 46 101 67 C101 91 83 103 60 103 C37 103 19 91 19 67 C19 46 32 28 60 28 Z" fill="none" {...line} />
        {nose(INK, 76)}
      </>
    ),
    mouthY: 90,
  },
  tiger: {
    bg: "#F2D7A0",
    back: (
      <>
        <circle cx="29" cy="35" r="13" fill="#EFA63A" {...line} />
        <circle cx="91" cy="35" r="13" fill="#EFA63A" {...line} />
        <circle cx="29" cy="35" r="5.5" fill="#FFF4E2" />
        <circle cx="91" cy="35" r="5.5" fill="#FFF4E2" />
      </>
    ),
    head: round("#EFA63A"),
    front: (
      <>
        <path d="M42 84 C42 74 52 72 60 74 C68 72 78 74 78 84 C78 94 70 99 60 99 C50 99 42 94 42 84 Z" fill="#FFF4E2" />
        <g {...line} strokeWidth="3.6" fill="none">
          <path d="M50 37 H70 M52 43.5 H68 M50 50 H70 M60 37 V50" />
          <path d="M20 66 L31 68 M22 78 L32 77 M100 66 L89 68 M98 78 L88 77" />
        </g>
        {nose("#D9776A", 74)}
      </>
    ),
    mouthY: 87,
  },
  duck: {
    bg: "#BFD9DD",
    back: <path d="M58 30 C52 18 58 10 64 12 C62 18 68 18 72 14 C74 22 68 30 62 30 Z" fill="#F3CB52" {...line} />,
    head: round("#F3CB52"),
    front: blush("#E58A4A"),
    beak: true,
  },
  monkey: {
    bg: "#D9E2B8",
    back: (
      <>
        <circle cx="17" cy="64" r="12" fill="#B98254" {...line} />
        <circle cx="103" cy="64" r="12" fill="#B98254" {...line} />
        <circle cx="17" cy="64" r="5" fill="#F3D3B0" />
        <circle cx="103" cy="64" r="5" fill="#F3D3B0" />
        <path d="M54 30 Q56 16 66 14 Q62 22 68 30 Z" fill="#B98254" {...line} />
      </>
    ),
    head: round("#B98254"),
    front: (
      <>
        <path d="M60 52 C50 40 28 46 30 64 C31 74 36 76 36 82 C38 96 50 99 60 99 C70 99 82 96 84 82 C84 76 89 74 90 64 C92 46 70 40 60 52 Z" fill="#F3D3B0" />
        <path d="M57 75 v2 M63 75 v2" {...line} strokeWidth="3" />
      </>
    ),
    mouthY: 85,
  },
  bear: {
    bg: "#E6CDB4",
    back: (
      <>
        <circle cx="29" cy="36" r="13" fill="#8F6242" {...line} />
        <circle cx="91" cy="36" r="13" fill="#8F6242" {...line} />
        <circle cx="29" cy="36" r="5.5" fill="#D9AE88" />
        <circle cx="91" cy="36" r="5.5" fill="#D9AE88" />
      </>
    ),
    head: round("#8F6242"),
    front: (
      <>
        <ellipse cx="60" cy="83" rx="19" ry="14.5" fill="#EBCDAE" />
        {nose(INK, 74)}
      </>
    ),
    mouthY: 87,
  },
  pig: {
    bg: "#CDE0D2",
    back: <path d="M24 48 L20 20 Q34 20 48 32 Z M96 48 L100 20 Q86 20 72 32 Z" fill="#EFA9A0" {...line} />,
    head: round("#F3B9B0"),
    front: (
      <>
        {blush("#D9776A")}
        <ellipse cx="60" cy="75" rx="13" ry="9.5" fill="#EFA197" {...line} strokeWidth="2.6" />
        <path d="M55.5 73 v4 M64.5 73 v4" {...line} strokeWidth="3.4" />
      </>
    ),
    mouthY: 91,
  },
  dragon: {
    bg: "#F0C9B8",
    back: (
      <>
        <path d="M36 34 L26 6 L42 16 L48 30 Z M84 34 L94 6 L78 16 L72 30 Z" fill={GOLD} {...line} />
        <path d="M16 58 L4 48 L16 46 L8 32 L26 40 Z M104 58 L116 48 L104 46 L112 32 L94 40 Z" fill={RED} {...line} />
      </>
    ),
    head: round("#5FA583"),
    front: (
      <>
        <path d="M52 30 L60 20 L68 30 L60 42 Z" fill={RED} {...line} strokeWidth="2.6" />
        <ellipse cx="60" cy="84" rx="23" ry="14" fill="#CFE6CF" />
        <path d="M54 76 v2.5 M66 76 v2.5" {...line} strokeWidth="3.2" />
        <path d="M37 84 Q22 82 14 94 M83 84 Q98 82 106 94" fill="none" stroke={GOLD} strokeWidth="3.4" strokeLinecap="round" />
      </>
    ),
    mouthY: 88,
  },
};

export type CritterMood = "idle" | "talk" | "happy" | "listen";

export function Critter({ kind, mood = "idle", level = 0, still = false, title }: { kind: AvatarId; mood?: CritterMood; level?: number; still?: boolean; title?: string }) {
  const calm = Boolean(useReducedMotion()) || still;
  const look = LOOKS[kind];
  const y = look.mouthY ?? 83;
  const eye = look.eyes ?? INK;
  const open = mood === "talk" ? 1.5 + level * 7 : 0;
  return (
    <motion.svg viewBox="0 0 120 112" className="critter" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} animate={calm ? undefined : mood === "talk" ? { y: [0, -3, 0], rotate: [-1, 1, -1] } : { y: [0, -1.6, 0] }} transition={{ duration: mood === "talk" ? 0.5 : 3.4, repeat: Infinity, ease: "easeInOut" }}>
      {look.back}
      {look.head}
      {look.front}
      {mood === "happy" ? (
        <path d="M35 63 Q42 54 49 63 M71 63 Q78 54 85 63" fill="none" stroke={eye} strokeWidth="4" strokeLinecap="round" />
      ) : (
        <motion.g style={{ transformOrigin: "60px 62px" }} animate={calm ? undefined : { scaleY: [1, 1, 0.1, 1] }} transition={{ duration: 4.4, repeat: Infinity, times: [0, 0.93, 0.96, 1] }}>
          <ellipse cx="42" cy="62" rx={mood === "listen" ? 6 : 5.2} ry={mood === "listen" ? 7.4 : 6.4} fill={eye} />
          <ellipse cx="78" cy="62" rx={mood === "listen" ? 6 : 5.2} ry={mood === "listen" ? 7.4 : 6.4} fill={eye} />
          {eye === INK ? (
            <g fill="#FFFBF2">
              <circle cx="40" cy="59.5" r="1.9" />
              <circle cx="76" cy="59.5" r="1.9" />
            </g>
          ) : null}
        </motion.g>
      )}
      {look.beak ? (
        <g {...line} strokeWidth="2.8">
          {open > 0 ? <path d={`M46 80 Q60 ${84 + open * 1.4} 74 80 Q60 ${90 + open * 1.7} 46 80 Z`} fill="#C96A2C" /> : null}
          <path d="M42 77 Q60 66 78 77 Q60 88 42 77 Z" fill="#E98A3C" />
        </g>
      ) : open > 0 ? (
        <ellipse cx="60" cy={y + 2} rx="6.4" ry={open} fill="#5A2E28" />
      ) : mood === "happy" ? (
        <path d={`M51 ${y - 1} Q60 ${y + 11} 69 ${y - 1} Z`} fill="#5A2E28" {...line} strokeWidth="2.2" />
      ) : (
        <path d={`M52 ${y} Q56 ${y + 4.6} 60 ${y} Q64 ${y + 4.6} 68 ${y}`} fill="none" {...line} strokeWidth="2.8" />
      )}
    </motion.svg>
  );
}

/** A face on its own color, as on the profile button. */
export function Face({ kind, size = 44, name, still = true }: { kind: AvatarId; size?: number; name?: string; still?: boolean }) {
  return (
    <span className="face" style={{ width: size, height: size, background: LOOKS[kind].bg }}>
      <Critter kind={kind} still={still} title={name} />
    </span>
  );
}

