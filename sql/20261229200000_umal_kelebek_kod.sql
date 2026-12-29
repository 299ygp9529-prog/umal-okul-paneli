-- 29 Aralık 2026: Basım parolası kalkar; Kelebek sınav çıktıları ekranı telefona bildirimle gelen kodla açılır
-- (Ahmet: "parolayı ne gerek var … sen o bildirimli sistemi kursana").
-- UYGULANDI: 29 Aralık 2026 18.19 TSİ (Ahmet: "Yayınla"). Geri alma: 20261229200000_umal_kelebek_kod_GERIAL.sql
--
-- Başkan yükler, idare ve baskı görevlisi kendi hesabıyla açar; kurulum yok. PDF yine başkanın cihazında, dosyaya özel anahtarla kilitlenir.
-- O anahtar sunucuda, Supabase Vault'taki ana anahtarla kilitli durur; yalnız umal_zk_ac ile bas / yonetici / baski rolüne, kilit başladıysa yalnız kodla açılmış oturuma verilir.
-- Ana anahtar burada rastgele üretilir, hiçbir dosyada ve yedekte açık hâliyle bulunmaz.
begin;

do $$ begin   -- parolalı sürümle kilitlenmiş kâğıt varsa sunucu onu çeviremez: durur, hiçbir şey değişmez
  if exists (select 1 from public.umal_zk_kagit) then raise exception 'Parolalı sürümle yüklenmiş kâğıt var; önce onlar basılmalı ya da başkanlar yeniden yüklemeli.'; end if;
end $$;

drop function public.umal_zk_anahtar_kur(text, text, text, text, text, integer, boolean);
drop function public.umal_zk_yukle(text, text, text, integer, text, text, text, text);
drop function public.umal_zk_ac(text, text);
drop table public.umal_zk_anahtar;
alter table public.umal_zk_kagit drop column imza, drop column sarili, add column kod bytea not null;   -- dosyanın anahtarı, ana anahtarla kilitli

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'base64'), 'umal_zk_ana', 'Zümre sınav kâğıtlarının ana anahtarı; silinirse yüklenmiş kâğıtlar açılamaz');

create function public.umal__zk_sar(p bytea) returns bytea language plpgsql security definer set search_path = '' as $$
declare a text;
begin
  select d.decrypted_secret into a from vault.decrypted_secrets d where d.name = 'umal_zk_ana';
  if a is null or p is null then raise exception 'Kâğıt anahtarı hazırlanamadı'; end if;
  return extensions.pgp_sym_encrypt_bytea(p, a, 'cipher-algo=aes256');
end $$;
create function public.umal__zk_coz(p bytea) returns bytea language plpgsql security definer set search_path = '' as $$
declare a text;
begin
  select d.decrypted_secret into a from vault.decrypted_secrets d where d.name = 'umal_zk_ana';
  if a is null or p is null then raise exception 'Kâğıt anahtarı açılamadı'; end if;
  return extensions.pgp_sym_decrypt_bytea(p, a);
end $$;


-- ==================================================================== Telefona gelen kodla açılan ekran
-- Kelebek sınav çıktıları ekranı, telefondaki Atlas'a bildirimle gelen 6 haneli kodla açılır (Ahmet: "Kod telefondaki uygulama uygulamadan gelsin").
-- Kod hiçbir tabloda, istekte ya da günlükte açık durmaz: bildirim gönderilirken üretilir, yalnız mühürlü özeti saklanır.
-- Kurulduğunda kilit KAPALIDIR (zorunlu = false): ekran bugünkü gibi açılır. Kurucu telefonları onaylayıp kilidi kendisi başlatır.
create table public.umal_ks_ayar (tek boolean primary key default true check (tek), zorunlu boolean not null default false, kim text, zaman timestamptz not null default now());
insert into public.umal_ks_ayar default values;
create table public.umal_ks_telefon (eposta text not null, iz text not null, onaylayan text not null, zaman timestamptz not null default now(), primary key (eposta, iz));   -- iz: bildirim adresinin özeti
create table public.umal_ks_istek (
  id uuid primary key default gen_random_uuid(), eposta text not null, tur text not null check (tur in ('kod', 'yedek', 'dene')), hedef text,
  ozet bytea, zaman timestamptz not null default now(), bitis timestamptz not null, kullanildi boolean not null default false, veren text not null);
