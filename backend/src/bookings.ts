// The rules of a booking live here, so a screen cannot skip a step.
import { createHmac, randomUUID } from "node:crypto";
import { appSecret, type Sql, type Tx } from "./db.ts";
import { coords, int, log, must, notify, RuleError, text, type Body } from "./rules.ts";
import { categoryRows, distance } from "./workers.ts";
import { split } from "../shared/money.ts";
import { balance, reference, refund as giveBack, spend } from "./wallet.ts";
import { CASH, LEAK, PAY_METHODS, WALLET, type Booking, type BookingRow, type Category, type Side, type Stage, type Unit, type User } from "../shared/types.ts";

const MAX_TRIES = 5;
const codeFor = (id: string, nonce: string) =>
  String(createHmac("sha256", appSecret()).update(`${id}:${nonce}`).digest().readUInt32BE(0) % 1_000_000).padStart(6, "0");

export async function settings(sql: Sql | Tx) {
  const rows = await sql`select key, value from ls_settings`;
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<
    "cancel_fee_percent" | "free_cancel_minutes" | "no_show_minutes" | "customer_fee_percent" | "worker_fee_percent" | "cash_allowed", number>;
}

const range = (c: Category | undefined, unit: Unit, units: number): [number, number] => {
  if (!c) return [100, 100000];
  const [min, max] = unit === "hourly" ? [c.minHourly, c.maxHourly] : unit === "daily" ? [c.minDaily, c.maxDaily] : [c.minFixed, c.maxFixed];
  return [min * units, max * units];
};

const link = (side: Side, id: string) => (side === "customer" ? `/customer/booking?id=${id}` : `/worker/job?id=${id}`);

/** India has one time zone and no daylight saving. */
const IST = 5.5 * 3600_000;

/** A day and time the worker can take, sent as "YYYY-MM-DDTHH:MM" in India time. */
export function checkSlot(w: { days: number[]; start_time: string; end_time: string }, value: unknown): Date {
  const picked = typeof value === "string" ? value : "";
  must(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(picked), "Choose the day and time.");
  const when = new Date(`${picked}:00+05:30`);
  const ahead = when.getTime() - Date.now();
  must(ahead > 30 * 60_000, "Choose a time at least 30 minutes from now.");
  must(ahead < 60 * 86400_000, "Choose a day within the next 60 days.");
  const local = new Date(when.getTime() + IST);
  must(w.days.includes(local.getUTCDay()), "The worker does not work on that day.");
  const time = picked.slice(11);
  const inside = w.start_time <= w.end_time ? time >= w.start_time && time <= w.end_time : time >= w.start_time || time <= w.end_time;
  must(inside, `The worker works from ${w.start_time} to ${w.end_time}.`);
  return when;
}

