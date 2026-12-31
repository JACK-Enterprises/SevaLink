// The LabourSathi API. The frontend passes every /api/... request here.
import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import * as admin from "./admin.ts";
import * as auth from "./auth.ts";
import * as bookings from "./bookings.ts";
import { databaseProblem, db, type Sql } from "./db.ts";
import * as files from "./files.ts";
import * as inbox from "./inbox.ts";
import * as wallet from "./wallet.ts";
import * as push from "./push.ts";
import { must, RuleError, type Body } from "./rules.ts";
import { live, settingsProblem, smsProvider } from "./sms.ts";
import * as workers from "./workers.ts";
import type { Role, User } from "../shared/types.ts";

const port = Number(process.env.API_PORT) || 4000;
// Reachable from this computer only. The frontend is the way in.
const host = process.env.API_HOST || "127.0.0.1";

const problem = settingsProblem();
if (problem) {
  console.error(`Cannot start: ${problem}`);
  process.exit(1);
}

const send = (res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store", ...headers });
  res.end(JSON.stringify(body));
};

const code = (err: unknown) => (err as { code?: string }).code;

/** The database cannot be reached or will not let the app in, as opposed to a mistake in a query. */
const offline = (err: unknown) =>
  /^(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENETUNREACH|EHOSTUNREACH|CONNECT_TIMEOUT|CONNECTION_\w+|28P01|28000|XX000|57P0\d)$/.test(code(err) ?? "");
const OFFLINE = "The app cannot reach its database right now. Please try again in a few minutes.";

async function readJson(req: IncomingMessage, limit: number): Promise<Body> {
  // A JSON content type cannot be sent by another website without permission.
  must(req.headers["content-type"]?.startsWith("application/json"), "Send JSON.", 415);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    must(size <= limit, "That is too large.", 413);
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    must(value && typeof value === "object", "Send JSON.", 400);
    return value;
  } catch (err) {
    if (err instanceof RuleError) throw err;
    throw new RuleError("Send JSON.", 400);
  }
}

type Context = { sql: Sql; me: User | null; token: string; query: URLSearchParams; body: Body; res: ServerResponse };
type Handler = (c: Context & { me: User }) => unknown;
/** Who may call it: anyone, any signed-in person, or one role. */
type Route = [who: "anyone" | "user" | Role, handler: Handler];

const signIn = async (c: Context, id: string) => {
  const token = await auth.startSession(c.sql, id);
  c.res.setHeader("set-cookie", auth.sessionCookie(token));
  return { ok: true };
};

const routes: Record<string, Route> = {
  "POST /api/auth/otp": ["anyone", (c) => auth.sendOtp(c.sql, c.body)],
  "POST /api/auth/register": ["anyone", async (c) => signIn(c, await auth.register(c.sql, c.body))],
  "POST /api/auth/reset": ["anyone", async (c) => (await auth.resetPassword(c.sql, c.body), { ok: true })],
  "POST /api/auth/login": ["anyone", async (c) => signIn(c, await auth.login(c.sql, c.body))],
  "POST /api/auth/code-login": ["anyone", async (c) => signIn(c, await auth.loginWithCode(c.sql, c.body))],
  "POST /api/auth/logout": ["anyone", async (c) => {
    if (c.token) await auth.endSession(c.sql, c.token);
    c.res.setHeader("set-cookie", auth.sessionCookie(""));
    return { ok: true };
  }],
  "GET /api/me": ["anyone", async (c) => {
    const me = c.me as User | null;
    if (!me) return { user: null };
    const [n] = await c.sql`select count(*)::int as unread from ls_notifications where user_id = ${me.id} and not seen`;
    const [w] = me.role === "worker" ? await c.sql`select status, online from ls_workers where user_id = ${me.id}` : [];
    return { user: me, unread: n.unread, messages: await inbox.unreadMessages(c.sql, me), worker: w ?? null };
  }],
  "POST /api/me": ["user", async (c) => (await auth.updateMe(c.sql, c.me, c.body), { ok: true })],
  "POST /api/me/password": ["user", async (c) => (await auth.changePassword(c.sql, c.me, c.token, c.body), { ok: true })],

  "GET /api/catalog": ["anyone", async (c) => ({ ...(await workers.catalog(c.sql, c.me)), mode: { live: live(), sms: Boolean(smsProvider()) } })],
  "GET /api/workers": ["anyone", (c) => workers.searchWorkers(c.sql, c.me, c.query)],
  "GET /api/worker": ["anyone", (c) => workers.workerDetail(c.sql, c.me, c.query.get("id") ?? "")],
  "POST /api/favourite": ["customer", async (c) => (await workers.setFavourite(c.sql, c.me, c.body), { ok: true })],

  "GET /api/worker/me": ["worker", (c) => workers.myWorker(c.sql, c.me)],
  "POST /api/worker/me": ["worker", async (c) => (await workers.saveProfile(c.sql, c.me, c.body), { ok: true })],
  "POST /api/worker/kyc": ["worker", async (c) => (await workers.checkIdentity(c.sql, c.me, c.body), { ok: true })],
  "POST /api/worker/ekyc": ["worker", async (c) => (await workers.testEkyc(c.sql, c.me, c.body), { ok: true })],
  "POST /api/worker/submit": ["worker", async (c) => (await workers.submitProfile(c.sql, c.me), { ok: true })],
  "POST /api/worker/online": ["worker", async (c) => (await workers.setOnline(c.sql, c.me, c.body), { ok: true })],
  "GET /api/worker/earnings": ["worker", (c) => workers.earnings(c.sql, c.me)],

  "POST /api/files": ["user", (c) => files.upload(c.sql, c.me, c.body)],
  "POST /api/files/remove": ["user", async (c) => (await files.removeFile(c.sql, c.me, String(c.body.id)), { ok: true })],

  "GET /api/bookings": ["user", (c) => bookings.listBookings(c.sql, c.me)],
  "POST /api/bookings": ["customer", (c) => bookings.createBooking(c.sql, c.me, c.body)],
  "GET /api/booking": ["user", (c) => bookings.getBooking(c.sql, c.me, c.query.get("id") ?? "")],
  "POST /api/booking": ["user", async (c) => {
    const id = String(c.body.id);
    const ok = await bookings.act(c.sql, c.me, id, (c.body.action ?? {}) as bookings.Action);
    return { ok, booking: await bookings.getBooking(c.sql, c.me, id) };
  }],

  "GET /api/wallet": ["customer", (c) => wallet.readWallet(c.sql, c.me)],
  "POST /api/wallet": ["customer", (c) => wallet.addMoney(c.sql, c.me, c.body)],

  "GET /api/inbox": ["user", (c) => inbox.inbox(c.sql, c.me)],
  "GET /api/support": ["user", (c) => inbox.supportThread(c.sql, c.me)],
  "POST /api/support": ["user", async (c) => (await inbox.askSupport(c.sql, c.me, c.body), { ok: true })],

  // "who" is the other person on the booking the notice is about, for their picture.
  "GET /api/notifications": ["user", (c) => c.sql`
    select n.id::int, n.body, n.link, n.seen, to_char(n.created_at at time zone 'Asia/Kolkata', 'DD Mon, HH24:MI') as "when",
           u.name as who, u.photo_id as "photoId"
    from ls_notifications n
    left join ls_bookings b on b.id = substring(n.link from 'id=(LS-[0-9]+)') and ${c.me.id} in (b.customer_id, b.worker_id)
    left join ls_users u on u.id = case when b.customer_id = ${c.me.id} then b.worker_id else b.customer_id end
    where n.user_id = ${c.me.id} order by n.id desc limit 50`],
  "POST /api/notifications": ["user", async (c) => {
    await c.sql`update ls_notifications set seen = true where user_id = ${c.me.id} and not seen`;
    return { ok: true };
  }],

  "GET /api/push": ["user", () => ({ key: push.publicKey() })],
  "POST /api/push": ["user", async (c) => (await push.subscribe(c.sql, c.me, c.body), { ok: true })],

  "GET /api/admin": ["admin", (c) => admin.read(c.sql, c.query.get("view") ?? "overview")],
  "POST /api/admin": ["admin", async (c) => (await admin.change(c.sql, c.me, c.body), { ok: true })],
};

