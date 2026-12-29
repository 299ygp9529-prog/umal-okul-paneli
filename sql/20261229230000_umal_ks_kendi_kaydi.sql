-- 29 Aralık 2026: İdare ve baskı görevlisi kendi telefonunu kendisi hazırlar; kurucu onayı gerekmez (Ahmet: "Yayınla kendi kendilerine de girebilsinler ben onay vermeme gerek yok")
-- UYGULANDI: 29 Aralık 2026 19.32 TSİ. Geri alma: 20261229230000_umal_ks_kendi_kaydi_GERIAL.sql
-- Kapsam yalnız umal__ks_kisiler'deki 'yonetici' ve 'baski'. Kurucunun kendi hesabında kural aynı kalır. Kurucunun "Kaldır" dediği telefon umal_ks_engel'de durur, o ekleyene kadar geri gelmez.
begin;
create table public.umal_ks_engel (eposta text not null, iz text not null, kim text not null, zaman timestamptz not null default now(), primary key (eposta, iz));
alter table public.umal_ks_engel enable row level security; revoke all on public.umal_ks_engel from public, anon, authenticated;
create function public.umal__ks_kendi(p_eposta text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.umal__ks_kisiler() k where k.eposta = p_eposta and k.rol in ('yonetici', 'baski')) and not exists (select 1 from public.umal__ks_kisiler() k where k.eposta = p_eposta and k.rol = 'bas') $$;
revoke all on function public.umal__ks_kendi(text) from public, anon, authenticated;
create or replace function public.umal__ks_hedef(p_eposta text) returns table (id bigint, endpoint text, p256dh text, auth text, cihaz text) language sql stable security definer set search_path = '' as $$
  select a.id, a.endpoint, a.p256dh, a.auth, a.cihaz from public.umal__ks_taze(p_eposta) a where case when public.umal__ks_kendi(p_eposta)
    then not exists (select 1 from public.umal_ks_engel g where g.eposta = a.no and g.iz = public.umal__ks_iz(a.endpoint))
    else exists (select 1 from public.umal_ks_telefon t where t.eposta = a.no and t.iz = public.umal__ks_iz(a.endpoint)) end $$;
create or replace function public.umal_ks_durum() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum();
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  return jsonb_build_object('ok', true, 'rol', v_rol, 'zorunlu', (select a.zorunlu from public.umal_ks_ayar a),
    'telefon', case when exists (select 1 from public.umal__ks_hedef(e)) then 'hazir'
                    when exists (select 1 from public.umal__ks_taze(e)) then case when public.umal__ks_kendi(e) then 'kaldirildi' else 'onaybekliyor' end else 'yok' end);
end $$;
create or replace function public.umal_ks_telefonlar() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  return jsonb_build_object('ok', true, 'zorunlu', (select a.zorunlu from public.umal_ks_ayar a), 'kisiler', (select jsonb_agg(jsonb_build_object('eposta', k.eposta, 'rol', k.rol,
      'ad', (select o.ad from public.umal_ogretmenler o where lower(o.eposta) = k.eposta limit 1),
      'telefonlar', coalesce((select jsonb_agg(jsonb_build_object('iz', public.umal__ks_iz(a.endpoint), 'cihaz', case a.cihaz when 'iOS' then 'iPhone' else a.cihaz end, 'son', a.son,
          'onayli', case when k.rol in ('yonetici', 'baski') then g.iz is null else exists (select 1 from public.umal_ks_telefon t where t.eposta = k.eposta and t.iz = public.umal__ks_iz(a.endpoint)) end, 'kaldirildi', g.iz is not null) order by a.son desc)
        from public.umal__ks_taze(k.eposta) a left join public.umal_ks_engel g on k.rol in ('yonetici', 'baski') and g.eposta = k.eposta and g.iz = public.umal__ks_iz(a.endpoint)), '[]'::jsonb))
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
    delete from public.umal_ks_engel g where g.eposta = h and g.iz = p_iz;
  else
    if h = e and (select count(*) from public.umal__ks_hedef(e) x where public.umal__ks_iz(x.endpoint) <> p_iz) = 0 then return jsonb_build_object('ok', false, 'hata', 'Bu sizin tek onaylı telefonunuz; önce başka bir telefonunuzu onaylayın.'); end if;
    if public.umal__ks_kendi(h) then insert into public.umal_ks_engel (eposta, iz, kim) values (h, p_iz, e) on conflict do nothing; end if;
    delete from public.umal_ks_telefon t where t.eposta = h and t.iz = p_iz;
    delete from public.umal_ks_oturum o where o.eposta = h and h <> e;
  end if;
  return jsonb_build_object('ok', true);
end $$;
commit;
