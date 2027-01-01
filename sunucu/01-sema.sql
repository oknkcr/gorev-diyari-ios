-- Görev Diyarı online sunucusu (Supabase / PostgreSQL 15+). Baştan çalıştırılabilir: var olan veriyi silmez.
-- Bütün tablolar "oyun" şemasındadır ve dışarıya kapalıdır. Oyun yalnızca en alttaki dört işlevi çağırır:
--   oyun_yap(kimlik, anahtar, işlem no, tür, bilgi)  değiştiren her şey. Aynı işlem no iki kez gelirse ikinci kez yapılmaz.
--   oyun_bak(kimlik, anahtar, tür, bilgi)            okuma.
--   oyun_koy(kimlik, anahtar, veri)                  oyuncunun köyünü ve evini saklar.
--   oyun_dost(kimlik, anahtar, tür, bilgi)           arkadaş listesi ve görev onayı.
-- Oyuncunun parolası yoktur: telefon rastgele bir anahtar üretir, sunucu yalnızca özetini saklar.
-- Bilinçli hatalar "E_" ile başlar, telefon bunları görünce altını ve eşyayı geri verir.
create schema if not exists oyun;
revoke all on schema oyun from public;

create table if not exists oyun.items(id text primary key, r int not null, val int not null);
create table if not exists oyun.badwords(w text primary key, pre boolean not null default false);
create table if not exists oyun.players(
  id uuid primary key, key bytea not null, name text not null, lv int not null default 1,
  xp bigint not null default 0, pow int not null default 0, q int not null default 0, streak int not null default 0,
  look jsonb not null default '{}', banned boolean not null default false, muted_until timestamptz,
  created_at timestamptz not null default now(), seen_at timestamptz not null default now());
create index if not exists players_xp on oyun.players(xp desc);
create index if not exists players_pow on oyun.players(pow desc);
create index if not exists players_q on oyun.players(q desc);
create index if not exists players_streak on oyun.players(streak desc);
create table if not exists oyun.ops(op uuid primary key, player uuid not null references oyun.players on delete cascade, res jsonb not null, at timestamptz not null default now());
create index if not exists ops_at on oyun.ops(at);
create index if not exists ops_player on oyun.ops(player);
-- Oyuncuya gelen eşya ve altın. Telefon alınca satır silinir.
create table if not exists oyun.inbox(id bigint generated always as identity primary key, player uuid not null references oyun.players on delete cascade,
  item jsonb, gold int not null default 0, why text not null, who text, at timestamptz not null default now());
create index if not exists inbox_player on oyun.inbox(player);
-- Pazar alanı: her alanda 5 yer (0-4), dolunca yeni alan açılır.
create table if not exists oyun.stalls(player uuid primary key references oyun.players on delete cascade, area int not null, slot int not null check(slot between 0 and 4),
  name text not null, at timestamptz not null default now(), unique(area, slot));
create table if not exists oyun.goods(id bigint generated always as identity primary key, player uuid not null references oyun.stalls on delete cascade,
  item jsonb not null, price int not null, at timestamptz not null default now());
create index if not exists goods_player on oyun.goods(player);
create table if not exists oyun.auctions(id bigint generated always as identity primary key, seller uuid not null references oyun.players on delete cascade,
  item jsonb not null, min int not null, buy int, bid int, bidder uuid references oyun.players on delete set null, n int not null default 0,
  ends timestamptz not null, at timestamptz not null default now());
create index if not exists auctions_ends on oyun.auctions(ends);
create index if not exists auctions_seller on oyun.auctions(seller);
create index if not exists auctions_bidder on oyun.auctions(bidder);
create table if not exists oyun.trades(id bigint generated always as identity primary key, a uuid not null references oyun.players on delete cascade,
  b uuid not null references oyun.players on delete cascade, ai jsonb not null, ag int not null, bi jsonb, bg int not null default 0,
  note text not null default '', ends timestamptz not null, at timestamptz not null default now());
create index if not exists trades_a on oyun.trades(a);
create index if not exists trades_b on oyun.trades(b);
create index if not exists trades_ends on oyun.trades(ends);
create table if not exists oyun.msgs(id bigint generated always as identity primary key, ch int not null, player uuid not null references oyun.players on delete cascade,
  txt text not null, item jsonb, hidden boolean not null default false, at timestamptz not null default now());
create index if not exists msgs_ch on oyun.msgs(ch, id desc);
create index if not exists msgs_player on oyun.msgs(player, at desc);
create index if not exists msgs_at on oyun.msgs(at);
create table if not exists oyun.reports(id bigint generated always as identity primary key, by_player uuid not null references oyun.players on delete cascade,
  target uuid not null references oyun.players on delete cascade, msg bigint, txt text, why text not null, at timestamptz not null default now());
