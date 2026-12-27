-- Demo data. Location, prices and panoramas are samples. Run once.
do $$
declare c uuid;
begin
  insert into cafes (name, slug, description, status, accessibility)
  values ('The Roastery', 'the-roastery', 'A specialty coffee house (demo).', 'approved', 'Step-free entrance')
  returning id into c;
  insert into cafe_locations values (c, 'Sample address, Banjara Hills', 'Hyderabad', 17.4156, 78.4347);
  insert into opening_hours select c, d, '08:00', '23:00' from generate_series(0, 6) d;

  insert into panoramas (cafe_id, name, path, is_sample, is_entrance)
  select c, n, '/sample-panoramas/' || replace(lower(n), ' ', '-') || '.jpg', true, n = 'Main entrance'
  from unnest(array['Main entrance','Reception','Main seating','Window seating','Coffee counter',
    'Outdoor seating','Washroom area','Exit']) n;

  -- Links in both directions
  insert into tour_hotspots (cafe_id, panorama_id, type, label, yaw, pitch, target_panorama_id)
  select c, a.id, 'scene', b.name,
    (row_number() over (partition by a.id order by b.name) - 1) * 60 - 150, -5, b.id
  from (values ('Main entrance','Reception'), ('Reception','Main seating'), ('Main seating','Window seating'),
    ('Main seating','Coffee counter'), ('Main seating','Outdoor seating'), ('Main seating','Washroom area'),
    ('Main seating','Exit')) l(f, t)
  cross join lateral (values (l.f, l.t), (l.t, l.f)) v(src, dst)
  join panoramas a on a.cafe_id = c and a.name = v.src
  join panoramas b on b.cafe_id = c and b.name = v.dst;

  insert into cafe_tables (cafe_id, code, seats, x, y, in_maintenance) values
    (c,'T1',2,15,20,false), (c,'T2',2,15,45,false), (c,'T3',4,40,25,false), (c,'T4',4,40,60,false),
    (c,'T5',6,65,40,false), (c,'W1',2,85,20,false), (c,'W2',2,85,45,false), (c,'O1',4,75,80,true);

  insert into tour_hotspots (cafe_id, panorama_id, type, label, yaw, pitch, table_id)
  select c, p.id, 'table', t.code, v.yaw, -20, t.id
  from (values ('T3', 90), ('T4', 130), ('T5', 170)) v(code, yaw)
  join cafe_tables t on t.cafe_id = c and t.code = v.code
  join panoramas p on p.cafe_id = c and p.name = 'Main seating';

  insert into tour_hotspots (cafe_id, panorama_id, type, label, yaw, pitch)
  select c, id, 'menu', 'View menu', 0, -10 from panoramas where cafe_id = c and name = 'Coffee counter';

  insert into menu_categories (cafe_id, name, sort_order)
  select c, n, i from unnest(array['Coffee','Tea','Cold beverages','Desserts','Snacks','Main dishes'])
    with ordinality u(n, i);

  insert into menu_items (cafe_id, category_id, name, description, ingredients, price)
  select c, m.id, v.name, v.info, v.ing, v.price
  from (values
    ('Coffee','Cappuccino','Espresso with foamed milk','Espresso, milk',220),
    ('Coffee','Filter coffee','South Indian style','Coffee, chicory, milk',150),
    ('Tea','Masala chai','Spiced milk tea','Tea, milk, spices',120),
    ('Cold beverages','Cold brew','Steeped overnight','Coffee, water',250),
    ('Desserts','Chocolate brownie','Warm and fudgy','Cocoa, butter, egg, flour',180),
    ('Snacks','Garlic bread','Toasted and buttery','Bread, garlic, butter',160),
    ('Main dishes','Paneer sandwich','Grilled sandwich','Bread, paneer, vegetables',280)
  ) v(cat, name, info, ing, price)
  join menu_categories m on m.cafe_id = c and m.name = v.cat;
end $$;
