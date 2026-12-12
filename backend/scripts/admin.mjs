// Creates an admin account, or gives an existing admin a new password. Run with: npm run admin:create
import { hashPassword } from "../src/password.ts";
import { ask } from "./ask.mjs";
import { connect } from "./connect.mjs";

const phone = (process.env.ADMIN_PHONE || (await ask("Admin mobile number (10 digits): "))).trim();
const name = (process.env.ADMIN_NAME || (process.env.ADMIN_PHONE ? "Admin" : await ask("Admin name: "))).trim() || "Admin";
const password = process.env.ADMIN_PASSWORD || (await ask("Admin password, at least 10 characters (hidden): ", true));
if (!/^[6-9]\d{9}$/.test(phone) || password.length < 10) {
  console.error("Use a 10-digit mobile number and a password of at least 10 characters.");
  process.exit(1);
}

const sql = connect();
try {
  const [row] = await sql`
    insert into ls_users (role, name, phone, password) values ('admin', ${name}, ${phone}, ${hashPassword(password)})
    on conflict (phone) do update set password = excluded.password, name = excluded.name where ls_users.role = 'admin'
    returning id`;
  if (row) console.log("Admin account is ready. Log in with that number and password.");
  else {
    console.error("That number already belongs to a customer or worker. Use another number.");
    process.exitCode = 1;
  }
} finally {
  await sql.end({ timeout: 5 });
}
