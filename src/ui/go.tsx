import { createContext, useContext } from "react";
import type { Run } from "../coach/plan";
import type { Scene } from "../coach/content";
import type { Duel } from "../friends/duels";
import type { GameId } from "../games/types";
import type { PuzzleMode } from "../components/play/PuzzlePlay";

export type Tab = "home" | "puzzles" | "learn" | "watch" | "more";
export const TABS: readonly { id: Tab; en: string; zh: string }[] = [
  { id: "home", en: "Home", zh: "首页" },
  { id: "puzzles", en: "Puzzles", zh: "解题" },
  { id: "learn", en: "Learn", zh: "学习" },
  { id: "watch", en: "Watch", zh: "看戏" },
  { id: "more", en: "More", zh: "更多" },
];

/** How a word game was opened. */
export type GameStart = {
  game: GameId;
  /** Today's shared game. */
  daily?: boolean;
  /** A challenge to answer. */
  duel?: Duel;
  /** The server's id of that challenge. */
  serverId?: string;
  /** Play first, then send it to this person. */
  to?: { id: string; name: string } | null;
  /** Play first, then leave it open for anyone near your level. */
  open?: boolean;
  /** Against Echo the cat, who plays at your level. */
  cat?: boolean;
  /** Speak-off: the practice pack to use. */
  set?: string;
};

export type Go = {
  tab: (tab: Tab) => void;
  /** The Hear it / Say it cards. With a pack name, that pack. */
  practice: (set?: string) => void;
  translate: () => void;
  /** The HSK 1 course. Only offered while learning Chinese. */
  hsk: () => void;
  puzzles: (mode: PuzzleMode) => void;
  game: (start: GameStart) => void;
  run: (run: Run) => void;
  watch: (scene: Scene) => void;
  friends: (view?: "list" | "join" | "code") => void;
  play: () => void;
  plus: () => void;
  settings: () => void;
  stats: () => void;
};

const nowhere = () => undefined;
export const GoContext = createContext<Go>({
  tab: nowhere, practice: nowhere, translate: nowhere, hsk: nowhere, puzzles: nowhere, game: nowhere, run: nowhere, watch: nowhere,
  friends: nowhere, play: nowhere, plus: nowhere, settings: nowhere, stats: nowhere,
});
export const useGo = () => useContext(GoContext);

