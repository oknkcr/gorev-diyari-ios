-- Oyuncu hesabı: kullanıcı adı, e-posta ve şifre. 01-sema.sql'den sonra çalıştırılır, baştan çalıştırılabilir, veri silmez.
--   oyun_hesap(tür, bilgi)   ac: hesap aç, gir: giriş, yaz: kaydı sakla, sifre: koddan sonra yeni şifre, guncelle: e-posta ya da şifre, tasi: hesabı bu telefondaki kahramana bağla
--   oyun_kod(ad ya da e-posta, ip)   sıfırlama kodu üretir. Yalnızca sunucunun posta işlevi çağırabilir (sunucu/posta/index.ts), telefon çağıramaz.
-- Şifre bcrypt ile, anahtar ve kod özetiyle saklanır; hiçbiri geri okunamaz.
-- Hesap bir oyuncu kimliğine (pid) bağlıdır. Her girişte telefon yeni bir anahtar üretir, eski telefondaki anahtar geçersiz kalır.
-- Yanlış denemeler sayılmalıdır. Bu yüzden sayaç artıran hatalar "raise" ile değil {"e": "E_..."} cevabıyla döner, yoksa sayaç geri alınırdı.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists oyun.accounts(pid uuid primary key, key bytea not null, uname text not null, email text not null, pass text not null,
  fail int not null default 0, fail_at timestamptz, code bytea, code_at timestamptz, code_try int not null default 0, code_n int not null default 0, code_day date,
  v text, ver int not null default 0, dev text, xp bigint not null default 0, name text, saved_at timestamptz, created_at timestamptz not null default now());
create unique index if not exists accounts_uname on oyun.accounts(uname);
create unique index if not exists accounts_email on oyun.accounts(email);
-- Bir internet adresinden günde kaç deneme yapıldı. Adresin kendisi değil özeti durur.
create table if not exists oyun.tries(ip text not null, kind text not null, day date not null, n int not null default 0, primary key(ip, kind));
alter table oyun.accounts enable row level security;
alter table oyun.tries enable row level security;

create or replace function oyun.try_ok(ip text, k text, mx int) returns boolean language plpgsql set search_path = '' as $$
declare c int; begin
  if coalesce(ip, '') = '' then return true; end if;
  insert into oyun.tries as t(ip, kind, day, n) values(encode(sha256(convert_to('gd:' || ip, 'UTF8')), 'hex'), k, current_date, 1)
    on conflict on constraint tries_pkey do update set n = case when t.day = current_date then t.n + 1 else 1 end, day = current_date returning t.n into c;
  return c <= mx; end $$;

create or replace function oyun.req_ip() returns text language plpgsql stable set search_path = '' as $$
declare h json; begin
  h := nullif(current_setting('request.headers', true), '')::json;
  return coalesce(h->>'cf-connecting-ip', btrim(split_part(h->>'x-forwarded-for', ',', 1)));
exception when others then return null; end $$;

create or replace function oyun.chk_pass(s text) returns text language plpgsql immutable set search_path = '' as $$
begin if length(coalesce(s, '')) < 8 or octet_length(s) > 72 then raise exception 'E_PASS'; end if; return s; end $$;
create or replace function oyun.chk_mail(m text) returns text language plpgsql immutable set search_path = '' as $$
begin m := lower(btrim(coalesce(m, ''))); if length(m) > 120 or m !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$' then raise exception 'E_MAIL'; end if; return m; end $$;
create or replace function oyun.chk_key(k text) returns bytea language plpgsql immutable set search_path = '' as $$
begin if length(coalesce(k, '')) not between 32 and 200 then raise exception 'E_KEY'; end if; return sha256(convert_to(k, 'UTF8')); end $$;

-- Kayıt gönderildiyse hesaba yazar, yeni sürüm numarasını döner. Boş gelen kayıt eskisini ezmez.
create or replace function oyun.acc_save(p uuid, b jsonb) returns int language plpgsql set search_path = '' as $$
declare r int; t text := b->>'v'; begin
  if octet_length(t) > 1500000 then raise exception 'E_BIG'; end if;
  if t is not null and (left(t, 1) <> '{' or right(t, 1) <> '}') then raise exception 'E_NUM'; end if;
  update oyun.accounts set v = t, ver = ver + 1, dev = left(b->>'dev', 60), xp = greatest(0, (b->>'xp')::numeric)::bigint, name = left(b->>'name', 20), saved_at = now() where pid = p and t is not null;
  select ver into r from oyun.accounts where pid = p; return r; end $$;

