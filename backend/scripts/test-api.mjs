// Checks every screen loads and every rule holds, against a running app with a database.
// It creates accounts and changes settings, so test-run.mjs gives it an empty schema of its own.
import { spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { fileURLToPath } from "node:url";
import { connect } from "./connect.mjs";
import { databaseSettings } from "../src/database-url.ts";

const base = process.env.APP_URL || "http://localhost:3000";

if (!process.env.DB_SCHEMA?.startsWith("ls_test_")) {
  console.error("This test changes data. Run it with: npm test (it uses a throwaway schema).");
  process.exit(1);
}
const secret = process.env.APP_SECRET || databaseSettings().password;

let failures = 0;
const check = (name, ok, extra) => {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(extra)?.slice(0, 600)}`}`);
};

/** One person's browser: keeps its own session cookie. */
function browser() {
  let cookie = "";
  const call = async (method, path, body, type = "application/json") => {
    const res = await fetch(base + path, {
      method,
      headers: { ...(body ? { "content-type": type } : {}), ...(cookie ? { cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  };
  return {
    status: async (path) => (await fetch(base + path, { headers: cookie ? { cookie } : {} })).status,
    get: (path) => call("GET", path),
    post: (path, body = {}, type) => call("POST", path, body, type),
  };
}

const guest = browser();
let health;
for (let i = 0; i < 60; i++) {
  health = (await guest.get("/api/health").catch(() => null))?.data;
  if (health?.database === "connected") break;
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
if (health?.database !== "connected") {
  console.error(`The app at ${base} has no database connection:`, health);
  process.exit(1);
}

const screens = [
  "/", "/help", "/login", "/register", "/forgot", "/notifications", "/verify", "/sw.js",
  "/manifest.webmanifest", "/icon.svg", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png",
  "/customer", "/customer/search", "/customer/worker", "/customer/book", "/customer/booking", "/customer/bookings", "/customer/account",
  "/worker", "/worker/jobs", "/worker/job", "/worker/earnings", "/worker/profile", "/worker/account",
  "/messages", "/messages/support", "/customer/wallet",
  "/admin", "/admin/workers", "/admin/users", "/admin/bookings", "/admin/payments", "/admin/problems",
  "/admin/categories", "/admin/reviews", "/admin/announcements", "/admin/activity", "/admin/settings",
];
const broken = [];
for (const path of screens) {
  const res = await fetch(base + path);
  if (!res.ok) broken.push(`${path} ${res.status}`);
}
check(`${screens.length} screens load`, broken.length === 0, broken);

let r = await guest.get("/api/catalog");
check("12 service categories", r.data.categories.length === 12, r.data);
check("test mode is announced", r.data.mode.live === false && r.data.mode.sms === false, r.data.mode);
const home = await fetch(`${base}/`);
check("security headers are sent", home.headers.get("x-frame-options") === "SAMEORIGIN" && home.headers.get("x-content-type-options") === "nosniff", [...home.headers]);

// ---- accounts ----
const PASSWORD = "test-password-123";
const person = (role, name, phone, extra = {}) => ({
  role, name, phone, password: PASSWORD, email: role === "worker" ? "w@example.com" : "",
  address: "12, 3rd Street, T. Nagar", city: "Chennai", pin: "600017", lat: 13.0418, lng: 80.2341, ...extra,
});
async function signUp(client, who) {
  const code = (await client.post("/api/auth/otp", { phone: who.phone })).data.demoCode;
  return client.post("/api/auth/register", { ...who, code });
}

const customer = browser();
const worker = browser();
const stranger = browser();
const boss = browser();

const otp = (await customer.post("/api/auth/otp", { phone: "9111111111" })).data.demoCode;
r = await customer.post("/api/auth/register", { ...person("customer", "Priya Nair", "9111111111"), code: otp === "000000" ? "111111" : "000000" });
check("wrong OTP is refused", r.status === 409, r);
r = await customer.post("/api/auth/register", { ...person("customer", "Priya Nair", "9111111111"), code: otp });
check("customer registers", r.status === 200, r);
r = await customer.get("/api/me");
check("customer is signed in", r.data.user?.role === "customer" && r.data.user.locationVerified === true, r.data);
r = await signUp(browser(), person("admin", "Sneaky", "9111111112"));
r = (await browser().post("/api/auth/login", { phone: "9111111112", password: PASSWORD }));
check("nobody can register as admin", r.status === 200, r);
r = await signUp(stranger, person("customer", "Other Person", "9111111113"));
check("second customer registers", r.status === 200, r);
r = await browser().post("/api/auth/login", { phone: "9111111111", password: "wrong-password" });
check("wrong password is refused", r.status === 401, r);

r = await signUp(worker, person("worker", "Ramesh Kumar", "9222222222"));
check("worker registers", r.status === 200, r);

const admin = spawnSync(process.execPath, ["scripts/admin.mjs"], {
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  env: { ...process.env, ADMIN_PHONE: "9333333333", ADMIN_PASSWORD: PASSWORD },
  encoding: "utf8",
});
check("admin account is created", admin.status === 0, admin.stderr);
r = await boss.post("/api/auth/login", { phone: "9333333333", password: PASSWORD });
check("admin logs in", r.status === 200, r);

r = await guest.get("/api/admin?view=overview");
check("admin data needs a login", r.status === 401, r);
r = await customer.get("/api/admin?view=users");
check("customer cannot read admin data", r.status === 403, r);
r = await customer.post("/api/auth/logout", {}, "text/plain");
r = await customer.post("/api/me", {}, "text/plain");
check("non-JSON request is refused", r.status === 415, r);
r = await customer.post("/api/auth/login", { phone: "9111111111", password: PASSWORD });

// ---- forgotten password ----
// Reset codes are never sent back to the screen, so the test writes one of its own into the database.
const sql = connect();
const plant = (mobile, code) => sql`
  update ls_otps set tries = 0, expires_at = now() + interval '5 minutes',
    code_hash = ${createHmac("sha256", secret).update(`reset:${mobile}:${code}`).digest("hex")}
  where phone = ${mobile}`;
r = await guest.post("/api/auth/otp", { phone: "9111111113", purpose: "reset" });
check("a reset code is never shown on screen", r.status === 200 && r.data.demoCode === undefined, r.data);
r = await guest.post("/api/auth/otp", { phone: "9555555555", purpose: "reset" });
check("an unknown number gets the same answer", r.status === 200 && r.data.sent === true && r.data.demoCode === undefined, r.data);
const signupCode = (await guest.post("/api/auth/otp", { phone: "9111111113" })).data.demoCode;
r = await guest.post("/api/auth/reset", { phone: "9111111113", code: signupCode, password: "brand-new-pass-1" });
check("a sign-up code cannot reset a password", r.status === 409, r);
await guest.post("/api/auth/otp", { phone: "9111111113", purpose: "reset" });
await plant("9111111113", "424242");
r = await guest.post("/api/auth/reset", { phone: "9111111113", code: "424242", password: "brand-new-pass-1" });
check("password is reset with the right code", r.status === 200, r);
r = await stranger.get("/api/me");
check("reset signs the account out everywhere", r.data.user === null, r.data);
r = await browser().post("/api/auth/login", { phone: "9111111113", password: PASSWORD });
check("old password stops working", r.status === 401, r);
r = await stranger.post("/api/auth/login", { phone: "9111111113", password: "brand-new-pass-1" });
check("new password works", r.status === 200, r);
await guest.post("/api/auth/otp", { phone: "9333333333", purpose: "reset" });
await sql`insert into ls_otps (phone, code_hash, expires_at) values ('9333333333', '', now()) on conflict (phone) do nothing`;
await plant("9333333333", "424242");
r = await guest.post("/api/auth/reset", { phone: "9333333333", code: "424242", password: "brand-new-pass-1" });
check("an admin password cannot be reset by SMS", r.status === 409, r);

// ---- phone alerts ----
r = await stranger.get("/api/push");
check("phone alerts have a public key", Buffer.from(r.data.key, "base64url").length === 65, r.data);
for (const endpoint of ["http://fcm.googleapis.com/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.evil.example/x", "not an address"]) {
  r = await stranger.post("/api/push", { endpoint });
  check(`alert address refused: ${endpoint}`, r.status === 409, r);
}
r = await stranger.post("/api/push", { endpoint: "https://fcm.googleapis.com/fcm/send/test-device" });
const added = r.status;
r = await stranger.post("/api/push", { endpoint: "https://fcm.googleapis.com/fcm/send/test-device", off: true });
check("phone alerts turn on and off", added === 200 && r.status === 200, r);
r = await guest.post("/api/push", { endpoint: "https://fcm.googleapis.com/fcm/send/test-device" });
check("phone alerts need a login", r.status === 401, r);

// ---- worker onboarding ----
r = await worker.post("/api/worker/submit");
check("incomplete profile cannot be sent", r.status === 409, r);
const picture = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(200)]).toString("base64");
r = await worker.post("/api/files", { kind: "photo", data: picture });
check("profile photo uploads", r.status === 200 && r.data.id, r);
r = await worker.post("/api/files", { kind: "photo", data: Buffer.from("<svg>".repeat(40)).toString("base64") });
check("a file that is not a photo is refused", r.status === 409, r);
await worker.post("/api/files", { kind: "portfolio", data: picture, caption: "Switchboard" });
r = await worker.post("/api/worker/kyc", { name: "Ramesh Kumar", last4: "4321", consent: true });
check("an ID photo is needed", r.status === 409, r);
const idPhoto = `/api/files/${(await worker.post("/api/files", { kind: "idcard", data: picture })).data.id}`;
check("ID photo is private", (await guest.status(idPhoto)) === 404 && (await customer.status(idPhoto)) === 404, idPhoto);
check("owner and admin can open the ID photo", (await worker.status(idPhoto)) === 200 && (await boss.status(idPhoto)) === 200, idPhoto);
r = await worker.post("/api/worker/kyc", { name: "Ramesh Kumar", last4: "123456789012", consent: true });
check("full Aadhaar number is refused", r.status === 409, r);
r = await worker.post("/api/worker/kyc", { name: "Ramesh Kumar", last4: "4321", consent: true });
check("ID is sent for checking", r.status === 200, r);
r = await worker.get("/api/worker/me");
check("ID waits for an admin", r.data.kycSent === true && r.data.kycDone === false, r.data);

const profile = {
  about: "House wiring and fans", skills: "Wiring", languages: "Tamil, English", years: 9, radiusKm: 10,
  days: [0, 1, 2, 3, 4, 5, 6], start: "00:00", end: "23:59", emergencyName: "Sita", emergencyPhone: "9444444444",
  payoutKind: "upi", upi: "ramesh@okbank",
  rates: [{ categoryId: "electrician", hourly: 300, daily: 1800, fixed: 800 }],
};
r = await worker.post("/api/worker/me", { ...profile, rates: [{ categoryId: "electrician", hourly: 5000 }] });
check("price above the admin limit is refused", r.status === 409, r);
r = await worker.post("/api/worker/me", profile);
check("profile is saved", r.status === 200, r);
r = await worker.get("/api/worker/me");
check("bank details are masked", r.data.payoutHint.includes("•") && !JSON.stringify(r.data).includes("ramesh@okbank"), r.data);
r = await worker.post("/api/worker/submit");
check("profile is sent for approval", r.status === 200, r);

r = await guest.get("/api/workers");
check("unapproved worker is hidden", r.data.length === 0, r.data);
const workerId = (await worker.get("/api/me")).data.user.id;
const request = { workerId, categoryId: "electrician", unit: "fixed", kind: "instant", details: "Fan is not working", address: "Flat 204, 12th Main", lat: 13.04, lng: 80.23 };
r = await customer.post("/api/bookings", request);
check("unapproved worker cannot be booked", r.status === 409, r);
r = await worker.post("/api/worker/online", { online: true });
check("unapproved worker cannot go online", r.status === 409, r);

r = await boss.post("/api/admin", { type: "reject", workerId, reason: "Photo is not clear" });
check("admin rejects", r.status === 200, r);
r = await worker.get("/api/worker/me");
check("worker sees why", r.data.status === "rejected" && r.data.rejectReason === "Photo is not clear", r.data);
r = await worker.post("/api/worker/submit");
check("worker can send again", r.status === 200, r);
r = await boss.post("/api/admin", { type: "approve", workerId, addressChecked: true, skillsChecked: true });
check("approval needs the ID to be looked at", r.status === 409, r);
r = await boss.post("/api/admin", { type: "approve", workerId, idChecked: true, addressChecked: true, skillsChecked: true });
check("admin approves", r.status === 200, r);
check("ID photo is deleted after approval", (await boss.status(idPhoto)) === 404, idPhoto);

r = await guest.get("/api/workers?cat=electrician&lat=13.04&lng=80.23");
const listed = r.data[0];
check("approved worker is found nearby", r.data.length === 1 && listed.km < 1 && listed.badges.id && listed.badges.skills, r.data);
check("search never shows phone or street", !JSON.stringify(r.data).match(/9222222222|3rd Street|ramesh@/), r.data);
r = await customer.post("/api/bookings", request);
check("offline worker cannot be booked instantly", r.status === 409, r);
await worker.post("/api/worker/online", { online: true });
r = await customer.post("/api/favourite", { workerId, on: true });
r = await customer.get("/api/workers?fav=1");
check("favourite worker is listed", r.data.length === 1 && r.data[0].favourite, r.data);

// ---- booking with bargaining ----
const view = async (who, id) => (await who.get(`/api/booking?id=${id}`)).data;
const act = async (who, id, action) => who.post("/api/booking", { id, action });
const newBooking = async (extra = {}) => (await customer.post("/api/bookings", { ...request, ...extra })).data.id;

r = await customer.post("/api/bookings", request);
const id = r.data.id;
check("booking request is sent", r.status === 200 && /^LS-\d+$/.test(id), r);
let b = await view(worker, id);
check("worker sees listed price", b.listedPrice === 800 && b.chat.some((m) => m.amount === 800 && m.status === "open"), b);
check("address is hidden until agreed", !b.address.includes("Flat 204"), b.address);
r = await stranger.get(`/api/booking?id=${id}`);
check("another customer cannot read it", r.status === 404, r);
r = await act(customer, id, { type: "say", text: "call me 98765 43210" });
check("phone number is blocked", r.status === 409, r);
r = await act(customer, id, { type: "say", text: "Please bring a ladder" });
check("message is saved", r.data.booking?.chat.at(-1).text === "Please bring a ladder", r);
r = await act(customer, id, { type: "accept" });
check("cannot accept your own price", r.status === 409, r);
r = await act(worker, id, { type: "offer", amount: 5 });
check("price below the limit is refused", r.status === 409, r);
r = await act(worker, id, { type: "offer", amount: 1000 });
check("worker sends a counter price", r.data.booking?.chat.at(-1).amount === 1000, r);
r = await act(customer, id, { type: "offer", amount: 900 });
r = await act(worker, id, { type: "accept" });
check("worker accepts 900", r.data.booking?.state === "locked" && r.data.booking.price === 900, r);
check("address is shown after agreeing", r.data.booking?.address === "Flat 204, 12th Main", r.data);
r = await act(customer, id, { type: "offer", amount: 500 });
check("no new price after agreeing", r.status === 409, r);
r = await act(worker, id, { type: "pay", method: "UPI" });
check("worker cannot pay", r.status === 409, r);
r = await act(customer, id, { type: "pay", method: "Bitcoin" });
check("unknown payment method is refused", r.status === 409, r);
r = await act(customer, id, { type: "pay", method: "PhonePe" });
const code = r.data.booking?.otp;
check("first half confirms and gives a code", r.data.booking?.state === "advance" && /^\d{6}$/.test(code), r);
b = await view(worker, id);
check("worker never receives the code", b.otp === null && !JSON.stringify(b).includes(code), b);
r = await act(worker, id, { type: "code", code });
check("code is refused before full payment", r.status === 409, r);
r = await act(customer, id, { type: "locate", lat: 13.05, lng: 80.24 });
check("a customer cannot post the worker's location", r.status === 409, r);
await act(worker, id, { type: "locate", lat: 13.05, lng: 80.24 });
b = await view(customer, id);
check("customer sees the worker on the way", b.mover?.[0] === 13.05 && b.mover[1] === 80.24, b.mover);
await act(worker, id, { type: "stoplocate" });
check("worker can stop sharing", (await view(customer, id)).mover === null);
await act(worker, id, { type: "locate", lat: 13.05, lng: 80.24 });
await act(worker, id, { type: "arrived" });
const [spot] = await sql`select worker_lat from ls_bookings where id = ${id}`;
check("location is erased on arrival", spot.worker_lat === null, spot);
r = await act(worker, id, { type: "locate", lat: 13.05, lng: 80.24 });
check("no location sharing after arrival", r.status === 409, r);
r = await act(worker, id, { type: "workdone" });
check("work is done", r.data.booking?.state === "workdone", r);
r = await act(customer, id, { type: "cancel" });
check("cannot cancel after the work", r.status === 409, r);
r = await act(customer, id, { type: "pay", method: "Net banking" });
check("second half is paid", r.data.booking?.state === "finalpaid" && r.data.booking.otp === code, r);
r = await act(worker, id, { type: "code", code: code === "000000" ? "111111" : "000000" });
check("wrong code is counted", r.data.ok === false && r.data.booking.otpTries === 1, r);
r = await act(worker, id, { type: "code", code });
check("right code finishes the job", r.data.ok === true && r.data.booking.state === "completed", r);
r = await worker.get("/api/worker/earnings");
check("worker gets price less 1%", r.data.total === 891 && r.data.commission === 9, r.data);
r = await boss.get("/api/admin?view=overview");
check("admin sees 1% from each side", r.data.customerFee === 9 && r.data.workerFee === 9 && r.data.completed === 1, r.data);
r = await act(customer, id, { type: "review", stars: 5, comment: "Very good" });
check("customer rates the worker", r.data.booking?.reviewed === true, r);
r = await act(worker, id, { type: "review", stars: 4, comment: "Kind" });
check("worker rates the customer", r.data.booking?.reviewed === true, r);
r = await guest.get(`/api/worker?id=${workerId}`);
check("review and rating are shown", r.data.rating === 5 && r.data.reviewList[0]?.comment === "Very good" && r.data.jobs === 1, r.data);

// ---- cancellation and refunds ----
const agreeAndPay = async (bookingId) => {
  await act(worker, bookingId, { type: "accept" });
  await act(customer, bookingId, { type: "pay", method: "UPI" });
};
let next = await newBooking();
r = await act(customer, next, { type: "cancel" });
check("free cancel before acceptance", r.data.booking?.state === "cancelled" && r.data.booking.refund === null, r);
next = await newBooking();
await agreeAndPay(next);
r = await act(customer, next, { type: "cancel" });
check("full refund inside the free time", r.data.booking?.refund?.amount === 404, r);
r = await boss.get("/api/admin?view=payments");
const refund = r.data.find((p) => p.booking === next && p.kind === "refund");
r = await boss.post("/api/admin", { type: "refundDone", paymentId: refund.id });
r = await view(customer, next);
check("customer sees the refund processed", r.refund?.status === "processed", r);

const rules = { cancel_fee_percent: 10, free_cancel_minutes: 0, no_show_minutes: 30, customer_fee_percent: 1, worker_fee_percent: 1, cash_allowed: 0 };
r = await boss.post("/api/admin", { type: "settings", ...rules });
check("admin changes the cancellation rules", r.status === 200, r);
next = await newBooking();
await agreeAndPay(next);
await new Promise((resolve) => setTimeout(resolve, 50));
r = await act(customer, next, { type: "cancel" });
check("late cancel keeps a 10% fee", r.data.booking?.refund?.amount === 324, r.data?.booking);
next = await newBooking();
await agreeAndPay(next);
r = await act(worker, next, { type: "cancel" });
check("worker cancel refunds everything", r.data.booking?.refund?.amount === 404, r);

// ---- disputes and the code lock ----
next = await newBooking();
await agreeAndPay(next);
await act(worker, next, { type: "arrived" });
r = await act(customer, next, { type: "dispute", reason: "Fan still does not work" });
check("problem puts the money on hold", r.data.booking?.state === "disputed", r);
r = await act(worker, next, { type: "workdone" });
check("job cannot move while on hold", r.status === 409, r);
r = await boss.get("/api/admin?view=complaints");
const problem = r.data.find((x) => x.booking === next);
r = await boss.post("/api/admin", { type: "resolve", complaintId: problem.id, refundPercent: 50, resolution: "Half refund" });
check("admin settles the problem", r.status === 200, r);
r = await boss.get("/api/admin?view=payments");
const rows = r.data.filter((p) => p.booking === next);
const back = rows.find((p) => p.kind === "refund");
const out = rows.find((p) => p.kind === "payout");
check("refund, payout and fees add up to what was paid", back.amount + out.amount + out.feeWorker + out.feeCustomer === 404, rows);

next = await newBooking();
await agreeAndPay(next);
await act(worker, next, { type: "arrived" });
await act(worker, next, { type: "workdone" });
const second = (await act(customer, next, { type: "pay", method: "UPI" })).data.booking.otp;
for (let i = 0; i < 5; i++) await act(worker, next, { type: "code", code: second === "000000" ? "111111" : "000000" });
r = await act(worker, next, { type: "code", code: second });
check("code is blocked after 5 wrong tries", r.status === 409, r);

// ---- scheduled bookings ----
const when = new Date(Date.now() + 2 * 86400_000 + 5.5 * 3600_000).toISOString().slice(0, 11) + "11:00";
r = await customer.post("/api/bookings", { ...request, kind: "scheduled", scheduledAt: when, unit: "hourly", units: 3 });
check("scheduled hourly booking", r.status === 200 && (await view(customer, r.data.id)).listedPrice === 900, r);
r = await customer.post("/api/bookings", { ...request, kind: "scheduled", scheduledAt: "2020-01-01T10:00" });
check("past time is refused", r.status === 409, r);

// ---- commission set by the admin, material cost and cash ----
r = await boss.post("/api/admin", { type: "settings", ...rules, customer_fee_percent: 11 });
check("commission above 10% is refused", r.status === 409, r);
r = await boss.post("/api/admin", { type: "settings", ...rules, customer_fee_percent: 2, worker_fee_percent: 3, cash_allowed: 1 });
check("admin changes commission and allows cash", r.status === 200, r);
r = await guest.get("/api/catalog");
check("new commission is published", r.data.fees.customer === 2 && r.data.fees.worker === 3 && r.data.fees.cash === true, r.data.fees);
next = await newBooking();
await agreeAndPay(next);
r = await boss.post("/api/admin", { type: "settings", ...rules, cash_allowed: 1 });
b = await view(customer, next);
check("a booking keeps the commission it was made with", b.customerPct === 2 && b.workerPct === 3, b);
r = await act(customer, next, { type: "extra", amount: 150, note: "Capacitor" });
check("a customer cannot add material cost", r.status === 409, r);
r = await act(worker, next, { type: "extra", amount: 150, note: "Capacitor" });
check("material cost needs arrival first", r.status === 409, r);
await act(worker, next, { type: "arrived" });
r = await act(worker, next, { type: "extra", amount: 150, note: "" });
check("material cost needs a note", r.status === 409, r);
r = await act(worker, next, { type: "extra", amount: 60000, note: "Too much" });
check("material cost has a limit", r.status === 409, r);
r = await act(worker, next, { type: "extra", amount: 150, note: "Capacitor" });
check("material cost is added", r.data.booking?.extras === 150 && r.data.booking.extrasNote === "Capacitor", r);
await act(worker, next, { type: "workdone" });
r = await act(customer, next, { type: "pay", method: "Cash" });
const cashCode = r.data.booking?.otp;
check("second half can be paid in cash", r.data.booking?.state === "finalpaid" && r.data.booking.paidCash > 0, r);
const before = (await worker.get("/api/worker/earnings")).data.total;
r = await act(worker, next, { type: "code", code: cashCode });
const earned = (await worker.get("/api/worker/earnings")).data.total - before;
// 800 price: customer pays 408 first. Worker is due 800 - 24 + 150 = 926, of which cash covers the rest.
const [cashRow] = await sql`select amount::int from ls_payments where booking_id = ${next} and status = 'cash'`;
check("payout is what is left after the cash", r.data.ok === true && earned === Math.max(0, 926 - cashRow.amount), { earned, cashRow });
await boss.post("/api/admin", { type: "settings", ...rules });
next = await newBooking();
await agreeAndPay(next);
await act(worker, next, { type: "arrived" });
await act(worker, next, { type: "workdone" });
r = await act(customer, next, { type: "pay", method: "Cash" });
check("cash is refused when the admin has not allowed it", r.status === 409, r);

// ---- test e-KYC, certificates and login by code ----
const second2 = browser();
await signUp(second2, person("worker", "Salma Begum", "9222222223"));
r = await second2.post("/api/worker/ekyc", { name: "Salma Begum", last4: "1111", consent: false });
check("e-KYC needs consent", r.status === 409, r);
r = await second2.post("/api/worker/ekyc", { name: "Salma Begum", last4: "123456789012", consent: true });
check("e-KYC never takes a full Aadhaar number", r.status === 409, r);
r = await second2.post("/api/worker/ekyc", { name: "Salma Begum", last4: "1111", consent: true });
check("test e-KYC marks the ID as checked", r.status === 200 && (await second2.get("/api/worker/me")).data.kycDone === true, r);
r = await customer.post("/api/worker/ekyc", { name: "Priya", last4: "1111", consent: true });
check("customers cannot use worker e-KYC", r.status === 403, r);
const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(300)]).toString("base64");
r = await second2.post("/api/files", { kind: "certificate", data: pdf, caption: "ITI.pdf" });
check("certificate PDF uploads", r.status === 200 && r.data.id, r);
const cert = `/api/files/${r.data.id}`;
check("certificate is private", (await guest.status(cert)) === 404 && (await customer.status(cert)) === 404, cert);
check("owner and admin can open the certificate", (await second2.status(cert)) === 200 && (await boss.status(cert)) === 200, cert);
r = await second2.post("/api/files", { kind: "certificate", data: Buffer.from("<html>".repeat(40)).toString("base64") });
check("a certificate must be a PDF or photo", r.status === 409, r);
r = await customer.post("/api/files", { kind: "certificate", data: pdf });
check("customers cannot add certificates", r.status === 403, r);
r = await second2.post("/api/files/remove", { id: cert.split("/").pop() });
check("certificate can be removed", r.status === 200 && (await second2.status(cert)) === 404, r);

r = await guest.post("/api/auth/otp", { phone: "9111111111", purpose: "login" });
check("a login code is never shown on screen", r.status === 200 && r.data.demoCode === undefined, r.data);
await sql`insert into ls_otps (phone, code_hash, expires_at) values ('9111111111', '', now()) on conflict (phone) do nothing`;
await sql`update ls_otps set tries = 0, expires_at = now() + interval '5 minutes',
  code_hash = ${createHmac("sha256", secret).update("login:9111111111:515151").digest("hex")} where phone = '9111111111'`;
const byCode = browser();
r = await byCode.post("/api/auth/code-login", { phone: "9111111111", code: "515151" });
check("login with a code works", r.status === 200 && (await byCode.get("/api/me")).data.user?.role === "customer", r);
r = await browser().post("/api/auth/code-login", { phone: "9111111111", code: "515151" });
check("a login code works only once", r.status === 409, r);

// ---- wallet ----
const wallet = async (who = customer) => (await who.get("/api/wallet")).data;
r = await wallet();
check("wallet starts empty", r.balance === 0 && r.entries.length === 0, r);
for (const [body, why] of [[{ amount: 50, method: "UPI" }, "too little"], [{ amount: 20000, method: "UPI" }, "too much"], [{ amount: 100.5, method: "UPI" }, "not whole"], [{ amount: 500, method: "Bitcoin" }, "unknown method"]]) {
  r = await customer.post("/api/wallet", body);
  check(`adding money is refused: ${why}`, r.status === 409, r);
}
r = await worker.get("/api/wallet");
check("workers have no wallet", r.status === 403, r);
r = await guest.get("/api/wallet");
check("wallet needs a login", r.status === 401, r);
r = await customer.post("/api/wallet", { amount: 2000, method: "UPI" });
check("money is added", r.data.balance === 2000 && r.data.entries[0].amount === 2000, r);
await customer.post("/api/wallet", { amount: 10000, method: "PhonePe" });
r = await customer.post("/api/wallet", { amount: 10000, method: "PhonePe" });
check("wallet has an upper limit", r.status === 409, r);
r = await stranger.post("/api/bookings", request);
const poor = r.data.id;
await act(worker, poor, { type: "accept" });
r = await act(stranger, poor, { type: "pay", method: "Wallet" });
check("an empty wallet cannot pay", r.status === 409 && (await view(stranger, poor)).state === "locked", r);
await act(stranger, poor, { type: "cancel" });

let have = (await wallet()).balance;
next = await newBooking();
await act(worker, next, { type: "accept" });
r = await act(customer, next, { type: "pay", method: "Wallet" });
check("first half is paid from the wallet", r.data.booking?.state === "advance" && r.data.booking.walletBalance === have - 404, r.data);
r = await act(worker, next, { type: "cancel" });
check("worker cancel puts it straight back", r.data.booking?.state === "cancelled" && (await wallet()).balance === have, await wallet());
b = await view(customer, next);
check("the wallet refund needs no admin", b.refund?.status === "processed" && b.refund.toWallet === 404, b.refund);

next = await newBooking();
await act(worker, next, { type: "accept" });
await act(customer, next, { type: "pay", method: "UPI" });
await act(worker, next, { type: "arrived" });
await act(worker, next, { type: "workdone" });
await act(customer, next, { type: "pay", method: "Wallet" });
await act(customer, next, { type: "dispute", reason: "Not working" });
r = (await boss.get("/api/admin?view=complaints")).data.find((x) => x.booking === next);
await boss.post("/api/admin", { type: "resolve", complaintId: r.id, refundPercent: 100, resolution: "Full refund" });
b = await view(customer, next);
check("a mixed refund returns only the wallet part", b.refund?.amount === 808 && b.refund.toWallet === 404 && b.refund.status === "processing" && b.walletBalance === have, b.refund);

next = await newBooking();
await act(worker, next, { type: "accept" });
const spend = await Promise.all([act(customer, next, { type: "pay", method: "Wallet" }), act(customer, next, { type: "pay", method: "Wallet" })]);
check("paying twice at once charges once", spend.filter((x) => x.status === 200).length === 1 && (await wallet()).balance === have - 404, spend.map((x) => x.status));
await act(worker, next, { type: "cancel" });

// ---- changing the time ----
const day = (n, time) => new Date(Date.now() + n * 86400_000 + 5.5 * 3600_000).toISOString().slice(0, 11) + time;
next = await newBooking({ kind: "scheduled", scheduledAt: day(2, "11:00") });
r = await act(customer, next, { type: "reschedule", at: "2020-01-01T10:00" });
check("a past time is refused", r.status === 409, r);
r = await act(customer, next, { type: "reschedule", at: day(90, "10:00") });
check("a time beyond 60 days is refused", r.status === 409, r);
r = await act(customer, next, { type: "reschedule", at: day(2, "11:00") });
check("the same time is refused", r.status === 409, r);
r = await act(stranger, next, { type: "reschedule", at: day(3, "15:00") });
check("others cannot change the time", r.status === 404, r);
r = await act(customer, next, { type: "reschedule", at: day(3, "15:00") });
const old = r.data.booking?.when;
check("a new time is asked for", r.data.booking?.reschedule?.mine === true && new Date(old).toISOString().slice(11, 16) === "05:30", r.data);
r = await act(customer, next, { type: "reschedule-reply", accept: true });
check("you cannot agree to your own time", r.status === 409, r);
b = await view(worker, next);
check("the other side is asked", b.reschedule?.mine === false, b.reschedule);
r = await act(worker, next, { type: "reschedule-reply", accept: false });
check("keeping the old time", r.data.booking?.reschedule === null && r.data.booking.when === old, r.data);
await act(worker, next, { type: "reschedule", at: day(4, "16:30") });
r = await act(customer, next, { type: "reschedule-reply", accept: true });
check("agreeing moves the booking", r.data.booking?.reschedule === null && new Date(r.data.booking.when).toISOString().slice(11, 16) === "11:00" && r.data.booking.kind === "scheduled", r.data);
await act(customer, next, { type: "reschedule", at: day(5, "09:00") });
r = await act(customer, next, { type: "reschedule-reply", accept: false });
check("a request can be withdrawn", r.data.booking?.reschedule === null, r.data);
r = await act(customer, next, { type: "reschedule-reply", accept: true });
check("nothing to answer is refused", r.status === 409, r);

// ---- work photos and the clock ----
await agreeAndPay(next);
r = await worker.post("/api/files", { kind: "before", bookingId: next, data: picture });
check("work photos wait for arrival", r.status === 409, r);
await act(worker, next, { type: "arrived" });
r = await act(customer, next, { type: "reschedule", at: day(6, "10:00") });
check("no time change once the worker arrived", r.status === 409, r);
r = await customer.post("/api/files", { kind: "before", bookingId: next, data: picture });
check("customers cannot add work photos", r.status === 404, r);
const shots = [];
for (let i = 0; i < 4; i++) shots.push((await worker.post("/api/files", { kind: "before", bookingId: next, data: picture })).data.id);
r = await worker.post("/api/files", { kind: "before", bookingId: next, data: picture });
check("only 4 before photos", r.status === 409 && shots.every(Boolean), r);
check("work photos are private", (await guest.status(`/api/files/${shots[0]}`)) === 404 && (await stranger.status(`/api/files/${shots[0]}`)) === 404 && (await customer.status(`/api/files/${shots[0]}`)) === 200);
await worker.post("/api/files/remove", { id: shots[0] });
b = await view(customer, next);
check("before photos show, apart from problem photos", b.work.before.length === 3 && b.photos.length === 0 && b.work.arrivedAt && !b.work.doneAt, b.work);
await act(worker, next, { type: "workdone" });
r = await worker.post("/api/files", { kind: "before", bookingId: next, data: picture });
check("no before photo after the work", r.status === 409, r);
const later = (await worker.post("/api/files", { kind: "after", bookingId: next, data: picture })).data.id;
await worker.post("/api/files/remove", { id: shots[1] });
b = await view(customer, next);
check("after photo and finish time are saved", b.work.after[0]?.id === later && b.work.before.length === 3 && b.work.doneAt, b.work);

// ---- book again ----
check("a booking carries what Book again needs", b.workerId === workerId && b.categoryId === "electrician", b);
r = await customer.get("/api/bookings");
check("the list names the worker", r.data.every((x) => x.workerId === workerId), r.data[0]);

// ---- inbox and support ----
next = await newBooking();
await view(worker, next);
await act(customer, next, { type: "say", text: "Are you free today?" });
r = (await worker.get("/api/inbox")).data;
const thread = r.threads.find((x) => x.id === next);
check("the inbox shows the unread message", thread?.unread === 1 && thread.text === "Are you free today?" && thread.mine === false && r.threads[0].id === next, thread);
check("unread messages are counted", (await worker.get("/api/me")).data.messages >= 1);
const count = (await worker.get("/api/me")).data.messages;
await view(worker, next);
check("opening the booking marks it read", (await worker.get("/api/me")).data.messages === count - 1 && (await worker.get("/api/inbox")).data.threads[0].unread === 0);
r = (await stranger.get("/api/inbox")).data;
check("others do not see the thread", !r.threads.some((x) => x.id === next), r.threads);
r = await guest.get("/api/inbox");
check("inbox needs a login", r.status === 401, r);
r = await stranger.post("/api/support", { text: "  " });
check("an empty support message is refused", r.status === 409, r);
r = await stranger.post("/api/support", { text: "x".repeat(501) });
check("a very long support message is refused", r.status === 409, r);
for (const n of [1, 2, 3]) await stranger.post("/api/support", { text: `Help ${n}` });
r = await stranger.post("/api/support", { text: "Help 4" });
check("support messages have a limit", r.status === 409, r);
r = (await boss.get("/api/admin?view=complaints")).data.find((x) => x.reason === "Help 1");
check("admin sees the support message", r && r.booking === null, r);
await boss.post("/api/admin", { type: "resolve", complaintId: r.id, resolution: "We can help" });
r = (await stranger.get("/api/support")).data;
check("the reply shows in the thread", r.length === 3 && r[0].resolution === "We can help", r);
r = (await stranger.get("/api/inbox")).data;
check("the inbox shows the reply", r.support?.text === "We can help", r.support);

// ---- admin tools ----
r = await boss.post("/api/admin", { type: "category", name: "Pest control", hint: "Ants, rats", minHourly: 100, maxHourly: 500, minDaily: 500, maxDaily: 2000, minFixed: 200, maxFixed: 5000 });
r = await guest.get("/api/catalog");
check("admin adds a category", r.data.categories.some((c) => c.id === "pest-control"), r.data);
await boss.post("/api/admin", { type: "removeCategory", id: "pest-control" });
r = await guest.get("/api/catalog");
check("admin removes a category", r.data.categories.length === 12, r.data);
await boss.post("/api/admin", { type: "announce", title: "Festival offer", body: "Book early", audience: "customer" });
r = await customer.get("/api/catalog");
check("customers see announcements", r.data.announcements[0]?.title === "Festival offer", r.data.announcements);
r = await worker.get("/api/catalog");
check("workers do not see customer announcements", r.data.announcements.length === 0, r.data.announcements);
r = await worker.get("/api/notifications");
check("worker has notifications", r.data.length > 0, r.data);
for (const viewName of ["overview", "workers", "users", "bookings", "payments", "complaints", "reviews", "activity", "categories", "announcements", "settings"]) {
  r = await boss.get(`/api/admin?view=${viewName}`);
  if (r.status !== 200) check(`admin view ${viewName}`, false, r);
}
r = await boss.get("/api/admin?view=activity");
check("blocked chat shows as suspicious", r.data.some((a) => a.kind === "chat-blocked" && a.suspicious), r.data.slice(0, 3));
await boss.post("/api/admin", { type: "block", userId: workerId, blocked: true });
r = await worker.get("/api/me");
check("blocked account is signed out", r.data.user === null, r.data);
r = await guest.get("/api/workers");
check("blocked worker is hidden", r.data.length === 0, r.data);

await sql.end({ timeout: 5 });
console.log(failures ? `${failures} checks failed` : "All checks passed");
process.exitCode = failures ? 1 : 0;
