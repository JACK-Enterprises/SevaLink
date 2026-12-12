// Phone notifications through the browser's own push service (Web Push). No extra account is needed.
// A push carries no text: it wakes the app's service worker, which then reads the new notification.
import { createECDH, createHash, createPrivateKey, sign } from "node:crypto";
import { appSecret, type Sql } from "./db.ts";
import { must, text, type Body } from "./rules.ts";
import type { User } from "../shared/types.ts";

// Only the browser makers' push services. Anything else could make this server call any address.
const SERVICES = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;

const b64 = (v: Buffer | string) => Buffer.from(v).toString("base64url");

/** The server's signing key, made from APP_SECRET so there is nothing extra to set up. */
function keys() {
  const d = createHash("sha256").update(`web-push:${appSecret()}`).digest();
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(d);
  const point = ecdh.getPublicKey(); // 0x04, x, y
  const key = createPrivateKey({
    format: "jwk",
    key: { kty: "EC", crv: "P-256", d: b64(d), x: b64(point.subarray(1, 33)), y: b64(point.subarray(33)) },
  });
  return { key, publicKey: b64(point) };
}

export const publicKey = () => keys().publicKey;

export function authorization(endpoint: string) {
  const { key, publicKey } = keys();
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: process.env.PUSH_CONTACT || "mailto:support@laboursathi.in" };
  const unsigned = `${b64(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${b64(JSON.stringify(claims))}`;
  const signature = sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${unsigned}.${b64(signature)}, k=${publicKey}`;
}

export async function subscribe(sql: Sql, me: User, body: Body) {
  const endpoint = text(body.endpoint, 1000, "the subscription");
  if (body.off === true) return void (await sql`delete from ls_push where endpoint = ${endpoint} and user_id = ${me.id}`);
  const url = URL.canParse(endpoint) ? new URL(endpoint) : null;
  must(url?.protocol === "https:" && !url.port && SERVICES.test(url.hostname), "This browser's notification service is not supported.");
  await sql`insert into ls_push (endpoint, user_id) values (${endpoint}, ${me.id}) on conflict (endpoint) do update set user_id = excluded.user_id`;
}

/** Wakes the phones of everyone who has a notification that was not pushed yet. */
async function deliver(sql: Sql) {
  const fresh = await sql`update ls_notifications set pushed = true where not pushed returning user_id`;
  const ids = [...new Set(fresh.map((r) => r.user_id as string))];
  if (!ids.length) return;
  const targets = await sql`select endpoint from ls_push where user_id in ${sql(ids)}`;
  await Promise.all(targets.map(async ({ endpoint }) => {
    const res = await fetch(endpoint, { method: "POST", headers: { authorization: authorization(endpoint), ttl: "3600", urgency: "high" }, signal: AbortSignal.timeout(10_000) }).catch(() => null);
    // The browser dropped this subscription.
    if (res?.status === 404 || res?.status === 410) await sql`delete from ls_push where endpoint = ${endpoint}`;
  }));
}

export function startPushing(sql: Sql) {
  const turn = () => deliver(sql).catch((err) => console.error("Push error:", (err as Error).message)).finally(() => setTimeout(turn, 5000).unref());
  turn();
}
