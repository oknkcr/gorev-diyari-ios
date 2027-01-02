-- Birlikte oynama: görev düellosu, lonca, usta ve çırak. 01-sema.sql ve 03-savas.sql'den sonra çalıştırılır, baştan çalıştırılabilir, var olan veriyi silmez.
--   oyun_birlik(kimlik, anahtar, tür, bilgi)   dışarıya açık tek işlev
-- Üçü de aynı sayıyı kullanır: oyuncunun o gün bitirdiği ödüllü görevler (oyun.days). Telefon son günlerin sayısını her istekte yollar (b.d = {"2027-01-02": 3}).
-- Değiştiren istekler bir kimlik taşır (b.id): aynı kimlik ikinci kez gelirse yeniden yapılmaz. Ayrılan üye silinmez, loncası boşaltılır.

create table if not exists oyun.days(player uuid not null references oyun.players on delete cascade, day date not null, q int not null, primary key(player, day));
-- Düello: st 0 cevap bekliyor, 1 sürüyor, 2 bitti, 3 kabul edilmedi. d0-d1 iki ucu da sayılan yedi gün. win: kazanan, berabereyse boş.
create table if not exists oyun.duels(id uuid primary key, a uuid not null references oyun.players on delete cascade, b uuid not null references oyun.players on delete cascade,
  st int not null default 0, at timestamptz not null default now(), d0 date, d1 date, qa int not null default 0, qb int not null default 0, win uuid);
create index if not exists duels_a on oyun.duels(a, st);
create index if not exists duels_b on oyun.duels(b, st);
-- Usta ve çırak: st 0 cevap bekliyor, 1 sürüyor, 2 çırak ustalaştı, 3 bitti. asks: isteği yollayan. q0: başlangıç gününde zaten bitmiş görevler. help: son yardım günü.
create table if not exists oyun.mentors(player uuid primary key references oyun.players on delete cascade, is_open boolean not null default true, at timestamptz not null default now());
create table if not exists oyun.bonds(id uuid primary key, m uuid not null references oyun.players on delete cascade, c uuid not null references oyun.players on delete cascade,
  asks uuid not null, st int not null default 0, at timestamptz not null default now(), d0 date, q0 int not null default 0, q int not null default 0, help date);
create index if not exists bonds_m on oyun.bonds(m, st);
create index if not exists bonds_c on oyun.bonds(c, st);
-- Lonca: x lonca puanı, code davet kodu. Üyesi kalmayan loncanın adı yeniden kullanılabilir (live = false).
create table if not exists oyun.guilds(id uuid primary key, name text not null, em int not null default 0, col int not null default 0, is_open boolean not null default true,
  code text unique, x int not null default 0, live boolean not null default true, at timestamptz not null default now());
create unique index if not exists guilds_name on oyun.guilds(lower(name)) where live;
-- Her oyuncunun tek satırı vardır: g boşsa loncasızdır. rol 0 üye, 1 yardımcı, 2 başkan. tk: bugün depodan alınan adet.
create table if not exists oyun.guild_m(player uuid primary key references oyun.players on delete cascade, g uuid references oyun.guilds on delete cascade, rol int not null default 0,
  at timestamptz not null default now(), d0 date not null default current_date, tk int not null default 0, tkd date);
create index if not exists guild_m_g on oyun.guild_m(g);
create table if not exists oyun.guild_s(g uuid not null references oyun.guilds on delete cascade, item text not null, n int not null check (n >= 0), primary key(g, item));
create table if not exists oyun.guild_log(id bigint generated always as identity primary key, g uuid not null references oyun.guilds on delete cascade, at timestamptz not null default now(), who text not null, k text not null, v jsonb not null default '{}');
create index if not exists guild_log_g on oyun.guild_log(g, id desc);
-- Haftalık savaş: foe boşsa rakip Gölge loncasıdır. k: az kişili loncanın puan çarpanı, eşleşirken belirlenir.
create table if not exists oyun.guild_w(week int not null, g uuid not null references oyun.guilds on delete cascade, foe uuid references oyun.guilds on delete cascade, k numeric not null default 1, primary key(week, g));
-- Üyenin o haftaki katkısı, loncadan ayrılsa da kalır: q görev, pts dövüş puanı, dn bugünkü dövüş, last son dövüşün kimliği.
create table if not exists oyun.guild_f(week int not null, g uuid not null references oyun.guilds on delete cascade, player uuid not null references oyun.players on delete cascade,
  q int not null default 0, pts int not null default 0, n int not null default 0, d date, dn int not null default 0, last uuid, won boolean not null default false, primary key(week, g, player));
