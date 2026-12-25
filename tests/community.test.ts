import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { handle, type Sql } from "../server/app";
import { connect, connectionPlan, databaseUrl } from "../server/db";
import { nameKey, nameProblem } from "../server/names";

let sql: Sql;
let clock = Date.UTC(2026, 11, 24);
let visitor = 0;

/** ECHO_TEST_DATABASE runs the same tests on a real, EMPTY Postgres, through the driver the live server uses. */
const REAL = process.env.ECHO_TEST_DATABASE;

beforeAll(async () => {
  if (REAL) {
    sql = connect(REAL);
    return;
  }
  const db = await PGlite.create();
  sql = async (text, params = []) => (await db.query<Record<string, unknown>>(text, params)).rows;
}, 30_000);

type Body = Record<string, any>;
async function call(op: string, body: Body = {}, token = "", ip = `10.0.0.${visitor}`): Promise<{ status: number; body: Body }> {
  const response = await handle(
    new Request("http://test/api/echo", { method: "POST", headers: token ? { authorization: `Bearer ${token}` } : {}, body: JSON.stringify({ op, ...body }) }),
    { sql, ip, now: () => clock },
  );
  return { status: response.status, body: (await response.json()) as Body };
}
async function join(name: string, more: Body = {}): Promise<{ token: string; id: string; recovery: string }> {
  visitor += 1;
  const { status, body } = await call("register", { name, password: "open sesame", learning: "zh", avatar: "panda", agreed: true, ...more });
  expect(status, JSON.stringify(body)).toBe(200);
  return { token: body.token, id: body.me.id, recovery: body.recovery };
}

describe("database address", () => {
  it("is found under its usual names, or with a prefix from Vercel's connect screen", () => {
    const at = "postgresql://u:p@ep-x-pooler.neon.tech/db";
    expect(databaseUrl({})).toBe("");
    for (const name of ["DATABASE_URL", "POSTGRES_URL", "ECHO_DATABASE_URL", "STORAGE_DATABASE_URL", "NEON_POSTGRES_URL"]) expect(databaseUrl({ [name]: at }), name).toBe(at);
    // Never one that skips the pooler, or something that is not a database.
    expect(databaseUrl({ DATABASE_URL_UNPOOLED: at, STORAGE_POSTGRES_URL_NON_POOLING: at, CDN_DATABASE_URL: "https://example.com" })).toBe("");
    expect(databaseUrl({ A_DATABASE_URL: at, DATABASE_URL: `${at}2` })).toBe(`${at}2`);
  });
  it("does not pass Neon's extra settings on to Postgres, which refuses them", () => {
    expect(connectionPlan("postgresql://u:p%40w@ep-x-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require")).toEqual({ url: "postgresql://u:p%40w@ep-x-pooler.ap-southeast-1.aws.neon.tech/neondb", ssl: "verify-full" });
    expect(connectionPlan("postgres://u:p@db.example.com:5432/echo?sslmode=require")).toEqual({ url: "postgres://u:p@db.example.com:5432/echo", ssl: "require" });
    expect(connectionPlan("postgres://u:p@localhost:5432/echo").ssl).toBe(false);
    expect(connectionPlan("postgres://u:p@10.0.0.4/echo?sslmode=disable").ssl).toBe(false);
  });
});

describe("names", () => {
  it("allows names in any script, and turns away fakes, rude words, and web addresses", () => {
    for (const good of ["Maya", "小林", "Li Wei", "José_7", "grape fan", "安妮Annie"]) expect(nameProblem(good), good).toBeNull();
    expect(nameProblem("a")).toBe("name-short");
    expect(nameProblem("x".repeat(21))).toBe("name-long");
    for (const odd of ["visit x.com", "<b>hi</b>", "@maya", "😀😀"]) expect(nameProblem(odd), odd).toBe("name-letters");
    for (const bad of ["Echo", "课猫客服", "4dm1n", "sh1thead", "傻逼"]) expect(nameProblem(bad), bad).toBe("name-not-allowed");
    expect(nameKey("Li  Wei")).toBe(nameKey("li_wei"));
  });
});

