create extension if not exists btree_gist;

-- Tables
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text, phone text,
  role text not null default 'customer' check (role in ('customer','owner','admin')),
  created_at timestamptz not null default now());
create table cafes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles,
  name text not null, slug text not null unique, description text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  timezone text not null default 'Asia/Kolkata', accessibility text,
  created_at timestamptz not null default now());
create table cafe_locations (
  cafe_id uuid primary key references cafes on delete cascade,
  address text not null, city text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180));
create table opening_hours (
  cafe_id uuid references cafes on delete cascade,
  weekday int check (weekday between 0 and 6), -- 0 = Sunday
  opens time not null, closes time not null,
  primary key (cafe_id, weekday));
create table cafe_images (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes on delete cascade,
  path text not null, kind text not null check (kind in ('exterior','interior')));
create table panoramas (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes on delete cascade,
  name text not null, path text not null,
  is_sample boolean not null default false, is_entrance boolean not null default false,
  start_yaw real not null default 0,
  unique (cafe_id, name), unique (id, cafe_id));
create table cafe_tables (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes on delete cascade,
  code text not null, seats int not null check (seats > 0),
  x real not null, y real not null, -- percent of floor plan
  in_maintenance boolean not null default false,
  unique (cafe_id, code), unique (id, cafe_id));
create table tour_hotspots (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes on delete cascade,
  panorama_id uuid not null,
  type text not null check (type in ('scene','table','menu','info')),
  label text not null, yaw real not null, pitch real not null,
  target_panorama_id uuid, table_id uuid,
  foreign key (panorama_id, cafe_id) references panoramas (id, cafe_id) on delete cascade,
  foreign key (target_panorama_id, cafe_id) references panoramas (id, cafe_id) on delete cascade,
  foreign key (table_id, cafe_id) references cafe_tables (id, cafe_id) on delete cascade,
  check ((type = 'scene') = (target_panorama_id is not null)),
  check ((type = 'table') = (table_id is not null)));
create table menu_categories (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes on delete cascade,
  name text not null, sort_order int not null default 0,
  unique (cafe_id, name), unique (id, cafe_id));
create table menu_items (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes on delete cascade,
  category_id uuid not null,
  name text not null, description text, ingredients text, photo_path text,
  price numeric(8,2) not null check (price >= 0),
  available boolean not null default true,
  foreign key (category_id, cafe_id) references menu_categories (id, cafe_id) on delete cascade);
create table reservations (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes,
  table_id uuid not null,
  user_id uuid references profiles, -- empty for walk-ins
  during tstzrange not null check (not isempty(during)),
  guests int not null check (guests > 0),
  status text not null default 'confirmed'
    check (status in ('confirmed','seated','completed','cancelled','no_show')),
  occasion text, qr_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  foreign key (table_id, cafe_id) references cafe_tables (id, cafe_id),
  constraint no_overlap exclude using gist (table_id with =, during with &&)
    where (status in ('confirmed','seated')));
create table orders (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null unique references reservations on delete cascade,
  status text not null default 'pending', total numeric(10,2) not null default 0);
create table order_items (
  order_id uuid references orders on delete cascade,
  menu_item_id uuid references menu_items,
  quantity int not null check (quantity > 0), unit_price numeric(8,2) not null,
  primary key (order_id, menu_item_id));
create table reviews (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes on delete cascade,
  user_id uuid not null references profiles,
  reservation_id uuid not null unique references reservations,
  rating int not null check (rating between 1 and 5), comment text,
  status text not null default 'visible' check (status in ('visible','reported','hidden')),
  created_at timestamptz not null default now());
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  type text not null, payload jsonb not null default '{}', read_at timestamptz,
  created_at timestamptz not null default now());

create index on reservations (user_id);
create index on reservations (cafe_id, during);
create index on cafe_locations (latitude, longitude);
create index on menu_items (category_id);
create index on tour_hotspots (panorama_id);

-- Profile for every new user
create function handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();
insert into profiles (id) select id from auth.users on conflict do nothing;

-- Security helpers
create function my_role() returns text language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() $$;
create function owns_cafe(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.cafes where id = c and owner_id = auth.uid()) $$;
create function visible_cafe(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.cafes where id = c and (status = 'approved' or owner_id = auth.uid())) $$;

-- Privileges: remove everything, then grant only what is needed
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select on cafes, cafe_locations, opening_hours, cafe_images, panoramas, cafe_tables,
  tour_hotspots, menu_categories, menu_items, reviews to anon, authenticated;
grant select on profiles, reservations, orders, order_items, notifications to authenticated;
grant update (full_name, phone) on profiles to authenticated;
grant insert (owner_id, name, slug, description, timezone, accessibility),
  update (name, description, timezone, accessibility) on cafes to authenticated;
