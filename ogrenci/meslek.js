// 17 Aralık 2026: Meslek Yolum (öğrenci sayfası).
// 25 Aralık 2026 (geliştirildi): 5 bölümlü anket — 36 ilgi sorusu (5'li ölçek), 12 "hangisi daha çok sen" ikilisi, 10 ders öz değerlendirmesi + hedef puan türü + okuma süresi,
// önem verilen 3 değer, 3 çalışma ortamı tercihi. Sonuç: 3 harfli Holland (RIASEC) kodu ve belirginlik, puan türü uyumu, 65 meslek için uyum yüzdesi ve gerekçesi.
// "Meslekleri tanı": SAY / EA / SÖZ / DİL meslek tanıtımı (ne yapar, bölüm, gelecek bilgisi). Gelecek bilgileri kaynaklıdır (WEF Future of Jobs 2025, WHO, UNESCO); diğer yorumlar Atlas ekibinindir.
// Sonuç yalnız öğrenciye görünür; öğrenci "rehberlik öğretmenimle paylaş" derse rehberliğe de görünür (varsayılan kapalı).
// Tam ekran katman; ek polling yok. Açılışta 1 sorgu (umal_meslek_benim), kayıtta 1 sorgu, paylaşım anahtarında 1 sorgu. Yarım kalan anket yalnız bu cihazda saklanır.
// Veritabanı aynı: ilgi (R..C, 0-100) eskisi gibi; ham cevaplar cevap = {v:2, a:'...'} olarak. Eski (v1) sonuçlar silinmez, görüntülenir.
(() => {
  'use strict';
  let O = null, A = null, mesgul = false, CEV = [], SIRA = 0, SON = null, PAYLAS = false, YIGIN = [], FILTRE = 'hepsi', TFILTRE = 'SAY';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TUR = {
    R: { ad: 'Uygulamacı', not: 'Elle, araçla, makineyle ve teknik işlerle uğraşmayı sever.', r: '#ffb454' },
    I: { ad: 'Araştırmacı', not: 'Merak eder, araştırır, problem çözer ve nedenini bulur.', r: '#22e8ff' },
    A: { ad: 'Yaratıcı', not: 'Üretmeyi, tasarlamayı ve özgün fikirler kurmayı sever.', r: '#d38cff' },
    S: { ad: 'Yardımsever', not: 'İnsanlarla çalışmayı, öğretmeyi ve destek olmayı sever.', r: '#3ef08a' },
    E: { ad: 'Girişimci', not: 'Yönetmeyi, ikna etmeyi ve bir şeyi başlatmayı sever.', r: '#ff7a8a' },
    C: { ad: 'Düzenli', not: 'Planlı, düzenli ve titiz işleri; sayı ve kayıtla çalışmayı sever.', r: '#8fb8ff' }
  };
  const SIRALI = ['R', 'I', 'A', 'S', 'E', 'C'];
  // Bölüm 1: 6'şar ilgi sorusu (0 hiç … 4 çok fazla)
  const ILGI = {
    R: ['Bir aleti, makineyi ya da elektronik cihazı söküp nasıl çalıştığına bakmak', 'Elle bir şey yapmak: maket, tamir, ahşap ya da devre', 'Açık havada, arazide ya da atölyede çalışmak', 'Araç, robot ya da drone gibi şeylerle uğraşmak', 'Bozulan bir cihazın arızasını bulup gidermek', 'Bir düzeneği ya da yapıyı parça parça kurmak'],
    I: ['Bir olayın ya da sorunun nedenini deney ve araştırmayla bulmak', 'Zor bir matematik ya da mantık problemini uzun uzun çözmeye çalışmak', 'Bilim, uzay ya da teknoloji hakkında okumak ve izlemek', 'Veriye bakıp bir kural ya da örüntü bulmak', 'İnsan vücudunun ve hastalıkların nasıl işlediğini öğrenmek', 'Bir bilgisayar programının nasıl çalıştığını çözmek'],
    A: ['Resim, müzik, yazı ya da video gibi kendi işlerimi üretmek', 'Bir şeyin görünüşünü ya da tasarımını daha güzel hâle getirmek', 'Hikâye, senaryo ya da oyun fikri kurmak', 'Farklı ve özgün bir şey denemek, kuralları esnetmek', 'Bir odanın ya da mekânın düzenini tasarlamak', 'Fotoğraf ya da film çekip kurgulamak'],
    S: ['Bir arkadaşıma konuyu anlatıp öğrenmesine yardım etmek', 'Üzgün birini dinleyip ona destek olmak', 'Grupla çalışmak ve başkalarının sorunlarıyla ilgilenmek', 'Gönüllü olup topluma ya da hayvanlara yararlı olmak', 'Hasta ya da yaşlı birine bakıp iyileşmesine yardım etmek', 'Küçük çocuklarla vakit geçirip onlara bir şey öğretmek'],
    E: ['Bir grubu yönetmek ya da bir etkinliği baştan sona organize etmek', 'İnsanları bir fikre ikna etmek, sunum ya da konuşma yapmak', 'Kendi işimi kurmak ya da bir ürünü satmak', 'Yarışmalı bir ortamda hedef koyup kazanmaya çalışmak', 'Bir tartışmada bir tarafı savunup haklılığını göstermek', 'Bir ekibe görev dağıtıp sonuçtan sorumlu olmak'],
    C: ['Bir tabloyu, listeyi ya da dosyayı düzenli ve eksiksiz tutmak', 'Planı ve programı belli, kuralları net işler yapmak', 'Hesap, bütçe ya da kayıtlarla uğraşmak', 'Bir işi adım adım, hatasız tamamlamak', 'Bir metindeki ya da belgedeki hataları bulup düzeltmek', 'Bir kuralın ya da yönetmeliğin ayrıntılarını öğrenip uygulamak']
  };
  // Bölüm 2: 12 ikili; her tür 4 kez karşılaşır
  const IKILI = [
    ['R', 'Bir robotun devresini kurmak', 'I', 'Bir deneyin sonuçlarını incelemek'],
    ['A', 'Bir afiş tasarlamak', 'S', 'Bir arkadaşına ders çalıştırmak'],
    ['E', 'Bir okul etkinliğini yönetmek', 'C', 'Etkinliğin bütçesini ve listelerini tutmak'],
    ['R', 'Bir mobilyayı tamir etmek', 'A', 'Bir odayı yeniden dekore etmek'],
    ['I', 'Bir sorunun nedenini araştırmak', 'E', 'Çözüm için insanları ikna etmek'],
    ['S', 'Bir hastaya bakmak', 'C', 'Hastanenin kayıt sistemini düzenlemek'],
    ['R', 'Bir drone\'u uçurup ayarlarını yapmak', 'S', 'Bir yardım kampanyasında gönüllü çalışmak'],
    ['I', 'Yeni bir formül ya da yöntem keşfetmek', 'C', 'Bir hesap tablosunu hatasız tamamlamak'],
    ['A', 'Kısa bir film çekmek', 'E', 'Filmin tanıtımını yapıp izleyici bulmak'],
    ['R', 'Bir aracın motorunu tanımak', 'E', 'Bir satış toplantısını yönetmek'],
    ['I', 'Bir hastalığın nedenini laboratuvarda araştırmak', 'S', 'Hastalarla konuşup onlara moral vermek'],
    ['A', 'Bir hikâye yazmak', 'C', 'Bir kitabın yazım hatalarını düzeltmek']
  ];
  // Bölüm 3: dersler (0 zayıf … 3 çok iyi)
  const DERS = [['mat', 'Matematik'], ['fiz', 'Fizik'], ['kim', 'Kimya'], ['biy', 'Biyoloji'], ['edb', 'Türkçe ve edebiyat'], ['tar', 'Tarih'], ['cog', 'Coğrafya'], ['fel', 'Felsefe, psikoloji, sosyoloji'], ['dil', 'Yabancı dil'], ['san', 'Görsel sanatlar ve müzik']];
  const DERS_AD = Object.fromEntries(DERS);
  const PT = ['SAY', 'EA', 'SÖZ', 'DİL'];
  const PT_AD = { SAY: 'Sayısal (SAY)', EA: 'Eşit ağırlık (EA)', 'SÖZ': 'Sözel (SÖZ)', 'DİL': 'Yabancı dil (DİL)' };
  const YIL = [2, 4, 6];
  // Bölüm 4: değerler (3 seçilir)
  const DEGER = [['kazanc', 'Yüksek kazanç'], ['guvence', 'İş güvencesi'], ['yardim', 'İnsanlara yardım'], ['yaratici', 'Yaratıcılık ve özgürlük'], ['sayginlik', 'Saygınlık'], ['denge', 'İş ile özel hayat dengesi'], ['liderlik', 'Liderlik ve yönetim'], ['gezi', 'Seyahat ve farklı ülkeler']];
  const DEGER_AD = Object.fromEntries(DEGER);
  // Bölüm 5: çalışma ortamı (0 soldaki, 1 sağdaki)
  const ORTAM = [['s', 'Masa başında, bir ofiste', 'Sahada, hareket hâlinde'], ['i', 'İnsanlarla az temas', 'İnsanlarla sürekli iç içe'], ['e', 'Saatleri ve işi belli, düzenli', 'Esnek, her günü farklı']];
  // Meslekler. k: RIASEC kodu (3 harf), pt: puan türü, b: bölümler, y: okuma süresi (yıl), ds: önemli dersler, d: değerler,
  // o: ortam {s: 0 masa 1 karışık 2 saha, i: 0 az 1 orta 2 çok insan, e: 0 düzenli 1 esnek}, n: ne yapar, z: zorlayan yön, g: gelecek (Atlas değerlendirmesi),
  // yz: yapay zekâ etkisi, w: WEF Future of Jobs 2025 listesi ('hizli' yüzde olarak en hızlı artan, 'sayi' sayıca en çok artan, 'azalan' en hızlı azalan),
  // k2: küresel ihtiyaç kaynağı ('who' Dünya Sağlık Örgütü, 'unesco' UNESCO), r: 1 ise rekabet yüksek, nt: ek not
  const MESLEK = [
    // ---- SAY
    { ad: 'Doktor', k: 'ISR', pt: 'SAY', b: 'Tıp', y: 6, ds: ['biy', 'kim'], d: ['yardim', 'sayginlik', 'guvence'], o: { s: 1, i: 2, e: 0 }, n: 'Hastalıkları teşhis eder, tedavi planlar ve hastaların sağlığını izler. 6 yıllık eğitimden sonra çoğu hekim uzmanlık sınavıyla bir dalda uzmanlaşır.', z: 'Uzun eğitim, nöbetler ve ağır sorumluluk.', g: 'Nüfus yaşlandıkça hekime ihtiyaç sürüyor; yapay zekâ teşhise yardım eder, karar ve hasta ilişkisi hekimde kalır.', yz: 'destekler', k2: 'who', r: 1, nt: 'Uzmanlık için mezuniyetten sonra sınav ve 4–5 yıllık uzmanlık eğitimi gerekir.' },
    { ad: 'Diş hekimi', k: 'IRS', pt: 'SAY', b: 'Diş Hekimliği', y: 5, ds: ['biy', 'kim'], d: ['sayginlik', 'kazanc', 'yardim'], o: { s: 1, i: 2, e: 0 }, n: 'Diş ve ağız hastalıklarını tedavi eder; dolgu, kanal tedavisi, protez ve ağız sağlığı eğitimi yapar.', z: 'İnce el becerisi ister; gün boyu aynı duruşta çalışılır.', g: 'Muayenehane ya da hastanede çalışma imkânı vardır; el becerisi gerektirdiği için otomasyondan az etkilenir.', yz: 'destekler', k2: 'who', r: 1 },
    { ad: 'Eczacı', k: 'ICS', pt: 'SAY', b: 'Eczacılık', y: 5, ds: ['kim', 'biy'], d: ['guvence', 'yardim', 'kazanc'], o: { s: 0, i: 2, e: 0 }, n: 'İlaçları hazırlar ve verir, doğru kullanımını anlatır; ilaç sanayisinde, hastanede ya da kendi eczanesinde çalışır.', z: 'Dikkat hatası kabul etmeyen, mevzuatı yoğun bir iş.', g: 'Rutin işler otomatikleşiyor; ilaç danışmanlığı ve ilaç sanayisi öne çıkıyor.', yz: 'dönüşür', k2: 'who', r: 1 },
    { ad: 'Hemşire', k: 'SIR', pt: 'SAY', b: 'Hemşirelik', y: 4, ds: ['biy'], d: ['yardim', 'guvence'], o: { s: 2, i: 2, e: 0 }, n: 'Hastanın bakımını yapar, tedaviyi uygular, hekimle birlikte hastayı izler ve hasta yakınlarını bilgilendirir.', z: 'Vardiyalı ve bedenen yorucu bir iş.', g: 'Dünyada en çok ihtiyaç duyulan sağlık mesleklerinden biri; bakım işi insan elinde kalır.', yz: 'gelişir', w: 'sayi', k2: 'who' },
    { ad: 'Fizyoterapist', k: 'SRI', pt: 'SAY', b: 'Fizyoterapi ve Rehabilitasyon', y: 4, ds: ['biy'], d: ['yardim', 'denge'], o: { s: 2, i: 2, e: 0 }, n: 'Hareket kaybı yaşayan kişilere egzersiz ve tedaviyle yeniden hareket etmeyi öğretir; sporcularla da çalışır.', z: 'Gün boyu ayakta, bedenen yorucu bir iş.', g: 'Yaşlanan nüfus ve spor sağlığı nedeniyle ihtiyaç artıyor.', yz: 'gelişir', k2: 'who' },
    { ad: 'Diyetisyen', k: 'SIE', pt: 'SAY', b: 'Beslenme ve Diyetetik', y: 4, ds: ['biy', 'kim'], d: ['yardim', 'denge'], o: { s: 0, i: 2, e: 1 }, n: 'Kişiye ve hastalığa göre beslenme planı hazırlar; hastanede, klinikte ya da kendi danışmanlık yerinde çalışır.', z: 'Danışanın sabrı ve devamlılığı olmadan sonuç almak zordur.', g: 'Sağlıklı yaşam ilgisi arttıkça danışmanlık alanı genişliyor.', yz: 'destekler' },
    { ad: 'Veteriner hekim', k: 'IRS', pt: 'SAY', b: 'Veteriner Fakültesi', y: 5, ds: ['biy', 'kim'], d: ['yardim', 'yaratici'], o: { s: 2, i: 1, e: 1 }, n: 'Hayvanların hastalıklarını tedavi eder; klinikte, çiftlikte, gıda denetiminde ya da laboratuvarda çalışır.', z: 'Acil çağrılar ve sahada zor koşullar olabilir.', g: 'Evcil hayvan sağlığı ve gıda güvenliği alanlarında iş sürüyor.', yz: 'destekler' },
    { ad: 'Yazılım geliştirici', k: 'ICR', pt: 'SAY', b: 'Bilgisayar Mühendisliği, Yazılım Mühendisliği', y: 4, ds: ['mat'], d: ['kazanc', 'yaratici', 'gezi'], o: { s: 0, i: 1, e: 1 }, n: 'Uygulama, web sitesi ve sistemleri tasarlar, kodlar ve geliştirir; çoğu zaman ekipte çalışır.', z: 'Teknoloji hızla değiştiği için sürekli öğrenmek gerekir.', g: 'Yapay zekâ kod yazmaya yardım eder; sorunu tanımlayan ve sistemi kuran kişiye ihtiyaç sürüyor.', yz: 'dönüşür', w: 'hizli', r: 1 },
    { ad: 'Yapay zekâ ve makine öğrenmesi uzmanı', k: 'ICR', pt: 'SAY', b: 'Bilgisayar Mühendisliği, Yapay Zekâ Mühendisliği, Matematik', y: 4, ds: ['mat'], d: ['kazanc', 'yaratici', 'gezi'], o: { s: 0, i: 1, e: 1 }, n: 'Veriden öğrenen sistemler kurar ve geliştirir: görüntü tanıma, dil modelleri, öneri sistemleri gibi.', z: 'Güçlü matematik ve istatistik ister; alan çok hızlı değişir.', g: 'Yapay zekâyla birlikte doğan ve en hızlı büyüyen alanlardan biri.', yz: 'yeni iş', w: 'hizli', r: 1 },
    { ad: 'Veri bilimci ve büyük veri uzmanı', k: 'ICE', pt: 'SAY', b: 'İstatistik, Matematik, Bilgisayar Mühendisliği, Endüstri Mühendisliği', y: 4, ds: ['mat'], d: ['kazanc', 'yaratici'], o: { s: 0, i: 1, e: 1 }, n: 'Büyük veri yığınlarını inceler, örüntü bulur ve şirketlerin karar vermesine yardım eder.', z: 'Uzun süre ekran başında, ayrıntılı analiz işi.', g: 'Her sektör veriye dayalı karar vermeye çalıştığı için talep yüksek.', yz: 'gelişir', w: 'hizli' },
    { ad: 'Siber güvenlik uzmanı', k: 'ICR', pt: 'SAY', b: 'Bilgisayar Mühendisliği, Adli Bilişim Mühendisliği, Bilişim Sistemleri Mühendisliği', y: 4, ds: ['mat'], d: ['guvence', 'kazanc'], o: { s: 0, i: 1, e: 1 }, n: 'Sistemleri saldırılara karşı korur, açıkları bulur ve saldırı olduğunda müdahale eder.', z: 'Saldırı anında hızlı ve baskı altında çalışmak gerekir.', g: 'Dijital sistemler arttıkça güvenlik ihtiyacı büyüyor.', yz: 'gelişir', w: 'hizli' },
    { ad: 'Finans teknolojileri (fintech) mühendisi', k: 'ICE', pt: 'SAY', b: 'Bilgisayar Mühendisliği, Matematik Mühendisliği, Yazılım Mühendisliği', y: 4, ds: ['mat'], d: ['kazanc', 'yaratici'], o: { s: 0, i: 1, e: 1 }, n: 'Mobil bankacılık, dijital ödeme ve finans uygulamalarının yazılımını geliştirir.', z: 'Hata payı düşük; güvenlik ve mevzuat bilgisi ister.', g: 'Finans ile yazılımı birleştiren, hızla büyüyen bir alan.', yz: 'yeni iş', w: 'hizli' },
    { ad: 'Kullanıcı deneyimi (UX) tasarımcısı', k: 'AIE', pt: 'SAY', b: 'Yazılım Mühendisliği, Bilgisayar Mühendisliği; tasarım bölümleri (çoğu özel yetenek sınavıyla)', y: 4, ds: ['mat', 'san'], d: ['yaratici', 'kazanc'], o: { s: 0, i: 1, e: 1 }, n: 'Bir uygulamanın ya da sitenin kolay ve anlaşılır kullanılması için ekranları ve akışları tasarlar.', z: 'Kullanıcı geri bildirimiyle tasarımı defalarca değiştirmek gerekir.', g: 'Yapay zekâ taslak üretir; kullanıcıyı anlamak ve karar vermek tasarımcıda kalır.', yz: 'dönüşür', w: 'hizli', nt: 'Puan türü bölüme göre değişir.' },
    { ad: 'Elektrik-elektronik mühendisi', k: 'RIC', pt: 'SAY', b: 'Elektrik-Elektronik Mühendisliği', y: 4, ds: ['mat', 'fiz'], d: ['guvence', 'kazanc'], o: { s: 1, i: 1, e: 0 }, n: 'Enerji, haberleşme, elektronik kart ve gömülü sistemleri tasarlar ve kurar.', z: 'Fizik ve matematiği yoğun bir eğitim.', g: 'Enerji, savunma ve haberleşmede iş alanı geniş.', yz: 'gelişir' },
    { ad: 'Makine mühendisi', k: 'RIC', pt: 'SAY', b: 'Makine Mühendisliği', y: 4, ds: ['mat', 'fiz'], d: ['guvence', 'kazanc'], o: { s: 1, i: 1, e: 0 }, n: 'Makine, motor, ısıtma-soğutma ve üretim sistemlerini tasarlar, üretimini yönetir.', z: 'Fabrika ortamı ve üretim baskısı olabilir.', g: 'Üretim ve savunma sanayisinde temel mühendislik dalı.', yz: 'destekler' },
    { ad: 'Otomotiv ve elektrikli araç mühendisi', k: 'RIE', pt: 'SAY', b: 'Otomotiv Mühendisliği, Makine Mühendisliği, Elektrik-Elektronik Mühendisliği', y: 4, ds: ['mat', 'fiz'], d: ['kazanc', 'yaratici'], o: { s: 1, i: 1, e: 0 }, n: 'Araçların motorunu, bataryasını, yazılımını ve sürücü destek sistemlerini geliştirir.', z: 'Teknoloji hızla değişiyor; sürekli yeni sistem öğrenmek gerekir.', g: 'Elektrikli ve otonom araçlar hızla büyüyen alanlar arasında.', yz: 'gelişir', w: 'hizli' },
    { ad: 'Mekatronik ve robotik mühendisi', k: 'RIC', pt: 'SAY', b: 'Mekatronik Mühendisliği, Robotik ve Yapay Zekâ', y: 4, ds: ['mat', 'fiz'], d: ['yaratici', 'kazanc'], o: { s: 1, i: 1, e: 1 }, n: 'Makine, elektronik ve yazılımı birleştirerek robot ve otomasyon sistemleri kurar.', z: 'Üç farklı alanı birlikte öğrenmek gerekir.', g: 'Fabrikalarda otomasyon arttıkça alan büyüyor.', yz: 'gelişir' },
    { ad: 'Yenilenebilir enerji mühendisi', k: 'RIC', pt: 'SAY', b: 'Enerji Sistemleri Mühendisliği, Elektrik-Elektronik Mühendisliği', y: 4, ds: ['mat', 'fiz'], d: ['yardim', 'gezi'], o: { s: 2, i: 1, e: 1 }, n: 'Güneş, rüzgâr ve enerji depolama tesislerini tasarlar ve işletir.', z: 'Saha işleri şehir dışında olabilir.', g: 'Enerji dönüşümüyle en hızlı büyüyen mühendislik alanlarından.', yz: 'gelişir', w: 'hizli' },
    { ad: 'Çevre mühendisi', k: 'IRS', pt: 'SAY', b: 'Çevre Mühendisliği', y: 4, ds: ['kim', 'biy'], d: ['yardim', 'guvence'], o: { s: 2, i: 1, e: 0 }, n: 'Su arıtma, atık yönetimi, hava kirliliği ve çevre izinleri üzerine çalışır.', z: 'Saha ölçümleri ve mevzuat takibi yoğun olabilir.', g: 'İklim ve çevre düzenlemeleri nedeniyle talep artıyor.', yz: 'destekler', w: 'hizli' },
    { ad: 'İnşaat mühendisi', k: 'REC', pt: 'SAY', b: 'İnşaat Mühendisliği', y: 4, ds: ['mat', 'fiz'], d: ['kazanc', 'liderlik'], o: { s: 2, i: 2, e: 0 }, n: 'Bina, köprü, yol ve barajların hesabını yapar, şantiyeyi yönetir.', z: 'Şantiye koşulları ve iş güvenliği sorumluluğu ağırdır.', g: 'Kentsel dönüşüm ve deprem güçlendirmesi Türkiye\'de iş alanı yaratıyor.', yz: 'destekler' },
    { ad: 'Endüstri mühendisi', k: 'ECI', pt: 'SAY', b: 'Endüstri Mühendisliği', y: 4, ds: ['mat'], d: ['liderlik', 'kazanc'], o: { s: 1, i: 2, e: 0 }, n: 'Üretim, lojistik ve hizmet süreçlerini daha verimli hâle getirir; planlama ve yönetim yapar.', z: 'Farklı birimlerin arasında kalıp uzlaştırmak gerekir.', g: 'Her sektörde çalışabilen, yönetime yakın bir mühendislik dalı.', yz: 'gelişir' },
    { ad: 'Biyomedikal mühendisi', k: 'IRS', pt: 'SAY', b: 'Biyomedikal Mühendisliği', y: 4, ds: ['mat', 'biy'], d: ['yardim', 'yaratici'], o: { s: 1, i: 1, e: 0 }, n: 'Tıbbi cihaz, protez ve görüntüleme sistemlerini tasarlar ve bakımını yapar.', z: 'Hem mühendislik hem biyoloji bilgisi ister.', g: 'Sağlık teknolojileri büyüdükçe ihtiyaç artıyor.', yz: 'gelişir' },
    { ad: 'Gıda mühendisi', k: 'IRC', pt: 'SAY', b: 'Gıda Mühendisliği', y: 4, ds: ['kim', 'biy'], d: ['guvence', 'yardim'], o: { s: 1, i: 1, e: 0 }, n: 'Gıdanın üretimini, güvenliğini ve kalitesini denetler; yeni ürün geliştirir.', z: 'Fabrika ve laboratuvarda vardiya olabilir.', g: 'Gıda güvenliği ve üretimi her dönem gerekli.', yz: 'destekler' },
    { ad: 'Moleküler biyolog ve genetikçi', k: 'IRA', pt: 'SAY', b: 'Moleküler Biyoloji ve Genetik, Biyoloji', y: 4, ds: ['biy', 'kim'], d: ['yaratici', 'sayginlik'], o: { s: 1, i: 0, e: 1 }, n: 'Genleri ve hücreleri laboratuvarda inceler; ilaç, aşı ve tanı yöntemleri geliştirir.', z: 'Çoğunlukla yüksek lisans ve doktora gerekir.', g: 'Biyoteknoloji ve kişiye özel tıp büyüyen alanlar.', yz: 'destekler' },
    { ad: 'Mimar', k: 'AIR', pt: 'SAY', b: 'Mimarlık', y: 4, ds: ['mat', 'san'], d: ['yaratici', 'sayginlik'], o: { s: 1, i: 1, e: 1 }, n: 'Binaları ve yaşam alanlarını tasarlar, projeyi çizer ve uygulamayı takip eder.', z: 'Proje teslimlerinde uzun ve yoğun çalışma.', g: 'Çizim araçları hızlanıyor; tasarım kararı ve yer bilgisi mimarda kalır.', yz: 'dönüşür' },
    { ad: 'İç mimar', k: 'AER', pt: 'SAY', b: 'İç Mimarlık', y: 4, ds: ['san', 'mat'], d: ['yaratici', 'kazanc'], o: { s: 1, i: 2, e: 1 }, n: 'Ev, ofis ve mağaza gibi iç mekânların düzenini, malzemesini ve görünüşünü tasarlar.', z: 'Müşteri isteklerine uyum ve iş takibi yorucu olabilir.', g: 'Kendi işini kurma imkânı yüksek bir tasarım alanı.', yz: 'dönüşür', nt: 'Bazı üniversitelerde EA puanıyla ya da özel yetenek sınavıyla öğrenci alır.' },
    { ad: 'Pilot', k: 'RIE', pt: 'SAY', b: 'Pilotaj, Uçak Mühendisliği', y: 4, ds: ['mat', 'fiz', 'dil'], d: ['gezi', 'kazanc', 'sayginlik'], o: { s: 2, i: 1, e: 1 }, n: 'Uçağı kullanır, uçuşu planlar ve yolcuların güvenliğinden sorumludur.', z: 'Sağlık ve psikolojik şartlar, düzensiz uyku ve evden uzak kalma.', g: 'Otomasyon yardımcıdır; sorumluluk ve karar pilotta kalır.', yz: 'destekler', r: 1 },
    { ad: 'Aktüer', k: 'CIE', pt: 'SAY', b: 'Aktüerya Bilimleri, Matematik, İstatistik', y: 4, ds: ['mat'], d: ['kazanc', 'guvence'], o: { s: 0, i: 0, e: 0 }, n: 'Sigorta ve emeklilik sistemlerinde riskleri hesaplar, prim ve fon planları yapar.', z: 'Mesleki sınavlar uzun sürer.', g: 'Az sayıda yetişen, aranan bir uzmanlık.', yz: 'destekler' },
    { ad: 'Matematik ve fen öğretmeni', k: 'SIA', pt: 'SAY', b: 'Matematik Öğretmenliği, Fen Bilgisi Öğretmenliği; Fizik, Kimya, Biyoloji (pedagojik formasyonla)', y: 4, ds: ['mat', 'fiz'], d: ['yardim', 'guvence', 'denge'], o: { s: 1, i: 2, e: 0 }, n: 'Ortaokul ya da lisede matematik veya fen derslerini öğretir, öğrencilerin gelişimini izler.', z: 'Kalabalık sınıflar ve sürekli sabır ister.', g: 'Öğretmenin rehberliği yapay zekâyla yer değiştirmez.', yz: 'destekler', w: 'sayi', k2: 'unesco' },
    // ---- EA
    { ad: 'Psikolog', k: 'ISA', pt: 'EA', b: 'Psikoloji', y: 4, ds: ['fel', 'biy'], d: ['yardim', 'sayginlik'], o: { s: 0, i: 2, e: 1 }, n: 'İnsan davranışını ve ruh sağlığını inceler; klinikte, okulda, şirkette ya da araştırmada çalışır.', z: 'Klinik çalışmak için çoğunlukla yüksek lisans gerekir; duygusal yükü vardır.', g: 'Ruh sağlığına ilgi arttıkça ihtiyaç büyüyor; insanı dinlemek yerine konamaz.', yz: 'destekler', r: 1 },
    { ad: 'Psikolojik danışman (rehber öğretmen)', k: 'SIA', pt: 'EA', b: 'Rehberlik ve Psikolojik Danışmanlık', y: 4, ds: ['fel', 'edb'], d: ['yardim', 'guvence', 'denge'], o: { s: 0, i: 2, e: 0 }, n: 'Öğrencilere eğitim, meslek ve kişisel konularda rehberlik eder; okulda ya da danışma merkezinde çalışır.', z: 'Başkalarının sorunlarını taşımak yorucu olabilir.', g: 'İnsanla birebir çalışan, yapay zekânın yerini alamayacağı bir iş.', yz: 'destekler', w: 'sayi' },
    { ad: 'Avukat', k: 'ESI', pt: 'EA', b: 'Hukuk', y: 4, ds: ['edb', 'tar'], d: ['sayginlik', 'kazanc', 'liderlik'], o: { s: 1, i: 2, e: 1 }, n: 'Müvekkilini mahkemede ve hukuki işlerde temsil eder, sözleşme hazırlar, danışmanlık yapar. Mezuniyetten sonra staj yapılır.', z: 'Yoğun okuma, süre baskısı ve rekabet.', g: 'Belge ve içtihat taraması hızlanıyor; savunma ve müvekkil ilişkisi avukatta kalır.', yz: 'dönüşür', r: 1 },
    { ad: 'Hâkim ve savcı', k: 'EIC', pt: 'EA', b: 'Hukuk (sonra hâkimlik ve savcılık sınavı)', y: 4, ds: ['edb', 'tar'], d: ['sayginlik', 'guvence'], o: { s: 0, i: 1, e: 0 }, n: 'Hâkim davaları yürütür ve karara bağlar; savcı suçları soruşturur ve kamu adına dava açar.', z: 'Yoğun dosya yükü ve farklı şehirlere atanma.', g: 'Kamuda güvenceli bir meslek; sınavla girilir.', yz: 'destekler', r: 1 },
    { ad: 'İşletmeci ve girişimci', k: 'ECS', pt: 'EA', b: 'İşletme, Girişimcilik', y: 4, ds: ['mat', 'edb'], d: ['liderlik', 'kazanc', 'yaratici'], o: { s: 1, i: 2, e: 1 }, n: 'Bir şirketin ya da birimin işleyişini, bütçesini ve ekibini yönetir; kendi işini de kurabilir.', z: 'Risk almak ve sonuçtan sorumlu olmak gerekir.', g: 'Yapay zekâ bir işi kurmayı kolaylaştırıyor; fikir ve risk almak insanda kalır.', yz: 'destekler', w: 'sayi' },
    { ad: 'Proje yöneticisi', k: 'ECS', pt: 'EA', b: 'İşletme, Yönetim Bilişim Sistemleri; Endüstri Mühendisliği (SAY)', y: 4, ds: ['mat', 'edb'], d: ['liderlik', 'kazanc'], o: { s: 1, i: 2, e: 0 }, n: 'Bir projenin zamanını, bütçesini ve ekibini planlar; işlerin zamanında bitmesini sağlar.', z: 'Teslim tarihleri ve çok tarafla uğraşma baskısı.', g: 'Her sektörde proje yürüten kişiye ihtiyaç var.', yz: 'gelişir', w: 'sayi' },
    { ad: 'Ekonomist', k: 'ICE', pt: 'EA', b: 'İktisat, Ekonometri', y: 4, ds: ['mat'], d: ['sayginlik', 'kazanc'], o: { s: 0, i: 1, e: 0 }, n: 'Piyasaları, fiyatları ve ekonomik verileri inceler; bankada, kamuda ya da araştırma kurumunda çalışır.', z: 'Sürekli veri ve rapor takibi gerekir.', g: 'Veri analizi becerisiyle birleşince iş seçenekleri artıyor.', yz: 'dönüşür' },
    { ad: 'Finans analisti ve bankacı', k: 'CIE', pt: 'EA', b: 'Bankacılık ve Finans, İktisat, İşletme', y: 4, ds: ['mat'], d: ['kazanc', 'guvence'], o: { s: 0, i: 2, e: 0 }, n: 'Yatırımları, kredi başvurularını ve şirketlerin mali durumunu inceler; müşterilere finans danışmanlığı yapar.', z: 'Hedef baskısı ve uzun mesai olabilir.', g: 'Analiz araçları değişiyor; yorum ve müşteri ilişkisi önem kazanıyor.', yz: 'dönüşür' },
    { ad: 'Muhasebeci ve mali müşavir', k: 'CEI', pt: 'EA', b: 'Muhasebe ve Finans Yönetimi, İşletme, İktisat', y: 4, ds: ['mat'], d: ['guvence', 'denge'], o: { s: 0, i: 1, e: 0 }, n: 'Şirketlerin hesaplarını, vergilerini ve mali tablolarını tutar; denetim ve danışmanlık yapar.', z: 'Dönem sonlarında yoğun ve titiz çalışma.', g: 'Rutin kayıt işleri otomatikleşiyor; denetim ve danışmanlık yönü öne çıkıyor.', yz: 'dönüşür', w: 'azalan' },
    { ad: 'Diplomat', k: 'ESA', pt: 'EA', b: 'Uluslararası İlişkiler, Siyaset Bilimi (sonra Dışişleri sınavı)', y: 4, ds: ['dil', 'tar'], d: ['gezi', 'sayginlik', 'guvence'], o: { s: 1, i: 2, e: 1 }, n: 'Ülkesini yurt dışında temsil eder; ülkeler arası görüşmeler ve antlaşmalar yürütür.', z: 'Birkaç yılda bir ülke değiştirmek ve çok iyi yabancı dil gerekir.', g: 'Müzakere ve temsil insan işi olarak kalır; sınavla az sayıda kişi alınır.', yz: 'destekler', r: 1 },
    { ad: 'Kamu yöneticisi', k: 'ESC', pt: 'EA', b: 'Siyaset Bilimi ve Kamu Yönetimi (sonra kaymakamlık ya da kamu sınavları)', y: 4, ds: ['tar', 'edb'], d: ['guvence', 'liderlik', 'sayginlik'], o: { s: 1, i: 2, e: 0 }, n: 'Belediye, bakanlık ya da valilik gibi kurumlarda hizmetleri planlar ve yönetir.', z: 'Farklı şehirlere atanma ve bürokrasi.', g: 'Kamuda güvenceli; sınavlarla ilerlenir.', yz: 'destekler' },
    { ad: 'Dış ticaret ve lojistik uzmanı', k: 'ECR', pt: 'EA', b: 'Uluslararası Ticaret ve Lojistik, Lojistik Yönetimi', y: 4, ds: ['dil', 'mat'], d: ['gezi', 'kazanc'], o: { s: 1, i: 2, e: 1 }, n: 'İthalat ve ihracat işlemlerini, gümrüğü ve malların taşınmasını planlar.', z: 'Saat farkı olan ülkelerle çalışmak ve yoğun yazışma.', g: 'Planlama araçlarıyla birlikte çalışır; dil ve müzakere bilgisi önemlidir.', yz: 'destekler' },
    { ad: 'Yönetim bilişim uzmanı', k: 'ICE', pt: 'EA', b: 'Yönetim Bilişim Sistemleri', y: 4, ds: ['mat'], d: ['kazanc', 'liderlik'], o: { s: 0, i: 1, e: 1 }, n: 'Şirketlerin yazılım ve veri sistemlerini iş ihtiyaçlarına göre seçer, kurar ve yönetir.', z: 'Hem teknik hem iş tarafını konuşmak gerekir.', g: 'Teknik ekip ile yönetim arasında köprü kuran, aranan bir alan.', yz: 'gelişir' },
    { ad: 'İnsan kaynakları uzmanı', k: 'SEC', pt: 'EA', b: 'Çalışma Ekonomisi ve Endüstri İlişkileri, İşletme', y: 4, ds: ['edb'], d: ['yardim', 'guvence', 'denge'], o: { s: 0, i: 2, e: 0 }, n: 'Çalışan alımı, eğitim, performans ve çalışan haklarıyla ilgilenir.', z: 'Zor haberleri vermek ve çatışmaları çözmek gerekir.', g: 'Rutin işler otomatikleşiyor; çalışanla ilişki yönü öne çıkıyor.', yz: 'dönüşür' },
    { ad: 'Pazarlama ve marka yöneticisi', k: 'EAS', pt: 'EA', b: 'İşletme; Reklamcılık (SÖZ), Halkla İlişkiler ve Tanıtım (SÖZ)', y: 4, ds: ['edb', 'mat'], d: ['yaratici', 'kazanc', 'liderlik'], o: { s: 1, i: 2, e: 1 }, n: 'Bir ürünün ya da markanın kime, nasıl tanıtılacağını planlar; kampanya ve satış stratejisi hazırlar.', z: 'Sonuç odaklı, hızlı ve rekabetçi bir ortam.', g: 'İçerik üretimi hızlanıyor; strateji ve insanı anlamak öne çıkıyor.', yz: 'dönüşür' },
    { ad: 'Sınıf öğretmeni', k: 'SAE', pt: 'EA', b: 'Sınıf Öğretmenliği', y: 4, ds: ['edb', 'mat'], d: ['yardim', 'guvence', 'denge'], o: { s: 1, i: 2, e: 0 }, n: 'İlkokulda çocuklara okuma yazma, matematik ve hayat bilgisini öğretir.', z: 'Küçük çocuklarla sürekli ilgilenmek sabır ister.', g: 'Çocukla bağ kurmak insan işi olarak kalır.', yz: 'destekler', k2: 'unesco' },
    { ad: 'Okul öncesi öğretmeni', k: 'SAR', pt: 'EA', b: 'Okul Öncesi Öğretmenliği', y: 4, ds: ['edb', 'san'], d: ['yardim', 'guvence'], o: { s: 1, i: 2, e: 0 }, n: 'Anaokulunda çocukların oyunla öğrenmesini, sosyal ve dil gelişimini destekler.', z: 'Bedenen hareketli, dikkat isteyen bir iş.', g: 'Okul öncesi eğitim yaygınlaştıkça ihtiyaç artıyor.', yz: 'destekler', k2: 'unesco' },
    { ad: 'Sosyal hizmet uzmanı', k: 'SEI', pt: 'EA', b: 'Sosyal Hizmet', y: 4, ds: ['fel', 'edb'], d: ['yardim', 'guvence'], o: { s: 2, i: 2, e: 1 }, n: 'Korunmaya muhtaç çocuklar, yaşlılar, engelliler ve ailelerle çalışır; destek ve kurum bağlantısı sağlar.', z: 'Zor yaşam öyküleriyle karşılaşmak duygusal yük getirir.', g: 'İnsanla birebir çalışan, yapay zekânın yerini alamayacağı bir iş.', yz: 'gelişir', w: 'sayi' },
    // ---- SÖZ
    { ad: 'Gazeteci', k: 'AES', pt: 'SÖZ', b: 'Gazetecilik, İletişim', y: 4, ds: ['edb', 'tar'], d: ['yaratici', 'gezi'], o: { s: 2, i: 2, e: 1 }, n: 'Haber toplar, doğrular, yazar ya da çeker; gazete, televizyon ve dijital yayında çalışır.', z: 'Düzensiz saatler ve haber baskısı.', g: 'Yapay zekâ metin üretir; doğrulama, özgün haber ve güven önem kazanıyor.', yz: 'dönüşür' },
    { ad: 'Halkla ilişkiler ve reklam uzmanı', k: 'EAS', pt: 'SÖZ', b: 'Halkla İlişkiler ve Tanıtım, Reklamcılık', y: 4, ds: ['edb'], d: ['yaratici', 'kazanc'], o: { s: 1, i: 2, e: 1 }, n: 'Kurumların ve markaların tanıtımını, basınla ilişkisini ve reklam kampanyalarını yürütür.', z: 'Kriz anlarında hızlı ve dikkatli olmak gerekir.', g: 'İçerik araçları değişiyor; ilişki kurma ve fikir üretme insanda kalır.', yz: 'dönüşür' },
    { ad: 'Film ve dizi yapımcısı, yönetmen', k: 'AES', pt: 'SÖZ', b: 'Radyo, Televizyon ve Sinema', y: 4, ds: ['edb', 'san'], d: ['yaratici', 'gezi'], o: { s: 2, i: 2, e: 1 }, n: 'Bir film, dizi ya da programın senaryosundan çekimine ve kurgusuna kadar üretimini yönetir.', z: 'Proje bazlı, düzensiz gelir ve uzun çekim günleri.', g: 'Üretim araçları kolaylaşıyor; hikâye anlatma ve yönetme ayrışıyor.', yz: 'dönüşür' },
    { ad: 'Grafik ve görsel iletişim tasarımcısı', k: 'AEC', pt: 'SÖZ', b: 'Görsel İletişim Tasarımı, Grafik Tasarımı (çoğu özel yetenek sınavıyla)', y: 4, ds: ['san'], d: ['yaratici'], o: { s: 0, i: 1, e: 1 }, n: 'Logo, afiş, ambalaj ve dijital görseller tasarlar.', z: 'Müşteri değişiklik istekleri ve teslim baskısı.', g: 'Yapay zekâ görsel üretimini kolaylaştırıyor; özgün fikir ve marka kimliği kuran tasarımcı ayrışıyor.', yz: 'dönüşür', w: 'azalan', nt: 'Puan türü ve sınav şekli üniversiteye göre değişir.' },
    { ad: 'Türkçe ve edebiyat öğretmeni', k: 'SAI', pt: 'SÖZ', b: 'Türkçe Öğretmenliği, Türk Dili ve Edebiyatı Öğretmenliği', y: 4, ds: ['edb'], d: ['yardim', 'guvence', 'denge'], o: { s: 1, i: 2, e: 0 }, n: 'Ortaokul ya da lisede dil, okuma ve edebiyat derslerini öğretir.', z: 'Kalabalık sınıflar ve kâğıt okuma yükü.', g: 'Öğretmenin rehberliği yapay zekâyla yer değiştirmez.', yz: 'destekler', w: 'sayi', k2: 'unesco' },
    { ad: 'Tarih ve sosyal bilgiler öğretmeni', k: 'SIA', pt: 'SÖZ', b: 'Tarih Öğretmenliği, Sosyal Bilgiler Öğretmenliği', y: 4, ds: ['tar', 'cog'], d: ['yardim', 'guvence', 'denge'], o: { s: 1, i: 2, e: 0 }, n: 'Tarih, coğrafya ve vatandaşlık konularını öğretir; geziler ve projelerle dersi canlandırır.', z: 'Atama ve norm durumları dönemden döneme değişir.', g: 'Öğretmenin rehberliği yapay zekâyla yer değiştirmez.', yz: 'destekler', w: 'sayi', k2: 'unesco' },
    { ad: 'Tarihçi ve arkeolog', k: 'IRA', pt: 'SÖZ', b: 'Tarih, Arkeoloji, Sanat Tarihi', y: 4, ds: ['tar'], d: ['yaratici', 'gezi'], o: { s: 2, i: 0, e: 1 }, n: 'Geçmişi belgeler ve kazılarla araştırır; müzede, arşivde, kazıda ya da üniversitede çalışır.', z: 'Kadro sınırlı; çoğunlukla yüksek lisans gerekir.', g: 'Kültürel miras ve müzecilik alanında iş vardır ama sayı azdır.', yz: 'destekler' },
    { ad: 'Sosyolog', k: 'ISA', pt: 'SÖZ', b: 'Sosyoloji', y: 4, ds: ['fel', 'tar'], d: ['yardim', 'yaratici'], o: { s: 1, i: 2, e: 1 }, n: 'Toplumu, aileyi ve toplumsal değişimi araştırır; anket ve saha çalışmaları yapar.', z: 'İş alanı geniş ama mesleğin adı her ilanda geçmez.', g: 'Veri ve saha araştırması becerisiyle birleşince seçenekler artıyor.', yz: 'destekler' },
    { ad: 'Sosyal bilimler akademisyeni', k: 'IAS', pt: 'SÖZ', b: 'Felsefe, Tarih, Sosyoloji, Türk Dili ve Edebiyatı (sonra yüksek lisans ve doktora)', y: 6, ds: ['fel', 'edb'], d: ['sayginlik', 'yaratici', 'guvence'], o: { s: 0, i: 1, e: 1 }, n: 'Üniversitede ders verir, araştırma yapar ve makale yazar.', z: 'Lisansüstü eğitim uzun sürer; akademik kadro rekabetlidir.', g: 'Araştırma ve öğretme yapay zekâyla desteklenir ama yerine geçmez.', yz: 'destekler', w: 'sayi' },
    { ad: 'Coğrafyacı', k: 'IRC', pt: 'SÖZ', b: 'Coğrafya', y: 4, ds: ['cog'], d: ['gezi', 'guvence'], o: { s: 2, i: 1, e: 0 }, n: 'Harita, arazi ve nüfus verisiyle çalışır; coğrafi bilgi sistemleri, planlama ve çevre alanlarında görev alır.', z: 'Coğrafi bilgi sistemleri gibi teknik beceriler olmadan iş bulmak zorlaşır.', g: 'Harita ve konum verisi kullanan işler büyüyor.', yz: 'destekler' },
    { ad: 'Kütüphaneci ve arşivci', k: 'CIS', pt: 'SÖZ', b: 'Bilgi ve Belge Yönetimi', y: 4, ds: ['edb', 'tar'], d: ['guvence', 'denge'], o: { s: 0, i: 1, e: 0 }, n: 'Kitapları, belgeleri ve dijital arşivleri düzenler, korur ve erişilebilir kılar.', z: 'Sakin ama ayrıntılı ve tekrarlı işler.', g: 'Dijital arşivcilik ve veri düzenleme yönüne kayıyor.', yz: 'dönüşür' },
    { ad: 'Yazar ve editör', k: 'AIS', pt: 'SÖZ', b: 'Türk Dili ve Edebiyatı, Gazetecilik', y: 4, ds: ['edb'], d: ['yaratici', 'denge'], o: { s: 0, i: 0, e: 1 }, n: 'Kitap, senaryo ya da içerik yazar; yayınevinde metinleri düzenler ve yayına hazırlar.', z: 'Düzenli gelir çoğu zaman başka bir işle birlikte gelir.', g: 'Yapay zekâ metin üretir; özgün ses ve iyi editörlük değer kazanıyor.', yz: 'dönüşür' },
    // ---- DİL
    { ad: 'Mütercim ve tercüman', k: 'ACI', pt: 'DİL', b: 'Mütercim-Tercümanlık', y: 4, ds: ['dil', 'edb'], d: ['gezi', 'denge'], o: { s: 0, i: 1, e: 1 }, n: 'Yazılı metinleri çevirir (mütercim) ya da konuşmaları anında aktarır (tercüman); hukuk, tıp, ticaret gibi alanlarda uzmanlaşır.', z: 'Anında çeviri yüksek dikkat ve hız ister.', g: 'Makine çevirisi rutin metinleri hızlandırıyor; uzmanlık alanı ve sözlü tercümanlık ayrışıyor.', yz: 'dönüşür' },
    { ad: 'İngilizce öğretmeni', k: 'SAE', pt: 'DİL', b: 'İngilizce Öğretmenliği', y: 4, ds: ['dil'], d: ['yardim', 'guvence', 'gezi'], o: { s: 1, i: 2, e: 0 }, n: 'Okulda ya da kurumlarda İngilizce öğretir; konuşma, yazma ve dinleme becerisi kazandırır.', z: 'Seviyesi farklı öğrencilerle aynı anda çalışmak.', g: 'Dil öğrenmede öğretmenle pratik önemini koruyor.', yz: 'destekler', k2: 'unesco' },
    { ad: 'Dilbilimci ve dil teknolojileri uzmanı', k: 'IAC', pt: 'DİL', b: 'İngiliz Dilbilimi, Dilbilim, İngiliz Dili ve Edebiyatı', y: 4, ds: ['dil', 'edb'], d: ['yaratici', 'kazanc'], o: { s: 0, i: 0, e: 1 }, n: 'Dillerin yapısını inceler; konuşma tanıma, çeviri ve dil modelleri gibi teknolojilerde veri ve değerlendirme işi yapar.', z: 'Teknoloji tarafına geçmek için kodlama da öğrenmek gerekir.', g: 'Dil modellerinin yaygınlaşmasıyla dil uzmanlığı ile teknolojinin birleştiği yeni işler doğuyor.', yz: 'yeni iş' },
    { ad: 'Turist rehberi', k: 'SEA', pt: 'DİL', b: 'Turizm Rehberliği', y: 4, ds: ['dil', 'tar'], d: ['gezi', 'yardim'], o: { s: 2, i: 2, e: 1 }, n: 'Yabancı ziyaretçilere tarihi ve kültürel yerleri tanıtır, turları yönetir.', z: 'Sezona bağlı gelir ve uzun süre ayakta kalma.', g: 'Turizm büyüdükçe birden çok dil bilen rehber aranıyor.', yz: 'destekler', nt: 'Bazı üniversitelerde SÖZ puanıyla öğrenci alır.' },
    { ad: 'Uluslararası iletişim uzmanı', k: 'ESA', pt: 'DİL', b: 'İngiliz Dili ve Edebiyatı, Amerikan Kültürü ve Edebiyatı, Alman Dili ve Edebiyatı', y: 4, ds: ['dil', 'edb'], d: ['gezi', 'kazanc'], o: { s: 1, i: 2, e: 1 }, n: 'Uluslararası şirket ve kurumlarda yazışma, toplantı ve ortaklık işlerini yabancı dilde yürütür.', z: 'İkinci bir alan bilgisi (ticaret, hukuk gibi) fark yaratır.', g: 'Dili bir uzmanlıkla birleştirenler daha kolay iş buluyor.', yz: 'destekler' },
    { ad: 'Yabancı dil editörü ve yayıncı', k: 'AIC', pt: 'DİL', b: 'İngiliz Dili ve Edebiyatı, Fransız Dili ve Edebiyatı, Alman Dili ve Edebiyatı', y: 4, ds: ['dil', 'edb'], d: ['yaratici', 'denge'], o: { s: 0, i: 0, e: 1 }, n: 'Yayınevlerinde çeviri kitapları düzenler, yabancı yayınları seçer ve yayına hazırlar.', z: 'Yayıncılıkta kadrolar az, serbest çalışma yaygın.', g: 'Makine çevirisinin kontrolü ve düzeltilmesi yeni bir iş alanı yarattı.', yz: 'dönüşür' }
  ];
  const YZ_AD = { 'gelişir': 'Yapay zekâ bu mesleği büyütür', 'destekler': 'Yapay zekâ bu mesleğe yardım eder', 'dönüşür': 'Yapay zekâ bu mesleği dönüştürür', 'yeni iş': 'Yapay zekâyla ortaya çıkan meslek' };
  const W_AD = {
    hizli: ['Hızla artan', 'y', 'Dünya Ekonomik Forumu Future of Jobs 2025 raporuna göre 2025–2030 döneminde yüzde olarak en hızlı artan meslekler arasında.'],
    sayi: ['Sayıca artan', 'o', 'Dünya Ekonomik Forumu Future of Jobs 2025 raporuna göre 2030\'a kadar dünyada sayıca en çok artacak meslekler arasında.'],
    azalan: ['Azalan', 'a', 'Dünya Ekonomik Forumu Future of Jobs 2025 raporuna göre 2025–2030 döneminde en hızlı azalması beklenen meslekler arasında. Bu, mesleğin biteceği anlamına gelmez; rutin kısmı azalır.']
  };
  const K2_AD = {
    who: 'Dünya Sağlık Örgütü, 2030\'a kadar dünyada 11,1 milyon sağlık çalışanı açığı öngörüyor (açık en çok düşük gelirli ülkelerde).',
    unesco: 'UNESCO\'ya göre dünyanın 2030\'a kadar 44 milyon yeni öğretmene ihtiyacı var.'
  };
  const CSS = `
.mly,.mly *{box-sizing:border-box}
.mly{position:fixed;inset:0;z-index:9000;background:#0b1626;color:#fff;overflow-y:auto;font:16px/1.45 -apple-system,"Segoe UI",system-ui,sans-serif}
.mly-ic{width:100%;max-width:560px;margin:0 auto;padding:18px 16px 36px}
.mly-ust{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.mly-geri{width:42px;height:42px;flex:none;border-radius:12px;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);display:grid;place-items:center;cursor:pointer;padding:0}
.mly-geri svg{width:20px;height:20px;fill:none;stroke:#cfe0f5;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.mly h1{font-size:22px;margin:0;font-weight:800;min-width:0}
.mly h2{font-size:15px;margin:22px 0 10px;color:#9fb3cc;font-weight:700}
.mly-not{color:#9fb3cc;font-size:13px;margin:0 0 14px}
.mly-p{color:#d5e2f3;margin:0 0 12px}
.mly-b{font:inherit;font-weight:800;background:#22e8ff;color:#06121f;border:0;border-radius:14px;padding:14px 18px;font-size:16px;cursor:pointer;width:100%;margin-top:10px}
.mly-b.ik{background:transparent;color:#cfe0f5;border:1.5px solid rgba(255,255,255,.25)}
.mly-b:disabled{opacity:.45;cursor:default}
.mly-bl{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:8px 0 20px}
.mly-bl i{height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden;display:block}
.mly-bl i b{display:block;height:100%;background:#22e8ff;border-radius:3px}
.mly-say{color:#9fb3cc;font-size:13px;margin:0}
.mly-s{font-size:20px;font-weight:700;margin:0 0 20px;line-height:1.35}
.mly-s span{color:#9fb3cc;font-size:15px;font-weight:600}
.mly-sec{font:inherit;display:block;width:100%;text-align:center;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;border-radius:16px;padding:15px 12px;margin-bottom:10px;font-size:17px;cursor:pointer}
.mly-sec.on{border-color:#22e8ff;background:rgba(34,232,255,.14);color:#22e8ff;font-weight:700}
.mly-sec:disabled{opacity:.45;cursor:default}
.mly-tur{margin:0 0 12px}
.mly-tur div.tt{display:flex;justify-content:space-between;gap:10px;font-size:15px;margin-bottom:5px}
.mly-tur b{font-weight:700}.mly-tur span{color:#9fb3cc}
.mly-bar{height:10px;border-radius:5px;background:rgba(255,255,255,.1);overflow:hidden}
.mly-bar i{display:block;height:100%;border-radius:5px}
.mly-kt{background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.16);border-radius:16px;padding:14px 16px;margin-bottom:10px}
.mly-kt .mly-tur:last-child{margin-bottom:0}
.mly-sat{display:flex;justify-content:space-between;gap:10px;margin:0 0 8px;color:#d5e2f3}.mly-sat:last-child{margin-bottom:0}.mly-sat span:last-child{color:#9fb3cc}
.mly-kod{display:flex;gap:8px;margin:8px 0}
.mly-kod b{width:46px;height:46px;border-radius:12px;display:grid;place-items:center;font-size:21px;font-weight:800;border:1.5px solid;background:rgba(255,255,255,.04)}
.mly-k{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;text-align:left;border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;border-radius:16px;padding:14px 16px;margin-bottom:10px;cursor:pointer;font:inherit}
.mly-k > span:first-child{min-width:0}
.mly-k b{display:block;font-size:16px}.mly-k small{display:block;color:#9fb3cc;font-size:13px;margin-top:2px}
.mly-k i{font-style:normal;font-weight:800;font-size:13px;white-space:nowrap;border-radius:999px;padding:4px 10px;border:1.5px solid rgba(255,255,255,.25);color:#cfe0f5;flex:none}
.mly-k i.y{border-color:#3ef08a;color:#3ef08a}.mly-k i.o{border-color:#22e8ff;color:#22e8ff}.mly-k i.a{border-color:#ffb454;color:#ffb454}
.mly-yz{font-size:17px;font-weight:800;color:#3ef08a;white-space:nowrap;flex:none}.mly-yz.o{color:#22e8ff}.mly-yz.b{color:#cfe0f5}
.mly-cip{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.mly-cip button,.mly-cip span{font:inherit;font-size:14px;border-radius:999px;padding:7px 14px;border:1.5px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#cfe0f5;cursor:pointer}
.mly-cip span{cursor:default}
.mly-cip button.on{border-color:#22e8ff;color:#22e8ff;background:rgba(34,232,255,.14);font-weight:700}
.mly-d{border-left:3px solid #22e8ff;background:rgba(255,255,255,.06);border-radius:0;padding:10px 13px;margin-bottom:12px;color:#e8f0fa}
.mly-d small{display:block;color:#9fb3cc;font-size:12px;margin-bottom:3px}
.mly-d.y{border-left-color:#3ef08a}.mly-d.a{border-left-color:#ffb454}
.mly-d ul{margin:2px 0 0;padding-left:18px}.mly-d li{margin:2px 0}
.mly-d p{margin:0 0 6px}.mly-d p:last-child{margin:0}
.mly-d em{font-style:normal;color:#9fb3cc;font-size:13px}
.mly-ik{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.mly-ik .mly-sec{margin:0;min-height:100px;display:flex;align-items:center;justify-content:center;font-size:16px}
.mly-pay{display:flex;align-items:center;justify-content:space-between;gap:14px;border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);border-radius:16px;padding:14px 16px;margin-top:18px}
.mly-pay span{font-size:14px;color:#d5e2f3}
.mly-an{width:52px;height:30px;flex:none;border-radius:15px;border:1.5px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);position:relative;cursor:pointer;padding:0}
.mly-an::after{content:"";position:absolute;top:3px;left:3px;width:21px;height:21px;border-radius:50%;background:#cfe0f5;transition:transform .18s}
.mly-an.on{background:#22e8ff;border-color:#22e8ff}.mly-an.on::after{transform:translateX(22px);background:#06121f}
.mly-h{color:#ff8a95;margin:0 0 12px}
.mly-bilgi{border:1.5px solid rgba(255,180,84,.45);background:rgba(255,180,84,.1);border-radius:16px;padding:12px 14px;margin:0 0 14px;color:#ffe2b8;font-size:14px}
.mly-a{color:#22e8ff;text-decoration:none;font-weight:700}
.mly-kay{color:#9fb3cc;font-size:12px;margin:18px 0 0}`;
  function kur() {
    if (O) return O;
    let st = document.getElementById('mly-css'); if (!st) { st = document.createElement('style'); st.id = 'mly-css'; document.head.appendChild(st); } st.textContent = CSS;
    O = document.createElement('div'); O.className = 'mly'; O.setAttribute('role', 'dialog'); O.setAttribute('aria-label', 'Meslek Yolum');
    O.innerHTML = '<div class="mly-ic"></div>'; document.body.appendChild(O);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    return O;
  }
  function kapat() { if (O) { O.remove(); O = null; } try { document.documentElement.style.overflow = ''; } catch (e) {} SON = null; YIGIN = []; }
  const ic = () => kur().querySelector('.mly-ic');
  const GERI = '<button class="mly-geri" data-g aria-label="Geri"><svg viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></svg></button>';
  const ust = b => '<div class="mly-ust">' + GERI + '<h1>' + esc(b) + '</h1></div>';
  const yukari = () => { try { O.scrollTop = 0; } catch (e) {} };
  // Ekran yığını: her ekran bir fonksiyon; Geri bir öncekine döner (anket soruları kendi sırasıyla geri gider)
  function git(f) { YIGIN.push(f); f(); yukari(); }
  const derinlik = () => (O ? Math.max(1, YIGIN.length + (O.querySelector('.mly-sec') ? 1 + SIRA : 0)) : 0);   // 29 Aralık 2026: telefonun geri tuşu (ogrenci.js ghDerin)
  function geriGit() { YIGIN.pop(); const f = YIGIN[YIGIN.length - 1]; if (!f) return kapat(); f(); yukari(); }
  async function rpc(ad, p) {
    const { data, error } = await A.sb.rpc(ad, Object.assign({ p_no: A.no(), p_kod: A.kod() }, p || {}));
    if (error) throw error; return data || {};
  }
  // ---- Soru listesi
  const SORU = (() => {
    const q = [];
    for (let i = 0; i < 6; i++) SIRALI.forEach(t => q.push({ b: 0, t, m: ILGI[t][i] }));
    IKILI.forEach(x => q.push({ b: 1, x }));
    DERS.forEach(([k, ad]) => q.push({ b: 2, k, ad }));
    q.push({ b: 2, hedef: true });
    q.push({ b: 2, yil: true });
    q.push({ b: 3, deger: true });
    ORTAM.forEach(x => q.push({ b: 4, x }));
    return q;
  })();
  const BOLUM = ['İlgilerin', 'Hangisi daha çok sen?', 'Derslerin ve hedefin', 'Önem verdiklerin', 'Çalışma ortamı'];
  const BOL_SAY = [0, 0, 0, 0, 0]; SORU.forEach(q => { BOL_SAY[q.b]++; });
  const kayitAnahtar = () => 'umalMeslek2:' + (A ? A.no() : '');
  function yarimOku() { try { const x = JSON.parse(localStorage.getItem(kayitAnahtar()) || 'null'); if (x && Array.isArray(x.c) && typeof x.s === 'number' && x.s > 0 && x.s < SORU.length) return x; } catch (e) {} return null; }
  function yarimYaz() { try { localStorage.setItem(kayitAnahtar(), JSON.stringify({ c: CEV, s: SIRA })); } catch (e) {} }
  function yarimSil() { try { localStorage.removeItem(kayitAnahtar()); } catch (e) {} }
  // Cevap metni: 36 ilgi (0-4) + 12 ikili (0/1) + 10 ders (0-3) + hedef (0-4) + yıl (0-2) + 3 değer (0-7) + 3 ortam (0/1) = 66 karakter
  function kodla(c) { return SORU.map((q, i) => q.deger ? (c[i] || []).join('') : String(c[i] == null ? 0 : c[i])).join(''); }
  function coz(a) {
    if (typeof a !== 'string' || a.length !== 66 || !/^[0-9]+$/.test(a)) return null;
    const c = []; let p = 0;
    SORU.forEach(q => { if (q.deger) { c.push(a.slice(p, p + 3).split('').map(Number)); p += 3; } else { c.push(Number(a[p])); p++; } });
    return c;
  }
  // ---- Puanlama
  function hesapla(c) {
    const il = {}, fc = {}; SIRALI.forEach(t => { il[t] = 0; fc[t] = 0; });
    const ders = {}, ortam = {}; let hedef = 4, yil = 1, deger = [];
    SORU.forEach((q, i) => {
      const v = c[i];
      if (q.b === 0) il[q.t] += Number(v) || 0;
      else if (q.b === 1) fc[v ? q.x[2] : q.x[0]] += 1;
      else if (q.k) ders[q.k] = Number(v) || 0;
      else if (q.hedef) hedef = Number(v);
      else if (q.yil) yil = Number(v);
      else if (q.deger) deger = (v || []).map(n => DEGER[n] && DEGER[n][0]).filter(Boolean);
      else if (q.b === 4) ortam[q.x[0]] = Number(v) || 0;
    });
    // tür puanı: ilgi soruları %75 (6 soru x 0-4), ikililer %25 (4 karşılaşma)
    const T = {}; SIRALI.forEach(t => { T[t] = Math.round(0.75 * (il[t] / 24 * 100) + 0.25 * (fc[t] / 4 * 100)); });
    const sirali = SIRALI.slice().sort((a, b) => T[b] - T[a] || SIRALI.indexOf(a) - SIRALI.indexOf(b));
    const fark = (T[sirali[0]] + T[sirali[1]] + T[sirali[2]] - T[sirali[3]] - T[sirali[4]] - T[sirali[5]]) / 3;
    const belirgin = fark >= 25 ? 2 : fark >= 12 ? 1 : 0;
    const d = k => (ders[k] || 0) / 3 * 100;
    const PTP = {
      SAY: Math.round((2 * d('mat') + d('fiz') + d('kim') + d('biy')) / 5),
      EA: Math.round((2 * d('mat') + 2 * d('edb') + d('tar') + d('cog')) / 6),
      'SÖZ': Math.round((2 * d('edb') + d('tar') + d('cog') + d('fel')) / 5),
      'DİL': Math.round((3 * d('dil') + d('edb')) / 4)
    };
    // ilgi uyumu öğrencinin kendi en yüksek 3 türüne göre ölçülür (her şeye "çok" diyen öğrencide de meslekler ayrışır)
    // ve öğrencinin kendi ortalamasından sapma olarak ölçülür; ilgiler düzse (fark çok küçük) oran kullanılır
    const ideal = 3 * T[sirali[0]] + 2 * T[sirali[1]] + T[sirali[2]] || 1, ort6 = SIRALI.reduce((s, t) => s + T[t], 0), pay = ideal - ort6;
    const hedefPt = PT[hedef] || null, tol = YIL[yil] || 4;
    const L = MESLEK.map((m, n) => {
      const k = m.k.split('');
      const w = 3 * T[k[0]] + 2 * T[k[1]] + T[k[2]];
      const fIlgi = pay >= 12 ? Math.max(0, Math.min(100, (w - ort6) / pay * 100)) : Math.min(100, w / ideal * 100);
      const fDers = 0.6 * PTP[m.pt] + 0.4 * (m.ds.reduce((s, x) => s + d(x), 0) / m.ds.length);
      const eslesen = m.d.filter(x => deger.includes(x));
      const fDeger = Math.min(1, eslesen.length / 2) * 100;
      const fOrtam = ((1 - Math.abs((ortam.s ? 2 : 0) - m.o.s) / 2) + (1 - Math.abs((ortam.i ? 2 : 0) - m.o.i) / 2) + (1 - Math.abs((ortam.e || 0) - m.o.e))) / 3 * 100;
      const asim = m.y > tol;
      let s = 0.5 * fIlgi + 0.25 * fDers + 0.15 * fDeger + 0.10 * fOrtam + (hedefPt === m.pt ? 4 : 0) - (asim ? 10 : 0);
      s = Math.max(0, Math.min(99, Math.round(s)));
      return { m, n, s, fIlgi, fDers, eslesen, asim, fOrtam, zayif: m.ds.filter(x => (ders[x] || 0) <= 1) };
    }).sort((a, b) => b.s - a.s || a.n - b.n);
    return { T, sirali, belirgin, ders, PTP, hedefPt, tol, deger, L };
  }
  // ---- Ekranlar
  function giris() {
    const y = yarimOku();
    ic().innerHTML = ust('Meslek Yolum')
      + '<p class="mly-p">Bu anket neleri sevdiğini, derslerde kendini nasıl gördüğünü, neye önem verdiğini ve nasıl bir ortamda çalışmak istediğini soruyor. Sonunda sana en uyan meslekleri, ilgili üniversite bölümlerini ve puan türünü görürsün.</p>'
      + '<div class="mly-kt">' + BOLUM.map((b, i) => `<div class="mly-sat"><span>${i + 1}. ${esc(b)}</span><span>${BOL_SAY[i]} soru</span></div>`).join('') + '</div>'
      + '<p class="mly-not">Toplam ' + SORU.length + ' soru, yaklaşık 12 dakika. Doğru ya da yanlış cevap yoktur; içinden geldiği gibi cevapla. Yarıda bırakırsan bu telefonda kaldığın yerden devam edersin. Sonucun yalnız sana görünür.</p>'
      + (y ? `<button class="mly-b" data-devam>Kaldığın yerden devam et (${y.s + 1} / ${SORU.length})</button><button class="mly-b ik" data-basla>Baştan başla</button>` : '<button class="mly-b" data-basla>Başla</button>')
      + '<button class="mly-b ik" data-tani>Meslekleri tanı</button>';
  }
  const secenek = (L, aktif) => L.map((s, v) => `<button class="mly-sec ${aktif === v ? 'on' : ''}" data-c="${v}">${esc(s)}</button>`).join('');
  function soru() {
    const q = SORU[SIRA], c = CEV[SIRA];
    const once = SORU.slice(0, SIRA).filter(x => x.b === q.b).length;
    const bl = BOLUM.map((b, i) => `<i><b style="width:${i < q.b ? 100 : i > q.b ? 0 : Math.round(once / BOL_SAY[i] * 100)}%"></b></i>`).join('');
    let govde = '';
    if (q.b === 0) govde = '<p class="mly-not">Şunu yapmaktan ne kadar hoşlanırsın?</p><p class="mly-s">' + esc(q.m) + '</p>' + secenek(['Hiç hoşlanmam', 'Az', 'Orta', 'Çok', 'Çok fazla hoşlanırım'], c);
    else if (q.b === 1) govde = '<p class="mly-not">İkisini de sevsen ya da sevmesen bile birini seç.</p><p class="mly-s">Hangisi daha çok sen?</p><div class="mly-ik">' + secenek([q.x[1], q.x[3]], c) + '</div>';
    else if (q.k) govde = '<p class="mly-not">Bu derste kendini nasıl görüyorsun? Notlarını ve deneme sonuçlarını düşünerek dürüstçe cevapla.</p><p class="mly-s">' + esc(q.ad) + '</p>' + secenek(['Zayıf', 'Orta', 'İyi', 'Çok iyi'], c);
    else if (q.hedef) govde = '<p class="mly-not">Üniversite sınavında hangi puan türüne hazırlanıyorsun ya da hazırlanmayı düşünüyorsun?</p><p class="mly-s">Hedef puan türün</p>' + secenek(PT.map(p => PT_AD[p]).concat('Henüz karar vermedim'), c);
    else if (q.yil) govde = '<p class="mly-not">Liseden sonra kaç yıl okumayı göze alırsın?</p><p class="mly-s">Okuma süresi</p>' + secenek(['2 yıl (önlisans)', '4 yıl (lisans)', '5–6 yıl ve üstü (tıp, uzmanlık, lisansüstü)'], c);
    else if (q.deger) {
      const sec = Array.isArray(c) ? c : [];
      govde = '<p class="mly-not">Bir meslekte senin için en önemli 3 şeyi seç.</p><p class="mly-s">Neye önem verirsin? <span>(' + sec.length + ' / 3)</span></p>'
        + DEGER.map(([, ad], v) => `<button class="mly-sec ${sec.includes(v) ? 'on' : ''}" data-dg="${v}" aria-pressed="${sec.includes(v)}" ${!sec.includes(v) && sec.length >= 3 ? 'disabled' : ''}>${esc(ad)}</button>`).join('')
        + `<button class="mly-b" data-dgok ${sec.length === 3 ? '' : 'disabled'}>Devam</button>`;
    } else if (q.b === 4) govde = '<p class="mly-not">Hangisi sana daha uygun?</p><p class="mly-s">Çalışma ortamı</p><div class="mly-ik">' + secenek([q.x[1], q.x[2]], c) + '</div>';
    ic().innerHTML = ust('Meslek Yolum')
      + '<p class="mly-say">Bölüm ' + (q.b + 1) + ' / 5 · ' + esc(BOLUM[q.b]) + ' · ' + (SIRA + 1) + ' / ' + SORU.length + '</p>'
      + '<div class="mly-bl">' + bl + '</div>' + govde;
  }
  async function bitir() {
    const R = hesapla(CEV);
    ic().innerHTML = ust('Meslek Yolum') + '<p class="mly-not">Sonuç hazırlanıyor…</p>';
    const a = kodla(CEV); let kayitli = true;
    try { const r = await rpc('umal_meslek_kaydet', { p_ilgi: R.T, p_cevap: { v: 2, a, kod: R.sirali.slice(0, 3).join(''), pt: R.hedefPt || '' } }); if (r.hata) kayitli = false; } catch (e) { kayitli = false; }
    try { localStorage.setItem('umalMeslek2Son:' + A.no(), a); } catch (e) {}
    yarimSil(); PAYLAS = false; FILTRE = 'hepsi';
    const h = kayitli ? '' : 'Sonucun kaydedilemedi; ekranda görebilirsin ama sonra tekrar açınca görünmeyebilir.';
    YIGIN = []; git(() => sonuc(R, h));
  }
  const BELIRGIN = ['Düşük. İlgilerin birbirine yakın; çok yönlü görünüyorsun ya da ilgilerin henüz netleşmemiş. Meslekleri tanıyıp bir süre sonra anketi yeniden çözmen faydalı olur.', 'Orta. Öne çıkan ilgilerin var ama diğerleri de yakın.', 'Yüksek. İlgilerin net biçimde ayrışıyor; sonuç sana daha güvenilir bir yön gösteriyor.'];
  const uyumEt = s => s >= 80 ? '' : s >= 65 ? 'o' : 'b';
  function satir(x, R) {
    const m = x.m, alt = [m.pt, m.y + ' yıl', R && m.w ? W_AD[m.w][0].toLowerCase() : '', m.r ? 'rekabet yüksek' : ''].filter(Boolean).join(' · ');
    return `<button class="mly-k" data-m="${x.n}"><span><b>${esc(m.ad)}</b><small>${esc(alt)}</small></span>${R ? `<span class="mly-yz ${uyumEt(x.s)}">%${x.s}</span>` : (m.w ? `<i class="${W_AD[m.w][1]}">${W_AD[m.w][0]}</i>` : '')}</button>`;
  }
  const payKutu = () => '<div class="mly-pay"><span>Sonucumu rehberlik öğretmenimle paylaş</span><button class="mly-an ' + (PAYLAS ? 'on' : '') + '" data-pay aria-label="Paylaş" aria-pressed="' + PAYLAS + '"></button></div>'
    + '<p class="mly-not" style="margin-top:8px">Kapalıyken yalnız sen görürsün. Öğretmenler ve tahta bu sonucu görmez.</p>';
  function sonuc(R, hata) {
    SON = R;
    const k3 = R.sirali.slice(0, 3);
    const enPt = PT.slice().sort((a, b) => R.PTP[b] - R.PTP[a])[0];
    const ptNot = R.hedefPt && R.PTP[enPt] - R.PTP[R.hedefPt] >= 15 ? `Hedefin ${R.hedefPt}, ama kendini ${enPt} derslerinde daha güçlü görüyorsun. ${enPt} mesleklerine de bakmanı öneririz.`
      : R.hedefPt ? `Hedefin ${R.hedefPt}; ders değerlendirmenle uyumlu.` : `Ders değerlendirmene göre en güçlü olduğun puan türü ${enPt}.`;
    const liste = (FILTRE === 'hepsi' ? R.L : R.L.filter(x => x.m.pt === FILTRE)).slice(0, FILTRE === 'hepsi' ? 10 : 6);
    ic().innerHTML = ust('Sonucun')
      + (hata ? '<div class="mly-h">' + esc(hata) + '</div>' : '')
      + '<div class="mly-kt"><div class="mly-not" style="margin:0">İlgi kodun</div><div class="mly-kod">' + k3.map(t => `<b style="border-color:${TUR[t].r};color:${TUR[t].r}">${t}</b>`).join('') + '</div>'
      + '<div style="font-size:15px">' + k3.map(t => TUR[t].ad).join(', ') + '</div>'
      + '<div class="mly-not" style="margin:6px 0 0">Belirginlik: ' + BELIRGIN[R.belirgin] + '</div></div>'
      + '<div class="mly-kt">' + R.sirali.map(t => `<div class="mly-tur"><div class="tt"><b>${TUR[t].ad}</b><span>%${R.T[t]}</span></div><div class="mly-bar"><i style="width:${R.T[t]}%;background:${TUR[t].r}"></i></div></div>`).join('') + '</div>'
      + '<h2>Derslerin ve puan türü</h2><div class="mly-kt">' + PT.map(p => `<div class="mly-tur"><div class="tt"><b>${PT_AD[p]}</b><span>%${R.PTP[p]}</span></div><div class="mly-bar"><i style="width:${R.PTP[p]}%;background:${p === (R.hedefPt || enPt) ? '#22e8ff' : '#8fb8ff'}"></i></div></div>`).join('')
      + '<div class="mly-not" style="margin:10px 0 0">' + esc(ptNot) + '</div></div>'
      + (R.deger.length ? '<h2>Önem verdiklerin</h2><div class="mly-cip">' + R.deger.map(x => `<span>${esc(DEGER_AD[x])}</span>`).join('') + '</div>' : '')
      + '<h2>Sana en uyan meslekler</h2>'
      + '<div class="mly-cip">' + [['hepsi', 'Tümü']].concat(PT.map(p => [p, p])).map(([k, ad]) => `<button class="${FILTRE === k ? 'on' : ''}" data-f="${k}" aria-pressed="${FILTRE === k}">${esc(ad)}</button>`).join('') + '</div>'
      + liste.map(x => satir(x, R)).join('')
      + '<p class="mly-not">Uyum yüzdesi ilgilerin (yarısı), ders değerlendirmen (dörtte biri), önem verdiklerin ve çalışma ortamı tercihinle hesaplanır. Bir mesleğe dokunursan ne iş yaptığını ve neden sana uyduğunu görürsün.</p>'
      + '<button class="mly-b ik" data-tani>Meslekleri tanı</button>'
      + payKutu()
      + '<button class="mly-b ik" data-yeni>Anketi yeniden çöz</button>'
      + '<p class="mly-kay">Bu bir yönlendirmedir, kesin bir karar değildir. Model: Holland ilgi türleri (RIASEC). Gelecek bilgileri: Dünya Ekonomik Forumu Future of Jobs Report 2025, Dünya Sağlık Örgütü, UNESCO. Uyum hesabı ve diğer değerlendirmeler Atlas ekibinindir.</p>';
  }
  function eskiSonuc(P) {   // 17-24 Aralık'ta çözülen ilk sürümün sonucu (yalnız ilgi puanları)
    const sirali = SIRALI.slice().sort((a, b) => P[b] - P[a] || SIRALI.indexOf(a) - SIRALI.indexOf(b));
    ic().innerHTML = ust('Sonucun')
      + '<div class="mly-bilgi">Meslek Yolum geliştirildi. Artık derslerin, hedef puan türün, önem verdiklerin ve çalışma ortamı tercihin de hesaba katılıyor; 65 meslek için uyum yüzdesi görüyorsun. Daha ayrıntılı sonuç için yeni anketi çöz.</div>'
      + '<button class="mly-b" data-basla style="margin:0 0 16px">Yeni anketi çöz</button>'
      + '<h2>Önceki sonucun</h2><div class="mly-kt">' + sirali.map(t => `<div class="mly-tur"><div class="tt"><b>${TUR[t].ad}</b><span>%${P[t]}</span></div><div class="mly-bar"><i style="width:${P[t]}%;background:${TUR[t].r}"></i></div></div>`).join('') + '</div>'
      + '<button class="mly-b ik" data-tani>Meslekleri tanı</button>'
      + payKutu();
  }
  function tanit() {
    ic().innerHTML = ust('Meslekleri tanı')
      + '<p class="mly-p">Meslekler üniversite sınavındaki puan türüne göre ayrıldı. Bir mesleğe dokunursan ne iş yaptığını, hangi bölümde okunduğunu ve geleceğini görürsün.</p>'
      + '<div class="mly-cip">' + PT.map(p => `<button class="${TFILTRE === p ? 'on' : ''}" data-tf="${p}" aria-pressed="${TFILTRE === p}">${esc(PT_AD[p])} · ${MESLEK.filter(m => m.pt === p).length}</button>`).join('') + '</div>'
      + MESLEK.map((m, n) => ({ m, n })).filter(x => x.m.pt === TFILTRE).map(x => satir(x, null)).join('')
      + '<div class="mly-d"><small>Dünya Ekonomik Forumu, Future of Jobs Report 2025</small>2030\'a kadar dünyada 170 milyon yeni iş doğacağı, 92 milyon işin ortadan kalkacağı öngörülüyor; net artış 78 milyon iş. Etiketler bu rapordaki listelerden alındı: "Hızla artan" yüzde olarak en hızlı büyüyen, "Sayıca artan" en çok kişinin işe gireceği, "Azalan" en hızlı küçülen meslekler.</div>'
      + '<p class="mly-not">Puan türü ve bölüm adları üniversiteden üniversiteye değişebilir. Güncel taban puan ve sıralamalar için <a class="mly-a" href="https://yokatlas.yok.gov.tr" target="_blank" rel="noopener">YÖK Atlas</a> ve ÖSYM tercih kılavuzuna bak.</p>';
  }
  function ortamYaz(o) {
    return [['Çoğunlukla masa başında', 'Masa başı ve saha karışık', 'Çoğunlukla sahada, hareket hâlinde'][o.s], ['insanlarla az temas', 'insanlarla orta düzeyde temas', 'insanlarla sürekli iç içe'][o.i], o.e ? 'işler günden güne değişir' : 'düzenli bir iş akışı'].join(', ') + '.';
  }
  const liste = L => '<ul>' + L.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>';
  function meslek(n) {
    const m = MESLEK[n], R = SON, x = R ? R.L.find(y => y.n === n) : null;
    const nedenler = [], zor = [m.z];
    if (x) {
      const k = m.k.split('');
      const ilgiAd = TUR[k[0]].ad.toLowerCase() + ' ve ' + TUR[k[1]].ad.toLowerCase();
      if (x.fIlgi >= 80) nedenler.push(`Bu meslek ${ilgiAd} ilgiler ister; sende bunlar yüksek.`);
      else if (x.fIlgi < 60) zor.push(`Bu meslek ${ilgiAd} ilgiler ister; sende bunlar öne çıkmıyor.`);
      if (R.PTP[m.pt] >= 65) nedenler.push(`${m.pt} derslerinde kendini güçlü görüyorsun.`);
      if (x.eslesen.length) nedenler.push('Önem verdiğin ' + x.eslesen.map(dd => DEGER_AD[dd].toLowerCase()).join(' ve ') + ' bu meslekte öne çıkar.');
      if (x.fOrtam >= 70) nedenler.push('İstediğin çalışma ortamına uyuyor.');
      if (x.zayif.length) zor.push(x.zayif.map(dd => DERS_AD[dd]).join(' ve ') + ' bu meslek için önemli; bu dersleri zayıf ya da orta görüyorsun.');
      if (x.asim) zor.push(`Bu meslek ${m.y} yıllık bir eğitim ister; sen ${R.tol} yıla kadar okumayı düşünüyorsun.`);
    }
    const guclen = (x && x.zayif.length ? x.zayif : m.ds).map(dd => DERS_AD[dd]);
    const ne = [guclen.join(' ve ') + ' derslerinde düzenli soru çöz; ' + m.pt + ' denemelerinde bu derslerin netini takip et.', 'Bu mesleği yapan biriyle konuşmak ya da çalıştığı yeri görmek için rehberlik öğretmeninden yardım iste.', 'YÖK Atlas\'ta ilgilendiğin bölümün taban sıralamasını ve kontenjanını incele.'];
    ic().innerHTML = ust(m.ad)
      + (x ? `<div class="mly-kt mly-sat" style="align-items:center"><span>Sana uyum</span><span class="mly-yz ${uyumEt(x.s)}">%${x.s}</span></div>` : '')
      + '<div class="mly-d"><small>Ne iş yapar</small>' + esc(m.n) + '</div>'
      + '<div class="mly-d"><small>Çalışma ortamı</small>' + esc(ortamYaz(m.o)) + '</div>'
      + (nedenler.length ? '<div class="mly-d y"><small>Neden sana uygun</small>' + liste(nedenler) + '</div>' : '')
      + '<div class="mly-d a"><small>Seni zorlayabilecek yön</small>' + liste(zor) + '</div>'
      + '<div class="mly-d"><small>Üniversitede bölüm, puan türü ve süre</small>' + esc(m.b) + ' · ' + esc(m.pt) + ' · ' + m.y + ' yıl' + (m.nt ? '<p><em>' + esc(m.nt) + '</em></p>' : '') + '</div>'
      + '<div class="mly-d"><small>Önemli dersler</small>' + esc(m.ds.map(dd => DERS_AD[dd]).join(', ')) + '</div>'
      + (m.r ? '<div class="mly-d a"><small>Rekabet</small>Bu bölümlere genellikle sınavda ilk sıralardaki öğrenciler yerleşir. Güncel sıralamaya YÖK Atlas\'tan bak.</div>' : '')
      + '<div class="mly-d y"><small>Geleceği ve dünyadaki ihtiyaç</small>'
      + (m.w ? '<p>' + esc(W_AD[m.w][2]) + '</p>' : '') + (m.k2 ? '<p>' + esc(K2_AD[m.k2]) + '</p>' : '')
      + '<p>' + esc(m.g) + ' <em>(Atlas değerlendirmesi)</em></p></div>'
      + '<div class="mly-d"><small>Yapay zekâ etkisi</small>' + YZ_AD[m.yz] + '.</div>'
      + '<div class="mly-d"><small>Şimdi ne yapabilirsin</small>' + liste(ne) + '</div>'
      + '<p class="mly-not">Bölüm adları ve puan türleri üniversiteye göre değişebilir. Güncel bilgi: <a class="mly-a" href="https://yokatlas.yok.gov.tr" target="_blank" rel="noopener">YÖK Atlas</a>.</p>';
  }
  function anketBasla(devam) {
    const y = devam ? yarimOku() : null;
    if (y) { CEV = y.c; SIRA = y.s; } else { CEV = []; SIRA = 0; yarimSil(); }
    soru(); yukari();
  }
  async function ac(a) {
    A = a; kur(); CEV = []; SIRA = 0; SON = null; PAYLAS = false; YIGIN = []; FILTRE = 'hepsi'; TFILTRE = 'SAY';
    O.onclick = async ev => {
      const t = ev.target.closest('button'); if (!t || mesgul) return;
      if (t.hasAttribute('data-g')) {
        if (O.querySelector('.mly-sec')) {   // ankette: bir önceki soru; ilk soruda anketin açıldığı ekran
          if (SIRA > 0) { SIRA--; yarimYaz(); soru(); return yukari(); }
          const f = YIGIN[YIGIN.length - 1]; if (f) { f(); return yukari(); } return kapat();
        }
        return geriGit();
      }
      if (t.hasAttribute('data-basla') || t.hasAttribute('data-yeni')) return anketBasla(false);
      if (t.hasAttribute('data-devam')) return anketBasla(true);
      if (t.hasAttribute('data-tani')) return git(tanit);
      if (t.dataset.tf) { TFILTRE = t.dataset.tf; tanit(); return; }
      if (t.dataset.f) { FILTRE = t.dataset.f; if (SON) sonuc(SON); return; }
      if (t.dataset.c != null) {
        CEV[SIRA] = Number(t.dataset.c);
        if (SIRA + 1 >= SORU.length) { mesgul = true; try { await bitir(); } finally { mesgul = false; } return; }
        SIRA++; yarimYaz(); soru(); return yukari();
      }
      if (t.dataset.dg != null) {
        const v = Number(t.dataset.dg), s = Array.isArray(CEV[SIRA]) ? CEV[SIRA].slice() : [];
        const i = s.indexOf(v); if (i >= 0) s.splice(i, 1); else if (s.length < 3) s.push(v);
        CEV[SIRA] = s.sort((p, r) => p - r); soru(); return;
      }
      if (t.hasAttribute('data-dgok')) {
        if (!Array.isArray(CEV[SIRA]) || CEV[SIRA].length !== 3) return;
        SIRA++; yarimYaz(); soru(); return yukari();
      }
      if (t.dataset.m != null) return git(() => meslek(Number(t.dataset.m)));
      if (t.hasAttribute('data-pay')) {
        mesgul = true; const yeni = !PAYLAS;
        try { const r = await rpc('umal_meslek_paylas', { p_paylas: yeni }); if (r.hata) throw new Error('x'); PAYLAS = yeni; t.classList.toggle('on', PAYLAS); t.setAttribute('aria-pressed', PAYLAS); }
        catch (e) { A.uyar('Paylaşım ayarı kaydedilemedi; bağlantını kontrol et.'); }
        mesgul = false;
      }
    };
    ic().innerHTML = ust('Meslek Yolum') + '<p class="mly-not">Yükleniyor…</p>';
    let d; try { d = await rpc('umal_meslek_benim'); } catch (e) { ic().innerHTML = ust('Meslek Yolum') + '<div class="mly-h">Yüklenemedi; bağlantını kontrol et.</div>'; return; }
    if (d.hata) { ic().innerHTML = ust('Meslek Yolum') + '<div class="mly-h">Oturumun doğrulanamadı.</div>'; return; }
    if (d.sonuc && SIRALI.every(k => typeof d.sonuc[k] === 'number')) {
      PAYLAS = !!d.paylas;
      // yeni sürüm sonucu: cevaplar sunucudan (umal_meslek_benim cevap döndürüyorsa) ya da bu cihazdan; puanlar sunucudakiyle aynıysa yeniden hesaplanır
      let a = d.cevap && d.cevap.v === 2 ? d.cevap.a : null;
      if (!a && !(d.cevap && d.cevap.v !== 2)) { try { a = localStorage.getItem('umalMeslek2Son:' + A.no()); } catch (e) {} }
      const c = coz(a);
      if (c) { const R = hesapla(c); if (SIRALI.every(k => R.T[k] === d.sonuc[k])) return git(() => sonuc(R)); }
      return git(() => eskiSonuc(d.sonuc));
    }
    git(giris);
  }
  window.UmalMeslek = { ac, kapat, derinlik };
})();
