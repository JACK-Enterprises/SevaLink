-- SevaLink database. Safe to run more than once.
-- Row level security is on with no policies: only the app server (database login) can read or write.
-- Supabase's public API cannot touch these tables.

create sequence if not exists chat_seq;

create table if not exists categories (
  id text primary key,
  name text not null,
  min_price int not null,
  max_price int not null,
  active boolean not null default true
);

create table if not exists workers (
  id text primary key,
  name text not null,
  rating numeric(2,1) not null default 0,
  jobs_done int not null default 0,
  distance_km numeric(4,1) not null default 0,
  eta_min int not null default 0,
  visit_rate int not null,
  experience_years int not null default 0,
  languages text[] not null default '{}',
  hours text not null default '',
  police_checked boolean not null default false,
  available_today boolean not null default true,
  is_online boolean not null default true,
  about text not null default '',
  lat double precision not null,
  lng double precision not null
);

create table if not exists worker_categories (
  worker_id text not null references workers on delete cascade,
  category_id text not null references categories,
  primary key (worker_id, category_id)
);

create table if not exists bookings (
  id text primary key,
  client_name text not null,
  worker_id text not null references workers,
  state text not null default 'negotiating'
    check (state in ('negotiating','locked','advance','arrived','workdone','finalpaid','completed','disputed')),
  agreed_price int,
  client_fee int,
  worker_fee int,
  otp_nonce text,
  otp_tries int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  seq bigint not null default nextval('chat_seq'),
  booking_id text not null references bookings on delete cascade,
  sender text not null check (sender in ('client','worker')),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create table if not exists offers (
  id bigint generated always as identity primary key,
  seq bigint not null default nextval('chat_seq'),
  booking_id text not null references bookings on delete cascade,
  sender text not null check (sender in ('client','worker')),
  amount int not null check (amount between 100 and 100000),
  status text not null default 'open' check (status in ('open','accepted','rejected','countered')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

-- Money ledger: rows are added, never edited. One advance, final and payout per booking.
create table if not exists payments (
  id bigint generated always as identity primary key,
  booking_id text not null references bookings on delete cascade,
  kind text not null check (kind in ('advance','final','payout','refund')),
  amount int not null check (amount >= 0),
  status text not null,
  created_at timestamptz not null default now(),
  unique (booking_id, kind)
);

create table if not exists reviews (
  id bigint generated always as identity primary key,
  worker_id text not null references workers on delete cascade,
  booking_id text references bookings on delete set null,
  author text not null,
  stars int not null check (stars between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (booking_id, author)
);

create index if not exists messages_booking on messages (booking_id, seq);
create index if not exists offers_booking on offers (booking_id, seq);

alter table categories enable row level security;
alter table workers enable row level security;
alter table worker_categories enable row level security;
alter table bookings enable row level security;
alter table messages enable row level security;
alter table offers enable row level security;
alter table payments enable row level security;
alter table reviews enable row level security;
