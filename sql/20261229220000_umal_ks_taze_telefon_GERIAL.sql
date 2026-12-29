-- GERİ ALMA: 20261229220000_umal_ks_taze_telefon
begin;
create or replace function public.umal__ks_hedef(p_eposta text) returns table (id bigint, endpoint text, p256dh text, auth text, cihaz text) language sql stable security definer set search_path = '' as $$
  select a.id, a.endpoint, a.p256dh, a.auth, a.cihaz from public.umal_push_abone a join public.umal_ks_telefon t on t.eposta = a.no and t.iz = public.umal__ks_iz(a.endpoint)
   where a.kim = 'personel' and a.no = p_eposta and a.cihaz in ('iOS', 'Android') $$;
create or replace function public.umal_ks_durum() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum();
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  return jsonb_build_object('ok', true, 'rol', v_rol, 'zorunlu', (select a.zorunlu from public.umal_ks_ayar a),
    'telefon', case when exists (select 1 from public.umal__ks_hedef(e)) then 'hazir'
                    when exists (select 1 from public.umal_push_abone a where a.kim = 'personel' and a.no = e and a.cihaz in ('iOS', 'Android')) then 'onaybekliyor' else 'yok' end);
end $$;
create or replace function public.umal_ks_telefonlar() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  return jsonb_build_object('ok', true, 'zorunlu', (select a.zorunlu from public.umal_ks_ayar a), 'kisiler', (select jsonb_agg(jsonb_build_object('eposta', k.eposta, 'rol', k.rol,
      'ad', (select o.ad from public.umal_ogretmenler o where lower(o.eposta) = k.eposta limit 1),
      'telefonlar', coalesce((select jsonb_agg(jsonb_build_object('iz', public.umal__ks_iz(a.endpoint), 'cihaz', case a.cihaz when 'iOS' then 'iPhone' else a.cihaz end, 'son', a.son,
          'onayli', exists (select 1 from public.umal_ks_telefon t where t.eposta = k.eposta and t.iz = public.umal__ks_iz(a.endpoint))) order by a.son desc)
        from public.umal_push_abone a where a.kim = 'personel' and a.no = k.eposta and a.cihaz in ('iOS', 'Android')), '[]'::jsonb))
      order by case k.rol when 'bas' then 0 when 'yonetici' then 1 else 2 end, k.eposta) from public.umal__ks_kisiler() k));
end $$;
drop function public.umal__ks_taze(text);
commit;
