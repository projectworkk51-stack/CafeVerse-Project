do $$
declare t cafe_tables;
begin
  select * into t from cafe_tables where code = 'T1' limit 1;
  begin
    insert into reservations (cafe_id, table_id, during, guests)
    values (t.cafe_id, t.id, '[2030-01-01 10:00+05:30, 2030-01-01 11:30+05:30)', 2);
    insert into reservations (cafe_id, table_id, during, guests)
    values (t.cafe_id, t.id, '[2030-01-01 11:00+05:30, 2030-01-01 12:30+05:30)', 2);
    raise exception 'FAILED: double booking was allowed';
  exception when exclusion_violation then
    null; -- correct, and both test rows are rolled back
  end;
end $$;

select 'PASS' as double_booking,
  (select count(*) from cafe_tables) as tables,
  (select count(*) from panoramas) as scenes,
  (select count(*) from menu_items) as menu_items,
  (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity) as tables_without_rls;
