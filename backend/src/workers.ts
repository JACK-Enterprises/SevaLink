// Categories, finding workers, and a worker's own profile.
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { appSecret, type Sql } from "./db.ts";
import { coords, int, log, must, notify, phone, text, type Body } from "./rules.ts";
import { live } from "./sms.ts";
import { UNITS, type MyWorker, type Rate, type User, type WorkerCard, type WorkerDetail } from "../shared/types.ts";

export const categoryRows = (sql: Sql, all = false) => sql`
  select id, name, hint, icon, active,
         min_hourly as "minHourly", max_hourly as "maxHourly", min_daily as "minDaily", max_daily as "maxDaily",
         min_fixed as "minFixed", max_fixed as "maxFixed"
  from ls_categories ${all ? sql`` : sql`where active`} order by sort, name`;

export async function catalog(sql: Sql, me: User | null) {
  const announcements = await sql`
    select id::int, title, body, audience, active from ls_announcements
    where active and audience in ('all', ${me?.role ?? "all"}) order by id desc limit 3`;
  const s = await sql`select key, value from ls_settings`;
  const set = Object.fromEntries(s.map((r) => [r.key, r.value]));
  const fees = { customer: set.customer_fee_percent ?? 1, worker: set.worker_fee_percent ?? 1, cash: set.cash_allowed === 1 };
  return { categories: await categoryRows(sql), announcements, fees };
}

/** Is the worker inside their own working days and hours right now (India time)? */
const openNow = (days: number[], start: string, end: string) => {
  const now = new Date(Date.now() + 5.5 * 3600_000); // IST has no daylight saving
  const time = now.toISOString().slice(11, 16);
  return days.includes(now.getUTCDay()) && (start <= end ? time >= start && time <= end : time >= start || time <= end);
};

export const distance = (a: [number, number], b: [number, number]) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10;
};

/** Approved workers only. Never returns phone numbers, street addresses or exact coordinates. */
async function cards(sql: Sql, me: User | null, at: [number, number] | null, only?: string) {
  const rows = await sql`
    select u.id, u.name, u.photo_id, u.city, u.lat, u.lng, w.about, w.skills, w.experience_years, w.languages, w.online,
           w.days, w.start_time, w.end_time, w.kyc_ref, w.address_checked, w.skills_checked, w.police_checked,
           coalesce((select round(avg(stars), 1) from ls_reviews r where r.subject_id = u.id and r.by_role = 'customer' and not r.hidden), 0)::float as rating,
           (select count(*) from ls_reviews r where r.subject_id = u.id and r.by_role = 'customer' and not r.hidden)::int as reviews,
           (select count(*) from ls_bookings b where b.worker_id = u.id and b.state = 'completed')::int as jobs,
           coalesce((select json_agg(json_build_object('categoryId', t.category_id, 'hourly', t.hourly, 'daily', t.daily, 'fixed', t.fixed))
                     from ls_rates t join ls_categories c on c.id = t.category_id and c.active where t.worker_id = u.id), '[]') as rates,
           exists(select 1 from ls_favourites f where f.worker_id = u.id and f.customer_id = ${me?.id ?? null}) as favourite
    from ls_workers w join ls_users u on u.id = w.user_id
    where w.status = 'approved' and not u.blocked ${only ? sql`and u.id = ${only}` : sql``}`;
  return rows.map((r) => {
    const exact = r.lat == null ? null : ([r.lat, r.lng] as [number, number]);
    const card: WorkerCard = {
      id: r.id, name: r.name, photoId: r.photo_id, city: r.city, about: r.about, skills: r.skills,
      years: r.experience_years, languages: r.languages, online: r.online,
      availableNow: r.online && openNow(r.days, r.start_time, r.end_time),
      rating: r.rating, reviews: r.reviews, jobs: r.jobs,
      km: at && exact ? distance(at, exact) : null,
      pos: exact ? [Math.round(exact[0] * 500) / 500, Math.round(exact[1] * 500) / 500] : null, // about 200 m
      rates: r.rates, favourite: r.favourite,
      badges: { id: Boolean(r.kyc_ref), address: r.address_checked, skills: r.skills_checked, police: r.police_checked },
    };
    return { card, row: r };
  });
}

const lowest = (rates: Rate[], cat: string) => {
  const all = rates.filter((r) => !cat || r.categoryId === cat).flatMap((r) => [r.hourly, r.daily, r.fixed]);
  const set = all.filter((n): n is number => n != null);
  return set.length ? Math.min(...set) : 0;
};

