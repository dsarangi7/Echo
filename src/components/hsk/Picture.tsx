import type { ReactNode } from "react";

/**
 * The picture bank for L1 and R1. A picture is a short key such as "do:she:drink:tea" or
 * "on:cat:top:table", put together from about fifty small drawings, so a new sentence
 * mostly needs a new key and no new art. 160 × 120, ink lines and flat color.
 */
const INK = "#2A2520";
const RED = "#C8372D";
const JADE = "#3F8A68";
const GOLD = "#E2B24A";
const CREAM = "#FFFAF0";
const SKY = "#CFE3E6";
const WOOD = "#C08A55";
const SKIN = "#F3CDA8";
const BLUE = "#5C83AD";
const GREY = "#B9B2A4";
const NIGHT = "#3E4A63";

const ink = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const thin = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round", strokeLinecap: "round", fill: "none" } as const;
const at = (x: number, y: number, scale: number, child: ReactNode, key?: string | number) => (
  <g key={key} transform={`translate(${x} ${y}) scale(${scale})`}>
    {child}
  </g>
);
const label = (x: number, y: number, size: number, text: string, fill = INK) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill={fill} fontFamily="'Fraunces Variable', Georgia, serif">
    {text}
  </text>
);

/* ---------- Things, each in a 48 × 48 box ---------- */

const mug = (inside: string, extra?: ReactNode) => (
  <>
    <path d="M35 20 h5 a5 5 0 0 1 0 13 h-6" fill="none" {...ink} />
    <path d="M10 15 H36 V34 Q36 42 28 42 H18 Q10 42 10 34 Z" fill={CREAM} {...ink} />
    <ellipse cx="23" cy="16" rx="13" ry="4" fill={inside} {...ink} />
    {extra}
  </>
);
const cat = (body: string) => (
  <>
    <path d="M37 41 Q47 38 42 27" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    <path d="M37 41 Q47 38 42 27" fill="none" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M12 43 Q11 27 24 27 Q38 27 37 43 Z" fill={body} {...ink} />
    <path d="M11 17 L11 5 L18 10 Q24 8 30 10 L37 5 L37 17 Q38 29 24 29 Q10 29 11 17 Z" fill={body} {...ink} />
    <circle cx="19" cy="18" r="1.9" fill={INK} />
    <circle cx="29" cy="18" r="1.9" fill={INK} />
    <path d="M22 22 h4 l-2 2 Z" fill={RED} />
    <path d="M14 22 l-9 -1 M14 24 l-8 3 M34 22 l9 -1 M34 24 l8 3" {...thin} strokeWidth="1.1" />
  </>
);
const dog = (
  <>
    <path d="M36 34 Q45 30 43 22" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <path d="M12 43 Q11 28 24 28 Q38 28 37 43 Z" fill="#E7C08A" {...ink} />
    <path d="M12 12 Q24 2 36 12 Q38 30 24 30 Q10 30 12 12 Z" fill="#E7C08A" {...ink} />
    <path d="M13 9 Q3 10 6 25 Q12 27 14 16 Z M35 9 Q45 10 42 25 Q36 27 34 16 Z" fill={WOOD} {...ink} />
    <circle cx="19" cy="16" r="1.9" fill={INK} />
    <circle cx="29" cy="16" r="1.9" fill={INK} />
    <ellipse cx="24" cy="21" rx="3.4" ry="2.4" fill={INK} />
    <path d="M24 23 v3 M22.5 26 h3 v3.4 q-1.5 1.6 -3 0 Z" fill={RED} stroke={INK} strokeWidth="1.2" />
  </>
);
const panda = (
  <>
    <circle cx="13" cy="10" r="6" fill={INK} />
    <circle cx="35" cy="10" r="6" fill={INK} />
    <ellipse cx="24" cy="38" rx="15" ry="9" fill={CREAM} {...ink} />
    <path d="M10 34 q-3 8 4 10 M38 34 q3 8 -4 10" stroke={INK} strokeWidth="7" strokeLinecap="round" fill="none" />
    <circle cx="24" cy="20" r="14" fill={CREAM} {...ink} />
    <ellipse cx="17.5" cy="19" rx="4" ry="5" fill={INK} transform="rotate(20 17.5 19)" />
    <ellipse cx="30.5" cy="19" rx="4" ry="5" fill={INK} transform="rotate(-20 30.5 19)" />
    <circle cx="18" cy="18.5" r="1.4" fill={CREAM} />
    <circle cx="30" cy="18.5" r="1.4" fill={CREAM} />
    <ellipse cx="24" cy="26" rx="2.6" ry="1.8" fill={INK} />
  </>
);
const wheels = (...xs: number[]) => xs.map((x) => <circle key={x} cx={x} cy="38" r="4.6" fill={INK} stroke={GREY} strokeWidth="1.6" />);
const car = (color: string, sign?: string) => (
  <>
    {sign ? <rect x="16" y="6" width="17" height="8" rx="1.5" fill={CREAM} {...ink} strokeWidth="1.4" /> : null}
    {sign ? label(24.5, 12, 5.2, sign) : null}
    <path d="M4 37 V27 Q4 24 9 24 L14 15 H34 L40 24 Q45 24 45 29 V37 Z" fill={color} {...ink} />
    <path d="M12.5 24 L16 17.5 H23 V24 Z M26 24 V17.5 H32.5 L36.5 24 Z" fill={SKY} {...ink} strokeWidth="1.6" />
    {wheels(13, 35)}
  </>
);

const HAND = "M62 112 V82 Q46 72 38 56 Q36 48 44 49 Q52 54 58 62 L54 22 Q55 14 63 20 L69 50 L71 12 Q75 6 81 13 L82 50 L90 16 Q96 12 100 20 L94 54 L107 32 Q114 30 114 38 Q106 62 100 80 V112 Z";
const FOOT = "M50 8 V60 Q46 88 54 100 H128 Q142 98 138 86 Q132 78 110 74 Q88 68 86 54 V8 Z";
/** A 160 × 120 drawing in a 48 × 48 box. */
const small = (d: string, x: number) => (
  <g transform={`translate(${x} 0) scale(0.41)`}>
    <path d={d} fill={SKIN} {...ink} strokeWidth="4.6" />
  </g>
);

const RICE_BOWL = <path d="M7 23 H41 Q40 40 29 41 H19 Q8 40 7 23 Z" fill={BLUE} {...ink} />;

