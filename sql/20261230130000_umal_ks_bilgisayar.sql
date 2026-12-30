-- 30 Aralık 2026: Kelebek kodu, hazırlanmış bilgisayardaki Atlas'a da gelir (Ahmet: "Telefon değil bilgisayara da kod gelsin")
-- UYGULANDI (canlı, 30 Aralık 2026 13.2x TSİ). Geri alma: 20261230130000_umal_ks_bilgisayar_GERIAL.sql
-- Bilgisayar yalnız kodla açılmış ekranda hazırlanır (geçerli oturum ister): açık kalmış hesabı bulan kişi başka bir bilgisayarı kendisi kaydedemez.
-- Bilgisayara tarayıcı bildirimi gerekmez: kod, isteği yapan kayıtlı bilgisayara isteğin cevabında verilir. Kod yine hiçbir tabloda açık durmaz.
begin;
create table public.umal_ks_bilgisayar (eposta text not null, iz text not null, ad text not null, zaman timestamptz not null default now(), son timestamptz not null default now(), primary key (eposta, iz));   -- iz: bilgisayardaki rastgele anahtarın özeti
alter table public.umal_ks_bilgisayar enable row level security; revoke all on public.umal_ks_bilgisayar from public, anon, authenticated;
alter table public.umal_ks_istek add column gonderildi boolean not null default false;   -- telefona bir kez gider

-- Kod isteğin kimliğinden mühürle türetilir: telefon ve bilgisayar aynı kodu alır, saklanması gerekmez
create function public.umal__ks_uret(p_id uuid) returns text language sql security definer set search_path = '' as $$
  select lpad(coalesce(string_agg((get_byte(y.b, s.i) % 10)::text, '' order by s.i), ''), 6, '0') from (select public.umal__ks_ozet('uret|' || p_id) b) y,
    lateral (select i from generate_series(0, 31) i where get_byte(y.b, i) < 250 order by i limit 6) s $$;

drop function public.umal_ks_iste();
create function public.umal_ks_iste(p_bilgisayar text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); k public.umal_ks_kisi; s record; v_id uuid; v_tel jsonb; v_iz text; v_bil boolean := false; v_kod text;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  insert into public.umal_ks_kisi (eposta) values (e) on conflict do nothing;
  select * into k from public.umal_ks_kisi x where x.eposta = e for update;
  if k.kilit > now() then return jsonb_build_object('ok', false, 'neden', 'kilit', 'kalan', ceil(extract(epoch from k.kilit - now()))); end if;
  if p_bilgisayar ~ '^[0-9a-f]{64}$' then v_iz := public.umal__ks_iz(p_bilgisayar);
    update public.umal_ks_bilgisayar b set son = now() where b.eposta = e and b.iz = v_iz; v_bil := found; end if;
  select jsonb_agg(distinct case h.cihaz when 'iOS' then 'iPhone' else h.cihaz end) into v_tel from public.umal__ks_hedef(e) h;
  if v_tel is null and not v_bil then return jsonb_build_object('ok', false, 'neden', 'telefon', 'telefon', public.umal_ks_durum() ->> 'telefon'); end if;
  select i.id, i.zaman, i.bitis, i.ozet into s from public.umal_ks_istek i where i.eposta = e and i.tur = 'kod' and not i.kullanildi and i.bitis > now() order by i.zaman desc limit 1;
  if s.zaman > now() - interval '30 seconds' then   -- az önce gönderildi (sayfa yenilendi): aynı kod geçerli
    if v_bil then v_kod := public.umal__ks_uret(s.id); if s.ozet is distinct from public.umal__ks_ozet('kod|' || s.id || '|' || v_kod) then v_kod := null; end if; end if;
    return jsonb_strip_nulls(jsonb_build_object('ok', true, 'yeni', false, 'telefon', v_tel, 'sure', floor(extract(epoch from s.bitis - now())), 'bekle', ceil(30 - extract(epoch from now() - s.zaman)), 'bilgisayar', v_bil, 'kod', v_kod)); end if;
  if (select count(*) from public.umal_ks_istek i where i.eposta = e and i.tur = 'kod' and i.zaman > now() - interval '1 hour') >= 20 then return jsonb_build_object('ok', false, 'neden', 'cok'); end if;
  delete from public.umal_ks_istek i where i.zaman < now() - interval '2 days'; delete from public.umal_ks_oturum o where o.basla < now() - interval '1 day';
  update public.umal_ks_istek i set bitis = now() where i.eposta = e and i.tur = 'kod' and i.bitis > now();   -- yalnız son kod geçerli
  v_id := gen_random_uuid(); v_kod := public.umal__ks_uret(v_id);
  insert into public.umal_ks_istek (id, eposta, tur, bitis, veren, ozet) values (v_id, e, 'kod', now() + interval '30 minutes', e, public.umal__ks_ozet('kod|' || v_id || '|' || v_kod));
  if v_tel is not null then perform public.umal__push_cagir(jsonb_build_object('tur', 'kod', 'id', v_id)); end if;   -- kodun kendisi burada yoktur
  return jsonb_strip_nulls(jsonb_build_object('ok', true, 'yeni', true, 'telefon', v_tel, 'sure', 1800, 'bekle', 30, 'bilgisayar', v_bil, 'kod', case when v_bil then v_kod end));
