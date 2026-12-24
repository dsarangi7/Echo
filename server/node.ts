import { createServer } from "node:http";
import { handle, type Sql } from "./app.js";
import { connect, databaseUrl } from "./db.js";

/**
 * The same API as a plain Node server, for a host outside Vercel (Alibaba Cloud or Tencent
 * Cloud, for example) and for trying it on your own computer:
 *
 *   npm run server                     a throw-away database in memory
 *   DATABASE_URL=postgres://… npm run server
 */
async function database(): Promise<Sql> {
  const url = databaseUrl();
  if (url) return connect(url);
  const { PGlite } = await import("@electric-sql/pglite");
  const db = await PGlite.create();
  console.log("No DATABASE_URL: using a database in memory. Everything is gone when this stops.");
  return async (text, params = []) => (await db.query<Record<string, unknown>>(text, params)).rows;
}

const sql = await database();
const port = Number(process.env.PORT ?? 8787);
createServer((req, res) => {
  const parts: Buffer[] = [];
  let size = 0;
  req.on("data", (part: Buffer) => {
    size += part.length;
    if (size > 10_000) req.destroy();
    else parts.push(part);
  });
  req.on("end", () => {
    void (async () => {
      const request = new Request(`http://localhost${req.url ?? "/"}`, {
        method: req.method,
        headers: { authorization: req.headers.authorization ?? "", "content-type": "application/json" },
        body: req.method === "POST" ? Buffer.concat(parts).toString("utf8") : undefined,
      });
      // Behind a proxy that sets x-forwarded-for, start with TRUST_PROXY=1.
      const forwarded = process.env.TRUST_PROXY === "1" ? String(req.headers["x-forwarded-for"] ?? "").split(",")[0]!.trim() : "";
      const response = await handle(request, { sql, ip: forwarded || req.socket.remoteAddress || "unknown" });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    })().catch(() => {
      res.writeHead(500).end();
    });
  });
}).listen(port, () => console.log(`Echo community API on http://localhost:${port}/api/echo`));