const THING: Record<string, ReactNode> = {
  hand: small(HAND, -7),
  foot: small(FOOT, -14),
  tea: mug("#B7C46A", <path d="M24 18 V28 M20 28 h8 v7 h-8 Z" fill={JADE} stroke={INK} strokeWidth="1.6" />),
  coffee: mug("#5B3A22", <path d="M18 9 q-3 -3 0 -6 M25 9 q-3 -3 0 -6" {...thin} />),
  water: (
    <>
      <path d="M13 7 H35 L32 42 H16 Z" fill={CREAM} {...ink} />
      <path d="M14.2 18 Q19 15 24 18 T33.8 18 L31.8 41 H16.2 Z" fill="#9CCBE0" />
      <path d="M13 7 H35 L32 42 H16 Z" fill="none" {...ink} />
    </>
  ),
  milk: (
    <>
      <path d="M13 18 L18 9 H30 L35 18 V43 H13 Z" fill={CREAM} {...ink} />
      <path d="M13 18 H35 M18 9 V4 H30 V9" fill="none" {...ink} />
      <rect x="13" y="24" width="22" height="11" fill={BLUE} {...ink} />
      {label(24, 32.4, 7.4, "MILK", CREAM)}
    </>
  ),
  apple: (
    <>
      <path d="M24 15 Q13 8 8 18 Q4 32 17 42 Q21 44 24 41 Q27 44 31 42 Q44 32 40 18 Q35 8 24 15 Z" fill={RED} {...ink} />
      <path d="M24 15 Q24 8 28 4" fill="none" {...ink} />
      <path d="M27 9 Q34 3 38 8 Q33 13 27 9 Z" fill={JADE} {...ink} strokeWidth="1.6" />
    </>
  ),
  banana: <path d="M9 10 Q9 38 40 39 L42 35 Q21 32 16 9 L12 6 Z" fill={GOLD} {...ink} />,
  melon: (
    <>
      <path d="M4 18 Q24 54 44 18 Z" fill={JADE} {...ink} />
      <path d="M9 18 Q24 44 39 18 Z" fill={RED} stroke={CREAM} strokeWidth="2" />
      {[17, 24, 31].map((x) => (
        <ellipse key={x} cx={x} cy={x === 24 ? 27 : 22} rx="1.4" ry="2.2" fill={INK} />
      ))}
    </>
  ),
  egg: (
    <>
      <path d="M12 27 Q14 7 24 7 Q34 7 36 27 Q36 35 24 35 Q12 35 12 27 Z" fill="#F0D9B8" {...ink} />
      <path d="M12 29 H36 Q35 38 30 39 V43 H18 V39 Q13 38 12 29 Z" fill={BLUE} {...ink} />
    </>
  ),
  rice: (
    <>
      <path d="M9 23 Q11 10 24 10 Q37 10 39 23 Z" fill={CREAM} {...ink} />
      <path d="M17 18 h2 M23 15 h2 M29 18 h2 M21 20.5 h2 M27 21 h2" {...thin} />
      {RICE_BOWL}
    </>
  ),
  noodles: (
    <>
      <path d="M31 3 L22 24 M37 5 L27 24" stroke={WOOD} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M10 23 Q12 13 18 19 Q21 11 26 19 Q31 12 34 19 Q38 16 38 23" fill="#F2D693" {...ink} />
      <path d="M22 9 V21 M25 8 V21" stroke="#D9AE4D" strokeWidth="2" />
      {RICE_BOWL}
      <path d="M9 29 q4 4 7 0 t7 0 t7 0 t7 0" {...thin} stroke={CREAM} />
    </>
  ),
  fish: (
    <>
      <path d="M34 24 L45 14 V34 Z" fill={BLUE} {...ink} />
      <path d="M4 25 Q14 11 27 14 Q36 17 38 24 Q35 33 26 35 Q13 38 4 25 Z" fill={BLUE} {...ink} />
      <circle cx="12.5" cy="22.5" r="2" fill={INK} />
      <path d="M18 17 Q22 25 18 33 M25 20 q3 4 0 8 M31 20 q2.6 4 0 8" {...thin} />
    </>
  ),
  cat: cat("#C9C2B4"),
  dog,
  panda,
  table: (
    <>
      <path d="M8 21 V44 M40 21 V44" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M8 21 V43 M40 21 V43" stroke={WOOD} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="2" y="15" width="44" height="7" rx="2" fill={WOOD} {...ink} />
    </>
  ),
  chair: (
    <>
      <path d="M13 4 V44 M35 26 V44" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M13 5 V43 M35 27 V43" stroke={WOOD} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="10" y="23" width="28" height="6" rx="2" fill={WOOD} {...ink} />
      <path d="M13 8 h10 M13 15 h10" {...ink} />
      <path d="M23 5 V23" {...ink} />
    </>
  ),
  bed: (
    <>
      <path d="M3 12 V42 M45 24 V42" {...ink} strokeWidth="4" />
      <rect x="3" y="25" width="42" height="11" rx="2" fill={BLUE} {...ink} />
      <rect x="6" y="19" width="13" height="8" rx="3" fill={CREAM} {...ink} />
    </>
  ),
  cup: mug("#EDE3CE"),
  pc: (
    <>
      <rect x="8" y="9" width="32" height="22" rx="2" fill={INK} {...ink} />
      <rect x="11" y="12" width="26" height="16" fill={SKY} />
      <path d="M14 17 h12 M14 21 h17 M14 25 h8" {...thin} strokeWidth="1.4" />
      <path d="M8 32 H40 L45 40 H3 Z" fill={GREY} {...ink} />
      <path d="M11 36 H37" {...thin} strokeDasharray="2.4 2" />
    </>
  ),
  mobile: (
    <>
      <rect x="14" y="4" width="20" height="40" rx="4" fill={INK} {...ink} />
      <rect x="16.5" y="9" width="15" height="28" fill={SKY} />
      {[12, 18, 24, 30].map((y) => [18.6, 25.4].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="4" height="4" rx="1" fill={y % 12 === 0 ? RED : JADE} />))}
      <circle cx="24" cy="40.5" r="1.4" fill={CREAM} />
    </>
  ),
  tv: (
    <>
      <path d="M17 9 L24 14 L32 6" {...ink} fill="none" />
      <rect x="4" y="13" width="40" height="26" rx="3" fill={INK} {...ink} />
      <rect x="7" y="16" width="34" height="20" fill={SKY} />
      <path d="M7 36 L18 24 L26 32 L31 27 L41 36 Z" fill={JADE} />
      <circle cx="33" cy="21" r="3" fill={GOLD} />
      <path d="M14 39 L11 45 M34 39 L37 45" {...ink} />
    </>
  ),
  book: (
    <>
      <path d="M24 12 Q14 6 4 10 V38 Q14 34 24 40 Q34 34 44 38 V10 Q34 6 24 12 Z" fill={CREAM} {...ink} />
      <path d="M24 12 V40 M9 17 q6 -2 10 1 M9 23 q6 -2 10 1 M9 29 q6 -2 10 1 M29 18 q4 -3 10 -1 M29 24 q4 -3 10 -1 M29 30 q4 -3 10 -1" {...thin} />
    </>
  ),
  music: (
    <>
      <path d="M17 36 V12 L38 7 V31" fill="none" {...ink} strokeWidth="3" />
      <path d="M17 18 L38 13" {...ink} strokeWidth="3" />
      <ellipse cx="12.5" cy="37" rx="5.5" ry="4.4" fill={RED} {...ink} />
      <ellipse cx="33.5" cy="32" rx="5.5" ry="4.4" fill={RED} {...ink} />
    </>
  ),
  phone: (
    <>
      <path d="M8 13 Q24 3 40 13 L38 21 L30 19 V15 Q24 13 18 15 V19 L10 21 Z" fill={RED} {...ink} />
      <path d="M13 23 H35 L41 42 H7 Z" fill={RED} {...ink} />
      <circle cx="24" cy="32" r="6" fill={CREAM} {...ink} />
    </>
  ),
  pan: (
    <>
      <path d="M14 13 q-3 -4 0 -8 M22 13 q-3 -4 0 -8 M30 13 q-3 -4 0 -8" {...thin} />
      <path d="M36 24 L47 19" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M4 20 H38 Q37 36 26 37 H16 Q5 36 4 20 Z" fill={GREY} {...ink} />
      <path d="M12 44 q3 -5 6 0 q3 -5 6 0 q3 -5 6 0" fill={GOLD} stroke={RED} strokeWidth="1.8" />
    </>
  ),
  bag: (
    <>
      <path d="M17 18 V12 a7 7 0 0 1 14 0 V18" fill="none" {...ink} />
      <path d="M9 17 H39 L42 44 H6 Z" fill={GOLD} {...ink} />
      <path d="M15 24 q9 9 18 0" fill="none" {...ink} />
    </>
  ),
  car: car(RED),
  taxi: car(GOLD, "TAXI"),
  bus: (
    <>
      <rect x="2" y="10" width="44" height="27" rx="4" fill={JADE} {...ink} />
      {[6, 15.5, 25].map((x) => (
        <rect key={x} x={x} y="15" width="7.5" height="9" rx="1" fill={SKY} {...ink} strokeWidth="1.6" />
      ))}
      <rect x="35.5" y="15" width="7.5" height="19" rx="1" fill={SKY} {...ink} strokeWidth="1.6" />
      {wheels(12, 29)}
    </>
  ),
  train: (
    <>
      <path d="M1 44 H47" {...ink} strokeDasharray="4 3" />
      <path d="M2 14 H28 Q42 14 46 31 Q46 37 41 37 H2 Z" fill={CREAM} {...ink} />
      <path d="M2 28 H45" stroke={RED} strokeWidth="4" />
      {[5, 13, 21].map((x) => (
        <rect key={x} x={x} y="18" width="5.6" height="6" rx="1" fill={SKY} {...ink} strokeWidth="1.4" />
      ))}
      <path d="M31 18 H35 Q39 20 40.5 24 H31 Z" fill={SKY} {...ink} strokeWidth="1.6" />
      {[9, 17, 31, 38].map((x) => (
        <circle key={x} cx={x} cy="39.5" r="3" fill={INK} />
      ))}
    </>
  ),
  plane: (
    <g transform="rotate(-14 24 24)">
      <path d="M6 14 L10 13 L15 21 H7 Z" fill={RED} {...ink} />
      <path d="M5 26 Q5 20 12 20 H36 Q45 21 46 26 Q44 30 36 30 H12 Q5 30 5 26 Z" fill={CREAM} {...ink} />
      <path d="M20 26 H31 L21 42 H16 Z" fill={BLUE} {...ink} />
      <path d="M38 23.5 h5" {...ink} />
      {[16, 21, 26, 31].map((x) => (
        <circle key={x} cx={x} cy="23.6" r="1.2" fill={INK} />
      ))}
    </g>
  ),
};