create unique index if not exists reports_once on oyun.reports(by_player, target, coalesce(msg, 0));
create index if not exists reports_target on oyun.reports(target);
create index if not exists reports_msg on oyun.reports(msg);
create table if not exists oyun.blocks(player uuid not null references oyun.players on delete cascade, other uuid not null references oyun.players on delete cascade, primary key(player, other));
create index if not exists blocks_other on oyun.blocks(other);
-- Oyuncunun köyü ve evi: telefonun gönderdiği düz veri, başkaları gezerken okunur.
create table if not exists oyun.villages(player uuid primary key references oyun.players on delete cascade, v jsonb not null, at timestamptz not null default now());
-- Arkadaşlık: a isteği gönderen, b alan. Satır silinmez, gone = bitti. Kod, birbirini bulmak içindir.
alter table oyun.players add column if not exists code text unique;
create table if not exists oyun.friends(a uuid not null references oyun.players on delete cascade, b uuid not null references oyun.players on delete cascade,
  ok boolean not null default false, gone boolean not null default false, at timestamptz not null default now(), primary key(a, b));
create index if not exists friends_b on oyun.friends(b);
-- Kahramanın savaş özeti: görünümü, kuşandıkları ve gücü. 03-savas.sql'deki oyun_savas yazar, arena ve pazar meydanı okur.
create table if not exists oyun.fighters(player uuid primary key references oyun.players on delete cascade, f jsonb not null, at timestamptz not null default now());
alter table oyun.fighters enable row level security;
-- Görev onayı: b boşsa bütün arkadaşlar cevaplayabilir. st: 0 bekliyor, 1 onaylandı, 2 onaylanmadı. Görevin adı cevaptan sonra boşaltılır.
create table if not exists oyun.asks(id uuid primary key, p uuid not null references oyun.players on delete cascade, b uuid references oyun.players on delete cascade,
  txt text not null, st int not null default 0, seen boolean not null default false, by_name text, at timestamptz not null default now());
create index if not exists asks_p on oyun.asks(p, at desc);
create index if not exists asks_b on oyun.asks(b);
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'oyun' loop execute format('alter table oyun.%I enable row level security', t); end loop; end $$;

insert into oyun.badwords(w, pre) values
 ('amk',false),('aq',false),('amq',false),('amcik',true),('amina',false),('aminako',true),('orospu',true),('oruspu',true),('orosbu',true),('pic',false),('picler',false),('siktir',true),('sikeyim',true),('sikerim',true),('sikey',true),('sikis',true),('sikim',false),('sik',false),
 ('yarrak',true),('yarak',true),('got',false),('gotveren',true),('ibne',true),('kahpe',true),('pezevenk',true),('gavat',true),('kaltak',true),('porno',true),('porn',true),
 ('fuck',true),('fuk',false),('shit',true),('bitch',true),('cunt',true),('nigg',true),('faggot',true),('whore',true),('slut',true),('rape',true),('dick',false),('pussy',true),('asshole',true),('nude',true),('nazi',true),('hitler',true)
on conflict do nothing;

