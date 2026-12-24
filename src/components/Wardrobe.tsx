import { usePlus } from "../plus/store";
import { OUTFITS, setOutfit, useOutfitChoice } from "../ui/wardrobe";
import { CatFigure } from "./CatFigure";
import { Two } from "../ui/first";

/** Dress the cat. By season is free. The other outfits are Echo Plus. */
export function Wardrobe({ onPlus }: { onPlus?: () => void }) {
  const { active } = usePlus();
  const picked = useOutfitChoice();
  const shown = active ? picked : "auto";
  return (
    <section className="theme-block wardrobe" id="wardrobe" aria-labelledby="wardrobe-label">
      <p className="theme-label" id="wardrobe-label">
        <Two en="Cat wardrobe" zh={<>课猫衣柜{active ? "" : " · Echo Plus"}</>} />
      </p>
      <div className="outfits" role="group" aria-labelledby="wardrobe-label">
        {OUTFITS.map((outfit) => {
          const locked = !active && outfit.id !== "auto";
          return (
            <button
              key={outfit.id}
              type="button"
              data-outfit={outfit.id}
              className={`outfit${shown === outfit.id ? " on" : ""}${locked ? " is-locked" : ""}`}
              aria-pressed={shown === outfit.id}
              onClick={() => (locked ? onPlus?.() : setOutfit(outfit.id))}
            >
              <CatFigure mood="idle" variant="peek" season={outfit.id === "auto" ? undefined : outfit.id} />
              <Two en={outfit.en} zh={outfit.zh} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