end $$;

create or replace function public.umal__push_kod(g jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.umal_ks_istek; k text; b text; m text;
begin
  select * into i from public.umal_ks_istek x where x.id = (g ->> 'id')::uuid and x.tur in ('kod', 'dene') and not x.gonderildi and not x.kullanildi and x.bitis > now() for update;
  if i.id is null then return '[]'::jsonb; end if;
  if i.tur = 'dene' then
    update public.umal_ks_istek x set kullanildi = true where x.id = i.id;
    return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth, 'yuk', jsonb_build_object('baslik', 'Atlas deneme bildirimi',
        'metin', 'Kelebek sınav kodları bu telefona gelebilir.', 'url', '/', 'tag', 'ks-dene', 'acil', true)))
      from public.umal_push_abone a where a.kim = 'personel' and a.no = i.eposta and public.umal__ks_iz(a.endpoint) = i.hedef), '[]'::jsonb);
  end if;
  k := public.umal__ks_uret(i.id);
  update public.umal_ks_istek x set gonderildi = true, ozet = public.umal__ks_ozet('kod|' || i.id || '|' || k) where x.id = i.id;
  b := 'Kelebek sınav kodunuz: ' || left(k, 3) || ' ' || right(k, 3); m := 'Bir kez kullanılır. Siz istemediyseniz kimseye söylemeyin.';
  return coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'endpoint', h.endpoint, 'p256dh', h.p256dh, 'auth', h.auth,
      'yuk', jsonb_build_object('baslik', b, 'metin', m, 'url', '/', 'tag', 'ks-kod', 'acil', true))) from public.umal__ks_hedef(i.eposta) h), '[]'::jsonb);
end $$;

-- "Bu bilgisayarı hazırla": yalnız ekran kodla açıkken
create function public.umal_ks_bilgisayar_yaz(p_anahtar text, p_ad text, p_oturum text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if coalesce(public.umal_benim_rolum(), '') not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if not public.umal__ks_gecerli(e, p_oturum) then return jsonb_build_object('ok', false, 'neden', 'oturum'); end if;
  if coalesce(p_anahtar, '') !~ '^[0-9a-f]{64}$' then return jsonb_build_object('ok', false, 'hata', 'Bilgisayar hazırlanamadı.'); end if;
  insert into public.umal_ks_bilgisayar (eposta, iz, ad) values (e, public.umal__ks_iz(p_anahtar), case when p_ad in ('Windows', 'Mac', 'Pardus') then p_ad else 'Bilgisayar' end) on conflict (eposta, iz) do update set son = now();
  delete from public.umal_ks_bilgisayar b where b.eposta = e and b.iz not in (select c.iz from public.umal_ks_bilgisayar c where c.eposta = e order by c.son desc limit 5);
  return jsonb_build_object('ok', true);
end $$;
-- Kişi kendi bilgisayarını, kurucu (kodla açık ekranda) herkesinkini kaldırır
create function public.umal_ks_bilgisayar_sil(p_eposta text, p_iz text, p_oturum text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); h text := lower(coalesce(p_eposta, '')); v_rol text := coalesce(public.umal_benim_rolum(), '');
begin
  if v_rol not in ('bas', 'yonetici', 'baski') or (h <> e and v_rol <> 'bas') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if h <> e and not public.umal__ks_gecerli(e, p_oturum) then return jsonb_build_object('ok', false, 'neden', 'oturum'); end if;
  delete from public.umal_ks_bilgisayar b where b.eposta = h and b.iz = p_iz; return jsonb_build_object('ok', true);
end $$;

-- Canlıdaki hâlin üstüne tek ek: durum "bilgisayar" yanıtlar, kurucunun listesi bilgisayarları da verir
do $do$
declare d text; a text; y text;
begin
  d := pg_get_functiondef('public.umal_ks_durum()'::regprocedure); a := 'return jsonb_build_object(''ok'', true, ''rol'', v_rol,'; y := 'return jsonb_build_object(''ok'', true, ''bilgisayar'', true, ''rol'', v_rol,';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'umal_ks_durum beklenen hâlde değil'; end if; execute replace(d, a, y);
  d := pg_get_functiondef('public.umal_ks_telefonlar()'::regprocedure); a := '      ''telefonlar'', coalesce('; y := '      ''bilgisayarlar'', coalesce((select jsonb_agg(jsonb_build_object(''iz'', b.iz, ''ad'', b.ad, ''son'', b.son) order by b.son desc) from public.umal_ks_bilgisayar b where b.eposta = k.eposta), ''[]''::jsonb),' || E'\n' || a;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'umal_ks_telefonlar beklenen hâlde değil'; end if; execute replace(d, a, y);
end $do$;

revoke all on function public.umal__ks_uret(uuid) from public, anon, authenticated;
revoke all on function public.umal_ks_iste(text), public.umal_ks_bilgisayar_yaz(text, text, text), public.umal_ks_bilgisayar_sil(text, text, text) from public, anon;
grant execute on function public.umal_ks_iste(text), public.umal_ks_bilgisayar_yaz(text, text, text), public.umal_ks_bilgisayar_sil(text, text, text) to authenticated;
commit;
