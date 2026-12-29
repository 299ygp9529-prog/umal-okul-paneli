-- 20261229180000_umal_kayit_onayli.sql geri alma: adı programda olan öğretmen yine onaysız girer (29 Aralık 2026 öncesi hâl).
create or replace function public.umal_ogretmen_kayit_tamamla(p_ad text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); a text := btrim(regexp_replace(coalesce(p_ad, ''), '\s+', ' ', 'g')); v jsonb; pa text;
begin
  if e = '' then return jsonb_build_object('ok', false, 'hata', 'Oturum yok'); end if;
  if exists (select 1 from auth.users u where lower(u.email) = e and u.email_confirmed_at is null) then return jsonb_build_object('ok', false, 'hata', 'E-posta doğrulanmamış'); end if;
  if public.umal_benim_rolum() is not null then return jsonb_build_object('ok', true, 'onay', true); end if;
  if length(a) < 5 or position(' ' in a) = 0 then return jsonb_build_object('ok', true, 'onay', false); end if;
  select p.veri into v from public.umal_ders_programi p limit 1;
  if v is not null and jsonb_typeof(v -> 'siniflar') = 'object' then
    select min(btrim(regexp_replace(o, '\s+\d+$', ''))) into pa
      from jsonb_each(v -> 'siniflar') s, jsonb_each(case when jsonb_typeof(s.value) = 'object' then s.value else '{}'::jsonb end) h,
           jsonb_array_elements_text(case when jsonb_typeof(h.value -> 'ogretmen') = 'array' then h.value -> 'ogretmen' else '[]'::jsonb end) o
     where public.umal__ad_norm(regexp_replace(o, '\s+\d+$', '')) = public.umal__ad_norm(a);
  end if;
  if pa is null then return jsonb_build_object('ok', true, 'onay', false); end if;
  if exists (select 1 from public.umal_ogretmenler t where public.umal__ad_norm(t.ad) = public.umal__ad_norm(pa) and lower(t.eposta) <> e)
     or exists (select 1 from public.umal_ayarlar x, jsonb_each_text(case when jsonb_typeof(x.deger::jsonb) = 'object' then x.deger::jsonb else '{}'::jsonb end) m
                 where x.anahtar = 'ogretmen_esle' and public.umal__ad_norm(m.value) = public.umal__ad_norm(pa) and lower(m.key) <> e) then
    return jsonb_build_object('ok', true, 'onay', false, 'neden', 'ad_kayitli');
  end if;
  insert into public.umal_ogretmenler (eposta, ad, ekleyen) values (e, pa, 'kayit-oto') on conflict (eposta) do nothing;
  insert into public.umal_kayit_oto (eposta, ad, program_ad) values (e, a, pa) on conflict (eposta) do update set ad = excluded.ad, program_ad = excluded.program_ad, zaman = now();
  delete from public.umal_erisim_talep where lower(eposta) = e;
  return jsonb_build_object('ok', true, 'onay', true);
end $function$;
