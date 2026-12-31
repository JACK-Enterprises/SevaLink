// The only place the database address comes from: DATABASE_URL, which must point at Supabase.
// Messages from here never include the address itself, so it cannot end up in a log.

/** Returns the settings, or says why they cannot be used. */
export function databaseSettings(): { url: string; password: string } | { problem: string } {
  const url = process.env.DATABASE_URL;
  if (!url) return { problem: "DATABASE_URL is missing. Put your Supabase connection string in backend/.env." };
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { problem: "DATABASE_URL is not a valid connection string." };
  }
  if (!/^postgres(ql)?:$/.test(parsed.protocol) || !/\.supabase\.(co|com)$/.test(parsed.hostname))
    return { problem: "DATABASE_URL is not a Supabase address." };
  // Some hosts keep the password apart from the address.
  const password = decodeURIComponent(parsed.password) || process.env.DATABASE_PASSWORD || "";
  return password ? { url, password } : { problem: "DATABASE_URL has no password in it." };
}
