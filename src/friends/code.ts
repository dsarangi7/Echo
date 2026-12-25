import type { GameId, GameResult } from "../games/types";
import type { Lang } from "../practice/types";
import { hashText } from "../puzzles/random";
import { AVATARS, isAvatar, type AvatarId } from "./avatars";

/**
 * A challenge as text. It needs no account and no server: paste it into WeChat, iMessage or
 * an email, and the friend pastes it into Echo (or opens the link). The code holds the seed
 * of the game and the sender's result. The reply holds both results.
 */
export type ChallengeCode = {
  id: string;
  kind: "ask" | "reply";
  game: GameId;
  lang: Lang;
  seed: string;
  /** Whoever wrote this code. */
  name: string;
  avatar: AvatarId;
  result: GameResult;
};

const ORDER: readonly GameId[] = ["pairs", "families", "ink", "lesson"];
const MARK = "EC1";
export const NAME_MAX = 20;

export function cleanName(name: string): string {
  return name.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
}

function toBase64(text: string): string {
  let raw = "";
  for (const byte of new TextEncoder().encode(text)) raw += String.fromCharCode(byte);
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64(text: string): string {
  const raw = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, (ch) => ch.charCodeAt(0)));
}

const sum = (body: string) => hashText(`echo:${body}`).toString(16).padStart(8, "0");

export function encodeChallenge(code: ChallengeCode): string {
  const body = toBase64(
    JSON.stringify([code.id, code.kind === "ask" ? 0 : 1, ORDER.indexOf(code.game), code.lang === "en" ? 0 : 1, code.seed, code.name, AVATARS.findIndex((a) => a.id === code.avatar), code.result.points, Math.round(code.result.ms)]),
  );
  return `${MARK}.${body}.${sum(body)}`;
}

/** Finds a code anywhere in a pasted message. Null if there is none, or a letter got lost. */
export function decodeChallenge(message: string): ChallengeCode | null {
  const match = /EC1\.([A-Za-z0-9_-]{8,700})\.([0-9a-f]{8})/.exec(message);
  if (!match || sum(match[1]!) !== match[2]) return null;
  try {
    const [id, kind, game, lang, seed, name, avatar, points, ms] = JSON.parse(fromBase64(match[1]!)) as unknown[];
    const face = AVATARS[Number(avatar)]?.id;
    const which = ORDER[Number(game)];
    if (typeof id !== "string" || !/^[a-z0-9]{4,16}$/.test(id) || !which || typeof seed !== "string" || seed.length > 80 || typeof name !== "string") return null;
    if (typeof points !== "number" || typeof ms !== "number" || !(points >= 0 && points <= 999) || !(ms >= 0 && ms <= 86_400_000)) return null;
    return {
      id,
      kind: kind === 1 ? "reply" : "ask",
      game: which,
      lang: lang === 1 ? "zh" : "en",
      seed,
      name: cleanName(name) || "Echo",
      avatar: isAvatar(face) ? face : "cat",
      result: { points, ms },
    };
  } catch {
    return null;
  }
}

export const SITE = "https://dsarangi7.github.io/Echo/";

export function challengeLink(code: string): string {
  return `${SITE}#${code}`;
}
