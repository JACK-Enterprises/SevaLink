// The customer's wallet, and every refund. Payments are records only: no real money moves.
import { randomUUID } from "node:crypto";
import type { Sql, Tx } from "./db.ts";
import { int, must, type Body } from "./rules.ts";
import { PAY_METHODS, WALLET_MAX, WALLET_TOPUP_MAX, WALLET_TOPUP_MIN, type User, type Wallet } from "../shared/types.ts";

export const reference = () => `SANDBOX-${randomUUID().slice(0, 8).toUpperCase()}`;

export async function balance(sql: Sql | Tx, userId: string): Promise<number> {
  const [r] = await sql`select coalesce(sum(amount), 0)::int as n from ls_wallet where user_id = ${userId}`;
  return r.n;
}

/** One change to a wallet at a time, so the same money cannot be spent twice. */
const lock = (tx: Tx, userId: string) => tx`select 1 from ls_users where id = ${userId} for update`;

export async function readWallet(sql: Sql, me: User): Promise<Wallet> {
  const entries = await sql`
    select id::int, amount, note, booking_id as booking,
           to_char(created_at at time zone 'Asia/Kolkata', 'DD Mon, HH24:MI') as "when"
    from ls_wallet where user_id = ${me.id} order by id desc limit 100`;
  return { balance: await balance(sql, me.id), entries: entries as unknown as Wallet["entries"] };
}

export async function addMoney(sql: Sql, me: User, body: Body) {
  const amount = int(body.amount, WALLET_TOPUP_MIN, WALLET_TOPUP_MAX, "The amount");
  const method = String(body.method);
  must((PAY_METHODS as readonly string[]).includes(method), "Choose how to pay.");
  await sql.begin(async (tx) => {
    await lock(tx, me.id);
    must((await balance(tx, me.id)) + amount <= WALLET_MAX, `Your wallet can hold up to ₹${WALLET_MAX}.`);
    await tx`insert into ls_wallet (user_id, amount, note, method, reference)
             values (${me.id}, ${amount}, 'Money added', ${method}, ${reference()})`;
  });
  return readWallet(sql, me);
}

/** Takes a booking payment out of the wallet. */
export async function spend(tx: Tx, userId: string, amount: number, bookingId: string) {
  await lock(tx, userId);
  must((await balance(tx, userId)) >= amount, "Your wallet does not have enough. Add money or pay another way.");
  await tx`insert into ls_wallet (user_id, amount, note, booking_id, method, reference)
           values (${userId}, ${-amount}, 'Paid for a booking', ${bookingId}, 'Wallet', ${reference()})`;
}

/**
 * Records a refund. Whatever was paid from the wallet goes straight back into it,
 * and only the rest waits for the admin to send it.
 */
export async function refund(tx: Tx, bookingId: string, amount: number) {
  if (amount <= 0) return;
  const [b] = await tx`select customer_id from ls_bookings where id = ${bookingId}`;
  const [w] = await tx`
    select coalesce(-sum(amount), 0)::int as spent from ls_wallet where booking_id = ${bookingId} and user_id = ${b.customer_id}`;
  const back = Math.max(0, Math.min(amount, w.spent));
  if (back > 0)
    await tx`insert into ls_wallet (user_id, amount, note, booking_id, method, reference)
             values (${b.customer_id}, ${back}, 'Refund', ${bookingId}, 'Wallet', ${reference()})`;
  const method = back === amount ? "Wallet" : back ? `₹${back} to wallet` : "";
  await tx`insert into ls_payments (booking_id, kind, amount, method, status, reference)
           values (${bookingId}, 'refund', ${amount}, ${method}, ${back === amount ? "processed" : "processing"}, ${reference()})`;
}