/** Best match: availability, rating, experience, distance, price and checked skills together. */
const score = (w: WorkerCard, cheapest: number, price: number) =>
  (w.availableNow ? 3 : 0) +
  (w.reviews ? w.rating : 3.5) +
  Math.min(w.years, 10) / 5 +
  (w.km == null ? 0 : Math.max(0, 3 - w.km / 3)) +
  (price ? (2 * cheapest) / price : 0) +
  (w.badges.skills ? 1 : 0);

export async function searchWorkers(sql: Sql, me: User | null, q: URLSearchParams) {
  const at = coords(q.get("lat"), q.get("lng")) ?? (me?.lat != null ? ([me.lat, me.lng!] as [number, number]) : null);
  const cat = q.get("cat") ?? "";
  const words = (q.get("q") ?? "").trim().toLowerCase().slice(0, 60);
  const radius = Number(q.get("radius")) || 0;
  const sort = q.get("sort") ?? "match";
  const names = new Map((await categoryRows(sql)).map((c) => [c.id as string, c.name as string]));

  const list = (await cards(sql, me, at))
    .map((x) => x.card)
    .filter((w) => w.rates.length)
    .filter((w) => !cat || w.rates.some((r) => r.categoryId === cat))
    .filter((w) => !radius || w.km == null || w.km <= radius)
    .filter((w) => q.get("now") !== "1" || w.availableNow)
    .filter((w) => q.get("fav") !== "1" || w.favourite)
    .filter((w) => !words || `${w.name} ${w.city} ${w.skills} ${w.about} ${w.rates.map((r) => names.get(r.categoryId)).join(" ")}`.toLowerCase().includes(words));

  const prices = list.map((w) => lowest(w.rates, cat)).filter(Boolean);
  const cheapest = prices.length ? Math.min(...prices) : 0;
  const by: Record<string, (w: WorkerCard) => number> = {
    match: (w) => -score(w, cheapest, lowest(w.rates, cat)),
    near: (w) => w.km ?? 1e9,
    rating: (w) => -w.rating,
    price: (w) => lowest(w.rates, cat),
    experience: (w) => -w.years,
  };
  const key = by[sort] ?? by.match;
  return list.sort((a, b) => key(a) - key(b) || a.name.localeCompare(b.name)).slice(0, 100);
}

const portfolioRows = (sql: Sql, id: string) =>
  sql`select id, caption from ls_files where owner_id = ${id} and kind = 'portfolio' order by created_at desc limit 12`;

export async function workerDetail(sql: Sql, me: User | null, id: string): Promise<WorkerDetail> {
  must(/^[0-9a-f-]{36}$/.test(id), "That worker was not found.", 404);
  const at = me?.lat != null ? ([me.lat, me.lng!] as [number, number]) : null;
  const [found] = await cards(sql, me, at, id);
  must(found, "That worker was not found.", 404);
  const reviewList = await sql`
    select r.id::int, split_part(u.name, ' ', 1) as by, r.stars, r.comment, to_char(r.created_at at time zone 'Asia/Kolkata', 'DD Mon YYYY') as "when"
    from ls_reviews r join ls_users u on u.id = r.author_id
    where r.subject_id = ${id} and r.by_role = 'customer' and not r.hidden order by r.id desc limit 30`;
  return {
    ...found.card, days: found.row.days, start: found.row.start_time, end: found.row.end_time,
    reviewList: reviewList as unknown as WorkerDetail["reviewList"],
    portfolio: (await portfolioRows(sql, id)) as unknown as WorkerDetail["portfolio"],
  };
}

export async function setFavourite(sql: Sql, me: User, body: Body) {
  const id = text(body.workerId, 36, "a worker");
  must(/^[0-9a-f-]{36}$/.test(id), "That worker was not found.", 404);
  if (body.on === true)
    await sql`insert into ls_favourites (customer_id, worker_id)
              select ${me.id}, user_id from ls_workers where user_id = ${id} and status = 'approved' on conflict do nothing`;
  else await sql`delete from ls_favourites where customer_id = ${me.id} and worker_id = ${id}`;
}

