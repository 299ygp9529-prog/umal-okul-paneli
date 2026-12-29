-- Geri alma: önce panelin eski sürümüne dönülür, sonra bu çalıştırılır. Öğrencilerin işaretleri silinmez.
drop function if exists public.umal_ogrenci_odev_toplu(text, text, bigint, jsonb);