describe("accounts", () => {
  it("keeps the password and the recovery code only as hashes, and never sends them back", async () => {
    const maya = await join("Maya");
    const [row] = await sql(`select * from echo_users where id = $1`, [maya.id]);
    expect(String(row!.pass)).toMatch(/^s1\$/);
    expect(JSON.stringify(row)).not.toContain("open sesame");
    expect(JSON.stringify(row)).not.toContain(maya.recovery);
    expect(JSON.stringify(await sql(`select * from echo_sessions`))).not.toContain(maya.token);
    const { body } = await call("home", {}, maya.token);
    expect(JSON.stringify(body)).not.toMatch(/s1\$|recovery|pass/);
  });

  it("refuses a taken name, a short password, and joining without the rules", async () => {
    expect((await call("register", { name: "ma ya", password: "12345678", learning: "zh", agreed: true })).body.error).toBe("name-taken");
    expect((await call("register", { name: "Noor", password: "1234567", learning: "zh", agreed: true })).body.error).toBe("password-short");
    expect((await call("register", { name: "Noor", password: "12345678", learning: "zh" })).body.error).toBe("rules");
  });

  it("signs in, signs out, and says the same for a wrong name and a wrong password", async () => {
    visitor += 1;
    const { body } = await call("login", { name: "MAYA", password: "open sesame" });
    expect(body.me.name).toBe("Maya");
    expect((await call("login", { name: "Maya", password: "wrong one" })).body.error).toBe("wrong-login");
    expect((await call("login", { name: "Nobody here", password: "wrong one" })).body.error).toBe("wrong-login");
    await call("logout", {}, body.token);
    expect((await call("home", {}, body.token)).status).toBe(401);
  });

  it("sets a new password with the recovery code, and signs the old devices out", async () => {
    const kim = await join("Kim");
    expect((await call("recover", { name: "Kim", recovery: "aaaa-bbbb-cccc", password: "brand new one" })).body.error).toBe("wrong-recovery");
    const { body } = await call("recover", { name: "Kim", recovery: kim.recovery.toUpperCase().replaceAll("-", " "), password: "brand new one" });
    expect(body.me.name).toBe("Kim");
    expect((await call("home", {}, kim.token)).status).toBe(401);
    expect((await call("login", { name: "Kim", password: "brand new one" })).status).toBe(200);
  });

  it("slows down someone guessing passwords, then lets them try later", async () => {
    await join("Target");
    const codes: string[] = [];
    for (let i = 0; i < 12; i++) codes.push((await call("login", { name: "Target", password: `guess number ${i}` }, "", `10.9.0.${i}`)).body.error);
    expect(codes.slice(0, 10).every((c) => c === "wrong-login")).toBe(true);
    expect(codes.at(-1)).toBe("slow-down");
    clock += 11 * 60_000;
    expect((await call("login", { name: "Target", password: "open sesame" })).status).toBe(200);
  }, 20_000);

  it("deletes everything about a person when they ask, with their password", async () => {
    const [ana, ben] = [await join("Ana"), await join("Ben")];
    await call("ask", { id: ben.id }, ana.token);
    await call("answer", { id: ana.id, yes: true }, ben.token);
    await call("send", { id: ben.id, game: "pairs", lang: "zh", seed: "abc123", points: 9, ms: 60_000 }, ana.token);
    expect((await call("delete", { password: "nope nope" }, ana.token)).body.error).toBe("wrong-login");
    expect((await call("delete", { password: "open sesame" }, ana.token)).body.ok).toBe(true);
    for (const table of ["echo_users where id", "echo_sessions where user_id", "echo_friends where a", "echo_friends where b", "echo_duels where from_id", "echo_duels where to_id"]) {
      expect(await sql(`select 1 from ${table} = $1`, [ana.id]), table).toEqual([]);
    }
    expect((await call("home", {}, ben.token)).body.friends).toEqual([]);
  });
});