const shirt = (color: string) => <path d="M16 7 Q24 13 32 7 L45 15 L40 25 L35 22 V43 H13 V22 L8 25 L3 15 Z" fill={color} {...ink} />;
const WEAR: Record<string, (color: string) => ReactNode> = {
  shirt,
  trousers: (color) => (
    <>
      <path d="M12 5 H36 L39 44 H27 L24 20 L21 44 H9 Z" fill={color} {...ink} />
      <path d="M12 11 H36" {...ink} />
    </>
  ),
  shoes: (color) => (
    <>
      {[0, 17].map((y) => (
        <g key={y} transform={`translate(${y ? 5 : 0} ${y})`}>
          <path d="M5 8 H17 L21 14 L35 17 Q39 19 38 24 H5 Z" fill={color} {...ink} />
          <path d="M5 24 H38 v3 H5 Z" fill={GREY} {...ink} strokeWidth="1.6" />
          <path d="M20 13 l-3 3 M24 14.5 l-3 3" {...thin} stroke={color === INK ? CREAM : INK} />
        </g>
      ))}
    </>
  ),
};
const TINT: Record<string, string> = { red: RED, white: "#FFFFFF", black: "#2B2826" };

/* ---------- People ---------- */

type Who = "he" | "she" | "dad" | "mum" | "boy" | "girl" | "ge" | "jie" | "me";
const LOOK: Record<Who, { top: string; hair: string; size: number; long?: boolean; tails?: boolean; bun?: boolean; tash?: boolean; cap?: boolean }> = {
  he: { top: BLUE, hair: INK, size: 1 },
  she: { top: "#C4674E", hair: "#4A2F22", size: 1, long: true },
  dad: { top: JADE, hair: "#55504A", size: 1.08, tash: true },
  mum: { top: "#A9577A", hair: INK, size: 1.03, bun: true },
  boy: { top: GOLD, hair: INK, size: 0.76, cap: true },
  girl: { top: "#E58E7B", hair: "#4A2F22", size: 0.76, tails: true },
  ge: { top: BLUE, hair: INK, size: 1.04 },
  jie: { top: "#C4674E", hair: "#4A2F22", size: 1, long: true },
  me: { top: RED, hair: INK, size: 0.88 },
};

