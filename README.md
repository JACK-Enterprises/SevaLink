# SevaLink

An on-demand home services marketplace: find a nearby worker, agree a price, pay in two halves, release the money with a 6-digit code.

## Folders

| Folder | What is in it |
|---|---|
| `frontend/` | The screens. Next.js (App Router), TypeScript, Tailwind CSS 4, Leaflet with OpenStreetMap, lucide icons. Design notes are in `frontend/DESIGN.md`, product notes in `frontend/PRODUCT.md`. |
| `backend/` | The API (plain Node.js), the job rules, the PostgreSQL tables and the setup scripts. `backend/shared/` holds the few rules both sides use (money split, job types). |

The browser only talks to the frontend, which passes every `/api/...` request to the backend on port 4000.

## Run

Needs Node.js 24 or newer. Run these in the main folder:

```
npm install
npm run dev
```

This starts both parts. Open http://localhost:3000. `/screens` lists every screen and `/help` explains the app in plain words.

Without a database the app runs on sample data kept in your browser.

## Connect the database

1. Copy `backend/.env.example` to `backend/.env.local` (this file is ignored by git) and put your Supabase address in `DATABASE_URL`, without the password.
2. Create the tables and sample data. This asks for your password (hidden) and saves it:

```
npm run db:connect
```

3. Restart the app. http://localhost:3000/api/health should show `{"database":"connected"}`.

`npm run db:setup` creates the tables again using the saved password.

Supabase's direct address (`db.<project>.supabase.co`) works over IPv6 only. If your network or hosting has no IPv6, use the "Session pooler" address from Supabase > Connect.

The tables are in `backend/db/schema.sql`, with row level security on and no public policies, so only the backend can reach them.

## Maps

The map uses OpenStreetMap's public tiles, which need no key and are meant for light use only ([tile usage policy](https://operations.osmfoundation.org/policies/tiles/)). Before a real launch, switch to a map provider with a key. All map code is in `frontend/components/map-view.tsx`. The "Directions" button opens Google Maps and needs no key.

## Automatic tests

On every push, GitHub Actions (`.github/workflows/ci.yml`) installs, builds, type checks, creates a temporary PostgreSQL database and tests every screen and job rule. See the Actions tab. It never touches your real database.

## Public demo

After the tests pass on `main`, the same workflow publishes the screens to https://jack-enterprises.github.io/SevaLink/. GitHub Pages serves files only, so the demo has no backend and no database: it uses sample data kept in each visitor's browser, and nothing typed there is sent anywhere.

## Try the whole job flow

1. `/client/chat`: accept the worker's price.
2. `/client/booking`: pay the first half; your code appears.
3. `/worker/job`: tap "I have arrived", then "Work complete".
4. `/client/booking`: pay the second half.
5. `/worker/job`: type the code to finish.

"Restart demo job" on `/screens` resets it. With a database, you can open the client and worker screens on two devices and watch them update each other.

## What the database holds

Workers, service types, the one demo job, its chat, price offers, payment records and reviews. The backend checks every step of the job (who may do what, and in which order), derives the completion code itself and never sends it to the worker's screens.

## Do not use with real people yet

- **There is no login.** Anyone who can open the site can act as the client or the worker, and could read the code. Add sign-in and per-user permissions before putting it online.
- Payments are only records. No money moves, and there is no payment company, SMS, ID check, calling or push notification.
- Names, ratings, distances and prices are sample data. Admin screens, job requests, earnings history, ID checks and account pages still use sample data, not the database.
- Add-on offers for extra work and Indian-language text are not built.
- The brand name has not been checked for trademark or domain availability.

Look and feel: see `DESIGN.md`. Product notes: `PRODUCT.md`.
