// 23 Aralık 2026 (Ahmet): Artı – Eksi Listesi — öğretmen kendi sınıfını, başlıkları ve kriterlerini seçer; A4 PDF telefonda hazırlanır (sunucuya kayıt yok).
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var oku = function (a, v) { try { var x = JSON.parse(localStorage.getItem(a)); return x == null ? v : x; } catch (e) { return v; } };
  var yaz = function (a, x) { try { localStorage.setItem(a, JSON.stringify(x)); } catch (e) {} };

  function ciz(kok, o) {   // o: { kimlik, siniflar: [{ sinif, ders }], ogrenciler(sinif), not }
    var A = 'atlasArtiEksi:' + o.kimlik, V = oku(A, {}), sec = o.siniflar[0];
    // 23 Aralık 2026: kriter ve başlıklar öğretmenin hesabında durur (kişiye özel; telefon silse ya da başka cihazdan girse de gelir). Yeni olan kazanır.
    var hesapta = o.kayit, bekle = 0, hata = false;
    if (hesapta && hesapta.kriter && !((V.z || 0) > (hesapta.z || 0))) V = JSON.parse(JSON.stringify(hesapta));
    var gonder = function () { clearTimeout(bekle); bekle = 0; if (!o.kaydet) return; o.kaydet(JSON.parse(JSON.stringify(V))).then(function () { hata = false; }, function () { hata = true; var e = kok.querySelector('.ae-hata'); if (e) e.hidden = false; }); };
    var sakla = function () { V.z = Date.now(); yaz(A, V); clearTimeout(bekle); bekle = setTimeout(gonder, 700); };
    var ilk = !!(V.kriter && !(hesapta && hesapta.kriter));   // telefonda eskiden kalan kayıt bir kez hesaba taşınır
    V.kriter = V.kriter || ['Ödev', 'Derse katılım']; V.baslik = V.baslik || {}; V.kutu = V.kutu || {};   // 23 Aralık 2026: her kriterin kare sayısı
    var EN = 36, kare = function (k) { return V.kutu[k] || 5; }, toplam = function () { return V.kriter.reduce(function (t, k) { return t + kare(k); }, 0); };
    var v1 = function () { return V.ust != null ? V.ust : 'Ümraniye Merkez Anadolu Lisesi'; };
    var v2 = function () { return V.baslik[sec.sinif] != null ? V.baslik[sec.sinif] : [sec.sinif, sec.ders, 'Artı – Eksi Listesi'].filter(Boolean).join(' · '); };
    // 23 Aralık 2026 (Ahmet): öğretmen adı kendiliğinden yazılır; yalnız noktalı boşluk doldurulur, elle yazılan ad aynen kalır.
    var v3 = function () { var t = V.alt != null ? V.alt : 'Öğretmen: ..........  Dönem: 2026–2027 / 1'; return o.ogretmen ? t.replace(/(Öğretmen\s*:\s*)(?:\.{3,}|…+)/, function (m, a) { return a + o.ogretmen; }) : t; };
    var kur = function () {
      kok.innerHTML = '<div class="ust"><h1>Artı – Eksi Listesi</h1></div>' + (!sec ? '<div class="kart soluk">Sınıf bulunamadı.</div>' :
        '<div class="kart ae">' + (o.not ? '<div class="kucuk turuncu">' + esc(o.not) + '</div>' : '') +
        '<div class="ae-et">Sınıfım</div><div class="ae-sinif">' + o.siniflar.map(function (s, i) { return '<button type="button" class="ae-s' + (s === sec ? ' secili' : '') + '" data-s="' + i + '">' + esc(s.sinif) + '</button>'; }).join('') + '</div>' +
        '<div class="ae-et">Kâğıdın üstündeki yazılar</div><input data-b="ust" maxlength="70" value="' + esc(v1()) + '"><input data-b="orta" maxlength="70" value="' + esc(v2()) + '"><input data-b="alt" maxlength="90" value="' + esc(v3()) + '">' +
        '<div class="kucuk turuncu ae-hata"' + (hata ? '' : ' hidden') + '>Hesaba kaydedilemedi; internet bağlantısını kontrol edin.</div>' +
        '<div class="ae-et">Kriterlerim · her biri için kare sayısı (toplam ' + toplam() + ' / ' + EN + ')</div><div class="ae-liste">' + V.kriter.map(function (k, i) { return '<div><span>' + esc(k) + '</span><button type="button" data-az="' + i + '" aria-label="Kare azalt">−</button><b>' + kare(k) + '</b><button type="button" data-cok="' + i + '" aria-label="Kare artır"' + (toplam() >= EN || kare(k) >= 20 ? ' disabled' : '') + '>+</button><button type="button" class="ae-x" data-sil="' + i + '" aria-label="Sil">×</button></div>'; }).join('') + '</div>' +
        '<form class="ae-ekle"><input maxlength="28" placeholder="Yeni kriter yazın…"' + (V.kriter.length >= 8 ? ' disabled' : '') + '><button class="ikincil"' + (V.kriter.length >= 8 ? ' disabled' : '') + '>Ekle</button></form>' +
        '<button type="button" class="birincil ae-pdf">PDF indir (' + esc(sec.sinif) + ')</button>' +
        (o.siniflar.length > 1 ? '<button type="button" class="ikincil ae-toplu" style="width:100%;margin-top:10px">Bütün sınıflarımı indir (' + o.siniflar.length + ' sınıf, tek PDF)</button>' : '') + '</div>');
      if (!sec) return;
      kok.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { sec = o.siniflar[+b.dataset.s]; kur(); }; });
      kok.querySelectorAll('[data-b]').forEach(function (i) { i.oninput = function () { if (i.dataset.b === 'orta') V.baslik[sec.sinif] = i.value; else V[i.dataset.b] = i.value; sakla(); }; });
      kok.querySelectorAll('[data-sil]').forEach(function (b) { b.onclick = function () { V.kriter.splice(+b.dataset.sil, 1); sakla(); kur(); }; });
      var deg = function (i, f) { var k = V.kriter[i]; V.kutu[k] = Math.max(1, Math.min(20, kare(k) + f)); sakla(); kur(); };
      kok.querySelectorAll('[data-az]').forEach(function (b) { b.onclick = function () { deg(+b.dataset.az, -1); }; });
      kok.querySelectorAll('[data-cok]').forEach(function (b) { b.onclick = function () { deg(+b.dataset.cok, 1); }; });
      kok.querySelector('.ae-ekle').onsubmit = function (ev) { ev.preventDefault(); var t = ev.target.querySelector('input').value.trim(); if (!t || V.kriter.length >= 8 || V.kriter.indexOf(t) >= 0) return; if (toplam() >= EN) { alert('En çok ' + EN + ' kare sığar; önce bir kriterin karesini azaltın.'); return; } V.kutu[t] = Math.min(5, EN - toplam()); V.kriter.push(t); sakla(); kur(); };
      kok.querySelector('.ae-pdf').onclick = async function (ev) {
        var d = ev.target; d.disabled = true; d.textContent = 'PDF hazırlanıyor…';
        try { var L = o.ogrenciler(sec.sinif); if (!L.length) throw new Error('Bu sınıfta öğrenci bulunamadı');
          await indir(sayfalar(L, V.kriter.map(function (k) { return { ad: k, n: kare(k) }; }), [v1(), v2(), v3()]), 'Artı eksi ' + sec.sinif + '.pdf'); }
        catch (e) { alert('PDF hazırlanamadı: ' + (e.message || e)); }
        d.disabled = false; d.textContent = 'PDF indir (' + sec.sinif + ')';
      };
      var tb = kok.querySelector('.ae-toplu');
      if (tb) tb.onclick = async function () {   // 23 Aralık 2026 (Ahmet): bütün sınıflar tek PDF, her sınıf yeni sayfada
        var yazi = tb.textContent, S = o.siniflar.slice(), K = V.kriter.map(function (k) { return { ad: k, n: kare(k) }; }), P = []; tb.disabled = true;
        try {
          for (var i = 0; i < S.length; i++) {
            tb.textContent = (i + 1) + ' / ' + S.length + ' sınıf hazırlanıyor…';
            await new Promise(function (ok) { setTimeout(ok, 30); });
            var L = o.ogrenciler(S[i].sinif); if (!L.length) continue;
            var eski = sec; sec = S[i]; var bas = [v1(), v2(), v3()]; sec = eski;
            sayfalar(L, K, bas).forEach(function (c) { var u = c.toDataURL('image/jpeg', 0.88); P.push({ width: c.width, height: c.height, toDataURL: function () { return u; } }); c.width = c.height = 1; });   // tuval hemen bırakılır (telefon belleği)
          }
          if (!P.length) throw new Error('Sınıflarda öğrenci bulunamadı');
          tb.textContent = 'PDF hazırlanıyor…';
          await indir(P, 'Artı eksi bütün sınıflar.pdf');
        } catch (e) { alert('PDF hazırlanamadı: ' + (e.message || e)); }
        tb.disabled = false; tb.textContent = yazi;
      };
    };
    kur(); if (ilk) sakla();
  }

  // A4, 200 dpi. Kareler dikey sayfaya sığmazsa (≈23'ten fazla) yatay; satırlar 5 mm'nin altına inecekse sınıf iki sayfaya bölünür.
  function sayfalar(L, K, bas) {
    var T = K.reduce(function (t, k) { return t + k.n; }, 0), M = 55, sira = 70, no = 92, son = 95;
    var g0 = document.createElement('canvas').getContext('2d'); g0.font = '400 27px -apple-system, "Segoe UI", Arial, sans-serif';
    var ad = Math.ceil(Math.min(520, Math.max(220, Math.max.apply(null, L.map(function (r) { return g0.measureText(r.ad).width; })) + 32)));   // ad sütunu en uzun ada göre (23 Aralık 2026, Ahmet)
    var yatay = T > 0 && (1654 - 2 * M - sira - no - ad - son) / T < 39, W = yatay ? 2339 : 1654, H = yatay ? 1654 : 2339;
    var sig = Math.floor((H - M - 265 - 130) / 40), say = Math.max(1, Math.ceil(L.length / sig)), her = Math.ceil(L.length / say), P = [];
    for (var i = 0; i < say; i++) P.push(sayfa(L.slice(i * her, (i + 1) * her), i * her, K, bas, { W: W, H: H, M: M, sira: sira, no: no, ad: ad, son: son, T: T }));
    return P;
  }
  function sayfa(L, ilk, K, bas, o) {
    var W = o.W, H = o.H, M = o.M, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
    var F = function (p, k) { g.font = (k ? '700 ' : '400 ') + p + 'px -apple-system, "Segoe UI", Arial, sans-serif'; };
    var sigdir = function (t, p, k, gen) { F(p, k); while (p > 9 && g.measureText(t).width > gen) F(--p, k); };
    var cizgi = function (x1, y1, x2, y2, k) { g.strokeStyle = k ? '#0d2a4a' : '#8aa0bd'; g.lineWidth = k ? 5 : 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#0d2a4a'; g.textBaseline = 'middle'; g.textAlign = 'center';
    sigdir(bas[0], 40, true, W - 2 * M); g.fillText(bas[0], W / 2, 95); sigdir(bas[1], 34, false, W - 2 * M); g.fillText(bas[1], W / 2, 150);
    g.textAlign = 'left'; sigdir(bas[2], 28, false, W - 2 * M); g.fillText(bas[2], M, 215);
    var bos = W - 2 * M - o.sira - o.no - o.ad - o.son, U = o.T ? bos / o.T : 0, ad = o.T ? o.ad : o.ad + bos;   // kalan genişliğin hepsi kriter kutularına
    var y0 = 250, hb = 130, ust = 86, sh = Math.min(70, (H - M - y0 - hb) / L.length), p = Math.min(27, Math.floor(sh * 0.62)), yson = y0 + hb + L.length * sh;
    g.fillStyle = '#e6f0fa'; g.fillRect(M, y0, W - 2 * M, hb); g.fillStyle = '#0d2a4a';
    var x = M, orta = y0 + hb / 2, kalin = [], ince = [M];
    [['Sıra', o.sira], ['No', o.no], ['Ad Soyad', ad]].forEach(function (b, i) { g.textAlign = i === 2 ? 'left' : 'center'; F(24, true); g.fillText(b[0], i === 2 ? x + 14 : x + b[1] / 2, orta); x += b[1]; ince.push(x); });
    K.forEach(function (k) {
      var w = k.n * U; kalin.push(x); g.textAlign = 'center';
      if (w < 120) {   // dar sütun: ad dikey yazılır
        g.save(); g.translate(x + w / 2, orta); g.rotate(-Math.PI / 2); sigdir(k.ad, Math.min(22, Math.floor(w * 0.6)), true, hb - 10); g.fillText(k.ad, 0, 0); g.restore();
        for (var j = 1; j < k.n; j++) cizgi(x + j * U, y0 + hb, x + j * U, yson);
      } else {
        var P = 25, S;
        for (;;) { F(P, true); S = ['']; k.ad.split(/\s+/).forEach(function (s) { var d = (S[S.length - 1] + ' ' + s).trim(); if (g.measureText(d).width <= w - 10 || !S[S.length - 1]) S[S.length - 1] = d; else S.push(s); });
          if (P <= 11 || (S.length * P * 1.15 <= ust - 8 && S.every(function (s) { return g.measureText(s).width <= w - 10; }))) break; P--; }
        S.forEach(function (s, j) { g.fillText(s, x + w / 2, y0 + ust / 2 + (j - (S.length - 1) / 2) * P * 1.15); });
        cizgi(x, y0 + ust, x + w, y0 + ust);
        F(Math.min(19, Math.floor(U * 0.45)));
        for (var n = 0; n < k.n; n++) { g.fillText(String(n + 1), x + n * U + U / 2, y0 + ust + (hb - ust) / 2); if (n) cizgi(x + n * U, y0 + ust, x + n * U, yson); }
      }
      x += w;
    });
    kalin.push(x); g.textAlign = 'center'; F(22, true); g.fillText('Toplam', x + o.son / 2, orta);
    L.forEach(function (r, n) {
      var y = y0 + hb + n * sh + sh / 2;
      g.textAlign = 'center'; F(p); g.fillText(String(ilk + n + 1), M + o.sira / 2, y); g.fillText(String(r.no), M + o.sira + o.no / 2, y);
      g.textAlign = 'left'; sigdir(r.ad, p, false, ad - 22); g.fillText(r.ad, M + o.sira + o.no + 14, y);
    });
    cizgi(M, y0, W - M, y0); for (var i = 0; i <= L.length; i++) cizgi(M, y0 + hb + i * sh, W - M, y0 + hb + i * sh);
    ince.concat([W - M]).forEach(function (xx) { cizgi(xx, y0, xx, yson); }); kalin.forEach(function (xx) { cizgi(xx, y0, xx, yson, true); });
    return c;
  }

  async function indir(P, ad) {
    if (!window.html2pdf) await new Promise(function (ok, red) { var s = document.createElement('script'); s.src = 'html2pdf.bundle.min.js?v=0101'; s.onload = ok; s.onerror = function () { red(new Error('PDF aracı yüklenemedi')); }; document.head.appendChild(s); });
    var kc = document.createElement('canvas'); kc.width = 2; kc.height = 1;
    var doc = await window.html2pdf().set({ margin: 0, jsPDF: { unit: 'mm', format: 'a4', orientation: P[0].width > P[0].height ? 'landscape' : 'portrait', compress: true } }).from(kc, 'canvas').toPdf().get('pdf');
    var yatay = P[0].width > P[0].height, W = yatay ? 297 : 210, H = yatay ? 210 : 297;
    P.forEach(function (c, i) { if (i) doc.addPage('a4', yatay ? 'landscape' : 'portrait'); doc.addImage(c.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, W, H); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(doc.output('blob')); a.download = ad; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  window.UmalArtiEksi = { ciz: ciz };
})();
