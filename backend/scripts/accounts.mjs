// One customer, one approved worker and one admin to try the app with. Run with: npm run db:accounts
// Passwords are random and written to TEST-ACCOUNTS.local.txt, which git ignores. Run again for new ones.
//   npm run db:accounts -- --off      closes these accounts
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { hashPassword } from "../src/password.ts";
import { connect } from "./connect.mjs";

const file = fileURLToPath(new URL("../../TEST-ACCOUNTS.local.txt", import.meta.url));
const accounts = [
  { role: "customer", name: "Test Customer", phone: "9000000011" },
  { role: "worker", name: "Test Worker", phone: "9000000012" },
  { role: "admin", name: "Test Admin", phone: "9000000013" },
];
// Where the test accounts live, so they are near each other. Change with LAT and LNG.
const lat = Number(process.env.LAT) || 13.0418;
const lng = Number(process.env.LNG) || 80.2341;
const off = process.argv.includes("--off");

const sql = connect();
try {
  const taken = await sql`select phone from ls_users where phone in ${sql(accounts.map((a) => a.phone))} and not is_sample`;
  if (taken.length) throw new Error(`${taken.map((t) => t.phone).join(", ")} already belongs to someone else. Nothing was changed.`);

  if (off) {
    const gone = await sql`update ls_users set blocked = true, password = null where phone in ${sql(accounts.map((a) => a.phone))} returning id`;
    if (gone.length) await sql`delete from ls_sessions where user_id in ${sql(gone.map((g) => g.id))}`;
    console.log(`Closed ${gone.length} test accounts.`);
  } else {
    for (const a of accounts) a.password = randomBytes(9).toString("base64url");
    await sql.begin(async (tx) => {
      for (const a of accounts) {
        const home = a.role === "admin" ? ["", "", "", null, null] : ["T. Nagar", "Chennai", "600017", lat, lng];
        const [u] = await tx`
          insert into ls_users (role, name, phone, email, password, address, city, pin, lat, lng, location_verified, is_sample)
          values (${a.role}, ${a.name}, ${a.phone}, ${`${a.phone}@sample.invalid`}, ${hashPassword(a.password)}, ${home[0]}, ${home[1]}, ${home[2]}, ${home[3]}, ${home[4]}, ${a.role !== "admin"}, true)
          on conflict (phone) do update set password = excluded.password, blocked = false
          returning id`;
        if (a.role !== "worker") continue;
        await tx`
          insert into ls_workers (user_id, status, online, experience_years, languages, skills, about, days, start_time, end_time, kyc_ref, address_checked, skills_checked)
          values (${u.id}, 'approved', true, 5, 'Tamil, English', 'Wiring, fans, taps and small repairs', 'Test account.', '{0,1,2,3,4,5,6}', '00:00', '23:59', 'SAMPLE', true, true)
          on conflict (user_id) do nothing`;
        for (const [category, hourly, daily, fixed] of [["electrician", 300, 1800, 500], ["plumber", 300, 1600, 400]])
          await tx`insert into ls_rates (worker_id, category_id, hourly, daily, fixed)
                   select ${u.id}, id, ${hourly}, ${daily}, ${fixed} from ls_categories where id = ${category} on conflict do nothing`;
      }
    });
    const lines = accounts.map((a) => `${a.role.padEnd(9)} mobile ${a.phone}   password ${a.password}`);
    await writeFile(file, `LabourSathi test accounts. Keep this file private. Log in at /login.\n\n${lines.join("\n")}\n`);
    console.log(`Three accounts are ready. Their passwords are in ${file}`);
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
