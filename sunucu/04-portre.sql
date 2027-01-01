-- Portre ve unvan: oyuncuların görünüş özetini toplu verir. 03-savas.sql'den sonra çalıştırılır, baştan çalıştırılabilir, veri değiştirmez.
--   oyun_yuz(kimlik, anahtar, oyuncular)   en çok 60 oyuncu, cevap {"f": {oyuncu: özet}}
-- Unvan (t) ve portre seçimi (pr), telefonun "ben" ile gönderdiği özetin içindedir. Ekranlardaki listeler değişmeden portreler ayrıca istenir.
create or replace function public.oyun_yuz(p uuid, k text, ids uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform oyun.auth(p, k);
  if coalesce(cardinality(ids), 0) > 60 then raise exception 'E_MANY'; end if;
  return jsonb_build_object('f', (select coalesce(jsonb_object_agg(x.player, x.f), '{}') from oyun.fighters x join oyun.players y on y.id = x.player where x.player = any(ids) and not y.banned));
end $$;
revoke all on function public.oyun_yuz(uuid, text, uuid[]) from public;
do $$ begin if exists(select 1 from pg_roles where rolname = 'authenticated') then revoke all on function public.oyun_yuz(uuid, text, uuid[]) from authenticated; end if; end $$;
grant execute on function public.oyun_yuz(uuid, text, uuid[]) to anon;