/** Head and shoulders, feet at (0, 0), about 78 high at size 1. */
function Person({ who, x, y, scale = 1, arm, face = "smile" }: { who: Who; x: number; y: number; scale?: number; arm?: "out" | "up" | "ear" | "wave"; face?: "smile" | "sad" | "worn" }) {
  const look = LOOK[who];
  const skirt = look.long || look.bun || look.tails;
  return (
    <g transform={`translate(${x} ${y}) scale(${look.size * scale})`}>
      <path d="M-7 -22 V-2 M7 -22 V-2" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <path d="M-7 -22 V-3 M7 -22 V-3" stroke={skirt ? SKIN : NIGHT} strokeWidth="4.4" strokeLinecap="round" />
      {look.long ? <path d="M-14 -58 Q-17 -40 -11 -38 H11 Q17 -40 14 -58 Z" fill={look.hair} /> : null}
      <path d={skirt ? "M-10 -46 H10 L17 -15 H-17 Z" : "M-13 -45 Q0 -51 13 -45 V-18 H-13 Z"} fill={look.top} {...ink} />
      <path d={arm === "up" ? "M11 -42 Q22 -42 19 -56" : arm === "ear" ? "M11 -41 Q24 -44 15 -60" : arm === "wave" ? "M11 -42 Q24 -48 24 -66" : arm === "out" ? "M11 -41 Q19 -34 28 -39" : "M12 -42 Q17 -32 13 -22"} fill="none" stroke={INK} strokeWidth="7.4" strokeLinecap="round" />
      <path d={arm === "up" ? "M11 -42 Q22 -42 19 -56" : arm === "ear" ? "M11 -41 Q24 -44 15 -60" : arm === "wave" ? "M11 -42 Q24 -48 24 -66" : arm === "out" ? "M11 -41 Q19 -34 28 -39" : "M12 -42 Q17 -32 13 -22"} fill="none" stroke={SKIN} strokeWidth="3.6" strokeLinecap="round" />
      {look.bun ? <circle cx="0" cy="-80" r="6" fill={look.hair} {...ink} /> : null}
      {look.tails ? <path d="M-13 -64 Q-26 -62 -21 -48 M13 -64 Q26 -62 21 -48" stroke={look.hair} strokeWidth="6.5" strokeLinecap="round" fill="none" /> : null}
      <circle cx="0" cy="-60" r="14" fill={SKIN} {...ink} />
      <path d="M-14 -61 Q-14 -76 0 -76 Q14 -76 14 -61 Q6 -70 -2 -68 Q-9 -67 -14 -61 Z" fill={look.hair} {...ink} strokeWidth="1.4" />
      {look.cap ? <path d="M-14 -66 Q-13 -78 0 -78 Q13 -78 14 -66 L24 -63 Q18 -61 12 -65 Z" fill={RED} {...ink} strokeWidth="1.8" /> : null}
      <circle cx="-4.6" cy="-59" r="1.6" fill={INK} />
      <circle cx="5.4" cy="-59" r="1.6" fill={INK} />
      {look.tash ? <path d="M-5 -54 Q0 -57 6 -54" stroke={look.hair} strokeWidth="3" strokeLinecap="round" fill="none" /> : null}
      <path d={face === "sad" ? "M-4 -51 q4.5 -4 9 0" : face === "worn" ? "M-3 -52 h7" : look.tash ? "M-2 -51 q2.5 2 5 0" : "M-4 -54 q4.5 4.5 9 0"} {...thin} />
    </g>
  );
}

const ground = (color = "#E9DCC0") => <rect x="0" y="100" width="160" height="20" fill={color} />;
const wall = (color: string) => <rect x="0" y="0" width="160" height="120" fill={color} />;

/* ---------- Places ---------- */

const building = (color: string, sign: ReactNode, extra?: ReactNode) => (
  <>
    <rect x="70" y="26" width="80" height="76" fill={color} {...ink} />
    <rect x="70" y="26" width="80" height="20" fill={CREAM} {...ink} />
    {sign}
    <rect x="101" y="72" width="18" height="30" fill={WOOD} {...ink} />
    {extra ?? [78, 126].map((x) => <rect key={x} x={x} y="56" width="15" height="14" fill={SKY} {...ink} />)}
  </>
);
const PLACE: Record<string, ReactNode> = {
  school: building(
    "#E5A07F",
    label(110, 41, 12.5, "SCHOOL"),
    <>
      {[78, 126].map((x) => (
        <rect key={x} x={x} y="56" width="15" height="14" fill={SKY} {...ink} />
      ))}
      <path d="M110 26 V6 H124 V15 H110" fill={RED} {...ink} />
    </>,
  ),
  shop: building(
    "#EED9A6",
    label(110, 41, 13, "SHOP"),
    <>
      <path d="M68 46 H152 L156 58 H64 Z" fill={RED} {...ink} />
      <path d="M80 46 L78 58 M96 46 L95 58 M125 46 L126 58 M140 46 L143 58" stroke={CREAM} strokeWidth="5" />
      {at(74, 68, 0.52, THING.apple)}
      {at(124, 68, 0.52, WEAR.shirt!(BLUE))}
    </>,
  ),
  hospital: building("#F3F0EA", <path d="M106 28 h8 v4.5 h5 v7 h-5 v4.5 h-8 v-4.5 h-5 v-7 h5 Z" fill={RED} />),
  restaurant: building(
    "#D98A5F",
    <g transform="translate(0 2)">
      <path d="M90 27 v5 q0 3 3 3 v6 M93 27 v5 M96 27 v5 q0 3 -3 3 M128 41 V27 q5 3 3 8 h-3" {...ink} fill="none" strokeWidth="2" />
      {at(100, 24, 0.42, THING.noodles)}
    </g>,
    <>
      {[82, 136].map((x) => (
        <g key={x}>
          <path d={`M${x} 47 v5`} {...ink} />
          <ellipse cx={x} cy="60" rx="8" ry="8" fill={RED} {...ink} />
          <path d={`M${x} 68 v6`} stroke={GOLD} strokeWidth="3" />
        </g>
      ))}
    </>,
  ),
  station: (
    <>
      <path d="M58 40 L108 18 L158 40 Z" fill={BLUE} {...ink} />
      <circle cx="108" cy="32" r="6" fill={CREAM} {...ink} />
      <path d="M108 32 V28 M108 32 h3" {...thin} />
      <path d="M68 40 V100 M148 40 V100" {...ink} strokeWidth="4" />
      {at(70, 46, 1.55, THING.train)}
    </>
  ),
  home: (
    <>
      <path d="M62 52 L110 16 L158 52 Z" fill={RED} {...ink} />
      <rect x="72" y="52" width="76" height="50" fill={CREAM} {...ink} />
      <rect x="82" y="62" width="17" height="15" fill={SKY} {...ink} />
      <path d="M90.5 62 v15 M82 69.5 h17" {...thin} />
      <rect x="116" y="68" width="18" height="34" fill={WOOD} {...ink} />
      <circle cx="130" cy="86" r="1.6" fill={INK} />
    </>
  ),
};

/* ---------- Whole pictures ---------- */

