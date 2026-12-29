-- 29 Aralık 2026 (Ahmet: "Açığı kapat, yayınla"): kendi kaydolan öğretmen, Kurucu ya da idare onaylayana kadar öğretmen yetkisi almaz.
-- Neden: K-960'tan beri, adı ders programında geçen ve henüz üye olmayan bir öğretmenin adıyla kaydolan herkes, yalnız kendi e-postasını
-- doğrulayarak onaysız öğretmen oluyordu (umal_ogretmenler.ekleyen = 'kayit-oto').
-- Değişen: yalnız umal_ogretmen_kayit_tamamla. Artık umal_ogretmenler'e yazmaz; istek umal_erisim_talep'te bekler, Öğretmenler ekranındaki
-- "Erişim istekleri" kartında "Onayla" ile eklenir (ekran zaten var, idareye de açık).
-- Değişmeyen: karekodla ekleme (umal_kurulum_gir), bütün mevcut üyeler, 'kayit-oto' ile girmiş eski hesaplar ve onların "Tanıyorum" listesi.
-- Tablo, politika ve yetki (grant) değişmez. Geri alma: 20261229180000_umal_kayit_onayli_GERIAL.sql
create or replace function public.umal_ogretmen_kayit_tamamla(p_ad text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare e text := lower(coalesce(auth.jwt() ->> 'email', '')); a text := btrim(regexp_replace(coalesce(p_ad, ''), '\s+', ' ', 'g'));
begin
  if e = '' then return jsonb_build_object('ok', false, 'hata', 'Oturum yok'); end if;
  if exists (select 1 from auth.users u where lower(u.email) = e and u.email_confirmed_at is null) then return jsonb_build_object('ok', false, 'hata', 'E-posta doğrulanmamış'); end if;
  if public.umal_benim_rolum() is not null then return jsonb_build_object('ok', true, 'onay', true); end if;   -- zaten üye (idare önceden eklemiş ya da onaylamış)
  if length(a) >= 5 and position(' ' in a) > 0 and (select count(*) from public.umal_erisim_talep) < 400 then   -- istek ilk adımda yazılamadıysa burada yazılır
    insert into public.umal_erisim_talep (eposta, ad) values (e, left(a, 80)) on conflict (eposta) do nothing;
  end if;
  return jsonb_build_object('ok', true, 'onay', false);
end $function$;