export async function createBooking(sql: Sql, me: User, body: Body) {
  const workerId = text(body.workerId, 36, "a worker");
  must(/^[0-9a-f-]{36}$/.test(workerId), "That worker was not found.", 404);
  const categoryId = text(body.categoryId, 40, "a service");
  const unit = body.unit === "hourly" || body.unit === "daily" ? body.unit : "fixed";
  const units = unit === "fixed" ? 1 : int(body.units, 1, unit === "hourly" ? 12 : 30, unit === "hourly" ? "Hours" : "Days");
  const details = text(body.details, 500, "what needs doing");
  const address = text(body.address, 200, "the address for the work");
  const pos = coords(body.lat, body.lng);
  const emergency = body.emergency === true;
  const kind = body.kind === "scheduled" && !emergency ? "scheduled" : "instant";

  const [w] = await sql`
    select w.online, w.days, w.start_time, w.end_time, r.hourly, r.daily, r.fixed
    from ls_workers w join ls_users u on u.id = w.user_id
    join ls_rates r on r.worker_id = w.user_id and r.category_id = ${categoryId}
    where w.user_id = ${workerId} and w.status = 'approved' and not u.blocked`;
  must(w, "This worker does not offer that service now.");
  const rate: number | null = w[unit];
  must(rate != null, "This worker has no price for that. Pick another.");
  const category = ((await categoryRows(sql)) as unknown as Category[]).find((c) => c.id === categoryId);
  must(category, "That service is not offered any more.");

  let when = new Date();
  if (kind === "instant") {
    must(w.online, "This worker is offline. Choose a later time instead.");
  } else {
    when = checkSlot(w as never, body.scheduledAt);
  }

  const listed = rate * units;
  const [min, max] = range(category, unit, units);
  const offer = body.offer == null || body.offer === "" ? listed : int(body.offer, Math.min(min, listed), Math.max(max, listed), "Your price");

  return sql.begin(async (tx) => {
    const [waiting] = await tx`select count(*)::int as n from ls_bookings where customer_id = ${me.id} and state = 'negotiating'`;
    must(waiting.n < 5, "You have 5 requests waiting. Cancel one first.");
    const s = await settings(tx);
    const [b] = await tx`
      insert into ls_bookings (customer_id, worker_id, category_id, category_name, kind, emergency, scheduled_at, details, address, lat, lng, unit, units, listed_price, customer_pct, worker_pct)
      values (${me.id}, ${workerId}, ${categoryId}, ${category.name}, ${kind}, ${emergency}, ${when}, ${details}, ${address},
              ${pos?.[0] ?? me.lat}, ${pos?.[1] ?? me.lng}, ${unit}, ${units}, ${listed}, ${s.customer_fee_percent}, ${s.worker_fee_percent})
      returning id`;
    await tx`insert into ls_messages (booking_id, sender, amount, offer_status) values (${b.id}, 'customer', ${offer}, 'open')`;
    await notify(tx, workerId, `${emergency ? "EMERGENCY: " : ""}New ${category.name} request from ${me.name}.`, link("worker", b.id));
    return { id: b.id as string };
  });
}

export async function listBookings(sql: Sql, me: User): Promise<BookingRow[]> {
  const mine = me.role === "worker" ? sql`b.worker_id = ${me.id}` : sql`b.customer_id = ${me.id}`;
  const other = me.role === "worker" ? sql`b.customer_id` : sql`b.worker_id`;
  const rows = await sql`
    select b.id, b.worker_id as "workerId", b.category_name as "categoryName", u.name as other, b.state, b.kind, b.emergency, b.scheduled_at as "when",
           b.unit, b.units, b.lat, b.lng,
           coalesce(b.price, (select amount from ls_messages m where m.booking_id = b.id and m.amount is not null order by m.id desc limit 1), b.listed_price) as price
    from ls_bookings b join ls_users u on u.id = ${other}
    where ${mine} order by b.created_at desc limit 100`;
  // Distance from the worker's saved place to the job. The job's exact position is not sent.
  return rows.map(({ lat, lng, ...r }) => ({
    ...r,
    km: me.role === "worker" && me.lat != null && lat != null ? distance([me.lat, me.lng!], [lat, lng]) : null,
  })) as unknown as BookingRow[];
}

/** What the customer would be charged for cancelling right now. */
function cancelFee(b: { state: string; price: number | null; paid_at: Date | null; customer_pct: number; worker_pct: number }, s: Awaited<ReturnType<typeof settings>>) {
  if (b.state !== "advance" || !b.price || !b.paid_at) return 0;
  if (Date.now() - b.paid_at.getTime() <= s.free_cancel_minutes * 60_000) return 0;
  return Math.min(split(b.price, b.customer_pct, b.worker_pct).advance, Math.round((b.price * s.cancel_fee_percent) / 100));
}

async function find(sql: Sql | Tx, me: User, id: string, lock = false) {
  const [b] = await sql`
    select * from ls_bookings where id = ${id} and (customer_id = ${me.id} or worker_id = ${me.id}) ${lock ? sql`for update` : sql``}`;
  must(b, "That booking was not found.", 404);
  return { b, side: (b.customer_id === me.id ? "customer" : "worker") as Side };
}

