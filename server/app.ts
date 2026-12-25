import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { nameKey, nameProblem, tidyName } from "./names.js";
import { SCHEMA } from "./schema.js";

/**
 * Echo community API. One address, one JSON body: { op, ... }. The session token goes in the
 * Authorization header. Runs on Vercel (api/echo.ts) or any Node server (server/node.ts),
 * with any Postgres.
 */
export type Row = Record<string, unknown>;
export type Sql = (text: string, params?: unknown[]) => Promise<Row[]>;
export type Deps = { sql: Sql; ip: string; now?: () => number };

const GAMES: Record<string, { points: number; minMs: number }> = {
  // The most points a game can give, and the least time it can honestly take.
  pairs: { points: 90, minMs: 20_000 },
  families: { points: 12, minMs: 3_000 },
  ink: { points: 7, minMs: 1_500 },
  lesson: { points: 10, minMs: 3_000 },
};
const AVATARS = ["cat", "panda", "rabbit", "fox", "tiger", "duck", "monkey", "bear", "pig", "dragon"];
const REASONS = ["name", "cheating", "other"];
const SESSION_DAYS = 180;
const DUEL_DAYS = 30;
const MAX_FRIENDS = 200;
/** This many different people reporting one name hides it from search until someone looks. */
const REPORTS_TO_HIDE = 3;

class Refuse extends Error {
  constructor(
    public code: string,
    public status = 400,
  ) {
    super(code);
  }
}

const CORS = {
  // The token travels in a header, never in a cookie, so any page may ask.
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-max-age": "86400",
  "cache-control": "no-store",
};

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json; charset=utf-8" } });

const sha = (text: string) => createHash("sha256").update(text).digest("base64url");
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const randomId = (size: number) => Array.from(randomBytes(size * 2), (byte) => (byte < 248 ? ALPHABET[byte % 31] : "")).join("").slice(0, size);

function stretch(secret: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(secret.normalize("NFKC"), salt, 32, { N: 16384, r: 8, p: 1 }, (err, key) => (err ? reject(err) : resolve(key))));
}
async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(16).toString("base64url");
  return `s1$${salt}$${(await stretch(secret, salt)).toString("base64url")}`;
}
async function sameSecret(secret: string, saved: string): Promise<boolean> {
  const [, salt = "", hash = ""] = saved.split("$");
  const want = Buffer.from(hash, "base64url");
  const got = await stretch(secret, salt);
  return want.length === got.length && timingSafeEqual(want, got);
}
/** Compared against when the name is unknown, so a wrong name takes as long as a wrong password. */
const NOBODY = `s1$${"x".repeat(22)}$${"A".repeat(43)}`;

const text = (value: unknown, max: number): string => (typeof value === "string" && value.length <= max ? value : "");
const count = (value: unknown, min: number, max: number): number => {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) throw new Refuse("bad-number");
  return value;
};
const langOf = (value: unknown): "en" | "zh" => {
  if (value !== "en" && value !== "zh") throw new Refuse("bad-language");
  return value;
};
const password = (value: unknown): string => {
  const word = text(value, 200);
  if (word.length < 8) throw new Refuse("password-short");
  return word;
};

let ready: { sql: Sql; done: Promise<void> } | null = null;
function prepare(sql: Sql): Promise<void> {
  if (ready?.sql !== sql) {
    const done = (async () => {
      for (const line of SCHEMA) await sql(line);
    })();
    ready = { sql, done };
    done.catch(() => (ready = null));
  }
  return ready!.done;
}

export async function handle(request: Request, deps: Deps): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return reply({ error: "post-only" }, 405);
  let body: Row;
  try {
    const raw = await request.text();
    if (raw.length > 4000) return reply({ error: "too-big" }, 413);
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("not an object");
    body = value as Row;
  } catch {
    return reply({ error: "bad-json" }, 400);
  }
  try {
    await prepare(deps.sql);
    const token = /^Bearer ([\w-]{20,100})$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? "";
    return reply(await run(String(body.op ?? ""), body, token, deps));
  } catch (err) {
    if (err instanceof Refuse) return reply({ error: err.code }, err.status);
    console.error("echo", err);
    return reply({ error: "server" }, 500);
  }
}

