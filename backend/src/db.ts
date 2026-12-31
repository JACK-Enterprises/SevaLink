// The database connection.
import postgres from "postgres";
import { databaseSettings } from "./database-url.ts";

export type Sql = ReturnType<typeof postgres>;
export type Tx = postgres.TransactionSql;
const store = globalThis as unknown as { laboursathiSql?: Sql };

function settings() {
  const s = databaseSettings();
  return "problem" in s ? null : s;
}

/** Why there is no database, in words that are safe to print. Empty when it is set up. */
export function databaseProblem() {
  const s = databaseSettings();
  return "problem" in s ? s.problem : "";
}

/** null means no database is set up. */
export function db(): Sql | null {
  const s = settings();
  if (!s) return null;
  store.laboursathiSql ??= postgres(s.url, {
    password: s.password,
    ssl: "require",
    max: Number(process.env.DATABASE_POOL) || 5,
    prepare: false, // required by Supabase's connection pooler
    connect_timeout: 10,
    onnotice: () => {},
    // The test run keeps its data in a schema of its own, away from the real tables.
    ...(process.env.DB_SCHEMA ? { connection: { search_path: process.env.DB_SCHEMA } } : {}),
  });
  return store.laboursathiSql;
}

/** Key for completion codes and for hiding bank details. */
export const appSecret = () => process.env.APP_SECRET || process.env.OTP_SECRET || settings()?.password || "";
