/** One seal of the album. One to four characters, read top to bottom, right to left. */
export function SealMark({ mark, round = false, empty = false }: { mark: string; round?: boolean; empty?: boolean }) {
  const chars = Array.from(mark);
  const ink = empty ? "var(--faint)" : "#FFF6EA";
  const spots: [number, number, number][] =
    chars.length === 1
      ? [[50, 66, 46]]
      : chars.length === 2
        ? [
            [50, 46, 33],
            [50, 81, 33],
          ]
        : chars.length === 3
          ? [
              [68, 45, 27],
              [68, 76, 27],
              [32, 61, 27],
            ]
          : [
              [68, 45, 27],
              [68, 77, 27],
              [32, 45, 27],
              [32, 77, 27],
            ];
  const face = empty ? { fill: "none", stroke: "var(--edge)", strokeWidth: 3, strokeDasharray: "7 6" } : { fill: "var(--seal)" };
  return (
    <svg className="seal-mark" viewBox="0 0 100 100" aria-hidden="true">
      {round ? <circle cx="50" cy="50" r="46" {...face} /> : <rect x="5" y="5" width="90" height="90" rx="11" {...face} />}
      {!empty ? round ? <circle cx="50" cy="50" r="40" fill="none" stroke={ink} strokeWidth="1.8" opacity="0.8" /> : <rect x="11" y="11" width="78" height="78" rx="7" fill="none" stroke={ink} strokeWidth="1.8" opacity="0.8" /> : null}
      {chars.map((ch, i) => {
        const [x, y, size] = spots[i]!;
        const tight = round ? 0.86 : 1;
        return (
          <text key={i} x={50 + (x - 50) * tight} y={50 + (y - 50) * tight} textAnchor="middle" fontSize={size * tight} fontWeight="700" fill={ink} fontFamily="'Echo Serif SC', serif">
            {ch}
          </text>
        );
      })}
    </svg>
  );
}