async function health(res: ServerResponse) {
  const sql = db();
  if (!sql) return send(res, 200, { database: "not set up" });
  try {
    await sql`select 1 from ls_bookings limit 1`;
    send(res, 200, { database: "connected" });
  } catch (err) {
    console.error("Database error:", (err as Error).message);
    send(res, 200, { database: code(err) === "42P01" ? "tables missing" : "unreachable" });
  }
}

/**
 * Creates or upgrades the tables. Both files are safe to run again, and admin changes are kept.
 * If the database cannot be reached, it tries again, so no restart is needed once it is back.
 */
async function prepareDatabase() {
  const sql = db();
  if (!sql) return;
  try {
    for (const file of ["schema.sql", "seed.sql"]) await sql.unsafe(await readFile(new URL(`../db/${file}`, import.meta.url), "utf8"));
    console.log("Database tables are up to date.");
  } catch (err) {
    console.error("Could not update the database:", (err as Error).message);
    setTimeout(prepareDatabase, 30_000).unref();
  }
}
if (databaseProblem()) console.error(databaseProblem());
await prepareDatabase();

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/api/health") return await health(res);

    const sql = db();
    if (!sql) return send(res, 503, { error: "No database is set up. Add DATABASE_URL to backend/.env." });
    const token = auth.cookieToken(req.headers.cookie);

    const photo = req.method === "GET" && /^\/api\/files\/([0-9a-f-]{36})$/.exec(url.pathname);
    if (photo) {
      const f = await files.readFile(sql, await auth.sessionUser(sql, token), photo[1]);
      res.writeHead(200, {
        // A PDF is downloaded, not opened inside the app.
        ...(f.mime === "application/pdf" ? { "content-disposition": "attachment; filename=certificate.pdf" } : {}),
        "content-type": f.mime,
        "content-length": f.data.length,
        "x-content-type-options": "nosniff",
        "cache-control": f.private ? "private, no-store" : "public, max-age=86400",
      });
      return void res.end(f.data);
    }

    const route = routes[`${req.method} ${url.pathname}`];
    if (!route) return send(res, 404, { error: "Not found." });
    const [who, handler] = route;
    const me = await auth.sessionUser(sql, token);
    if (who !== "anyone") {
      must(me, "Please log in.", 401);
      must(who === "user" || me.role === who, "Your account cannot do that.", 403);
    }
    const body = req.method === "POST" ? await readJson(req, url.pathname === "/api/files" ? 7_200_000 : 20_000) : {};
    send(res, 200, await handler({ sql, me: me as User, token, query: url.searchParams, body, res }));
  } catch (err) {
    if (err instanceof RuleError) return send(res, err.status, { error: err.message });
    console.error("Server error:", (err as Error).message);
    send(res, 503, { error: offline(err) ? OFFLINE : code(err) === "42P01" ? "The database has no tables yet. Run: npm run db:setup" : "Something went wrong. Please try again." });
  }
});
// The web server in front keeps connections open for reuse. Closing them after Node's usual 5 seconds
// can cut off the next request with "connection reset", so stay open longer than it does.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
server.listen(port, host, () => {
  console.log(`API ready on http://${host}:${port}`);
  const sql = db();
  if (sql) push.startPushing(sql);
});
