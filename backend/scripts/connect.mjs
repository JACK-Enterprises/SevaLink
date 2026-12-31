// The database connection for the setup scripts.
import postgres from "postgres";
import { databaseSettings } from "../src/database-url.ts";

export function connect() {
  const s = databaseSettings();
  if ("problem" in s) {
    console.error(s.problem);
    process.exit(1);
  }
  return postgres(s.url, {
    password: s.password, ssl: "require", max: 1, prepare: false, connect_timeout: 15, onnotice: () => {},
    ...(process.env.DB_SCHEMA ? { connection: { search_path: process.env.DB_SCHEMA } } : {}),
  });
}
