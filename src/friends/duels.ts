import type { GameId, GameResult, Verdict } from "../games/types";
import { compare } from "../games/types";
import { gameStore } from "../games/store";
import type { Lang } from "../practice/types";
import { hashText } from "../puzzles/random";
import { isDayKey, persisted, record, whole } from "../ui/persist";
import { isAvatar, type AvatarId } from "./avatars";
import { cleanName, type ChallengeCode } from "./code";

/**
 * Every challenge on this device, sent by code or through an account.
 * `mine` and `theirs` are filled in as each side plays.
 */
export type Duel = {
  id: string;
  via: "code" | "account";
  game: GameId;
  lang: Lang;
  seed: string;
  /** Who started it. */
  from: "me" | "them";
  them: { name: string; avatar: AvatarId } | null;
  mine: GameResult | null;
  theirs: GameResult | null;
  day: string;
  /** Already added to the won and lost count. */
  counted: boolean;
};

const GAMES: readonly string[] = ["pairs", "families", "ink", "lesson"];

function parseResult(raw: unknown): GameResult | null {
  const v = record(raw);
  return typeof v.points === "number" && typeof v.ms === "number" ? { points: whole(v.points), ms: whole(v.ms) } : null;
}

function parseDuel(raw: unknown): Duel | null {
  const v = record(raw);
  if (typeof v.id !== "string" || typeof v.seed !== "string" || !GAMES.includes(v.game as string)) return null;
  const them = record(v.them);
  return {
    id: v.id,
    via: v.via === "account" ? "account" : "code",
    game: v.game as GameId,
    lang: v.lang === "zh" ? "zh" : "en",
    seed: v.seed,
    from: v.from === "them" ? "them" : "me",
    them: typeof them.name === "string" ? { name: cleanName(them.name), avatar: isAvatar(them.avatar) ? them.avatar : "cat" } : null,
    mine: parseResult(v.mine),
    theirs: parseResult(v.theirs),
    day: isDayKey(v.day) ? v.day : "2026-01-01",
    counted: v.counted === true,
  };
}

export const duelStore = persisted<Duel[]>("echo-duels", (raw) => (Array.isArray(raw) ? raw.map(parseDuel).filter((d): d is Duel => d !== null).slice(0, 60) : []));
export const useDuels = duelStore.use;

export function outcome(duel: Pick<Duel, "mine" | "theirs">): Verdict | null {
  return duel.mine && duel.theirs ? compare(duel.mine, duel.theirs) : null;
}

/** Add or update one duel, newest first, and count a finished one once. */
export function saveDuel(next: Duel): Duel {
  const verdict = outcome(next);
  const old = duelStore.read().find((duel) => duel.id === next.id);
  const fresh = verdict !== null && !next.counted && !old?.counted;
  const saved = { ...next, counted: next.counted || old?.counted === true || fresh };
  if (fresh) gameStore.edit((s) => ({ ...s, won: s.won + (verdict === "win" ? 1 : 0), lost: s.lost + (verdict === "lose" ? 1 : 0), drawn: s.drawn + (verdict === "draw" ? 1 : 0) }));
  duelStore.edit((list) => [saved, ...list.filter((duel) => duel.id !== saved.id)].slice(0, 60));
  return saved;
}

/** What a pasted code means on this device. */
export function takeCode(code: ChallengeCode, day: string): { duel: Duel; state: "play" | "answered" | "own" | "known" } {
  const old = duelStore.read().find((duel) => duel.id === code.id);
  const them = { name: code.name, avatar: code.avatar };
  if (code.kind === "reply") {
    if (old?.from === "me") {
      if (!old.theirs) return { duel: saveDuel({ ...old, them, theirs: code.result }), state: "answered" };
      if (old.them?.name === code.name) return { duel: old, state: "known" };
      // One code pasted into a group chat: everyone who answers gets their own row.
      const id = `${old.id}-${hashText(code.name).toString(36)}`;
      const row = duelStore.read().find((duel) => duel.id === id);
      return row ? { duel: row, state: "known" } : { duel: saveDuel({ ...old, id, them, theirs: code.result, counted: false }), state: "answered" };
    }
    // The answer to a challenge sent from another phone: play the same game to join in.
    const duel = old ?? { id: code.id, via: "code" as const, game: code.game, lang: code.lang, seed: code.seed, from: "them" as const, them, mine: null, theirs: code.result, day, counted: false };
    return { duel, state: duel.mine ? "known" : "play" };
  }
  if (old?.from === "me") return { duel: old, state: "own" };
  if (old?.mine) return { duel: old, state: "known" };
  return { duel: saveDuel({ id: code.id, via: "code", game: code.game, lang: code.lang, seed: code.seed, from: "them", them, mine: null, theirs: code.result, day, counted: false }), state: "play" };
}

/** Friends met through codes, most recent first, with the score between you. */
export function codeFriends(duels: readonly Duel[]): { name: string; avatar: AvatarId; won: number; lost: number }[] {
  const out = new Map<string, { name: string; avatar: AvatarId; won: number; lost: number }>();
  for (const duel of duels) {
    if (!duel.them || duel.via !== "code") continue;
    const row = out.get(duel.them.name) ?? { ...duel.them, won: 0, lost: 0 };
    const verdict = outcome(duel);
    if (verdict === "win") row.won += 1;
    if (verdict === "lose") row.lost += 1;
    out.set(duel.them.name, row);
  }
  return [...out.values()];
}
