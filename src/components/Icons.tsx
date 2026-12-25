import type { GameId } from "../games/types";

/** Small pictures for tabs and tiles, all drawn for Echo. */
const INK = "#2A2520";
const RED = "#C8372D";
const JADE = "#3F8A68";
const GOLD = "#E2B24A";
const PAPER = "#FBF3E2";
const line = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** Echo Plus: a cut gem in jade and gold. */
export function Gem({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg className={className ? `gem ${className}` : "gem"} viewBox="0 0 48 44" width={size} height={(size * 44) / 48} aria-hidden="true">
      <path d="M12 3 H36 L46 16 L24 42 L2 16 Z" fill="#57B8A6" />
      <path d="M12 3 L2 16 H15 Z M36 3 L46 16 H33 Z" fill="#8FDCCB" />
      <path d="M12 3 H36 L33 16 H15 Z" fill="#C9F2E7" />
      <path d="M15 16 L24 42 L2 16 Z" fill="#3D9C8B" />
      <path d="M33 16 L24 42 L46 16 Z" fill="#2F8474" />
      <path d="M12 3 H36 L46 16 L24 42 L2 16 Z M2 16 H46 M15 16 L24 42 L33 16 L36 3 M15 16 L12 3" fill="none" stroke="#1F5A50" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 10 L12 5.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Tab icons take the color of their label. `on` fills them in. */
export function TabIcon({ id, on }: { id: "home" | "puzzles" | "learn" | "watch" | "more"; on: boolean }) {
  const s = { fill: on ? "currentColor" : "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinejoin: "round", strokeLinecap: "round" } as const;
  const cut = { fill: "none", stroke: on ? "var(--nav)" : "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      {id === "home" ? (
        // A cat's head with a roof for ears.
        <>
          <path d="M4 13 L6 4 L11.5 8 H16.5 L22 4 L24 13 V20 Q24 24 20 24 H8 Q4 24 4 20 Z" {...s} />
          <path d="M10.5 15 v1.5 M17.5 15 v1.5 M12 19.6 Q14 21.2 16 19.6" {...cut} />
        </>
      ) : null}
      {id === "puzzles" ? (
        // Two word tiles snapping together.
        <>
          <path d="M3.5 7.5 H12 V11 a2.6 2.6 0 0 1 0 5.2 V20.5 H3.5 Z" {...s} />
          <path d="M16.5 7.5 H24.5 V20.5 H16.5 V16.2 a2.6 2.6 0 0 0 0 -5.2 Z" {...s} />
        </>
      ) : null}
      {id === "learn" ? (
        // An open book with a red-seal corner.
        <>
          <path d="M14 7.5 Q9.5 4.5 3.5 5.5 V21 Q9.5 20 14 23 Q18.5 20 24.5 21 V5.5 Q18.5 4.5 14 7.5 Z" {...s} />
          <path d="M14 7.5 V22.4 M7 10 l3.6 .7 M7 14 l3.6 .7 M21 10 l-3.6 .7" {...cut} />
        </>
      ) : null}
      {id === "watch" ? (
        // A shadow-play screen on its stand.
        <>
          <rect x="3.5" y="5" width="21" height="14.5" rx="2.4" {...s} />
          <path d="M12 9 L17 12.2 L12 15.4 Z" {...cut} fill={on ? "var(--nav)" : "none"} />
          <path d="M9 24 H19 M14 19.5 V24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </>
      ) : null}
      {id === "more" ? <path d="M4.5 7.5 H23.5 M4.5 14 H23.5 M4.5 20.5 H23.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /> : null}
    </svg>
  );
}

export function Flame({ lit = true, size = 24 }: { lit?: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 28 32" width={size} height={(size * 32) / 28} aria-hidden="true" className={lit ? "flame-icon" : "flame-icon is-out"}>
      <path d="M15 2 C16 9 24 12 24 21 C24 27 19.5 30.5 14 30.5 C8.5 30.5 4 27 4 21 C4 16 7 13.5 8.5 10 C10 12 11 13 11.5 15 C14 12 15.5 7 15 2 Z" fill={lit ? RED : "var(--meter)"} />
      <path d="M14.5 16 C15.5 19 19 20.5 19 24 C19 27 16.8 28.6 14 28.6 C11.2 28.6 9 27 9 24 C9 21.5 10.8 20.6 11.6 19 C12.6 20 13 20.4 13.2 21 C14.2 19.6 14.7 18 14.5 16 Z" fill={lit ? "#F2B84B" : "var(--edge)"} />
    </svg>
  );
}

export function FriendsIcon() {
  return (
    <svg viewBox="0 0 34 28" width="34" height="28" aria-hidden="true">
      <circle cx="23" cy="9" r="5.4" fill={GOLD} {...line} strokeWidth="2.2" />
      <path d="M14.5 26 Q14.5 16.5 23 16.5 Q31.5 16.5 31.5 26 Z" fill={GOLD} {...line} strokeWidth="2.2" />
      <circle cx="12.5" cy="8.6" r="6" fill={PAPER} {...line} strokeWidth="2.2" />
      <path d="M2.5 26 Q2.5 16.5 12.5 16.5 Q22.5 16.5 22.5 26 Z" fill={JADE} {...line} strokeWidth="2.2" />
    </svg>
  );
}

const zh = (x: number, y: number, size: number, text: string, fill = PAPER) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill={fill} fontFamily="'Echo Serif SC', serif">
    {text}
  </text>
);

/** One picture for each game, 72 × 60. */
export function GameArt({ id, className }: { id: GameId | "daily" | "run" | "rated" | "warmup"; className?: string }) {
  return (
    <svg viewBox="0 0 72 60" className={className ?? "game-art"} aria-hidden="true">
      {id === "pairs" ? (
        <>
          <path d="M30 20 C40 20 34 42 44 42" fill="none" stroke={RED} strokeWidth="4" strokeLinecap="round" />
          <rect x="6" y="9" width="26" height="22" rx="6" fill={PAPER} {...line} />
          {zh(19, 26, 15, "茶", INK)}
          <rect x="40" y="31" width="27" height="22" rx="6" fill={JADE} {...line} />
          <path d="M47 38 H58 Q58 47 52.5 47 Q47 47 47 38 Z M58 40 h3.5 v3 h-4" fill={PAPER} {...line} strokeWidth="1.8" />
        </>
      ) : null}
      {id === "families" ? (
        <>
          {[
            [12, 6, RED, "春"],
            [38, 6, GOLD, "夏"],
            [12, 32, JADE, "秋"],
            [38, 32, "#4E6A9A", "冬"],
          ].map(([x, y, fill, ch]) => (
            <g key={ch as string}>
              <rect x={x as number} y={y as number} width="22" height="22" rx="5" fill={fill as string} {...line} />
              {zh((x as number) + 11, (y as number) + 16.4, 14, ch as string)}
            </g>
          ))}
        </>
      ) : null}
      {id === "ink" ? (
        <>
          <path d="M36 4 C46 18 54 26 54 38 C54 49 46 56 36 56 C26 56 18 49 18 38 C18 26 26 18 36 4 Z" fill={INK} />
          <path d="M26 36 C26 30 29 26 31 23" fill="none" stroke="#6D6459" strokeWidth="3" strokeLinecap="round" />
          <text x="36" y="47" textAnchor="middle" fontSize="21" fontWeight="700" fill={PAPER} fontFamily="'Fraunces Variable', Georgia, serif">
            a?
          </text>
        </>
      ) : null}
      {id === "lesson" ? (
        <>
          <path d="M6 10 Q6 6 10 6 H38 Q42 6 42 10 V26 Q42 30 38 30 H20 L12 37 V30 H10 Q6 30 6 26 Z" fill={PAPER} {...line} />
          <path d="M13 15 H34 M13 21 H27" {...line} strokeWidth="2.4" />
          <path d="M30 28 Q30 24 34 24 H62 Q66 24 66 28 V44 Q66 48 62 48 H60 V55 L52 48 H34 Q30 48 30 44 Z" fill={RED} {...line} />
          <path d="M39 36 v2 M44 32 v10 M49 29 v16 M54 33 v8 M59 36 v2" stroke={PAPER} strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : null}
      {id === "rated" ? (
        <>
          <rect x="8" y="14" width="24" height="32" rx="5" fill={PAPER} {...line} transform="rotate(-8 20 30)" />
          <rect x="40" y="14" width="24" height="32" rx="5" fill={GOLD} {...line} transform="rotate(8 52 30)" />
          <rect x="23" y="9" width="26" height="36" rx="5" fill={RED} {...line} />
          {zh(36, 35, 20, "字")}
        </>
      ) : null}
      {id === "daily" ? (
        <>
          <rect x="16" y="9" width="40" height="45" rx="6" fill={PAPER} {...line} />
          <path d="M16 15 Q16 9 22 9 H50 Q56 9 56 15 V23 H16 Z" fill={RED} {...line} />
          <path d="M26 5 V13 M46 5 V13" {...line} strokeWidth="3.4" />
          <path d="M27 38 L34 45 L47 31" fill="none" stroke={JADE} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : null}
      {id === "run" ? (
        <>
          <path d="M12 46 H60 L55 55 H17 Z" fill={JADE} {...line} />
          <path d="M36 46 V20" stroke="#8B5A34" strokeWidth="4" strokeLinecap="round" />
          <circle cx="36" cy="19" r="3.6" fill="#F0763C" />
          <path d="M36 13 q-6 -4 0 -8 M41 12 q5 -3 1 -7" fill="none" stroke="#9A8F80" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : null}
      {id === "warmup" ? (
        <>
          <circle cx="36" cy="34" r="19" fill={GOLD} {...line} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M36 8 V3" {...line} strokeWidth="3" transform={`rotate(${a} 36 34)`} />
          ))}
          <path d="M29 32 v2 M43 32 v2 M30 40 Q36 45 42 40" {...line} fill="none" />
        </>
      ) : null}
    </svg>
  );
}

export function Chevron() {
  return (
    <svg className="go" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BackArrow() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Cross({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
