-- Hesabı kalıcı siler: hesap, sunucudaki kayıt ve oyuncunun online bilgileri. Apple, hesap açılan uygulamalarda bunu ister.
-- 05-hesap.sql'den sonra çalıştırılır. Çalıştırmak hiçbir hesabı silmez, yalnızca işlevi kurar.
create or replace function public.oyun_hesap_sil(p uuid, k text, s text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a oyun.accounts; begin
  select * into a from oyun.accounts where pid = p for update;
  if not found then raise exception 'E_NEW'; end if;
  if a.key <> oyun.chk_key(k) then raise exception 'E_KEY'; end if;
  if a.fail >= 8 and a.fail_at > now() - interval '10 minutes' then return '{"e":"E_WAIT"}'; end if;
  if a.pass <> extensions.crypt(coalesce(s, ''), a.pass) then
    update oyun.accounts set fail = case when fail_at > now() - interval '10 minutes' then fail + 1 else 1 end, fail_at = now() where pid = p; return '{"e":"E_LOGIN"}'; end if;
  if exists(select 1 from oyun.players where id = p and not banned) then perform public.oyun_yap(p, k, gen_random_uuid(), 'delete', '{}'); end if;
  delete from oyun.accounts where pid = p;
  return '{"ok":1}'; end $$;
revoke all on function public.oyun_hesap_sil(uuid, text, text) from public;
do $$ begin if exists(select 1 from pg_roles where rolname = 'authenticated') then revoke all on function public.oyun_hesap_sil(uuid, text, text) from authenticated; end if; end $$;
grant execute on function public.oyun_hesap_sil(uuid, text, text) to anon;
