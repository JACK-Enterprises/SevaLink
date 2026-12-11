import { db } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const sql = db();
  if (!sql) return Response.json({ database: "not set up" });
  try {
    await sql`select 1 from bookings limit 1`;
    return Response.json({ database: "connected" });
  } catch (err) {
    console.error("Database error:", (err as Error).message);
    const missing = (err as { code?: string }).code === "42P01";
    return Response.json({ database: missing ? "tables missing" : "unreachable" });
  }
}
