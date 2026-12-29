-- 20261229160000_umal_zumre_kagit.sql geri alma. Yüklenmiş kâğıtlar da silinir; kâğıtlar eskisi gibi bilgisayardan elle yüklenir.
begin;
select cron.unschedule(jobid) from cron.job where jobname = 'umal-zumre-kagit-sil';
drop trigger if exists umal_zk_ad_notu on public.umal_ogretmenler;
drop function if exists public.umal__zk_ad_notu();
drop function if exists public.umal_zk_benim(), public.umal_zk_yukle(text, text, text, integer, text, text, text, text), public.umal_zk_hazir(date), public.umal_zk_ac(text, text), public.umal_zk_kilit(text, jsonb), public.umal_zk_anahtar_kur(text, text, text, text, text, integer, boolean);
drop function if exists public.umal__zk_temizle(), public.umal__zk_basildi(text, text), public.umal__zk_turler(text), public.umal__zk_hesap(text), public.umal__zk_baskan(text), public.umal__zk_silinecek(text);
drop table if exists public.umal_zk_kagit, public.umal_zk_anahtar, public.umal_zk_ad_notu;
commit;