create index umal_ks_istek_kim on public.umal_ks_istek (eposta, zaman desc);
create table public.umal_ks_kisi (eposta text primary key, yanlis integer not null default 0, kilit timestamptz, yanlis_y integer not null default 0, kilit_y timestamptz);
create table public.umal_ks_oturum (ozet bytea primary key, eposta text not null, basla timestamptz not null default now(), son timestamptz not null default now());
alter table public.umal_ks_ayar enable row level security; alter table public.umal_ks_telefon enable row level security; alter table public.umal_ks_istek enable row level security;
alter table public.umal_ks_kisi enable row level security; alter table public.umal_ks_oturum enable row level security;
revoke all on public.umal_ks_ayar, public.umal_ks_telefon, public.umal_ks_istek, public.umal_ks_kisi, public.umal_ks_oturum from public, anon, authenticated;

create function public.umal__ks_ozet(p text) returns bytea language plpgsql security definer set search_path = '' as $$
declare a text;
begin
  select d.decrypted_secret into a from vault.decrypted_secrets d where d.name = 'umal_zk_ana';
  if a is null then raise exception 'Mühür anahtarı yok'; end if;
  return extensions.hmac(convert_to(p, 'UTF8'), convert_to(a, 'UTF8'), 'sha256');
end $$;
create function public.umal__ks_rakam(n integer) returns text language sql volatile set search_path = '' as $$
  select string_agg((get_byte(b, i) % 10)::text, '') from (select b from (select extensions.gen_random_bytes(64) b) z) y,
    lateral (select i from generate_series(0, 63) i where get_byte(y.b, i) < 250 order by i limit n) s $$;
create function public.umal__ks_iz(p_endpoint text) returns text language sql immutable set search_path = '' as $$ select encode(extensions.digest(p_endpoint, 'sha256'), 'hex') $$;
create function public.umal__ks_kisiler() returns table (eposta text, rol text) language sql stable security definer set search_path = '' as $$
  select 'fehmicam@gmail.com'::text, 'bas'::text
  union select lower(y.eposta), y.rol from public.umal_yoneticiler y where y.rol in ('bas', 'yonetici') and lower(y.eposta) <> 'fehmicam@gmail.com'
  union select lower(g.eposta), g.gorev from public.umal_gorevli g where g.gorev = 'baski' $$;
-- Kod gidebilecek telefonlar: onaylı ve bildirimi hâlâ açık (yalnız iPhone ve Android; bilgisayara kod gitmez)
create function public.umal__ks_hedef(p_eposta text) returns table (id bigint, endpoint text, p256dh text, auth text, cihaz text) language sql stable security definer set search_path = '' as $$
  select a.id, a.endpoint, a.p256dh, a.auth, a.cihaz from public.umal_push_abone a join public.umal_ks_telefon t on t.eposta = a.no and t.iz = public.umal__ks_iz(a.endpoint)
   where a.kim = 'personel' and a.no = p_eposta and a.cihaz in ('iOS', 'Android') $$;
