// The message inbox, one thread for each booking, and the support thread.
import type { Sql } from "./db.ts";
import { log, must, text, type Body } from "./rules.ts";
import type { Inbox, SupportItem, User } from "../shared/types.ts";

/** Messages and prices from the other person that have not been opened. */
export async function unreadMessages(sql: Sql, me: User): Promise<number> {
  if (me.role === "admin") return 0;
  const [r] = me.role === "worker"
    ? await sql`select count(*)::int as n from ls_messages m join ls_bookings b on b.id = m.booking_id
                where b.worker_id = ${me.id} and m.sender = 'customer' and m.id > b.worker_read`
    : await sql`select count(*)::int as n from ls_messages m join ls_bookings b on b.id = m.booking_id
                where b.customer_id = ${me.id} and m.sender = 'worker' and m.id > b.customer_read`;
  return r.n;
}

export async function inbox(sql: Sql, me: User): Promise<Inbox> {
  const worker = me.role === "worker";
  const mine = worker ? sql`b.worker_id = ${me.id}` : sql`b.customer_id = ${me.id}`;
  const other = worker ? sql`b.customer_id` : sql`b.worker_id`;
  const read = worker ? sql`b.worker_read` : sql`b.customer_read`;
  const from = worker ? "customer" : "worker";
  const threads = await sql`
    select b.id, b.category_name as "categoryName", u.name as other, u.photo_id as "photoId", b.state,
           m.body as text, m.amount, m.sender = ${worker ? "worker" : "customer"} as mine,
           to_char(m.created_at at time zone 'Asia/Kolkata', 'DD Mon, HH24:MI') as "when",
           (select count(*) from ls_messages x where x.booking_id = b.id and x.sender = ${from} and x.id > ${read})::int as unread
    from ls_bookings b
    join ls_users u on u.id = ${other}
    join lateral (select * from ls_messages where booking_id = b.id order by id desc limit 1) m on true
    where ${mine} order by m.id desc limit 100`;
  const [support] = await sql`
    select reason, resolution, status from ls_complaints where user_id = ${me.id} order by coalesce(resolved_at, created_at) desc limit 1`;
  return {
    threads: threads as unknown as Inbox["threads"],
    support: support ? { text: support.resolution || support.reason, open: support.status === "open" } : null,
  };
}

export const supportThread = (sql: Sql, me: User) => sql<SupportItem[]>`
  select id::int, booking_id as booking, reason, status, resolution,
         to_char(created_at at time zone 'Asia/Kolkata', 'DD Mon, HH24:MI') as "when"
  from ls_complaints where user_id = ${me.id} order by id limit 100`;

export async function askSupport(sql: Sql, me: User, body: Body) {
  const reason = text(body.text, 500, "a message");
  await sql.begin(async (tx) => {
    await tx`select 1 from ls_users where id = ${me.id} for update`;
    const [open] = await tx`select count(*)::int as n from ls_complaints where user_id = ${me.id} and booking_id is null and status = 'open'`;
    must(open.n < 3, "Support is already looking at your messages. Please wait for a reply.");
    await tx`insert into ls_complaints (booking_id, user_id, kind, reason) values (null, ${me.id}, 'complaint', ${reason})`;
    await log(tx, me.id, "support-message");
  });
}
