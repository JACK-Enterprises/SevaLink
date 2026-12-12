// The database connection for the setup scripts.
import postgres from "postgres";

export function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is missing. Copy backend/.env.example to backend/.env.local and fill it in.");
    process.exit(1);
  }
  const password = process.env.DATABASE_PASSWORD || decodeURIComponent(new URL(url).password);
  if (!password) {
    console.error("No database password. Run: npm run db:connect");
    process.exit(1);
  }
  const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  return postgres(url, { password, ssl: local ? false : "require", max: 1, prepare: false, connect_timeout: 15, onnotice: () => {} });
}
