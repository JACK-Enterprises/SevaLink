// Creates the tables and sample data. Run with: npm run db:setup
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is missing. Copy backend/.env.example to backend/.env.local and fill it in.");
  process.exit(1);
}
const password = process.env.DATABASE_PASSWORD || decodeURIComponent(new URL(url).password);
if (!password) {
  console.error("No database password. Open backend/.env.local and type it after DATABASE_PASSWORD=");
  process.exit(1);
}

const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
const sql = postgres(url, { password, ssl: local ? false : "require", max: 1, prepare: false, connect_timeout: 15, onnotice: () => {} });

try {
  for (const file of ["schema.sql", "seed.sql"]) {
    await sql.unsafe(await readFile(new URL(`../db/${file}`, import.meta.url), "utf8"));
    console.log(`Done: db/${file}`);
  }
  const [{ count }] = await sql`select count(*)::int as count from workers`;
  console.log(`Database is ready. ${count} sample workers.`);
} catch (err) {
  console.error(`Could not set up the database: ${err.message}`);
  if (/ENOTFOUND|ENETUNREACH|ETIMEDOUT|CONNECT_TIMEOUT/.test(`${err.code} ${err.message}`))
    console.error("If your network has no IPv6, use the 'Session pooler' connection string from Supabase > Connect.");
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
