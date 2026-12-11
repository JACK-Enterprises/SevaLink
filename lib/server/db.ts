// Server only. Imported by route handlers, never by screens.
import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;
const store = globalThis as unknown as { sevalinkSql?: Sql };

function settings() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const parsed = new URL(url);
  const password = process.env.DATABASE_PASSWORD || decodeURIComponent(parsed.password);
  return password ? { url, password, local: ["localhost", "127.0.0.1"].includes(parsed.hostname) } : null;
}

/** null means no database is set up, and the app runs on sample data. */
export function db(): Sql | null {
  const s = settings();
  if (!s) return null;
  store.sevalinkSql ??= postgres(s.url, {
    password: s.password,
    ssl: s.local ? false : "require",
    max: Number(process.env.DATABASE_POOL) || 5,
    prepare: false, // required by Supabase's connection pooler
    connect_timeout: 10,
  });
  return store.sevalinkSql;
}

/** Key for deriving completion codes, so codes are never stored. */
export const otpSecret = () => process.env.OTP_SECRET || settings()?.password || "";
