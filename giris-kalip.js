/* Ortak giriş kalıbı (1 Ocak 2027, Ahmet: "Bu 3 ekran aynı olmalı, hem mobilde hem bilgisayarda").
   Yönetim girişinin (index.html) iskeleti buraya kopyalanır; öğrenci ve veli sayfasının KENDİ giriş formu (#sekme, #giris, velide #sifre)
   olduğu gibi bu kartın içine taşınır. Kimlikler, düğmeler ve giriş kodu değişmez; giriş ekranı kapanınca kalıp da gizlenir.
   Üretim: araclar/giris-kalip/uret_js.py (index.html'den). */
(function () {
  'use strict';
  var me = document.currentScript, tur = me && me.getAttribute('data-tur');
  var AD = tur === 'veli' ? ['Veli Paneli', 'Veli', 'İlk girişte okulun verdiği veli kodunu yazın, ardından kendi şifrenizi belirlersiniz · Şifrenizi unutursanız okul idaresinden yeni veli kodu isteyin']
    : ['Öğrenci Paneli', 'Öğrenci', 'İlk girişte fişteki kodu yazarsın, sonra kendi şifreni belirlersin · Özel anketleri yalnız rehberlik servisi görür · Şifreni kimseyle paylaşma'];
  var sek = document.getElementById('sekme'), gir = document.getElementById('giris'), sf = tur === 'veli' ? document.getElementById('sifre') : null, main = document.querySelector('body > main');
  if (!sek || !gir || !main) return;
  var t = document.createElement('div'); t.innerHTML = "<div id=\"gkGiris\" class=\"giris\"><i class=\"isik bir\"></i><i class=\"isik iki\"></i>\n  <div class=\"giris-marka\"><b class=\"aa-ad\" data-aa-hedef><span class=\"k1\">A</span><span class=\"k2\">t</span><span class=\"k3\">l</span><span class=\"k4\">a</span><span class=\"k5\">s</span></b><small class=\"aa-alt\">Okul yönetim paneli</small></div>\n  <aside class=\"gt\" aria-hidden=\"true\">\n    <div class=\"gt-ust\"><img class=\"gt-logo\" src=\"/okul-logo.webp\" alt=\"\"><div class=\"gt-ad\"><span class=\"gt-ad1\">ÜMRANİYE MERKEZ</span><span class=\"gt-ad2\">Anadolu Lisesi</span><span class=\"gt-yil\"><i></i>1965'ten bu yana<i></i></span><span class=\"gt-slogan\">1965 yılından bugüne ve bugünden geleceğe nitelikli eğitimin adresiyiz.</span></div></div>\n    <figure class=\"gt-ata\"><div class=\"gt-cerceve\"><img src=\"/giris-ataturk.jpg\" alt=\"\" loading=\"lazy\"></div>\n      <figcaption><q>Öğretmenler! Yeni nesil sizin eseriniz olacaktır.</q><cite>Mustafa Kemal Atatürk · 1924</cite></figcaption></figure>\n    <div class=\"gt-alt\"><span class=\"gt-atlas\">ATLAS</span>\n      <div class=\"gt-baglar\">\n        <a href=\"https://www.instagram.com/umraniyemerkezanadolu/\" target=\"_blank\" rel=\"noopener\"><svg class=\"ig\" viewBox=\"0 0 24 24\"><defs><radialGradient id=\"igRenk\" cx=\"30%\" cy=\"107%\" r=\"150%\"><stop offset=\"0\" stop-color=\"#fdf497\"/><stop offset=\".05\" stop-color=\"#fdf497\"/><stop offset=\".45\" stop-color=\"#fd5949\"/><stop offset=\".6\" stop-color=\"#d6249f\"/><stop offset=\".9\" stop-color=\"#285AEB\"/></radialGradient></defs><rect x=\"1.5\" y=\"1.5\" width=\"21\" height=\"21\" rx=\"6\" fill=\"url(#igRenk)\"/><rect x=\"5.6\" y=\"5.6\" width=\"12.8\" height=\"12.8\" rx=\"4\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.7\"/><circle cx=\"12\" cy=\"12\" r=\"3.1\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.7\"/><circle cx=\"16.1\" cy=\"7.9\" r=\".95\" fill=\"#fff\"/></svg>umraniyemerkezanadolu</a>\n        <a href=\"https://umraniyemerkezal.meb.k12.tr\" target=\"_blank\" rel=\"noopener\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M3.5 12h17M12 3.5c2.4 2.6 3.6 5.4 3.6 8.5s-1.2 5.9-3.6 8.5c-2.4-2.6-3.6-5.4-3.6-8.5s1.2-5.9 3.6-8.5z\"/></svg>umraniyemerkezal.meb.k12.tr</a>\n      </div></div>\n  </aside>\n  <div class=\"kutu\">\n    <div class=\"logo-cerceve\"><i class=\"halka\"></i><i class=\"halka iki\"></i><img src=\"/okul-logo.webp\" alt=\"Ümraniye Merkez Anadolu Lisesi\"></div>\n    <div class=\"atlas\" aria-label=\"Atlas\"><span>A</span><span>T</span><span>L</span><span>A</span><span>S</span></div>\n    <div class=\"baslik\">Okul Yönetim Paneli</div>\n    <div class=\"alt\">Ümraniye Merkez Anadolu Lisesi</div>\n    " + '</div></div>';
  var w = t.firstElementChild, kutu = w.querySelector('.kutu');
  w.querySelector('.giris-marka .aa-alt').textContent = AD[1]; kutu.querySelector('.baslik').textContent = AD[0];
  kutu.appendChild(sek); kutu.appendChild(gir); if (sf) kutu.appendChild(sf);
  var not = document.createElement('div'); not.className = 'not gk-not'; not.textContent = AD[2]; kutu.appendChild(not);
  [gir, sf].forEach(function (k) { if (!k) return; k.querySelectorAll('.sifre-kutu2').forEach(function (e) { e.classList.add('sifre-kutu'); }); k.querySelectorAll('.sifre-goz2').forEach(function (e) { e.classList.add('sifre-goz'); }); });
  main.parentNode.insertBefore(w, main);
  var H = document.documentElement;
  function esit() { var ac = !gir.classList.contains('gizli') || !!(sf && !sf.classList.contains('gizli')); w.classList.toggle('gizli', !ac); H.classList.toggle('gk-acik', ac); not.hidden = !!(sf && !sf.classList.contains('gizli')); }
  var mo = new MutationObserver(esit); mo.observe(gir, { attributes: true, attributeFilter: ['class'] }); if (sf) mo.observe(sf, { attributes: true, attributeFilter: ['class'] });
  esit();
  // Bilgisayar (okul sitesi): Yönetim girişindeki üst çubuk, okul görseli, haberler ve videolar. Yalnız geniş ekranda yüklenir; telefonda hiçbir şey inmez.
  var genis = window.matchMedia ? matchMedia('(min-width: 1100px) and (min-height: 640px)') : null, kuruldu = 0;
  function site() {
    if (kuruldu || !genis || !genis.matches) return; kuruldu = 1;
    var d = document.createElement('div'); d.innerHTML = "<header id=\"osUst\"><div class=\"os-ic\">\n  <a class=\"os-marka\" href=\"#gkGiris\" aria-label=\"Atlas\"><div><b class=\"aa-ad\" data-aa-hedef><span class=\"k1\">A</span><span class=\"k2\">t</span><span class=\"k3\">l</span><span class=\"k4\">a</span><span class=\"k5\">s</span></b><small class=\"aa-alt\">Okul yönetim paneli</small></div></a>\n  <nav><a href=\"#osHaber\">Haberler</a><a href=\"#osVideo\">Videolar</a><a href=\"#gkGiris\">Giriş</a><a href=\"/ogrenci/\">Öğrenci girişi</a><a href=\"/veli/\">Veli girişi</a></nav>\n  <div style=\"flex:none\"></div>\n</div></header>" + "<div id=\"osAlt\">\n  <section class=\"os-bolum\" id=\"osHaber\"><h2>Atlas Haberleri</h2><div class=\"os-alt\">Atlas'tan yenilikler</div><div data-haberler=\"/okul/\"></div></section>\n  <section class=\"os-bolum\" id=\"osVideo\"><h2>Videolar</h2><div class=\"os-alt\">Atlas'ın tanıtım klipleri</div><div data-videolar=\"/okul/\"></div></section>\n  <footer class=\"os-bant\"><div class=\"os-bant-ic\">\n    <div class=\"os-bm\"><img src=\"/ogrenci/img/atlas-govde.png\" alt=\"\" style=\"background:none;border-radius:0;object-fit:contain\"><div><b>Atlas</b>Okul yönetim paneli ve Atlas Tahta uygulaması</div></div>\n    <div><b>Atlas</b><a href=\"#gkGiris\">Atlas girişi</a><br><a href=\"/ogrenci/\">Öğrenci girişi</a><br><a href=\"/veli/\">Veli girişi</a></div>\n    <div><b>Okulun resmî sitesi</b><a href=\"https://umraniyemerkezal.meb.k12.tr\" target=\"_blank\" rel=\"noopener\">umraniyemerkezal.meb.k12.tr</a></div>\n  </div><div class=\"os-telif\">Atlas bir okul sitesi değildir. Resmî duyurular ve okul bilgileri için umraniyemerkezal.meb.k12.tr adresini izleyiniz.</div></footer>\n</div>";
    var ust = d.querySelector('#osUst'), alt = d.querySelector('#osAlt'); ust.querySelector('.aa-alt').textContent = AD[1];
    document.body.appendChild(ust); document.body.appendChild(alt);
    var Y = ['/okul/haberler.js?v=202612160630', '/okul/videolar.js?v=202611292300'], n = 0;
    Y.forEach(function (s) { var e = document.createElement('script'); e.src = s; e.async = false; e.onload = e.onerror = function () { if (++n === Y.length) calistir(); }; document.body.appendChild(e); });
  }
  function calistir() {
/* okul sitesi modu: bilgisayar + giriş ekranı açık + uygulama olarak yüklenmemiş */
(function () {
  var g = document.getElementById('gkGiris'), ust = document.getElementById('osUst'), alt = document.getElementById('osAlt');
  if (!g || !ust || !alt) return;
  g.parentNode.insertBefore(ust, g); g.parentNode.insertBefore(alt, g.nextSibling);
  var h = document.createElement('div'); h.id = 'osHero';
  h.innerHTML = '<div class="os-yer">ATLAS · OKUL YÖNETİM PANELİ</div><h1>Atlas</h1><p>Okulun yönetim paneli ve sınıflardaki Atlas Tahta. Öğretmen, idare, öğrenci ve veli aynı sistemde.</p><div class="os-dug"><a class="os-d1" href="#osHaber">Atlas haberleri</a><a class="os-d2" href="#osVideo">Videolar</a></div>';
  g.appendChild(h);
  var sag = document.createElement('div'); sag.id = 'osSag'; g.appendChild(sag);   // 27 Kasım 2026: sağda yeni haberler (okul/haberler.js › son: true)
  (function sonDakika() {
    var L = (window.UMAL_HABERLER || []).filter(function (x) { return x.son; }); if (!L.length) return;
    var e = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    sag.innerHTML = '<div class="os-sd">' + L.map(function (x, i) { return '<a class="os-sd-k' + (i ? '' : ' acik') + '" href="/okul/' + e(x.adres) + '"><span class="os-sd-res"><img src="/okul/' + e(x.gorsel) + '" alt="" loading="lazy"><b class="os-sd-et"><i></i>YENİ</b></span><span class="os-sd-yazi"><small>' + e(String(x.tarih).split(' · ')[0]) + '</small><strong>' + e(x.baslik) + '</strong><em>Haberi oku <ok-r class=t></ok-r></em></span></a>'; }).join('') +
      (L.length > 1 ? '<div class="os-sd-nok">' + L.map(function (_, i) { return '<button type="button" aria-label="' + (i + 1) + '. haber" class="' + (i ? '' : 's') + '" data-sd="' + i + '"></button>'; }).join('') + '</div>' : '') + '</div>';
    if (L.length < 2) return; var n = 0;
    var git = function (k) { n = (k + L.length) % L.length; sag.querySelectorAll('.os-sd-k').forEach(function (a, i) { a.classList.toggle('acik', i === n); }); sag.querySelectorAll('[data-sd]').forEach(function (b, i) { b.classList.toggle('s', i === n); }); };
    sag.addEventListener('click', function (ev) { var b = ev.target.closest('[data-sd]'); if (b) git(+b.getAttribute('data-sd')); });
    setInterval(function () { if (!document.hidden && document.body.classList.contains('okul-site')) git(n + 1); }, 7000);
  })();
  var genis = window.matchMedia ? matchMedia('(min-width: 1100px) and (min-height: 640px)') : null;
  function yuklu() { try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone; } catch (e) { return false; } }
  var ata = g.querySelector('.gt-ata'), ataYer = ata ? ata.parentNode : null, ataSonra = ata ? ata.nextSibling : null;
  function bak() {
    var ac = genis && genis.matches && !g.classList.contains('gizli');   // 2 Aralık 2026: masaüstüne kurulu uygulamada da geniş ekranda okul sitesi (eskiden yalnız tarayıcıda)
    document.body.classList.toggle('okul-site', !!ac);
    if (ata) { if (ac && ata.parentNode !== h) h.appendChild(ata); else if (!ac && ata.parentNode === h) ataYer.insertBefore(ata, ataSonra); }   // Atatürk köşesi solda, okul adının altında
    if (ac) { var f = alt.querySelector('iframe[data-src]'); if (f && !f.src) f.src = f.getAttribute('data-src'); }
    if (ac) sag.querySelectorAll('.os-sd-res img').forEach(function (i) { i.loading = 'eager'; });   // 15 Aralık 2026: haber kartı resimleri yalnız geniş ekranda (okul sitesi) iner; telefonda gizli olduğu için inmez
  }
  new MutationObserver(bak).observe(g, { attributes: true, attributeFilter: ['class'] });
  if (genis && genis.addEventListener) genis.addEventListener('change', bak);
  bak();
})();

  }
  site(); if (genis && genis.addEventListener) genis.addEventListener('change', site);
})();
