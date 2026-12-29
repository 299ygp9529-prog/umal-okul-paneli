-- 29 Aralık 2026: Zümre başkanı ortak sınav kâğıdını (PDF) kendi cihazından yükler; kâğıt cihazda şifrelenir.
-- 29 Aralık 2026 17.13'te çalıştırıldı (Ahmet: "Açığı kapat, yayınla"). Geri alma: 20261229160000_umal_zumre_kagit_GERIAL.sql
--
-- Sunucuda duranlar: şifreli dosya, yalnız basım parolasıyla açılan kâğıt anahtarı, dosya adı, sayfa sayısı, yükleyen, zaman.
-- Sunucuda DURMAYANLAR: kâğıdın açık hâli ve basım parolası.
-- Yetki listesi yeni değildir: umal_ayarlar 'zumre_baskanlari' (Senaryolar tablosundaki "Zümre başkanı" sütunu) kullanılır.
-- Kelebek planlarına (kelebek_*) yalnız bakılır, hiçbir şey yazılmaz.
begin;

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
create table public.umal_zk_kagit (
  anahtar text not null,       -- kelebek_<tarih>_<ders no>
  tur text not null,           -- <ders>|<seviye>
  surum integer not null default 1,
  dosya text not null,
  sayfa integer not null,
  boyut integer not null,
  imza text not null,          -- hangi anahtarla kilitlendi
  iv text not null,
  sarili text not null,        -- bu dosyanın tek kullanımlık anahtarı, açık anahtarla kilitli
  veri bytea not null,         -- şifreli dosya
  yukleyen text not null,
  yukleyen_ad text not null,
  zaman timestamptz not null default now(),
  silinecek timestamptz not null,
  basim timestamptz,
  acan jsonb not null default '[]'::jsonb,
  primary key (anahtar, tur)
);
-- Öğretmen panelde adını kendisi değiştirebiliyor. Başkanın adını alan başka bir üye başkan sayılmasın diye, kendi adını değiştirenler
-- burada not edilir. Ad değiştirme aynen çalışır; not yalnız sınav kâğıdı yüklemede kullanılır ve eski adına dönünce kalkar.
create table public.umal_zk_ad_notu (
  eposta text primary key,
  ilk text not null,           -- değiştirmeden önceki ad
  zaman timestamptz not null default now()
);
alter table public.umal_zk_ad_notu enable row level security;
alter table public.umal_zk_kagit alter column veri set storage external;   -- şifreli veri sıkışmaz, boşuna denenmesin
alter table public.umal_zk_anahtar enable row level security;
alter table public.umal_zk_kagit enable row level security;
revoke all on public.umal_zk_anahtar, public.umal_zk_kagit, public.umal_zk_ad_notu from public, anon, authenticated;   -- yalnız aşağıdaki işlevlerle

-- Kelebek planının sınav günü saat 17.00 (Türkiye): kâğıt o saatte silinir
create function public.umal__zk_silinecek(p_anahtar text) returns timestamptz language sql stable set search_path = '' as $$
  select ((split_part(p_anahtar, '_', 2) || ' 17:00')::timestamp) at time zone 'Europe/Istanbul' $$;

-- Dersin zümre başkanı: listedeki ders adı sınav dersinin adında geçiyorsa; birden çoksa en uzunu (inkılap tarihi > tarih)
create function public.umal__zk_baskan(p_ders text) returns text language sql stable security definer set search_path = '' as $$
  select btrim(e.value) from public.umal_ayarlar a, jsonb_each_text(a.deger::jsonb) e
   where a.anahtar = 'zumre_baskanlari' and btrim(e.value) <> '' and length(public.umal__ad_norm(e.key)) >= 4
     and position(public.umal__ad_norm(e.key) in public.umal__ad_norm(p_ders)) > 0
   order by length(public.umal__ad_norm(e.key)) desc limit 1 $$;

