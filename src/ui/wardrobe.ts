import { useSyncExternalStore } from "react";
import { usePlus } from "../plus/store";
import { practiceLocalStorage } from "../practice/streak";
import { seasonFor, type Season } from "./season";

/** What the cat wears. `auto` follows the season and is free. Choosing is Echo Plus. */
export type Outfit = Season | "scholar" | "rider" | "tiger";
export type OutfitChoice = Outfit | "auto";

export const OUTFITS: readonly { id: OutfitChoice; en: string; zh: string }[] = [
  { id: "auto", en: "By season", zh: "跟着季节" },
  { id: "scholar", en: "Scholar", zh: "先生" },
  { id: "rider", en: "Rider", zh: "骑手" },
  { id: "tiger", en: "Tiger hat", zh: "虎头帽" },
  { id: "spring-festival", en: "Spring Festival", zh: "春节" },
  { id: "mid-autumn", en: "Mid-Autumn", zh: "中秋" },
  { id: "winter", en: "Winter", zh: "冬天" },
  { id: "plain", en: "Jade bell", zh: "玉牌" },
];

export const OUTFIT_KEY = "echo-outfit";
const listeners = new Set<() => void>();
let choice: OutfitChoice | null = null;

export function readOutfit(): OutfitChoice {
  if (choice === null) {
    let raw: string | null = null;
    try {
      raw = practiceLocalStorage()?.getItem(OUTFIT_KEY) ?? null;
    } catch {
      /* private mode */
    }
    choice = OUTFITS.find((outfit) => outfit.id === raw)?.id ?? "auto";
  }
  return choice;
}

export function setOutfit(next: OutfitChoice): void {
  choice = next;
  try {
    practiceLocalStorage()?.setItem(OUTFIT_KEY, next);
  } catch {
    /* private mode */
  }
  listeners.forEach((fn) => fn());
}

export function useOutfitChoice(): OutfitChoice {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    readOutfit,
    () => "auto" as const,
  );
}

/** The outfit to draw now. Without Plus a saved choice waits, and the season shows. */
export function useOutfit(): Outfit {
  const picked = useOutfitChoice();
  const { active } = usePlus();
  return active && picked !== "auto" ? picked : seasonFor();
}
