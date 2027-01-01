-- Tells open booking pages that something changed. No booking details are sent.
create function notify_availability() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}'::jsonb, 'changed', 'availability:' || coalesce(new.cafe_id, old.cafe_id)::text, false);
  return null;
end $$;
create trigger reservations_changed after insert or update or delete on public.reservations
  for each row execute function notify_availability();
create trigger tables_changed after insert or update or delete on public.cafe_tables
  for each row execute function notify_availability();