const act = (who: Who, doing: string, what: string): ReactNode => {
  const small = LOOK[who].size < 0.9;
  if (doing === "drink" || doing === "eat") {
    return (
      <>
        {wall("#F6E8CC")}
        <Person who={who} x={48} y={132} scale={1.2} arm="out" />
        <rect x="0" y="100" width="160" height="7" fill={WOOD} {...ink} />
        <rect x="-4" y="107" width="168" height="16" fill="#E2C493" />
        {at(80, small ? 38 : 30, 1.42, THING[what])}
      </>
    );
  }
  if (doing === "watch") {
    return (
      <>
        {wall("#E6E9E2")}
        {ground()}
        {at(70, 22, 1.7, THING.tv)}
        <Person who={who} x={36} y={112} scale={1.1} />
      </>
    );
  }
  if (doing === "read") {
    return (
      <>
        {wall("#EFE4D0")}
        {ground()}
        <path d="M120 20 h26 l-5 18 h-16 Z M133 38 V100" fill={GOLD} {...ink} />
        <Person who={who} x={64} y={114} scale={1.2} />
        {at(38, small ? 58 : 44, 1.12, THING.book)}
      </>
    );
  }
  if (doing === "listen") {
    const top = 112 - 60 * LOOK[who].size * 1.2;
    const r = 14 * LOOK[who].size * 1.2;
    return (
      <>
        {wall("#E9E1EE")}
        {ground()}
        <Person who={who} x={58} y={112} scale={1.2} />
        <path d={`M${58 - r - 2} ${top} V${top - 4} A${r + 2} ${r + 4} 0 0 1 ${58 + r + 2} ${top - 4} V${top}`} fill="none" stroke={RED} strokeWidth="4" />
        {[-1, 1].map((side) => (
          <rect key={side} x={58 + side * (r + 2) - 4} y={top - 5} width="8" height="13" rx="4" fill={RED} {...ink} />
        ))}
        {at(98, 14, 0.82, THING.music)}
        {at(114, 52, 0.58, THING.music)}
      </>
    );
  }
  if (doing === "call") {
    return (
      <>
        {wall("#DCE8E2")}
        {ground()}
        <Person who={who} x={58} y={114} scale={1.22} arm="ear" />
        <path d="M100 26 q8 8 0 18 M110 20 q13 14 0 30 M120 14 q18 20 0 42" {...ink} stroke={RED} fill="none" strokeWidth="3" />
        <rect x={small ? 70 : 74} y={small ? 46 : 28} width="8" height="19" rx="3" fill={INK} transform={`rotate(12 ${small ? 74 : 78} ${small ? 55 : 38})`} />
        {at(108, 64, 0.9, THING.phone)}
      </>
    );
  }
  if (doing === "cook") {
    return (
      <>
        {wall("#F4E3D2")}
        <Person who={who} x={46} y={118} scale={1.15} arm="out" />
        <rect x="74" y="78" width="80" height="44" fill={GREY} {...ink} />
        <rect x="86" y="90" width="56" height="24" fill={INK} rx="3" />
        {at(82, 28, 1.14, THING.pan)}
      </>
    );
  }
  return (
    <>
      {wall("#E8EDDF")}
      {ground()}
      {at(98, 8, 0.86, THING.apple)}
      {at(120, 26, 0.7, THING.milk)}
      <path d="M92 60 H158" {...ink} strokeWidth="4" />
      {at(68, 60, 1.1, THING.bag)}
      <Person who={who} x={44} y={112} scale={1.15} arm="out" />
    </>
  );
};

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEK = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const page = (top: string, big: string, size = 40) => (
  <>
    {wall("#EFE6D2")}
    <rect x="38" y="16" width="84" height="92" rx="7" fill={CREAM} {...ink} />
    <path d="M38 40 V23 Q38 16 45 16 H115 Q122 16 122 23 V40 Z" fill={RED} {...ink} />
    <path d="M58 10 V22 M102 10 V22" {...ink} strokeWidth="4" />
    {label(80, 34.5, 15, top, CREAM)}
    {label(80, 88, size, big)}
  </>
);

function clock(h: number, m: number): ReactNode {
  const hand = (turn: number, length: number) => ({ x2: 80 + Math.sin(turn * 2 * Math.PI) * length, y2: 60 - Math.cos(turn * 2 * Math.PI) * length });
  return (
    <>
      {wall("#E3EAE4")}
      <circle cx="80" cy="60" r="50" fill={CREAM} {...ink} strokeWidth="4" />
      {Array.from({ length: 12 }, (_, i) => {
        const turn = ((i + 1) / 12) * 2 * Math.PI;
        return <g key={i}>{label(80 + Math.sin(turn) * 39, 64.6 - Math.cos(turn) * 39, 12.5, String(i + 1))}</g>;
      })}
      <line x1="80" y1="60" {...hand((h % 12) / 12 + m / 720, 20)} {...ink} strokeWidth="6" />
      <line x1="80" y1="60" {...hand(m / 60, 29)} {...ink} stroke={RED} strokeWidth="3.4" />
      <circle cx="80" cy="60" r="4" fill={INK} />
    </>
  );
}

const tag = (n: string, color: string) => (
  <>
    <path d="M52 34 L70 18 H146 V92 H70 L52 76 Z" fill={color} {...ink} />
    <circle cx="66" cy="55" r="4.6" fill={CREAM} {...ink} />
    <path d="M62 55 Q36 40 14 62" fill="none" {...ink} />
    {label(109, 65, n.length > 4 ? 23 : 30, n)}
  </>
);

const greet: Record<string, ReactNode> = {
  hello: (
    <>
      {wall("#F6E8CC")}
      {ground()}
      <Person who="he" x={48} y={112} arm="wave" />
      <g transform="translate(160 0) scale(-1 1)">
        <Person who="she" x={48} y={112} arm="wave" />
      </g>
    </>
  ),
  thanks: (
    <>
      {wall("#F3DFD8")}
      {ground()}
      <Person who="he" x={36} y={112} arm="out" />
      <g transform="translate(160 0) scale(-1 1)">
        <Person who="she" x={36} y={112} arm="out" />
      </g>
      <rect x="66" y="58" width="28" height="24" fill={RED} {...ink} />
      <path d="M80 58 V82 M66 67 H94" stroke={GOLD} strokeWidth="4" />
      <path d="M80 58 q-12 -12 -11 -2 q4 4 11 2 q12 -12 11 -2 q-4 4 -11 2" fill={GOLD} {...ink} strokeWidth="1.6" />
    </>
  ),
  sorry: (
    <>
      {wall("#E6E9E2")}
      {ground()}
      <Person who="he" x={42} y={112} face="sad" arm="out" />
      <Person who="she" x={138} y={112} face="worn" />
      <g transform="translate(74 82) rotate(-68 16 14)">{at(0, 0, 0.6, mug("#5B3A22"))}</g>
      <path d="M84 108 Q100 100 116 108 Q104 116 84 108 Z" fill="#5B3A22" />
    </>
  ),
  bye: (
    <>
      {wall(SKY)}
      {ground("#C9C0AC")}
      {at(74, 28, 1.7, THING.train)}
      <Person who="she" x={36} y={112} arm="wave" />
      <path d="M66 24 q5 5 0 12 M74 20 q7 9 0 18" {...thin} />
    </>
  ),
};

