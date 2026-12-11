// Checks every screen loads and every rule of a job holds, against a running app with a database.
// It resets the demo job and adds a review, so only use it on a throwaway database.
const base = process.env.APP_URL || "http://localhost:3000";

if (!process.env.CI) {
  console.error("This test changes data. Run it only against a throwaway database, with CI=true set.");
  process.exit(1);
}

let failures = 0;
const check = (name, ok, extra) => {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(extra)}`}`);
};

const get = async (path) => (await fetch(base + path)).json();
const post = async (as, action, type = "application/json") => {
  const res = await fetch(`${base}/api/job`, { method: "POST", headers: { "content-type": type }, body: JSON.stringify({ as, action }) });
  return { status: res.status, ...(await res.json()) };
};

let health;
for (let i = 0; i < 60; i++) {
  health = await get("/api/health").catch(() => null);
  if (health?.database === "connected") break;
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
if (health?.database !== "connected") {
  console.error(`The app at ${base} has no database connection:`, health);
  process.exit(1);
}

const screens = [
  "/", "/help", "/screens", "/login", "/verify",
  "/client", "/client/search", "/client/worker/ramesh", "/client/request/ramesh", "/client/chat", "/client/booking", "/client/bookings", "/client/account",
  "/worker", "/worker/chat", "/worker/job", "/worker/earnings", "/worker/profile",
  "/admin", "/admin/kyc", "/admin/disputes", "/admin/users", "/admin/payments", "/admin/settings",
];
const broken = [];
for (const path of screens) {
  const res = await fetch(base + path);
  if (!res.ok) broken.push(`${path} ${res.status}`);
}
check(`${screens.length} screens load`, broken.length === 0, broken);

const catalog = await get("/api/catalog");
check("workers come from the database", catalog.source === "database" && catalog.workers.length === 6, catalog);
check("worker has the expected shape", typeof catalog.workers[0].rating === "number" && catalog.workers[0].pos.length === 2 && catalog.workers[0].categories.length > 0, catalog.workers[0]);

let r = await post("client", { type: "reset" });
check("new job starts at the price talk", r.job?.stage === "negotiating" && r.job.chat.length === 5 && r.job.otp === null, r);
r = await post("client", { type: "advance", to: "advance" });
check("cannot pay before a price is agreed", r.status === 409, r);
r = await post("client", { type: "say", text: "call me 98765 43210" });
check("phone number is blocked", r.status === 409, r);
r = await post("client", { type: "say", text: "Please bring a ladder" });
check("message is saved", r.job?.chat.at(-1).text === "Please bring a ladder", r);
r = await post("worker", { type: "answer", accept: true });
check("cannot accept your own price", r.status === 409, r);
r = await post("client", { type: "offer", amount: -5 });
check("bad price is refused", r.status === 409, r);
r = await post("client", { type: "answer", accept: true });
check("accepting agrees the price", r.job?.stage === "locked" && r.job.price === 800, r);
r = await post("client", { type: "offer", amount: 500 });
check("no new price after agreeing", r.status === 409, r);
r = await post("worker", { type: "advance", to: "advance" });
check("worker cannot pay", r.status === 409, r);
r = await post("client", { type: "advance", to: "advance" });
const code = r.job?.otp;
check("first half gives the client a code", r.job?.stage === "advance" && /^\d{6}$/.test(code), r);
const workerView = await get("/api/job?as=worker");
check("worker never receives the code", workerView.job.otp === null && !JSON.stringify(workerView).includes(code), workerView);
r = await post("worker", { type: "otp", code });
check("code is refused before full payment", r.status === 409, r);
r = await post("worker", { type: "advance", to: "arrived" });
check("worker arrives", r.job?.stage === "arrived", r);
r = await post("worker", { type: "advance", to: "workdone" });
check("work is done", r.job?.stage === "workdone", r);
r = await post("client", { type: "advance", to: "completed" });
check("cannot skip to finished", r.status === 409, r);
r = await post("client", { type: "advance", to: "finalpaid" });
check("second half is recorded", r.job?.stage === "finalpaid" && r.job.otp === code, r);
const wrong = code === "000000" ? "111111" : "000000";
r = await post("worker", { type: "otp", code: wrong });
check("wrong code is counted", r.ok === false && r.job.otpTries === 1 && r.job.stage === "finalpaid", r);
r = await post("worker", { type: "otp", code });
check("right code finishes the job", r.ok === true && r.job.stage === "completed", r);
r = await post("client", { type: "review", stars: 5, comment: "Very good" });
check("review is saved", r.ok === true, r);
const after = await get("/api/catalog");
check("review is shown", after.reviews.some((x) => x.text === "Very good" && x.workerId === "ramesh"), after.reviews[0]);
r = await post("client", { type: "reset" }, "text/plain");
check("non-JSON request is refused", r.status === 415, r);

// Five wrong tries must block the code.
await post("client", { type: "reset" });
await post("client", { type: "answer", accept: true });
const second = (await post("client", { type: "advance", to: "advance" })).job.otp;
await post("worker", { type: "advance", to: "arrived" });
await post("worker", { type: "advance", to: "workdone" });
await post("client", { type: "advance", to: "finalpaid" });
for (let i = 0; i < 5; i++) await post("worker", { type: "otp", code: second === "000000" ? "111111" : "000000" });
r = await post("worker", { type: "otp", code: second });
check("code is blocked after 5 wrong tries", r.status === 409, r);
await post("client", { type: "reset" });

console.log(failures ? `${failures} checks failed` : "All checks passed");
process.exitCode = failures ? 1 : 0;
