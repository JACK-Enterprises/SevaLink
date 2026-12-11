// The rules of one job live here, so a screen cannot skip a step.
// There is no login yet: the caller says whether it is the client or the worker.
import { createHmac, randomUUID } from "node:crypto";
import type postgres from "postgres";
import { split } from "../shared/money.ts";
import { LEAK, type ChatItem, type JobSnapshot, type Side, type Stage } from "../shared/job-types.ts";
import { otpSecret } from "./db.ts";

type Sql = ReturnType<typeof postgres>;
type Tx = postgres.TransactionSql;

const JOB = "SL-2041";
const MAX_TRIES = 5;

export class RuleError extends Error {}

const codeFor = (nonce: string) =>
  String(createHmac("sha256", otpSecret()).update(`${JOB}:${nonce}`).digest().readUInt32BE(0) % 1_000_000).padStart(6, "0");

async function startJob(tx: Tx) {
  await tx`delete from bookings where id = ${JOB}`;
  const made = await tx`insert into bookings (id, client_name, worker_id) values (${JOB}, 'Priya Nair', 'ramesh') on conflict (id) do nothing returning id`;
  if (!made.length) return;
  await tx`insert into messages (booking_id, sender, body) values (${JOB}, 'client', 'Bedroom fan is not spinning and one switchboard is sparking.')`;
  await tx`insert into messages (booking_id, sender, body) values (${JOB}, 'worker', 'I can come today. Fan capacitor and a new switchboard, parts included.')`;
  await tx`insert into offers (booking_id, sender, amount, status) values (${JOB}, 'worker', 900, 'countered')`;
  await tx`insert into offers (booking_id, sender, amount, status) values (${JOB}, 'client', 700, 'countered')`;
  await tx`insert into offers (booking_id, sender, amount, status) values (${JOB}, 'worker', 800, 'open')`;
}