create function public.umal__zk_ad_notu() returns trigger language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); eski text := case when tg_op = 'UPDATE' then coalesce(old.ad, '') else '' end;
begin
  begin
    if e <> '' and e = lower(new.eposta) and coalesce(public.umal_benim_rolum(), '') not in ('bas', 'yonetici') then   -- kendi adını kendisi yazdı
      if public.umal__ad_norm(new.ad) <> public.umal__ad_norm(eski) then
        insert into public.umal_zk_ad_notu (eposta, ilk) values (e, eski) on conflict (eposta) do nothing;
        delete from public.umal_zk_ad_notu n where n.eposta = e and public.umal__ad_norm(n.ilk) = public.umal__ad_norm(new.ad);
      end if;
    elsif e <> '' then delete from public.umal_zk_ad_notu n where n.eposta = lower(new.eposta);   -- adı Kurucu ya da idare yazdı: güvenilir
    end if;
  exception when others then null;   -- not tutulamazsa ad değiştirme ve öğretmen ekleme yine çalışır
  end;
  return null;
end $$;
create trigger umal_zk_ad_notu after insert or update of ad on public.umal_ogretmenler for each row execute function public.umal__zk_ad_notu();

-- Adın Atlas'taki hesabı. Aynı ad iki hesapta varsa hiçbiri (kime ait olduğu bilinemez).
-- Adını kendisi değiştiren ve onaysız girip idarenin henüz "Tanıyorum" demediği üye sayılmaz; idarenin yaptığı ad eşlemesi (ogretmen_esle) her zaman geçerlidir.
create function public.umal__zk_hesap(p_ad text) returns text language sql stable security definer set search_path = '' as $$
  with e as (select coalesce((select a.deger::jsonb from public.umal_ayarlar a where a.anahtar = 'ogretmen_esle'), '{}'::jsonb) m),
       h as (select lower(o.eposta) eposta from public.umal_ogretmenler o, e
              where public.umal__ad_norm(coalesce(e.m ->> lower(o.eposta), o.ad)) = public.umal__ad_norm(p_ad)
                and (e.m ? lower(o.eposta) or not exists (select 1 from public.umal_zk_ad_notu n where n.eposta = lower(o.eposta))
                     and not exists (select 1 from public.umal_kayit_oto k where lower(k.eposta) = lower(o.eposta) and not k.taninan)))
  select case when count(*) = 1 then min(eposta) end from h $$;

-- Bir oturumun (ya da bir günün) sınav kâğıtları: Kelebek planından, yalnız okuma
create function public.umal__zk_turler(p_desen text) returns table (anahtar text, tur text, ders text, n bigint) language sql stable security definer set search_path = '' as $$
  select p.anahtar, (r ->> 'ders') || '|' || coalesce(substring(r ->> 'sinif' from '^\d+'), ''), r ->> 'ders', count(*)
    from public.umal_ayarlar p, jsonb_each(p.deger::jsonb -> 'salonlar') s, jsonb_array_elements(s.value) r
   where p.anahtar like p_desen and p.anahtar ~ '^kelebek_\d{4}-\d{2}-\d{2}_\d+$'
     and to_date(split_part(p.anahtar, '_', 2), 'YYYY-MM-DD') >= (now() at time zone 'Europe/Istanbul')::date
   group by 1, 2, 3 $$;

-- Bu kâğıdın bulunduğu bir salon basılmış mı (elle yüklenen kâğıtla basım da sayılır)
create function public.umal__zk_basildi(p_anahtar text, p_tur text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.umal_ayarlar p, public.umal_ayarlar d, jsonb_each(p.deger::jsonb -> 'salonlar') s, jsonb_array_elements(s.value) r
     where p.anahtar = p_anahtar and d.anahtar = replace(p_anahtar, 'kelebek_', 'kbcikti_')
       and (d.deger::jsonb -> 'salonlar' -> s.key ->> 'basim') is not null
       and (r ->> 'ders') || '|' || coalesce(substring(r ->> 'sinif' from '^\d+'), '') = p_tur) $$;

-- Zümre başkanı: benim sınavlarım. Başkan olmayana boş döner ve planlara hiç bakmaz.
create function public.umal_zk_benim() returns jsonb language plpgsql stable security definer set search_path = '' as $$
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

