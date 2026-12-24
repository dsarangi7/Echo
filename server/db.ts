import postgres from "postgres";
import type { Row, Sql } from "./app.js";

/** The address Vercel's Neon or Supabase integration sets, or your own. */
export function databaseUrl(env: Record<string, string | undefined> = process.env): string {
  return env.DATABASE_URL || env.POSTGRES_URL || env.ECHO_DATABASE_URL || "";
}

let shared: { url: string; sql: Sql } | null = null;

export function connect(url: string): Sql {
  if (shared?.url === url) return shared.sql;
  const local = /@(?:localhost|127\.0\.0\.1)/.test(url);
  // One connection for each function instance. Poolers do not keep prepared statements.
  const client = postgres(url, { max: 1, idle_timeout: 20, connect_timeout: 10, prepare: false, ssl: local ? false : "require", onnotice: () => undefined });
  const sql: Sql = async (text, params = []) => (await client.unsafe(text, params as never[])) as unknown as Row[];
  shared = { url, sql };
  return sql;
}