export async function snapshot(sql: Sql, as: Side): Promise<JobSnapshot> {
  const find = () => sql`
    select b.state, b.agreed_price, b.otp_nonce, b.otp_tries, w.is_online
    from bookings b join workers w on w.id = b.worker_id where b.id = ${JOB}`;
  let [b] = await find();
  if (!b) {
    await sql.begin(startJob);
    [b] = await find();
  }
  const rows = await sql`
    select seq, 'text' as kind, sender, body, null::int as amount, null::text as status, created_at from messages where booking_id = ${JOB}
    union all
    select seq, 'offer', sender, null, amount, status, created_at from offers where booking_id = ${JOB}
    order by seq`;

  const chat: ChatItem[] = rows.map((r) => {
    const at = new Date(r.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
    return r.kind === "text"
      ? { kind: "text", from: r.sender, text: r.body, at }
      : { kind: "offer", from: r.sender, amount: r.amount, status: r.status, at };
  });

  const stage = b.state as Stage;
  const showCode = as === "client" && ["advance", "arrived", "workdone", "finalpaid"].includes(stage);
  return {
    stage,
    price: b.agreed_price,
    chat,
    online: b.is_online,
    otpTries: b.otp_tries,
    otp: showCode && b.otp_nonce ? codeFor(b.otp_nonce) : null,
  };
}

const must = (ok: unknown, why: string) => {
  if (!ok) throw new RuleError(why);
};

export type Action =
  | { type: "say"; text: string }
  | { type: "offer"; amount: number }
  | { type: "answer"; accept: boolean }
  | { type: "advance"; to: Stage }
  | { type: "otp"; code: string }
  | { type: "online"; value: boolean }
  | { type: "review"; stars: number; comment: string }
  | { type: "reset" };

/** Runs one action inside a transaction. Returns false only for a wrong completion code. */
export async function act(sql: Sql, as: Side, a: Action): Promise<boolean> {
  await snapshot(sql, as); // makes sure the job exists
  return sql.begin(async (tx) => {
    const [b] = await tx`select * from bookings where id = ${JOB} for update`;
    const state = b.state as Stage;
    const to = async (next: Stage) => {
      await tx`update bookings set state = ${next}, updated_at = now() where id = ${JOB}`;
    };

    switch (a.type) {
      case "say": {
        const text = String(a.text ?? "").trim();
        must(text && text.length <= 500, "Write a message up to 500 letters.");
        must(!LEAK.test(text), "Phone numbers and outside payments are not allowed in chat.");
        await tx`insert into messages (booking_id, sender, body) values (${JOB}, ${as}, ${text})`;
        break;
      }
      case "offer": {
        must(state === "negotiating", "The price is already agreed.");
        must(Number.isInteger(a.amount) && a.amount >= 100 && a.amount <= 100000, "Enter a price from ₹100 to ₹1,00,000.");
        await tx`update offers set status = 'countered' where booking_id = ${JOB} and status = 'open'`;
        await tx`insert into offers (booking_id, sender, amount) values (${JOB}, ${as}, ${a.amount})`;
        break;
      }
      case "answer": {
        must(state === "negotiating", "The price is already agreed.");
        const [o] = await tx`select id, sender, amount from offers where booking_id = ${JOB} and status = 'open' and expires_at > now() order by seq desc limit 1`;
        must(o && o.sender !== as, "There is no price waiting for your reply.");
        const accept = a.accept === true;
        await tx`update offers set status = ${accept ? "accepted" : "rejected"} where id = ${o.id}`;
        if (accept) {
          const s = split(o.amount);
          await tx`update bookings set state = 'locked', agreed_price = ${o.amount}, client_fee = ${s.fee}, worker_fee = ${s.fee}, updated_at = now() where id = ${JOB}`;
        }
        break;
      }
      case "advance": {
        if (a.to === "advance") {
          must(as === "client" && state === "locked", "The first payment is not due now.");
          await tx`insert into payments (booking_id, kind, amount, status) values (${JOB}, 'advance', ${split(b.agreed_price).advance}, 'held')`;
          await tx`update bookings set otp_nonce = ${randomUUID()}, otp_tries = 0 where id = ${JOB}`;
        } else if (a.to === "arrived") {
          must(as === "worker" && state === "advance", "Arrival can be marked only after the first payment.");
        } else if (a.to === "workdone") {
          must(as === "worker" && state === "arrived", "Mark your arrival first.");
        } else if (a.to === "finalpaid") {
          must(as === "client" && state === "workdone", "The second payment is not due now.");
          await tx`insert into payments (booking_id, kind, amount, status) values (${JOB}, 'final', ${split(b.agreed_price).final}, 'held')`;
        } else {
          must(a.to === "disputed" && as === "client" && ["advance", "arrived", "workdone", "finalpaid"].includes(state), "A problem cannot be raised now.");
        }
        await to(a.to);
        break;
      }
      case "otp": {
        must(as === "worker" && state === "finalpaid", "The code can be entered only after full payment.");
        must(b.otp_tries < MAX_TRIES, "The code is locked. Contact support.");
        if (a.code !== codeFor(b.otp_nonce)) {
          await tx`update bookings set otp_tries = otp_tries + 1 where id = ${JOB}`;
          return false;
        }
        await tx`insert into payments (booking_id, kind, amount, status) values (${JOB}, 'payout', ${split(b.agreed_price).payout}, 'queued')`;
        await to("completed");
        break;
      }
      case "online": {
        must(as === "worker", "Only the worker can change this.");
        await tx`update workers set is_online = ${a.value === true} where id = ${b.worker_id}`;
        break;
      }
      case "review": {
        must(as === "client" && state === "completed", "You can rate after the job is finished.");
        must(Number.isInteger(a.stars) && a.stars >= 1 && a.stars <= 5, "Pick 1 to 5 stars.");
        await tx`insert into reviews (worker_id, booking_id, author, stars, comment)
                 values (${b.worker_id}, ${JOB}, ${b.client_name}, ${a.stars}, ${String(a.comment ?? "").slice(0, 500)})
                 on conflict (booking_id, author) do nothing`;
        break;
      }
      case "reset":
        await startJob(tx);
        break;
      default:
        must(false, "Unknown action.");
    }
    return true;
  }) as Promise<boolean>;
}