create function public.umal__ks_gecerli(p_eposta text, p_oturum text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(length(p_oturum) = 64 and p_eposta <> '' and exists (select 1 from public.umal_ks_oturum o
    where o.ozet = extensions.digest(p_oturum, 'sha256') and o.eposta = p_eposta and o.son > now() - interval '5 minutes' and o.basla > now() - interval '12 hours'), false) $$;

-- Ekran açılırken: kilit var mı, telefonum hazır mı
create function public.umal_ks_durum() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum();
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  return jsonb_build_object('ok', true, 'rol', v_rol, 'zorunlu', (select a.zorunlu from public.umal_ks_ayar a),
    'telefon', case when exists (select 1 from public.umal__ks_hedef(e)) then 'hazir'
                    when exists (select 1 from public.umal_push_abone a where a.kim = 'personel' and a.no = e and a.cihaz in ('iOS', 'Android')) then 'onaybekliyor' else 'yok' end);
end $$;

-- Kod iste: telefona bildirim gider. 30 saniyede bir, saatte en çok 20.
create function public.umal_ks_iste() returns jsonb language plpgsql security definer set search_path = '' as $$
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
  insert into public.umal_ks_istek (eposta, tur, bitis, veren) values (e, 'kod', now() + interval '3 minutes', e) returning id into v_id;
  perform public.umal__push_cagir(jsonb_build_object('tur', 'kod', 'id', v_id));   -- kodun kendisi burada yoktur
  return jsonb_build_object('ok', true, 'yeni', true, 'telefon', v_tel, 'sure', 180, 'bekle', 30);
end $$;

-- Bildirimi gönderen atlas-bildirim işlevi çağırır (umal__push_hazirla üzerinden): kod şimdi üretilir, özeti saklanır, kendisi yalnız telefona gider
create function public.umal__push_kod(g jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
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
  b := 'Kelebek sınav kodunuz: ' || left(k, 3) || ' ' || right(k, 3); m := 'Üç dakika geçerli. Siz istemediyseniz kimseye söylemeyin.';
  return coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'endpoint', h.endpoint, 'p256dh', h.p256dh, 'auth', h.auth,
      'yuk', jsonb_build_object('baslik', b, 'metin', m, 'url', '/', 'tag', 'ks-kod', 'acil', true))) from public.umal__ks_hedef(i.eposta) h), '[]'::jsonb);
end $$;

-- Kodu yaz: 6 hane telefondan gelen, 8 hane kurucunun verdiği yedek. Doğruysa bu sekmeye özel açık oturum döner.
create function public.umal_ks_ac(p_kod text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); c text := regexp_replace(coalesce(p_kod, ''), '\D', '', 'g');
  k public.umal_ks_kisi; i public.umal_ks_istek; yed boolean; j text;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if length(c) not in (6, 8) then return jsonb_build_object('ok', false, 'neden', 'eksik'); end if;
  yed := length(c) = 8;
  insert into public.umal_ks_kisi (eposta) values (e) on conflict do nothing;
  select * into k from public.umal_ks_kisi x where x.eposta = e for update;
  if (case when yed then k.kilit_y else k.kilit end) > now() then
    return jsonb_build_object('ok', false, 'neden', 'kilit', 'kalan', ceil(extract(epoch from (case when yed then k.kilit_y else k.kilit end) - now()))); end if;
  select * into i from public.umal_ks_istek x where x.eposta = e and x.tur = case when yed then 'yedek' else 'kod' end and not x.kullanildi and x.bitis > now() and x.ozet is not null order by x.zaman desc limit 1;
  if i.id is null and not yed then return jsonb_build_object('ok', false, 'neden', 'sure'); end if;
  if i.id is null or i.ozet <> public.umal__ks_ozet(i.tur || '|' || i.id || '|' || c) then
    if yed then update public.umal_ks_kisi x set yanlis_y = case when x.yanlis_y >= 4 then 0 else x.yanlis_y + 1 end, kilit_y = case when x.yanlis_y >= 4 then now() + interval '15 minutes' end where x.eposta = e;
    else update public.umal_ks_kisi x set yanlis = case when x.yanlis >= 4 then 0 else x.yanlis + 1 end, kilit = case when x.yanlis >= 4 then now() + interval '15 minutes' end where x.eposta = e;
      if k.yanlis >= 4 then update public.umal_ks_istek x set bitis = now() where x.id = i.id; end if; end if;
    if (case when yed then k.yanlis_y else k.yanlis end) >= 4 then return jsonb_build_object('ok', false, 'neden', 'kilit', 'kalan', 900); end if;
    return jsonb_build_object('ok', false, 'neden', 'yanlis', 'hak', 4 - (case when yed then k.yanlis_y else k.yanlis end));
  end if;
  update public.umal_ks_istek x set kullanildi = true where x.id = i.id;
  update public.umal_ks_kisi x set yanlis = 0, yanlis_y = 0, kilit = null, kilit_y = null where x.eposta = e;
  j := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.umal_ks_oturum (ozet, eposta) values (extensions.digest(j, 'sha256'), e);
  return jsonb_build_object('ok', true, 'oturum', j);
