-- 20261229200000_umal_kelebek_kod.sql geri alma: basım parolalı sürüme (29 Aralık 17.18 hâli) döner.
-- DİKKAT: yüklenmiş kâğıtlar silinir; idare basım parolasını kurar, başkanlar yeniden yükler. Panel de o sürüme (d81abd9 davranışı) dönmelidir.
begin;
do $$ declare d text := pg_get_functiondef('public.umal__push_hazirla(jsonb)'::regprocedure); nl text := case when position(E'\r\n' in d) > 0 then E'\r\n' else E'\n' end; begin
  execute replace(d, '  elsif tur = ''kod'' then' || nl || '    return public.umal__push_kod(g);' || nl, '');
end $$;
drop function public.umal_zk_ac(text, text, text);
drop function public.umal_ks_durum(), public.umal_ks_iste(), public.umal_ks_ac(text), public.umal_ks_yasat(text), public.umal_ks_kilitle(text), public.umal_ks_telefonlar(), public.umal_ks_telefon_yaz(text, text, boolean, text), public.umal_ks_dene(text, text), public.umal_ks_yedek(text, text), public.umal_ks_zorunlu(boolean, text), public.umal__ks_ozet(text), public.umal__ks_rakam(integer), public.umal__ks_iz(text), public.umal__ks_kisiler(), public.umal__ks_hedef(text), public.umal__ks_gecerli(text, text), public.umal__push_kod(jsonb);
drop table public.umal_ks_ayar, public.umal_ks_telefon, public.umal_ks_istek, public.umal_ks_kisi, public.umal_ks_oturum;
delete from public.umal_zk_kagit where true;
drop function public.umal_zk_yukle(text, text, text, integer, text, text, text);
drop function public.umal__zk_sar(bytea);
drop function public.umal__zk_coz(bytea);
drop function public.umal__zk_kapi(text, text);
delete from vault.secrets where name = 'umal_zk_ana';
alter table public.umal_zk_kagit drop column kod, add column imza text not null, add column sarili text not null;
create table public.umal_zk_anahtar (
  tek boolean primary key default true check (tek),
  imza text not null,          -- açık anahtarın parmak izi (ekranlarda karşılaştırılır)
  acik text not null,          -- açık anahtar: yalnız kilitler, açamaz
  gizli text not null,         -- gizli anahtar, basım parolasıyla şifrelenmiş hâliyle
  tuz text not null,
  iv text not null,
  tur integer not null,        -- PBKDF2 tekrar sayısı
  kuran text not null,
  zaman timestamptz not null default now()
);
alter table public.umal_zk_anahtar enable row level security;
revoke all on public.umal_zk_anahtar from public, anon, authenticated;
create or replace function public.umal_zk_benim() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); v jsonb;
begin
  if v_rol is null or v_rol = 'baski' or e = '' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if not exists (select 1 from public.umal_ayarlar a, jsonb_each_text(a.deger::jsonb) z
                  where a.anahtar = 'zumre_baskanlari' and public.umal__zk_hesap(z.value) = e) then
    return jsonb_build_object('ok', true, 'sinavlar', '[]'::jsonb); end if;
  with d as materialized (select * from public.umal__zk_turler('kelebek\_%')),
       b as materialized (select x.ders from (select distinct d.ders from d) x where public.umal__zk_hesap(public.umal__zk_baskan(x.ders)) = e)
  select coalesce(jsonb_agg(jsonb_build_object('anahtar', d.anahtar, 'tur', d.tur, 'n', d.n,
           'basildi', k.basim is not null or public.umal__zk_basildi(d.anahtar, d.tur),
           'kagit', case when k.anahtar is null then null else jsonb_build_object('surum', k.surum, 'dosya', k.dosya, 'sayfa', k.sayfa, 'boyut', k.boyut, 'zaman', k.zaman) end)
           order by d.anahtar, d.tur), '[]'::jsonb) into v
    from d join b on b.ders = d.ders left join public.umal_zk_kagit k on k.anahtar = d.anahtar and k.tur = d.tur and k.silinecek > now()
   where public.umal__zk_silinecek(d.anahtar) > now();
  return jsonb_build_object('ok', true, 'sinavlar', v, 'acik', (select jsonb_build_object('spki', a.acik, 'imza', a.imza) from public.umal_zk_anahtar a));
