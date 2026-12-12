// Adds made-up customers and approved workers, to try the app. Run with: npm run db:sample
// The password you type here is used for every sample account.
import { hashPassword } from "../src/password.ts";
import { ask } from "./ask.mjs";
import { connect } from "./connect.mjs";

const password = process.env.SAMPLE_PASSWORD || (await ask("Password for the sample accounts, at least 8 characters (hidden): ", true));
if (password.length < 8) {
  console.error("Use at least 8 characters.");
  process.exit(1);
}

// name, phone, lat, lng, years, languages, skills, about, services: [category, hourly, daily, fixed]
const workers = [
  ["Ramesh Kumar", "9000000001", 13.0418, 80.2341, 9, "Tamil, Hindi, English", "House wiring, fans, inverters", "I carry my own tools and a test meter.", [["electrician", 300, 1800, 500], ["ac", 400, null, 600]]],
  ["Salma Begum", "9000000002", 13.0374, 80.2302, 7, "Tamil, Hindi", "Deep cleaning, daily housework", "Weekly bookings welcome.", [["cleaning", 200, 900, 800]]],
  ["Joseph D'Souza", "9000000003", 13.0475, 80.2409, 11, "English, Tamil", "Leaks, drains, motors, tanks", "Bathroom and kitchen fittings.", [["plumber", 300, 1600, 400]]],
  ["Murugan S", "9000000004", 13.0339, 80.2496, 14, "Tamil", "Doors, wardrobes, shelves", "Made-to-size furniture work.", [["carpenter", 350, 2000, 700]]],
  ["Lakshmi Devi", "9000000005", 13.0562, 80.2211, 3, "Tamil, Telugu", "Sweeping, mopping, laundry", "Mornings preferred.", [["cleaning", 150, 700, 500], ["labour", 150, 700, null]]],
  ["Irfan Pasha", "9000000006", 13.0102, 80.2209, 5, "Tamil, Hindi", "Welding, grills, painting", "Gates, window grills and single rooms.", [["welding", 400, 2000, 900], ["painter", 250, 1400, 1500]]],
];

const sql = connect();
try {
  const hash = hashPassword(password);
  const person = (role, name, phone, lat, lng) => sql`
    insert into ls_users (role, name, phone, email, password, address, city, pin, lat, lng, is_sample)
    values (${role}, ${name}, ${phone}, ${`${phone}@sample.invalid`}, ${hash}, 'T. Nagar', 'Chennai', '600017', ${lat}, ${lng}, true)
    on conflict (phone) do nothing returning id`;
  await person("customer", "Priya Nair", "9000000000", 13.0405, 80.2337);
  for (const [name, phone, lat, lng, years, languages, skills, about, services] of workers) {
    const [u] = await person("worker", name, phone, lat, lng);
    if (!u) continue;
    await sql`insert into ls_workers (user_id, status, online, experience_years, languages, skills, about, days, start_time, end_time, kyc_ref, address_checked, skills_checked)
              values (${u.id}, 'approved', true, ${years}, ${languages}, ${skills}, ${about}, '{0,1,2,3,4,5,6}', '00:00', '23:59', 'SANDBOX-sample', true, true)`;
    for (const [category, hourly, daily, fixed] of services)
      await sql`insert into ls_rates (worker_id, category_id, hourly, daily, fixed)
                select ${u.id}, id, ${hourly}, ${daily}, ${fixed} from ls_categories where id = ${category}`;
  }
  console.log("Sample accounts are ready. Customer: 9000000000. Workers: 9000000001 to 9000000006.");
} finally {
  await sql.end({ timeout: 5 });
}
