import { useSyncExternalStore } from "react";
import { readPuzzles } from "../puzzles/store";
import { loadLang } from "../practice/storage";
import { loadStreak, practiceLocalStorage } from "../practice/streak";
import type { GameId, GameResult } from "../games/types";
import type { Lang } from "../practice/types";
import { persisted, record } from "../ui/persist";
import { ApiError, callApi, type HomeData, type ServerDuel } from "./api";
import { isAvatar, type AvatarId } from "./avatars";
import { cleanName } from "./code";
import { saveDuel, type Duel } from "./duels";

/** The name and face on your challenge codes. An account uses them too. */
export type Profile = { name: string; avatar: AvatarId };
export const profileStore = persisted<Profile>("echo-profile", (raw) => {
  const v = record(raw);
  return { name: typeof v.name === "string" ? cleanName(v.name) : "", avatar: isAvatar(v.avatar) ? v.avatar : "cat" };
});
export const useProfile = profileStore.use;

const tokenStore = persisted<string>("echo-account", (raw) => (typeof raw === "string" && /^[\w-]{20,100}$/.test(raw) ? raw : ""));

export type Community = {
  /** `closed`: the server has no database yet. */
  door: "asking" | "open" | "closed" | "offline";
  signedIn: boolean;
  data: HomeData | null;
  busy: boolean;
};

let state: Community = { door: "asking", signedIn: false, data: null, busy: false };
const listeners = new Set<() => void>();
function set(patch: Partial<Community>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}
const START = state;
export function useCommunity(): Community {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => START,
  );
}

const codeOf = (err: unknown) => (err instanceof ApiError ? err.message : "server");

/** Server duels join the ones made with codes, so there is one list and one score. */
export function toDuel(duel: ServerDuel): Duel {
  return {
    id: `a-${duel.id}`,
    via: "account",
    game: duel.game,
    lang: duel.lang,
    seed: duel.seed,
    from: duel.from,
    them: duel.them && { name: duel.them.name, avatar: duel.them.avatar },
    mine: duel.mine,
    theirs: duel.theirs,
    day: duel.at.slice(0, 10),
    counted: false,
  };
}

function took(data: HomeData) {
  for (const duel of data.duels) if (duel.mine && duel.theirs) saveDuel(toDuel(duel));
  profileStore.write({ name: data.me.name, avatar: data.me.avatar });
  set({ door: "open", signedIn: true, data, busy: false });
}

/** Ratings and the streak live on the device. Friends see the last ones sent. */
function facts() {
  const puzzles = readPuzzles();
  const storage = practiceLocalStorage();
  return { ratingEn: puzzles.en.rating, ratingZh: puzzles.zh.rating, streak: storage ? loadStreak(storage).current : 0, learning: loadLang() };
}

function changed(data: HomeData | null): boolean {
  const now = facts();
  return !data || data.me.ratingEn !== now.ratingEn || data.me.ratingZh !== now.ratingZh || data.me.streak !== now.streak || data.me.learning !== now.learning;
}

let last = 0;
/** Ask the server how things stand. Quiet on failure: friends are a bonus, never a wall. */
export async function refreshCommunity(force = false): Promise<void> {
  if (!force && Date.now() - last < 20_000) return;
  last = Date.now();
  const token = tokenStore.read();
  try {
    if (!token) {
      await callApi("ping");
      set({ door: "open", signedIn: false, data: null });
      return;
    }
    took(await callApi<HomeData>(changed(state.data) ? "update" : "home", changed(state.data) ? facts() : {}, token));
  } catch (err) {
    const code = codeOf(err);
    if (code === "signed-out") {
      tokenStore.write("");
      set({ door: "open", signedIn: false, data: null });
    } else set({ door: code === "closed" ? "closed" : state.door === "open" ? "open" : "offline" });
  }
}

/** Every action answers null, or a code for `explain`. */
export type Answer = string | null;

async function act(op: string, body: Record<string, unknown> = {}): Promise<Answer> {
  set({ busy: true });
  try {
    took(await callApi<HomeData>(op, body, tokenStore.read()));
    return null;
  } catch (err) {
    set({ busy: false });
    const code = codeOf(err);
    if (code === "signed-out") {
      tokenStore.write("");
      set({ signedIn: false, data: null });
    }
    return code;
  }
}

export async function register(form: { name: string; password: string; avatar: AvatarId; learning: Lang; findable: boolean; agreed: boolean }): Promise<{ error: string } | { recovery: string }> {
  set({ busy: true });
  try {
    const data = await callApi<HomeData & { token: string; recovery: string }>("register", form);
    tokenStore.write(data.token);
    took(data);
    void act("update", facts());
    return { recovery: data.recovery };
  } catch (err) {
    set({ busy: false });
    return { error: codeOf(err) };
  }
}

async function enter(op: "login" | "recover", body: Record<string, unknown>): Promise<Answer> {
  set({ busy: true });
  try {
    const data = await callApi<HomeData & { token: string }>(op, body);
    tokenStore.write(data.token);
    took(data);
    return null;
  } catch (err) {
    set({ busy: false });
    return codeOf(err);
  }
}
export const signIn = (name: string, password: string) => enter("login", { name, password });
export const recover = (name: string, recovery: string, password: string) => enter("recover", { name, recovery, password });

export async function signOut(): Promise<void> {
  const token = tokenStore.read();
  tokenStore.write("");
  set({ signedIn: false, data: null });
  await callApi("logout", {}, token).catch(() => undefined);
}

export async function deleteAccount(password: string): Promise<Answer> {
  try {
    await callApi("delete", { password }, tokenStore.read());
    tokenStore.write("");
    set({ signedIn: false, data: null });
    return null;
  } catch (err) {
    return codeOf(err);
  }
}

export const askFriend = (who: { id: string } | { name: string }) => act("ask", who);
export const answerFriend = (id: string, yes: boolean) => act("answer", { id, yes });
export const unfriend = (id: string) => act("unfriend", { id });
export const block = (id: string) => act("block", { id });
export const setFindable = (findable: boolean) => act("update", { findable });
export const setAvatar = async (avatar: AvatarId): Promise<Answer> => {
  profileStore.edit((p) => ({ ...p, avatar }));
  return state.signedIn ? act("update", { avatar }) : null;
};
export async function report(id: string, reason: "name" | "cheating" | "other"): Promise<Answer> {
  try {
    await callApi("report", { id, reason }, tokenStore.read());
    return null;
  } catch (err) {
    return codeOf(err);
  }
}

export const sendDuel = (to: string | null, game: GameId, lang: Lang, seed: string, result: GameResult) =>
  act("send", { ...(to ? { id: to } : {}), game, lang, seed, points: result.points, ms: Math.round(result.ms) });
export const playDuel = (duel: string, result: GameResult) => act("play", { duel, points: result.points, ms: Math.round(result.ms) });
export const declineDuel = (duel: string) => act("decline", { duel });
export async function findMatch(game: GameId, lang: Lang): Promise<ServerDuel | null> {
  try {
    return (await callApi<{ duel: ServerDuel | null }>("match", { game, lang }, tokenStore.read())).duel;
  } catch {
    return null;
  }
}

/** Challenges waiting for you, and friend requests. The number on the friends button. */
export function waitingCount(community: Community): number {
  const data = community.data;
  return data ? data.asks.length + data.duels.filter((duel) => duel.from === "them" && !duel.mine).length : 0;
}
