-- LabourSathi database. Safe to run more than once.
-- Every table starts with ls_, so the earlier SevaLink tables are left untouched.
-- Row level security is on with no policies: only the app server (database login) can read or write.

create sequence if not exists ls_booking_no start 1001;

create table if not exists ls_users (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('customer','worker','admin')),
  name text not null,
  phone text not null unique,
  email text not null default '',
  password text,
  photo_id uuid,
  address text not null default '',
  city text not null default '',
  pin text not null default '',
  lat double precision,
  lng double precision,
  location_verified boolean not null default false,
  blocked boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

-- One pending code per mobile number. Only a hash is stored.
create table if not exists ls_otps (
  phone text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  tries int not null default 0,
  sends int not null default 1,
  window_start timestamptz not null default now()
);

create table if not exists ls_sessions (
  token_hash text primary key,
  user_id uuid not null references ls_users on delete cascade,
  expires_at timestamptz not null
);

create table if not exists ls_categories (
  id text primary key,
  name text not null,
  hint text not null default '',
  icon text not null default 'wrench',
  sort int not null default 100,
  active boolean not null default true,
  min_hourly int not null,
  max_hourly int not null,
  min_daily int not null,
  max_daily int not null,
  min_fixed int not null,
  max_fixed int not null
);

create table if not exists ls_workers (
  user_id uuid primary key references ls_users on delete cascade,
  status text not null default 'draft' check (status in ('draft','pending','approved','rejected')),
  reject_reason text not null default '',
  about text not null default '',
  skills text not null default '',
  experience_years int not null default 0,
  languages text not null default '',
  days int[] not null default '{1,2,3,4,5,6}',
  start_time text not null default '09:00',
  end_time text not null default '18:00',
  online boolean not null default false,
  radius_km int not null default 10,
  emergency_name text not null default '',
  emergency_phone text not null default '',
  payout_kind text check (payout_kind in ('upi','bank')),
  payout_enc text,
  payout_hint text not null default '',
  -- The full Aadhaar number is never received or stored.
  kyc_ref text,
  kyc_name text not null default '',
  kyc_last4 text not null default '',
  address_checked boolean not null default false,
  skills_checked boolean not null default false,
  police_checked boolean not null default false,
  submitted_at timestamptz,
  reviewed_at timestamptz
);

create table if not exists ls_rates (
  worker_id uuid not null references ls_workers on delete cascade,
  category_id text not null references ls_categories on delete cascade,
  hourly int,
  daily int,
  fixed int,
  primary key (worker_id, category_id)
);

create table if not exists ls_bookings (
  id text primary key default 'LS-' || nextval('ls_booking_no'),
  customer_id uuid not null references ls_users,
  worker_id uuid not null references ls_users,
  category_id text references ls_categories on delete set null,
  category_name text not null,
  kind text not null check (kind in ('instant','scheduled')),
  emergency boolean not null default false,
  scheduled_at timestamptz not null default now(),
  details text not null,
  address text not null,
  lat double precision,
  lng double precision,
  unit text not null check (unit in ('hourly','daily','fixed')),
  units int not null check (units between 1 and 30),
  listed_price int not null,
  price int,
  state text not null default 'negotiating'
    check (state in ('negotiating','locked','advance','arrived','workdone','finalpaid','completed','disputed','rejected','cancelled')),
  otp_nonce text,
  otp_tries int not null default 0,
  paid_at timestamptz,
  closed_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Chat and price offers share one timeline: a row with an amount is an offer.
create table if not exists ls_messages (
  id bigint generated always as identity primary key,
  booking_id text not null references ls_bookings on delete cascade,
  sender text not null check (sender in ('customer','worker')),
  body text not null default '' check (char_length(body) <= 500),
  amount int,
  offer_status text check (offer_status in ('open','accepted','rejected','countered')),
  created_at timestamptz not null default now()
);

create table if not exists ls_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references ls_users on delete cascade,
  kind text not null check (kind in ('photo','portfolio','booking')),
  booking_id text references ls_bookings on delete cascade,
  caption text not null default '',
  mime text not null,
  data bytea not null,
  created_at timestamptz not null default now()
);

-- Money ledger. A payout row also records the commission taken from each side.
create table if not exists ls_payments (
  id bigint generated always as identity primary key,
  booking_id text not null references ls_bookings on delete cascade,
  kind text not null check (kind in ('advance','final','payout','refund')),
  amount int not null check (amount >= 0),
  fee_customer int not null default 0,
  fee_worker int not null default 0,
  method text not null default '',
  status text not null,
  reference text not null default '',
  created_at timestamptz not null default now(),
  unique (booking_id, kind)
);

create table if not exists ls_reviews (
  id bigint generated always as identity primary key,
  booking_id text not null references ls_bookings on delete cascade,
  by_role text not null check (by_role in ('customer','worker')),
  author_id uuid not null references ls_users,
  subject_id uuid not null references ls_users,
  stars int not null check (stars between 1 and 5),
  comment text not null default '',
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (booking_id, by_role)
);