async function run(op: string, body: Row, token: string, { sql, ip, now = Date.now }: Deps): Promise<Row> {
  /** Counts tries in a time window. Addresses are stored only as a hash that changes with the window. */
  async function limit(what: string, who: string, max: number, minutes: number): Promise<void> {
    const slot = Math.floor(now() / (minutes * 60_000));
    const key = sha(`${what}:${slot}:${who}`).slice(0, 24);
    const [row] = await sql(`insert into echo_hits (key, slot, n) values ($1, $2, 1) on conflict (key, slot) do update set n = echo_hits.n + 1 returning n`, [key, Math.floor(now() / 86_400_000)]);
    if (Number(row?.n) > max) throw new Refuse("slow-down", 429);
    if (Math.random() < 0.02) await sql(`delete from echo_hits where slot < $1`, [Math.floor(now() / 86_400_000) - 2]);
  }

  async function open(userId: string): Promise<string> {
    const fresh = randomBytes(32).toString("base64url");
    await sql(`insert into echo_sessions (token, user_id) values ($1, $2)`, [sha(fresh), userId]);
    // Ten devices are plenty. The oldest sign out.
    await sql(`delete from echo_sessions where user_id = $1 and token not in (select token from echo_sessions where user_id = $1 order by created_at desc limit 10)`, [userId]);
    return fresh;
  }

  /* ---------- Without an account ---------- */

  if (op === "ping") return { ok: true };

  if (op === "register") {
    if (body.agreed !== true) throw new Refuse("rules");
    const name = tidyName(text(body.name, 80));
    const problem = nameProblem(name);
    if (problem) throw new Refuse(problem);
    const pass = password(body.password);
    const avatar = AVATARS.includes(body.avatar as string) ? (body.avatar as string) : "cat";
    const learning = langOf(body.learning);
    await limit("register", ip, 6, 60);
    const recovery = [randomId(4), randomId(4), randomId(4)].join("-");
    const id = randomId(12);
    const made = await sql(
      `insert into echo_users (id, name, name_key, pass, recovery, avatar, learning, findable) values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (name_key) do nothing returning id`,
      [id, name, nameKey(name), await hashSecret(pass), await hashSecret(recovery), avatar, learning, body.findable !== false],
    );
    if (made.length === 0) throw new Refuse("name-taken", 409);
    return { token: await open(id), recovery, ...(await home(id)) };
  }

  if (op === "login" || op === "recover") {
    const key = nameKey(text(body.name, 80));
    await limit("login", ip, 30, 10);
    await limit("login-name", key, 10, 10);
    const [user] = await sql(`select id, pass, recovery from echo_users where name_key = $1`, [key]);
    if (op === "login") {
      const ok = await sameSecret(text(body.password, 200), String(user?.pass ?? NOBODY));
      if (!user || !ok) throw new Refuse("wrong-login", 401);
      return { token: await open(String(user.id)), ...(await home(String(user.id))) };
    }
    const pass = password(body.password);
    const given = text(body.recovery, 40).toLowerCase().replace(/[^a-z0-9]/g, "").replace(/(.{4})(?=.)/g, "$1-");
    const ok = await sameSecret(given, String(user?.recovery ?? NOBODY));
    if (!user || !ok) throw new Refuse("wrong-recovery", 401);
    await sql(`update echo_users set pass = $2 where id = $1`, [user.id, await hashSecret(pass)]);
    await sql(`delete from echo_sessions where user_id = $1`, [user.id]);
    return { token: await open(String(user.id)), ...(await home(String(user.id))) };
  }

  /* ---------- Signed in ---------- */

  const [session] = token ? await sql(`select user_id from echo_sessions where token = $1 and created_at > now() - make_interval(days => $2)`, [sha(token), SESSION_DAYS]) : [];
  if (!session) throw new Refuse("signed-out", 401);
  const me = String(session.user_id);
  const them = text(body.id, 20);

  async function home(id: string): Promise<Row> {
    const [user] = await sql(`update echo_users set seen_at = now() where id = $1 returning id, name, avatar, learning, rating_en, rating_zh, streak, findable, hidden`, [id]);
    if (!user) throw new Refuse("signed-out", 401);
    const person = `u.id, u.name, u.avatar, u.learning, u.rating_en, u.rating_zh, u.streak, (u.seen_at > now() - interval '3 days') as active`;
    const ties = await sql(`select ${person}, f.agreed, f.asked_by from echo_friends f join echo_users u on u.id = case when f.a = $1 then f.b else f.a end where f.a = $1 or f.b = $1 order by u.seen_at desc`, [id]);
    const duels = await sql(
      `select d.*, u.name as other_name, u.avatar as other_avatar, u.id as other_id
         from echo_duels d left join echo_users u on u.id = case when d.from_id = $1 then d.to_id else d.from_id end
        where (d.from_id = $1 or d.to_id = $1) and not d.declined and d.created_at > now() - make_interval(days => $2)
        order by coalesce(d.played_at, d.created_at) desc limit 40`,
      [id, DUEL_DAYS],
    );
    const rating = user.learning === "zh" ? "rating_zh" : "rating_en";
    const suggest = await sql(
      `select ${person} from echo_users u
        where u.id <> $1 and u.findable and not u.hidden and u.learning = $2 and u.seen_at > now() - interval '30 days'
          and not exists (select 1 from echo_friends f where (f.a = $1 and f.b = u.id) or (f.b = $1 and f.a = u.id))
          and not exists (select 1 from echo_blocks b where (b.by_id = $1 and b.who_id = u.id) or (b.by_id = u.id and b.who_id = $1))
        order by abs(u.${rating} - $3), u.seen_at desc limit 6`,
      [id, user.learning, user[rating]],
    );
    return {
      me: person_(user, { findable: user.findable }),
      friends: ties.filter((t) => t.agreed).map((t) => person_(t)),
      asks: ties.filter((t) => !t.agreed && t.asked_by !== id).map((t) => person_(t)),
      sent: ties.filter((t) => !t.agreed && t.asked_by === id).map((t) => person_(t)),
      duels: duels.map((d) => duelFor(id, d)),
      suggest: suggest.map((s) => person_(s)),
    };
  }

  async function blocked(a: string, b: string): Promise<boolean> {
    return (await sql(`select 1 from echo_blocks where (by_id = $1 and who_id = $2) or (by_id = $2 and who_id = $1)`, [a, b])).length > 0;
  }
  async function tie(a: string, b: string): Promise<Row | null> {
    const [x, y] = a < b ? [a, b] : [b, a];
    return (await sql(`select * from echo_friends where a = $1 and b = $2`, [x, y]))[0] ?? null;
  }

  switch (op) {
    case "home":
      return home(me);

    case "logout":
      await sql(`delete from echo_sessions where token = $1`, [sha(token)]);
      return { ok: true };

    case "update": {
      const sets: string[] = [];
      const values: unknown[] = [me];
      const set = (column: string, value: unknown) => {
        values.push(value);
        sets.push(`${column} = $${values.length}`);
      };
      if (AVATARS.includes(body.avatar as string)) set("avatar", body.avatar);
      if (body.learning !== undefined) set("learning", langOf(body.learning));
      if (body.ratingEn !== undefined) set("rating_en", count(body.ratingEn, 400, 2400));
      if (body.ratingZh !== undefined) set("rating_zh", count(body.ratingZh, 400, 2400));
      if (body.streak !== undefined) set("streak", count(body.streak, 0, 5000));
      if (typeof body.findable === "boolean") set("findable", body.findable);
      if (sets.length > 0) await sql(`update echo_users set ${sets.join(", ")} where id = $1`, values);
      return home(me);
    }

    case "delete": {
      const [user] = await sql(`select pass from echo_users where id = $1`, [me]);
      await limit("delete", me, 10, 60);
      if (!user || !(await sameSecret(text(body.password, 200), String(user.pass)))) throw new Refuse("wrong-login", 401);
      await sql(`delete from echo_users where id = $1`, [me]);
      return { ok: true };
    }

    case "ask": {
      await limit("ask", me, 40, 60);
      const [user] = them ? await sql(`select id from echo_users where id = $1`, [them]) : await sql(`select id from echo_users where name_key = $1`, [nameKey(text(body.name, 80))]);
      const id = String(user?.id ?? "");
      // Someone who blocked you looks like someone who is not there.
      if (!id || (await blocked(me, id))) throw new Refuse("nobody", 404);
      if (id === me) throw new Refuse("yourself");
      const old = await tie(me, id);
      if (old?.agreed || old?.asked_by === me) return home(me);
      const [mine] = await sql(`select count(*)::int as n from echo_friends where a = $1 or b = $1`, [me]);
      if (Number(mine?.n) >= MAX_FRIENDS) throw new Refuse("too-many-friends");
      const [a, b] = me < id ? [me, id] : [id, me];
      if (old) await sql(`update echo_friends set agreed = true where a = $1 and b = $2`, [a, b]);
      else await sql(`insert into echo_friends (a, b, asked_by) values ($1, $2, $3) on conflict do nothing`, [a, b, me]);
      return home(me);
    }

    case "answer": {
      const old = await tie(me, them);
      if (!old || old.agreed || old.asked_by === me) throw new Refuse("nobody", 404);
      if (body.yes === true) await sql(`update echo_friends set agreed = true where a = $1 and b = $2`, [old.a, old.b]);
      else await sql(`delete from echo_friends where a = $1 and b = $2`, [old.a, old.b]);
      return home(me);
    }

    case "unfriend":
    case "block": {
      const [a, b] = me < them ? [me, them] : [them, me];
      await sql(`delete from echo_friends where a = $1 and b = $2`, [a, b]);
      if (op === "block") {
        if (them === me) throw new Refuse("yourself");
        const [user] = await sql(`select id from echo_users where id = $1`, [them]);
        if (!user) throw new Refuse("nobody", 404);
        await sql(`insert into echo_blocks (by_id, who_id) values ($1, $2) on conflict do nothing`, [me, them]);
        await sql(`update echo_duels set declined = true where played_at is null and ((from_id = $1 and to_id = $2) or (from_id = $2 and to_id = $1))`, [me, them]);
      }
      return home(me);
    }

    case "report": {
      await limit("report", me, 20, 1440);
      const [user] = await sql(`select id, name from echo_users where id = $1`, [them]);
      if (!user || them === me) throw new Refuse("nobody", 404);
      const reason = REASONS.includes(body.reason as string) ? (body.reason as string) : "other";
      await sql(`insert into echo_reports (by_id, who_id, reason, name) values ($1, $2, $3, $4) on conflict (by_id, who_id) do update set reason = $3, name = $4, created_at = now()`, [me, them, reason, user.name]);
      await sql(`update echo_users set hidden = true where id = $1 and (select count(*) from echo_reports where who_id = $1) >= $2`, [them, REPORTS_TO_HIDE]);
      return { ok: true };
    }

    /* ---------- Challenges ---------- */

    case "match": {
      // The oldest open challenge from someone near your rating. Never your own, never twice.
      const lang = langOf(body.lang);
      const game = GAMES[body.game as string] ? (body.game as string) : "";
      if (!game) throw new Refuse("bad-game");
      await limit("match", me, 120, 60);
      const rating = lang === "zh" ? "rating_zh" : "rating_en";
      const [duel] = await sql(
        `select d.*, u.name as other_name, u.avatar as other_avatar, u.id as other_id
           from echo_duels d join echo_users u on u.id = d.from_id
          where d.to_id is null and not d.declined and d.lang = $2 and d.game = $3 and d.from_id <> $1 and not u.hidden
            and d.created_at > now() - interval '14 days'
            and not exists (select 1 from echo_blocks b where (b.by_id = $1 and b.who_id = u.id) or (b.by_id = u.id and b.who_id = $1))
          order by abs(u.${rating} - (select ${rating} from echo_users where id = $1)) / 150, d.created_at limit 1`,
        [me, lang, game],
      );
      return { duel: duel ? duelFor(me, duel) : null };
    }

    case "send": {
      const game = GAMES[body.game as string];
      if (!game) throw new Refuse("bad-game");
      const lang = langOf(body.lang);
      const seed = text(body.seed, 80);
      if (!/^[\p{L}\p{N}&'/ ()+.,#:-]{3,80}$/u.test(seed)) throw new Refuse("bad-seed");
      const points = count(body.points, 0, game.points);
      const ms = count(body.ms, game.minMs, 3_600_000);
      await limit("send", me, 60, 60);
      if (them) {
        if (them === me) throw new Refuse("yourself");
        const [user] = await sql(`select id, findable, hidden from echo_users where id = $1`, [them]);
        if (!user || (await blocked(me, them))) throw new Refuse("nobody", 404);
        if (!(await tie(me, them))?.agreed) {
          if (!user.findable || user.hidden) throw new Refuse("nobody", 404);
          await limit("send-stranger", me, 15, 1440);
        }
      }
      const id = randomId(12);
      await sql(`insert into echo_duels (id, from_id, to_id, game, lang, seed, from_points, from_ms) values ($1, $2, $3, $4, $5, $6, $7, $8)`, [id, me, them || null, body.game, lang, seed, points, ms]);
      return { duelId: id, ...(await home(me)) };
    }

    case "play": {
      const [duel] = await sql(`select * from echo_duels where id = $1`, [text(body.duel, 20)]);
      if (!duel || duel.from_id === me || duel.declined || (duel.to_id !== null && duel.to_id !== me) || duel.played_at !== null) throw new Refuse("duel-gone", 404);
      if (await blocked(me, String(duel.from_id))) throw new Refuse("duel-gone", 404);
      const game = GAMES[String(duel.game)]!;
      const done = await sql(`update echo_duels set to_id = $2, to_points = $3, to_ms = $4, played_at = now() where id = $1 and played_at is null and (to_id is null or to_id = $2) returning id`, [
        duel.id,
        me,
        count(body.points, 0, game.points),
        count(body.ms, game.minMs, 3_600_000),
      ]);
      // Two people can open the same open challenge. The first to finish has it.
      if (done.length === 0) throw new Refuse("duel-gone", 404);
      return home(me);
    }

    case "decline":
      await sql(`update echo_duels set declined = true where id = $1 and to_id = $2 and played_at is null`, [text(body.duel, 20), me]);
      return home(me);
  }
  throw new Refuse("unknown-op");
}

function person_(row: Row, more: Row = {}): Row {
  return { id: row.id, name: row.name, avatar: row.avatar, learning: row.learning, ratingEn: Number(row.rating_en), ratingZh: Number(row.rating_zh), streak: Number(row.streak), active: row.active === true, ...more };
}

/** A duel from one side. The other result stays hidden until this side has played. */
function duelFor(me: string, d: Row): Row {
  const mineIsFrom = d.from_id === me;
  const from = { points: Number(d.from_points), ms: Number(d.from_ms) };
  const to = d.to_points === null || d.to_points === undefined ? null : { points: Number(d.to_points), ms: Number(d.to_ms) };
  const mine = mineIsFrom ? from : to;
  return {
    id: d.id,
    game: d.game,
    lang: d.lang,
    seed: d.seed,
    from: mineIsFrom ? "me" : "them",
    them: d.other_id ? { id: d.other_id, name: d.other_name, avatar: d.other_avatar } : null,
    mine,
    theirs: mine ? (mineIsFrom ? to : from) : null,
    at: new Date(d.created_at as string).toISOString(),
  };
}