export async function myWorker(sql: Sql, me: User): Promise<MyWorker> {
  const [w] = await sql`select * from ls_workers where user_id = ${me.id}`;
  const rates = (await sql`select category_id as "categoryId", hourly, daily, fixed from ls_rates where worker_id = ${me.id}`) as unknown as Rate[];
  const portfolio = (await portfolioRows(sql, me.id)) as unknown as MyWorker["portfolio"];
  const certificates = (await sql`select id, caption from ls_files where owner_id = ${me.id} and kind = 'certificate' order by created_at`) as unknown as MyWorker["certificates"];
  const [idCard] = await sql`select 1 from ls_files where owner_id = ${me.id} and kind = 'idcard'`;
  const idSent = Boolean(w.kyc_ref || (idCard && w.kyc_name));
  const missing = [
    !me.photoId && "a profile photo",
    !idSent && "your ID for checking",
    !rates.length && "a service with a price",
    !w.skills && "your skills",
    !w.languages && "the languages you speak",
    !portfolio.length && "a photo of your work",
    !w.payout_enc && "bank or UPI details",
    !w.emergency_phone && "an emergency contact",
    me.lat == null && "your location",
  ].filter((x): x is string => Boolean(x));
  return {
    status: w.status, rejectReason: w.reject_reason, about: w.about, skills: w.skills, years: w.experience_years,
    languages: w.languages, days: w.days, start: w.start_time, end: w.end_time, online: w.online, radiusKm: w.radius_km,
    emergencyName: w.emergency_name, emergencyPhone: w.emergency_phone, payoutKind: w.payout_kind, payoutHint: w.payout_hint,
    kycName: w.kyc_name, kycLast4: w.kyc_last4, kycSent: idSent, kycDone: Boolean(w.kyc_ref),
    addressChecked: w.address_checked, skillsChecked: w.skills_checked, policeChecked: w.police_checked,
    rates, portfolio, certificates, missing,
  };
}

