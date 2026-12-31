// Sign-up, log in and sessions.
import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import { appSecret, type Sql } from "./db.ts";
import { checkPassword, hashPassword } from "./password.ts";
import { coords, log, must, phone, RuleError, text, type Body } from "./rules.ts";
import { live, sendCode, smsProvider } from "./sms.ts";
import type { User } from "../shared/types.ts";

const DAYS = 30;
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
type Purpose = "register" | "reset" | "login";
// A code made for one purpose does not work for another.
const otpHash = (purpose: Purpose, mobile: string, code: string) => createHmac("sha256", appSecret()).update(`${purpose}:${mobile}:${code}`).digest("hex");

// Every SMS costs money, so all numbers together also have an hourly limit.
let hour = { from: 0, sent: 0 };
function withinDailyBudget() {
  if (Date.now() - hour.from > 3600_000) hour = { from: Date.now(), sent: 0 };
  return ++hour.sent <= (Number(process.env.SMS_HOURLY_LIMIT) || 300);
}

export async function sendOtp(sql: Sql, body: Body) {
  const mobile = phone(body.phone);
  const purpose: Purpose = body.purpose === "reset" || body.purpose === "login" ? body.purpose : "register";
  const provider = smsProvider();
  must(provider || !live(), "Sign-up is closed: no SMS company is set up.", 503);
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // Five codes an hour for one number.
  const [row] = await sql`
    insert into ls_otps (phone, code_hash, expires_at) values (${mobile}, ${otpHash(purpose, mobile, code)}, now() + interval '5 minutes')
    on conflict (phone) do update set
      code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0,
      sends = case when ls_otps.window_start < now() - interval '1 hour' then 1 else ls_otps.sends + 1 end,
      window_start = case when ls_otps.window_start < now() - interval '1 hour' then now() else ls_otps.window_start end
    returning sends`;
  if (row.sends > 5) {
    await log(sql, null, "otp-limit", `Too many codes asked for a number ending ${mobile.slice(-4)}`, true);
    throw new RuleError("Too many codes asked. Try again in an hour.", 429);
  }
  // A reset or log-in code goes only to a number that has an account. The answer is the same either way.
  const skip = purpose !== "register" && !(await sql`select 1 from ls_users where phone = ${mobile} and role <> 'admin' and not blocked`).length;
  if (provider && !skip) {
    must(withinDailyBudget(), "Too many messages just now. Try again later.", 429);
    await sendCode(mobile, code);
  }
  if (provider) return { sent: true };
  // Test mode. A sign-up code is shown on screen. A reset or log-in code never is, because it opens an
  // existing account: it is printed in the server's own window for whoever runs the app.
  if (purpose === "register") return { sent: true, demoCode: code };
  if (!skip) console.log(`Test mode: ${purpose} code for ${mobile} is ${code}`);
  return { sent: true };
}

async function useOtp(sql: Sql, purpose: Purpose, mobile: string, code: unknown) {
  const [row] = await sql`update ls_otps set tries = tries + 1 where phone = ${mobile} and expires_at > now() returning code_hash, tries`;
  must(row, "That code has expired. Ask for a new one.");
  must(row.tries <= 5, "Too many wrong tries. Ask for a new code.", 429);
  must(typeof code === "string" && otpHash(purpose, mobile, code) === row.code_hash, "That code is not right.");
}

/** Logging in with a code sent by SMS. Admins always use their password. */
export async function loginWithCode(sql: Sql, body: Body) {
  const mobile = phone(body.phone);
  await useOtp(sql, "login", mobile, body.code);
  const [u] = await sql`select id from ls_users where phone = ${mobile} and role <> 'admin' and not blocked`;
  must(u, "That code is not right.");
  await sql`delete from ls_otps where phone = ${mobile}`;
  failed.delete(mobile);
  return u.id as string;
}

/** A new password for someone who forgot it, proved by a code sent to their phone. */
export async function resetPassword(sql: Sql, body: Body) {
  const mobile = phone(body.phone);
  const password = typeof body.password === "string" ? body.password : "";
  must(password.length >= 8 && password.length <= 100, "Use a password of at least 8 letters or numbers.");
  await useOtp(sql, "reset", mobile, body.code);
  // Admin passwords are changed on the server with: npm run admin:create
  const [u] = await sql`select id from ls_users where phone = ${mobile} and role <> 'admin' and not blocked`;
  must(u, "That code is not right.");
  await sql`update ls_users set password = ${hashPassword(password)} where id = ${u.id}`;
  await sql`delete from ls_sessions where user_id = ${u.id}`;
  await sql`delete from ls_otps where phone = ${mobile}`;
  failed.delete(mobile);
  await log(sql, u.id, "password-reset", "");
}