const adj: Record<string, ReactNode> = {
  dear: (
    <>
      {wall("#F3DFD8")}
      {tag("¥9999", GOLD)}
      {at(4, 66, 1.04, THING.mobile)}
    </>
  ),
  cheap: (
    <>
      {wall("#DCE8E2")}
      {tag("¥1", CREAM)}
      {at(4, 66, 1.04, THING.mobile)}
    </>
  ),
  fast: (
    <>
      {wall(SKY)}
      {ground("#8C8071")}
      <path d="M2 44 H44 M10 60 H40 M0 76 H46 M12 92 H42" {...ink} strokeWidth="3.4" />
      {at(56, 26, 1.95, THING.car)}
    </>
  ),
  slow: (
    <>
      {wall("#E8EDDF")}
      {ground("#8C8071")}
      {at(56, 36, 1.6, THING.car)}
      <g transform="translate(4 72)">
        <path d="M4 26 Q0 20 6 18 L8 10 M6 18 Q10 30 22 28 H42 Q36 24 34 20" fill="#E7C08A" {...ink} />
        <circle cx="25" cy="15" r="12" fill={WOOD} {...ink} />
        <path d="M25 15 a4 4 0 1 1 -4 -4 a8 8 0 1 1 -3 9" {...thin} />
      </g>
    </>
  ),
  tall: (
    <>
      {wall("#EFE4D0")}
      {ground()}
      <Person who="ge" x={58} y={116} scale={1.28} />
      <Person who="girl" x={116} y={114} scale={0.9} />
      <path d="M88 14 V112 M82 14 H94 M82 112 H94" {...ink} strokeDasharray="5 4" />
    </>
  ),
  busy: (
    <>
      {wall("#E6E9E2")}
      <Person who="he" x={80} y={128} scale={1.1} face="worn" />
      <rect x="6" y="94" width="148" height="9" fill={WOOD} {...ink} />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={12 + (i % 2) * 3} y={84 - i * 10} width="38" height="10" fill={i % 2 ? SKY : CREAM} {...ink} />
          <rect x={108 + (i % 2) * 3} y={84 - i * 10} width="38" height="10" fill={i % 2 ? CREAM : GOLD} {...ink} />
        </g>
      ))}
      <path d="M58 30 l-8 -7 M60 20 l-4 -10 M102 30 l8 -7 M100 20 l4 -10" {...ink} stroke={RED} />
      {at(62, 74, 0.72, THING.pc)}
    </>
  ),
  happy: (
    <>
      {wall("#F9E7B7")}
      {ground()}
      <Person who="she" x={80} y={114} scale={1.2} arm="wave" />
      {[[30, 30], [46, 62], [132, 30], [136, 70], [24, 80]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y! - 8} l2.6 5.4 l5.4 2.6 l-5.4 2.6 l-2.6 5.4 l-2.6 -5.4 l-5.4 -2.6 l5.4 -2.6 Z`} fill={RED} />
      ))}
    </>
  ),
};

const sky: Record<string, ReactNode> = {
  hot: (
    <>
      {wall("#F8C98C")}
      <circle cx="112" cy="36" r="20" fill={RED} {...ink} />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d="M112 8 V1" {...ink} stroke={RED} strokeWidth="4" transform={`rotate(${i * 36} 112 36)`} />
      ))}
      <Person who="he" x={48} y={116} scale={1.05} face="worn" />
      <path d="M70 42 q-4 7 0 8 q4 -1 0 -8 M27 46 q-4 7 0 8 q4 -1 0 -8 M74 58 q-4 7 0 8 q4 -1 0 -8" fill="#7FB6D6" stroke={INK} strokeWidth="1.2" />
      {label(122, 98, 26, "38°")}
    </>
  ),
  cold: (
    <>
      {wall("#C5D6E4")}
      <rect x="0" y="98" width="160" height="22" fill={CREAM} />
      {[[18, 20], [70, 14], [98, 40], [142, 22], [130, 64], [14, 66], [86, 74]].map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x! - 6} ${y} h12 M${x} ${y! - 6} v12 M${x! - 4} ${y! - 4} l8 8 M${x! + 4} ${y! - 4} l-8 8`} stroke={CREAM} strokeWidth="2.2" />
      ))}
      <Person who="he" x={48} y={114} scale={1.05} face="worn" />
      <path d="M33 66 H63 V74 H56 V90 H49 V74 H33 Z" fill={RED} {...ink} />
      {label(120, 98, 26, "−9°")}
    </>
  ),
  fine: (
    <>
      {wall(SKY)}
      <rect x="0" y="92" width="160" height="28" fill="#A9C98B" />
      <circle cx="28" cy="26" r="13" fill={GOLD} {...ink} />
      <path d="M104 32 q0 -11 12 -11 q4 -9 15 -5 q11 1 9 10 q8 1 7 6 Z" fill={CREAM} {...ink} />
      <Person who="girl" x={66} y={112} arm="wave" />
      <path d="M84 62 Q104 66 112 54" {...thin} />
      <path d="M112 54 L122 40 L136 52 L122 64 Z" fill={RED} {...ink} />
      {[20, 38, 100, 128, 148].map((x) => (
        <g key={x}>
          <path d={`M${x} 114 v-9`} {...thin} stroke={JADE} />
          <circle cx={x} cy="104" r="3.6" fill={x % 3 ? CREAM : RED} stroke={INK} strokeWidth="1.4" />
        </g>
      ))}
      {label(140, 88, 15, "22°")}
    </>
  ),
};

/** A plain face with one part in color, or a hand or a foot. */
function body(part: string): ReactNode {
  if (part === "hand") {
    return (
      <>
        {wall("#F6E8CC")}
        <path d={HAND} fill={SKIN} {...ink} strokeWidth="3" />
      </>
    );
  }
  if (part === "foot") {
    return (
      <>
        {wall("#E3EAE4")}
        <path d={FOOT} fill={SKIN} {...ink} strokeWidth="3" />
        <path d="M138 87 q-8 -2 -8 4 M128 80 q-7 -1 -7 5 M117 77 q-6 0 -6 5" {...thin} strokeWidth="2" />
        <circle cx="64" cy="68" r="4" {...thin} />
      </>
    );
  }
  const on = (one: string, color: string, off = "#D9D1C2") => (part === one ? color : off);
  const line = (one: string) => (part === one ? { ...ink, strokeWidth: 3 } : { ...ink, stroke: "#A79D8B" });
  const arrow: Record<string, string> = { hair: "M136 18 L112 22", eyes: "M140 54 L102 56", ear: "M146 62 L124 64", nose: "M138 72 L88 70", mouth: "M138 98 L98 88" };
  return (
    <>
      {wall("#EFE9DD")}
      {[38, 122].map((x) => (
        <ellipse key={x} cx={x} cy="64" rx="8" ry="12" fill={on("ear", "#F0A77C", "#EDE3D2")} {...line("ear")} />
      ))}
      <ellipse cx="80" cy="62" rx="40" ry="47" fill="#F4EBDC" {...ink} stroke="#A79D8B" />
      <path d="M40 60 Q36 12 80 11 Q124 12 120 60 Q112 36 92 34 Q64 36 52 40 Q43 46 40 60 Z" fill={on("hair", "#4A2F22")} {...line("hair")} />
      {[63, 97].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="58" rx="8.4" ry="5.6" fill={part === "eyes" ? "#FFFFFF" : "#F4EBDC"} {...line("eyes")} />
          <circle cx={x} cy="58" r="3.6" fill={on("eyes", INK, "#A79D8B")} />
        </g>
      ))}
      <path d="M80 58 Q73 72 74 76 Q80 80 86 76" fill={part === "nose" ? "#F0A77C" : "none"} {...line("nose")} />
      <path d="M66 88 Q80 82 94 88 Q80 100 66 88 Z" fill={on("mouth", RED)} {...line("mouth")} />
      <path d={arrow[part] ?? ""} stroke={RED} strokeWidth="4" strokeLinecap="round" />
    </>
  );
}

