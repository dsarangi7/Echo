import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import type { SceneArtId } from "../coach/content";

/**
 * Small ink-and-color stages for the role-plays and courses, 320 × 132.
 * One moving part each. Thumbnails (`still`) and reduced motion stand still.
 */
const INK = "#2A2520";
const RED = "#C8372D";
const JADE = "#3F8A68";
const GOLD = "#E2B24A";
const PAPER = "#FBF3E2";
const SKY = "#BFD9DD";
const SAND = "#E9D3A8";
const CLAY = "#D98A5F";
const NIGHT = "#5B6E8C";

const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;

type Move = (animate: Record<string, number[]>, seconds: number, delay?: number, linear?: boolean) => object;

const word = (x: number, y: number, size: number, text: string, fill = INK) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill={fill} fontFamily="'Echo Serif SC', serif">
    {text}
  </text>
);

const hills = (color: string) => <path d="M0 104 Q50 66 104 92 Q160 58 214 90 Q264 64 320 96 V132 H0 Z" fill={color} opacity="0.5" />;
const floor = (color: string) => <rect x="0" y="108" width="320" height="24" fill={color} />;
const steam = (x: number, y: number, move: Move) =>
  [0, 1].map((i) => (
    <motion.path key={i} d={`M${x + i * 13} ${y} q-6 -8 0 -15 t0 -14`} fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.45" {...move({ y: [4, -5, 4], opacity: [0.15, 0.55, 0.15] }, 2.6, i * 0.5)} />
  ));
/** People carry the class `who`. Watch hides them, because its own actors stand there. */
const head = (x: number, y: number, hair: string, r = 13) => (
  <g className="who">
    <circle cx={x} cy={y} r={r} fill="#F3CDA8" {...line} />
    <path d={`M${x - r} ${y - 2} Q${x} ${y - r * 1.9} ${x + r} ${y - 2} Q${x} ${y - r * 0.8} ${x - r} ${y - 2} Z`} fill={hair} />
    <path d={`M${x - 4} ${y + 6} q4 3.5 8 0`} fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
  </g>
);
const body = (x: number, y: number, color: string, w = 34) => <path className="who" d={`M${x - w / 2} ${y + 40} V${y + 14} Q${x} ${y - 6} ${x + w / 2} ${y + 14} V${y + 40} Z`} fill={color} {...line} />;

