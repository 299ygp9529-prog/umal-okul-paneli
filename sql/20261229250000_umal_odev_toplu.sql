-- 29 Aralık 2026: öğrenci bir ödevin bütün günlerini tek istekte işaretler ("Hepsini bitirdim") ya da eski işaretlerine döner ("Geri al").
-- p_gunler boş (null) ise planın bütün günleri; liste ise yalnız planda olan günler yazılır. Yalnız eklemeli: mevcut işlevler ve tablolar değişmez.
create or replace function public.umal_ogrenci_odev_toplu(p_no text, p_kod text, p_id bigint, p_gunler jsonb default null)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v record; o public.umal_odev; n text := btrim(coalesce(p_no, '')); y jsonb;
begin
  if p_gunler is not null and (jsonb_typeof(p_gunler) <> 'array' or length(p_gunler::text) > 4000) then return jsonb_build_object('ok', false, 'hata', 'Gün listesi hatalı.'); end if;
  select * into v from public.umal__ogrenci_dogrula(p_no, p_kod);
  if v.hata is not null then return jsonb_build_object('ok', false, 'hata', v.hata); end if;
  select * into o from public.umal_odev where id = p_id and silindi is null;
  if not found or o.sinif is distinct from v.sinif then return jsonb_build_object('ok', false, 'hata', 'Ödev bulunamadı.'); end if;
  select coalesce(jsonb_agg(distinct g ->> 't'), '[]'::jsonb) into y from jsonb_array_elements(o.gunler) g
   where g ->> 't' is not null and (p_gunler is null or p_gunler ? (g ->> 't'));
  insert into public.umal_odev_durum as d (odev_id, no, yapilan, guncel) values (p_id, n, y, now())
  on conflict (odev_id, no) do update set yapilan = excluded.yapilan, guncel = now();
  return jsonb_build_object('ok', true, 'yapilan', y);
end $function$;
revoke all on function public.umal_ogrenci_odev_toplu(text, text, bigint, jsonb) from public;
grant execute on function public.umal_ogrenci_odev_toplu(text, text, bigint, jsonb) to anon, authenticated;
