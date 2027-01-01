-- Change a booking in one transaction: if the new slot fails, the old booking stays.
create function reschedule_reservation(p_id uuid, p_table uuid, p_start timestamptz, p_guests int, p_occasion text default null)
returns public.reservations language plpgsql security definer set search_path = '' as $$
declare r public.reservations;
begin
  perform public.cancel_reservation(p_id);
  r := public.book_table(p_table, p_start, p_guests, p_occasion);
  return r;
end $$;
revoke execute on function reschedule_reservation from public, anon;
grant execute on function reschedule_reservation to authenticated;
