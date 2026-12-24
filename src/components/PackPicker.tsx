import { cardTone } from "../practice/cards";
import type { Lang } from "../practice/types";
import { Both, One } from "../ui/first";

export type PackChoice = {
  name: string;
  zhSet: string;
  at: number;
  count: number;
  unit?: string;
  /** Replaces the default “12 句” line when the pack is not a sentence set. */
  detail?: string;
};

type Props = {
  lang: Lang;
  sets: PackChoice[];
  active: string;
  onSelect: (at: number, name: string) => void;
};

export function PackPicker({ lang, sets, active, onSelect }: Props) {
  return (
    <div className="pack-step" id="sets">
      <h2 className="pack-step-title">
        <Both en="Choose a lesson" zh="选一组" />
      </h2>
      <div className="pack-grid">
        {sets.map((set, i) => {
          const tone = cardTone(i);
          const on = set.name === active;
          const title = lang === "en" ? set.zhSet : set.name;
          const sub = lang === "en" ? set.name : set.zhSet;
          return (
            <button
              key={set.name}
              type="button"
              className={on ? "pack-tile on" : "pack-tile"}
              aria-pressed={on}
              style={{ background: tone.bg, color: tone.ink }}
              onClick={() => onSelect(set.at, set.name)}
            >
              <b>{title}</b>
              <small style={{ color: tone.soft }}>{sub}</small>
              <span className="pack-count" style={{ color: tone.soft }}>
                {set.detail ?? <One en={`${set.count} lines`} zh={`${set.count} ${set.unit ?? "句"}`} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