-- Doğrulanmış hesaba girer: yeni anahtarı yazar, kaydı verir.
create or replace function oyun.acc_in(p uuid, k text) returns jsonb language plpgsql set search_path = '' as $$
declare h bytea := oyun.chk_key(k); r jsonb; begin
  update oyun.players set key = h where id = p;
  update oyun.accounts set key = h, fail = 0, fail_at = null, code = null, code_try = 0 where pid = p
    returning jsonb_build_object('ok', 1, 'pid', pid, 'u', uname, 'm', email, 'ver', ver, 'v', v, 'xp', xp, 'name', name, 'at', floor(extract(epoch from saved_at) * 1000)) into r;
  return r; end $$;

create or replace function public.oyun_hesap(tur text, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a oyun.accounts; p uuid; h bytea; u text := lower(btrim(coalesce(b->>'u', ''))); m text; n int; begin
  if tur = 'ac' then
    p := (b->>'id')::uuid; h := oyun.chk_key(b->>'key'); m := oyun.chk_mail(b->>'m'); perform oyun.chk_pass(b->>'s');
    if p is null then raise exception 'E_NUM'; end if;
    if u !~ '^[a-z0-9_.]{3,20}$' then raise exception 'E_UNAME'; end if;
    perform 1 from oyun.players where id = p and key <> h; if found then raise exception 'E_KEY'; end if;
    perform 1 from oyun.accounts where pid = p; if found then raise exception 'E_PID'; end if;
    if not oyun.try_ok(oyun.req_ip(), 'ac', 60) then return '{"e":"E_WAIT"}'; end if;
    perform 1 from oyun.accounts where uname = u; if found then return '{"e":"E_UTAKEN"}'; end if;
    perform 1 from oyun.accounts where email = m; if found then return '{"e":"E_MTAKEN"}'; end if;
    insert into oyun.accounts(pid, key, uname, email, pass) values(p, h, u, m, extensions.crypt(b->>'s', extensions.gen_salt('bf', 10)));
    n := oyun.acc_save(p, b);
    return jsonb_build_object('ok', 1, 'pid', p, 'u', u, 'm', m, 'ver', n);

  elsif tur = 'gir' then
    if not oyun.try_ok(oyun.req_ip(), 'gir', 400) then return '{"e":"E_WAIT"}'; end if;
    select * into a from oyun.accounts where uname = u or email = u for update;
    -- Hesap yoksa da aynı sürede cevap verilir, böylece kimin üye olduğu anlaşılmaz.
    if not found then perform extensions.crypt(left(coalesce(b->>'s', ''), 72), extensions.gen_salt('bf', 10)); return '{"e":"E_LOGIN"}'; end if;
    if a.fail >= 8 and a.fail_at > now() - interval '10 minutes' then return '{"e":"E_WAIT"}'; end if;
    if a.pass <> extensions.crypt(coalesce(b->>'s', ''), a.pass) then
      update oyun.accounts set fail = case when fail_at > now() - interval '10 minutes' then fail + 1 else 1 end, fail_at = now() where pid = a.pid; return '{"e":"E_LOGIN"}'; end if;
    return oyun.acc_in(a.pid, b->>'key');

  elsif tur = 'sifre' then
    if not oyun.try_ok(oyun.req_ip(), 'kod', 200) then return '{"e":"E_WAIT"}'; end if;
    perform oyun.chk_pass(b->>'s'); perform oyun.chk_key(b->>'key');
    select * into a from oyun.accounts where uname = u or email = u for update;
    if not found or a.code is null or a.code_try >= 5 or a.code_at < now() - interval '20 minutes' then return '{"e":"E_CODE"}'; end if;
    if a.code <> sha256(convert_to(a.pid::text || btrim(coalesce(b->>'code', '')), 'UTF8')) then
      update oyun.accounts set code_try = code_try + 1 where pid = a.pid; return '{"e":"E_CODE"}'; end if;
    update oyun.accounts set pass = extensions.crypt(b->>'s', extensions.gen_salt('bf', 10)) where pid = a.pid;
    return oyun.acc_in(a.pid, b->>'key');
  end if;

  -- Buradan sonrası giriş yapmış telefon içindir.
  select * into a from oyun.accounts where pid = (b->>'id')::uuid for update;
  if not found then raise exception 'E_NEW'; end if;
  if a.key <> oyun.chk_key(b->>'key') then raise exception 'E_KEY'; end if;

  if tur = 'yaz' then
    -- Aynı anahtarı taşıyan iki telefon olabilir (iCloud kopyası). Eski sürümden gelen telefon yeni kaydı ezemez.
    if coalesce((b->>'ver')::int, 0) < a.ver and a.dev is distinct from left(b->>'dev', 60) then return jsonb_build_object('e', 'E_OLD', 'ver', a.ver); end if;
    return jsonb_build_object('ok', 1, 'ver', oyun.acc_save(a.pid, b));

  elsif tur = 'guncelle' then
    if a.fail >= 8 and a.fail_at > now() - interval '10 minutes' then return '{"e":"E_WAIT"}'; end if;
    if a.pass <> extensions.crypt(coalesce(b->>'s', ''), a.pass) then
      update oyun.accounts set fail = case when fail_at > now() - interval '10 minutes' then fail + 1 else 1 end, fail_at = now() where pid = a.pid; return '{"e":"E_LOGIN"}'; end if;
    m := case when b->>'m' is null then a.email else oyun.chk_mail(b->>'m') end;
    perform 1 from oyun.accounts where email = m and pid <> a.pid; if found then return '{"e":"E_MTAKEN"}'; end if;
    update oyun.accounts set email = m, fail = 0, code = null, pass = case when b->>'ns' is null then pass else extensions.crypt(oyun.chk_pass(b->>'ns'), extensions.gen_salt('bf', 10)) end where pid = a.pid;
    return jsonb_build_object('ok', 1, 'm', m);

  elsif tur = 'tasi' then
    p := (b->>'pid')::uuid; h := oyun.chk_key(b->>'pkey'); if p is null then raise exception 'E_NUM'; end if;
    perform 1 from oyun.players where id = p and key <> h; if found then raise exception 'E_KEY'; end if;
    perform 1 from oyun.accounts where pid = p; if found then raise exception 'E_PID'; end if;
    update oyun.accounts set pid = p, key = h where pid = a.pid;
    return jsonb_build_object('ok', 1, 'pid', p, 'ver', oyun.acc_save(p, b));
  end if;
  raise exception 'E_KIND';
exception
  when unique_violation then return '{"e":"E_UTAKEN"}';
  when invalid_text_representation or numeric_value_out_of_range then raise exception 'E_NUM'; end $$;

create or replace function public.oyun_kod(u text, ip text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a oyun.accounts; r bytea; c text; begin
  if not oyun.try_ok(ip, 'posta', 30) then return '{"e":"E_WAIT"}'; end if;
  u := lower(btrim(coalesce(u, '')));
  select * into a from oyun.accounts where uname = u or email = u for update; if not found then return '{}'; end if;
  if a.code_at > now() - interval '1 minute' or (a.code_day = current_date and a.code_n >= 5) then return '{}'; end if;
  r := extensions.gen_random_bytes(4);
  c := lpad((((get_byte(r, 0) & 127)::bigint * 16777216 + get_byte(r, 1) * 65536 + get_byte(r, 2) * 256 + get_byte(r, 3)) % 1000000)::text, 6, '0');
  update oyun.accounts set code = sha256(convert_to(pid::text || c, 'UTF8')), code_at = now(), code_try = 0,
    code_n = case when code_day = current_date then code_n + 1 else 1 end, code_day = current_date where pid = a.pid;
  return jsonb_build_object('m', a.email, 'u', a.uname, 'code', c); end $$;

revoke all on all functions in schema oyun from public;
revoke all on function public.oyun_hesap(text, jsonb), public.oyun_kod(text, text) from public;
do $$ declare r text; begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists(select 1 from pg_roles where rolname = r) then execute format('revoke all on function public.oyun_hesap(text, jsonb), public.oyun_kod(text, text) from %I', r); end if; end loop;
  if exists(select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.oyun_kod(text, text) to service_role; end if; end $$;
grant execute on function public.oyun_hesap(text, jsonb) to anon;