-- Zümre başkanı: şifreli kâğıdı yükle ya da basılmadan önce değiştir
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

-- Baskı görevlisi ve idare: o günün hazır kâğıtları ve başkanları (dosyasız), parolayla açılacak kilitli anahtar
create function public.umal_zk_hazir(p_tarih date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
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

-- Baskı görevlisi ve idare: şifreli dosyayı indir (kim, ne zaman aldı yazılır)
create function public.umal_zk_ac(p_anahtar text, p_tur text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); r public.umal_zk_kagit;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  update public.umal_zk_kagit k set acan = (case when jsonb_array_length(k.acan) >= 50 then k.acan - 0 else k.acan end) || jsonb_build_array(jsonb_build_object('kim', e, 'z', extract(epoch from now())::bigint))
   where k.anahtar = p_anahtar and k.tur = p_tur and k.silinecek > now() returning * into r;
  if r.anahtar is null then return jsonb_build_object('ok', false, 'hata', 'Kâğıt bulunamadı ya da sınav günü geçtiği için silindi.'); end if;
  return jsonb_build_object('ok', true, 'surum', r.surum, 'dosya', r.dosya, 'imza', r.imza, 'iv', r.iv, 'sarili', r.sarili, 'veri', translate(encode(r.veri, 'base64'), E'\n', ''));
end $$;

-- Basımdan hemen önce: elimdeki kâğıtlar son hâli mi? Sonsa kilitlenir, başkan artık değiştiremez.
create function public.umal_zk_kilit(p_anahtar text, p_surumler jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_rol text := public.umal_benim_rolum(); v jsonb;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  perform pg_advisory_xact_lock(hashtext('umal_zk_kagit'));
  select jsonb_agg(s.key) into v from jsonb_each_text(coalesce(p_surumler, '{}'::jsonb)) s
    left join public.umal_zk_kagit k on k.anahtar = p_anahtar and k.tur = s.key where k.surum is distinct from s.value::integer;
  if v is not null then return jsonb_build_object('ok', false, 'neden', 'degisti', 'turler', v); end if;
  update public.umal_zk_kagit k set basim = coalesce(k.basim, now()) where k.anahtar = p_anahtar and p_surumler ? k.tur;
  return jsonb_build_object('ok', true);
end $$;

-- İdare: basım parolasını kur ya da yenile. Yenilenince eski parolayla kilitlenen kâğıtlar silinir (açılamazlar), başkanlar yeniden yükler.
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

create function public.umal__zk_temizle() returns integer language sql security definer set search_path = '' as $$
  with s as (delete from public.umal_zk_kagit where silinecek <= now() returning 1) select count(*)::integer from s $$;

revoke all on function public.umal__zk_silinecek(text), public.umal__zk_baskan(text), public.umal__zk_hesap(text), public.umal__zk_turler(text), public.umal__zk_basildi(text, text), public.umal__zk_temizle(), public.umal__zk_ad_notu() from public, anon, authenticated;
revoke all on function public.umal_zk_benim(), public.umal_zk_yukle(text, text, text, integer, text, text, text, text), public.umal_zk_hazir(date), public.umal_zk_ac(text, text), public.umal_zk_kilit(text, jsonb), public.umal_zk_anahtar_kur(text, text, text, text, text, integer, boolean) from public, anon;
grant execute on function public.umal_zk_benim(), public.umal_zk_yukle(text, text, text, integer, text, text, text, text), public.umal_zk_hazir(date), public.umal_zk_ac(text, text), public.umal_zk_kilit(text, jsonb), public.umal_zk_anahtar_kur(text, text, text, text, text, integer, boolean) to authenticated;

-- Her gün 17.05, 18.05 … (Türkiye): günü geçen kâğıtlar silinir. Silinecek kâğıt yoksa iş yapmaz.
select cron.schedule('umal-zumre-kagit-sil', '5 14-20 * * *', 'select public.umal__zk_temizle()');
commit;
