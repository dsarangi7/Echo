import type { GameId, GameResult } from "../games/types";
import type { Lang } from "../practice/types";
import type { AvatarId } from "./avatars";

/** The community server (server/app.ts). One address, one JSON body. */
export type Person = { id: string; name: string; avatar: AvatarId; learning: Lang; ratingEn: number; ratingZh: number; streak: number; active: boolean };
export type Me = Person & { findable: boolean };
export type ServerDuel = {
  id: string;
  game: GameId;
  lang: Lang;
  seed: string;
  from: "me" | "them";
  them: { id: string; name: string; avatar: AvatarId } | null;
  mine: GameResult | null;
  /** Null until you have played, even if they have. */
  theirs: GameResult | null;
  at: string;
};
export type HomeData = { me: Me; friends: Person[]; asks: Person[]; sent: Person[]; duels: ServerDuel[]; suggest: Person[] };

const LIVE = "https://echo-psi-ashen.vercel.app/api/echo";

/**
 * The website on Vercel talks to its own server, so every preview has its own. GitHub Pages
 * and the Android app have no server beside them and use the live one.
 */
export function apiUrl(env: { VITE_ECHO_API?: string } = import.meta.env as { VITE_ECHO_API?: string }, page: { protocol: string; hostname: string; origin: string } | undefined = typeof location === "undefined" ? undefined : location): string {
  if (env.VITE_ECHO_API) return env.VITE_ECHO_API;
  return page?.protocol === "https:" && page.hostname.endsWith(".vercel.app") ? `${page.origin}/api/echo` : LIVE;
}

export class ApiError extends Error {}

export async function callApi<T>(op: string, body: Record<string, unknown> = {}, token = ""): Promise<T> {
  let response: Response;
  let answer: { error?: string };
  try {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 12_000);
    response = await fetch(apiUrl(), {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ op, ...body }),
      signal: stop.signal,
    });
    answer = (await response.json()) as { error?: string };
    clearTimeout(timer);
  } catch {
    throw new ApiError("offline");
  }
  if (!response.ok || answer.error) throw new ApiError(answer.error ?? "server");
  return answer as T;
}

const SAY: Record<string, { en: string; zh: string }> = {
  offline: { en: "Could not reach Echo friends. Check the network and try again.", zh: "连不上课猫好友服务，请检查网络后再试。" },
  closed: { en: "Accounts are not open yet. Challenge codes work now.", zh: "账号还没开放，现在可以用挑战码。" },
  server: { en: "Something went wrong on our side. Try again in a minute.", zh: "服务器出错了，请过一会儿再试。" },
  "name-short": { en: "The name needs at least 2 letters.", zh: "名字至少要两个字。" },
  "name-long": { en: "The name can have at most 20 letters.", zh: "名字最多二十个字。" },
  "name-letters": { en: "Use letters, numbers and spaces only.", zh: "名字只能用文字、数字和空格。" },
  "name-not-allowed": { en: "Please choose another name.", zh: "请换一个名字。" },
  "name-taken": { en: "Someone already has that name. Try another.", zh: "这个名字有人用了，换一个吧。" },
  "password-short": { en: "The password needs at least 8 characters.", zh: "密码至少要八位。" },
  rules: { en: "Please agree to the rules first.", zh: "请先同意规则。" },
  "wrong-login": { en: "That name and password do not match.", zh: "名字和密码对不上。" },
  "wrong-recovery": { en: "That name and recovery code do not match.", zh: "名字和找回码对不上。" },
  "slow-down": { en: "Too many tries. Wait a few minutes.", zh: "试得太多了，请等几分钟。" },
  nobody: { en: "Nobody with that name. Check the spelling.", zh: "没找到这个名字，请检查一下。" },
  yourself: { en: "That is you!", zh: "这是你自己呀！" },
  "too-many-friends": { en: "Your friends list is full.", zh: "好友已经满了。" },
  "duel-gone": { en: "That challenge is already taken or gone.", zh: "这个挑战已经结束了。" },
  "signed-out": { en: "Please sign in again.", zh: "请重新登录。" },
};

export function explain(code: string): { en: string; zh: string } {
  return SAY[code] ?? SAY.server!;
}