export async function getBooking(sql: Sql, me: User, id: string): Promise<Booking> {
  const { b, side } = await find(sql, me, id);
  const otherId: string = side === "customer" ? b.worker_id : b.customer_id;
  const otherRole = side === "customer" ? "customer" : "worker"; // reviews written by this role are about the other person
  const [other] = await sql`
    select u.id, u.name, u.photo_id as "photoId",
      coalesce((select round(avg(stars), 1) from ls_reviews r where r.subject_id = u.id and r.by_role = ${otherRole} and not r.hidden), 0)::float as rating,
      (select count(*) from ls_reviews r where r.subject_id = u.id and r.by_role = ${otherRole} and not r.hidden)::int as reviews
    from ls_users u where u.id = ${otherId}`;
  const messages = await sql`select id::int, sender, body, amount, offer_status, created_at from ls_messages where booking_id = ${id} order by id`;
  const files = await sql`select id, caption, kind from ls_files where booking_id = ${id} order by created_at`;
  const ofKind = (kind: string) => files.filter((f) => f.kind === kind).map((f) => ({ id: f.id as string, caption: f.caption as string }));
  // Opening a booking marks its messages as read.
  const last = messages.at(-1)?.id ?? 0;
  const seen = side === "customer" ? sql`customer_read` : sql`worker_read`;
  if (last > Number(side === "customer" ? b.customer_read : b.worker_read))
    await sql`update ls_bookings set ${seen} = ${last} where id = ${id} and ${seen} < ${last}`;
  const [hours] = await sql`select days, start_time as start, end_time as "end" from ls_workers where user_id = ${b.worker_id}`;
  const [walletBack] = await sql`select coalesce(sum(amount), 0)::int as n from ls_wallet where booking_id = ${id} and amount > 0`;
  const [cash] = await sql`select 1 from ls_payments where booking_id = ${id} and status = 'cash'`;
  const [refund] = await sql`select amount, status from ls_payments where booking_id = ${id} and kind = 'refund'`;
  const [reviewed] = await sql`select 1 from ls_reviews where booking_id = ${id} and by_role = ${side}`;
  const [problem] = await sql`
    select reason, status, resolution from ls_complaints
    where booking_id = ${id} and (kind = 'dispute' or user_id = ${me.id}) order by (kind = 'dispute') desc, id desc limit 1`;
  const s = await settings(sql);
  const category = ((await categoryRows(sql, true)) as unknown as Category[]).find((c) => c.id === b.category_id);
  const [minPrice, maxPrice] = range(category, b.unit, b.units);
  const stage = b.state as Stage;
  // The worker sees the street address only after both have agreed.
  const agreed = !["negotiating", "rejected"].includes(stage) && b.price != null;
  const showAll = side === "customer" || agreed;
  const [c] = await sql`select city, pin from ls_users where id = ${b.customer_id}`;
  const time = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });

  return {
    id: b.id, state: stage, categoryName: b.category_name, kind: b.kind, emergency: b.emergency, when: b.scheduled_at.toISOString(),
    details: b.details,
    address: showAll ? b.address : `${c.city} ${c.pin} (full address after you agree)`,
    pos: b.lat == null ? null : showAll ? [b.lat, b.lng] : [Math.round(b.lat * 100) / 100, Math.round(b.lng * 100) / 100],
    unit: b.unit, units: b.units, listedPrice: b.listed_price, price: b.price, minPrice: Math.min(minPrice, b.listed_price), maxPrice: Math.max(maxPrice, b.listed_price),
    other: other as unknown as Booking["other"],
    otp: side === "customer" && b.otp_nonce && ["advance", "arrived", "workdone", "finalpaid"].includes(stage) ? codeFor(b.id, b.otp_nonce) : null,
    otpTries: b.otp_tries,
    chat: messages.map((m) => ({ id: m.id, from: m.sender, text: m.body, amount: m.amount, status: m.offer_status, at: time(m.created_at) })),
    photos: ofKind("booking"),
    categoryId: b.category_id,
    workerId: b.worker_id,
    hours: (hours as unknown as Booking["hours"]) ?? null,
    reschedule: b.resched_at ? { at: b.resched_at.toISOString(), mine: b.resched_by === side } : null,
    work: { before: ofKind("before"), after: ofKind("after"), arrivedAt: b.arrived_at?.toISOString() ?? null, doneAt: b.done_at?.toISOString() ?? null },
    walletBalance: side === "customer" ? await balance(sql, me.id) : null,
    mover: side === "customer" && stage === "advance" && b.worker_lat != null && Date.now() - b.worker_seen_at.getTime() < 120_000 ? [b.worker_lat, b.worker_lng] : null,
    refund: refund ? { amount: refund.amount, status: refund.status, toWallet: walletBack.n } : null,
    cancelFee: side === "customer" ? cancelFee(b as never, s) : 0,
    canReportNoShow: side === "customer" && stage === "advance" && Date.now() > b.scheduled_at.getTime() + s.no_show_minutes * 60_000,
    reviewed: Boolean(reviewed),
    problem: (problem as unknown as Booking["problem"]) ?? null,
    note: b.closed_note,
    customerPct: b.customer_pct, workerPct: b.worker_pct, extras: b.extras, extrasNote: b.extras_note,
    cashAllowed: s.cash_allowed === 1, paidCash: Boolean(cash),
  };
}

