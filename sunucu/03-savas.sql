-- Savaş içerikleri: arena, dünya canavarı ve ikili zindan. 01-sema.sql'den sonra çalıştırılır, baştan çalıştırılabilir, var olan veriyi silmez.
-- Savaşın kendisi telefonda oynanır. Sunucu kahramanların özetini, puanları, canavarın ortak canını ve günlük sınırları tutar.
--   oyun_savas(kimlik, anahtar, tür, bilgi)   dışarıya açık tek işlev
-- Değiştiren istekler bir kimlik taşır (b.id): aynı kimlik ikinci kez gelirse sonuç tekrarlanır, yeniden sayılmaz.

-- Kahramanın savaş özeti: telefonun gönderdiği düz sayılar ve eşya kimlikleri. Rakip ve yardımcı olarak başkalarına gösterilir.
create table if not exists oyun.fighters(player uuid primary key references oyun.players on delete cascade, f jsonb not null, at timestamptz not null default now());
-- Arena: sezon = UTC ayı (202701). cur = başlamış ama bitmemiş dövüş, last = son biten dövüşün cevabı.
create table if not exists oyun.arena(player uuid not null references oyun.players on delete cascade, season int not null, pts int not null default 1000,
  win int not null default 0, lose int not null default 0, def int not null default 0, day date not null default current_date, n int not null default 0, cur jsonb, last jsonb, primary key(player, season));
create index if not exists arena_rank on oyun.arena(season, pts desc);
-- Günlük (g) ve haftalık (h) lig: per = İstanbul gününün ya da pazartesi başlayan haftanın numarası. Puan yalnızca artar.
create table if not exists oyun.arena_lig(player uuid not null references oyun.players on delete cascade, kind text not null check (kind in ('g', 'h')), per int not null,
  pts int not null default 0, win int not null default 0, at timestamptz not null default now(), primary key(player, kind, per));
create index if not exists arena_lig_rank on oyun.arena_lig(kind, per, pts desc);
-- Dünya canavarı: hafta = pazartesi başlayan UTC haftası, oyundaki weekIx() ile aynı.
create table if not exists oyun.giants(week int primary key, mx bigint not null, hp bigint not null, dead_at timestamptz);
create table if not exists oyun.giant_hits(week int not null references oyun.giants on delete cascade, player uuid not null references oyun.players on delete cascade,
  dmg bigint not null default 0, n int not null default 0, day date not null default current_date, dn int not null default 0, last uuid, primary key(week, player));
create index if not exists giant_hits_rank on oyun.giant_hits(week, dmg desc);
create index if not exists giant_hits_player on oyun.giant_hits(player);
-- İkili zindan: p oynayan, o yardıma çağrılan. Bir arkadaş günde bir kez çağrılır ve o gün bir kez pay alır.
create table if not exists oyun.coops(p uuid not null references oyun.players on delete cascade, o uuid not null references oyun.players on delete cascade,
  day date not null, last uuid, n int not null default 0, primary key(p, o));
create index if not exists coops_o on oyun.coops(o);
alter table oyun.fighters enable row level security;
alter table oyun.arena enable row level security;
alter table oyun.arena_lig enable row level security;
alter table oyun.giants enable row level security;
alter table oyun.giant_hits enable row level security;
alter table oyun.coops enable row level security;

create or replace function oyun.week_ix() returns int language sql stable set search_path = '' as $$ select floor((extract(epoch from now()) / 86400 + 3) / 7)::int $$;
create or replace function oyun.season(back int default 0) returns int language sql stable set search_path = '' as $$ select to_char((now() at time zone 'UTC') - make_interval(months => back), 'YYYYMM')::int $$;
-- Oyuncunun gücü kendi telefonundan gelir: tek bir şişirilmiş değer herkesin canavarını bozmasın diye sınırlanır.
create or replace function oyun.pow_ok(v int) returns int language sql immutable set search_path = '' as $$ select least(greatest(v, 20), 1200) $$;

