-- 29 Aralık 2026: Kurucunun onaylı telefonu artık çalışmayan eski kayıtsa yeni telefonunu onaylayabilsin (kilit başlamadan, yalnız kendi telefonu)
-- UYGULANDI: 29 Aralık 2026 18.43 TSİ (Ahmet: "Yayınla"). Geri alma: 20261229210000_umal_ks_kendi_telefon_GERIAL.sql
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
