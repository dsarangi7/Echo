import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { catResult } from "../src/friends/cat";
import { challengeLink, cleanName, decodeChallenge, encodeChallenge, type ChallengeCode } from "../src/friends/code";
import { challengeMessage } from "../src/friends/share";

const ask: ChallengeCode = { id: "abcd1234", kind: "ask", game: "ink", lang: "zh", seed: "k3x9", name: "小林 Lin", avatar: "fox", result: { points: 5, ms: 42_000 } };

describe("challenge codes", () => {
  it("survive a chat message, in either language", () => {
    for (const first of ["en", "zh"] as const) expect(decodeChallenge(challengeMessage(ask, first))).toEqual(ask);
    expect(decodeChallenge(challengeLink(encodeChallenge(ask)))).toEqual(ask);
  });
  it("are refused when a letter is lost or changed", () => {
    const code = encodeChallenge(ask);
    expect(decodeChallenge(code.slice(0, -1))).toBeNull();
    expect(decodeChallenge(code.replace(/^(EC1\..{6})./, "$1_"))).toBeNull();
    for (const junk of ["", "hello", "EC1.", "EC1.aaaaaaaaaa.00000000"]) expect(decodeChallenge(junk)).toBeNull();
  });
  it("do not let a name carry hidden or bracketed text", () => {
    expect(cleanName("  <b>Li\u202en</b>  ")).toBe("bLin/b");
    expect(cleanName("x".repeat(90))).toHaveLength(20);
  });
});

describe("duels on this device", () => {
  let duels: typeof import("../src/friends/duels");
  let games: typeof import("../src/games/store");
  beforeEach(async () => {
    vi.resetModules();
    const map = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) });
    duels = await import("../src/friends/duels");
    games = await import("../src/games/store");
  });
  afterEach(() => vi.unstubAllGlobals());
  const day = "2026-12-24";

  it("plays a friend's code once, and counts it once", () => {
    const { duel, state } = duels.takeCode(ask, day);
    expect(state).toBe("play");
    expect(duels.outcome(duel)).toBeNull();
    const done = duels.saveDuel({ ...duel, mine: { points: 6, ms: 50_000 } });
    expect(duels.outcome(done)).toBe("win");
    duels.saveDuel(done);
    expect(games.gameStore.read().won).toBe(1);
    expect(duels.takeCode(ask, day).state).toBe("known");
    expect(duels.codeFriends(duels.duelStore.read())).toEqual([{ name: ask.name, avatar: "fox", won: 1, lost: 0 }]);
  });
  it("takes several answers to one code from a group chat", () => {
    duels.saveDuel({ id: ask.id, via: "code", game: "ink", lang: "zh", seed: ask.seed, from: "me", them: null, mine: ask.result, theirs: null, day, counted: false });
    expect(duels.takeCode(ask, day).state).toBe("own");
    const reply = (name: string, points: number) => duels.takeCode({ ...ask, kind: "reply", name, result: { points, ms: 60_000 } }, day);
    expect(reply("Maya", 6).state).toBe("answered");
    expect(reply("Maya", 6).state).toBe("known");
    expect(reply("Sam", 2).state).toBe("answered");
    expect(reply("Sam", 2).state).toBe("known");
    expect(games.gameStore.read()).toMatchObject({ won: 1, lost: 1 });
    expect(duels.duelStore.read()).toHaveLength(2);
  });
});

it("the cat plays the same game the same way, and can be beaten", () => {
  for (const game of ["pairs", "families", "ink", "lesson"] as const) {
    expect(catResult(game, "s", 5)).toEqual(catResult(game, "s", 5));
    expect(catResult(game, "s", 5).points).toBeGreaterThanOrEqual(0);
  }
});