-- Bu sezonun satırı yoksa açar. Yeni sezon, geçen sezondaki farkın %40'ıyla başlar.
create or replace function oyun.arena_me(who uuid) returns oyun.arena language plpgsql set search_path = '' as $$
declare a oyun.arena; begin
  insert into oyun.arena(player, season, pts)
    select who, oyun.season(), 1000 + coalesce((select round((z.pts - 1000) * .4)::int from oyun.arena z where z.player = who and z.season = oyun.season(1)), 0)
    on conflict do nothing;
  select * into a from oyun.arena where player = who and season = oyun.season() for update;
  return a; end $$;

-- Ligin bugünkü numarası.
create or replace function oyun.lig_per(kind text) returns int language sql stable set search_path = '' as $$
  select case when kind = 'g' then d else floor((d + 3) / 7.0)::int end from (select (now() at time zone 'Europe/Istanbul')::date - date '1970-01-01' as d) q $$;
-- Oyuncunun günlük ya da haftalık ligi: puanı, sırası, en iyiler ve oynadığı son bitmiş dönem (ödülü telefonda bir kez alınır).
create or replace function oyun.lig_of(who uuid, knd text) returns jsonb language sql stable set search_path = '' as $$
  with a as (select oyun.lig_per(knd) as per), m as (select z.* from oyun.arena_lig z, a where z.player = who and z.kind = knd and z.per = a.per)
  select jsonb_build_object('per', a.per, 'pts', coalesce((select pts from m), 0), 'win', coalesce((select win from m), 0),
    'rank', case when m.pts is not null then (select count(*) + 1 from oyun.arena_lig z join oyun.players y on y.id = z.player where z.kind = knd and z.per = a.per and z.pts > m.pts and not y.banned) end,
    'ends', floor(extract(epoch from ((date '1970-01-01' + case when knd = 'g' then a.per + 1 else (a.per + 1) * 7 - 3 end)::timestamp at time zone 'Europe/Istanbul')) * 1000),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'lv', q.lv, 'pts', q.pts) order by q.pts desc, q.at), '[]') from (
      select y.id, y.name, y.lv, z.pts, z.at from oyun.arena_lig z join oyun.players y on y.id = z.player where z.kind = knd and z.per = a.per and not y.banned order by z.pts desc, z.at limit 20) q),
    'prev', (select jsonb_build_object('per', q.per, 'pts', q.pts, 'rank', (select count(*) + 1 from oyun.arena_lig z join oyun.players y on y.id = z.player where z.kind = knd and z.per = q.per and z.pts > q.pts and not y.banned))
      from (select z.per, z.pts from oyun.arena_lig z where z.player = who and z.kind = knd and z.per < a.per order by z.per desc limit 1) q))
  from a left join m on true $$;

-- Bu haftanın canavarı. Canı, son 7 günde oynayanların toplam gücüne göre kurulur: kişi başı yaklaşık 9 vuruşta düşer.
create or replace function oyun.giant_now() returns oyun.giants language plpgsql set search_path = '' as $$
declare g oyun.giants; h bigint; begin
  select * into g from oyun.giants where week = oyun.week_ix(); if found then return g; end if;
  select greatest(1, sum(oyun.pow_ok(pow))) * 12 * 9 into h from oyun.players where not banned and seen_at > now() - interval '7 days';
  insert into oyun.giants(week, mx, hp) values(oyun.week_ix(), h, h) on conflict do nothing;
  select * into g from oyun.giants where week = oyun.week_ix(); return g; end $$;

