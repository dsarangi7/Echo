import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import type { RegionId } from "../puzzles/trail";

/**
 * Roadside scenery for the puzzle trail, 170 × 150 each. Drawn for Echo in the same ink and
 * flat color as the role-play stages. One moving part each, still under reduced motion.
 */
const INK = "#2A2520";
const RED = "#C8372D";
const JADE = "#3F8A68";
const LEAF = "#7FB08A";
const GOLD = "#E2B24A";
const PAPER = "#FBF3E2";
const WOOD = "#9A5B39";
const STONE = "#CFC6B4";
const TILE = "#5B6E8C";
const WATER = "#8FC1CC";
const line = { stroke: INK, strokeWidth: 2.8, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const thin = { ...line, strokeWidth: 2 } as const;

type Move = (animate: Record<string, number[]>, seconds: number, delay?: number) => object;
type Scene = (move: Move) => ReactNode;

const roof = (x: number, y: number, w: number, fill = TILE) => <path d={`M${x - w / 2 - 9} ${y + 3} Q${x - w / 2 + 6} ${y} ${x - w / 4} ${y - 17} H${x + w / 4} Q${x + w / 2 - 6} ${y} ${x + w / 2 + 9} ${y + 3} Q${x} ${y - 6} ${x - w / 2 - 9} ${y + 3} Z`} fill={fill} {...line} />;
const bush = (x: number, y: number, r: number, fill = LEAF) => <path d={`M${x - r} ${y} Q${x - r * 1.15} ${y - r * 0.9} ${x - r * 0.4} ${y - r * 0.95} Q${x} ${y - r * 1.5} ${x + r * 0.45} ${y - r * 0.95} Q${x + r * 1.15} ${y - r * 0.85} ${x + r} ${y} Z`} fill={fill} {...thin} />;
const lantern = (x: number, y: number, s = 1) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -15 V-9" {...thin} />
    <ellipse rx="10" ry="9" fill={RED} {...thin} />
    <path d="M-5 -9 H5 M-5 9 H5 M0 9 V17" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" />
  </g>
);

