import { handle } from "../server/app.js";
import { connect, databaseUrl } from "../server/db.js";

/** Vercel function: https://<site>/api/echo. Without a database it says so, and the app keeps to challenge codes. */
async function answer(request: Request): Promise<Response> {
  const url = databaseUrl();
  if (!url && request.method === "POST") {
    return new Response(JSON.stringify({ error: "closed" }), { status: 503, headers: { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" } });
  }
  const ip = (request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "unknown";
  return handle(request, { sql: url ? connect(url) : async () => [], ip });
}

export const POST = answer;
export const OPTIONS = answer;