create index if not exists guild_f_player on oyun.guild_f(player);
do $$ declare t text; begin
  foreach t in array array['days', 'duels', 'mentors', 'bonds', 'guilds', 'guild_m', 'guild_s', 'guild_log', 'guild_w', 'guild_f'] loop execute format('alter table oyun.%I enable row level security', t); end loop; end $$;

create or replace function oyun.gun() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Istanbul')::date $$;
create or replace function oyun.hafta(d date) returns int language sql immutable set search_path = '' as $$ select floor((d - date '1970-01-01' + 3) / 7.0)::int $$;
create or replace function oyun.pzt(w int) returns date language sql immutable set search_path = '' as $$ select date '1970-01-01' + w * 7 - 3 $$;
create or replace function oyun.gorev(who uuid, x date, y date) returns int language sql stable set search_path = '' as $$ select coalesce(sum(q), 0)::int from oyun.days where player = who and day between x and y $$;
create or replace function oyun.kim(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', id, 'name', name, 'lv', lv, 'on', seen_at > now() - interval '12 minutes') from oyun.players where id = who $$;

-- Telefonun yolladığı günlük sayılar. Günde en çok 20 görev sayılır. Loncadaysa bu ve geçen haftanın katkısı da yenilenir, artan görev lonca puanına eklenir.
create or replace function oyun.gun_yaz(who uuid, d jsonb) returns void language plpgsql set search_path = '' as $$
#variable_conflict use_variable
declare x record; m oyun.guild_m; w int; v int; o int; begin
  if d is null or jsonb_typeof(d) <> 'object' then return; end if;
  for x in select key, value from jsonb_each_text(d) limit 12 loop
    if x.key !~ '^\d{4}-\d{2}-\d{2}$' or x.value !~ '^\d{1,4}$' then raise exception 'E_NUM'; end if;
    continue when x.key::date not between oyun.gun() - 8 and oyun.gun() + 1;
    insert into oyun.days as z(player, day, q) values(who, x.key::date, least(x.value::int, 20)) on conflict on constraint days_pkey do update set q = excluded.q where z.q <> excluded.q;
  end loop;
  select * into m from oyun.guild_m where player = who; if m.g is null then return; end if;
  for w in oyun.hafta(oyun.gun()) - 1 .. oyun.hafta(oyun.gun()) loop
    continue when oyun.pzt(w) + 6 < m.d0;
    v := oyun.gorev(who, greatest(oyun.pzt(w), m.d0), oyun.pzt(w) + 6);
    select f.q into o from oyun.guild_f f where f.week = w and f.g = m.g and f.player = who for update;
    if not found then o := 0; insert into oyun.guild_f(week, g, player) values(w, m.g, who) on conflict do nothing; end if;
    if v > o then
      update oyun.guild_f f set q = v where f.week = w and f.g = m.g and f.player = who;
      update oyun.guilds z set x = z.x + v - o where z.id = m.g;
    end if;
  end loop; end $$;

-- Bu haftanın eşleşmesi yoksa yapar: üye sayısı yakın loncalar karşılaşır, tek kalan Gölge loncasıyla savaşır. Hafta içinde kurulan lonca da önce onunla savaşır.
create or replace function oyun.esle(gid uuid) returns void language plpgsql set search_path = '' as $$
#variable_conflict use_variable
declare w int := oyun.hafta(oyun.gun()); begin
  if exists(select 1 from oyun.guild_w z where z.week = w and z.g = gid) then return; end if;
  perform pg_advisory_xact_lock(7207, w);
  if not exists(select 1 from oyun.guild_w z where z.week = w) then
    insert into oyun.guild_w(week, g, foe, k)
      with c as (select u.id, count(*)::int n from oyun.guilds u join oyun.guild_m m on m.g = u.id where u.live group by u.id),
           s as (select c.*, row_number() over(order by c.n desc, md5(c.id::text || w)) - 1 rn from c)
      select w, s.id, o.id, case when o.id is null then 1 else least(2, greatest(1, o.n::numeric / s.n)) end from s left join s o on o.rn / 2 = s.rn / 2 and o.id <> s.id
      on conflict do nothing;
  end if;
  insert into oyun.guild_w(week, g) values(w, gid) on conflict do nothing; end $$;
-- Loncanın bir haftadaki savaş puanı: görev başına 10, dövüşten 30 ya da 10.
create or replace function oyun.lpuan(w int, gid uuid) returns int language sql stable set search_path = '' as $$
  select round(coalesce((select sum(f.q * 10 + f.pts) from oyun.guild_f f where f.week = w and f.g = gid), 0) * coalesce((select z.k from oyun.guild_w z where z.week = w and z.g = gid), 1))::int $$;
-- Gölge loncasının puanı katkı veren üye sayısına ve haftanın (lonca yeniyse kuruluşun) başından geçen süreye göre büyür: kişi başına haftada yaklaşık 260.
create or replace function oyun.gpuan(w int, gid uuid) returns int language sql stable set search_path = '' as $$
  select round(greatest((select count(*) from oyun.guild_f f where f.week = w and f.g = gid and f.q * 10 + f.pts > 0), 1) * 37
    * least(7, greatest(0, extract(epoch from (now() at time zone 'Europe/Istanbul') - greatest(oyun.pzt(w)::timestamp, (select u.at at time zone 'Europe/Istanbul' from oyun.guilds u where u.id = gid))) / 86400)) * (.8 + (('x' || substr(md5(gid::text || w), 1, 4))::bit(16)::int % 41) / 100.0))::int $$;
create or replace function oyun.savas_of(w int, gid uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('week', w, 'me', oyun.lpuan(w, gid), 'k', round(z.k, 2), 'foe', case when o.id is null then null else jsonb_build_object('name', o.name, 'em', o.em, 'col', o.col) end,
    'op', case when o.id is null then oyun.gpuan(w, gid) else oyun.lpuan(w, o.id) end, 'ends', floor(extract(epoch from ((oyun.pzt(w) + 7)::timestamp at time zone 'Europe/Istanbul')) * 1000))
  from oyun.guild_w z left join oyun.guilds o on o.id = z.foe where z.week = w and z.g = gid $$;
create or replace function oyun.lnot(gid uuid, who text, k text, v jsonb default '{}') returns void language sql set search_path = '' as $$ insert into oyun.guild_log(g, who, k, v) values(gid, who, k, v) $$;
create or replace function oyun.kod6() returns text language sql volatile set search_path = '' as $$ select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 6) $$;

-- Üçünün de güncel hâli tek cevapta. Süresi dolan düello ve biten çıraklık burada kapanır.
create or replace function oyun.birlik(who uuid) returns jsonb language plpgsql set search_path = '' as $$
#variable_conflict use_variable
declare x oyun.duels; y oyun.bonds; m oyun.guild_m; g jsonb; u oyun.guilds; w int := oyun.hafta(oyun.gun()); qa int; qb int; n int; begin
  for x in select * from oyun.duels z where who in (z.a, z.b) and z.st = 1 and z.d1 < oyun.gun() for update loop
    -- İki oyuncunun da son günden sonra haber vermesi beklenir, en çok iki gün
    if oyun.gun() > x.d1 + 2 or (select count(distinct z.player) from oyun.days z where z.player in (x.a, x.b) and z.day > x.d1) = 2 then
      qa := oyun.gorev(x.a, x.d0, x.d1); qb := oyun.gorev(x.b, x.d0, x.d1);
      update oyun.duels z set st = 2, qa = qa, qb = qb, win = case when qa > qb then x.a when qb > qa then x.b end where z.id = x.id;
    end if;
  end loop;
  for y in select * from oyun.bonds z where who in (z.m, z.c) and z.st = 1 for update loop
    n := oyun.gorev(y.c, y.d0, oyun.gun() + 1) - y.q0;
    if n > y.q then update oyun.bonds z set q = n, st = case when n >= 50 then 2 else 1 end where z.id = y.id; end if;
  end loop;
  select * into m from oyun.guild_m z where z.player = who;
  if m.g is not null then
    -- Başkan hesabını sildiyse yerine en kıdemli üye geçer
    if not exists(select 1 from oyun.guild_m z where z.g = m.g and z.rol = 2) then
      update oyun.guild_m z set rol = 2 where z.player = (select s.player from oyun.guild_m s where s.g = m.g order by s.rol desc, s.at limit 1); select * into m from oyun.guild_m z where z.player = who;
    end if;
    perform oyun.esle(m.g); select * into u from oyun.guilds z where z.id = m.g;
    g := jsonb_build_object('id', u.id, 'name', u.name, 'em', u.em, 'col', u.col, 'open', u.is_open, 'code', u.code, 'x', u.x, 'rol', m.rol, 'take', greatest(0, 20 - case when m.tkd = oyun.gun() then m.tk else 0 end),
      'm', (select coalesce(jsonb_agg(oyun.kim(z.player) || jsonb_build_object('rol', z.rol, 'q', coalesce(f.q, 0), 'pts', coalesce(f.pts, 0)) order by coalesce(f.q * 10 + f.pts, 0) desc, z.at), '[]')
        from oyun.guild_m z left join oyun.guild_f f on f.week = w and f.g = m.g and f.player = z.player where z.g = m.g),
      's', (select coalesce(jsonb_agg(jsonb_build_object('id', z.item, 'n', z.n) order by z.item), '[]') from oyun.guild_s z where z.g = m.g and z.n > 0),
      'log', (select coalesce(jsonb_agg(jsonb_build_object('at', floor(extract(epoch from z.at) * 1000), 'who', z.who, 'k', z.k, 'v', z.v) order by z.id desc), '[]') from (select * from oyun.guild_log z where z.g = m.g order by z.id desc limit 25) z),
      'war', oyun.savas_of(w, m.g), 'prev', oyun.savas_of(w - 1, m.g) || (select jsonb_build_object('mine', coalesce(sum(f.q * 10 + f.pts), 0)) from oyun.guild_f f where f.week = w - 1 and f.g = m.g and f.player = who),
      'left', greatest(0, 2 - coalesce((select f.dn from oyun.guild_f f where f.week = w and f.g = m.g and f.player = who and f.d = oyun.gun()), 0)));
  end if;
  return jsonb_build_object('now', floor(extract(epoch from now()) * 1000), 'day', oyun.gun(), 'week', w, 'ln', g,
    'du', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'st', z.st, 'mine', z.a = who, 'o', oyun.kim(case when z.a = who then z.b else z.a end), 'd0', z.d0, 'd1', z.d1,
        'q', case when z.st = 2 then case when z.a = who then z.qa else z.qb end when z.st = 1 then oyun.gorev(who, z.d0, z.d1) else 0 end,
        'oq', case when z.st = 2 then case when z.a = who then z.qb else z.qa end when z.st = 1 then oyun.gorev(case when z.a = who then z.b else z.a end, z.d0, z.d1) else 0 end,
        'res', case when z.st = 2 then case when z.win is null then 0 when z.win = who then 1 else -1 end end,
        'ends', case when z.st = 1 then floor(extract(epoch from ((z.d1 + 1)::timestamp at time zone 'Europe/Istanbul')) * 1000) end) order by z.at desc), '[]')
      from oyun.duels z where who in (z.a, z.b) and (z.st = 0 and z.at > now() - interval '3 days' and not oyun.blocked(z.a, z.b) or z.st = 1 or z.st = 2 and z.d1 > oyun.gun() - 21)),
    'us', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'st', z.st, 'usta', z.m = who, 'ask', z.asks = who, 'o', oyun.kim(case when z.m = who then z.c else z.m end), 'q', z.q, 'help', z.help is distinct from oyun.gun()) order by z.at desc), '[]')
      from oyun.bonds z where who in (z.m, z.c) and (z.st = 0 and z.at > now() - interval '7 days' and not oyun.blocked(z.m, z.c) or z.st = 1 or z.st in (2, 3) and z.q > 0 and z.at > now() - interval '120 days')),
    'mopen', coalesce((select z.is_open from oyun.mentors z where z.player = who), false)); end $$;

