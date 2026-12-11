import { db } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const sql = db();
  if (!sql) return Response.json({ source: "sample" });
  try {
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
    return Response.json({ source: "database", workers, reviews });
  } catch (err) {
    console.error("Database error:", (err as Error).message);
    return Response.json({ error: "The database could not be reached." }, { status: 503 });
  }
}
