// Everything only the admin can see or change.
import type { Sql } from "./db.ts";
import { int, log, must, notify, text, type Body } from "./rules.ts";
import { categoryRows } from "./workers.ts";
import { settings } from "./bookings.ts";
import { reference, refund } from "./wallet.ts";
import { split } from "../shared/money.ts";
import type { User } from "../shared/types.ts";

const day = (sql: Sql, column: string) => sql`to_char(${sql(column)} at time zone 'Asia/Kolkata', 'DD Mon YYYY')`;

async function overview(sql: Sql) {
  const [counts] = await sql`
    select
      (select count(*) from ls_users where role = 'customer')::int as customers,
      (select count(*) from ls_workers)::int as workers,
      (select count(*) from ls_workers where status = 'pending')::int as pending,
      (select count(*) from ls_workers where status = 'approved')::int as verified,
      (select count(*) from ls_workers where status = 'rejected')::int as rejected,
      (select count(*) from ls_bookings)::int as bookings,
      (select count(*) from ls_bookings where state not in ('completed','rejected','cancelled'))::int as active,
      (select count(*) from ls_bookings where state = 'completed')::int as completed,
      (select count(*) from ls_bookings where state in ('cancelled','rejected'))::int as cancelled,
      (select count(*) from ls_payments)::int as transactions,
      (select coalesce(sum(fee_customer), 0) from ls_payments where kind = 'payout')::int as "customerFee",
      (select coalesce(sum(fee_worker), 0) from ls_payments where kind = 'payout')::int as "workerFee",
      (select count(*) from ls_payments where kind = 'refund' and status = 'processing')::int as refunds,
      (select count(*) from ls_complaints where status = 'open')::int as problems,
      (select count(*) from ls_activity where suspicious and created_at > now() - interval '7 days')::int as suspicious`;
  const days = await sql`
    with d as (select (now() at time zone 'Asia/Kolkata')::date - n as day from generate_series(0, 6) n)
    select to_char(d.day, 'DD Mon') as day,
           coalesce(sum(b.price) filter (where b.state = 'completed' and (b.updated_at at time zone 'Asia/Kolkata')::date = d.day), 0)::int as value
    from d left join ls_bookings b on b.state = 'completed' group by d.day order by d.day`;
  const services = await sql`
    select category_name as name, count(*)::int as bookings,
           coalesce(sum(price) filter (where state = 'completed'), 0)::int as value
    from ls_bookings group by category_name order by count(*) desc limit 12`;
  return { ...counts, days, services };
}

async function workers(sql: Sql) {
  return sql`
    select u.id, u.name, u.phone, u.email, u.address, u.city, u.pin, u.photo_id as "photoId", u.location_verified as "locationVerified", u.blocked,
           w.status, w.reject_reason as "rejectReason", w.about, w.skills, w.experience_years as years, w.languages,
           w.emergency_name as "emergencyName", w.emergency_phone as "emergencyPhone", w.payout_hint as "payoutHint",
           w.kyc_name as "kycName", w.kyc_last4 as "kycLast4", w.kyc_ref as "kycRef",
           w.address_checked as "addressChecked", w.skills_checked as "skillsChecked", w.police_checked as "policeChecked",
           coalesce((select json_agg(json_build_object('name', c.name, 'hourly', r.hourly, 'daily', r.daily, 'fixed', r.fixed) order by c.sort)
                     from ls_rates r join ls_categories c on c.id = r.category_id where r.worker_id = u.id), '[]') as rates,
           (select f.id from ls_files f where f.owner_id = u.id and f.kind = 'idcard' limit 1) as "idCard",
           coalesce((select json_agg(f.id) from ls_files f where f.owner_id = u.id and f.kind = 'portfolio'), '[]') as portfolio,
           coalesce((select json_agg(json_build_object('id', f.id, 'caption', f.caption)) from ls_files f where f.owner_id = u.id and f.kind = 'certificate'), '[]') as certificates
    from ls_workers w join ls_users u on u.id = w.user_id
    order by (w.status = 'pending') desc, w.submitted_at desc nulls last, u.created_at desc limit 200`;
}