describe("friends", () => {
  it("become friends only when both say yes", async () => {
    const [lin, tom] = [await join("Lin"), await join("Tom")];
    expect((await call("ask", { name: "tom" }, lin.token)).body.sent.map((p: Body) => p.name)).toEqual(["Tom"]);
    expect((await call("home", {}, lin.token)).body.friends).toEqual([]);
    // The one who asked cannot accept for the other.
    expect((await call("answer", { id: tom.id, yes: true }, lin.token)).body.error).toBe("nobody");
    const { body } = await call("answer", { id: lin.id, yes: true }, tom.token);
    expect(body.friends.map((p: Body) => p.name)).toEqual(["Lin"]);
    expect(body.asks).toEqual([]);
    expect((await call("ask", { name: "nobody at all" }, lin.token)).body.error).toBe("nobody");
    expect((await call("ask", { id: lin.id }, lin.token)).body.error).toBe("yourself");
  });

  it("two people who ask each other are friends at once", async () => {
    const [a, b] = [await join("Aki"), await join("Bao")];
    await call("ask", { id: b.id }, a.token);
    expect((await call("ask", { id: a.id }, b.token)).body.friends.map((p: Body) => p.name)).toEqual(["Aki"]);
  });

  it("a block ends the friendship, and looks like nobody is there", async () => {
    const [eve, sam] = [await join("Eve"), await join("Sam")];
    await call("ask", { id: sam.id }, eve.token);
    await call("answer", { id: eve.id, yes: true }, sam.token);
    await call("send", { id: sam.id, game: "ink", lang: "zh", seed: "abc123", points: 5, ms: 9000 }, eve.token);
    const { body } = await call("block", { id: eve.id }, sam.token);
    expect([body.friends, body.duels]).toEqual([[], []]);
    expect((await call("ask", { name: "Sam" }, eve.token)).body.error).toBe("nobody");
    expect((await call("send", { id: sam.id, game: "ink", lang: "zh", seed: "abc123", points: 5, ms: 9000 }, eve.token)).body.error).toBe("nobody");
    expect((await call("home", {}, eve.token)).body.suggest.map((p: Body) => p.name)).not.toContain("Sam");
  });

  it("suggests findable people who learn the same language, closest rating first", async () => {
    const me = await join("Walker", { learning: "en" });
    const near = await join("Near", { learning: "en" });
    const far = await join("Far", { learning: "en" });
    await join("Shy", { learning: "en", findable: false });
    await call("update", { ratingEn: 1400 }, me.token);
    await call("update", { ratingEn: 1390 }, near.token);
    await call("update", { ratingEn: 500 }, far.token);
    expect((await call("home", {}, me.token)).body.suggest.map((p: Body) => p.name)).toEqual(["Near", "Far"]);
  });

  it("hides a name from search after three different people report it", async () => {
    const bad = await join("Trouble", { learning: "en" });
    const watchers = [await join("W one", { learning: "en" }), await join("W two", { learning: "en" }), await join("W three", { learning: "en" })];
    const names = async () => (await call("home", {}, watchers[0]!.token)).body.suggest.map((p: Body) => p.name);
    await call("report", { id: bad.id, reason: "name" }, watchers[0]!.token);
    await call("report", { id: bad.id, reason: "name" }, watchers[0]!.token);
    await call("report", { id: bad.id, reason: "other" }, watchers[1]!.token);
    expect(await names()).toContain("Trouble");
    await call("report", { id: bad.id, reason: "cheating" }, watchers[2]!.token);
    expect(await names()).not.toContain("Trouble");
  });
});

