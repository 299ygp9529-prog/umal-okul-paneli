-- 20261230130000_umal_ks_bilgisayar.sql geri alma: kod yalnız telefona gider (29 Aralık 20.03 hâli). Hazırlanmış bilgisayar kayıtları silinir.
begin;
drop function public.umal_ks_iste(text); drop function public.umal_ks_bilgisayar_yaz(text, text, text); drop function public.umal_ks_bilgisayar_sil(text, text, text);
update public.umal_ks_istek set bitis = now() where tur = 'kod' and bitis > now();   -- yarım kalan kodlar düşer
create or replace function public.umal_ks_iste() returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); k public.umal_ks_kisi; s record; v_id uuid; v_tel jsonb;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  insert into public.umal_ks_kisi (eposta) values (e) on conflict do nothing;
  select * into k from public.umal_ks_kisi x where x.eposta = e for update;
  if k.kilit > now() then return jsonb_build_object('ok', false, 'neden', 'kilit', 'kalan', ceil(extract(epoch from k.kilit - now()))); end if;
  select jsonb_agg(distinct case h.cihaz when 'iOS' then 'iPhone' else h.cihaz end) into v_tel from public.umal__ks_hedef(e) h;
  if v_tel is null then return jsonb_build_object('ok', false, 'neden', 'telefon', 'telefon', public.umal_ks_durum() ->> 'telefon'); end if;
  select i.zaman, i.bitis into s from public.umal_ks_istek i where i.eposta = e and i.tur = 'kod' and not i.kullanildi and i.bitis > now() order by i.zaman desc limit 1;
  if s.zaman > now() - interval '30 seconds' then   -- az önce gönderildi (sayfa yenilendi): aynı kod geçerli
    return jsonb_build_object('ok', true, 'yeni', false, 'telefon', v_tel, 'sure', floor(extract(epoch from s.bitis - now())), 'bekle', ceil(30 - extract(epoch from now() - s.zaman))); end if;
  if (select count(*) from public.umal_ks_istek i where i.eposta = e and i.tur = 'kod' and i.zaman > now() - interval '1 hour') >= 20 then return jsonb_build_object('ok', false, 'neden', 'cok'); end if;
  delete from public.umal_ks_istek i where i.zaman < now() - interval '2 days'; delete from public.umal_ks_oturum o where o.basla < now() - interval '1 day';
  update public.umal_ks_istek i set bitis = now() where i.eposta = e and i.tur = 'kod' and i.bitis > now();   -- yalnız son kod geçerli
  insert into public.umal_ks_istek (eposta, tur, bitis, veren) values (e, 'kod', now() + interval '30 minutes', e) returning id into v_id;
  perform public.umal__push_cagir(jsonb_build_object('tur', 'kod', 'id', v_id));   -- kodun kendisi burada yoktur
  return jsonb_build_object('ok', true, 'yeni', true, 'telefon', v_tel, 'sure', 1800, 'bekle', 30);
end $$;
create or replace function public.umal__push_kod(g jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.umal_ks_istek; k text; b text; m text;
begin
  select * into i from public.umal_ks_istek x where x.id = (g ->> 'id')::uuid and x.tur in ('kod', 'dene') and x.ozet is null and not x.kullanildi and x.bitis > now() for update;
  if i.id is null then return '[]'::jsonb; end if;
  if i.tur = 'dene' then
    update public.umal_ks_istek x set kullanildi = true where x.id = i.id;
    return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth, 'yuk', jsonb_build_object('baslik', 'Atlas deneme bildirimi',
        'metin', 'Kelebek sınav kodları bu telefona gelebilir.', 'url', '/', 'tag', 'ks-dene', 'acil', true)))
      from public.umal_push_abone a where a.kim = 'personel' and a.no = i.eposta and public.umal__ks_iz(a.endpoint) = i.hedef), '[]'::jsonb);
  end if;
  k := public.umal__ks_rakam(6);
  update public.umal_ks_istek x set ozet = public.umal__ks_ozet('kod|' || i.id || '|' || k) where x.id = i.id;
  b := 'Kelebek sınav kodunuz: ' || left(k, 3) || ' ' || right(k, 3); m := 'Bir kez kullanılır. Siz istemediyseniz kimseye söylemeyin.';
  return coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'endpoint', h.endpoint, 'p256dh', h.p256dh, 'auth', h.auth,
      'yuk', jsonb_build_object('baslik', b, 'metin', m, 'url', '/', 'tag', 'ks-kod', 'acil', true))) from public.umal__ks_hedef(i.eposta) h), '[]'::jsonb);
end $$;
do $do$
declare d text; y text;
begin
  d := pg_get_functiondef('public.umal_ks_durum()'::regprocedure); execute replace(d, '''bilgisayar'', true, ', '');
  d := pg_get_functiondef('public.umal_ks_telefonlar()'::regprocedure); y := regexp_replace(d, E'      ''bilgisayarlar'', coalesce\\(.*?''\\[\\]''::jsonb\\),\n', ''); if y = d then raise exception 'umal_ks_telefonlar beklenen hâlde değil'; end if; execute y;
end $do$;
drop function public.umal__ks_uret(uuid); drop table public.umal_ks_bilgisayar; alter table public.umal_ks_istek drop column gonderildi;
revoke all on function public.umal_ks_iste() from public, anon; grant execute on function public.umal_ks_iste() to authenticated;
commit;