end $$;
create function public.umal_ks_yasat(p_oturum text) returns jsonb language plpgsql security definer set search_path = '' as $$   -- ekran kullanılırken dakikada en çok bir kez
declare e text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if not public.umal__ks_gecerli(e, p_oturum) then return jsonb_build_object('ok', false); end if;
  update public.umal_ks_oturum o set son = now() where o.ozet = extensions.digest(p_oturum, 'sha256'); return jsonb_build_object('ok', true);
end $$;
create function public.umal_ks_kilitle(p_oturum text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin delete from public.umal_ks_oturum o where o.ozet = extensions.digest(coalesce(p_oturum, ''), 'sha256'); return jsonb_build_object('ok', true); end $$;

-- ---------- Yalnız kurucu: telefon onayı, yedek kod, kilidi başlat / durdur
create function public.umal_ks_telefonlar() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  return jsonb_build_object('ok', true, 'zorunlu', (select a.zorunlu from public.umal_ks_ayar a), 'kisiler', (select jsonb_agg(jsonb_build_object('eposta', k.eposta, 'rol', k.rol,
      'ad', (select o.ad from public.umal_ogretmenler o where lower(o.eposta) = k.eposta limit 1),
      'telefonlar', coalesce((select jsonb_agg(jsonb_build_object('iz', public.umal__ks_iz(a.endpoint), 'cihaz', case a.cihaz when 'iOS' then 'iPhone' else a.cihaz end, 'son', a.son,
          'onayli', exists (select 1 from public.umal_ks_telefon t where t.eposta = k.eposta and t.iz = public.umal__ks_iz(a.endpoint))) order by a.son desc)
        from public.umal_push_abone a where a.kim = 'personel' and a.no = k.eposta and a.cihaz in ('iOS', 'Android')), '[]'::jsonb))
      order by case k.rol when 'bas' then 0 when 'yonetici' then 1 else 2 end, k.eposta) from public.umal__ks_kisiler() k));
end $$;
create function public.umal_ks_telefon_yaz(p_eposta text, p_iz text, p_onay boolean, p_oturum text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); h text := lower(coalesce(p_eposta, '')); ilk boolean;
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  -- İlk telefon kurucunun kendisininkidir ve kodsuz onaylanır; sonrası kurucunun telefonuna gelen kodu ister (açık bilgisayardan telefon eklenemesin)
  ilk := p_onay and h = e and not exists (select 1 from public.umal_ks_telefon t);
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
create function public.umal_ks_dene(p_eposta text, p_iz text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text := lower(coalesce(p_eposta, '')); v_id uuid;
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if not exists (select 1 from public.umal__ks_kisiler() k where k.eposta = h) then return jsonb_build_object('ok', false, 'hata', 'Kişi bulunamadı.'); end if;
  if exists (select 1 from public.umal_ks_istek i where i.eposta = h and i.tur = 'dene' and i.zaman > now() - interval '15 seconds') then return jsonb_build_object('ok', false, 'hata', 'Az önce gönderildi; birkaç saniye bekleyin.'); end if;
  insert into public.umal_ks_istek (eposta, tur, hedef, bitis, veren) values (h, 'dene', p_iz, now() + interval '3 minutes', lower(auth.jwt() ->> 'email')) returning id into v_id;
  perform public.umal__push_cagir(jsonb_build_object('tur', 'kod', 'id', v_id)); return jsonb_build_object('ok', true);
end $$;
create function public.umal_ks_yedek(p_eposta text, p_oturum text) returns jsonb language plpgsql security definer set search_path = '' as $$   -- bir kişilik, bir kullanımlık, 24 saat
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); h text := lower(coalesce(p_eposta, '')); k text := public.umal__ks_rakam(8); v uuid := gen_random_uuid();
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if not public.umal__ks_gecerli(e, p_oturum) then return jsonb_build_object('ok', false, 'neden', 'oturum'); end if;
  if not exists (select 1 from public.umal__ks_kisiler() x where x.eposta = h) then return jsonb_build_object('ok', false, 'hata', 'Kişi bulunamadı.'); end if;
  update public.umal_ks_istek i set bitis = now() where i.eposta = h and i.tur = 'yedek' and i.bitis > now();
  insert into public.umal_ks_istek (id, eposta, tur, ozet, bitis, veren) values (v, h, 'yedek', public.umal__ks_ozet('yedek|' || v || '|' || k), now() + interval '24 hours', e);
  return jsonb_build_object('ok', true, 'kod', k);
end $$;
create function public.umal_ks_zorunlu(p_acik boolean, p_oturum text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if coalesce(public.umal_benim_rolum(), '') <> 'bas' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if not public.umal__ks_gecerli(e, p_oturum) then return jsonb_build_object('ok', false, 'neden', 'oturum'); end if;
  update public.umal_ks_ayar a set zorunlu = coalesce(p_acik, false), kim = e, zaman = now() where a.tek; return jsonb_build_object('ok', true);
end $$;

-- Var olan bildirim dağıtıcısına tek satır eklenir; geri kalanı canlıdaki hâliyle, harfi harfine kalır
do $$ declare d text := pg_get_functiondef('public.umal__push_hazirla(jsonb)'::regprocedure); a text := '  elsif tur = ''giris'' then'; nl text := case when position(E'\r\n' in d) > 0 then E'\r\n' else E'\n' end; begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 or position('umal__push_kod' in d) > 0 then raise exception 'umal__push_hazirla beklenen hâlde değil'; end if;
  execute replace(d, a, '  elsif tur = ''kod'' then' || nl || '    return public.umal__push_kod(g);' || nl || a);
end $$;

-- ==================================================================== Sınav kâğıtları
-- Zümre başkanı: benim sınavlarım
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
  return jsonb_build_object('ok', true, 'sinavlar', v, 'yol', 2);
end $$;

-- Zümre başkanı: şifreli kâğıdı yükle ya da basılmadan önce değiştir
create function public.umal_zk_yukle(p_anahtar text, p_tur text, p_dosya text, p_sayfa integer, p_iv text, p_kod text, p_veri text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); v bytea; v_kod bytea; v_ad text; r public.umal_zk_kagit;
begin
  if v_rol is null or v_rol = 'baski' or e = '' then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  if coalesce(p_anahtar, '') !~ '^kelebek_\d{4}-\d{2}-\d{2}_\d{1,2}$' then return jsonb_build_object('ok', false, 'hata', 'Sınav bulunamadı'); end if;
  v_ad := public.umal__zk_baskan(split_part(p_tur, '|', 1));
  if v_ad is null or public.umal__zk_hesap(v_ad) is distinct from e then return jsonb_build_object('ok', false, 'hata', 'Bu dersin zümre başkanı olarak görünmüyorsunuz.'); end if;
  if public.umal__zk_silinecek(p_anahtar) <= now() or not exists (select 1 from public.umal__zk_turler(replace(p_anahtar, '_', '\_')) t where t.tur = p_tur) then
    return jsonb_build_object('ok', false, 'hata', 'Bu sınav Kelebek planında yok ya da günü geçti.'); end if;
  if length(coalesce(p_veri, '')) not between 100 and 7000000 or length(coalesce(p_iv, '')) <> 16 or coalesce(p_kod, '') !~ '^[A-Za-z0-9+/]{43}=$'
     or coalesce(p_sayfa, 0) not between 1 and 40 then return jsonb_build_object('ok', false, 'hata', 'Dosya çok büyük ya da eksik geldi (en çok 5 MB).'); end if;
  v := decode(p_veri, 'base64'); v_kod := public.umal__zk_sar(decode(p_kod, 'base64'));
  if length(v) > 5 * 1024 * 1024 + 16 then return jsonb_build_object('ok', false, 'hata', 'Dosya 5 MB''tan büyük.'); end if;
  perform pg_advisory_xact_lock(hashtext('umal_zk_kagit'));
  if public.umal__zk_basildi(p_anahtar, p_tur) then return jsonb_build_object('ok', false, 'neden', 'basildi', 'hata', 'Bu kâğıdın basımı başladı; artık değiştirilemez. Baskı görevlisine haber verin.'); end if;
  if (select coalesce(sum(k.boyut), 0) from public.umal_zk_kagit k where (k.anahtar, k.tur) <> (p_anahtar, p_tur)) + length(v) > 100 * 1024 * 1024 then
    return jsonb_build_object('ok', false, 'hata', 'Kâğıtlar için ayrılan yer doldu; dosyayı baskı görevlisine elden verin.'); end if;
  insert into public.umal_zk_kagit as k (anahtar, tur, dosya, sayfa, boyut, iv, kod, veri, yukleyen, yukleyen_ad, silinecek)
  values (p_anahtar, p_tur, left(coalesce(nullif(btrim(p_dosya), ''), 'kagit.pdf'), 120), p_sayfa, length(v), p_iv, v_kod, v, e, v_ad, public.umal__zk_silinecek(p_anahtar))
  on conflict (anahtar, tur) do update set surum = k.surum + 1, dosya = excluded.dosya, sayfa = excluded.sayfa, boyut = excluded.boyut, iv = excluded.iv,
     kod = excluded.kod, veri = excluded.veri, yukleyen = excluded.yukleyen, yukleyen_ad = excluded.yukleyen_ad, zaman = now(), acan = '[]'::jsonb
   where k.basim is null and k.surum < 50
  returning * into r;
  if r.anahtar is null then return jsonb_build_object('ok', false, 'neden', 'basildi', 'hata', 'Bu kâğıdın basımı başladı; artık değiştirilemez. Baskı görevlisine haber verin.'); end if;
  return jsonb_build_object('ok', true, 'kagit', jsonb_build_object('surum', r.surum, 'dosya', r.dosya, 'sayfa', r.sayfa, 'boyut', r.boyut, 'zaman', r.zaman));
end $$;

-- Baskı görevlisi ve idare: o günün hazır kâğıtları ve başkanları (dosyasız)
create or replace function public.umal_zk_hazir(p_tarih date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_rol text := public.umal_benim_rolum(); v jsonb;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  with d as materialized (select * from public.umal__zk_turler('kelebek\_' || to_char(p_tarih, 'YYYY-MM-DD') || '\_%')),
       b as materialized (select x.ders, public.umal__zk_baskan(x.ders) ad from (select distinct d.ders from d) x),
       h as materialized (select b.ders, b.ad, b.ad is not null and public.umal__zk_hesap(b.ad) is not null hesap from b)
  select coalesce(jsonb_agg(jsonb_build_object('anahtar', d.anahtar, 'tur', d.tur, 'baskan', h.ad, 'hesap', h.hesap,
           'kagit', case when k.anahtar is null then null else jsonb_build_object('surum', k.surum, 'dosya', k.dosya, 'sayfa', k.sayfa, 'boyut', k.boyut, 'zaman', k.zaman, 'ad', k.yukleyen_ad) end)), '[]'::jsonb) into v
    from d join h on h.ders = d.ders left join public.umal_zk_kagit k on k.anahtar = d.anahtar and k.tur = d.tur and k.silinecek > now();
  return jsonb_build_object('ok', true, 'kagitlar', v, 'yol', 2);
end $$;

-- Kapı: kâğıdın anahtarı verilmeden hemen önce sorulan tek yer. null = geç; metin = kullanıcıya gösterilecek engel.
create function public.umal__zk_kapi(p_eposta text, p_oturum text) returns text language sql stable security definer set search_path = '' as $$
  select case when (select a.zorunlu from public.umal_ks_ayar a) is distinct from false and not public.umal__ks_gecerli(p_eposta, p_oturum) then 'Ekran kilitli. Telefonunuza gelen kodla yeniden açın.' end $$;

-- Baskı görevlisi ve idare: şifreli dosyayı ve anahtarını al (kim, ne zaman aldı yazılır)
create function public.umal_zk_ac(p_anahtar text, p_tur text, p_oturum text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); v_rol text := public.umal_benim_rolum(); v_kapi text; r public.umal_zk_kagit;
begin
  if v_rol is null or v_rol not in ('bas', 'yonetici', 'baski') then return jsonb_build_object('ok', false, 'hata', 'Yetkisiz'); end if;
  v_kapi := public.umal__zk_kapi(e, p_oturum); if v_kapi is not null then return jsonb_build_object('ok', false, 'neden', 'kapi', 'hata', v_kapi); end if;
  update public.umal_zk_kagit k set acan = (case when jsonb_array_length(k.acan) >= 50 then k.acan - 0 else k.acan end) || jsonb_build_array(jsonb_build_object('kim', e, 'z', extract(epoch from now())::bigint))
   where k.anahtar = p_anahtar and k.tur = p_tur and k.silinecek > now() returning * into r;
  if r.anahtar is null then return jsonb_build_object('ok', false, 'hata', 'Kâğıt bulunamadı ya da sınav günü geçtiği için silindi.'); end if;
  return jsonb_build_object('ok', true, 'surum', r.surum, 'dosya', r.dosya, 'iv', r.iv, 'kod', encode(public.umal__zk_coz(r.kod), 'base64'), 'veri', translate(encode(r.veri, 'base64'), E'\n', ''));
end $$;

revoke all on function public.umal__ks_ozet(text), public.umal__ks_rakam(integer), public.umal__ks_iz(text), public.umal__ks_kisiler(), public.umal__ks_hedef(text), public.umal__ks_gecerli(text, text), public.umal__push_kod(jsonb) from public, anon, authenticated;
revoke all on function public.umal_ks_durum(), public.umal_ks_iste(), public.umal_ks_ac(text), public.umal_ks_yasat(text), public.umal_ks_kilitle(text), public.umal_ks_telefonlar(), public.umal_ks_telefon_yaz(text, text, boolean, text), public.umal_ks_dene(text, text), public.umal_ks_yedek(text, text), public.umal_ks_zorunlu(boolean, text) from public, anon;
grant execute on function public.umal_ks_durum(), public.umal_ks_iste(), public.umal_ks_ac(text), public.umal_ks_yasat(text), public.umal_ks_kilitle(text), public.umal_ks_telefonlar(), public.umal_ks_telefon_yaz(text, text, boolean, text), public.umal_ks_dene(text, text), public.umal_ks_yedek(text, text), public.umal_ks_zorunlu(boolean, text) to authenticated;
revoke all on function public.umal_zk_ac(text, text, text) from public, anon;
grant execute on function public.umal_zk_ac(text, text, text) to authenticated;
revoke all on function public.umal__zk_sar(bytea), public.umal__zk_coz(bytea), public.umal__zk_kapi(text, text) from public, anon, authenticated;
revoke all on function public.umal_zk_yukle(text, text, text, integer, text, text, text) from public, anon;
grant execute on function public.umal_zk_yukle(text, text, text, integer, text, text, text) to authenticated;

do $$ declare x bytea := extensions.gen_random_bytes(32); begin   -- kilit gerçekten çalışıyor mu; çalışmıyorsa hiçbir şey değişmez
  if public.umal__zk_coz(public.umal__zk_sar(x)) is distinct from x then raise exception 'Vault denetimi geçmedi'; end if;
end $$;
commit;