grant insert, update, delete on cafe_locations, opening_hours, cafe_images, panoramas,
  cafe_tables, tour_hotspots, menu_categories, menu_items to authenticated;

-- Row Level Security
do $$ declare t text; begin
  foreach t in array array['profiles','cafes','cafe_locations','opening_hours','cafe_images','panoramas',
    'cafe_tables','tour_hotspots','menu_categories','menu_items','reservations','orders','order_items',
    'reviews','notifications'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
  foreach t in array array['cafe_locations','opening_hours','cafe_images','panoramas','cafe_tables',
    'tour_hotspots','menu_categories','menu_items'] loop
    execute format('create policy read on %I for select using (visible_cafe(cafe_id))', t);
    execute format('create policy manage on %I for all to authenticated using (owns_cafe(cafe_id)) with check (owns_cafe(cafe_id))', t);
  end loop;
end $$;
create policy read on profiles for select using (id = auth.uid() or my_role() = 'admin');
create policy edit on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy read on cafes for select using (status = 'approved' or owner_id = auth.uid() or my_role() = 'admin');
create policy add on cafes for insert with check (owner_id = auth.uid() and my_role() in ('owner','admin'));
create policy edit on cafes for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy read on reservations for select using (user_id = auth.uid() or owns_cafe(cafe_id));
create policy read on orders for select using (exists (select 1 from reservations r where r.id = reservation_id));
create policy read on order_items for select using (exists (select 1 from orders o where o.id = order_id));
create policy read on reviews for select using (status = 'visible');
create policy read on notifications for select using (user_id = auth.uid());

-- Booking
create function book_table(p_table uuid, p_start timestamptz, p_guests int, p_occasion text default null)
returns public.reservations language plpgsql security definer set search_path = '' as $$
declare t public.cafe_tables; c public.cafes; r public.reservations; local_start timestamp;
begin
  if auth.uid() is null then raise exception 'Sign in to book'; end if;
  perform 1 from public.profiles where id = auth.uid() for update; -- one booking at a time per user
  select * into t from public.cafe_tables where id = p_table;
  select * into c from public.cafes where id = t.cafe_id and status = 'approved';
  if c.id is null or t.in_maintenance then raise exception 'Table is not available'; end if;
  if p_guests is null or p_guests < 1 or p_guests > t.seats then raise exception 'Guest count does not fit this table'; end if;
  if p_start is null or p_start <= now() or p_start > now() + interval '60 days' then
    raise exception 'Choose a time in the next 60 days'; end if;
  local_start := p_start at time zone c.timezone;
  if not exists (
    select 1 from public.opening_hours h
    cross join (values (local_start::date), (local_start::date - 1)) d(day)
    where h.cafe_id = c.id and h.weekday = extract(dow from d.day)
      and local_start >= d.day + h.opens
      and local_start + interval '90 minutes' <= d.day + h.closes
        + case when h.closes <= h.opens then interval '1 day' else interval '0' end
  ) then raise exception 'The cafe is closed at that time'; end if;
  if (select count(*) from public.reservations where user_id = auth.uid()
      and status = 'confirmed' and upper(during) > now()) >= 3 then
    raise exception 'You already have 3 upcoming bookings'; end if;
  insert into public.reservations (cafe_id, table_id, user_id, during, guests, occasion)
  values (c.id, t.id, auth.uid(), tstzrange(p_start, p_start + interval '90 minutes'), p_guests, p_occasion)
  returning * into r;
  return r;
end $$;

create function cancel_reservation(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.reservations set status = 'cancelled'
  where id = p_id and user_id = auth.uid() and status = 'confirmed' and lower(during) > now();
  if not found then raise exception 'This booking cannot be cancelled'; end if;
end $$;

-- Shows table status without exposing anyone's booking
create function table_availability(p_cafe uuid, p_start timestamptz)
returns table (table_id uuid, code text, seats int, x real, y real, status text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.code, t.seats, t.x, t.y, case
    when t.in_maintenance then 'maintenance'
    when exists (select 1 from public.reservations r where r.table_id = t.id and r.status = 'seated'
      and r.during && tstzrange(p_start, p_start + interval '90 minutes')) then 'occupied'
    when exists (select 1 from public.reservations r where r.table_id = t.id and r.status = 'confirmed'
      and r.during && tstzrange(p_start, p_start + interval '90 minutes')) then 'reserved'
    else 'available' end
  from public.cafe_tables t
  where t.cafe_id = p_cafe and public.visible_cafe(p_cafe)
  order by t.code
$$;

revoke execute on function book_table, cancel_reservation from public, anon;
grant execute on function book_table, cancel_reservation to authenticated;
