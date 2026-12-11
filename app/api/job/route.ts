import { db } from "@/lib/server/db";
import { act, RuleError, snapshot } from "@/lib/server/job";
import type { Side } from "@/lib/job-types";

const side = (v: unknown): Side => (v === "worker" ? "worker" : "client");

const fail = (err: unknown) => {
  if (err instanceof RuleError) return Response.json({ error: err.message }, { status: 409 });
  console.error("Database error:", (err as Error).message);
  const missing = (err as { code?: string }).code === "42P01";
  return Response.json({ error: missing ? "The database has no tables yet. Run: npm run db:setup" : "The database could not be reached." }, { status: 503 });
};

export async function GET(req: Request) {
  const sql = db();
  if (!sql) return Response.json({ source: "sample" });
  try {
    return Response.json({ source: "database", job: await snapshot(sql, side(new URL(req.url).searchParams.get("as"))) });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: Request) {
  const sql = db();
  if (!sql) return Response.json({ error: "No database is set up." }, { status: 503 });
  // A JSON content type cannot be sent by another website without permission.
  if (!req.headers.get("content-type")?.startsWith("application/json")) return Response.json({ error: "Send JSON." }, { status: 415 });
  try {
    const { as, action } = await req.json();
    const who = side(as);
    const ok = await act(sql, who, action);
    return Response.json({ source: "database", ok, job: await snapshot(sql, who) });
  } catch (err) {
    return fail(err);
  }
}
