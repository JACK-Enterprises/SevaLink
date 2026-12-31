# LabourSathi

**Find Work. Find Workers.** A platform that connects customers who need home services with approved workers: find someone nearby, agree a price, pay in two halves, and release the money with a 6-digit code.

**Live app:** https://laboursathi.onrender.com (test version, hosted on Render)

> **Payments are simulated**, and until you connect an SMS company, codes are not sent by text either. Read [Before real people use it](#before-real-people-use-it).

## Folders

| Folder | What is in it |
|---|---|
| `frontend/` | The screens: Next.js (App Router), TypeScript, Tailwind CSS 4, Leaflet with OpenStreetMap, lucide icons. Design notes in `frontend/DESIGN.md`, product notes in `frontend/PRODUCT.md`. |
| `backend/` | The API (plain Node.js), the booking rules, the PostgreSQL tables and the setup scripts. `backend/shared/` holds what both sides use (money split, types). |

The browser only talks to the frontend, which passes every `/api/...` request to the backend on port 4000.

## Run

Needs Node.js 24 or newer and a PostgreSQL database (Supabase). In the main folder:

```
npm install
```

1. Copy `backend/.env.example` to `backend/.env` (ignored by git) and put your Supabase **Session pooler** address, with the password, in `DATABASE_URL`. There is no local database: any address outside Supabase is refused.
2. Create the tables (the app also does this each time it starts).

```
npm run db:setup
```

3. Create your admin account. It asks for a mobile number, a name and a password of at least 10 characters.

```
npm run admin:create
```

4. Optional: add made-up workers and one customer to try the app. It asks for one password for all of them. Customer `9000000000`, workers `9000000001` to `9000000006`, placed in Kandukur. Do not run this on a database real people use.

```
npm run db:sample
```

Or add exactly one customer (`9000000011`), one approved worker (`9000000012`) and one admin (`9000000013`). Passwords are random unless you set `CUSTOMER_PASS`, `WORKER_PASS` and `ADMIN_PASS` (at least 8 characters), and are written to `TEST-ACCOUNTS.local.txt` (ignored by git). Close them before real people use the app: `npm run db:accounts -- --off`.

```
npm run db:accounts
```

5. Start it, then open http://localhost:3000.

```
npm run dev
```

Every table starts with `ls_`. Tables from the earlier SevaLink version are not read or changed; you can delete them yourself when you no longer want them.

## What works

**Customer:** register with a one-time code, log in with a password or a code, reset a forgotten password, search by service and words, see workers on a map with distance from where you are now, watch the worker coming, keep money in a wallet, change the time of a booking, book the same worker again, read all chats in one inbox, message support, sort by best match, keep favourites, book now or pick a day and time (with an emergency flag and photos), bargain, chat, pay each half (the second half can be cash if the admin allows it), see the completion code, cancel, report a problem or a late worker, track refunds, rate the worker.

**Worker:** register, build a profile (photo, ID photo for checking, services with hourly, daily or per-job prices, working days and hours, work photos, certificates, bank or UPI, emergency contact), send it for approval, correct and resend if rejected, go online, accept, counter or refuse requests, move the job forward, add the cost of materials, add before and after photos with a time-on-job clock, share live location on the way, finish it with the customer's code, see earnings, payouts and commission, rate the customer, show a QR code that opens a public verification page.

**Everyone:** English, Telugu, Tamil and Hindi; notifications in the app and, if turned on, as phone alerts (Web Push).

**Admin:** totals and commission, approvals with the worker's ID photo, block accounts, all bookings and payments, refunds, problems and disputes, services with price limits, reviews, announcements, suspicious activity, commission and cancellation rules, CSV reports.

## Money

1% is added to the customer's total and 1% is taken from the worker's pay (the admin can change both). The customer pays half after the worker accepts and half after the work. The worker is paid when they type the customer's code.

Cancelling is free until payment, and for the free time set by the admin after it. Later, the set percentage is kept and goes to the worker. If the worker cancels, everything is refunded. A dispute holds the money until the admin chooses how much to refund.

## Automatic tests

On every push, GitHub Actions (`.github/workflows/ci.yml`) builds and type checks.

The end-to-end test (`backend/scripts/test-api.mjs`) checks that every screen loads and every rule of accounts, approval, booking, payment, wallet, rescheduling, messages, refunds and admin holds. It runs against your Supabase database, inside a throwaway schema that it removes afterwards, so your real tables are not touched:

```
npm run build
npm test
```

## Put it online

`render.yaml` runs the whole app, screens and API together, as one web service on [Render](https://render.com).

1. In Supabase, press **Connect** and copy the **Session pooler** address (it contains `pooler.supabase.com`) and put your password in it. The direct `db.` address works on IPv6 only, which Render cannot reach.
2. On Render, sign in with GitHub, choose **New > Blueprint** and pick this repository.
3. Type `DATABASE_URL` (the pooler address, with the password).
4. Open `https://<your service>.onrender.com/api/health`. It should answer `{"database":"connected"}`.

If you set `APP_SECRET` in `backend/.env`, add the same value on Render.

The free plan sleeps after 15 minutes without visitors, and the next visit takes about a minute. To keep it awake, have an uptime monitor open `/api/health` every 5 to 10 minutes, or move to the paid Starter plan. Read [Before real people use it](#before-real-people-use-it) before sharing the link.

## Public demo

After the tests pass on `main`, the same workflow publishes the screens to https://jack-enterprises.github.io/SevaLink/. It has no server, so it shows only sample workers and the help pages; signing in and booking need the running app.

## Before real people use it

- **Payments are records only.** No money moves. Connect a payment company that can hold and split money (for example Razorpay Route or Cashfree Easy Split), so LabourSathi never holds it itself. Its fees may be higher than the 2% commission.
- **Connect an SMS company** (MSG91 or Twilio): set `SMS_PROVIDER` and its keys as shown in `backend/.env.example`. Without one, sign-up codes are shown on screen, so anyone can register any number. For India, the message template also needs DLT registration. Sending has not been tried with a real account yet.
- **Set `APP_MODE=live`.** The server then refuses to start without an SMS company and `APP_SECRET`, never shows a code, and marks cookies as HTTPS only.
- **Serve it over HTTPS.** Browsers give out location and allow phone alerts only on HTTPS (or `localhost`).
- **ID checks are done by your admin**, by looking at a photo. It is deleted after approval. This is not a legal KYC check: use a licensed provider if you need one. The full Aadhaar number is never typed or stored.
- Photos are stored in the database. Move them to file storage before there are many.
- The map uses OpenStreetMap's public tiles, meant for light use ([policy](https://operations.osmfoundation.org/policies/tiles/)). All map code is in `frontend/components/map-view.tsx`.
- Add terms, a privacy policy and account deletion.
- The name and domain have not been checked for trademark or availability.

## Not built yet

SMS and email notifications (only one-time codes go by SMS), email verification, Google sign-in, Google Maps (the map is OpenStreetMap), location sharing while the worker's screen is closed, automatic release after 48 hours, paid advertisements, and the Play Store package. The translations need checking by native speakers, and the admin screens are English only.

Look and feel: see `frontend/DESIGN.md`. Product notes: `frontend/PRODUCT.md`.