const users = (sql: Sql) => sql`
  select u.id, u.role, u.name, u.phone, u.city, u.blocked, ${day(sql, "u.created_at")} as joined, w.status,
         (select count(*) from ls_bookings b where b.customer_id = u.id or b.worker_id = u.id)::int as bookings
  from ls_users u left join ls_workers w on w.user_id = u.id
  where u.role <> 'admin' order by u.created_at desc limit 500`;

const bookings = (sql: Sql) => sql`
  select b.id, c.name as customer, w.name as worker, b.category_name as service, b.state, b.emergency, b.price, ${day(sql, "b.created_at")} as "when"
  from ls_bookings b join ls_users c on c.id = b.customer_id join ls_users w on w.id = b.worker_id
  order by b.created_at desc limit 500`;

const payments = (sql: Sql) => sql`
  select p.id::int, p.booking_id as booking, p.kind, p.amount, p.fee_customer as "feeCustomer", p.fee_worker as "feeWorker",
         p.method, p.status, p.reference, ${day(sql, "p.created_at")} as "when"
  from ls_payments p order by p.id desc limit 500`;

const complaints = (sql: Sql) => sql`
  select x.id::int, x.kind, x.reason, x.status, x.resolution, x.booking_id as booking, u.name as "by", u.role as "byRole",
         ${day(sql, "x.created_at")} as "when", b.price, b.state, c.name as customer, w.name as worker,
         (select coalesce(sum(amount), 0) from ls_payments p where p.booking_id = b.id and p.kind in ('advance','final') and p.status <> 'cash')::int as paid,
         coalesce((select json_agg(json_build_object('from', m.sender, 'text', m.body, 'amount', m.amount) order by m.id)
                   from ls_messages m where m.booking_id = b.id), '[]') as chat,
         coalesce((select json_agg(f.id order by f.created_at) from ls_files f where f.booking_id = b.id), '[]') as photos
  from ls_complaints x join ls_users u on u.id = x.user_id
  left join ls_bookings b on b.id = x.booking_id
  left join ls_users c on c.id = b.customer_id left join ls_users w on w.id = b.worker_id
  order by (x.status = 'open') desc, x.id desc limit 100`;

const reviews = (sql: Sql) => sql`
  select r.id::int, r.booking_id as booking, a.name as "by", s.name as about, r.by_role as "byRole", r.stars, r.comment, r.hidden, ${day(sql, "r.created_at")} as "when"
  from ls_reviews r join ls_users a on a.id = r.author_id join ls_users s on s.id = r.subject_id order by r.id desc limit 200`;

const activity = (sql: Sql) => sql`
  select x.id::int, x.kind, x.detail, x.suspicious, u.name as who,
         to_char(x.created_at at time zone 'Asia/Kolkata', 'DD Mon, HH24:MI') as "when"
  from ls_activity x left join ls_users u on u.id = x.user_id order by x.id desc limit 200`;

const announcements = (sql: Sql) => sql`select id::int, title, body, audience, active from ls_announcements order by id desc limit 50`;

export async function read(sql: Sql, view: string) {
  const views: Record<string, () => Promise<unknown>> = {
    overview: () => overview(sql),
    workers: () => workers(sql),
    users: () => users(sql),
    bookings: () => bookings(sql),
    payments: () => payments(sql),
    complaints: () => complaints(sql),
    reviews: () => reviews(sql),
    activity: () => activity(sql),
    categories: () => categoryRows(sql, true),
    announcements: () => announcements(sql),
    settings: () => settings(sql),
  };
  must(Object.hasOwn(views, view), "Not found.", 404);
  return views[view]();
}

