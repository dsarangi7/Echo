import { useCoach } from "../coach/store";
import { usePracticeStreak } from "../practice/usePracticeSignals";
import { useAllPuzzles } from "../puzzles/store";
import { SEALS, earnedSeals } from "../ui/seals";
import { SealMark } from "./SealMark";
import { Both, Two } from "../ui/first";

/** Every seal, stamped in red once it is earned. */
export function SealAlbum() {
  const mine = new Set(earnedSeals({ streak: usePracticeStreak(), puzzles: useAllPuzzles(), coach: useCoach() }));
  return (
    <section className="album" id="seal-album" aria-label="Seal album. 印章册">
      <h2>
        <Both en="Seal album" zh="印章册" />
        <span className="album-count" id="album-count">
          {mine.size}/{SEALS.length}
        </span>
      </h2>
      <ul>
        {SEALS.map((seal) => {
          const got = mine.has(seal.id);
          return (
            <li key={seal.id} className={got ? "got" : undefined} data-seal={seal.id}>
              <SealMark mark={seal.mark} round={seal.round} empty={!got} />
              <Two en={seal.en} zh={seal.zh} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