-- Kullanıcı metni: kırpar, küfür, bağlantı ve telefon numarasını reddeder.
create or replace function oyun.txt(t text, mx int) returns text language plpgsql stable set search_path = '' as $$
declare s text := left(btrim(regexp_replace(coalesce(t, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), mx); k text; wd text; begin
  k := translate(lower(translate(s, 'İIÇĞÖŞÜ', 'iicgosu')), 'ıçğöşü013457@$', 'icgosuoieastas');
  if s ~* '(https?:|www\.|[a-z0-9]\.(com|net|org|io|gg|me|co|tr|app|xyz)\y)' or regexp_replace(s, '[^0-9]', '', 'g') ~ '^\d{9,}$' or s ~ '(\d[ ().-]*){10,}' then raise exception 'E_LINK'; end if;
  foreach wd in array regexp_split_to_array(k, '[^a-z]+') loop
    if wd <> '' and exists(select 1 from oyun.badwords b, (values(wd), (regexp_replace(wd, '(.)\1+', '\1', 'g'))) v(z) where b.w = v.z or (b.pre and starts_with(v.z, b.w))) then raise exception 'E_WORD'; end if;
  end loop; return s; end $$;

-- Eşyanın oyunda gerçekten olabilecek bir eşya olduğunu denetler ve yalnızca bilinen alanları saklar: {id, u: artı, a: [[özellik, değer]]}
-- Malzeme (m:...) ve ev eşyası (f:...) adetlidir: {id, n}
create or replace function oyun.item(i jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare t oyun.items; u int; a jsonb; x jsonb; seen text[] := '{}'; lo int; hi int; begin
  select * into t from oyun.items where id = i->>'id'; if not found then raise exception 'E_ITEM'; end if;
  if t.id like '_:%' then u := (i->>'n')::int; if u is null or u not between 1 and 999 then raise exception 'E_ITEM'; end if; return jsonb_build_object('id', t.id, 'n', u); end if;
  u := coalesce((i->>'u')::int, 0); a := coalesce(i->'a', '[]');
  if u not between 0 and 7 or jsonb_typeof(a) <> 'array' or jsonb_array_length(a) <> (array[0,1,1,2,2])[t.r + 1] then raise exception 'E_ITEM'; end if;
  for x in select * from jsonb_array_elements(a) loop
    select l, h into lo, hi from (values('str',1,3),('int',1,3),('end',1,3),('agi',1,3),('crit',1,3),('dmg',2,4),('hp',2,5),('ls',1,2),('g',3,8),('x',3,8)) v(k,l,h) where k = x->>0;
    if not found or (x->>1)::int not between lo and hi or x->>0 = any(seen) then raise exception 'E_ITEM'; end if; seen := seen || (x->>0);
  end loop;
  return jsonb_build_object('id', t.id, 'u', u, 'a', a);
exception when invalid_text_representation or numeric_value_out_of_range then raise exception 'E_ITEM'; end $$;

create or replace function oyun.items_of(l jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare o jsonb := '[]'; x jsonb; begin
  if l is null or jsonb_typeof(l) <> 'array' then return o; end if;
  if jsonb_array_length(l) > 3 then raise exception 'E_MANY'; end if;
  for x in select * from jsonb_array_elements(l) loop
    if o @> jsonb_build_array(jsonb_build_object('id', x->>'id')) then raise exception 'E_ITEM'; end if;
    o := o || jsonb_build_array(oyun.item(x)); end loop;
  return o; end $$;

create or replace function oyun.num(j jsonb, k text, lo int, hi int) returns int language plpgsql immutable set search_path = '' as $$
declare v numeric; begin v := (j->>k)::numeric; if v is null or v <> trunc(v) or v < lo or v > hi then raise exception 'E_NUM'; end if; return v::int;
exception when invalid_text_representation then raise exception 'E_NUM'; end $$;

-- Eşyanın en yüksek fiyatı değerinin 25 katıdır: hile altınının taşınmasını zorlaştırır.
create or replace function oyun.price(i jsonb, p int) returns int language plpgsql stable set search_path = '' as $$
begin if p > (select ceil(val * coalesce((i->>'n')::int, 1 + (i->>'u')::int * .2) * 25) from oyun.items where id = i->>'id') then raise exception 'E_PRICE'; end if; return p; end $$;

create or replace function oyun.give(p uuid, i jsonb, g int, y text, w text) returns void language sql set search_path = '' as $$
  insert into oyun.inbox(player, item, gold, why, who) select p, i, coalesce(g, 0), y, w where i is not null or coalesce(g, 0) > 0 $$;
create or replace function oyun.give_all(p uuid, l jsonb, g int, y text, w text) returns void language sql set search_path = '' as $$
  insert into oyun.inbox(player, item, why, who) select p, x, y, w from jsonb_array_elements(coalesce(l, '[]')) x;
  select oyun.give(p, null, g, y, w) $$;
create or replace function oyun.nm(p uuid) returns text language sql stable set search_path = '' as $$ select name from oyun.players where id = p $$;

create or replace function oyun.stall_shut(p uuid) returns void language sql set search_path = '' as $$
  insert into oyun.inbox(player, item, why) select player, item, 'back' from oyun.goods where player = p;
  delete from oyun.stalls where player = p $$;

create or replace function oyun.auc_sell(x oyun.auctions) returns void language plpgsql set search_path = '' as $$
begin
  if x.bidder is null then perform oyun.give(x.seller, x.item, 0, 'back', null);
  else perform oyun.give(x.bidder, x.item, 0, 'won', oyun.nm(x.seller)); perform oyun.give(x.seller, null, x.bid - ceil(x.bid * .05)::int, 'sold', oyun.nm(x.bidder)); end if;
  delete from oyun.auctions where id = x.id; end $$;

create or replace function oyun.trade_undo(t oyun.trades) returns void language plpgsql set search_path = '' as $$
begin perform oyun.give_all(t.a, t.ai, t.ag, 'back', oyun.nm(t.b)); perform oyun.give_all(t.b, t.bi, t.bg, 'back', oyun.nm(t.a)); delete from oyun.trades where id = t.id; end $$;

-- Süresi dolanları kapatır. Ayrı bir zamanlayıcı yoktur, her istekte en çok bir oyuncu adına çalışır.
create or replace function oyun.sweep() returns void language plpgsql set search_path = '' as $$
declare x oyun.auctions; t oyun.trades; p uuid; begin
  if not pg_try_advisory_xact_lock(7701) then return; end if;
  for x in select * from oyun.auctions where ends <= now() order by ends limit 50 for update skip locked loop perform oyun.auc_sell(x); end loop;
  for t in select * from oyun.trades where ends <= now() limit 50 for update skip locked loop perform oyun.trade_undo(t); end loop;
  for p in select s.player from oyun.stalls s join oyun.players o on o.id = s.player where o.seen_at < now() - interval '3 days' limit 20 for update of s skip locked loop perform oyun.stall_shut(p); end loop;
  if random() < .02 then delete from oyun.msgs where at < now() - interval '7 days'; delete from oyun.ops where at < now() - interval '30 days'; end if; end $$;

create or replace function oyun.auth(p uuid, k text) returns oyun.players language plpgsql set search_path = '' as $$
declare me oyun.players; begin
  select * into me from oyun.players where id = p; if not found then raise exception 'E_NEW'; end if;
  if me.key <> sha256(convert_to(k, 'UTF8')) then raise exception 'E_KEY'; end if;
  if me.banned then raise exception 'E_BAN'; end if; return me; end $$;

create or replace function oyun.blocked(a uuid, b uuid) returns boolean language sql stable set search_path = '' as $$
  select exists(select 1 from oyun.blocks where (player = a and other = b) or (player = b and other = a)) $$;

create or replace function public.oyun_yap(p uuid, k text, op uuid, tur text, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare me oyun.players; r jsonb := '{"ok":1}'; it jsonb; n int; g oyun.goods; x oyun.auctions; t oyun.trades; o uuid; v text; m oyun.msgs; begin
  if tur = 'join' then
    if length(coalesce(k, '')) < 32 then raise exception 'E_KEY'; end if;
    v := oyun.txt(b->>'name', 20); if v = '' then raise exception 'E_NAME'; end if;
    insert into oyun.players(id, key, name) values(p, sha256(convert_to(k, 'UTF8')), v) on conflict do nothing;
    perform oyun.auth(p, k); return r;
  end if;
  me := oyun.auth(p, k);
  perform 1 from oyun.players where id = p for no key update; -- aynı oyuncunun istekleri sıraya girer
  select res into r from oyun.ops where ops.op = oyun_yap.op and player = p; if found then return r; end if; r := '{"ok":1}';
  perform oyun.sweep();
  if tur = 'me' then
    -- Kötü ad bütün güncellemeyi durdurmasın, eskisi kalsın.
    begin v := oyun.txt(b->>'name', 20); exception when raise_exception then v := ''; end;
    update oyun.players set name = coalesce(nullif(v, ''), name), lv = oyun.num(b, 'lv', 1, 999), xp = oyun.num(b, 'xp', 0, 100000000), pow = oyun.num(b, 'pow', 0, 100000),
      q = oyun.num(b, 'q', 0, 1000000), streak = oyun.num(b, 'streak', 0, 20000), seen_at = now(),
      look = (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(coalesce(b->'look', '{}')) e where e.key in ('skin','shirt','pants','hair') and e.value #>> '{}' ~ '^#[0-9a-f]{6}$') where id = p;
  elsif tur = 'got' then
    delete from oyun.inbox where player = p and id in (select z::bigint from jsonb_array_elements_text(b->'ids') z);
  elsif tur = 'open' then
    v := oyun.txt(b->>'name', 24); if v = '' then raise exception 'E_NAME'; end if;
    update oyun.stalls set name = v where player = p;
    if not found then
      perform pg_advisory_xact_lock(7702);
      insert into oyun.stalls(player, area, slot, name)
        select p, a, s, v from generate_series(1, (select coalesce(max(area), 0) + 1 from oyun.stalls)) a, generate_series(0, 4) s
        where not exists(select 1 from oyun.stalls z where z.area = a and z.slot = s) order by a, s limit 1;
    end if;
    select jsonb_build_object('ok', 1, 'area', area) into r from oyun.stalls where player = p;
  elsif tur = 'shut' then perform 1 from oyun.stalls where player = p for update; perform oyun.stall_shut(p);
  elsif tur = 'put' then
    it := oyun.item(b->'item'); n := oyun.price(it, oyun.num(b, 'price', 1, 10000000));
    perform 1 from oyun.stalls where player = p for update; if not found then raise exception 'E_STALL'; end if;
    if (select count(*) from oyun.goods where player = p) >= 6 then raise exception 'E_MANY'; end if;
    insert into oyun.goods(player, item, price) values(p, it, n);
  elsif tur = 'take' then
    delete from oyun.goods where id = (b->>'id')::bigint and player = p returning * into g; if not found then raise exception 'E_GONE'; end if;
    perform oyun.give(p, g.item, 0, 'back', null);
  elsif tur = 'buy' then
    delete from oyun.goods where id = (b->>'id')::bigint and price = oyun.num(b, 'gold', 1, 10000000) and player <> p returning * into g; if not found then raise exception 'E_GONE'; end if;
    perform oyun.give(p, g.item, 0, 'buy', oyun.nm(g.player)); perform oyun.give(g.player, null, g.price, 'sold', me.name);
  elsif tur = 'auc' then
    it := oyun.item(b->'item'); n := oyun.price(it, oyun.num(b, 'min', 1, 10000000));
    if (b->>'buy') is not null and oyun.price(it, oyun.num(b, 'buy', 1, 10000000)) <= n then raise exception 'E_NUM'; end if;
    if coalesce((b->>'h')::int, 0) not in (12, 24, 48) then raise exception 'E_NUM'; end if;
    if (select count(*) from oyun.auctions where seller = p) >= 10 then raise exception 'E_MANY'; end if;
    insert into oyun.auctions(seller, item, min, buy, ends) values(p, it, n, (b->>'buy')::int, now() + make_interval(hours => (b->>'h')::int));
  elsif tur = 'bid' then
    n := oyun.num(b, 'gold', 1, 10000000);
    select * into x from oyun.auctions where id = (b->>'id')::bigint and ends > now() for update; if not found then raise exception 'E_GONE'; end if;
    if x.seller = p then raise exception 'E_OWN'; end if;
    if n < least(coalesce(ceil(x.bid * 1.05)::int, x.min), coalesce(x.buy, 2147483647)) or n > coalesce(x.buy, 2147483647) then raise exception 'E_BID'; end if;
    if x.bidder is not null then perform oyun.give(x.bidder, null, x.bid, case when x.bidder = p then 'raise' else 'out' end, me.name); end if;
    update oyun.auctions set bid = n, bidder = p, n = auctions.n + 1, ends = greatest(ends, now() + interval '2 minutes') where id = x.id returning * into x;
    if x.buy is not null and n >= x.buy then perform oyun.auc_sell(x); r := '{"ok":1,"won":1}'; end if;
  elsif tur = 'aucx' then
    delete from oyun.auctions where id = (b->>'id')::bigint and seller = p and bidder is null returning * into x; if not found then raise exception 'E_GONE'; end if;
    perform oyun.give(p, x.item, 0, 'back', null);
  elsif tur = 'trade' then
    o := (b->>'to')::uuid; it := oyun.items_of(b->'items'); n := oyun.num(b, 'gold', 0, 1000000);
    if o = p then raise exception 'E_OWN'; end if; if jsonb_array_length(it) = 0 and n = 0 then raise exception 'E_EMPTY'; end if;
    if oyun.blocked(p, o) or not exists(select 1 from oyun.players where id = o and not banned) then raise exception 'E_GONE'; end if;
    if (select count(*) from oyun.trades where a = p) >= 5 then raise exception 'E_MANY'; end if;
    insert into oyun.trades(a, b, ai, ag, note, ends) values(p, o, it, n, oyun.txt(b->>'note', 80), now() + interval '48 hours');
  elsif tur = 'tans' then
    it := oyun.items_of(b->'items'); n := oyun.num(b, 'gold', 0, 1000000); if jsonb_array_length(it) = 0 and n = 0 then raise exception 'E_EMPTY'; end if;
    update oyun.trades set bi = it, bg = n, ends = now() + interval '48 hours' where id = (b->>'id')::bigint and trades.b = p and bi is null and ends > now(); if not found then raise exception 'E_GONE'; end if;
  elsif tur = 'tok' then
    delete from oyun.trades where id = (b->>'id')::bigint and a = p and bi is not null returning * into t; if not found then raise exception 'E_GONE'; end if;
    perform oyun.give_all(t.a, t.bi, t.bg, 'trade', oyun.nm(t.b)); perform oyun.give_all(t.b, t.ai, t.ag, 'trade', me.name);
  elsif tur = 'tno' then
    select * into t from oyun.trades where id = (b->>'id')::bigint and p in (a, trades.b) for update; if not found then raise exception 'E_GONE'; end if;
    perform oyun.trade_undo(t);
  elsif tur = 'say' then
    if me.muted_until > now() then raise exception 'E_MUTE'; end if;
    v := oyun.txt(b->>'txt', 160); it := case when jsonb_typeof(b->'item') = 'object' then oyun.item(b->'item') end; if v = '' and it is null then raise exception 'E_EMPTY'; end if;
    if exists(select 1 from oyun.msgs where player = p and at > now() - interval '2 seconds') or (select count(*) from oyun.msgs where player = p and at > now() - interval '1 minute') >= 12 then raise exception 'E_SLOW'; end if;
    n := case when b->>'ch' = 'area' then (select area from oyun.stalls where player = p) else 0 end; if n is null then raise exception 'E_STALL'; end if;
    insert into oyun.msgs(ch, player, txt, item) values(n, p, v, it);
  elsif tur = 'report' then
    v := left(coalesce(b->>'why', ''), 40);
    if (b->>'msg') is not null then select * into m from oyun.msgs where id = (b->>'msg')::bigint; if not found then raise exception 'E_GONE'; end if; o := m.player; else o := (b->>'who')::uuid; end if;
    if o = p then raise exception 'E_OWN'; end if;
    insert into oyun.reports(by_player, target, msg, txt, why) values(p, o, m.id, coalesce(m.txt, oyun.nm(o)), v) on conflict do nothing;
    -- 3 ayrı oyuncu şikâyet edince mesaj gizlenir. Bir günde 3 mesajı gizlenen oyuncu 24 saat yazamaz.
    if m.id is not null and not m.hidden and (select count(*) from oyun.reports where msg = m.id) >= 3 then
      update oyun.msgs set hidden = true where id = m.id;
      if (select count(*) from oyun.msgs where player = o and hidden and at > now() - interval '1 day') >= 3 then update oyun.players set muted_until = now() + interval '1 day' where id = o; end if;
    end if;
  elsif tur = 'block' then insert into oyun.blocks values(p, (b->>'who')::uuid) on conflict do nothing;
  elsif tur = 'unblock' then delete from oyun.blocks where player = p and other = (b->>'who')::uuid;
  elsif tur = 'delete' then
    for x in select * from oyun.auctions where seller = p for update loop perform oyun.give(x.bidder, null, x.bid, 'back', me.name) where x.bidder is not null; end loop;
    update oyun.auctions set bid = null, bidder = null where bidder = p;
    for t in select * from oyun.trades where p in (a, trades.b) for update loop perform oyun.trade_undo(t); end loop;
    delete from oyun.players where id = p; return r;
  else raise exception 'E_KIND'; end if;
  insert into oyun.ops(op, player, res) values(oyun_yap.op, p, r); return r;
exception when invalid_text_representation or not_null_violation or foreign_key_violation or numeric_value_out_of_range then raise exception 'E_NUM'; end $$;

create or replace function oyun.friend(p uuid, o uuid) returns boolean language sql stable set search_path = '' as $$
  select exists(select 1 from oyun.friends where ok and not gone and ((a = p and b = o) or (a = o and b = p))) and not oyun.blocked(p, o) $$;
create or replace function oyun.waiting(who uuid) returns setof oyun.asks language sql stable set search_path = '' as $$
  select x.* from oyun.asks x where x.st = 0 and x.at > now() - interval '48 hours' and x.p <> who and (x.b = who or x.b is null)
    and x.p in (select case when f.a = who then f.b else f.a end from oyun.friends f where f.ok and not f.gone and who in (f.a, f.b)) and oyun.friend(who, x.p) $$;

-- Arkadaş listesi ve görev onayı. Bütün istekler yeniden gönderilebilir: ikinci kez bir şey değiştirmez.
create or replace function public.oyun_dost(p uuid, k text, tur text, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare me oyun.players; r jsonb := '{"ok":1}'; o uuid; v text; n int; x oyun.asks; begin
  me := oyun.auth(p, k); perform 1 from oyun.players where id = p for no key update;
  if tur = 'liste' then
    if me.code is null then
      for n in 1..5 loop
        select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') into v from generate_series(1, 7);
        begin update oyun.players set code = v where id = p; exit; exception when unique_violation then v := null; end;
      end loop; me.code := v;
    end if;
    update oyun.asks set txt = '' where asks.p = me.id and txt <> '' and at < now() - interval '48 hours';
    return jsonb_build_object('code', me.code, 'now', floor(extract(epoch from now()) * 1000),
      'list', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'name', z.name, 'lv', z.lv, 'streak', z.streak, 'on', z.seen_at > now() - interval '12 minutes') order by z.seen_at desc), '[]')
        from oyun.friends f join oyun.players z on z.id = case when f.a = me.id then f.b else f.a end where f.ok and not f.gone and me.id in (f.a, f.b) and not z.banned and not oyun.blocked(me.id, z.id)),
      'in', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'name', z.name, 'lv', z.lv) order by f.at), '[]') from oyun.friends f join oyun.players z on z.id = f.a where f.b = me.id and not f.ok and not f.gone and not z.banned and not oyun.blocked(me.id, z.id)),
      'out', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'name', z.name, 'lv', z.lv) order by f.at), '[]') from oyun.friends f join oyun.players z on z.id = f.b where f.a = me.id and not f.ok and not f.gone and not oyun.blocked(me.id, z.id)),
      'asks', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'p', w.p, 'who', oyun.nm(w.p), 'txt', w.txt, 'at', w.at) order by w.at), '[]') from oyun.waiting(me.id) w));
  elsif tur = 'ekle' then
    if (b->>'code') is not null then select id into o from oyun.players where code = upper(regexp_replace(b->>'code', '[^A-Za-z0-9]', '', 'g')) and not banned;
    else select id into o from oyun.players where id = (b->>'who')::uuid and not banned; end if;
    if o is null or oyun.blocked(p, o) then raise exception 'E_GONE'; end if; if o = p then raise exception 'E_OWN'; end if;
    if oyun.friend(p, o) then return r; end if;
    if (select count(*) from oyun.friends f where not f.gone and (f.a = p or (f.b = p and f.ok))) >= 50 then raise exception 'E_MANY'; end if;
    update oyun.friends f set ok = true, at = now() where f.a = o and f.b = p and not f.gone; if found then return '{"ok":1,"dost":1}'; end if;
    insert into oyun.friends as f(a, b) values(p, o) on conflict on constraint friends_pkey do update set gone = false, ok = false, at = now() where f.gone;
  elsif tur = 'kabul' then update oyun.friends f set ok = true, at = now() where f.a = (b->>'who')::uuid and f.b = p and not f.gone; if not found then raise exception 'E_GONE'; end if;
  elsif tur = 'sil' then o := (b->>'who')::uuid; update oyun.friends f set gone = true, ok = false where (f.a = p and f.b = o) or (f.a = o and f.b = p);
  elsif tur = 'sor' then
    if exists(select 1 from oyun.asks where id = (b->>'id')::uuid and asks.p = me.id) then return r; end if;
    v := oyun.txt(b->>'txt', 80); if v = '' then raise exception 'E_EMPTY'; end if; o := (b->>'who')::uuid;
    if o is not null and not oyun.friend(p, o) or o is null and not exists(select 1 from oyun.friends f where f.ok and not f.gone and p in (f.a, f.b)) then raise exception 'E_FRIEND'; end if;
    if (select count(*) from oyun.asks where asks.p = me.id and at > now() - interval '20 hours') >= 8 then raise exception 'E_ASKS'; end if;
    insert into oyun.asks(id, p, b, txt) values((b->>'id')::uuid, me.id, o, v);
  elsif tur = 'cevap' then
    select * into x from oyun.asks where id = (b->>'id')::uuid for update; if x.id is null then raise exception 'E_GONE'; end if;
    if x.st > 0 or not exists(select 1 from oyun.waiting(p) w where w.id = x.id) then raise exception 'E_GONE'; end if;
    update oyun.asks set st = case when b->>'ok' = '1' then 1 else 2 end, by_name = me.name, txt = '' where id = x.id;
  elsif tur = 'gordu' then update oyun.asks set seen = true where asks.p = me.id and st > 0 and id in (select z::uuid from jsonb_array_elements_text(b->'ids') z);
  else raise exception 'E_KIND'; end if;
  return r;