const SCENES: Record<RegionId, readonly Scene[]> = {
  tea: [
    (move) => (
      <>
        {[0, 1, 2, 3].map((r) => (
          <g key={r}>
            <path d={`M${8 + r * 8} ${132 - r * 21} Q85 ${108 - r * 21} ${162 - r * 8} ${132 - r * 21} L${162 - r * 8} ${142 - r * 21} Q85 ${120 - r * 21} ${8 + r * 8} ${142 - r * 21} Z`} fill={r % 2 ? LEAF : JADE} {...thin} />
          </g>
        ))}
        <rect x="66" y="30" width="38" height="26" fill={PAPER} {...line} />
        <path d="M80 56 V40 H90 V56" fill={WOOD} {...thin} />
        {roof(85, 30, 48)}
        <motion.path d="M108 20 q-5 -7 0 -13 t0 -12" fill="none" {...thin} opacity="0.5" {...move({ opacity: [0.15, 0.6, 0.15], y: [3, -4, 3] }, 2.8)} />
      </>
    ),
    (move) => (
      <>
        <path d="M38 78 H132 Q128 128 85 128 Q42 128 38 78 Z" fill={JADE} {...line} />
        <path d="M132 90 Q158 88 160 66" fill="none" {...line} strokeWidth="7" />
        <path d="M38 88 Q14 88 22 112" fill="none" {...line} strokeWidth="5" />
        <path d="M52 78 Q85 56 118 78 Z" fill={JADE} {...line} />
        <circle cx="85" cy="62" r="6" fill={GOLD} {...thin} />
        <text x="85" y="113" textAnchor="middle" fontSize="28" fontWeight="700" fill="#F6E4BC" fontFamily="'Echo Serif SC', serif">
          茶
        </text>
        {[0, 1].map((i) => (
          <motion.path key={i} d={`M${76 + i * 18} 46 q-7 -9 0 -17 t0 -16`} fill="none" {...thin} {...move({ opacity: [0.1, 0.6, 0.1], y: [4, -5, 4] }, 2.6, i * 0.5)} />
        ))}
        <path d="M10 136 H46 Q43 150 28 150 Q13 150 10 136 Z" fill={PAPER} {...thin} />
      </>
    ),
    () => (
      <>
        {bush(36, 134, 25, JADE)}
        {bush(92, 138, 29)}
        {bush(140, 130, 21, JADE)}
        {bush(62, 104, 20)}
        {bush(116, 100, 19, JADE)}
        <path d="M66 62 H100 L95 90 H71 Z" fill={GOLD} {...line} />
        <path d="M68 70 H98 M70 80 H96 M78 62 V90 M89 62 V90" {...thin} strokeWidth="1.4" />
        <path d="M68 62 Q83 34 98 62" fill="none" {...line} />
        <path d="M72 60 q6 -10 12 0 q6 -12 12 0" fill={LEAF} {...thin} />
      </>
    ),
  ],
  bamboo: [
    (move) => (
      <>
        {[[34, 10], [58, 0], [112, 4], [138, 16]].map(([x, top], i) => (
          <motion.g key={x} style={{ transformOrigin: `${x}px 146px` }} {...move({ rotate: [-1.4, 1.4, -1.4] }, 3.6 + i * 0.3, i * 0.2)}>
            <path d={`M${x} 146 V${top}`} stroke={INK} strokeWidth="12" strokeLinecap="round" />
            <path d={`M${x} 146 V${top}`} stroke={i % 2 ? LEAF : JADE} strokeWidth="7.5" strokeLinecap="round" />
            {[34, 68, 102].map((y) => (
              <path key={y} d={`M${x! - 6} ${y + (i % 2) * 9} H${x! + 6}`} {...thin} />
            ))}
            <path d={`M${x} ${top! + 26} q18 -14 29 -3 q-15 9 -29 3 M${x} ${top! + 58} q-17 -14 -28 -4 q14 10 28 4`} fill={LEAF} {...thin} />
          </motion.g>
        ))}
        <circle cx="85" cy="118" r="25" fill="#FFFFFF" {...line} />
        <circle cx="66" cy="98" r="8.5" fill={INK} />
        <circle cx="104" cy="98" r="8.5" fill={INK} />
        <ellipse cx="75" cy="116" rx="7" ry="8.5" fill={INK} transform="rotate(18 75 116)" />
        <ellipse cx="95" cy="116" rx="7" ry="8.5" fill={INK} transform="rotate(-18 95 116)" />
        <circle cx="77" cy="115" r="2.3" fill="#fff" />
        <circle cx="93" cy="115" r="2.3" fill="#fff" />
        <path d="M82 125 H88 L85 128.5 Z M80 131 q5 4 10 0" fill={INK} {...thin} strokeWidth="1.6" />
      </>
    ),
    (move) => (
      <>
        <path d="M26 138 H144 L134 148 H36 Z" fill={STONE} {...line} />
        {[42, 72, 98, 128].map((x) => (
          <path key={x} d={`M${x} 138 V74`} {...line} stroke={RED} strokeWidth="6.5" />
        ))}
        <path d="M46 116 H124" {...line} />
        {roof(85, 74, 108)}
        <path d="M68 56 H102 L96 44 H74 Z" fill={TILE} {...line} />
        <path d="M85 44 V32" {...line} />
        <circle cx="85" cy="30" r="5" fill={GOLD} {...thin} />
        <motion.g style={{ transformOrigin: "85px 78px" }} {...move({ rotate: [-6, 6, -6] }, 2.8)}>
          {lantern(85, 95)}
        </motion.g>
      </>
    ),
    () => (
      <>
        <path d="M30 146 Q32 104 54 92 Q66 62 92 74 Q126 68 134 104 Q148 122 142 146 Z" fill={STONE} {...line} />
        <path d="M58 98 Q70 108 66 126 M100 82 Q110 98 104 112" fill="none" {...thin} opacity="0.6" />
        {[[22, 146, 22], [38, 146, 30], [146, 146, 26]].map(([x, y, h]) => (
          <path key={x} d={`M${x! - 6} ${y} Q${x! - 5} ${y! - h!} ${x} ${y! - h! - 6} Q${x! + 5} ${y! - h!} ${x! + 6} ${y} Z`} fill={GOLD} {...thin} />
        ))}
        <text x="86" y="126" textAnchor="middle" fontSize="30" fontWeight="700" fill={RED} fontFamily="'Echo Serif SC', serif">
          竹
        </text>
      </>
    ),
  ],
  water: [
    (move) => (
      <>
        <ellipse cx="85" cy="130" rx="85" ry="21" fill={WATER} />
        <path d="M6 118 Q85 26 164 118 H132 Q85 66 38 118 Z" fill={STONE} {...line} />
        <path d="M24 100 Q85 24 146 100" fill="none" {...thin} />
        {[48, 66, 85, 104, 122].map((x, i) => (
          <path key={x} d={`M${x} ${[74, 62, 58, 62, 74][i]} v-13`} {...line} />
        ))}
        <path d="M46 62 Q85 30 124 62" fill="none" {...line} />
        <motion.path d="M14 134 q8 -5 16 0 t16 0 M104 140 q8 -5 16 0 t16 0" fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" {...move({ x: [-5, 5, -5] }, 3.4)} />
      </>
    ),
    (move) => (
      <>
        <ellipse cx="85" cy="128" rx="85" ry="23" fill={WATER} />
        <motion.g {...move({ y: [0, 3, 0], rotate: [-1, 1, -1] }, 3)} style={{ transformOrigin: "85px 116px" }}>
          <path d="M16 106 Q30 130 58 130 H116 Q144 130 156 104 Q138 114 116 114 H56 Q34 114 16 106 Z" fill={WOOD} {...line} />
          <path d="M52 114 V90 Q82 70 112 90 V114 Z" fill={PAPER} {...line} />
          <path d="M46 92 Q82 60 118 92 Q82 82 46 92 Z" fill={INK} {...thin} />
          {lantern(130, 92, 0.8)}
        </motion.g>
        <path d="M20 142 q8 -5 16 0 t16 0 M96 144 q8 -5 16 0 t16 0" fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
      </>
    ),
    () => (
      <>
        <ellipse cx="85" cy="132" rx="85" ry="19" fill={WATER} />
        <rect x="18" y="62" width="60" height="64" fill={PAPER} {...line} />
        <rect x="86" y="78" width="64" height="48" fill={PAPER} {...line} />
        <path d="M10 64 L22 42 H74 L86 64 Z" fill={INK} {...line} />
        <path d="M78 80 L90 60 H146 L158 80 Z" fill={INK} {...line} />
        <path d="M34 126 V94 H54 V126 M102 96 H116 V110 H102 Z M126 96 H140 V110 H126 Z" fill={WOOD} {...thin} />
        {lantern(66, 86, 0.8)}
        <path d="M26 138 q8 -5 16 0 t16 0 M104 140 q8 -5 16 0 t16 0" fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
      </>
    ),
  ],
  wall: [
    (move) => (
      <>
        <path d="M0 148 Q40 92 84 104 Q128 74 170 96 V150 H0 Z" fill="#B9B07C" {...thin} />
        <path d="M54 118 V48 H116 V118 Z" fill={STONE} {...line} />
        <path d="M48 50 V34 H60 V42 H72 V34 H84 V42 H96 V34 H110 V42 H122 V50 Z" fill={STONE} {...line} />
        <path d="M66 66 q6 -8 12 0 V78 H66 Z M92 66 q6 -8 12 0 V78 H92 Z" fill={INK} />
        <path d="M54 92 H116 M74 92 V118 M96 92 V118 M64 80 V92 M86 80 V92 M106 80 V92" {...thin} opacity="0.45" />
        <path d="M0 126 L54 100 V118 L0 146 Z M116 100 L170 84 V104 L116 118 Z" fill={STONE} {...line} />
        <path d="M85 34 V4" {...line} />
        <motion.path d="M85 5 Q100 0 112 8 Q100 12 85 19 Z" fill={RED} {...thin} style={{ transformOrigin: "85px 12px" }} {...move({ scaleX: [1, 0.82, 1], skewY: [0, 6, 0] }, 1.8)} />
      </>
    ),
    () => (
      <>
        <path d="M0 148 Q52 116 96 128 Q138 112 170 128 V150 H0 Z" fill="#D9BE7E" {...thin} />
        <path d="M40 132 V96 Q34 74 50 74 Q56 52 70 72 Q80 50 96 72 Q116 74 114 98 V132 M58 132 V104 M98 132 V104" fill="none" {...line} strokeWidth="9" stroke={INK} />
        <path d="M44 100 Q36 76 50 76 Q58 54 70 74 Q82 52 96 76 Q112 78 110 100 Q78 112 44 100 Z" fill={GOLD} {...line} />
        <path d="M108 86 Q132 92 130 60 Q142 48 154 58 L150 66 Q140 66 140 72 Q144 104 108 100 Z" fill={GOLD} {...line} />
        <circle cx="140" cy="58" r="2.4" fill={INK} />
        <path d="M62 70 H92 L96 90 H58 Z" fill={RED} {...thin} />
        <path d="M62 80 H94" stroke={GOLD} strokeWidth="3" />
      </>
    ),
    () => (
      <>
        <path d="M34 148 V54 H136 V148" fill="none" {...line} strokeWidth="9" stroke={RED} />
        <path d="M34 148 V54 M136 148 V54" {...thin} />
        <rect x="26" y="62" width="118" height="30" fill={TILE} {...line} />
        <text x="85" y="85" textAnchor="middle" fontSize="22" fontWeight="700" fill="#F6E4BC" fontFamily="'Echo Serif SC', serif">
          好汉
        </text>
        {roof(85, 52, 126)}
        <path d="M58 34 H112 L104 24 H66 Z" fill={TILE} {...line} />
      </>
    ),
  ],
  snow: [
    (move) => (
      <>
        <path d="M0 146 L52 44 L82 96 L112 26 L170 146 Z" fill="#93A7BF" {...line} />
        <path d="M52 44 L36 76 L48 70 L56 80 L66 68 Z M112 26 L92 72 L104 66 L114 80 L124 66 L136 74 Z" fill="#FFFFFF" {...thin} />
        {[[24, 30], [76, 18], [146, 40], [90, 60]].map(([x, y], i) => (
          <motion.circle key={x} cx={x} cy={y} r="2.8" fill="#FFFFFF" stroke={TILE} strokeWidth="1" {...move({ y: [0, 26], opacity: [0, 1, 0] }, 3, i * 0.6)} />
        ))}
      </>
    ),
    (move) => (
      <>
        <path d="M16 146 Q85 130 154 146 Z" fill="#FFFFFF" {...thin} />
        {[0, 1, 2].map((r) => (
          <g key={r}>
            <rect x={56 + r * 7} y={108 - r * 32} width={58 - r * 14} height="26" fill={PAPER} {...line} />
            {roof(85, 108 - r * 32, 74 - r * 14)}
          </g>
        ))}
        <path d="M78 142 V120 q7 -9 14 0 V142" fill={WOOD} {...thin} />
        <path d="M85 26 V10" {...line} />
        <motion.circle cx="85" cy="8" r="5" fill={GOLD} {...thin} {...move({ opacity: [0.6, 1, 0.6] }, 2)} />
      </>
    ),
    () => (
      <>
        <path d="M10 148 Q85 126 160 148 Z" fill="#FFFFFF" {...thin} />
        {[[50, 1], [104, 1.25], [138, 0.8]].map(([x, s]) => (
          <g key={x} transform={`translate(${x} 142) scale(${s})`}>
            <path d="M0 0 V-14" {...line} strokeWidth="6" />
            <path d="M-23 -12 L0 -46 L23 -12 Z M-18 -32 L0 -62 L18 -32 Z M-12 -52 L0 -76 L12 -52 Z" fill={JADE} {...line} />
            <path d="M-8 -34 L0 -46 L8 -34 M-7 -52 L0 -62 L7 -52 M-6 -65 L0 -76 L6 -65" fill="#FFFFFF" {...thin} strokeWidth="1.4" />
          </g>
        ))}
      </>
    ),
  ],
};

/** The nth piece of scenery of a region. */
export function TrailProp({ region, n }: { region: RegionId; n: number }) {
  const calm = Boolean(useReducedMotion());
  const move: Move = (animate, seconds, delay = 0) => (calm ? {} : { initial: false, animate, transition: { duration: seconds, delay, repeat: Infinity, ease: "easeInOut" } });
  const scenes = SCENES[region];
  return (
    <svg className="trail-prop" viewBox="0 0 170 152" aria-hidden="true">
      {scenes[n % scenes.length]!(move)}
    </svg>
  );
}
