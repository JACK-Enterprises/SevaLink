// Creates the tables, service categories and settings. Run with: npm run db:setup
import { readFile } from "node:fs/promises";
import { connect } from "./connect.mjs";

const sql = connect();
try {
  for (const file of ["schema.sql", "seed.sql"]) {
    await sql.unsafe(await readFile(new URL(`../db/${file}`, import.meta.url), "utf8"));
    console.log(`Done: db/${file}`);
  }
  const [{ count }] = await sql`select count(*)::int as count from ls_categories`;
  console.log(`Database is ready. ${count} service categories.`);
} catch (err) {
  console.error(`Could not set up the database: ${err.message}`);
  if (/ENOTFOUND|ENETUNREACH|ETIMEDOUT|CONNECT_TIMEOUT/.test(`${err.code} ${err.message}`))
    console.error("Check the project is not paused. If your network has no IPv6, use the 'Session pooler' string from Supabase > Connect.");
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