function seal(value: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", createHash("sha256").update(appSecret()).digest(), iv);
  const data = Buffer.concat([c.update(value, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}

function readPayout(body: Body) {
  if (body.payoutKind === "upi") {
    const upi = text(body.upi, 80, "your UPI ID");
    must(/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(upi), "A UPI ID looks like name@bank.");
    return { kind: "upi", enc: seal(upi), hint: `${upi.slice(0, 2)}•••@${upi.split("@")[1]}` };
  }
  const account = text(body.account, 20, "your account number");
  const ifsc = text(body.ifsc, 11, "the IFSC code").toUpperCase();
  must(/^\d{9,18}$/.test(account), "An account number has 9 to 18 digits.");
  must(/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc), "Check the IFSC code.");
  return { kind: "bank", enc: seal(`${account} ${ifsc}`), hint: `Account •••${account.slice(-4)} · ${ifsc}` };
}

export async function saveProfile(sql: Sql, me: User, body: Body) {
  const about = text(body.about, 500, "about you", false);
  const skills = text(body.skills, 200, "your skills", false);
  const languages = text(body.languages, 100, "your languages", false);
  const years = int(body.years || 0, 0, 60, "Experience");
  const radius = int(body.radiusKm || 10, 1, 50, "Service area in km");
  const days = Array.isArray(body.days) ? [...new Set(body.days.map(Number))].filter((d) => d >= 0 && d <= 6) : [];
  must(days.length, "Pick at least one working day.");
  const time = (v: unknown) => {
    must(typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Set your working hours.");
    return v;
  };
  const start = time(body.start);
  const end = time(body.end);
  const emergencyName = text(body.emergencyName, 60, "the contact's name", false);
  const emergencyPhone = body.emergencyPhone ? phone(body.emergencyPhone) : "";
  must(emergencyPhone !== me.phone, "The emergency contact must be someone else.");
  const payout = body.upi || body.account ? readPayout(body) : null;

  const categories = new Map((await categoryRows(sql)).map((c) => [c.id as string, c]));
  const rates = (Array.isArray(body.rates) ? (body.rates as Body[]) : []).slice(0, 20).map((r) => {
    const c = categories.get(String(r.categoryId));
    must(c, "That service is not offered any more.");
    const one = (unit: "hourly" | "daily" | "fixed", min: number, max: number) =>
      r[unit] == null || r[unit] === "" ? null : int(r[unit], min, max, `${c.name} price ${unit === "fixed" ? "per job" : unit}`);
    const rate = {
      category_id: c.id as string,
      hourly: one("hourly", c.minHourly, c.maxHourly),
      daily: one("daily", c.minDaily, c.maxDaily),
      fixed: one("fixed", c.minFixed, c.maxFixed),
    };
    must(UNITS.some((u) => rate[u] != null), `Set at least one price for ${c.name}.`);
    return rate;
  });

  await sql.begin(async (tx) => {
    const had = await tx`select category_id from ls_rates where worker_id = ${me.id}`;
    const added = rates.some((r) => !had.some((h) => h.category_id === r.category_id));
    await tx`delete from ls_rates where worker_id = ${me.id}`;
    for (const r of rates)
      await tx`insert into ls_rates (worker_id, category_id, hourly, daily, fixed) values (${me.id}, ${r.category_id}, ${r.hourly}, ${r.daily}, ${r.fixed}) on conflict do nothing`;
    await tx`
      update ls_workers set about = ${about}, skills = ${skills}, languages = ${languages}, experience_years = ${years},
        radius_km = ${radius}, days = ${days}, start_time = ${start}, end_time = ${end},
        emergency_name = ${emergencyName}, emergency_phone = ${emergencyPhone}
        ${added ? tx`, skills_checked = false` : tx``}
      where user_id = ${me.id}`;
    if (payout)
      await tx`update ls_workers set payout_kind = ${payout.kind}, payout_enc = ${payout.enc}, payout_hint = ${payout.hint} where user_id = ${me.id}`;
  });
}

/**
 * The worker sends a photo of their ID (uploaded first, as "idcard") with the name on it, and an
 * admin compares them before approving. The full Aadhaar number is never typed or stored.
 */
export async function checkIdentity(sql: Sql, me: User, body: Body) {
  const name = text(body.name, 60, "the name on your ID");
  const last4 = text(body.last4, 4, "the last 4 digits");
  must(/^\d{4}$/.test(last4), "Type only the last 4 digits.");
  must(body.consent === true, "Tick the box to agree to the identity check.");
  const [idCard] = await sql`select 1 from ls_files where owner_id = ${me.id} and kind = 'idcard'`;
  must(idCard, "Add a photo of your ID first.");
  await sql`update ls_workers set kyc_name = ${name}, kyc_last4 = ${last4} where user_id = ${me.id} and kyc_ref is null`;
  await log(sql, me.id, "id-sent", "Sent an ID for checking");
}

/**
 * A stand-in for a licensed Aadhaar e-KYC provider, so the whole flow can be tried before one is
 * signed up. It checks nothing, so it is switched off in live mode. It never receives the full number.
 */
export async function testEkyc(sql: Sql, me: User, body: Body) {
  must(!live(), "Test e-KYC is off. Send a photo of your ID instead.", 403);
  const name = text(body.name, 60, "the name on your ID");
  const last4 = text(body.last4, 4, "the last 4 digits");
  must(/^\d{4}$/.test(last4), "Type only the last 4 digits.");
  must(body.consent === true, "Tick the box to agree to the identity check.");
  const [w] = await sql`update ls_workers set kyc_name = ${name}, kyc_last4 = ${last4}, kyc_ref = ${`TEST-EKYC-${randomBytes(4).toString("hex")}`}
    where user_id = ${me.id} and kyc_ref is null returning 1`;
  must(w, "Your ID is already checked.");
  await sql`delete from ls_files where owner_id = ${me.id} and kind = 'idcard'`;
  await log(sql, me.id, "id-test-ekyc", "Used the test e-KYC");
}

export async function submitProfile(sql: Sql, me: User) {
  const w = await myWorker(sql, me);
  must(w.status === "draft" || w.status === "rejected", "Your profile is already sent.");
  must(!w.missing.length, `Still needed: ${w.missing.join(", ")}.`);
  await sql`update ls_workers set status = 'pending', reject_reason = '', submitted_at = now() where user_id = ${me.id}`;
  const admins = await sql`select id from ls_users where role = 'admin'`;
  for (const a of admins) await notify(sql, a.id, `${me.name} is waiting for approval.`, "/admin/workers");
}

export async function setOnline(sql: Sql, me: User, body: Body) {
  const [w] = await sql`update ls_workers set online = ${body.online === true} where user_id = ${me.id} and status = 'approved' returning 1`;
  must(w, "You can go online after your profile is approved.");
}

export async function earnings(sql: Sql, me: User) {
  const rows = await sql`
    select p.booking_id as "bookingId", p.amount, p.fee_worker as fee, p.status, b.category_name as work,
           to_char(p.created_at at time zone 'Asia/Kolkata', 'DD Mon YYYY') as "when",
           (p.created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date as today
    from ls_payments p join ls_bookings b on b.id = p.booking_id
    where b.worker_id = ${me.id} and p.kind = 'payout' order by p.id desc limit 200`;
  let total = 0, commission = 0, today = 0;
  for (const r of rows) {
    total += r.amount;
    commission += r.fee;
    if (r.today) today += r.amount;
  }
  return { rows, total, commission, today };
}