export async function register(sql: Sql, body: Body) {
  const role = body.role === "worker" ? "worker" : "customer";
  const mobile = phone(body.phone);
  const name = text(body.name, 60, "your full name");
  const password = typeof body.password === "string" ? body.password : "";
  must(password.length >= 8 && password.length <= 100, "Use a password of at least 8 letters or numbers.");
  const email = text(body.email, 120, "your email address", role === "worker");
  must(!email || /^\S+@\S+\.\S+$/.test(email), "Check the email address.");
  const address = text(body.address, 200, "your address");
  const city = text(body.city, 60, "your city");
  const pin = text(body.pin, 6, "your PIN code");
  must(/^[1-9]\d{5}$/.test(pin), "A PIN code has 6 digits.");
  const pos = coords(body.lat, body.lng);
  const idLast4 = typeof body.idLast4 === "string" && /^\d{4}$/.test(body.idLast4) && role === "customer" ? body.idLast4 : "";

  const [taken] = await sql`select 1 from ls_users where phone = ${mobile}`;
  must(!taken, "That mobile number already has an account. Log in instead.");
  await useOtp(sql, "register", mobile, body.code);

  return sql.begin(async (tx) => {
    const [user] = await tx`
      insert into ls_users (role, name, phone, email, password, address, city, pin, lat, lng, location_verified, id_last4)
      values (${role}, ${name}, ${mobile}, ${email}, ${hashPassword(password)}, ${address}, ${city}, ${pin},
              ${pos?.[0] ?? null}, ${pos?.[1] ?? null}, ${Boolean(pos)}, ${idLast4})
      returning id`;
    if (role === "worker") await tx`insert into ls_workers (user_id) values (${user.id})`;
    await tx`delete from ls_otps where phone = ${mobile}`;
    await log(tx, user.id, "registered", role);
    return user.id as string;
  });
}

// Failed log-ins per number, kept in memory: 8 in 15 minutes, then wait.
const failed = new Map<string, { n: number; until: number }>();

export async function login(sql: Sql, body: Body) {
  const mobile = phone(body.phone);
  const f = failed.get(mobile);
  if (f && f.n >= 8 && f.until > Date.now()) throw new RuleError("Too many wrong tries. Wait 15 minutes.", 429);
  const [u] = await sql`select id, password, blocked from ls_users where phone = ${mobile}`;
  const ok = checkPassword(typeof body.password === "string" ? body.password : "", u?.password ?? null);
  if (!u || !ok) {
    const n = f && f.until > Date.now() ? f.n + 1 : 1;
    failed.set(mobile, { n, until: Date.now() + 15 * 60_000 });
    if (n === 8) await log(sql, u?.id ?? null, "login-locked", `8 wrong passwords for a number ending ${mobile.slice(-4)}`, true);
    throw new RuleError("Wrong mobile number or password.", 401);
  }
  must(!u.blocked, "This account is blocked. Contact support.", 403);
  failed.delete(mobile);
  return u.id as string;
}

export async function startSession(sql: Sql, userId: string) {
  const token = randomBytes(32).toString("base64url");
  await sql`delete from ls_sessions where expires_at < now()`;
  await sql`insert into ls_sessions (token_hash, user_id, expires_at) values (${sha(token)}, ${userId}, now() + interval '30 days')`;
  return token;
}

export const endSession = (sql: Sql, token: string) => sql`delete from ls_sessions where token_hash = ${sha(token)}`;

export function sessionCookie(token: string) {
  const secure = process.env.COOKIE_SECURE === "true" || live() ? "; Secure" : "";
  return `ls_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? DAYS * 86400 : 0}${secure}`;
}

export const cookieToken = (header: string | undefined) => /(?:^|;\s*)ls_session=([\w-]+)/.exec(header ?? "")?.[1] ?? "";

export async function sessionUser(sql: Sql, token: string): Promise<User | null> {
  if (!token) return null;
  const [u] = await sql`
    select u.id, u.role, u.name, u.phone, u.email, u.photo_id as "photoId", u.address, u.city, u.pin, u.lat, u.lng,
           u.location_verified as "locationVerified"
    from ls_sessions s join ls_users u on u.id = s.user_id
    where s.token_hash = ${sha(token)} and s.expires_at > now() and not u.blocked`;
  return (u as User) ?? null;
}

export async function updateMe(sql: Sql, me: User, body: Body) {
  const name = text(body.name, 60, "your full name");
  const email = text(body.email, 120, "your email address", me.role === "worker");
  must(!email || /^\S+@\S+\.\S+$/.test(email), "Check the email address.");
  const address = text(body.address, 200, "your address", me.role !== "admin");
  const city = text(body.city, 60, "your city", me.role !== "admin");
  const pin = text(body.pin, 6, "your PIN code", me.role !== "admin");
  must(!pin || /^[1-9]\d{5}$/.test(pin), "A PIN code has 6 digits.");
  const pos = coords(body.lat, body.lng);
  // Changing the address means the worker's address has to be checked again.
  if (me.role === "worker" && (address !== me.address || pin !== me.pin))
    await sql`update ls_workers set address_checked = false where user_id = ${me.id}`;
  await sql`
    update ls_users set name = ${name}, email = ${email}, address = ${address}, city = ${city}, pin = ${pin},
      lat = ${pos?.[0] ?? me.lat}, lng = ${pos?.[1] ?? me.lng}, location_verified = ${pos ? true : me.locationVerified}
    where id = ${me.id}`;
}

export async function changePassword(sql: Sql, me: User, token: string, body: Body) {
  const next = typeof body.next === "string" ? body.next : "";
  must(next.length >= 8 && next.length <= 100, "Use a password of at least 8 letters or numbers.");
  const [u] = await sql`select password from ls_users where id = ${me.id}`;
  must(checkPassword(typeof body.current === "string" ? body.current : "", u.password), "Your current password is not right.");
  await sql`update ls_users set password = ${hashPassword(next)} where id = ${me.id}`;
  // Log out every other device.
  await sql`delete from ls_sessions where user_id = ${me.id} and token_hash <> ${sha(token)}`;
}
