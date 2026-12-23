// 23 Aralık 2026 (Ahmet): Artı – Eksi Listesi — öğretmen kendi sınıfını, başlıkları ve kriterlerini seçer; A4 PDF telefonda hazırlanır (sunucuya kayıt yok).
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var oku = function (a, v) { try { var x = JSON.parse(localStorage.getItem(a)); return x == null ? v : x; } catch (e) { return v; } };
  var yaz = function (a, x) { try { localStorage.setItem(a, JSON.stringify(x)); } catch (e) {} };

  function ciz(kok, o) {   // o: { kimlik, siniflar: [{ sinif, ders }], ogrenciler(sinif), not }
    var A = 'atlasArtiEksi:' + o.kimlik, V = oku(A, {}), sec = o.siniflar[0];
    V.kriter = V.kriter || ['Ödev', 'Derse katılım']; V.baslik = V.baslik || {};
    var v1 = function () { return V.ust != null ? V.ust : 'Ümraniye Merkez Anadolu Lisesi'; };
    var v2 = function () { return V.baslik[sec.sinif] != null ? V.baslik[sec.sinif] : [sec.sinif, sec.ders, 'Artı – Eksi Listesi'].filter(Boolean).join(' · '); };
    var v3 = function () { return V.alt != null ? V.alt : 'Öğretmen: ..........  Dönem: 2026–2027 / 1'; };
    var kur = function () {
      kok.innerHTML = '<div class="ust"><h1>Artı – Eksi Listesi</h1></div>' + (!sec ? '<div class="kart soluk">Sınıf bulunamadı.</div>' :
        '<div class="kart ae">' + (o.not ? '<div class="kucuk turuncu">' + esc(o.not) + '</div>' : '') +
        '<div class="ae-et">Sınıfım</div><div class="ae-sinif">' + o.siniflar.map(function (s, i) { return '<button type="button" class="ae-s' + (s === sec ? ' secili' : '') + '" data-s="' + i + '">' + esc(s.sinif) + '</button>'; }).join('') + '</div>' +
        '<div class="ae-et">Kâğıdın üstündeki yazılar</div><input data-b="ust" maxlength="70" value="' + esc(v1()) + '"><input data-b="orta" maxlength="70" value="' + esc(v2()) + '"><input data-b="alt" maxlength="90" value="' + esc(v3()) + '">' +
        '<div class="ae-et">Kriterlerim</div><div class="ae-liste">' + V.kriter.map(function (k, i) { return '<div><span>' + esc(k) + '</span><button type="button" data-sil="' + i + '" aria-label="Sil">×</button></div>'; }).join('') + '</div>' +
        '<form class="ae-ekle"><input maxlength="28" placeholder="Yeni kriter yazın…"' + (V.kriter.length >= 8 ? ' disabled' : '') + '><button class="ikincil"' + (V.kriter.length >= 8 ? ' disabled' : '') + '>Ekle</button></form>' +
        '<button type="button" class="birincil ae-pdf">PDF indir</button></div>');
      if (!sec) return;
      kok.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { sec = o.siniflar[+b.dataset.s]; kur(); }; });
      kok.querySelectorAll('[data-b]').forEach(function (i) { i.oninput = function () { if (i.dataset.b === 'orta') V.baslik[sec.sinif] = i.value; else V[i.dataset.b] = i.value; yaz(A, V); }; });
      kok.querySelectorAll('[data-sil]').forEach(function (b) { b.onclick = function () { V.kriter.splice(+b.dataset.sil, 1); yaz(A, V); kur(); }; });
      kok.querySelector('.ae-ekle').onsubmit = function (ev) { ev.preventDefault(); var t = ev.target.querySelector('input').value.trim(); if (!t || V.kriter.length >= 8) return; V.kriter.push(t); yaz(A, V); kur(); };
      kok.querySelector('.ae-pdf').onclick = async function (ev) {
        var d = ev.target; d.disabled = true; d.textContent = 'PDF hazırlanıyor…';
        try { var L = o.ogrenciler(sec.sinif); if (!L.length) throw new Error('Bu sınıfta öğrenci bulunamadı');
          await indir(sayfa(L, V.kriter, [v1(), v2(), v3()]), 'Artı eksi ' + sec.sinif + '.pdf'); }
        catch (e) { alert('PDF hazırlanamadı: ' + (e.message || e)); }
        d.disabled = false; d.textContent = 'PDF indir';
      };
    };
    kur();
  }

  function sayfa(L, kriter, bas) {   // A4, 200 dpi
    var W = 1654, H = 2339, M = 80, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
    var F = function (p, k) { g.font = (k ? '700 ' : '400 ') + p + 'px -apple-system, "Segoe UI", Arial, sans-serif'; };
    var sigdir = function (t, p, k, gen) { F(p, k); while (p > 10 && g.measureText(t).width > gen) F(--p, k); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#0d2a4a'; g.textBaseline = 'middle'; g.textAlign = 'center';
    sigdir(bas[0], 40, true, W - 2 * M); g.fillText(bas[0], W / 2, 105); sigdir(bas[1], 34, false, W - 2 * M); g.fillText(bas[1], W / 2, 160);
    g.textAlign = 'left'; sigdir(bas[2], 28, false, W - 2 * M); g.fillText(bas[2], M, 225);
    F(27); var adG = Math.min(480, Math.max(300, Math.max.apply(null, L.map(function (r) { return g.measureText(r.ad).width; })) + 32));
    var siraG = 85, noG = 105, kol = (W - 2 * M - siraG - noG - adG) / (kriter.length + 1);
    var G = [siraG, noG, adG].concat(kriter.map(function () { return kol; }), [kol]), T = ['Sıra', 'No', 'Ad Soyad'].concat(kriter, ['Toplam']);
    var y0 = 265, hb = 100, sh = Math.min(84, (H - M - y0 - hb) / L.length), p = Math.min(28, Math.floor(sh * 0.62));
    g.fillStyle = '#e6f0fa'; g.fillRect(M, y0, W - 2 * M, hb); g.fillStyle = '#0d2a4a';
    var x = M;
    T.forEach(function (t, i) {
      var pb = 25, S;
      for (;;) { F(pb, true); S = ['']; t.split(/\s+/).forEach(function (k) { var d = (S[S.length - 1] + ' ' + k).trim(); if (g.measureText(d).width <= G[i] - 12 || !S[S.length - 1]) S[S.length - 1] = d; else S.push(k); });
        if (pb <= 12 || (S.length * pb * 1.15 <= hb - 10 && S.every(function (s) { return g.measureText(s).width <= G[i] - 12; }))) break; pb--; }
      g.textAlign = i === 2 ? 'left' : 'center';
      S.forEach(function (s, j) { g.fillText(s, i === 2 ? x + 14 : x + G[i] / 2, y0 + hb / 2 + (j - (S.length - 1) / 2) * pb * 1.15); });
      x += G[i];
    });
    L.forEach(function (r, n) {
      var y = y0 + hb + n * sh + sh / 2;
      g.textAlign = 'center'; F(p); g.fillText(String(n + 1), M + siraG / 2, y); g.fillText(String(r.no), M + siraG + noG / 2, y);
      g.textAlign = 'left'; sigdir(r.ad, p, false, adG - 22); g.fillText(r.ad, M + siraG + noG + 14, y);
    });
    g.strokeStyle = '#8aa0bd'; g.lineWidth = 2; g.beginPath();
    var son = y0 + hb + L.length * sh;
    [y0].concat(L.map(function (r, n) { return y0 + hb + n * sh; }), [son]).forEach(function (y) { g.moveTo(M, y); g.lineTo(W - M, y); });
    x = M; [0].concat(G).forEach(function (w) { x += w; g.moveTo(x, y0); g.lineTo(x, son); }); g.stroke();
    return c;
  }

  async function indir(c, ad) {
    if (!window.html2pdf) await new Promise(function (ok, red) { var s = document.createElement('script'); s.src = 'html2pdf.bundle.min.js?v=0101'; s.onload = ok; s.onerror = function () { red(new Error('PDF aracı yüklenemedi')); }; document.head.appendChild(s); });
    var kc = document.createElement('canvas'); kc.width = kc.height = 2;
    var doc = await window.html2pdf().set({ margin: 0, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true } }).from(kc, 'canvas').toPdf().get('pdf');
    doc.addImage(c.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, 210, 297);
    var a = document.createElement('a'); a.href = URL.createObjectURL(doc.output('blob')); a.download = ad; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  window.UmalArtiEksi = { ciz: ciz };
})();
