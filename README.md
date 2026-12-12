# LabourSathi

**Find Work. Find Workers.** A platform that connects customers who need home services with approved workers: find someone nearby, agree a price, pay in two halves, and release the money with a 6-digit code.

> This is a **test version**. Payments, SMS codes and identity checks are simulated. Read [Before real people use it](#before-real-people-use-it).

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

1. Copy `backend/.env.example` to `backend/.env.local` (ignored by git) and put your Supabase address in `DATABASE_URL`, without the password.
2. Create the tables. This asks for the database password (hidden) and saves it. If it is already saved, run `npm run db:setup` instead.

```
npm run db:connect
```

3. Create your admin account. It asks for a mobile number, a name and a password of at least 10 characters.

```
npm run admin:create
```

4. Optional: add made-up workers and one customer to try the app. It asks for one password for all of them. Customer `9000000000`, workers `9000000001` to `9000000006`, placed in Chennai. Do not run this on a database real people use.

```
npm run db:sample
```

5. Start it, then open http://localhost:3000.

```
npm run dev
```

Every table starts with `ls_`. Tables from the earlier SevaLink version are not read or changed; you can delete them yourself when you no longer want them.

## What works

**Customer:** register with a one-time code, search by service and words, see workers on a map with distance, sort by best match, keep favourites, book now or for a later time (with an emergency flag and photos), bargain, chat, pay each half, see the completion code, cancel, report a problem or a late worker, track refunds, rate the worker.

**Worker:** register, build a profile (photo, identity check, services with hourly, daily or per-job prices, working days and hours, work photos, bank or UPI, emergency contact), send it for approval, correct and resend if rejected, go online, accept, counter or refuse requests, move the job forward, finish it with the customer's code, see earnings and commission, rate the customer.

**Admin:** totals and commission, approvals, block accounts, all bookings and payments, refunds, problems and disputes, services with price limits, reviews, announcements, suspicious activity, cancellation rules.

## Money

1% is added to the customer's total and 1% is taken from the worker's pay. The customer pays half after the worker accepts and half after the work. The worker is paid when they type the customer's code.

Cancelling is free until payment, and for the free time set by the admin after it. Later, the set percentage is kept and goes to the worker. If the worker cancels, everything is refunded. A dispute holds the money until the admin chooses how much to refund.

## Automatic tests

On every push, GitHub Actions (`.github/workflows/ci.yml`) builds, type checks, creates a temporary PostgreSQL database and runs `backend/scripts/test-api.mjs`: every screen loads and every rule of accounts, approval, booking, payment, refunds and admin holds. It never touches your database.

## Public demo

After the tests pass on `main`, the same workflow publishes the screens to https://jack-enterprises.github.io/SevaLink/. It has no server, so it shows only sample workers and the help pages; signing in and booking need the running app.

## Before real people use it

- **SMS codes are shown on screen.** Anyone can register any mobile number. Connect an SMS company first.
- **Payments are records only.** No money moves. Connect a payment company that can hold and split money (for example Razorpay Route or Cashfree Easy Split), so LabourSathi never holds it itself. Its fees may be higher than the 2% commission.
- **Identity checks are simulated.** Connect a licensed KYC provider. The full Aadhaar number is never asked for or stored.
- Set `APP_SECRET` in the backend settings to a long random value, and `COOKIE_SECURE=true` behind HTTPS.
- Photos are stored in the database. Move them to file storage before there are many.
- The map uses OpenStreetMap's public tiles, meant for light use ([policy](https://operations.osmfoundation.org/policies/tiles/)). All map code is in `frontend/components/map-view.tsx`.
- Add terms, a privacy policy and account deletion.
- The name and domain have not been checked for trademark or availability.

## Not built yet

Tamil text, password reset, push, SMS and email notifications, live tracking of the worker on the way, cash payment, automatic release after 48 hours, paid advertisements, and the Android app.

Look and feel: see `frontend/DESIGN.md`. Product notes: `frontend/PRODUCT.md`.