end $$;
create function public.umal_zk_yukle(p_anahtar text, p_tur text, p_dosya text, p_sayfa integer, p_imza text, p_iv text, p_sarili text, p_veri text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); v bytea; v_ad text; r public.umal_zk_kagit;
begin
  if v_rol is null or v_rol = 'baski' or e = '' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if coalesce(p_anahtar, '') !~ '^kelebek_\d{4}-\d{2}-\d{2}_\d{1,2}$' then return jsonb_build_object('ok', false, 'hata', 'Sınav bulunamadı'); end if;
  v_ad := public.umal__zk_baskan(split_part(p_tur, '|', 1));
  if v_ad is null or public.umal__zk_hesap(v_ad) is distinct from e then return jsonb_build_object('ok', false, 'hata', 'Bu dersin zümre başkanı olarak görünmüyorsunuz.'); end if;
  if public.umal__zk_silinecek(p_anahtar) <= now() or not exists (select 1 from public.umal__zk_turler(replace(p_anahtar, '_', '\_')) t where t.tur = p_tur) then
    return jsonb_build_object('ok', false, 'hata', 'Bu sınav Kelebek planında yok ya da günü geçti.'); end if;
  if p_imza is distinct from (select a.imza from public.umal_zk_anahtar a) then return jsonb_build_object('ok', false, 'neden', 'anahtar', 'hata', 'Basım parolası yenilendi. Sayfayı yenileyip kâğıdı yeniden yükleyin.'); end if;
  if length(coalesce(p_veri, '')) not between 100 and 7000000 or length(coalesce(p_iv, '')) <> 16 or length(coalesce(p_sarili, '')) not between 300 and 800
     or coalesce(p_sayfa, 0) not between 1 and 40 then return jsonb_build_object('ok', false, 'hata', 'Dosya çok büyük ya da eksik geldi (en çok 5 MB).'); end if;
  v := decode(p_veri, 'base64');
  if length(v) > 5 * 1024 * 1024 + 16 then return jsonb_build_object('ok', false, 'hata', 'Dosya 5 MB''tan büyük.'); end if;
  perform pg_advisory_xact_lock(hashtext('umal_zk_kagit'));
  if public.umal__zk_basildi(p_anahtar, p_tur) then return jsonb_build_object('ok', false, 'neden', 'basildi', 'hata', 'Bu kâğıdın basımı başladı; artık değiştirilemez. Baskı görevlisine haber verin.'); end if;
  if (select coalesce(sum(k.boyut), 0) from public.umal_zk_kagit k where (k.anahtar, k.tur) <> (p_anahtar, p_tur)) + length(v) > 100 * 1024 * 1024 then
    return jsonb_build_object('ok', false, 'hata', 'Kâğıtlar için ayrılan yer doldu; dosyayı baskı görevlisine elden verin.'); end if;
  insert into public.umal_zk_kagit as k (anahtar, tur, dosya, sayfa, boyut, imza, iv, sarili, veri, yukleyen, yukleyen_ad, silinecek)
  values (p_anahtar, p_tur, left(coalesce(nullif(btrim(p_dosya), ''), 'kagit.pdf'), 120), p_sayfa, length(v), p_imza, p_iv, p_sarili, v, e, v_ad, public.umal__zk_silinecek(p_anahtar))
  on conflict (anahtar, tur) do update set surum = k.surum + 1, dosya = excluded.dosya, sayfa = excluded.sayfa, boyut = excluded.boyut, imza = excluded.imza, iv = excluded.iv,
     sarili = excluded.sarili, veri = excluded.veri, yukleyen = excluded.yukleyen, yukleyen_ad = excluded.yukleyen_ad, zaman = now(), acan = '[]'::jsonb
   where k.basim is null and k.surum < 50
  returning * into r;
  if r.anahtar is null then return jsonb_build_object('ok', false, 'neden', 'basildi', 'hata', 'Bu kâğıdın basımı başladı; artık değiştirilemez. Baskı görevlisine haber verin.'); end if;
  return jsonb_build_object('ok', true, 'kagit', jsonb_build_object('surum', r.surum, 'dosya', r.dosya, 'sayfa', r.sayfa, 'boyut', r.boyut, 'zaman', r.zaman));