/** A face with one part much bigger than the rest. */
function face(big: string): ReactNode {
  const eye = big === "eyes" ? 15 : 5;
  const ear = big === "ears" ? 25 : 8;
  return (
    <>
      {wall("#E3EAE4")}
      {[-1, 1].map((side) => (
        <ellipse key={side} cx={80 + side * (big === "ears" ? 50 : 38)} cy={big === "ears" ? 54 : 64} rx={ear * 0.72} ry={ear} fill={SKIN} {...ink} strokeWidth="3" />
      ))}
      <ellipse cx="80" cy="64" rx="37" ry="45" fill={SKIN} {...ink} strokeWidth="3" />
      <path d="M43 56 Q42 16 80 16 Q118 16 117 56 Q104 34 80 36 Q56 34 43 56 Z" fill={INK} />
      {[64, 96].map((x) => (
        <g key={x}>
          <circle cx={x} cy="56" r={eye} fill="#FFFFFF" {...ink} />
          <circle cx={x} cy="56" r={eye * 0.52} fill={INK} />
        </g>
      ))}
      {big === "nose" ? <path d="M80 54 Q58 82 64 86 Q80 94 96 86 Q102 82 80 54 Z" fill="#E9A57C" {...ink} strokeWidth="3" /> : <path d="M80 66 q-5 8 -1 9 h4" {...thin} strokeWidth="2.2" />}
      {big === "mouth" ? <path d="M50 84 Q80 74 110 84 Q100 108 80 108 Q60 108 50 84 Z" fill={RED} {...ink} strokeWidth="3" /> : <path d="M71 94 q9 6 18 0" {...thin} strokeWidth="2.6" />}
    </>
  );
}

function position(top: string, rel: string, base: string): ReactNode {
  const on = rel === "top";
  const pet = top === "cat" || top === "dog";
  // Tops of the furniture, in picture units.
  const seat = base === "table" ? 53 : base === "bed" ? 66 : 73;
  const size = pet ? (base === "chair" ? 0.92 : 1) : 0.84;
  const x = base === "bed" ? 78 : base === "chair" ? 68 : 80 - 24 * size;
  const y = on ? seat - 43.5 * size : base === "chair" ? 77 : 72;
  const thing = at(on ? x : base === "chair" ? 64 : 62, y, on ? size : base === "chair" ? 0.6 : 0.76, THING[top]);
  const furniture = base === "table" ? at(24, 18, 2.32, THING.table) : base === "bed" ? at(20, 14, 2.25, THING.bed) : at(32, 16, 2.1, THING.chair);
  return (
    <>
      {wall("#EFE6D2")}
      {ground("#D9C7A1")}
      {furniture}
      {thing}
    </>
  );
}

function many(of: string, n: number): ReactNode {
  if (of === "person") {
    const who: Who[] = ["he", "she", "dad", "mum", "ge", "jie"];
    const scale = n > 4 ? 0.72 : 0.94;
    const gap = Math.min(40, 146 / n);
    return (
      <>
        {wall("#F6E8CC")}
        {ground()}
        {Array.from({ length: n }, (_, i) => (
          <Person key={i} who={who[i]!} x={80 + (i - (n - 1) / 2) * gap} y={112} scale={scale} />
        ))}
      </>
    );
  }
  const scale = n === 1 ? 1.95 : n === 2 ? 1.45 : n === 3 ? 1.08 : 1.02;
  const spots = n === 1 ? [[80, 60]] : n === 2 ? [[42, 62], [118, 62]] : n === 3 ? [[28, 64], [80, 64], [132, 64]] : [[46, 32], [114, 32], [46, 88], [114, 88]];
  return (
    <>
      {wall("#EFE6D2")}
      {spots.slice(0, n).map(([x, y], i) => at(x! - 24 * scale, y! - 24 * scale, scale, THING[of], i))}
    </>
  );
}

function draw(key: string): ReactNode {
  const [kind, a = "", b = "", c = ""] = key.split(":");
  const who = a as Who;
  switch (kind) {
    case "cal":
      return page("DAY", WEEK[Number(a)]!, 32);
    case "date":
      return page(MONTHS[Number(a)]!, b);
    case "strip": {
      const off = Number(a);
      return (
        <>
          {wall("#EFE6D2")}
          {[-2, -1, 0, 1, 2].map((d) => (
            <g key={d}>
              <rect x={80 + d * 30 - 13} y="44" width="26" height="36" rx="4" fill={d === off ? RED : CREAM} {...ink} strokeWidth={d === off ? 3 : 2} />
              {label(80 + d * 30, 68, 16, String(14 + d), d === off ? CREAM : INK)}
            </g>
          ))}
          {label(80, 28, 13, "today")}
          <path d="M80 33 V40" {...ink} />
          <path d={`M${80 + off * 30} 110 V90 M${72 + off * 30} 97 L${80 + off * 30} 88 L${88 + off * 30} 97`} fill="none" {...ink} stroke={RED} strokeWidth="4" />
        </>
      );
    }
    case "clock":
      return clock(Number(a), Number(b));
    case "price":
      return (
        <>
          {wall("#E8EDDF")}
          {tag(`¥${a}`, CREAM)}
          {at(2, 66, 1, THING.bag)}
        </>
      );
    case "count":
      return many(a, Number(b));
    case "greet":
      return greet[a];
    case "kin": {
      const adult = who === "dad" || who === "mum";
      return (
        <>
          {wall("#F6E8CC")}
          {ground()}
          <Person who="me" x={50} y={106} scale={adult ? 0.86 : 1} />
          {label(50, 118, 10.5, "me")}
          <Person who={who} x={112} y={106} scale={adult ? 1.14 : who === "boy" || who === "girl" ? 0.84 : 1.12} />
          <path d={who === "boy" || who === "girl" ? "M112 26 V42 M105 35 L112 43 L119 35" : "M148 34 H136 M142 27 L134 34 L142 41"} fill="none" {...ink} stroke={RED} strokeWidth="4" />
        </>
      );
    }
    case "do":
      return act(who, b, c);
    case "film":
      return (
        <>
          {wall(NIGHT)}
          <rect x="18" y="10" width="124" height="60" fill={CREAM} {...ink} />
          <path d="M18 70 L60 34 L86 58 L104 42 L142 70 Z" fill={JADE} />
          <circle cx="116" cy="26" r="8" fill={GOLD} />
          {[24, 52, 80, 108, 136].map((x, i) => (
            <g key={x}>
              <path d={`M${x - 14} 122 Q${x} 92 ${x + 14} 122 Z`} fill={[RED, BLUE, GOLD, JADE, "#A9577A"][i]} {...ink} />
              <circle cx={x} cy="94" r="10" fill={i % 2 ? "#4A2F22" : INK} />
            </g>
          ))}
        </>
      );
    case "sleep":
      return (
        <>
          {wall("#8E9BB8")}
          <path d="M132 16 a13 13 0 1 0 10 20 a11 11 0 0 1 -10 -20" fill={GOLD} {...ink} />
          <path d="M8 44 V112 M152 78 V112" {...ink} strokeWidth="6" />
          <rect x="8" y="78" width="144" height="22" rx="4" fill={CREAM} {...ink} />
          <rect x="13" y="62" width="40" height="19" rx="8" fill={CREAM} {...ink} />
          <circle cx="38" cy="62" r="14" fill={SKIN} {...ink} />
          <path d="M24 60 Q24 46 38 46 Q46 46 50 52 Q40 52 24 60 Z" fill={LOOK[who].hair} {...ink} strokeWidth="1.4" />
          <path d="M33 63 q3 2.6 6 0 M43 63 q3 2.6 6 0" {...thin} />
          <path d="M48 78 Q90 48 150 78 V92 H48 Z" fill={LOOK[who].top} {...ink} />
          {label(66, 42, 15, "z")}
          {label(80, 31, 20, "z")}
          {label(98, 20, 25, "Z")}
        </>
      );
    case "wake":
      return (
        <>
          {wall("#F9E7B7")}
          <rect x="106" y="10" width="42" height="40" fill={SKY} {...ink} />
          <circle cx="127" cy="42" r="10" fill={RED} />
          <path d="M106 50 H148" {...ink} strokeWidth="4" />
          <Person who={who} x={58} y={126} scale={1.15} arm="wave" />
          <path d="M8 50 V114 M152 84 V114" {...ink} strokeWidth="6" />
          <rect x="8" y="84" width="144" height="20" rx="4" fill={CREAM} {...ink} />
          <path d="M30 84 Q84 66 150 84 V98 H30 Z" fill={BLUE} {...ink} />
          <g transform="translate(24 22)">
            <circle cx="0" cy="0" r="12" fill={CREAM} {...ink} />
            <path d="M0 0 V-7 M0 0 h5 M-9 -11 l-4 -4 M9 -11 l4 -4" {...ink} />
          </g>
        </>
      );
    case "at":
      return (
        <>
          {wall(SKY)}
          {ground("#C9D3B4")}
          {PLACE[b]}
          <Person who={who} x={34} y={112} scale={1.02} />
        </>
      );
    case "ride": {
      const seat: Record<string, [number, number]> = { train: [47, 52], bus: [57, 50], taxi: [98, 51], car: [98, 51], plane: [82, 58] };
      const [x, y] = seat[b]!;
      return (
        <>
          {wall(SKY)}
          {b === "plane" ? <path d="M6 30 q0 -9 10 -9 q4 -8 13 -4 q10 0 8 13 Z M112 104 q0 -8 9 -8 q4 -7 12 -3 q9 0 7 11 Z" fill={CREAM} {...ink} strokeWidth="1.8" /> : ground("#C9C0AC")}
          {at(b === "plane" ? 14 : 12, b === "plane" ? -6 : -4, 2.8, THING[b])}
          <RiderFace who={who} x={x} y={y} />
          {b === "car" ? <path d="M108 56 l6 6" {...ink} strokeWidth="4" /> : null}
        </>
      );
    }
    case "adj":
      return adj[a];
    case "sky":
      return sky[a];
    case "wear":
      return (
        <>
          {wall("#DDE5DF")}
          {at(28, 7, 2.2, WEAR[a]!(TINT[b]!))}
        </>
      );
    case "body":
      return body(a);
    case "face":
      return face(a);
    case "on":
      return position(a, b, c);
    default:
      return null;
  }
}