create table if not exists ls_favourites (
  customer_id uuid not null references ls_users on delete cascade,
  worker_id uuid not null references ls_users on delete cascade,
  primary key (customer_id, worker_id)
);

-- A dispute holds the money until an admin decides. A complaint does not.
create table if not exists ls_complaints (
  id bigint generated always as identity primary key,
  booking_id text references ls_bookings on delete cascade,
  user_id uuid not null references ls_users on delete cascade,
  kind text not null check (kind in ('dispute','complaint')),
  reason text not null,
  status text not null default 'open' check (status in ('open','resolved')),
  resolution text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists ls_notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references ls_users on delete cascade,
  body text not null,
  link text not null default '',
  seen boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists ls_announcements (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null default '',
  audience text not null default 'all' check (audience in ('all','customer','worker')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists ls_settings (
  key text primary key,
  value int not null
);

-- What happened and who did it. "suspicious" rows are shown to the admin.
create table if not exists ls_activity (
  id bigint generated always as identity primary key,
  user_id uuid references ls_users on delete set null,
  kind text not null,
  detail text not null default '',
  suspicious boolean not null default false,
  created_at timestamptz not null default now()
);

-- Later additions, written so that running this again upgrades an older database.
-- "idcard" is the photo of an ID that an admin looks at. It is deleted once the worker is approved.
-- "certificate" is a PDF or picture only the worker and the admin can open.
alter table ls_files drop constraint if exists ls_files_kind_check;
alter table ls_files add constraint ls_files_kind_check check (kind in ('photo','portfolio','booking','idcard','certificate','before','after'));

-- Where the worker is while on the way. Cleared on arrival.
alter table ls_bookings add column if not exists worker_lat double precision;
alter table ls_bookings add column if not exists worker_lng double precision;
alter table ls_bookings add column if not exists worker_seen_at timestamptz;

-- Devices that asked for phone alerts.
create table if not exists ls_push (
  endpoint text primary key,
  user_id uuid not null references ls_users on delete cascade,
  created_at timestamptz not null default now()
);
alter table ls_push enable row level security;
alter table ls_notifications add column if not exists pushed boolean not null default false;
create index if not exists ls_notifications_unpushed on ls_notifications (id) where not pushed;

create index if not exists ls_bookings_customer on ls_bookings (customer_id, created_at desc);
create index if not exists ls_bookings_worker on ls_bookings (worker_id, created_at desc);
create index if not exists ls_messages_booking on ls_messages (booking_id, id);
create index if not exists ls_notifications_user on ls_notifications (user_id, id desc);
create index if not exists ls_reviews_subject on ls_reviews (subject_id);

alter table ls_users enable row level security;
alter table ls_otps enable row level security;
alter table ls_sessions enable row level security;
alter table ls_categories enable row level security;
alter table ls_workers enable row level security;
alter table ls_rates enable row level security;
alter table ls_bookings enable row level security;
alter table ls_messages enable row level security;
alter table ls_files enable row level security;
alter table ls_payments enable row level security;
alter table ls_reviews enable row level security;
alter table ls_favourites enable row level security;
alter table ls_complaints enable row level security;
alter table ls_notifications enable row level security;
alter table ls_announcements enable row level security;
alter table ls_settings enable row level security;
alter table ls_activity enable row level security;

-- Commission is set by the admin. Each booking keeps the percentages it was made with.
alter table ls_bookings add column if not exists customer_pct int not null default 1;
alter table ls_bookings add column if not exists worker_pct int not null default 1;
-- Material or parts the worker bought. Paid with the second half, without commission.
alter table ls_bookings add column if not exists extras int not null default 0;
alter table ls_bookings add column if not exists extras_note text not null default '';

-- Only the last 4 digits of a customer's optional ID are ever received.
alter table ls_users add column if not exists id_last4 text not null default '';

-- A new time one side asked for. The booking keeps its old time until the other side agrees.
alter table ls_bookings add column if not exists resched_at timestamptz;
alter table ls_bookings add column if not exists resched_by text check (resched_by in ('customer','worker'));
-- When the worker arrived and finished, for the time-on-site clock.
alter table ls_bookings add column if not exists arrived_at timestamptz;
alter table ls_bookings add column if not exists done_at timestamptz;
-- The newest message each side has opened.
alter table ls_bookings add column if not exists customer_read bigint not null default 0;
alter table ls_bookings add column if not exists worker_read bigint not null default 0;

-- The customer's wallet. The balance is the sum of the rows: money in is positive, spending is negative.
create table if not exists ls_wallet (
  id bigint generated always as identity primary key,
  user_id uuid not null references ls_users on delete cascade,
  amount int not null check (amount <> 0),
  note text not null,
  booking_id text references ls_bookings on delete set null,
  method text not null default '',
  reference text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ls_wallet_user on ls_wallet (user_id, id desc);
alter table ls_wallet enable row level security;
