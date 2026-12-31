-- Starting categories and settings. Safe to run more than once: admin changes are kept.
-- Price limits are whole rupees: per hour, per day, and per fixed job.

insert into ls_categories (id, name, hint, icon, sort, min_hourly, max_hourly, min_daily, max_daily, min_fixed, max_fixed) values
  ('electrician', 'Electrician', 'Fan, light, switch', 'zap', 1, 150, 800, 600, 3000, 200, 20000),
  ('plumber', 'Plumber', 'Tap, leak, drain', 'droplets', 2, 150, 800, 600, 3000, 200, 20000),
  ('carpenter', 'Carpenter', 'Door, shelf, bed', 'hammer', 3, 150, 900, 700, 3500, 300, 50000),
  ('painter', 'Painter', 'Walls, rooms', 'paint', 4, 150, 700, 600, 2500, 500, 100000),
  ('mason', 'Mason / Construction', 'Brick, tile, cement', 'mason', 5, 150, 700, 700, 3000, 500, 100000),
  ('ac', 'AC technician', 'AC not cooling', 'ac', 6, 200, 900, 800, 3500, 300, 20000),
  ('cleaning', 'Cleaning', 'Home, kitchen, bath', 'sparkles', 7, 100, 500, 400, 2000, 200, 15000),
  ('labour', 'General labour', 'Loading, lifting', 'labour', 8, 100, 400, 400, 1500, 200, 20000),
  ('welding', 'Welding', 'Gate, grill, frame', 'welding', 9, 200, 1000, 800, 4000, 300, 100000),
  ('maintenance', 'Home maintenance', 'Small fixes', 'maintenance', 10, 150, 700, 600, 2500, 200, 30000),
  ('appliance', 'Appliance repair', 'Washer, fridge, TV', 'appliance', 11, 150, 800, 600, 3000, 200, 15000),
  ('other', 'Other home services', 'Anything else', 'wrench', 12, 100, 1000, 400, 4000, 100, 100000)
on conflict (id) do nothing;

insert into ls_settings (key, value) values
  ('cancel_fee_percent', 10),
  ('free_cancel_minutes', 10),
  ('no_show_minutes', 30),
  ('customer_fee_percent', 1),
  ('worker_fee_percent', 1),
  ('cash_allowed', 0)
on conflict (key) do nothing;