/** The person on board, enlarged in a round window so they can be told apart. */
function RiderFace({ who, x, y }: { who: Who; x: number; y: number }) {
  return (
    <g>
      <clipPath id={`rider-${x}-${y}`}>
        <circle cx={x} cy={y} r="15" />
      </clipPath>
      <circle cx={x} cy={y} r="15" fill={CREAM} {...ink} />
      <g clipPath={`url(#rider-${x}-${y})`}>
        <Person who={who} x={x} y={y + 47 * LOOK[who].size * 0.86} scale={0.8} />
      </g>
      <circle cx={x} cy={y} r="15" fill="none" {...ink} />
    </g>
  );
}

const WHO: Record<string, string> = { he: "a man", she: "a woman", dad: "a father", mum: "a mother", boy: "a boy", girl: "a girl", ge: "an older boy", jie: "an older girl" };
const DOING: Record<string, string> = { drink: "drinking", eat: "eating", watch: "watching", read: "reading", listen: "listening to", call: "talking on", cook: "cooking with", buy: "shopping with" };
const NAME: Record<string, string> = { melon: "watermelon", pc: "a computer", mobile: "a mobile phone", phone: "a phone", tv: "TV", pan: "a pan", bag: "a bag", book: "a book" };

/** What the picture shows, in English, for a screen reader. It describes and does not say which is right. */
export function describe(key: string): string {
  if (key.includes("|")) return key.split("|").map(describe).join("; ");
  const [kind, a = "", b = "", c = ""] = key.split(":");
  const name = (id: string) => NAME[id] ?? id;
  switch (kind) {
    case "cal": return `a calendar page: ${WEEK[Number(a)]}`;
    case "date": return `a calendar page: ${MONTHS[Number(a)]} ${b}`;
    case "strip": return Number(a) === 0 ? "today marked on a row of days" : `${Math.abs(Number(a))} day${Math.abs(Number(a)) > 1 ? "s" : ""} ${Number(a) > 0 ? "after" : "before"} today`;
    case "clock": return `a clock showing ${a}:${b.padStart(2, "0")}`;
    case "price": return `a price tag: ${a} yuan`;
    case "count": return `${b} × ${name(a)}`;
    case "greet": return { hello: "two people meeting", thanks: "someone getting a present", sorry: "someone who spilled a drink", bye: "someone waving at a train" }[a] ?? a;
    case "kin": return `me and ${WHO[a]}`;
    case "do": return `${WHO[a]} ${DOING[b] ?? b} ${name(c)}`;
    case "film": return "people at a cinema";
    case "sleep": return `${WHO[a]} asleep in bed`;
    case "wake": return `${WHO[a]} getting out of bed`;
    case "at": return `${WHO[a]} at a ${b === "home" ? "house" : b === "station" ? "railway station" : b}`;
    case "ride": return b === "car" ? `${WHO[a]} driving a car` : `${WHO[a]} in a ${b}`;
    case "adj": return { dear: "a phone for 9999 yuan", cheap: "a phone for 1 yuan", fast: "a car speeding", slow: "a car behind a snail", tall: "a tall man next to a child", busy: "a man behind piles of paper", happy: "a woman smiling" }[a] ?? a;
    case "sky": return { hot: "a sweating man, 38 degrees", cold: "a man in the snow, minus 9 degrees", fine: "a sunny park, 22 degrees" }[a] ?? a;
    case "wear": return `${b} ${a}`;
    case "body": return `a picture of ${a === "eyes" ? "eyes" : a === "hair" ? "hair" : `${a === "ear" ? "an" : "a"} ${a}`}`;
    case "face": return `a man with ${a === "nose" || a === "mouth" ? `a big ${a}` : `big ${a}`}`;
    case "on": return `${name(a)} ${b === "top" ? "on" : "under"} a ${c}`;
    default: return "a picture";
  }
}

export function Picture({ of }: { of: string }) {
  const halves = of.split("|");
  if (halves.length === 2) {
    return (
      <span className="hsk-pair">
        <Picture of={halves[0]!} />
        <Picture of={halves[1]!} />
      </span>
    );
  }
  return (
    <svg className="hsk-pic" viewBox="0 0 160 120" aria-hidden="true">
      {draw(of)}
    </svg>
  );
}