export type Action = Body & { type?: string };

/** Runs one action inside a transaction. Returns false only for a wrong completion code. */
export async function act(sql: Sql, me: User, id: string, a: Action): Promise<boolean> {
  if (a.type === "say") {
    // Checked before the transaction, so the record of a blocked message is kept.
    await find(sql, me, id);
    if (LEAK.test(String(a.text ?? ""))) {
      await log(sql, me.id, "chat-blocked", `Phone number or outside payment in chat on ${id}`, true);
      throw new RuleError("Phone numbers and outside payments are not allowed in chat.");
    }
  }

  return sql.begin(async (tx) => {
    const { b, side } = await find(tx, me, id, true);
    const state = b.state as Stage;
    const other: Side = side === "customer" ? "worker" : "customer";
    const otherId: string = side === "customer" ? b.worker_id : b.customer_id;
    const tell = (body: string) => notify(tx, otherId, `${body} (${id})`, link(other, id));
    const to = async (next: Stage, note = "") => {
      await tx`update ls_bookings set state = ${next}, closed_note = ${note}, updated_at = now() where id = ${id}`;
    };
    const openOffer = async () => {
      const [o] = await tx`
        select id, sender, amount from ls_messages
        where booking_id = ${id} and offer_status = 'open' and created_at > now() - interval '24 hours' order by id desc limit 1`;
      must(state === "negotiating", "The price is already agreed.");
      must(o && o.sender !== side, "There is no price waiting for your reply.");
      return o;
    };
    /** Money the app is holding. Cash went straight to the worker. */
    const paid = async () => {
      const [r] = await tx`select coalesce(sum(amount), 0)::int as n from ls_payments where booking_id = ${id} and kind in ('advance','final') and status <> 'cash'`;
      return r.n as number;
    };
    const refund = (amount: number) => giveBack(tx, id, amount);
    const moveTo = async (at: Date) => {
      await tx`update ls_bookings set scheduled_at = ${at}, kind = 'scheduled', emergency = false,
                 resched_at = null, resched_by = null, updated_at = now() where id = ${id}`;
    };
    const canMove = () => must(["negotiating", "locked", "advance"].includes(state), "The time cannot be changed now.");
    const dispute = async (reason: string) => {
      await to("disputed");
      await tx`insert into ls_complaints (booking_id, user_id, kind, reason) values (${id}, ${me.id}, 'dispute', ${reason})`;
      await tell("A problem was reported. The money is on hold.");
      await log(tx, me.id, "dispute", id);
    };

    switch (a.type) {
      case "say": {
        must(!["completed", "rejected", "cancelled"].includes(state), "This booking is closed.");
        const body = text(a.text, 500, "a message");
        await tx`insert into ls_messages (booking_id, sender, body) values (${id}, ${side}, ${body})`;
        await tell(`New message from ${me.name}`);
        break;
      }
      case "offer": {
        must(state === "negotiating", "The price is already agreed.");
        const [min, max] = range(
          ((await categoryRows(tx as never, true)) as unknown as Category[]).find((c) => c.id === b.category_id), b.unit, b.units);
        const amount = int(a.amount, Math.min(min, b.listed_price), Math.max(max, b.listed_price), "The price");
        await tx`update ls_messages set offer_status = 'countered' where booking_id = ${id} and offer_status = 'open'`;
        await tx`insert into ls_messages (booking_id, sender, amount, offer_status) values (${id}, ${side}, ${amount}, 'open')`;
        await tell(`${me.name} offered ₹${amount}`);
        break;
      }
      case "accept": {
        const o = await openOffer();
        const fee = split(o.amount, b.customer_pct, b.worker_pct).fee;
        await tx`update ls_messages set offer_status = 'accepted' where id = ${o.id}`;
        await tx`update ls_bookings set state = 'locked', price = ${o.amount}, updated_at = now() where id = ${id}`;
        await tell(side === "worker" ? `${me.name} accepted. Pay the first half to confirm, ₹${fee} fee included` : `${me.name} agreed to ₹${o.amount}`);
        break;
      }
      case "decline": {
        const o = await openOffer();
        await tx`update ls_messages set offer_status = 'rejected' where id = ${o.id}`;
        await tell(`${me.name} said no to ₹${o.amount}`);
        break;
      }
      case "reject": {
        must(side === "worker" && state === "negotiating", "This request cannot be turned down now.");
        await to("rejected", "The worker could not take this job.");
        await tell(`${me.name} cannot take this job`);
        break;
      }
      case "cancel": {
        if (side === "customer") {
          must(["negotiating", "locked", "advance"].includes(state), "It is too late to cancel. Report a problem instead.");
          const fee = cancelFee(b as never, await settings(tx));
          await refund((await paid()) - fee);
          if (fee)
            await tx`insert into ls_payments (booking_id, kind, amount, status, reference) values (${id}, 'payout', ${fee}, 'queued', ${reference()})`;
          await to("cancelled", fee ? `Cancelled by the customer. Cancellation fee ₹${fee}.` : "Cancelled by the customer.");
          await tell(`${me.name} cancelled the booking`);
        } else {
          must(["locked", "advance"].includes(state), "It is too late to cancel. Report a problem instead.");
          await refund(await paid());
          await to("cancelled", "Cancelled by the worker. Any money paid is refunded in full.");
          await tell(`${me.name} cancelled the booking. Any money you paid will be refunded`);
          await log(tx, me.id, "worker-cancelled", id);
        }
        break;
      }
      case "pay": {
        must(side === "customer" && (state === "locked" || state === "workdone"), "No payment is due now.");
        const method = String(a.method);
        const first = state === "locked";
        const cash = method === CASH && !first && (await settings(tx)).cash_allowed === 1;
        must(cash || method === WALLET || (PAY_METHODS as readonly string[]).includes(method), "Choose how to pay.");
        const s = split(b.price, b.customer_pct, b.worker_pct, b.extras);
        if (method === WALLET) await spend(tx, me.id, first ? s.advance : s.final, id);
        await tx`insert into ls_payments (booking_id, kind, amount, method, status, reference)
                 values (${id}, ${first ? "advance" : "final"}, ${first ? s.advance : s.final}, ${method}, ${cash ? "cash" : "held"}, ${reference()})`;
        if (first) await tx`update ls_bookings set otp_nonce = ${randomUUID()}, otp_tries = 0, paid_at = now() where id = ${id}`;
        await to(first ? "advance" : "finalpaid");
        await tell(first ? "First half paid. The booking is confirmed" : cash ? `Take ₹${s.final} in cash, then ask for the code` : "Second half paid. Ask for the code");
        break;
      }
      case "arrived": {
        must(side === "worker" && state === "advance", "Arrival can be marked only after the first payment.");
        await to("arrived");
        await tx`update ls_bookings set worker_lat = null, worker_lng = null, worker_seen_at = null,
                   arrived_at = now(), resched_at = null, resched_by = null where id = ${id}`;
        await tell(`${me.name} has arrived`);
        break;
      }
      case "locate": {
        must(side === "worker" && state === "advance", "Location is shared only on the way to a confirmed job.");
        const pos = coords(a.lat, a.lng);
        must(pos, "That location is not valid.");
        await tx`update ls_bookings set worker_lat = ${pos[0]}, worker_lng = ${pos[1]}, worker_seen_at = now() where id = ${id}`;
        break;
      }
      case "stoplocate": {
        must(side === "worker", "Only the worker shares a location.");
        await tx`update ls_bookings set worker_lat = null, worker_lng = null, worker_seen_at = null where id = ${id}`;
        break;
      }
      case "extra": {
        must(side === "worker" && state === "arrived", "Material cost can be added only while you are working.");
        const amount = int(a.amount, 0, 50000, "Material cost");
        const note = amount ? text(a.note, 100, "what you bought") : "";
        await tx`update ls_bookings set extras = ${amount}, extras_note = ${note}, updated_at = now() where id = ${id}`;
        await tell(amount ? `${me.name} added ₹${amount} for material` : `${me.name} removed the material cost`);
        break;
      }
      case "workdone": {
        must(side === "worker" && state === "arrived", "Mark your arrival first.");
        await to("workdone");
        await tx`update ls_bookings set done_at = now() where id = ${id}`;
        await tell("Work finished. Check it and pay the second half");
        break;
      }
      case "code": {
        must(side === "worker" && state === "finalpaid", "The code can be entered only after full payment.");
        must(b.otp_tries < MAX_TRIES, "The code is locked. Report a problem so support can help.");
        if (a.code !== codeFor(id, b.otp_nonce)) {
          await tx`update ls_bookings set otp_tries = otp_tries + 1 where id = ${id}`;
          if (b.otp_tries + 1 === MAX_TRIES) await log(tx, me.id, "code-locked", id, true);
          return false;
        }
        const s = split(b.price, b.customer_pct, b.worker_pct, b.extras);
        const [cash] = await tx`select amount from ls_payments where booking_id = ${id} and status = 'cash'`;
        // The worker already has any cash, so only the rest is sent to them.
        const send = Math.max(0, s.payout - (cash?.amount ?? 0));
        await tx`insert into ls_payments (booking_id, kind, amount, fee_customer, fee_worker, status, reference)
                 values (${id}, 'payout', ${send}, ${s.fee}, ${s.workerFee}, 'queued', ${reference()})`;
        await to("completed");
        await tell(`Job complete. Please rate ${me.name}`);
        break;
      }
      case "noshow": {
        const s = await settings(tx);
        must(side === "customer" && state === "advance" && Date.now() > b.scheduled_at.getTime() + s.no_show_minutes * 60_000,
          "You can report this only if the worker is late.");
        await dispute("The worker did not arrive. Refund asked.");
        break;
      }
      case "dispute": {
        const allowed = side === "customer" ? ["advance", "arrived", "workdone", "finalpaid"] : ["arrived", "workdone", "finalpaid"];
        must(allowed.includes(state), "A problem cannot be raised now.");
        await dispute(text(a.reason, 500, "what went wrong"));
        break;
      }
      case "complain": {
        const reason = text(a.reason, 500, "what went wrong");
        const [open] = await tx`select 1 from ls_complaints where booking_id = ${id} and user_id = ${me.id} and status = 'open'`;
        must(!open, "Support is already looking at your report.");
        await tx`insert into ls_complaints (booking_id, user_id, kind, reason) values (${id}, ${me.id}, 'complaint', ${reason})`;
        break;
      }
      case "review": {
        must(state === "completed", "You can rate after the job is finished.");
        const stars = int(a.stars, 1, 5, "Stars");
        const comment = text(a.comment, 500, "a comment", false);
        await tx`insert into ls_reviews (booking_id, by_role, author_id, subject_id, stars, comment)
                 values (${id}, ${side}, ${me.id}, ${otherId}, ${stars}, ${comment}) on conflict (booking_id, by_role) do nothing`;
        break;
      }
      case "reschedule": {
        canMove();
        const [w] = await tx`select days, start_time, end_time from ls_workers where user_id = ${b.worker_id}`;
        const at = checkSlot(w as never, a.at);
        must(at.getTime() !== b.scheduled_at.getTime(), "That is already the booked time.");
        await tx`update ls_bookings set resched_at = ${at}, resched_by = ${side}, updated_at = now() where id = ${id}`;
        await tell(`${me.name} asked for a new time`);
        break;
      }
      case "reschedule-reply": {
        canMove();
        must(b.resched_at, "No new time is waiting.");
        const mine = b.resched_by === side;
        if (a.accept === true) {
          must(!mine, "The other person has to agree to the new time.");
          must(b.resched_at.getTime() > Date.now(), "That time has passed. Ask for another.");
          await moveTo(b.resched_at);
          await tell(`${me.name} agreed to the new time`);
        } else {
          await tx`update ls_bookings set resched_at = null, resched_by = null, updated_at = now() where id = ${id}`;
          if (!mine) await tell(`${me.name} kept the old time`);
        }
        break;
      }
      default:
        must(false, "Unknown action.");
    }
    return true;
  }) as Promise<boolean>;
}

export { reference };