describe("challenges", () => {
  it("hides the score to beat until you have played, then shows both", async () => {
    const [mia, leo] = [await join("Mia"), await join("Leo")];
    await call("ask", { id: leo.id }, mia.token);
    await call("answer", { id: mia.id, yes: true }, leo.token);
    await call("send", { id: leo.id, game: "pairs", lang: "zh", seed: "k3x9pq", points: 17, ms: 60_000 }, mia.token);
    const [waiting] = (await call("home", {}, leo.token)).body.duels;
    expect(waiting).toMatchObject({ game: "pairs", seed: "k3x9pq", from: "them", mine: null, theirs: null, them: { name: "Mia" } });
    // Not under any other name either. The ids and the time are left out, because they can contain a 17.
    expect(Object.keys(waiting).sort()).toEqual(["at", "from", "game", "id", "lang", "mine", "seed", "theirs", "them"]);
    expect(JSON.stringify({ ...waiting, at: "", id: "", them: { ...waiting.them, id: "" } })).not.toContain("17");
    // Only the person it was sent to can play it, and only once.
    expect((await call("play", { duel: waiting.id, points: 20, ms: 60_000 }, mia.token)).body.error).toBe("duel-gone");
    expect((await call("play", { duel: waiting.id, points: 20, ms: 60_000 }, leo.token)).body.duels[0]).toMatchObject({ mine: { points: 20 }, theirs: { points: 17 } });
    expect((await call("play", { duel: waiting.id, points: 90, ms: 60_000 }, leo.token)).body.error).toBe("duel-gone");
    expect((await call("home", {}, mia.token)).body.duels[0]).toMatchObject({ from: "me", mine: { points: 17 }, theirs: { points: 20 }, them: { name: "Leo" } });
  });

  it("matches a stranger's open challenge, for one player only", async () => {
    const [host, first, second] = [await join("Host"), await join("First"), await join("Second")];
    expect((await call("match", { game: "ink", lang: "en" }, first.token)).body.duel).toBeNull();
    await call("send", { game: "ink", lang: "en", seed: "open01", points: 4, ms: 40_000 }, host.token);
    expect((await call("match", { game: "ink", lang: "en" }, host.token)).body.duel).toBeNull();
    const found = (await call("match", { game: "ink", lang: "en" }, first.token)).body.duel;
    expect(found).toMatchObject({ seed: "open01", theirs: null, them: { name: "Host" } });
    expect((await call("match", { game: "ink", lang: "en" }, second.token)).body.duel.id).toBe(found.id);
    expect((await call("play", { duel: found.id, points: 6, ms: 30_000 }, first.token)).status).toBe(200);
    expect((await call("play", { duel: found.id, points: 7, ms: 30_000 }, second.token)).body.error).toBe("duel-gone");
    expect((await call("home", {}, host.token)).body.duels[0]).toMatchObject({ them: { name: "First" }, theirs: { points: 6 } });
  });

  it("turns away scores nobody could make", async () => {
    const cheat = await join("Speedy");
    const send = (more: Body) => call("send", { game: "pairs", lang: "zh", seed: "abc123", points: 10, ms: 60_000, ...more }, cheat.token);
    expect((await send({ points: 9999 })).body.error).toBe("bad-number");
    expect((await send({ points: 10.5 })).body.error).toBe("bad-number");
    expect((await send({ ms: 5 })).body.error).toBe("bad-number");
    expect((await send({ game: "poker" })).body.error).toBe("bad-game");
    expect((await send({ seed: "<script>" })).body.error).toBe("bad-seed");
    expect((await send({ seed: "Coffee & restaurants#k3x9pq" })).status).toBe(200);
  });
});

describe("the front door", () => {
  it("answers a browser's preflight, and refuses what is not a small JSON object", async () => {
    const ask = (init: RequestInit) => handle(new Request("http://test/api/echo", init), { sql, ip: "x" });
    expect((await ask({ method: "OPTIONS" })).status).toBe(204);
    expect((await ask({ method: "GET" })).status).toBe(405);
    expect((await ask({ method: "POST", body: "[1]" })).status).toBe(400);
    expect((await ask({ method: "POST", body: JSON.stringify({ op: "ping", x: "y".repeat(5000) }) })).status).toBe(413);
    expect((await call("home")).status).toBe(401);
    expect((await call("drop tables", {}, (await join("Curious")).token)).body.error).toBe("unknown-op");
  });

  it("only turns a made-up token away, whatever is in it", async () => {
    expect((await call("home", {}, "' or 1=1 --aaaaaaaaaaaaaaaa")).status).toBe(401);
    expect((await call("home", {}, "a".repeat(43))).status).toBe(401);
  });
});
