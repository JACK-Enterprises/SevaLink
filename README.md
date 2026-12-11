# SevaLink

An on-demand home services marketplace: find a nearby worker, agree a price, pay in two halves, release the money with a 6-digit code.

Built with Next.js (App Router), TypeScript, Tailwind CSS 4, PostgreSQL (Supabase), Leaflet with OpenStreetMap, and lucide icons.

## Run

```
npm install
npm run dev
```

Open http://localhost:3000. `/screens` lists every screen and `/help` explains the app in plain words.

Without a database the app runs on sample data kept in your browser.

## Connect the database

1. Copy `.env.example` to `.env.local` (this file is ignored by git).
2. Put your Supabase address in `DATABASE_URL` (without the password) and your password in `DATABASE_PASSWORD`.
3. Create the tables and sample data:

```
npm run db:setup
```

4. Restart the app. `/api/health` should show `{"database":"connected"}`.

Shortcut: `npm run db:connect` asks for the password (hidden), runs the setup and saves it to `.env.local` for you.

Supabase's direct address (`db.<project>.supabase.co`) works over IPv6 only. If your network or hosting has no IPv6, use the "Session pooler" address from Supabase > Connect.

The tables are in `db/schema.sql`, with row level security on and no public policies, so only the app server can reach them.

## Automatic tests

On every push, GitHub Actions (`.github/workflows/ci.yml`) installs, builds, type checks, creates a temporary PostgreSQL database and tests every screen and job rule. See the Actions tab. It never touches your real database.

## Public demo

After the tests pass on `main`, the same workflow publishes the screens to https://jack-enterprises.github.io/SevaLink/. GitHub Pages serves files only, so the demo has no server and no database: it uses sample data kept in each visitor's browser, and nothing typed there is sent anywhere.

## Try the whole job flow

1. `/client/chat`: accept the worker's price.
2. `/client/booking`: pay the first half; your code appears.
3. `/worker/job`: tap "I have arrived", then "Work complete".
4. `/client/booking`: pay the second half.
5. `/worker/job`: type the code to finish.

"Restart demo job" on `/screens` resets it. With a database, you can open the client and worker screens on two devices and watch them update each other.

## What the database holds

Workers, service types, the one demo job, its chat, price offers, payment records and reviews. The server checks every step of the job (who may do what, and in which order), derives the completion code itself and never sends it to the worker's screens.

## Do not use with real people yet

- **There is no login.** Anyone who can open the site can act as the client or the worker, and could read the code. Add sign-in and per-user permissions before putting it online.
- Payments are only records. No money moves, and there is no payment company, SMS, ID check, calling or push notification.
- Names, ratings and prices are sample data. Admin screens, job requests, earnings history, ID checks and account pages still use sample data, not the database.
- Add-on offers for extra work and Indian-language text are not built.
- The brand name has not been checked for trademark or domain availability.

Look and feel: see `DESIGN.md`. Product notes: `PRODUCT.md`.
