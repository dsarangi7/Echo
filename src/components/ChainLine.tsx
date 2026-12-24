import { RollNumber } from "../motion/RollNumber";
import { useFirst } from "../ui/first";

/** “3 days in a row”, with the number rolling up. */
export function ChainLine({ days, id }: { days: number; id?: string }) {
  const first = useFirst();
  const en = `${days === 1 ? "day" : "days"} in a row`;
  return (
    <p className="chain-line" id={id}>
      {first === "en" ? (
        <>
          <RollNumber value={days} /> {en} <small>连续 {days} 天</small>
        </>
      ) : (
        <>
          连续 <RollNumber value={days} /> 天{" "}
          <small>
            {days} {en}
          </small>
        </>
      )}
    </p>
  );
}
