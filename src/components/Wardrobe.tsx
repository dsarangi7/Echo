import { usePlus } from "../plus/store";
import { OUTFITS, setOutfit, useOutfitChoice } from "../ui/wardrobe";
import { CatFigure } from "./CatFigure";

/** Dress the cat. By season is free. The other outfits are Echo Plus. */
export function Wardrobe({ onPlus }: { onPlus?: () => void }) {
  const { active } = usePlus();
  const picked = useOutfitChoice();
  const shown = active ? picked : "auto";
  return (
    <section className="theme-block wardrobe" id="wardrobe" aria-labelledby="wardrobe-label">
      <p className="theme-label" id="wardrobe-label">
        <b>Cat wardrobe</b>
        <small>课猫衣柜{active ? "" : " · Echo Plus"}</small>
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
              <b>{outfit.en}</b>
              <small>{outfit.zh}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}