exception when invalid_text_representation or not_null_violation or foreign_key_violation or unique_violation then raise exception 'E_NUM'; end $$;

-- Köyünü gönderir. Başkalarına yazı taşımasın diye yalnızca sayı ve kısa kimlikler kabul edilir.
create or replace function public.oyun_koy(p uuid, k text, v jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s text := v::text; begin
  perform oyun.auth(p, k);
  if v is null or jsonb_typeof(v) <> 'object' or octet_length(s) > 16000 or s ~ '[^][A-Za-z0-9_#:.,{}" -]' or s ~ '"[^"]{25,}"' then raise exception 'E_NUM'; end if;
  insert into oyun.villages as z(player, v) values(p, v) on conflict (player) do update set v = excluded.v, at = now() where z.at < now() - interval '20 seconds';
  return '{"ok":1}'; end $$;

create or replace function public.oyun_bak(p uuid, k text, tur text, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare me oyun.players; r jsonb; n int; v text; begin
  me := oyun.auth(p, k); perform oyun.sweep();
  if tur = 'sync' then
    if me.seen_at < now() - interval '10 minutes' then update oyun.players set seen_at = now() where id = p; end if;
    r := jsonb_build_object(
      'inbox', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'item', item, 'gold', gold, 'why', why, 'who', who) order by id), '[]') from (select * from oyun.inbox where player = p order by id limit 50) z),
      'trades', (select count(*) from oyun.trades where (b = p and bi is null) or (a = p and bi is not null)),
      'area', (select area from oyun.stalls where player = p),
      'last', (select coalesce(max(id), 0) from oyun.msgs where ch = 0 and not hidden and player <> p),
      'dost', (select count(*) from oyun.friends f where f.b = p and not f.ok and not f.gone and not oyun.blocked(p, f.a)), 'sor', (select count(*) from oyun.waiting(p)),
      'onay', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'st', x.st, 'by', x.by_name)), '[]') from oyun.asks x where x.p = me.id and x.st > 0 and not x.seen));
  elsif tur = 'area' then
    n := coalesce((b->>'n')::int, (select area from oyun.stalls where player = p), (select min(area) from oyun.stalls), 1);
    r := jsonb_build_object('n', n, 'areas', (select coalesce(jsonb_agg(jsonb_build_array(area, c) order by area), '[]') from (select area, count(*) c from oyun.stalls group by area) z),
      'stalls', (select coalesce(jsonb_agg(jsonb_build_object('p', s.player, 'slot', s.slot, 'name', s.name, 'who', o.name, 'lv', o.lv, 'look', o.look, 'on', o.seen_at > now() - interval '12 minutes', 'f', (select x.f from oyun.fighters x where x.player = o.id),
        'goods', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'item', g.item, 'price', g.price) order by g.id), '[]') from oyun.goods g where g.player = s.player)) order by s.slot), '[]')
        from oyun.stalls s join oyun.players o on o.id = s.player where s.area = n),
      -- Meydanda gezenler: son bir haftada oynamış, bu alanda tezgâhı olmayan oyuncular. En son giren önde.
      'gez', (select coalesce(jsonb_agg(z), '[]') from (select o.id as p, o.name as who, o.lv, o.look, o.seen_at > now() - interval '12 minutes' as "on", x.f from oyun.players o join oyun.fighters x on x.player = o.id
        where o.id <> me.id and not o.banned and o.seen_at > now() - interval '7 days' and not oyun.blocked(me.id, o.id) and not exists(select 1 from oyun.stalls y where y.player = o.id and y.area = n) order by o.seen_at desc limit 5) z));
  elsif tur = 'aucs' then
    v := coalesce(b->>'f', 'all');
    select coalesce(jsonb_agg(z), '[]') into r from (select x.id, x.item, x.min, x.buy, x.bid, x.n, x.ends, x.seller, s.name as who, x.bidder = p as top from oyun.auctions x join oyun.players s on s.id = x.seller
      where x.ends > now() and case v when 'mine' then x.seller = p when 'bids' then x.bidder = p else true end order by x.ends limit 80) z;
    r := jsonb_build_object('list', r);
  elsif tur = 'trades' then
    select jsonb_build_object('list', coalesce(jsonb_agg(z), '[]')) into r from (select t.id, t.a, t.b, oyun.nm(t.a) as an, oyun.nm(t.b) as bn, t.ai, t.ag, t.bi, t.bg, t.note, t.ends from oyun.trades t where p in (t.a, t.b) order by t.id desc limit 40) z;
  elsif tur = 'rank' then
    v := b->>'by'; if v is null or v not in ('xp', 'pow', 'q', 'streak') then raise exception 'E_KIND'; end if;
    execute format('select jsonb_build_object(''list'', (select coalesce(jsonb_agg(z), ''[]'') from (select id, name, lv, %1$I as v from oyun.players where not banned and %1$I > 0 order by %1$I desc, created_at limit 50) z), ''me'', (select count(*) + 1 from oyun.players where not banned and %1$I > (select %1$I from oyun.players where id = $1)), ''v'', (select %1$I from oyun.players where id = $1))', v) into r using p;
  elsif tur = 'chat' then
    n := case when b->>'ch' = 'area' then coalesce((select area from oyun.stalls where player = p), -1) else 0 end;
    select jsonb_build_object('list', coalesce(jsonb_agg(z order by z.id), '[]')) into r from (select m.id, m.player as p, o.name as who, o.lv, m.txt, m.item, m.at from oyun.msgs m join oyun.players o on o.id = m.player
      where m.ch = n and m.id > coalesce((b->>'after')::bigint, 0) and not m.hidden and not o.banned and not exists(select 1 from oyun.blocks y where y.player = p and y.other = m.player) order by m.id desc limit 50) z;
  elsif tur = 'who' then
    select jsonb_build_object('id', o.id, 'name', o.name, 'lv', o.lv, 'pow', o.pow, 'q', o.q, 'streak', o.streak, 'area', (select area from oyun.stalls where player = o.id), 'koy', exists(select 1 from oyun.villages where player = o.id),
      'ark', (select case when f.ok then 3 when f.a = me.id then 1 else 2 end from oyun.friends f where not f.gone and me.id in (f.a, f.b) and o.id in (f.a, f.b) order by f.ok desc limit 1),
      'blk', exists(select 1 from oyun.blocks y where y.player = p and y.other = o.id)) into r from oyun.players o where o.id = (b->>'who')::uuid; if r is null then raise exception 'E_GONE'; end if;
  elsif tur = 'koyler' then
    select jsonb_build_object('list', coalesce(jsonb_agg(z), '[]')) into r from (select o.id, o.name, o.lv, o.seen_at > now() - interval '12 minutes' as "on", oyun.friend(me.id, o.id) as ark from oyun.villages y join oyun.players o on o.id = y.player
      where not o.banned and not oyun.blocked(p, o.id) order by o.id = p desc, oyun.friend(me.id, o.id) desc, o.seen_at desc limit 60) z;
  elsif tur = 'koy' then
    select jsonb_build_object('id', o.id, 'name', o.name, 'lv', o.lv, 'v', y.v) into r from oyun.villages y join oyun.players o on o.id = y.player
      where o.id = (b->>'who')::uuid and not o.banned and not oyun.blocked(p, o.id); if r is null then raise exception 'E_GONE'; end if;
  elsif tur = 'blocks' then
    select jsonb_build_object('list', coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name)), '[]')) into r from oyun.blocks y join oyun.players o on o.id = y.other where y.player = p;
  else raise exception 'E_KIND'; end if;
  return r || jsonb_build_object('now', floor(extract(epoch from now()) * 1000));
exception when invalid_text_representation or numeric_value_out_of_range then raise exception 'E_NUM'; end $$;

revoke all on all functions in schema oyun from public;
revoke all on function public.oyun_yap(uuid, text, uuid, text, jsonb), public.oyun_bak(uuid, text, text, jsonb), public.oyun_koy(uuid, text, jsonb), public.oyun_dost(uuid, text, text, jsonb) from public;
do $$ begin if exists(select 1 from pg_roles where rolname = 'authenticated') then revoke all on function public.oyun_yap(uuid, text, uuid, text, jsonb), public.oyun_bak(uuid, text, text, jsonb), public.oyun_koy(uuid, text, jsonb), public.oyun_dost(uuid, text, text, jsonb) from authenticated; end if; end $$;
grant execute on function public.oyun_yap(uuid, text, uuid, text, jsonb), public.oyun_bak(uuid, text, text, jsonb), public.oyun_koy(uuid, text, jsonb), public.oyun_dost(uuid, text, text, jsonb) to anon;