const ART: Record<SceneArtId, { sky: string; draw: (move: Move) => ReactNode }> = {
  rider: {
    sky: "#F6DDB0",
    draw: (move) => (
      <>
        {hills("#E8B878")}
        {floor("#8C8071")}
        <motion.path d="M-40 120 H360" stroke={PAPER} strokeWidth="3" strokeDasharray="22 18" {...move({ x: [0, -40] }, 0.6, 0, true)} />
        <motion.g {...move({ y: [0, -3, 0], rotate: [-0.8, 0.8, -0.8] }, 0.5)}>
          <rect x="98" y="40" width="42" height="36" rx="5" fill={GOLD} {...line} />
          {word(119, 65, 18, "餐", RED)}
          <path d="M112 100 Q116 78 146 80 H172 L186 60 H198" fill="none" {...line} strokeWidth="7" />
          <path d="M108 98 H178 L186 74" fill={JADE} {...line} />
          <path d="M146 80 L158 50 Q170 42 178 56 L172 80 Z" fill={RED} {...line} />
          <path d="M172 60 L192 66" {...line} strokeWidth="6" />
          <circle cx="170" cy="36" r="14" fill={JADE} {...line} />
          <path d="M170 34 H184 V44 H172 Z" fill="#F3CDA8" {...line} strokeWidth="2.4" />
        </motion.g>
        {[118, 186].map((x) => (
          <motion.g key={x} style={{ transformOrigin: `${x}px 106px` }} {...move({ rotate: [0, 360] }, 0.8, 0, true)}>
            <circle cx={x} cy="106" r="14" fill={INK} />
            <path d={`M${x - 9} 106 H${x + 9} M${x} 97 V115`} stroke={PAPER} strokeWidth="2.5" />
          </motion.g>
        ))}
        {[52, 66, 78].map((y, i) => (
          <motion.path key={y} d={`M${60 - i * 9} ${y} h26`} stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity="0.5" {...move({ x: [14, -22], opacity: [0, 0.7, 0] }, 0.8, i * 0.2)} />
        ))}
      </>
    ),
  },
  taxi: {
    sky: SKY,
    draw: (move) => (
      <>
        <g fill="#8FB3BC">
          <path d="M20 108 V52 H48 V108 M58 108 V34 H92 V108 M232 108 V44 H262 V108 M272 108 V62 H304 V108" />
          <path d="M150 108 V40 L156 14 L162 40 V108" />
          <circle cx="156" cy="46" r="10" />
          <circle cx="156" cy="80" r="14" />
        </g>
        {floor("#7E8580")}
        <motion.path d="M-40 122 H360" stroke={PAPER} strokeWidth="3" strokeDasharray="22 18" {...move({ x: [0, -40] }, 0.7, 0, true)} />
        <motion.g {...move({ y: [0, -2, 0] }, 0.45)}>
          <path d="M84 104 V84 Q86 76 104 74 L122 54 H176 L198 74 Q226 76 228 88 V104 Z" fill={GOLD} {...line} />
          <path d="M126 60 H146 V74 H112 Z M152 60 H173 L188 74 H152 Z" fill="#E7F3F2" {...line} strokeWidth="2.4" />
          <rect x="138" y="43" width="26" height="11" rx="3" fill={RED} {...line} strokeWidth="2.4" />
          {word(151, 52, 9, "出租", PAPER)}
          <circle cx="225" cy="86" r="4" fill={PAPER} />
        </motion.g>
        {[114, 200].map((x) => (
          <motion.g key={x} style={{ transformOrigin: `${x}px 105px` }} {...move({ rotate: [0, 360] }, 0.9, 0, true)}>
            <circle cx={x} cy="105" r="13" fill={INK} />
            <path d={`M${x - 8} 105 H${x + 8} M${x} 97 V113`} stroke={PAPER} strokeWidth="2.5" />
          </motion.g>
        ))}
      </>
    ),
  },
  tea: {
    sky: "#F3D9C2",
    draw: (move) => (
      <>
        <g opacity="0.55" stroke={CLAY} strokeWidth="3" fill="none">
          <rect x="24" y="14" width="74" height="60" />
          <path d="M24 34 H98 M24 54 H98 M48 14 V74 M74 14 V74" />
        </g>
        {[232, 282].map((x, i) => (
          <motion.g key={x} style={{ transformOrigin: `${x}px 0px` }} {...move({ rotate: [-4, 4, -4] }, 3 + i * 0.4)}>
            <path d={`M${x} 0 V16 M${x} 48 v12`} {...line} strokeWidth="2" />
            <ellipse cx={x} cy="32" rx="17" ry="16" fill={RED} {...line} strokeWidth="2.6" />
            {word(x, 38, 14, "茶", "#F6D58A")}
          </motion.g>
        ))}
        <path d="M0 96 H320 V132 H0 Z" fill="#9A5B39" />
        <path d="M0 96 H320" {...line} />
        <g>
          <path d="M108 96 Q100 62 136 58 Q172 62 164 96 Z" fill={JADE} {...line} />
          <path d="M164 74 Q184 70 188 58" fill="none" {...line} strokeWidth="6" />
          <path d="M108 72 Q90 72 98 88" fill="none" {...line} strokeWidth="4" />
          <path d="M122 58 Q136 48 150 58" fill={JADE} {...line} />
          <circle cx="136" cy="48" r="4" fill={GOLD} {...line} strokeWidth="2" />
        </g>
        {steam(182, 48, move)}
        <path d="M206 82 H236 Q234 98 221 98 Q208 98 206 82 Z" fill={PAPER} {...line} />
        <ellipse cx="221" cy="83" rx="13" ry="3" fill={GOLD} />
        <path d="M42 80 H88 V96 H42 Z M42 88 H88" fill={SAND} {...line} />
        {[52, 65, 78].map((x) => <path key={x} d={`M${x - 6} 80 Q${x} 68 ${x + 6} 80 Z`} fill={PAPER} {...line} strokeWidth="2.2" />)}
        {steam(60, 66, move)}
      </>
    ),
  },
  hospital: {
    sky: "#D8E8E2",
    draw: (move) => (
      <>
        <rect x="26" y="20" width="84" height="88" fill={PAPER} {...line} />
        <path d="M60 34 H76 V46 H88 V60 H76 V72 H60 V60 H48 V46 H60 Z" fill={RED} />
        <path d="M58 108 V84 H78 V108" fill={SKY} {...line} />
        {floor("#A9C4B8")}
        {body(160, 68, PAPER)}
        {head(160, 58, INK)}
        <path className="who" d="M154 78 V92 M166 78 V86 a5 5 0 1 0 1 0" fill="none" stroke={JADE} strokeWidth="2.6" />
        <rect x="206" y="42" width="90" height="46" rx="6" fill={INK} />
        <motion.path d="M212 66 H230 L236 54 L244 80 L251 60 L256 66 H290" fill="none" stroke="#7DE0AE" strokeWidth="3" strokeLinejoin="round" {...move({ pathLength: [0, 1], opacity: [1, 1, 0.2] }, 1.8, 0, true)} />
        <path d="M251 88 V108" {...line} />
      </>
    ),
  },
  home: {
    sky: "#F2E3BE",
    draw: (move) => (
      <>
        {hills("#C9D3A4")}
        {floor("#B79C72")}
        <path d="M56 58 L116 22 L176 58" fill={RED} {...line} />
        <rect x="66" y="56" width="100" height="52" fill={PAPER} {...line} />
        <path d="M104 108 V76 H128 V108" fill={CLAY} {...line} />
        <motion.rect x="76" y="68" width="18" height="18" fill={GOLD} {...line} strokeWidth="2.4" {...move({ opacity: [0.5, 1, 0.5] }, 2.6)} />
        <motion.rect x="138" y="68" width="18" height="18" fill={GOLD} {...line} strokeWidth="2.4" {...move({ opacity: [1, 0.5, 1] }, 2.6)} />
        <motion.g style={{ transformOrigin: "234px 34px" }} {...move({ rotate: [-14, 14, -14] }, 2)}>
          <circle cx="234" cy="40" r="13" fill="none" stroke={GOLD} strokeWidth="6" />
          <path d="M234 53 V92 M234 78 H248 M234 90 H244" fill="none" stroke={GOLD} strokeWidth="6" strokeLinecap="round" />
        </motion.g>
      </>
    ),
  },
  bank: {
    sky: "#D9E3EA",
    draw: (move) => (
      <>
        {floor("#93A0A4")}
        <path d="M30 48 L92 18 L154 48 Z" fill={JADE} {...line} />
        <path d="M38 50 H146 M34 108 H150" {...line} strokeWidth="6" />
        {[50, 78, 106, 134].map((x) => <rect key={x} x={x - 5} y="54" width="10" height="50" fill={PAPER} {...line} strokeWidth="2.4" />)}
        {word(92, 43, 15, "银", PAPER)}
        <motion.g {...move({ y: [0, -7, 0], rotate: [-4, -1, -4] }, 2.6)} style={{ transformOrigin: "228px 70px" }}>
          <rect x="182" y="46" width="92" height="56" rx="8" fill={RED} {...line} />
          <rect x="194" y="62" width="17" height="13" rx="3" fill={GOLD} {...line} strokeWidth="2" />
          <path d="M194 88 H232 M240 88 H262" stroke={PAPER} strokeWidth="4" strokeLinecap="round" />
        </motion.g>
      </>
    ),
  },
  train: {
    sky: "#CFE0E6",
    draw: (move) => (
      <>
        {hills("#9FBFA9")}
        <rect x="0" y="100" width="320" height="32" fill="#83796B" />
        <motion.path d="M-40 118 H360" stroke={INK} strokeWidth="6" strokeDasharray="8 12" {...move({ x: [0, -20] }, 0.3, 0, true)} />
        <path d="M0 108 H320" stroke={PAPER} strokeWidth="3" />
        <motion.g {...move({ x: [3, -3, 3] }, 1.6)}>
          <path d="M-10 58 H198 Q250 60 286 92 Q290 104 270 104 H-10 Z" fill={PAPER} {...line} />
          <path d="M-10 84 H278" stroke={RED} strokeWidth="6" />
          {[14, 50, 86, 122, 158].map((x) => <rect key={x} x={x} y="66" width="24" height="11" rx="3" fill={NIGHT} {...line} strokeWidth="2" />)}
          <path d="M208 66 Q238 68 254 80 H212 Z" fill={NIGHT} {...line} strokeWidth="2" />
        </motion.g>
        {[34, 44].map((y, i) => (
          <motion.path key={y} d={`M200 ${y} h70`} stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.4" {...move({ x: [60, -200], opacity: [0, 0.6, 0] }, 1.1, i * 0.45, true)} />
        ))}
      </>
    ),
  },
  parcel: {
    sky: "#EBDCC3",
    draw: (move) => (
      <>
        {floor("#A58D6C")}
        <rect x="24" y="16" width="120" height="92" fill={NIGHT} {...line} />
        {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={31 + c * 37} y={23 + r * 27} width="32" height="22" rx="2" fill={(r + c) % 3 === 0 ? GOLD : PAPER} stroke={INK} strokeWidth="2" />))}
        <motion.g {...move({ y: [0, -12, 0] }, 1.7)}>
          <path d="M184 56 H258 V104 H184 Z" fill="#C99355" {...line} />
          <path d="M214 56 V104 H228 V56" fill={GOLD} {...line} strokeWidth="2" />
          <path d="M184 56 L196 44 H270 L258 56 M270 44 V92 L258 104" fill="#B57F43" {...line} />
        </motion.g>
        <motion.ellipse cx="222" cy="112" rx="42" ry="4" fill={INK} opacity="0.25" {...move({ scaleX: [1, 0.8, 1] }, 1.7)} style={{ transformOrigin: "222px 112px" }} />
      </>
    ),
  },
  office: {
    sky: "#E6E3D3",
    draw: (move) => (
      <>
        <rect x="26" y="14" width="86" height="58" fill={SKY} {...line} />
        <path d="M69 14 V72 M26 43 H112" {...line} strokeWidth="2.4" />
        <circle cx="94" cy="28" r="7" fill={GOLD} />
        <circle cx="286" cy="30" r="17" fill={PAPER} {...line} />
        <motion.path d="M286 30 V19" {...line} strokeWidth="2.6" style={{ transformOrigin: "286px 30px" }} {...move({ rotate: [0, 360] }, 8, 0, true)} />
        <path d="M286 30 H294" {...line} strokeWidth="2.6" />
        <rect x="0" y="100" width="320" height="32" fill={CLAY} />
        <path d="M0 100 H320" {...line} />
        <rect x="138" y="50" width="78" height="44" rx="4" fill={INK} />
        <path d="M148 62 H188 M148 72 H202 M148 82 H176" stroke="#7DE0AE" strokeWidth="3" strokeLinecap="round" />
        <path d="M168 94 H186 V100 H168 Z" fill={INK} />
        <path d="M240 78 H264 V98 H240 Z M264 82 q11 5 0 11" fill={PAPER} {...line} />
        {steam(246, 72, move)}
      </>
    ),
  },
  truck: {
    sky: "#DDE3D0",
    draw: (move) => (
      <>
        <path d="M0 108 V44 L32 28 V44 L64 28 V44 L96 28 V108 Z" fill="#A9B79A" />
        {floor("#7E7A6C")}
        <motion.path d="M-40 122 H360" stroke={PAPER} strokeWidth="3" strokeDasharray="22 18" {...move({ x: [0, -40] }, 0.6, 0, true)} />
        <motion.g {...move({ y: [0, -2, 0] }, 0.4)}>
          <rect x="82" y="36" width="116" height="66" rx="3" fill={PAPER} {...line} />
          {word(140, 78, 30, "货", RED)}
          <path d="M198 54 H232 L250 76 V102 H198 Z" fill={JADE} {...line} />
          <path d="M208 62 H228 L239 78 H208 Z" fill="#E7F3F2" {...line} strokeWidth="2.4" />
        </motion.g>
        {[112, 170, 226].map((x) => (
          <motion.g key={x} style={{ transformOrigin: `${x}px 106px` }} {...move({ rotate: [0, 360] }, 0.9, 0, true)}>
            <circle cx={x} cy="106" r="12" fill={INK} />
            <path d={`M${x - 7} 106 H${x + 7} M${x} 99 V113`} stroke={PAPER} strokeWidth="2.4" />
          </motion.g>
        ))}
      </>
    ),
  },
  inspect: {
    sky: "#E4E0D6",
    draw: (move) => (
      <>
        <rect x="0" y="96" width="320" height="36" fill="#6D7468" />
        <motion.path d="M-40 102 H360" stroke={PAPER} strokeWidth="3" strokeDasharray="12 14" {...move({ x: [0, 26] }, 1.2, 0, true)} />
        {[52, 124, 196, 268].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy="76" r="20" fill={i === 2 ? CLAY : "#B9C4C6"} {...line} />
            <circle cx={x} cy="76" r="8" fill="#6D7468" {...line} strokeWidth="2.4" />
          </g>
        ))}
        <path d="M188 62 L206 72 M198 60 L210 66" stroke={RED} strokeWidth="2.6" strokeLinecap="round" />
        <motion.g {...move({ x: [-74, 0, 0, -74] }, 4.2)}>
          <circle cx="196" cy="60" r="32" fill="#FFFFFF" fillOpacity="0.32" stroke={INK} strokeWidth="5" />
          <path d="M219 83 L242 108" stroke={INK} strokeWidth="10" strokeLinecap="round" />
        </motion.g>
      </>
    ),
  },
  interview: {
    sky: "#E8DECB",
    draw: (move) => (
      <>
        <rect x="126" y="16" width="68" height="46" fill={SKY} {...line} />
        <path d="M130 58 L150 36 L166 50 L176 42 L190 58 Z" fill={JADE} />
        {body(78, 66, NIGHT, 40)}
        {head(78, 54, "#4A3226")}
        {body(242, 66, RED, 40)}
        {head(242, 54, INK)}
        <rect x="0" y="98" width="320" height="34" fill="#A9714A" />
        <path d="M0 98 H320" {...line} />
        <path d="M146 94 H176 L182 104 H140 Z" fill={PAPER} {...line} strokeWidth="2.4" />
        <motion.g {...move({ scale: [0.9, 1.06, 0.9] }, 2)} style={{ transformOrigin: "110px 34px" }}>
          <path d="M98 22 H126 Q132 22 132 28 V38 Q132 44 126 44 H112 L102 52 L104 44 H98 Q94 44 94 38 V28 Q94 22 98 22 Z" fill={PAPER} {...line} strokeWidth="2.4" />
          {word(113, 39, 15, "？", RED)}
        </motion.g>
      </>
    ),
  },
  hotel: {
    sky: "#48587A",
    draw: (move) => (
      <>
        {[[40, 22], [92, 14], [262, 20], [298, 46], [22, 54]].map(([x, y], i) => (
          <motion.circle key={x} cx={x} cy={y} r="2.4" fill="#F4D98C" {...move({ opacity: [0.2, 1, 0.2] }, 2.2, i * 0.3)} />
        ))}
        <circle cx="282" cy="28" r="0" />
        <rect x="112" y="16" width="96" height="92" fill={CLAY} {...line} />
        {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <motion.rect key={`${r}${c}`} x={122 + c * 28} y={38 + r * 19} width="18" height="12" fill="#F4D98C" stroke={INK} strokeWidth="2" {...move({ opacity: [1, (r + c) % 2 ? 0.35 : 1, 1] }, 3.4, (r * 3 + c) * 0.3)} />))}
        <rect x="128" y="20" width="64" height="13" rx="3" fill={RED} {...line} strokeWidth="2.2" />
        {word(160, 31, 11, "酒店", PAPER)}
        {floor("#333D55")}
        <motion.g {...move({ x: [0, 12, 0] }, 3)}>
          <rect x="230" y="72" width="34" height="38" rx="5" fill={JADE} {...line} />
          <path d="M240 72 V58 H254 V72 M238 82 V100 M256 82 V100" fill="none" {...line} strokeWidth="2.6" />
        </motion.g>
      </>
    ),
  },
  call: {
    sky: "#DCE6DF",
    draw: (move) => (
      <>
        <rect x="70" y="14" width="180" height="94" rx="9" fill={INK} />
        {[[76, 20, "#F1D3A8", NIGHT, "#4A3226"], [163, 20, "#CBE0D2", RED, INK], [76, 63, "#D7D2EA", JADE, "#7A4B2A"], [163, 63, "#F3E3AE", CLAY, INK]].map(([x, y, bg, shirt, hair], i) => {
          const cx = Number(x) + 40;
          const cy = Number(y) + 18;
          return (
            <g key={i}>
              <rect x={x} y={y} width="81" height="39" rx="4" fill={String(bg)} />
              <path d={`M${cx - 15} ${cy + 21} Q${cx} ${cy + 3} ${cx + 15} ${cy + 21} Z`} fill={String(shirt)} />
              <circle cx={cx} cy={cy} r="8" fill="#F3CDA8" stroke={INK} strokeWidth="2" />
              <path d={`M${cx - 8} ${cy - 1} Q${cx} ${cy - 15} ${cx + 8} ${cy - 1} Q${cx} ${cy - 6} ${cx - 8} ${cy - 1}`} fill={String(hair)} />
            </g>
          );
        })}
        <motion.rect x="76" y="20" width="81" height="39" rx="4" fill="none" stroke="#7DE0AE" strokeWidth="4" {...move({ x: [0, 0, 87, 87, 0], y: [0, 0, 0, 43, 0] }, 6)} />
        <path d="M48 108 H272 L286 120 H34 Z" fill="#9BA7A2" {...line} />
      </>
    ),
  },
  present: {
    sky: "#EADFC6",
    draw: (move) => (
      <>
        <rect x="104" y="14" width="176" height="82" fill={PAPER} {...line} />
        <path d="M122 82 H264" {...line} strokeWidth="2.4" />
        {[[134, 20], [162, 32], [190, 27], [218, 46]].map(([x, h], i) => (
          <motion.rect key={x} x={x} y={82 - Number(h)} width="17" height={h} fill={i === 3 ? RED : JADE} stroke={INK} strokeWidth="2" style={{ transformOrigin: `${x}px 82px` }} {...move({ scaleY: [0.2, 1, 1, 0.2] }, 4, i * 0.18)} />
        ))}
        {floor(CLAY)}
        {body(62, 66, NIGHT, 38)}
        {head(62, 54, "#4A3226")}
        <motion.path className="who" d="M80 84 L122 56" {...line} strokeWidth="5" style={{ transformOrigin: "80px 84px" }} {...move({ rotate: [0, -8, 4, 0] }, 3.2)} />
      </>
    ),
  },
  deal: {
    sky: "#E9D9C0",
    draw: (move) => (
      <>
        {word(56, 62, 46, "合", "#D9BE94")}
        {word(264, 62, 46, "同", "#D9BE94")}
        <motion.g {...move({ y: [0, -7, 0, -7, 0] }, 2.4)}>
          <path d="M40 104 L112 74 L136 86 L176 78 Q188 84 178 92 L142 106 L112 100 L52 128 Z" fill="#F3CDA8" {...line} />
          <path d="M280 104 L208 70 L180 74 L150 84 Q146 94 160 92 L184 88 L206 100 L268 128 Z" fill="#E3B58B" {...line} />
          <path d="M18 100 L52 90 L62 122 L30 132 Z" fill={NIGHT} {...line} />
          <path d="M302 100 L268 90 L258 122 L290 132 Z" fill={RED} {...line} />
        </motion.g>
        {[[132, 44], [160, 32], [188, 44]].map(([x, y], i) => (
          <motion.path key={x} d={`M${x} ${y} l${(i - 1) * 6} -14`} stroke={GOLD} strokeWidth="5" strokeLinecap="round" {...move({ opacity: [0, 1, 0], scale: [0.6, 1.1, 0.6] }, 1.2, i * 0.1)} />
        ))}
      </>
    ),
  },
  friend: {
    sky: "#DCE6C8",
    draw: (move) => (
      <>
        {hills("#A9C38C")}
        <circle cx="270" cy="30" r="16" fill={GOLD} opacity="0.9" />
        {floor("#8FAE74")}
        {body(104, 70, JADE, 44)}
        {head(104, 56, "#8A5A34", 15)}
        {body(216, 70, RED, 44)}
        {head(216, 56, INK, 15)}
        <path className="who" d="M124 88 L144 82" {...line} strokeWidth="7" />
        <path className="who" d="M196 88 L176 82" {...line} strokeWidth="7" />
        <motion.g className="who" {...move({ rotate: [-3, 3, -3] }, 1.8)} style={{ transformOrigin: "146px 78px" }}>
          <rect x="136" y="62" width="19" height="32" rx="4" fill={INK} />
          <rect x="139" y="66" width="13" height="22" rx="1.5" fill="#CDE7E3" />
        </motion.g>
        <motion.g className="who" {...move({ rotate: [3, -3, 3] }, 1.8)} style={{ transformOrigin: "174px 78px" }}>
          <rect x="165" y="62" width="19" height="32" rx="4" fill={INK} />
          <rect x="168" y="66" width="13" height="22" rx="1.5" fill={PAPER} />
          <path d="M170 69 h4 v4 h-4 z M176 69 h3 v3 h-3 z M170 77 h3 v3 h-3 z M175 76 h4 v5 h-4 z M171 83 h8" fill={INK} stroke="none" />
        </motion.g>
        <motion.path d="M160 34 q-9 -11 -15 -2 q-3 8 15 18 q18 -10 15 -18 q-6 -9 -15 2 Z" fill={RED} {...line} strokeWidth="2.6" {...move({ scale: [0.85, 1.1, 0.85], y: [2, -3, 2] }, 1.4)} style={{ transformOrigin: "160px 36px" }} />
      </>
    ),
  },
  family: {
    sky: "#F6D9BC",
    draw: (move) => (
      <>
        <rect x="136" y="6" width="48" height="48" rx="3" fill={RED} transform="rotate(45 160 30)" {...line} />
        {word(160, 41, 30, "福", "#F6D58A")}
        {[34, 286].map((x, i) => (
          <motion.g key={x} style={{ transformOrigin: `${x}px 0px` }} {...move({ rotate: [-4, 4, -4] }, 3 + i * 0.3)}>
            <path d={`M${x} 0 V12`} {...line} strokeWidth="2" />
            <ellipse cx={x} cy="28" rx="17" ry="16" fill={RED} {...line} strokeWidth="2.6" />
            <path d={`M${x} 44 v11`} stroke={GOLD} strokeWidth="3" />
          </motion.g>
        ))}
        {body(74, 72, NIGHT, 42)}
        {head(74, 60, "#C9C2B4", 14)}
        {body(246, 72, JADE, 42)}
        {head(246, 60, INK, 14)}
        <ellipse cx="160" cy="112" rx="142" ry="22" fill="#9A5B39" {...line} />
        <ellipse cx="160" cy="105" rx="142" ry="20" fill="#B9724A" {...line} />
        <ellipse cx="160" cy="98" rx="29" ry="9" fill={PAPER} {...line} strokeWidth="2.6" />
        <path d="M138 97 Q150 82 164 90 Q180 84 182 97 Z" fill="#E1874A" {...line} strokeWidth="2.2" />
        <ellipse cx="96" cy="106" rx="19" ry="6.5" fill={PAPER} {...line} strokeWidth="2.4" />
        <path d="M82 105 q14 -13 28 0 Z" fill={JADE} />
        <ellipse cx="226" cy="106" rx="19" ry="6.5" fill={PAPER} {...line} strokeWidth="2.4" />
        <path d="M212 105 q14 -13 28 0 Z" fill={GOLD} />
        {steam(153, 82, move)}
      </>
    ),
  },
  cafe: {
    sky: "#E7D3BE",
    draw: (move) => (
      <>
        <g fill="#8F6242" opacity="0.4">
          <path d="M18 16 H112 V24 H18 Z M18 48 H112 V56 H18 Z" />
          <path d="M28 0 h10 v16 h-10 z M52 4 h14 v12 h-14 z M82 0 h9 v16 h-9 z M34 34 h14 v14 h-14 z M70 30 h10 v18 h-10 z" />
        </g>
        <rect x="210" y="10" width="88" height="42" rx="4" fill={INK} />
        <path d="M222 22 H262 M222 32 H276 M222 42 H252" stroke={PAPER} strokeWidth="2.8" strokeLinecap="round" />
        {body(158, 64, JADE, 42)}
        {head(158, 52, "#5A3A28", 15)}
        <path className="who" d="M144 72 H172 V100 H144 Z" fill={PAPER} {...line} strokeWidth="2.4" />
        <path d="M0 92 H320 V132 H0 Z" fill="#6B452E" />
        <path d="M0 92 H320" {...line} />
        <path d="M46 92 V60 Q46 54 52 54 H96 Q102 54 102 60 V92 Z" fill="#C4CBC8" {...line} />
        <path d="M58 66 H90 M66 74 V80 M82 74 V80" {...line} strokeWidth="2.6" />
        <motion.path d="M66 80 V90" stroke="#5A2E1C" strokeWidth="3" strokeLinecap="round" {...move({ opacity: [0, 1, 1, 0], scaleY: [0.2, 1, 1, 0.2] }, 1.6)} style={{ transformOrigin: "66px 80px" }} />
        <path d="M206 72 H236 L232 94 H210 Z" fill={PAPER} {...line} />
        <path d="M208 80 H234 L233 87 H209 Z" fill={RED} />
        {steam(214, 66, move)}
      </>
    ),
  },
  airport: {
    sky: SKY,
    draw: (move) => (
      <>
        <rect x="0" y="0" width="150" height="82" fill="#DCEEF1" {...line} />
        <path d="M50 0 V82 M100 0 V82" {...line} strokeWidth="2.4" />
        <motion.g {...move({ x: [-60, 180], y: [26, -22] }, 7, 0, true)}>
          <path d="M2 50 L40 44 L56 48 Q60 52 52 54 L10 58 Z M22 48 L14 32 L22 32 L36 46 Z M24 54 L18 66 L26 66 L38 53 Z" fill={PAPER} {...line} strokeWidth="2.2" />
        </motion.g>
        <rect x="150" y="0" width="170" height="132" fill="#C9D6CF" />
        {body(222, 62, NIGHT, 46)}
        {head(222, 50, INK, 15)}
        <path className="who" d="M205 42 Q222 26 239 42 L242 46 H202 Z" fill={NIGHT} {...line} strokeWidth="2.6" />
        <circle className="who" cx="222" cy="37" r="3" fill={GOLD} />
        <path d="M164 84 H286 V132 H164 Z" fill="#7E8580" {...line} />
        <path d="M158 80 H292 V88 H158 Z" fill={PAPER} {...line} />
        <motion.g className="who" {...move({ y: [0, -5, 0], rotate: [0, -4, 0] }, 2)} style={{ transformOrigin: "262px 70px" }}>
          <rect x="250" y="56" width="22" height="28" rx="3" fill={RED} {...line} strokeWidth="2.6" />
          <circle cx="261" cy="67" r="5" fill="none" stroke={GOLD} strokeWidth="2.4" />
          <path d="M255 77 H267" stroke={GOLD} strokeWidth="2.4" />
        </motion.g>
        {floor("#8C8F88")}
      </>
    ),
  },
};

/** Middle of the main figure, for a near-square crop. */
const FOCUS: Record<SceneArtId, number> = {
  rider: 148, taxi: 156, tea: 148, hospital: 160, home: 116, bank: 92, train: 224, parcel: 226,
  office: 178, truck: 172, inspect: 196, interview: 160, hotel: 160, call: 160, present: 192, deal: 160,
  friend: 160, family: 160, cafe: 150, airport: 214,
};

export function SceneArt({ art, still = false, crop = false, className }: { art: SceneArtId; still?: boolean; crop?: boolean; className?: string }) {
  const calm = Boolean(useReducedMotion()) || still;
  const scene = ART[art];
  const move: Move = (animate, seconds, delay = 0, linear = false) =>
    calm ? {} : { initial: false, animate, transition: { duration: seconds, delay, repeat: Infinity, ease: linear ? "linear" : "easeInOut" } };
  return (
    <svg className={className ? `scene-art ${className}` : "scene-art"} viewBox={crop ? `${FOCUS[art] - 70} 0 140 132` : "0 0 320 132"} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="132" fill={scene.sky} />
      {scene.draw(move)}
    </svg>
  );
}