create or replace function public.oyun_birlik(p uuid, k text, tur text, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare me oyun.players; id uuid; o uuid; n int; v text; x oyun.duels; y oyun.bonds; m oyun.guild_m; z oyun.guild_m; u oyun.guilds; f oyun.guild_f; w int := oyun.hafta(oyun.gun()); r jsonb := '{}'; begin
  me := oyun.auth(p, k); perform 1 from oyun.players q where q.id = p for no key update;
  perform oyun.gun_yaz(p, b->'d'); id := (b->>'id')::uuid; o := (b->>'who')::uuid;
  if left(tur, 2) in ('l_', 'u_', 'd_') and id is not null and exists(select 1 from oyun.ops q where q.op = id and q.player = p) then return oyun.birlik(p) || (select q.res from oyun.ops q where q.op = id); end if;
  if tur like 'l\_%' then select * into m from oyun.guild_m q where q.player = p for update; if m.g is not null then select * into u from oyun.guilds q where q.id = m.g for update; end if; end if;

  if tur = 'durum' then null;
  -- Düello
  elsif tur = 'd_cagir' then
    if o = p then raise exception 'E_OWN'; end if; if not oyun.friend(p, o) then raise exception 'E_FRIEND'; end if;
    if exists(select 1 from oyun.duels q where q.id = id) then return oyun.birlik(p); end if;
    perform pg_advisory_xact_lock(7208, hashtext(least(p, o)::text || greatest(p, o)::text));
    if exists(select 1 from oyun.duels q where ((q.a = p and q.b = o) or (q.a = o and q.b = p)) and (q.st = 1 or q.st = 0 and q.at > now() - interval '3 days')) then raise exception 'E_TWICE'; end if;
    if (select count(*) from oyun.duels q where p in (q.a, q.b) and (q.st = 1 or q.st = 0 and q.a = p and q.at > now() - interval '3 days')) >= 3 then raise exception 'E_DUELS'; end if;
    insert into oyun.duels(id, a, b) values(id, p, o);
  elsif tur = 'd_cevap' then
    select * into x from oyun.duels q where q.id = id for update; if x.id is null or x.st <> 0 or x.b <> p or x.at < now() - interval '3 days' then raise exception 'E_GONE'; end if;
    if b->>'ok' = '1' then
      if (select count(*) from oyun.duels q where p in (q.a, q.b) and q.st = 1) >= 3 or (select count(*) from oyun.duels q where x.a in (q.a, q.b) and q.st = 1) >= 3 then raise exception 'E_DUELS'; end if;
      update oyun.duels q set st = 1, d0 = oyun.gun(), d1 = oyun.gun() + 6 where q.id = id;
    else update oyun.duels q set st = 3 where q.id = id; end if;
  elsif tur = 'd_geri' then update oyun.duels q set st = 3 where q.id = id and q.a = p and q.st = 0;

  -- Usta ve çırak
  elsif tur = 'u_ac' then
    if me.lv < 12 then raise exception 'E_LEVEL'; end if;
    insert into oyun.mentors as q(player, is_open) values(p, b->>'on' = '1') on conflict on constraint mentors_pkey do update set is_open = excluded.is_open, at = now();
  elsif tur = 'u_ara' then
    r := jsonb_build_object('list', (select coalesce(jsonb_agg(oyun.kim(q.id) || jsonb_build_object('n', q.n)), '[]') from (
      select t.id, (select count(*) from oyun.bonds c where c.m = t.id and c.st = 2) n from oyun.mentors s join oyun.players t on t.id = s.player
      where s.is_open and t.id <> p and not t.banned and t.lv >= 12 and t.lv >= me.lv + 5 and t.seen_at > now() - interval '10 days' and not oyun.blocked(p, t.id)
        and (select count(*) from oyun.bonds c where c.m = t.id and c.st = 1) < 3 order by t.seen_at desc limit 20) q));
  elsif tur = 'u_iste' then
    if o = p then raise exception 'E_OWN'; end if; if oyun.blocked(p, o) then raise exception 'E_GONE'; end if;
    if exists(select 1 from oyun.bonds q where q.id = id) then return oyun.birlik(p); end if;
    -- rol: isteği yollayanın rolü. Çırak yalnızca arkadaşına ya da listeye açık ustaya, usta yalnızca arkadaşına istek yollar
    if not oyun.friend(p, o) and not (b->>'rol' = 'cirak' and exists(select 1 from oyun.mentors q where q.player = o and q.is_open)) then raise exception 'E_FRIEND'; end if;
    select case when b->>'rol' = 'cirak' then o else p end, case when b->>'rol' = 'cirak' then p else o end into y.m, y.c;
    if (select q.lv from oyun.players q where q.id = y.m) < greatest(12, 5 + (select q.lv from oyun.players q where q.id = y.c)) or (select q.lv from oyun.players q where q.id = y.c) > 10 then raise exception 'E_LEVEL'; end if;
    if exists(select 1 from oyun.bonds q where q.c = y.c and q.st in (1, 2)) then raise exception 'E_TWICE'; end if;
    if exists(select 1 from oyun.bonds q where q.m = y.m and q.c = y.c and q.st = 0 and q.at > now() - interval '7 days') then raise exception 'E_TWICE'; end if;
    if (select count(*) from oyun.bonds q where q.m = y.m and q.st = 1) >= 3 or (select count(*) from oyun.bonds q where q.asks = p and q.st = 0 and q.at > now() - interval '7 days') >= 5 then raise exception 'E_MANY'; end if;
    insert into oyun.bonds(id, m, c, asks) values(id, y.m, y.c, p);
  elsif tur = 'u_cevap' then
    select * into y from oyun.bonds q where q.id = id for update; if y.id is null or y.st <> 0 or y.asks = p or p not in (y.m, y.c) or y.at < now() - interval '7 days' then raise exception 'E_GONE'; end if;
    if b->>'ok' = '1' then
      perform pg_advisory_xact_lock(7209, hashtext(y.c::text)); perform pg_advisory_xact_lock(7210, hashtext(y.m::text));
      if exists(select 1 from oyun.bonds q where q.c = y.c and q.st in (1, 2)) then raise exception 'E_TWICE'; end if;
      if (select count(*) from oyun.bonds q where q.m = y.m and q.st = 1) >= 3 then raise exception 'E_MANY'; end if;
      update oyun.bonds q set st = 1, d0 = oyun.gun(), q0 = oyun.gorev(y.c, oyun.gun(), oyun.gun() + 1) where q.id = id;
    else update oyun.bonds q set st = 3 where q.id = id; end if;
  elsif tur = 'u_bit' then update oyun.bonds q set st = 3 where q.id = id and p in (q.m, q.c) and q.st in (0, 1);
  elsif tur = 'u_yard' then
    o := (b->>'bag')::uuid; select * into y from oyun.bonds q where q.id = o for update; if y.id is null or y.m <> p or y.st <> 1 then raise exception 'E_GONE'; end if;
    if y.help = oyun.gun() then raise exception 'E_TODAY'; end if;
    update oyun.bonds q set help = oyun.gun() where q.id = o; insert into oyun.ops(op, player, res) values(id, p, '{}');
    insert into oyun.inbox(player, item, gold, why, who) values(y.c, null, 80, 'usta', me.name), (y.c, jsonb_build_object('id', (array['m:iron', 'm:oak', 'm:thick', 'm:flower'])[1 + floor(random() * 4)::int], 'n', 4), 0, 'usta', me.name);

  -- Lonca
  elsif tur = 'l_ara' then
    r := jsonb_build_object('list', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'em', q.em, 'col', q.col, 'x', q.x, 'n', q.n)), '[]') from (
      select t.*, c.n from oyun.guilds t join lateral (select count(*) n, max(s.seen_at) at from oyun.guild_m e join oyun.players s on s.id = e.player where e.g = t.id) c on true where t.live and t.is_open and c.n between 1 and 19 order by c.at desc limit 30) q));
  elsif tur = 'l_kur' then
    if u.id = id then return oyun.birlik(p); end if; if m.g is not null then raise exception 'E_GUILD'; end if;
    v := oyun.txt(b->>'name', 20); if length(v) < 3 then raise exception 'E_NAME'; end if;
    update oyun.guilds q set live = false, code = null where q.live and lower(q.name) = lower(v) and not exists(select 1 from oyun.guild_m s where s.g = q.id);
    if exists(select 1 from oyun.guilds q where q.live and lower(q.name) = lower(v)) then raise exception 'E_TAKEN'; end if;
    insert into oyun.guilds(id, name, em, col, is_open, code, x) values(id, v, oyun.num(b, 'em', 0, 11), oyun.num(b, 'col', 0, 7), b->>'open' = '1', oyun.kod6(), least(coalesce((b->>'x')::int, 0), 350));
    insert into oyun.guild_m as q(player, g, rol, d0) values(p, id, 2, oyun.gun()) on conflict on constraint guild_m_pkey do update set g = excluded.g, rol = 2, at = now(), d0 = excluded.d0;
    perform oyun.lnot(id, me.name, 'kur'); perform oyun.gun_yaz(p, b->'d');
  elsif tur = 'l_gir' then
    if m.g is not null then raise exception 'E_GUILD'; end if;
    if (b->>'code') is not null then select * into u from oyun.guilds q where q.live and q.code = upper(regexp_replace(b->>'code', '[^A-Za-z0-9]', '', 'g')) for update;
    else select * into u from oyun.guilds q where q.live and q.is_open and q.id = (b->>'g')::uuid for update; end if;
    if u.id is null then raise exception 'E_GONE'; end if;
    if (select count(*) from oyun.guild_m q where q.g = u.id) >= 20 then raise exception 'E_FULL'; end if;
    insert into oyun.guild_m as q(player, g, rol, d0) values(p, u.id, 0, oyun.gun()) on conflict on constraint guild_m_pkey do update set g = excluded.g, rol = 0, at = now(), d0 = excluded.d0;
    perform oyun.lnot(u.id, me.name, 'gir'); perform oyun.gun_yaz(p, b->'d');
  elsif tur like 'l\_%' and m.g is null then raise exception 'E_GONE';
  elsif tur = 'l_cik' then
    update oyun.guild_m q set g = null, rol = 0 where q.player = p; perform oyun.lnot(u.id, me.name, 'cik');
    if m.rol = 2 then update oyun.guild_m q set rol = 2 where q.player = (select s.player from oyun.guild_m s where s.g = u.id order by s.rol desc, s.at limit 1) returning q.player into o; end if;
    if not exists(select 1 from oyun.guild_m q where q.g = u.id) then update oyun.guilds q set live = false, code = null where q.id = u.id; end if;
  elsif tur = 'l_at' or tur = 'l_rol' then
    select * into z from oyun.guild_m q where q.player = o and q.g = m.g for update; if z.player is null then raise exception 'E_GONE'; end if;
    if o = p or z.rol >= m.rol or (tur = 'l_rol' and m.rol < 2) then raise exception 'E_ROLE'; end if;
    if tur = 'l_at' then update oyun.guild_m q set g = null, rol = 0 where q.player = o; perform oyun.lnot(u.id, oyun.nm(o), 'at');
    else n := oyun.num(b, 'rol', 0, 2); update oyun.guild_m q set rol = n where q.player = o; if n = 2 then update oyun.guild_m q set rol = 1 where q.player = p; end if; perform oyun.lnot(u.id, oyun.nm(o), 'rol', jsonb_build_object('r', n)); end if;
  elsif tur = 'l_ayar' then
    if m.rol < 2 then raise exception 'E_ROLE'; end if; v := oyun.txt(b->>'name', 20); if length(v) < 3 then raise exception 'E_NAME'; end if;
    if exists(select 1 from oyun.guilds q where q.live and q.id <> u.id and lower(q.name) = lower(v)) then raise exception 'E_TAKEN'; end if;
    update oyun.guilds q set name = v, em = oyun.num(b, 'em', 0, 11), col = oyun.num(b, 'col', 0, 7), is_open = b->>'open' = '1' where q.id = u.id;
  elsif tur = 'l_koy' then
    v := b->>'item'; n := oyun.num(b, 'n', 1, 99); if v !~ '^m:' or not exists(select 1 from oyun.items q where q.id = v) then raise exception 'E_ITEM'; end if;
    if coalesce((select q.n from oyun.guild_s q where q.g = u.id and q.item = v), 0) + n > 999 then raise exception 'E_STOCK'; end if;
    insert into oyun.guild_s as q(g, item, n) values(u.id, v, n) on conflict on constraint guild_s_pkey do update set n = q.n + excluded.n;
    insert into oyun.ops(op, player, res) values(id, p, '{}'); perform oyun.lnot(u.id, me.name, 'koy', jsonb_build_object('i', v, 'n', n));
  elsif tur = 'l_al' then
    v := b->>'item'; n := oyun.num(b, 'n', 1, 20); if m.tkd is distinct from oyun.gun() then m.tk := 0; end if; if m.tk + n > 20 then raise exception 'E_TAKE'; end if;
    update oyun.guild_s q set n = q.n - n where q.g = u.id and q.item = v and q.n >= n; if not found then raise exception 'E_STOCK'; end if;
    update oyun.guild_m q set tk = m.tk + n, tkd = oyun.gun() where q.player = p; perform oyun.give(p, jsonb_build_object('id', v, 'n', n), 0, 'lonca', u.name);
    insert into oyun.ops(op, player, res) values(id, p, '{}'); perform oyun.lnot(u.id, me.name, 'al', jsonb_build_object('i', v, 'n', n));
  elsif tur = 'l_rakip' then
    perform oyun.esle(u.id); select q.foe into o from oyun.guild_w q where q.week = w and q.g = u.id;
    r := jsonb_build_object('list', (select coalesce(jsonb_agg(oyun.kim(q.player) || jsonb_build_object('f', q.f)), '[]') from (select e.player, t.f from oyun.guild_m e join oyun.fighters t on t.player = e.player where e.g = o order by random() limit 8) q));
  -- Savaş başlarken hak harcanır ve kaybedilmiş sayılır (10 puan), kazanılınca 30'a çıkar
  elsif tur = 'l_dov' then
    insert into oyun.guild_f(week, g, player) values(w, u.id, p) on conflict do nothing; select * into f from oyun.guild_f q where q.week = w and q.g = u.id and q.player = p for update;
    if f.last is distinct from id then
      n := case when f.d = oyun.gun() then f.dn else 0 end; if n >= 2 then raise exception 'E_TODAY'; end if;
      update oyun.guild_f q set pts = q.pts + 10, n = q.n + 1, d = oyun.gun(), dn = n + 1, last = id, won = false where q.week = w and q.g = u.id and q.player = p;
    end if;
  elsif tur = 'l_kaz' then
    update oyun.guild_f q set pts = q.pts + 20, won = true where q.g = u.id and q.player = p and q.last = id and not q.won and q.week >= w - 1; if found then perform oyun.lnot(u.id, me.name, 'kaz'); end if;
  else raise exception 'E_KIND'; end if;
  return oyun.birlik(p) || r;
exception when invalid_text_representation or not_null_violation or foreign_key_violation or unique_violation or numeric_value_out_of_range or datetime_field_overflow then raise exception 'E_NUM'; end $$;

revoke all on all functions in schema oyun from public;
revoke all on function public.oyun_birlik(uuid, text, text, jsonb) from public;
do $$ begin if exists(select 1 from pg_roles where rolname = 'authenticated') then revoke all on function public.oyun_birlik(uuid, text, text, jsonb) from authenticated; end if; end $$;
grant execute on function public.oyun_birlik(uuid, text, text, jsonb) to anon;
