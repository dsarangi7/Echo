import { FAMILIES_BEST } from "../games/families";
import { INK_TRIES } from "../games/ink";
import type { GameId, GameResult } from "../games/types";
import { seeded } from "../puzzles/random";

/**
 * Echo the cat as an opponent, for days when no friend is around. The cat is a program and
 * the app says so. It plays close to your own best, so it can be beaten and can win.
 */
export function catResult(game: GameId, seed: string, best: number): GameResult {
  const rng = seeded(`cat:${game}:${seed}`);
  const near = 0.72 + rng() * 0.36;
  if (game === "pairs") return { points: Math.max(5, Math.round(Math.max(best, 8) * near)), ms: 60_000 };
  if (game === "families") return { points: Math.min(FAMILIES_BEST, 4 + Math.floor(rng() * 8)), ms: 70_000 + Math.round(rng() * 120_000) };
  if (game === "ink") return { points: Math.min(INK_TRIES - 1, 1 + Math.floor(rng() * 5)), ms: 50_000 + Math.round(rng() * 90_000) };
  return { points: 5 + Math.floor(rng() * 5), ms: 40_000 + Math.round(rng() * 40_000) };
}
