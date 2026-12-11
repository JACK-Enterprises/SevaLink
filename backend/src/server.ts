// The SevaLink API. The frontend passes every /api/... request here.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { Side } from "../shared/job-types.ts";
import { db } from "./db.ts";
import { act, RuleError, snapshot } from "./job.ts";

const port = Number(process.env.API_PORT) || 4000;
// Reachable from this computer only, because there is no login yet.
const host = process.env.API_HOST || "127.0.0.1";

const send = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
};

const side = (v: unknown): Side => (v === "worker" ? "worker" : "client");

const code = (err: unknown) => (err as { code?: string }).code;

async function readJson(req: IncomingMessage) {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 10_000) throw new RuleError("That is too long.");
  }
  try {
    return JSON.parse(text) ?? {};
  } catch {
    throw new RuleError("Send JSON.");
  }
}

async function health(res: ServerResponse) {
  const sql = db();
  if (!sql) return send(res, 200, { database: "not set up" });
  try {
    await sql`select 1 from bookings limit 1`;
    send(res, 200, { database: "connected" });
  } catch (err) {
    console.error("Database error:", (err as Error).message);
    send(res, 200, { database: code(err) === "42P01" ? "tables missing" : "unreachable" });
  }
}

async function catalog(res: ServerResponse) {
  const sql = db();
  if (!sql) return send(res, 200, { source: "sample" });
  const workers = await sql`
    select w.id, w.name, w.rating::float as rating, w.jobs_done as jobs, w.distance_km::float as km, w.eta_min as "etaMin",
           w.visit_rate as rate, w.experience_years as years, w.languages, w.hours, w.police_checked as "policeChecked",
           w.available_today as "availableToday", w.about, array[w.lat, w.lng] as pos,
           array(select category_id from worker_categories c where c.worker_id = w.id order by category_id desc) as categories
    from workers w order by w.distance_km`;
  const reviews = await sql`
    select worker_id as "workerId", author as by, stars, comment as text,
           to_char(created_at at time zone 'Asia/Kolkata', 'DD Mon YYYY') as "when"
    from reviews order by created_at desc limit 100`;
  send(res, 200, { source: "database", workers, reviews });
}

async function job(req: IncomingMessage, res: ServerResponse, url: URL) {
  const sql = db();
  if (req.method === "GET") {
    if (!sql) return send(res, 200, { source: "sample" });
    return send(res, 200, { source: "database", job: await snapshot(sql, side(url.searchParams.get("as"))) });
  }
  if (!sql) return send(res, 503, { error: "No database is set up." });
  // A JSON content type cannot be sent by another website without permission.
  if (!req.headers["content-type"]?.startsWith("application/json")) return send(res, 415, { error: "Send JSON." });
  const { as, action } = await readJson(req);
  if (!action) throw new RuleError("Unknown action.");
  const who = side(as);
  const ok = await act(sql, who, action);
  send(res, 200, { source: "database", ok, job: await snapshot(sql, who) });
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/api/health" && req.method === "GET") return await health(res);
    if (url.pathname === "/api/catalog" && req.method === "GET") return await catalog(res);
    if (url.pathname === "/api/job" && (req.method === "GET" || req.method === "POST")) return await job(req, res, url);
    send(res, 404, { error: "Not found." });
  } catch (err) {
    if (err instanceof RuleError) return send(res, 409, { error: err.message });
    console.error("Database error:", (err as Error).message);
    send(res, 503, { error: code(err) === "42P01" ? "The database has no tables yet. Run: npm run db:setup" : "The database could not be reached." });
  }
}).listen(port, host, () => console.log(`API ready on http://${host}:${port}`));