export async function change(sql: Sql, me: User, a: Body) {
  const uuid = (v: unknown) => {
    must(typeof v === "string" && /^[0-9a-f-]{36}$/.test(v), "That account was not found.", 404);
    return v;
  };

  switch (a.type) {
    case "approve":
    case "badges": {
      const id = uuid(a.workerId);
      const approve = a.type === "approve";
      if (approve) {
        const [check] = await sql`
          select w.kyc_ref, exists(select 1 from ls_files f where f.owner_id = w.user_id and f.kind = 'idcard') as sent
          from ls_workers w where w.user_id = ${id} and w.status = 'pending'`;
        must(check, "That application is not waiting.");
        must(check.kyc_ref || (check.sent && a.idChecked === true), "Look at the ID photo and tick “ID matches” first.");
      }
      const [w] = await sql`
        update ls_workers set address_checked = ${a.addressChecked === true}, skills_checked = ${a.skillsChecked === true},
          police_checked = ${a.policeChecked === true}, reviewed_at = now()
          ${approve ? sql`, status = 'approved', reject_reason = '', kyc_ref = coalesce(kyc_ref, ${`ADMIN-${me.id}`})` : sql``}
        where user_id = ${id} ${approve ? sql`and status = 'pending'` : sql`and status = 'approved'`} returning 1`;
      must(w, "That application is not waiting.");
      if (approve) {
        // The ID photo has done its job, so it is not kept.
        await sql`delete from ls_files where owner_id = ${id} and kind = 'idcard'`;
        await notify(sql, id, "Your profile is approved. Switch yourself on to get work.", "/worker");
      }
      break;
    }
    case "reject": {
      const id = uuid(a.workerId);
      const reason = text(a.reason, 300, "the reason");
      const [w] = await sql`
        update ls_workers set status = 'rejected', online = false, reject_reason = ${reason}, reviewed_at = now()
        where user_id = ${id} and status in ('pending','approved') returning 1`;
      must(w, "That application is not waiting.");
      await notify(sql, id, `Your profile was not approved: ${reason}`, "/worker/profile");
      break;
    }
    case "block": {
      const id = uuid(a.userId);
      const [u] = await sql`update ls_users set blocked = ${a.blocked === true} where id = ${id} and role <> 'admin' returning 1`;
      must(u, "That account cannot be changed.");
      if (a.blocked === true) await sql`delete from ls_sessions where user_id = ${id}`;
      break;
    }
    case "category": {
      const name = text(a.name, 40, "the service name");
      const hint = text(a.hint, 40, "the short examples", false);
      const n = (k: string) => int(a[k], 1, 1_000_000, "A price limit");
      const limits = { min_hourly: n("minHourly"), max_hourly: n("maxHourly"), min_daily: n("minDaily"), max_daily: n("maxDaily"), min_fixed: n("minFixed"), max_fixed: n("maxFixed") };
      must(limits.min_hourly <= limits.max_hourly && limits.min_daily <= limits.max_daily && limits.min_fixed <= limits.max_fixed,
        "The lowest price must not be above the highest.");
      const row = { name, hint, active: a.active !== false, ...limits };
      if (a.id) {
        const [c] = await sql`update ls_categories set ${sql(row)} where id = ${String(a.id)} returning 1`;
        must(c, "That service was not found.", 404);
      } else {
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
        must(id, "Give the service a name in letters or numbers.");
        const [c] = await sql`insert into ls_categories ${sql({ id, icon: "wrench", ...row })} on conflict (id) do nothing returning 1`;
        must(c, "There is already a service with that name.");
      }
      break;
    }
    case "removeCategory": {
      const id = text(a.id, 40, "the service");
      // Bookings keep the service's name, so it can be deleted safely.
      await sql`delete from ls_categories where id = ${id}`;
      break;
    }
    case "refundDone": {
      const [p] = await sql`update ls_payments set status = 'processed' where id = ${int(a.paymentId, 1, 2 ** 31, "Payment")} and kind = 'refund' and status = 'processing' returning booking_id`;
      must(p, "That refund is not waiting.");
      const [b] = await sql`select customer_id from ls_bookings where id = ${p.booking_id}`;
      await notify(sql, b.customer_id, `Your refund for ${p.booking_id} was processed.`, `/customer/booking?id=${p.booking_id}`);
      break;
    }
    case "resolve":
      await resolve(sql, a);
      break;
    case "review": {
      await sql`update ls_reviews set hidden = ${a.hidden === true} where id = ${int(a.reviewId, 1, 2 ** 31, "Review")}`;
      break;
    }
    case "announce": {
      const audience = a.audience === "customer" || a.audience === "worker" ? a.audience : "all";
      await sql`insert into ls_announcements (title, body, audience) values (${text(a.title, 80, "a title")}, ${text(a.body, 300, "the message", false)}, ${audience})`;
      break;
    }
    case "announcement": {
      const id = int(a.id, 1, 2 ** 31, "Announcement");
      if (a.remove === true) await sql`delete from ls_announcements where id = ${id}`;
      else await sql`update ls_announcements set active = ${a.active === true} where id = ${id}`;
      break;
    }
    case "settings": {
      const next = {
        cancel_fee_percent: int(a.cancel_fee_percent, 0, 50, "Cancellation fee percent"),
        free_cancel_minutes: int(a.free_cancel_minutes, 0, 1440, "Free cancellation minutes"),
        no_show_minutes: int(a.no_show_minutes, 5, 1440, "Late arrival minutes"),
        customer_fee_percent: int(a.customer_fee_percent, 0, 10, "Customer commission percent"),
        worker_fee_percent: int(a.worker_fee_percent, 0, 10, "Worker commission percent"),
        cash_allowed: int(a.cash_allowed, 0, 1, "Cash payment"),
      };
      for (const [key, value] of Object.entries(next)) await sql`update ls_settings set value = ${value} where key = ${key}`;
      break;
    }
    default:
      must(false, "Unknown action.");
  }
  await log(sql, me.id, `admin-${a.type}`, String(a.workerId ?? a.userId ?? a.id ?? a.complaintId ?? ""));
}

