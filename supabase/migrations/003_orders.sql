-- Saves a pre-order. Prices always come from the database, never from the browser.
create function save_order(p_reservation uuid, p_items jsonb)
returns numeric language plpgsql security definer set search_path = '' as $$
declare r public.reservations; o uuid; amount numeric := 0; wanted int;
begin
  select * into r from public.reservations where id = p_reservation and user_id = auth.uid()
    and status = 'confirmed' and lower(during) > now() for update;
  if r.id is null then raise exception 'Choose one of your upcoming bookings'; end if;
  wanted := jsonb_array_length(p_items);
  if wanted > 30 or exists (select 1 from jsonb_to_recordset(p_items) x(id uuid, quantity int)
      where x.id is null or x.quantity is null or x.quantity not between 1 and 20) then
    raise exception 'Invalid cart'; end if;
  delete from public.orders where reservation_id = r.id;
  if wanted = 0 then return 0; end if;
  insert into public.orders (reservation_id) values (r.id) returning id into o;
  insert into public.order_items (order_id, menu_item_id, quantity, unit_price)
  select o, m.id, x.quantity, m.price from jsonb_to_recordset(p_items) x(id uuid, quantity int)
  join public.menu_items m on m.id = x.id and m.cafe_id = r.cafe_id and m.available;
  if (select count(*) from public.order_items where order_id = o) <> wanted then
    raise exception 'Some items are no longer available'; end if;
  select sum(quantity * unit_price) into amount from public.order_items where order_id = o;
  update public.orders set total = amount where id = o;
  return amount;
end $$;
revoke execute on function save_order from public, anon;
grant execute on function save_order to authenticated;

-- A changed booking keeps its pre-order
create or replace function reschedule_reservation(p_id uuid, p_table uuid, p_start timestamptz, p_guests int, p_occasion text default null)
returns public.reservations language plpgsql security definer set search_path = '' as $$
declare r public.reservations;
begin
  perform public.cancel_reservation(p_id);
  r := public.book_table(p_table, p_start, p_guests, p_occasion);
  if r.cafe_id <> (select cafe_id from public.reservations where id = p_id) then
    raise exception 'Choose a table at the same cafe'; end if;
  update public.orders set reservation_id = r.id where reservation_id = p_id;
  return r;
end $$;
