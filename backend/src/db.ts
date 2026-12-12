// The database connection.
import postgres from "postgres";

export type Sql = ReturnType<typeof postgres>;
export type Tx = postgres.TransactionSql;
const store = globalThis as unknown as { laboursathiSql?: Sql };

function settings() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const parsed = new URL(url);
  const password = process.env.DATABASE_PASSWORD || decodeURIComponent(parsed.password);
  return password ? { url, password, local: ["localhost", "127.0.0.1"].includes(parsed.hostname) } : null;
}

/** null means no database is set up. */
export function db(): Sql | null {
  const s = settings();
  if (!s) return null;
  store.laboursathiSql ??= postgres(s.url, {
    password: s.password,
    ssl: s.local ? false : "require",
    max: Number(process.env.DATABASE_POOL) || 5,
    prepare: false, // required by Supabase's connection pooler
    connect_timeout: 10,
    onnotice: () => {},
  });
  return store.laboursathiSql;
}

/** Key for completion codes and for hiding bank details. */
export const appSecret = () => process.env.APP_SECRET || process.env.OTP_SECRET || settings()?.password || "";