/** Settles a problem: refunds a share of what was paid and releases the rest to the worker. */
async function resolve(sql: Sql, a: Body) {
  const id = int(a.complaintId, 1, 2 ** 31, "Report");
  const resolution = text(a.resolution, 500, "what you decided");
  await sql.begin(async (tx) => {
    const [x] = await tx`select * from ls_complaints where id = ${id} and status = 'open' for update`;
    must(x, "That report is already closed.");
    if (x.kind === "dispute") {
      const percent = int(a.refundPercent, 0, 100, "Refund percent");
      const [b] = await tx`select * from ls_bookings where id = ${x.booking_id} and state = 'disputed' for update`;
      must(b, "That booking is not on hold.");
      // Cash is already with the worker, so only money held by the app is shared out.
      const [p] = await tx`select coalesce(sum(amount), 0)::int as paid, bool_or(kind = 'final') as "bothHalves"
        from ls_payments where booking_id = ${b.id} and kind in ('advance','final') and status <> 'cash'`;
      const back = Math.round((p.paid * percent) / 100);
      const kept = p.paid - back;
      await refund(tx, b.id, back);
      if (kept > 0) {
        // Commission is taken on the share that is kept, in the same proportion as the full job.
        const s = split(b.price, b.customer_pct, b.worker_pct, p.bothHalves ? b.extras : 0);
        const fee = Math.min(kept, Math.round((kept * s.fee) / s.clientTotal));
        const workerFee = Math.min(kept - fee, Math.round((kept * s.workerFee) / s.clientTotal));
        await tx`insert into ls_payments (booking_id, kind, amount, fee_customer, fee_worker, status, reference)
                 values (${b.id}, 'payout', ${kept - fee - workerFee}, ${fee}, ${workerFee}, 'queued', ${reference()})`;
      }
      await tx`update ls_bookings set state = ${percent === 100 ? "cancelled" : "completed"}, closed_note = ${resolution}, updated_at = now() where id = ${b.id}`;
      await notify(tx, b.customer_id, `Support decided on ${b.id}: ${resolution}`, `/customer/booking?id=${b.id}`);
      await notify(tx, b.worker_id, `Support decided on ${b.id}: ${resolution}`, `/worker/job?id=${b.id}`);
    } else {
      await notify(tx, x.user_id, `Support replied to your report: ${resolution}`);
    }
    await tx`update ls_complaints set status = 'resolved', resolution = ${resolution}, resolved_at = now() where id = ${id}`;
  });
}
