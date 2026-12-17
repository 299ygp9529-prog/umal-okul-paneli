// 17 Aralık 2026: Meslek Yolum (öğrenci sayfası). Holland (RIASEC) ilgi modeline dayanan kısa bir anket: 24 ilgi sorusu + 6 yetenek sorusu.
// Sonuç yalnız öğrenciye görünür; öğrenci "rehberlik öğretmenimle paylaş" derse rehberliğe de görünür (varsayılan kapalı).
// Tam ekran katman; ek polling yok. Sayfa açılışında 1 sorgu (umal_meslek_benim), kayıtta 1 sorgu, paylaşım anahtarında 1 sorgu.
(() => {
  'use strict';
  let O = null, A = null, mesgul = false, SORU = [], CEV = [], SIRA = 0, SON = null, PAYLAS = false;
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
  // 4'er ilgi sorusu (cevap: 0 hoşlanmam, 1 fark etmez, 2 hoşlanırım)
  const ILGI = {
    R: ['Bir aleti, makineyi ya da elektronik cihazı söküp nasıl çalıştığına bakmak', 'Elle bir şey yapmak: maket, tamir, ahşap ya da devre', 'Açık havada, arazide ya da atölyede çalışmak', 'Araç, robot ya da drone gibi şeylerle uğraşmak'],
    I: ['Bir olayın ya da sorunun nedenini deney ve araştırmayla bulmak', 'Zor bir matematik ya da mantık problemini uzun uzun çözmeye çalışmak', 'Bilim, uzay ya da teknoloji hakkında okumak ve izlemek', 'Veriye bakıp bir kural ya da örüntü bulmak'],
    A: ['Resim, müzik, yazı ya da video gibi kendi işlerimi üretmek', 'Bir şeyin görünüşünü ya da tasarımını daha güzel hâle getirmek', 'Hikâye, senaryo ya da oyun fikri kurmak', 'Farklı ve özgün bir şey denemek, kuralları esnetmek'],
    S: ['Bir arkadaşıma konuyu anlatıp öğrenmesine yardım etmek', 'Üzgün birini dinleyip ona destek olmak', 'Grupla çalışmak ve başkalarının sorunlarıyla ilgilenmek', 'Gönüllü olup topluma ya da hayvanlara yararlı olmak'],
    E: ['Bir grubu yönetmek ya da bir etkinliği baştan sona organize etmek', 'İnsanları bir fikre ikna etmek, sunum ya da konuşma yapmak', 'Kendi işimi kurmak ya da bir ürünü satmak', 'Yarışmalı bir ortamda hedef koyup kazanmaya çalışmak'],
    C: ['Bir tabloyu, listeyi ya da dosyayı düzenli ve eksiksiz tutmak', 'Planı ve programı belli, kuralları net işler yapmak', 'Hesap, bütçe ya da kayıtlarla uğraşmak', 'Bir işi adım adım, hatasız tamamlamak']
  };
  const GUC = {
    R: 'El becerisi ve teknik işlerde', I: 'Araştırma ve problem çözmede', A: 'Yaratıcılık ve tasarımda',
    S: 'İnsanları anlama ve onlara yardım etmede', E: 'Liderlik ve ikna etmede', C: 'Düzen ve titizlik gerektiren işlerde'
  };
  // Meslekler: [ad, ana tür, ikinci tür, üniversite bölümleri, YZ etkisi, not, WEF]
  // YZ etkisi: gelişir / destekler / dönüşür / yeni iş. WEF: 'artan' ya da 'azalan' yalnız WEF Future of Jobs 2025 raporunda yer alanlar için.
  const MESLEK = [
    ['Makine mühendisi', 'R', 'I', 'Makine Mühendisliği', 'destekler', 'Tasarım ve üretimde yazılım ve yapay zekâ araçlarıyla birlikte çalışır.'],
    ['Elektrik-elektronik mühendisi', 'R', 'I', 'Elektrik-Elektronik Mühendisliği', 'gelişir', 'Enerji, haberleşme ve gömülü sistemlerde iş alanı geniştir.'],
    ['İnşaat mühendisi', 'R', 'E', 'İnşaat Mühendisliği', 'destekler', 'Şantiye ve proje yönetimi insan işi olarak kalır; hesap ve çizim araçları gelişiyor.'],
    ['Mekatronik ve robotik mühendisi', 'R', 'I', 'Mekatronik Mühendisliği, Robotik, Mekatronik', 'gelişir', 'Makine, elektronik ve yazılımı birleştirir; otomasyon bu alanı büyütüyor.'],
    ['Yenilenebilir enerji mühendisi', 'R', 'I', 'Enerji Sistemleri Mühendisliği, Çevre Mühendisliği, Elektrik-Elektronik', 'gelişir', 'Güneş, rüzgâr ve enerji depolama alanları büyüyor.', 'artan'],
    ['Pilot', 'R', 'E', 'Sivil Havacılık, Pilotaj, Uçak Mühendisliği', 'destekler', 'Otomasyon yardımcıdır; sorumluluk ve karar pilotta kalır.'],
    ['Yazılım geliştirici', 'I', 'C', 'Bilgisayar Mühendisliği, Yazılım Mühendisliği', 'dönüşür', 'Yapay zekâ kod yazmaya yardım eder; sorunu tanımlayan ve sistemi kuran kişiye ihtiyaç sürer.', 'artan'],
    ['Yapay zekâ ve makine öğrenmesi uzmanı', 'I', 'C', 'Bilgisayar Mühendisliği, Yapay Zekâ Mühendisliği, Matematik, İstatistik', 'yeni iş', 'Yapay zekâ sistemlerini kuran ve geliştiren meslek.', 'artan'],
    ['Veri bilimci', 'I', 'C', 'İstatistik, Matematik, Bilgisayar Mühendisliği, Endüstri Mühendisliği', 'gelişir', 'Veriden karar çıkarır; her sektör bu uzmanlığa ihtiyaç duyuyor.', 'artan'],
    ['Doktor', 'I', 'S', 'Tıp', 'destekler', 'Yapay zekâ tanıya yardım eder; hasta ile ilgilenme ve karar hekimde kalır.'],
    ['Eczacı', 'I', 'S', 'Eczacılık', 'dönüşür', 'İlaç bilgisi ve danışmanlık öne çıkar; rutin işler otomatikleşiyor.'],
    ['Araştırmacı bilim insanı', 'I', 'R', 'Fizik, Kimya, Biyoloji, Moleküler Biyoloji ve Genetik', 'destekler', 'Yapay zekâ analizi hızlandırır; soruyu soran ve deneyi kuran kişi gerekir.'],
    ['Mimar', 'A', 'R', 'Mimarlık', 'dönüşür', 'Çizim ve görselleştirme araçları hızlanıyor; tasarım kararı ve yer bilgisi mimarın işi.'],
    ['Kullanıcı deneyimi (UX) ve grafik tasarımcı', 'A', 'I', 'Grafik Tasarım, Endüstri Ürünleri Tasarımı, İletişim Tasarımı', 'dönüşür', 'Yapay zekâ taslak üretir; fikir, zevk ve kullanıcıyı anlamak tasarımcıda kalır.'],
    ['Oyun tasarımcısı', 'A', 'I', 'Oyun Tasarımı, Bilgisayar Programcılığı, Yazılım Mühendisliği', 'yeni iş', 'Hikâye, görsel ve kodu bir araya getirir.'],
    ['Endüstriyel tasarımcı', 'A', 'R', 'Endüstri Ürünleri Tasarımı, Endüstriyel Tasarım', 'destekler', 'Ürünün biçimini ve kullanımını tasarlar.'],
    ['Yazar, gazeteci ve içerik üreticisi', 'A', 'S', 'Gazetecilik, Radyo-Televizyon-Sinema, Türk Dili ve Edebiyatı', 'dönüşür', 'Yapay zekâ metin üretir; özgün bakış, doğrulama ve güven önem kazanır.'],
    ['Film ve medya yapımcısı', 'A', 'E', 'Sinema ve Televizyon, Radyo-Televizyon-Sinema', 'dönüşür', 'Üretim araçları kolaylaşıyor; hikâye anlatma ve yönetme ayrışır.'],
    ['Öğretmen', 'S', 'A', 'Öğretmenlik programları (Matematik, Fen, Edebiyat, Yabancı Dil vb.)', 'destekler', 'Yapay zekâ ödev ve materyalde yardım eder; motivasyon ve ilişki öğretmenin işi.'],
    ['Psikolog ve psikolojik danışman', 'S', 'I', 'Psikoloji, Psikolojik Danışmanlık ve Rehberlik', 'destekler', 'İnsanı dinlemek ve güven kurmak yerine konamaz.'],
    ['Hemşire ve fizyoterapist', 'S', 'R', 'Hemşirelik, Fizyoterapi ve Rehabilitasyon', 'gelişir', 'Yaşlanan nüfusla birlikte ihtiyaç artıyor; bakım insan işi olarak kalır.'],
    ['Diyetisyen', 'S', 'I', 'Beslenme ve Diyetetik', 'destekler', 'Kişiye özel danışmanlık ve takip.'],
    ['Sosyal hizmet uzmanı', 'S', 'E', 'Sosyal Hizmet', 'gelişir', 'Aile, çocuk ve toplum alanında insanla birebir çalışır.'],
    ['Girişimci ve işletmeci', 'E', 'I', 'İşletme, Girişimcilik, Endüstri Mühendisliği', 'destekler', 'Yapay zekâ bir işi kurmayı ucuzlatıyor; fikir ve risk almak sende.'],
    ['Avukat', 'E', 'S', 'Hukuk', 'dönüşür', 'Belge ve içtihat taraması hızlanıyor; müvekkil ile ilişki ve savunma avukatta kalır.'],
    ['Pazarlama ve marka yöneticisi', 'E', 'A', 'İşletme, Reklamcılık, Halkla İlişkiler ve Tanıtım', 'dönüşür', 'İçerik üretimi hızlanıyor; strateji ve insanı anlamak öne çıkar.'],
    ['Uluslararası ticaret ve dış ticaret uzmanı', 'E', 'C', 'Uluslararası Ticaret ve Lojistik, Uluslararası İlişkiler, İşletme', 'destekler', 'Dil, mevzuat ve müzakere bilgisi gerekir.'],
    ['Diplomat ve kamu yöneticisi', 'E', 'S', 'Uluslararası İlişkiler, Siyaset Bilimi, Kamu Yönetimi', 'destekler', 'Müzakere ve temsil insan işi olarak kalır.'],
    ['Ürün yöneticisi', 'E', 'I', 'İşletme, Endüstri Mühendisliği, Bilgisayar Mühendisliği', 'gelişir', 'Teknik ekip ve müşteri arasında köprü kurar; yeni bir meslek alanı.'],
    ['Muhasebeci ve mali müşavir', 'C', 'E', 'Muhasebe ve Finans Yönetimi, İşletme, İktisat', 'dönüşür', 'Rutin kayıt işleri otomatikleşiyor; danışmanlık ve denetim yönü öne çıkıyor.', 'azalan'],
    ['Finans analisti ve bankacı', 'C', 'I', 'Bankacılık ve Finans, İktisat, İşletme', 'dönüşür', 'Analiz araçları değişiyor; yorum ve müşteri ilişkisi önem kazanıyor.'],
    ['Siber güvenlik uzmanı', 'C', 'I', 'Bilgisayar Mühendisliği, Siber Güvenlik, Bilişim Sistemleri', 'gelişir', 'Dijital sistemler arttıkça güvenlik ihtiyacı büyüyor.', 'artan'],
    ['Finans teknolojileri (fintech) mühendisi', 'C', 'I', 'Bilgisayar Mühendisliği, Yönetim Bilişim Sistemleri, Bankacılık ve Finans', 'yeni iş', 'Finans ve yazılımı birleştirir.', 'artan'],
    ['Lojistik ve tedarik zinciri uzmanı', 'C', 'E', 'Lojistik Yönetimi, Endüstri Mühendisliği, Uluslararası Ticaret ve Lojistik', 'destekler', 'Planlama ve optimizasyon araçlarıyla birlikte çalışır.'],
    ['Aktüer', 'C', 'I', 'Aktüerya, Matematik, İstatistik', 'destekler', 'Risk ve sigorta hesapları; matematik ve istatistik ister.']
  ];
  const YZ_AD = { 'gelişir': 'Yapay zekâ bu mesleği büyütür', 'destekler': 'Yapay zekâ bu mesleğe yardım eder', 'dönüşür': 'Yapay zekâ bu mesleği dönüştürür', 'yeni iş': 'Yapay zekâyla ortaya çıkan meslek' };
  const CSS = `
.mly,.mly *{box-sizing:border-box}
.mly{position:fixed;inset:0;z-index:9000;background:#0b1626;color:#fff;overflow-y:auto;font:16px/1.45 -apple-system,"Segoe UI",system-ui,sans-serif}
.mly-ic{width:100%;max-width:560px;margin:0 auto;padding:18px 16px 36px}
.mly-ust{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.mly-geri{width:42px;height:42px;flex:none;border-radius:12px;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);display:grid;place-items:center;cursor:pointer;padding:0}
.mly-geri svg{width:20px;height:20px;fill:none;stroke:#cfe0f5;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.mly h1{font-size:22px;margin:0;font-weight:800}
.mly h2{font-size:15px;margin:22px 0 10px;color:#9fb3cc;font-weight:700}
.mly-not{color:#9fb3cc;font-size:13px;margin:0 0 14px}
.mly-p{color:#d5e2f3;margin:0 0 12px}
.mly-b{font:inherit;font-weight:800;background:#22e8ff;color:#06121f;border:0;border-radius:14px;padding:14px 18px;font-weight:800;font-size:16px;cursor:pointer;width:100%;margin-top:8px}
.mly-b.ik{background:transparent;color:#cfe0f5;border:1.5px solid rgba(255,255,255,.25)}
.mly-ilerle{height:6px;border-radius:3px;background:rgba(255,255,255,.1);margin:4px 0 22px;overflow:hidden}
.mly-ilerle i{display:block;height:100%;background:#22e8ff;border-radius:3px}
.mly-say{color:#9fb3cc;font-size:13px;margin:0 0 8px}
.mly-s{font-size:20px;font-weight:700;margin:0 0 20px;line-height:1.35}
.mly-sec{font:inherit;display:block;width:100%;text-align:center;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;border-radius:16px;padding:16px;margin-bottom:10px;font-size:17px;cursor:pointer}
.mly-sec.on{border-color:#22e8ff;background:rgba(34,232,255,.14);color:#22e8ff;font-weight:700}
.mly-tur{margin:0 0 14px}
.mly-tur div.tt{display:flex;justify-content:space-between;gap:10px;font-size:15px;margin-bottom:5px}
.mly-tur b{font-weight:700}.mly-tur span{color:#9fb3cc}
.mly-bar{height:10px;border-radius:5px;background:rgba(255,255,255,.1);overflow:hidden}
.mly-bar i{display:block;height:100%;border-radius:5px}
.mly-k{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;text-align:left;border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;border-radius:16px;padding:14px 16px;margin-bottom:10px;cursor:pointer;font:inherit}
.mly-k b{display:block;font-size:16px}.mly-k small{color:#9fb3cc;font-size:13px}
.mly-k i{font-style:normal;font-weight:800;font-size:13px;white-space:nowrap;border-radius:999px;padding:4px 10px;border:1.5px solid rgba(255,255,255,.25);color:#cfe0f5}
.mly-k i.y{border-color:#3ef08a;color:#3ef08a}.mly-k i.o{border-color:#22e8ff;color:#22e8ff}
.mly-d{border-left:3px solid #22e8ff;background:rgba(255,255,255,.06);border-radius:0 12px 12px 0;padding:10px 13px;margin-bottom:12px}
.mly-d small{display:block;color:#9fb3cc;font-size:12px;margin-bottom:2px}
.mly-pay{display:flex;align-items:center;justify-content:space-between;gap:14px;border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);border-radius:16px;padding:14px 16px;margin-top:18px}
.mly-pay span{font-size:14px;color:#d5e2f3}
.mly-an{width:52px;height:30px;flex:none;border-radius:15px;border:1.5px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);position:relative;cursor:pointer;padding:0}
.mly-an::after{content:"";position:absolute;top:3px;left:3px;width:21px;height:21px;border-radius:50%;background:#cfe0f5;transition:transform .18s}
.mly-an.on{background:#22e8ff;border-color:#22e8ff}.mly-an.on::after{transform:translateX(22px);background:#06121f}
.mly-h{color:#ff8a95;margin-top:12px}
.mly-kay{color:#9fb3cc;font-size:12px;margin:18px 0 0}`;
  function kur() {
    if (O) return O;
    if (!document.getElementById('mly-css')) { const st = document.createElement('style'); st.id = 'mly-css'; st.textContent = CSS; document.head.appendChild(st); }
    O = document.createElement('div'); O.className = 'mly'; O.setAttribute('role', 'dialog'); O.setAttribute('aria-label', 'Meslek Yolum');
    O.innerHTML = '<div class="mly-ic"></div>'; document.body.appendChild(O);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    return O;
  }
  function kapat() { if (O) { O.remove(); O = null; } try { document.documentElement.style.overflow = ''; } catch (e) {} SON = null; }
  const ic = () => kur().querySelector('.mly-ic');
  const GERI = '<button class="mly-geri" data-g aria-label="Geri"><svg viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></svg></button>';
  async function rpc(ad, p) {
    const { data, error } = await A.sb.rpc(ad, Object.assign({ p_no: A.no(), p_kod: A.kod() }, p || {}));
    if (error) throw error; return data || {};
  }
  function sorular() {   // türler sırayla karışık gelir: R I A S E C R I A S E C ...; en sonda 6 yetenek sorusu
    const q = [];
    for (let i = 0; i < 4; i++) SIRALI.forEach(t => q.push({ t, y: 'i', m: ILGI[t][i] }));
    SIRALI.forEach(t => q.push({ t, y: 'g', m: GUC[t] }));
    return q;
  }
  function puanla(cev) {   // tür başına 0-100: ilgi (4 soru x 0-2) 80 puan, yetenek (0-2) 20 puan
    const P = {}; SIRALI.forEach(t => { P[t] = 0; });
    SORU.forEach((q, i) => { const v = Number(cev[i]) || 0; P[q.t] += q.y === 'i' ? v * 10 : v * 10; });
    SIRALI.forEach(t => { P[t] = Math.max(0, Math.min(100, Math.round(P[t]))); });
    return P;
  }
  function onerilen(P) {
    return MESLEK.map((j, n) => ({ j, n, s: 2 * P[j[1]] + P[j[2]] })).sort((a, b) => b.s - a.s || a.n - b.n).slice(0, 8);
  }
  function giris(hata) {
    ic().innerHTML = '<div class="mly-ust">' + GERI + '<h1>Meslek Yolum</h1></div>'
      + '<p class="mly-p">Bu kısa anket neleri sevdiğini ve kendini nelerde iyi bulduğunu soruyor. Sonunda sana uyan meslek türlerini ve örnek meslekleri görürsün; mesleklerin üniversitede hangi bölümlerle ilgili olduğu da yazar.</p>'
      + '<p class="mly-not">30 soru, yaklaşık 4 dakika. Doğru ya da yanlış cevap yoktur. Sonucun yalnız sana görünür; istersen rehberlik öğretmenine de gösterebilirsin.</p>'
      + (hata ? '<div class="mly-h">' + esc(hata) + '</div>' : '')
      + '<button class="mly-b" data-basla>Başla</button>';
  }
  function soru() {
    const q = SORU[SIRA], toplam = SORU.length, ilgi = q.y === 'i';
    const sec = ilgi ? ['Hoşlanmam', 'Fark etmez', 'Hoşlanırım'] : ['Pek değil', 'Orta', 'İyiyim'];
    ic().innerHTML = '<div class="mly-ust">' + GERI + '<h1>Meslek Yolum</h1></div>'
      + '<p class="mly-say">' + (SIRA + 1) + ' / ' + toplam + '</p>'
      + '<div class="mly-ilerle"><i style="width:' + Math.round(SIRA / toplam * 100) + '%"></i></div>'
      + '<p class="mly-not">' + (ilgi ? 'Şunu yapmaktan ne kadar hoşlanırsın?' : 'Kendini şu konuda nasıl görüyorsun?') + '</p>'
      + '<p class="mly-s">' + esc(q.m) + '</p>'
      + sec.map((s, v) => `<button class="mly-sec ${CEV[SIRA] === v ? 'on' : ''}" data-c="${v}">${s}</button>`).join('');
  }
  async function bitir() {
    const P = puanla(CEV);
    ic().innerHTML = '<div class="mly-ust">' + GERI + '<h1>Meslek Yolum</h1></div><p class="mly-not">Sonuç hazırlanıyor…</p>';
    let kayitli = true;
    try { const r = await rpc('umal_meslek_kaydet', { p_ilgi: P, p_cevap: CEV }); if (r.hata) kayitli = false; } catch (e) { kayitli = false; }
    PAYLAS = false; sonuc(P, kayitli ? '' : 'Sonucun kaydedilemedi; ekranda görebilirsin ama sonra tekrar açınca görünmeyebilir.');
  }
  function sonuc(P, hata) {
    SON = P;
    const sirali = SIRALI.slice().sort((a, b) => P[b] - P[a] || SIRALI.indexOf(a) - SIRALI.indexOf(b)), ilk3 = sirali.slice(0, 3).filter((t, i) => i === 0 || P[t] >= 40);   // eşleşme yoksa yalnız gerçekten yüksek olanlar yazılır
    const oner = onerilen(P), enYuksek = oner.length ? oner[0].s : 1;
    ic().innerHTML = '<div class="mly-ust">' + GERI + '<h1>Sonucun</h1></div>'
      + '<p class="mly-p">En yüksek çıkan tür' + (ilk3.length > 1 ? 'lerin' : 'in') + ': <b>' + ilk3.map(t => TUR[t].ad).join(', ') + '</b>.</p>'
      + '<p class="mly-not">Bu bir eğilimdir, kesin bir tahmin değildir. İlgilerin zamanla değişir; sonucu bir başlangıç olarak kullan.</p>'
      + sirali.map(t => `<div class="mly-tur"><div class="tt"><b>${TUR[t].ad}</b><span>%${P[t]}</span></div><div class="mly-bar"><i style="width:${P[t]}%;background:${TUR[t].r}"></i></div></div>`).join('')
      + (hata ? '<div class="mly-h">' + esc(hata) + '</div>' : '')
      + '<h2>Sana uyabilecek meslekler</h2>'
      + oner.map(x => { const e = x.s / 300, et = e >= .75 ? ['Çok uygun', 'y'] : e >= .55 ? ['Uygun', 'o'] : ['Bakılabilir', '']; return `<button class="mly-k" data-m="${x.n}"><span><b>${esc(x.j[0])}</b><small>${TUR[x.j[1]].ad} · ${TUR[x.j[2]].ad}</small></span><i class="${et[1]}">${et[0]}</i></button>`; }).join('')
      + '<div class="mly-pay"><span>Sonucumu rehberlik öğretmenimle paylaş</span><button class="mly-an ' + (PAYLAS ? 'on' : '') + '" data-pay aria-label="Paylaş" aria-pressed="' + PAYLAS + '"></button></div>'
      + '<p class="mly-not" style="margin-top:8px">Kapalıyken yalnız sen görürsün. Öğretmenler ve tahta bu sonucu görmez.</p>'
      + '<button class="mly-b ik" data-yeni>Anketi yeniden çöz</button>'
      + '<p class="mly-kay">Model: Holland ilgi türleri (RIASEC). İş dünyası bilgileri için: Dünya Ekonomik Forumu, Future of Jobs Report 2025. Diğer değerlendirmeler Atlas ekibinindir.</p>';
  }
  function meslek(n) {
    const j = MESLEK[n], wef = j[6];
    ic().innerHTML = '<div class="mly-ust">' + GERI + '<h1>' + esc(j[0]) + '</h1></div>'
      + '<div class="mly-d"><small>İlgi türü</small>' + TUR[j[1]].ad + ' · ' + TUR[j[2]].ad + '</div>'
      + '<div class="mly-d"><small>Üniversitede ilgili bölümler</small>' + esc(j[3]) + '</div>'
      + '<div class="mly-d"><small>Yapay zekâ etkisi</small>' + YZ_AD[j[4]] + '. ' + esc(j[5]) + '</div>'
      + (wef ? '<div class="mly-d"><small>Dünya Ekonomik Forumu, Future of Jobs 2025</small>' + (wef === 'artan' ? 'Bu meslek 2025–2030 döneminde hızla artan işler arasında sayılıyor.' : 'Bu meslek 2025–2030 döneminde azalması beklenen işler arasında sayılıyor.') + '</div>' : '')
      + '<p class="mly-not">Bölüm adları üniversiteden üniversiteye değişebilir. Tercih yaparken güncel YKS kılavuzuna ve rehberlik öğretmenine bak.</p>';
  }
  async function ac(a) {
    A = a; kur(); SORU = sorular(); CEV = []; SIRA = 0; SON = null; PAYLAS = false;
    O.onclick = async ev => {
      const t = ev.target.closest('button'); if (!t || mesgul) return;
      if (t.hasAttribute('data-g')) {
        if (O.querySelector('.mly-sec')) { if (SIRA > 0) { SIRA--; return soru(); } return giris(); }
        if (O.querySelector('[data-m]') || O.querySelector('.mly-d')) { if (SON && !O.querySelector('[data-m]')) return sonuc(SON); return kapat(); }
        return kapat();
      }
      if (t.hasAttribute('data-basla') || t.hasAttribute('data-yeni')) { CEV = []; SIRA = 0; SON = null; return soru(); }
      if (t.dataset.c != null) {
        CEV[SIRA] = Number(t.dataset.c);
        if (SIRA + 1 >= SORU.length) { mesgul = true; try { await bitir(); } finally { mesgul = false; } return; }
        SIRA++; return soru();
      }
      if (t.dataset.m != null) return meslek(Number(t.dataset.m));
      if (t.hasAttribute('data-pay')) {
        mesgul = true; const yeni = !PAYLAS;
        try { const r = await rpc('umal_meslek_paylas', { p_paylas: yeni }); if (r.hata) throw new Error('x'); PAYLAS = yeni; t.classList.toggle('on', PAYLAS); t.setAttribute('aria-pressed', PAYLAS); }
        catch (e) { A.uyar('Paylaşım ayarı kaydedilemedi; bağlantını kontrol et.'); }
        mesgul = false;
      }
    };
    ic().innerHTML = '<div class="mly-ust">' + GERI + '<h1>Meslek Yolum</h1></div><p class="mly-not">Yükleniyor…</p>';
    let d; try { d = await rpc('umal_meslek_benim'); } catch (e) { ic().innerHTML = '<div class="mly-ust">' + GERI + '<h1>Meslek Yolum</h1></div><div class="mly-h">Yüklenemedi; bağlantını kontrol et.</div>'; return; }
    if (d.hata) { ic().innerHTML = '<div class="mly-ust">' + GERI + '<h1>Meslek Yolum</h1></div><div class="mly-h">Oturumun doğrulanamadı.</div>'; return; }
    if (d.sonuc && SIRALI.every(k => typeof d.sonuc[k] === 'number')) { PAYLAS = !!d.paylas; return sonuc(d.sonuc); }
    giris();
  }
  window.UmalMeslek = { ac, kapat };
})();