end $$;
create or replace function public.umal_zk_hazir(p_tarih date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_rol text := public.umal_benim_rolum(); v jsonb;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  with d as materialized (select * from public.umal__zk_turler('kelebek\_' || to_char(p_tarih, 'YYYY-MM-DD') || '\_%')),
       b as materialized (select x.ders, public.umal__zk_baskan(x.ders) ad from (select distinct d.ders from d) x),
       h as materialized (select b.ders, b.ad, b.ad is not null and public.umal__zk_hesap(b.ad) is not null hesap from b)
  select coalesce(jsonb_agg(jsonb_build_object('anahtar', d.anahtar, 'tur', d.tur, 'baskan', h.ad, 'hesap', h.hesap,
           'kagit', case when k.anahtar is null then null else jsonb_build_object('surum', k.surum, 'dosya', k.dosya, 'sayfa', k.sayfa, 'boyut', k.boyut, 'zaman', k.zaman, 'ad', k.yukleyen_ad, 'imza', k.imza) end)), '[]'::jsonb) into v
    from d join h on h.ders = d.ders left join public.umal_zk_kagit k on k.anahtar = d.anahtar and k.tur = d.tur and k.silinecek > now();
  return jsonb_build_object('ok', true, 'kagitlar', v, 'kurar', v_rol in ('bas', 'yonetici'),
    'anahtar', (select jsonb_build_object('imza', a.imza, 'gizli', a.gizli, 'tuz', a.tuz, 'iv', a.iv, 'tur', a.tur, 'zaman', a.zaman) from public.umal_zk_anahtar a));
end $$;
create function public.umal_zk_ac(p_anahtar text, p_tur text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); r public.umal_zk_kagit;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  update public.umal_zk_kagit k set acan = (case when jsonb_array_length(k.acan) >= 50 then k.acan - 0 else k.acan end) || jsonb_build_array(jsonb_build_object('kim', e, 'z', extract(epoch from now())::bigint))
   where k.anahtar = p_anahtar and k.tur = p_tur and k.silinecek > now() returning * into r;
  if r.anahtar is null then return jsonb_build_object('ok', false, 'hata', 'Kâğıt bulunamadı ya da sınav günü geçtiği için silindi.'); end if;
  return jsonb_build_object('ok', true, 'surum', r.surum, 'dosya', r.dosya, 'imza', r.imza, 'iv', r.iv, 'sarili', r.sarili, 'veri', translate(encode(r.veri, 'base64'), E'\n', ''));
end $$;
create function public.umal_zk_anahtar_kur(p_imza text, p_acik text, p_gizli text, p_tuz text, p_iv text, p_tur integer, p_yenile boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); n integer := 0;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici') then return jsonb_build_object('ok', false, 'hata', 'Basım parolasını yalnız idare kurabilir.'); end if;
  if length(coalesce(p_acik, '')) not between 300 and 2000 or length(coalesce(p_gizli, '')) not between 1000 and 6000 or length(coalesce(p_imza, '')) not between 8 and 40
     or length(coalesce(p_tuz, '')) < 20 or length(coalesce(p_iv, '')) <> 16 or coalesce(p_tur, 0) < 300000 then return jsonb_build_object('ok', false, 'hata', 'Anahtar eksik geldi.'); end if;
  perform pg_advisory_xact_lock(hashtext('umal_zk_kagit'));
  if exists (select 1 from public.umal_zk_anahtar) then
    if not coalesce(p_yenile, false) then return jsonb_build_object('ok', false, 'neden', 'var', 'hata', 'Basım parolası az önce başka bir idareci tarafından kuruldu.'); end if;
    delete from public.umal_zk_kagit where true; get diagnostics n = row_count;
    delete from public.umal_zk_anahtar where true;
  end if;
  insert into public.umal_zk_anahtar (imza, acik, gizli, tuz, iv, tur, kuran) values (p_imza, p_acik, p_gizli, p_tuz, p_iv, p_tur, e);
  return jsonb_build_object('ok', true, 'silinen', n);
end $$;

revoke all on function public.umal_zk_ac(text, text), public.umal_zk_yukle(text, text, text, integer, text, text, text, text), public.umal_zk_anahtar_kur(text, text, text, text, text, integer, boolean) from public, anon;
grant execute on function public.umal_zk_ac(text, text), public.umal_zk_yukle(text, text, text, integer, text, text, text, text), public.umal_zk_anahtar_kur(text, text, text, text, text, integer, boolean) to authenticated;
commit;
