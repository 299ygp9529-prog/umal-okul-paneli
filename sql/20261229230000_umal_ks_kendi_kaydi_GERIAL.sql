-- Geri alma: idare ve baskı görevlisinin telefonu yeniden kurucunun onayını ister (kendi kaydolanlar onay bekler hâle döner)
begin;
create or replace function public.umal__ks_hedef(p_eposta text) returns table (id bigint, endpoint text, p256dh text, auth text, cihaz text) language sql stable security definer set search_path = '' as $$
  select a.id, a.endpoint, a.p256dh, a.auth, a.cihaz from public.umal__ks_taze(p_eposta) a join public.umal_ks_telefon t on t.eposta = a.no and t.iz = public.umal__ks_iz(a.endpoint) $$;
create or replace function public.umal_ks_durum() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum();
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  return jsonb_build_object('ok', true, 'rol', v_rol, 'zorunlu', (select a.zorunlu from public.umal_ks_ayar a),
    'telefon', case when exists (select 1 from public.umal__ks_hedef(e)) then 'hazir'
                    when exists (select 1 from public.umal__ks_taze(e)) then 'onaybekliyor' else 'yok' end);
end $$;
create or replace function public.umal_ks_telefonlar() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  return jsonb_build_object('ok', true, 'zorunlu', (select a.zorunlu from public.umal_ks_ayar a), 'kisiler', (select jsonb_agg(jsonb_build_object('eposta', k.eposta, 'rol', k.rol,
      'ad', (select o.ad from public.umal_ogretmenler o where lower(o.eposta) = k.eposta limit 1),
      'telefonlar', coalesce((select jsonb_agg(jsonb_build_object('iz', public.umal__ks_iz(a.endpoint), 'cihaz', case a.cihaz when 'iOS' then 'iPhone' else a.cihaz end, 'son', a.son,
          'onayli', exists (select 1 from public.umal_ks_telefon t where t.eposta = k.eposta and t.iz = public.umal__ks_iz(a.endpoint))) order by a.son desc)
        from public.umal__ks_taze(k.eposta) a), '[]'::jsonb))
      order by case k.rol when 'bas' then 0 when 'yonetici' then 1 else 2 end, k.eposta) from public.umal__ks_kisiler() k));
end $$;
create or replace function public.umal_ks_telefon_yaz(p_eposta text, p_iz text, p_onay boolean, p_oturum text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); h text := lower(coalesce(p_eposta, '')); ilk boolean;
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  -- Kurucu kendi telefonunu kilit başlamadan kodsuz onaylar (eski kayda gitmiş onay onu dışarıda bırakmasın); başkasının telefonu ve kilit başladıktan sonrası kod ister
  ilk := p_onay and h = e and (not exists (select 1 from public.umal_ks_telefon t) or not (select a.zorunlu from public.umal_ks_ayar a));
  if not ilk and not public.umal__ks_gecerli(e, p_oturum) then return jsonb_build_object('ok', false, 'neden', 'oturum'); end if;
  if p_onay then
    if not exists (select 1 from public.umal__ks_kisiler() k where k.eposta = h) or not exists (select 1 from public.umal_push_abone a where a.kim = 'personel' and a.no = h and a.cihaz in ('iOS', 'Android') and public.umal__ks_iz(a.endpoint) = p_iz) then
      return jsonb_build_object('ok', false, 'hata', 'Telefon bulunamadı. Listeyi yenileyin.'); end if;
    insert into public.umal_ks_telefon (eposta, iz, onaylayan) values (h, p_iz, e) on conflict do nothing;
  else
    if h = e and (select count(*) from public.umal__ks_hedef(e) x where public.umal__ks_iz(x.endpoint) <> p_iz) = 0 then return jsonb_build_object('ok', false, 'hata', 'Bu sizin tek onaylı telefonunuz; önce başka bir telefonunuzu onaylayın.'); end if;
    delete from public.umal_ks_telefon t where t.eposta = h and t.iz = p_iz;
    delete from public.umal_ks_oturum o where o.eposta = h and h <> e;
  end if;
  return jsonb_build_object('ok', true);
end $$;
drop function public.umal__ks_kendi(text);
drop table public.umal_ks_engel;
commit;
