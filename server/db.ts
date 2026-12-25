import postgres from "postgres";
import type { Row, Sql } from "./app.js";

/** The address Vercel's Neon or Supabase integration sets, or your own. */
export function databaseUrl(env: Record<string, string | undefined> = process.env): string {
  const usual = env.DATABASE_URL || env.POSTGRES_URL;
  if (usual) return usual;
  // Vercel's connect screen has a "prefix" box, which makes STORAGE_DATABASE_URL and the like.
  const name = Object.keys(env)
    .sort()
    .find((key) => /_(?:DATABASE|POSTGRES)_URL$/.test(key) && /^postgres(?:ql)?:\/\//.test(env[key] ?? ""));
  return (name && env[name]) || "";
}

/**
 * How to reach a database. The driver sends every unknown part of the address to the database
 * as a setting, and Postgres refuses `channel_binding`, which Neon puts in its addresses. So the
 * part after the ? is read here and not passed on.
 */
export function connectionPlan(url: string): { url: string; ssl: false | "require" | "verify-full" } {
  const [base, query = ""] = url.split("?", 2) as [string, string?];
  const host = /@([^/:]+)/.exec(base)?.[1] ?? "";
  const off = /^(?:localhost|127\.0\.0\.1)$/.test(host) || new URLSearchParams(query).get("sslmode") === "disable";
  // Neon has a public certificate, so its name is checked. Other hosts often sign their own.
  return { url: base, ssl: off ? false : host.endsWith(".neon.tech") ? "verify-full" : "require" };
}

let shared: { url: string; sql: Sql } | null = null;

export function connect(url: string): Sql {
  if (shared?.url === url) return shared.sql;
  const plan = connectionPlan(url);
  // One connection for each function instance. Poolers do not keep prepared statements.
  const client = postgres(plan.url, { max: 1, idle_timeout: 20, connect_timeout: 10, prepare: false, ssl: plan.ssl, onnotice: () => undefined });
  const sql: Sql = async (text, params = []) => (await client.unsafe(text, params as never[])) as unknown as Row[];
  shared = { url, sql };
  return sql;
}
