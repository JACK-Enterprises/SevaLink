-- Sample data. No real people, ratings or prices. Safe to run more than once.

insert into categories (id, name, min_price, max_price) values
  ('electrician', 'Electrician', 250, 1200),
  ('plumber', 'Plumber', 250, 1500),
  ('maid', 'Maid', 300, 900),
  ('carpenter', 'Carpenter', 400, 2500),
  ('painter', 'Painter', 800, 6000),
  ('ac', 'AC repair', 450, 2000)
on conflict (id) do nothing;

insert into workers (id, name, rating, jobs_done, distance_km, eta_min, visit_rate, experience_years, languages, hours, police_checked, available_today, about, lat, lng) values
  ('ramesh', 'Ramesh Kumar', 4.8, 214, 0.9, 12, 300, 9, '{Kannada,Hindi,English}', '8 am to 8 pm', true, true,
   'House wiring, fans, switchboards, inverters and AC servicing. I carry my own tools and a test meter.', 12.9768, 77.6458),
  ('salma', 'Salma Begum', 4.9, 388, 1.4, 18, 350, 7, '{Hindi,Urdu,Kannada}', '7 am to 3 pm', true, true,
   'Deep cleaning, daily housework and utensils. Weekly bookings welcome.', 12.9652, 77.6335),
  ('joseph', 'Joseph D''Souza', 4.6, 132, 2.1, 22, 300, 11, '{English,Kannada,Tamil}', '9 am to 7 pm', false, true,
   'Leaks, blocked drains, motor and tank fittings, bathroom fixtures.', 12.9737, 77.6291),
  ('mahesh', 'Mahesh Sharma', 4.7, 96, 3.4, 30, 500, 14, '{Hindi,English}', '10 am to 6 pm', true, false,
   'Modular repairs, hinges, wardrobes and made-to-size shelves.', 12.9611, 77.6524),
  ('lakshmi', 'Lakshmi Devi', 4.5, 61, 4.2, 34, 300, 3, '{Kannada,Telugu}', '6 am to 1 pm', false, true,
   'Sweeping, mopping, utensils and laundry.', 12.9843, 77.6221),
  ('irfan', 'Irfan Pasha', 4.4, 58, 7.8, 45, 250, 5, '{Hindi,Kannada}', '9 am to 9 pm', false, true,
   'Small electrical repairs and single-room painting.', 12.9381, 77.6102)
on conflict (id) do nothing;

insert into worker_categories (worker_id, category_id) values
  ('ramesh','electrician'), ('ramesh','ac'), ('salma','maid'), ('joseph','plumber'),
  ('mahesh','carpenter'), ('lakshmi','maid'), ('irfan','electrician'), ('irfan','painter')
on conflict do nothing;

insert into reviews (worker_id, author, stars, comment, created_at)
select * from (values
  ('ramesh', 'Ananya R.', 5, 'Found the fault in the switchboard quickly and showed me the burnt part before replacing it.', now() - interval '14 days'),
  ('ramesh', 'Vikram S.', 5, 'Came on time. Price stayed exactly what we agreed in chat.', now() - interval '30 days'),
  ('ramesh', 'Farah K.', 4, 'Good work on the fan. Arrived 20 minutes late but called first.', now() - interval '60 days')
) as r(worker_id, author, stars, comment, created_at)
where not exists (select 1 from reviews);