create or replace function public.oyun_savas(p uuid, k text, tur text, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare me oyun.players; r jsonb := '{"ok":1}'; a oyun.arena; g oyun.giants; h oyun.giant_hits; c oyun.coops; o uuid; op uuid; n int; op_pts int; lp int; d bigint; mx bigint; s text; td date := (now() at time zone 'Europe/Istanbul')::date; begin
  me := oyun.auth(p, k);
  perform 1 from oyun.players z where z.id = me.id for no key update;
  if tur = 'ben' then
    s := (b->'f')::text;
    if s is null or jsonb_typeof(b->'f') <> 'object' or octet_length(s) > 2000 or s ~ '[^][A-Za-z0-9_#:.,{}" -]' or s ~ '"[^"]{25,}"' then raise exception 'E_NUM'; end if;
    insert into oyun.fighters as z(player, f) values(me.id, b->'f') on conflict (player) do update set f = excluded.f, at = now();
  elsif tur = 'arena' then
    a := oyun.arena_me(me.id);
    r := jsonb_build_object('season', a.season, 'pts', a.pts, 'win', a.win, 'lose', a.lose, 'def', a.def,
      'rank', (select count(*) + 1 from oyun.arena z join oyun.players y on y.id = z.player where z.season = a.season and z.pts > a.pts and z.win + z.lose > 0 and not y.banned),
      'ends', floor(extract(epoch from (date_trunc('month', now() at time zone 'UTC') + interval '1 month') at time zone 'UTC') * 1000),
      'prev', (select jsonb_build_object('season', z.season, 'pts', z.pts, 'n', z.win + z.lose, 'rank', (select count(*) + 1 from oyun.arena y where y.season = z.season and y.pts > z.pts and y.win + y.lose > 0))
        from oyun.arena z where z.player = me.id and z.season = oyun.season(1)),
      'lig', jsonb_build_object('g', oyun.lig_of(me.id, 'g'), 'h', oyun.lig_of(me.id, 'h')),
      'foes', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'lv', q.lv, 'pts', q.pts, 'f', q.f) order by q.pts desc), '[]') from (
        select y.id, y.name, y.lv, coalesce(z.pts, 1000) as pts, x.f from oyun.fighters x join oyun.players y on y.id = x.player left join oyun.arena z on z.player = y.id and z.season = a.season
        where y.id <> me.id and not y.banned and y.seen_at > now() - interval '30 days' and not oyun.blocked(me.id, y.id) order by abs(coalesce(z.pts, 1000) - a.pts) + random() * 60 limit 5) q),
      'top', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'lv', q.lv, 'pts', q.pts) order by q.pts desc), '[]') from (
        select y.id, y.name, y.lv, z.pts from oyun.arena z join oyun.players y on y.id = z.player where z.season = a.season and z.win + z.lose > 0 and not y.banned order by z.pts desc, y.created_at limit 20) q));
  elsif tur = 'kahraman' then
    o := (b->>'who')::uuid;
    select jsonb_build_object('id', y.id, 'name', y.name, 'lv', y.lv, 'f', x.f) into r from oyun.players y join oyun.fighters x on x.player = y.id where y.id = o and not y.banned and not oyun.blocked(me.id, o);
    if r is null then raise exception 'E_GONE'; end if;
  elsif tur = 'basla' then
    op := (b->>'id')::uuid; if op is null then raise exception 'E_NUM'; end if; a := oyun.arena_me(me.id);
    if a.cur->>'id' = op::text then return r; end if;
    -- Yarıda bırakılan dövüş yenilgi sayılır.
    if a.cur is not null then update oyun.arena z set pts = greatest(800, z.pts - 10), lose = z.lose + 1, cur = null where z.player = me.id and z.season = a.season; end if;
    if a.day = td and a.n >= 20 then raise exception 'E_MANY'; end if;
    o := (b->>'who')::uuid;
    if o is not null then
      if o = me.id then raise exception 'E_OWN'; end if;
      if oyun.blocked(me.id, o) or not exists(select 1 from oyun.players z where z.id = o and not z.banned) then raise exception 'E_GONE'; end if;
      op_pts := coalesce((select z.pts from oyun.arena z where z.player = o and z.season = a.season), 1000);
    end if;
    update oyun.arena z set cur = jsonb_build_object('id', op, 'o', o, 'q', op_pts), n = case when z.day = td then z.n + 1 else 1 end, day = td where z.player = me.id and z.season = a.season;
  elsif tur = 'bitir' then
    op := (b->>'id')::uuid; a := oyun.arena_me(me.id);
    if a.last->>'id' = op::text then return a.last; end if;
    if a.cur is null or a.cur->>'id' is distinct from op::text then raise exception 'E_GONE'; end if;
    o := (a.cur->>'o')::uuid; op_pts := (a.cur->>'q')::int;
    if o is null then n := case when b->>'win' = '1' then case when a.pts < 1250 then 10 else 2 end else -8 end;
    else n := round(32 * (case when b->>'win' = '1' then 1 else 0 end - 1 / (1 + power(10::numeric, (op_pts - a.pts) / 400.0))))::int;
      n := case when b->>'win' = '1' then greatest(n, 8) else greatest(least(n, -4), -20) end; end if;
    -- Günlük ve haftalık lig: galibiyet en az 10 (antrenman kahramanı 8), yenilgi 2 puan.
    lp := case when b->>'win' = '1' then case when o is null then 8 else greatest(n, 10) end else 2 end;
    n := greatest(800, a.pts + n) - a.pts;
    r := jsonb_build_object('ok', 1, 'id', op, 'd', n, 'l', lp, 'pts', a.pts + n);
    update oyun.arena z set pts = z.pts + n, win = z.win + case when b->>'win' = '1' then 1 else 0 end, lose = z.lose + case when b->>'win' = '1' then 0 else 1 end, cur = null, last = r where z.player = me.id and z.season = a.season;
    insert into oyun.arena_lig as z(player, kind, per, pts, win) select me.id, q, oyun.lig_per(q), lp, case when b->>'win' = '1' then 1 else 0 end from unnest(array['g', 'h']) q
      on conflict on constraint arena_lig_pkey do update set pts = z.pts + excluded.pts, win = z.win + excluded.win, at = now();
    -- Savunan oyuncu puan kaybetmez, rakibini durdurursa 3 puan alır. Satır başka bir dövüşteyse beklenmez.
    if o is not null and b->>'win' is distinct from '1' then
      update oyun.arena z set pts = z.pts + 3, def = z.def + 1 where (z.player, z.season) in (select y.player, y.season from oyun.arena y where y.player = o and y.season = a.season for update skip locked);
    end if;
  elsif tur = 'dev' then
    g := oyun.giant_now();
    r := jsonb_build_object('week', g.week, 'mx', g.mx, 'hp', g.hp, 'dead', g.dead_at is not null,
      'all', (select count(*) from oyun.giant_hits z where z.week = g.week),
      'me', (select jsonb_build_object('dmg', z.dmg, 'n', z.n, 'rank', (select count(*) + 1 from oyun.giant_hits y where y.week = z.week and y.dmg > z.dmg)) from oyun.giant_hits z where z.week = g.week and z.player = me.id),
      'top', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'lv', q.lv, 'dmg', q.dmg) order by q.dmg desc), '[]') from (
        select y.id, y.name, y.lv, z.dmg from oyun.giant_hits z join oyun.players y on y.id = z.player where z.week = g.week and not y.banned order by z.dmg desc limit 20) q),
      'prev', (select jsonb_build_object('week', z.week, 'dmg', z.dmg, 'n', z.n, 'dead', x.dead_at is not null, 'rank', (select count(*) + 1 from oyun.giant_hits y where y.week = z.week and y.dmg > z.dmg))
        from oyun.giant_hits z join oyun.giants x on x.week = z.week where z.week = g.week - 1 and z.player = me.id));
  elsif tur = 'vur' then
    op := (b->>'id')::uuid; if op is null then raise exception 'E_NUM'; end if; g := oyun.giant_now();
    if exists(select 1 from oyun.giant_hits z where z.player = me.id and z.last = op) then return jsonb_build_object('ok', 1, 'hp', g.hp, 'dead', g.dead_at is not null); end if;
    if oyun.num(b, 'week', 0, 100000) <> g.week then raise exception 'E_GONE'; end if;
    -- Bir vuruş, kahramanın gücüyle ulaşılabilecek en yüksek hasarı geçemez.
    d := least(oyun.num(b, 'dmg', 0, 10000000), oyun.pow_ok(me.pow) * 60);
    insert into oyun.giant_hits(week, player) values(g.week, me.id) on conflict do nothing;
    select * into h from oyun.giant_hits z where z.week = g.week and z.player = me.id for update;
    if h.day = td and h.dn >= 20 then raise exception 'E_MANY'; end if;
    update oyun.giant_hits z set dmg = z.dmg + d, n = z.n + 1, dn = case when z.day = td then z.dn + 1 else 1 end, day = td, last = op where z.week = g.week and z.player = me.id;
    -- Hafta içinde yeni oyuncular katıldıkça canavar büyür: can, vuranların toplam gücünün altında kalmaz.
    if h.n = 0 and g.dead_at is null then
      select sum(oyun.pow_ok(y.pow)) * 12 * 9 into mx from oyun.giant_hits z join oyun.players y on y.id = z.player where z.week = g.week;
      update oyun.giants z set hp = z.hp + mx - z.mx, mx = mx where z.week = g.week and z.mx < mx and z.dead_at is null;
    end if;
    update oyun.giants z set hp = greatest(0, z.hp - d), dead_at = case when z.hp - d <= 0 then coalesce(z.dead_at, now()) else z.dead_at end where z.week = g.week returning * into g;
    r := jsonb_build_object('ok', 1, 'hp', g.hp, 'dead', g.dead_at is not null);
  elsif tur = 'ikililer' then
    r := jsonb_build_object('list', (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'name', y.name, 'lv', y.lv, 'f', x.f, 'dn', exists(select 1 from oyun.coops z where z.p = me.id and z.o = y.id and z.day = td)) order by y.seen_at desc), '[]')
      from oyun.friends q join oyun.players y on y.id = case when q.a = me.id then q.b else q.a end left join oyun.fighters x on x.player = y.id
      where q.ok and not q.gone and me.id in (q.a, q.b) and not y.banned and not oyun.blocked(me.id, y.id)));
  elsif tur = 'ikili' then
    op := (b->>'id')::uuid; o := (b->>'who')::uuid; if op is null or o is null then raise exception 'E_NUM'; end if;
    if not oyun.friend(me.id, o) then raise exception 'E_FRIEND'; end if;
    select * into c from oyun.coops z where z.p = me.id and z.o = o for update;
    if c.last = op then return r; end if; if c.day = td then raise exception 'E_GONE'; end if;
    insert into oyun.coops as z(p, o, day, last, n) values(me.id, o, td, op, 1) on conflict on constraint coops_pkey do update set day = td, last = op, n = z.n + 1;
    n := oyun.num(b, 'f', 1, 100000);
    insert into oyun.inbox(player, item, gold, why, who) values
      (o, null, 50 + 6 * least(n, 50), 'ikili', me.name),
      (o, jsonb_build_object('id', (array['m:iron', 'm:oak', 'm:thick', 'm:flower'])[1 + floor(random() * 4)::int], 'n', 3), 0, 'ikili', me.name);
  else raise exception 'E_KIND'; end if;
  return r || jsonb_build_object('now', floor(extract(epoch from now()) * 1000));
exception when invalid_text_representation or not_null_violation or foreign_key_violation or unique_violation or numeric_value_out_of_range then raise exception 'E_NUM'; end $$;

revoke all on all functions in schema oyun from public;
revoke all on function public.oyun_savas(uuid, text, text, jsonb) from public;
do $$ begin if exists(select 1 from pg_roles where rolname = 'authenticated') then revoke all on function public.oyun_savas(uuid, text, text, jsonb) from authenticated; end if; end $$;
grant execute on function public.oyun_savas(uuid, text, text, jsonb) to anon;
